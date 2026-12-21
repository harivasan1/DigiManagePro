# DigiManagePro — Billing & Plan Logic (`BILLING.md`)

> **Current status:** `DEMO / MOCK PAYMENTS ONLY`. No real payment API, gateway keys, or live webhook secrets are configured in this codebase. `MockPaymentProvider` fails closed in `production` mode (`VITE_APP_ENV=production`).

---

## 1. Subscription State Diagram

```mermaid
stateDiagram-v2
    [*] --> trialing : startFreeTrial / createOrganization\n(trialEndsAt = serverTime + 15d)
    trialing --> trialing : Reminders at 5d, 2d, last day
    trialing --> expired : serverTime >= trialEndsAt\n(Read-only, data kept)
    trialing --> active : Verified webhook payment.succeeded\n(Pro / Pro Max)

    active --> active : Renewal succeeded\n(currentPeriodEnd extended)
    active --> past_due : Verified webhook invoice.past_due\n(7-day grace period starts)
    active --> canceled : cancelOrgSubscription\n(Access kept until currentPeriodEnd)

    past_due --> active : Retry payment succeeded\n(within 7-day grace)
    past_due --> expired : serverTime >= pastDueSince + 7d\n(Read-only, data kept)

    canceled --> expired : serverTime >= currentPeriodEnd\n(Read-only, data kept)
    canceled --> active : Re-subscribe via verified payment

    expired --> active : Choose Pro or Pro Max\n(Verified webhook payment.succeeded)
```

### Read-Only Behavior (`status === "expired"`)
- **Allowed:** Viewing dashboards/records and exporting reports/CSVs. Data is **never** deleted.
- **Blocked:** Creating or editing clients, team seats, integrations, and running sync jobs. Enforced both in the UI (`isReadOnly`, `hasPlanAccess`, `canCreateByLimit`) and server-side (`assertOrgActiveAndWithinLimit` in Cloud Functions).

---

## 2. Config Files to Edit for Prices & Limits

| File | What to edit |
|---|---|
| `src/config/plans.ts` | Single source of truth for plan names, **placeholder INR prices** (`monthlyInr`, `yearlyInr`), `TRIAL_DAYS` (`15`), `PAST_DUE_GRACE_DAYS` (`7`), `TRIAL_REMINDER_DAYS` (`[5, 2, 0]`), `GST_RATE_PCT` (`18`), and plan limits/features (`clients`, `seats`, `integrations`, `aiUsagePerMonth`, `savedReports`, `whiteLabel`, `supportLevel`). |
| `functions/src/billing.ts` | `BACKEND_PLAN_LIMITS`, `TRIAL_DAYS`, `PAST_DUE_GRACE_DAYS`, and `GST_RATE_PCT` — keep strictly in sync with `src/config/plans.ts` so server-side limit enforcement and GST invoice math match the frontend. |
| `src/payments/types.ts` | Provider interface (`createCheckout`, `confirmPayment`, `cancelSubscription`, `handleWebhook`). |
| `src/payments/mockPaymentProvider.ts` | Active MOCK implementation used in non-production environments until Razorpay or Stripe is plugged in. |

---

## 3. Running Automated Tests

```bash
# All non-emulator unit, idempotency, QA edge-case & static security tests
npx tsx --test tests/accountSetup.test.ts tests/adapters.test.ts tests/billing.test.ts tests/policy.test.ts tests/pricing.test.ts tests/qaEdgeCases.test.ts

# Static Firestore rules lint
npm run lint:rules

# Full Firestore rules emulator suite (requires local Java 11+)
firebase emulators:exec --only firestore "npx tsx --test tests/firestore.rules.test.ts"
```

---

## 4. Critical Security & Idempotency Rules

1. **Server-only billing fields:** `plan`, `status`, `billingCycle`, `trialStartedAt`, `trialEndsAt`, `currentPeriodEnd`, `pastDueSince`, `cancelAtPeriodEnd`, and `pendingDowngradePlan` are blocked from client writes in `firestore.rules` (both `allow create` and `allow update`).
2. **Never trust the browser clock:** Trial start/end (`+15 days`), grace period expiry (`+7 days`), and period end (`+30 / +365 days`) are calculated server-side inside Cloud Functions using server timestamps.
3. **Mock code blocked in production:** `MockPaymentProvider` throws whenever `ENV_CONFIG.isProd === true`. `functions/src/billing.ts -> handlePaymentWebhook` returns HTTP `501` unless `FUNCTIONS_EMULATOR === 'true'` or `ALLOW_MOCK_BILLING_WEBHOOK === 'true'`.
4. **Idempotent checkout & webhooks:**
   - UI `BillingPage` uses a synchronous `useRef` lock (`paymentInFlightRef`) to ignore same-tick double-clicks.
   - `MockPaymentProvider.confirmPayment()` returns the cached result for duplicate `sessionId` calls.
   - `billingService.ts` checks existing invoice `sessionId` before appending a new invoice or payment row.
   - `handlePaymentWebhook` records every `eventId` atomically inside `_processedWebhookEvents/{eventId}` and safely ignores duplicates.
5. **Immutable invoices & payments:** `organizations/{orgId}/invoices` and `organizations/{orgId}/payments` are read-only for org owners/admins and writable strictly by backend functions.

---

## 5. Before Real Payments (Launch Checklist)

1. **Provider choice:** Pick **Razorpay** (best for INR, UPI, cards, Indian GST mandates) or **Stripe** (global multi-currency + Stripe Tax) and complete merchant KYC.
2. **Replace placeholder prices:** Update `src/config/plans.ts` and `functions/src/billing.ts` with final approved prices and map gateway plan/price IDs on the server.
3. **Server-side webhook with signature verification:**
   - Store API & webhook secrets in **Google Cloud Secret Manager** (`defineSecret`) — never in `.env` or frontend code.
   - Inside `functions/src/billing.ts -> handlePaymentWebhook`, verify the provider HMAC signature against the raw request body and return HTTP `401` if missing or invalid.
   - Never unlock paid features from a browser redirect or client callback.
4. **Idempotency:** Keep `_processedWebhookEvents/{eventId}` transaction checks active on every webhook event type (`payment.succeeded`, `payment.failed`, `invoice.past_due`, `subscription.canceled`, `refund.processed`).
5. **Refunds & failed-payment handling:** Define automatic retry cadence (smart dunning), `past_due` email notifications, refund/credit-note invoice generation, and automatic transition to `expired` read-only mode after the 7-day grace period via Cloud Scheduler.
6. **GST invoices:** Add seller legal entity name, registered address, verified GSTIN, buyer GSTIN (from Company profile when present), sequential GST-compliant invoice numbering per financial year, place-of-supply tax split (CGST/SGST vs IGST), SAC code `998314`, and downloadable PDF generation.
7. **Legal review:** Have counsel review and finalize **Terms of Service**, **Refund & Cancellation Policy**, **Privacy Notice**, **Pricing & Billing FAQ**, and data retention commitments (replace all `"Draft – requires legal review"` notices).
8. **Deploy & sandbox QA:** Deploy `functions/` and `firestore.rules`, run end-to-end payment/failure/webhook/refund tests in gateway **sandbox/test mode**, then enable live keys.
