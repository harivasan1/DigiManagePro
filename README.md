# DigiManagePro — Setup & QA Guide

DigiManagePro is a multi-tenant digital marketing SaaS platform built with **React + TypeScript + Vite**, a **White Professional** theme, a single shared 10-role RBAC configuration (`src/config/rbac.json`), **Firebase Auth + Firestore**, hardened `firestore.rules`, and a **Cloud Functions 2nd Gen** package in `functions/`.

> **DEMO / MOCK Notice:** Marketing metrics remain `DEMO DATA` and billing uses a `MOCK` payment provider (`MockPaymentProvider`, disabled in production mode). No live ad, AI, or payment API keys are configured in the frontend.

## Key Routes
- `/home` (and default `/` for signed-out visitors): Public landing page with interactive animated product walkthrough (`MARKETING_CONFIG.VIDEO_URL` fallback) and **no pricing details** (only links to `/pricing`).
- `/pricing`: Dedicated plans page reading Free (`15 days, any user, no conditions`), Pro, and Pro Max strictly from `src/config/plans.ts`.
- `/signup?plan=free|pro|promax`: 4-step signup flow (Account → Company or Solo → Details → Plan).
- `/login`: Email/password & Google sign-in, password reset, invite link, `"New here? Start free"`, and `"View plans & pricing"`.
- `/setup-account`: One-time Company or Solo prompt for existing users without `accountType`.
- `/onboarding`: 4-step onboarding tailored to Company (teams/clients/invites) or Solo (single owner).
- `/billing`: Subscription summary, DEMO lifecycle state previewer, usage meters, Free/Pro/Pro Max cards, MOCK checkout simulator, GST invoices, payment history, downgrade warnings, and cancel flow.
- `/settings`: Includes the **Account type** tab (Company ↔ Solo switcher with multi-member block and audit logging).

## 1. Environments (dev / staging / prod)
Copy `.env.example` to `.env.local` (or `.env.staging`, `.env.production`):
- `VITE_APP_ENV`: `development` | `staging` | `production` (`MockPaymentProvider` refuses to run when `production`)
- `VITE_FIREBASE_*`: optional overrides (defaults to `firebase-applet-config.json`)
- `VITE_RECAPTCHA_ENTERPRISE_SITE_KEY`: enables Firebase App Check
- `VITE_USE_CLOUD_FUNCTIONS`: set to `true` **after** deploying `functions/` on a Blaze-upgraded Firebase project

Never commit API secrets or service account keys.

## 2. Config Files
- `src/config/marketing.ts`: Set `VIDEO_URL` (YouTube or MP4). Empty string shows the animated walkthrough.
- `src/config/plans.ts`: Single source for plan names, placeholder INR prices, `TRIAL_DAYS` (`15`), `PAST_DUE_GRACE_DAYS` (`7`), `GST_RATE_PCT` (`18`), and plan limits.
- `src/config/accountSetup.ts`: Company/Solo options, GSTIN format check, and invite/switch gates.
- `src/config/rbac.json`: Shared 10-role permissions catalog (synced with `functions/src/rbac.shared.json`).

## 3. Rules Linting & Testing
- Lint rules statically:
  ```bash
  npm run lint:rules
  ```
- Run all unit & static security tests (no Java required):
  ```bash
  npx tsx --test tests/accountSetup.test.ts tests/adapters.test.ts tests/billing.test.ts tests/policy.test.ts tests/pricing.test.ts tests/qaEdgeCases.test.ts
  ```
- Full Firestore Emulator rules test suite (requires Java 11+ installed locally — **cannot run inside this container**):
  ```bash
  firebase emulators:exec --only firestore "npx tsx --test tests/firestore.rules.test.ts"
  ```

## 4. Related Docs
- `BILLING.md`: Subscription state diagram, config files, test steps, and **"Before real payments"** checklist.
- `MANUAL_TEST_SCRIPT.md`: Numbered browser test walkthrough for Home, Pricing, Signup, Account Type, and Billing.

## 5. Known Limitations
- Billing runs on `MockPaymentProvider` (no real Razorpay/Stripe checkout or live webhooks).
- Prices in `src/config/plans.ts` are **placeholders** (replace before launch).
- Firestore rules emulator tests (`tests/firestore.rules.test.ts`) could not execute in this environment because Java is unavailable; updated `firestore.rules` have **not** been deployed.
- Google Ads, Meta Ads, GA4, and Gemini Copilot remain on `DEMO DATA` mode with no live APIs connected.
