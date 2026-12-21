/**
 * Billing Service Layer (Part 4 — DEMO mode uses local service store; production routes via Cloud Functions)
 *
 * CRITICAL SECURITY NOTE:
 * Subscription fields (`plan`, `status`, `billingCycle`, `trialStartedAt`,
 * `trialEndsAt`, `currentPeriodEnd`, `pastDueSince`) are NEVER written directly
 * to Firestore from the browser SDK. Firestore rules reject any client write
 * to these fields. In production, every mutation below invokes a trusted
 * Cloud Function (and payment activation happens strictly via verified webhook).
 */
import {
  GST_RATE_PCT,
  PAST_DUE_GRACE_DAYS,
  TRIAL_DAYS,
  calculateGraceEndIso,
  calculateOrderTotals,
  calculatePeriodEndIso,
  calculateTrialEndIso,
  getPlanConfig,
  type BillingCycle,
  type BillingUsageSnapshot,
  type PlanId,
  type SubscriptionState,
  type SubscriptionStatus,
} from '../config/plans';
import { mockPaymentProvider } from '../payments/mockPaymentProvider';
import type { CheckoutSession, PaymentConfirmationResult } from '../payments/types';
import { appendAuditLog } from './stage4Service';

export interface BillingInvoiceRecord {
  id: string;
  invoiceNumber: string;
  date: string;
  period: string;
  planId: PlanId;
  planName: string;
  billingCycle: BillingCycle;
  subtotalInr: number;
  gstRatePct: number;
  gstAmountInr: number;
  totalInr: number;
  gstin: string;
  sacCode: string;
  status: 'Paid (DEMO)' | 'Failed (DEMO)' | 'Draft (DEMO)';
  providerRef: string;
  sessionId?: string;
}

export interface PaymentHistoryRecord {
  id: string;
  date: string;
  planName: string;
  billingCycle: BillingCycle;
  amountInr: number;
  method: string;
  reference: string;
  status: 'Succeeded (DEMO)' | 'Failed (DEMO)' | 'Canceled (DEMO)';
  note?: string;
  sessionId?: string;
}

export interface BillingStoreSnapshot {
  subscription: SubscriptionState;
  invoices: BillingInvoiceRecord[];
  payments: PaymentHistoryRecord[];
  /**
   * Offset from current epoch used ONLY in DEMO preview mode so admins can preview
   * 5-day, 2-day, last-day, expired, and past_due states without changing the browser clock.
   */
  demoNowOffsetDays: number;
  isDemoMode: boolean;
}

const STORAGE_KEY = 'dmp_billing_state_v1';

export const DEFAULT_DEMO_USAGE: BillingUsageSnapshot = {
  clients: 8,
  seats: 6,
  integrations: 3,
  aiUsagePerMonth: 142,
  savedReports: 4,
};

function createInitialStore(accountType: 'company' | 'solo' = 'company'): BillingStoreSnapshot {
  const startMs = Date.now();
  return {
    subscription: {
      plan: 'free',
      status: 'trialing',
      billingCycle: 'monthly',
      trialStartedAt: new Date(startMs).toISOString(),
      trialEndsAt: calculateTrialEndIso(startMs, TRIAL_DAYS),
      currentPeriodEnd: null,
      pastDueSince: null,
      cancelAtPeriodEnd: false,
      pendingDowngradePlan: null,
      accountType,
      updatedBySource: 'demo_service',
    },
    invoices: [
      {
        id: 'inv_demo_seed_1',
        invoiceNumber: 'DMP-DEMO-2026-001',
        date: new Date(startMs).toISOString().slice(0, 10),
        period: '15-day Free Trial',
        planId: 'free',
        planName: 'Free Trial',
        billingCycle: 'monthly',
        subtotalInr: 0,
        gstRatePct: GST_RATE_PCT,
        gstAmountInr: 0,
        totalInr: 0,
        gstin: 'DEMO-NOT-ISSUED',
        sacCode: '998314',
        status: 'Paid (DEMO)',
        providerRef: 'TRIAL-INIT',
      },
    ],
    payments: [],
    demoNowOffsetDays: 0,
    isDemoMode: true,
  };
}

export function loadBillingStore(accountType: 'company' | 'solo' = 'company'): BillingStoreSnapshot {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialStore(accountType);
    const parsed = JSON.parse(raw) as Partial<BillingStoreSnapshot>;
    if (!parsed.subscription) return createInitialStore(accountType);
    const fallback = createInitialStore(accountType);
    return {
      subscription: {
        ...fallback.subscription,
        ...parsed.subscription,
        accountType: parsed.subscription.accountType ?? accountType,
      },
      invoices: Array.isArray(parsed.invoices) ? parsed.invoices : [],
      payments: Array.isArray(parsed.payments) ? parsed.payments : [],
      demoNowOffsetDays: typeof parsed.demoNowOffsetDays === 'number' ? parsed.demoNowOffsetDays : 0,
      isDemoMode: true,
    };
  } catch {
    return createInitialStore(accountType);
  }
}

export function saveBillingStore(snapshot: BillingStoreSnapshot): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota issues in demo preview
  }
}

export async function startFreeTrialService(params: {
  orgId: string;
  actor: string;
  role: string;
  accountType: 'company' | 'solo';
  serverNowMs?: number;
}): Promise<BillingStoreSnapshot> {
  const store = loadBillingStore(params.accountType);
  const nowMs = params.serverNowMs ?? Date.now();
  const next: BillingStoreSnapshot = {
    ...store,
    subscription: {
      ...store.subscription,
      plan: 'free',
      status: 'trialing',
      billingCycle: 'monthly',
      trialStartedAt: new Date(nowMs).toISOString(),
      trialEndsAt: calculateTrialEndIso(nowMs, TRIAL_DAYS),
      currentPeriodEnd: null,
      pastDueSince: null,
      cancelAtPeriodEnd: false,
      pendingDowngradePlan: null,
      accountType: params.accountType,
      updatedBySource: 'demo_service',
    },
    demoNowOffsetDays: 0,
  };
  saveBillingStore(next);
  appendAuditLog({
    actor: params.actor,
    role: params.role,
    action: 'Started 15-day Free trial (DEMO)',
    category: 'Billing',
    resource: `organizations/${params.orgId}`,
    details: `Trial started (DEMO service). Ends on ${next.subscription.trialEndsAt?.slice(0, 10)}.`,
    severity: 'info',
  });
  return next;
}

export async function createMockCheckoutSession(params: {
  orgId: string;
  planId: PlanId;
  billingCycle: BillingCycle;
  couponCode?: string;
  customerEmail?: string;
}): Promise<CheckoutSession> {
  return mockPaymentProvider.createCheckout(params);
}

export async function confirmMockCheckoutPayment(params: {
  orgId: string;
  session: CheckoutSession;
  outcome: 'succeeded' | 'failed' | 'canceled';
  actor: string;
  role: string;
  accountType: 'company' | 'solo';
  failureReason?: string;
}): Promise<{
  store: BillingStoreSnapshot;
  confirmation: PaymentConfirmationResult;
}> {
  const store = loadBillingStore(params.accountType);
  const confirmation = await mockPaymentProvider.confirmPayment({
    sessionId: params.session.sessionId,
    outcome: params.outcome,
    failureReason: params.failureReason,
  });

  // Idempotency guard: if this checkout session was already invoiced or recorded, never duplicate it.
  const alreadyInvoiced = store.invoices.some(
    (inv) => inv.sessionId === params.session.sessionId || inv.providerRef === confirmation.reference
  );
  if (alreadyInvoiced && params.outcome === 'succeeded') {
    return { store, confirmation };
  }

  const plan = getPlanConfig(params.session.planId);
  const dateStr = confirmation.processedAt.slice(0, 10);

  const paymentEntry: PaymentHistoryRecord = {
    id: confirmation.paymentId,
    date: dateStr,
    planName: plan.name,
    billingCycle: params.session.billingCycle,
    amountInr: confirmation.amountInr,
    method: confirmation.methodLabel,
    reference: confirmation.reference,
    status:
      params.outcome === 'succeeded'
        ? 'Succeeded (DEMO)'
        : params.outcome === 'failed'
        ? 'Failed (DEMO)'
        : 'Canceled (DEMO)',
    note: confirmation.failureReason,
    sessionId: params.session.sessionId,
  };

  if (params.outcome !== 'succeeded') {
    // Idempotency guard for repeated failed/canceled clicks on the same session.
    const alreadyRecorded = store.payments.some(
      (p) => p.sessionId === params.session.sessionId && p.reference === confirmation.reference
    );
    if (alreadyRecorded) {
      return { store, confirmation };
    }
    // Payment failed or canceled: KEEP previous plan & status unchanged. Never unlock paid features.
    const next: BillingStoreSnapshot = {
      ...store,
      payments: [paymentEntry, ...store.payments],
    };
    saveBillingStore(next);
    appendAuditLog({
      actor: params.actor,
      role: params.role,
      action: `Mock payment ${params.outcome} (DEMO)`,
      category: 'Billing',
      resource: `${plan.name} (${params.session.billingCycle})`,
      details: confirmation.failureReason ?? 'Previous plan and access remain unchanged.',
      severity: 'warning',
    });
    return { store: next, confirmation };
  }

  // Trigger idempotent mock webhook event simulation before activating
  const webhookEventId = `evt_${confirmation.paymentId}`;
  await mockPaymentProvider.handleWebhook({
    eventId: webhookEventId,
    type: 'payment.succeeded',
    orgId: params.orgId,
    sessionId: params.session.sessionId,
    planId: params.session.planId,
    billingCycle: params.session.billingCycle,
    amountInr: params.session.totalInr,
    occurredAt: confirmation.processedAt,
  });

  const nowMs = Date.parse(confirmation.processedAt);
  const periodEndIso = calculatePeriodEndIso(nowMs, params.session.billingCycle);
  const invoiceSeq = String(store.invoices.length + 1).padStart(3, '0');
  const totals = calculateOrderTotals(params.session.planId, params.session.billingCycle, GST_RATE_PCT);

  const invoiceYear = dateStr.slice(0, 4);
  const invoice: BillingInvoiceRecord = {
    id: `inv_${Date.now().toString(36)}`,
    invoiceNumber: `DMP-DEMO-${invoiceYear}-${invoiceSeq}`,
    date: dateStr,
    period: `${dateStr} to ${periodEndIso.slice(0, 10)}`,
    planId: params.session.planId,
    planName: plan.name,
    billingCycle: params.session.billingCycle,
    subtotalInr: totals.subtotalInr,
    gstRatePct: totals.gstRatePct,
    gstAmountInr: totals.gstAmountInr,
    totalInr: totals.totalInr,
    gstin: 'DEMO-GSTIN-PENDING',
    sacCode: '998314',
    status: 'Paid (DEMO)',
    providerRef: confirmation.reference,
    sessionId: params.session.sessionId,
  };

  const next: BillingStoreSnapshot = {
    ...store,
    subscription: {
      ...store.subscription,
      plan: params.session.planId,
      status: 'active',
      billingCycle: params.session.billingCycle,
      currentPeriodEnd: periodEndIso,
      pastDueSince: null,
      cancelAtPeriodEnd: false,
      pendingDowngradePlan: null,
      updatedBySource: 'demo_service',
    },
    invoices: [invoice, ...store.invoices],
    payments: [paymentEntry, ...store.payments],
    demoNowOffsetDays: 0,
  };

  saveBillingStore(next);
  appendAuditLog({
    actor: params.actor,
    role: params.role,
    action: 'Activated paid plan (DEMO)',
    category: 'Billing',
    resource: invoice.invoiceNumber,
    details: `MOCK payment succeeded for ${plan.name} (${params.session.billingCycle}). Total ₹${totals.totalInr.toLocaleString('en-IN')} incl. ${totals.gstRatePct}% GST.`,
    severity: 'info',
  });
  return { store: next, confirmation };
}

export async function scheduleDowngradeService(params: {
  orgId: string;
  targetPlan: PlanId;
  actor: string;
  role: string;
  accountType: 'company' | 'solo';
}): Promise<BillingStoreSnapshot> {
  const store = loadBillingStore(params.accountType);
  const next: BillingStoreSnapshot = {
    ...store,
    subscription: {
      ...store.subscription,
      pendingDowngradePlan: params.targetPlan,
      updatedBySource: 'demo_service',
    },
  };
  saveBillingStore(next);
  const effectiveLabel = store.subscription.currentPeriodEnd?.slice(0, 10) ?? 'end of current period';
  appendAuditLog({
    actor: params.actor,
    role: params.role,
    action: 'Scheduled plan downgrade (DEMO)',
    category: 'Billing',
    resource: `organizations/${params.orgId}`,
    details: `Downgrade to ${getPlanConfig(params.targetPlan).name} scheduled for ${effectiveLabel}.`,
    severity: 'warning',
  });
  return next;
}

export async function cancelSubscriptionService(params: {
  orgId: string;
  reason: string;
  actor: string;
  role: string;
  accountType: 'company' | 'solo';
}): Promise<BillingStoreSnapshot> {
  const store = loadBillingStore(params.accountType);
  await mockPaymentProvider.cancelSubscription({
    orgId: params.orgId,
    reason: params.reason,
    immediate: false,
  });
  const periodEnd =
    store.subscription.currentPeriodEnd ??
    store.subscription.trialEndsAt ??
    calculatePeriodEndIso(Date.now(), store.subscription.billingCycle);

  const next: BillingStoreSnapshot = {
    ...store,
    subscription: {
      ...store.subscription,
      status: 'canceled',
      cancelAtPeriodEnd: true,
      currentPeriodEnd: periodEnd,
      updatedBySource: 'demo_service',
    },
  };
  saveBillingStore(next);
  appendAuditLog({
    actor: params.actor,
    role: params.role,
    action: 'Canceled subscription (DEMO)',
    category: 'Billing',
    resource: `organizations/${params.orgId}`,
    details: `Access retained until ${periodEnd.slice(0, 10)}. Reason: ${params.reason || 'Not provided'}.`,
    severity: 'warning',
  });
  return next;
}

/**
 * DEMO preview helper so reviewers can inspect every required lifecycle screen
 * (5-day reminder, 2-day reminder, last day, expired read-only, past_due grace) without waiting.
 */
export function setDemoSubscriptionPreview(params: {
  preset: 'trial_15' | 'trial_5' | 'trial_2' | 'trial_0' | 'active_pro' | 'past_due_grace' | 'expired' | 'canceled';
  accountType: 'company' | 'solo';
}): BillingStoreSnapshot {
  const store = loadBillingStore(params.accountType);
  const nowMs = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  let status: SubscriptionStatus = 'trialing';
  let plan: PlanId = store.subscription.plan;
  let trialStartedAt = store.subscription.trialStartedAt;
  let trialEndsAt = store.subscription.trialEndsAt;
  let currentPeriodEnd = store.subscription.currentPeriodEnd;
  let pastDueSince: string | null = null;
  let cancelAtPeriodEnd = false;

  switch (params.preset) {
    case 'trial_15':
      plan = 'free';
      status = 'trialing';
      trialStartedAt = new Date(nowMs).toISOString();
      trialEndsAt = calculateTrialEndIso(nowMs, TRIAL_DAYS);
      break;
    case 'trial_5':
      plan = 'free';
      status = 'trialing';
      trialStartedAt = new Date(nowMs - 10 * dayMs).toISOString();
      trialEndsAt = new Date(nowMs + 5 * dayMs).toISOString();
      break;
    case 'trial_2':
      plan = 'free';
      status = 'trialing';
      trialStartedAt = new Date(nowMs - 13 * dayMs).toISOString();
      trialEndsAt = new Date(nowMs + 2 * dayMs).toISOString();
      break;
    case 'trial_0':
      plan = 'free';
      status = 'trialing';
      trialStartedAt = new Date(nowMs - 14.5 * dayMs).toISOString();
      trialEndsAt = new Date(nowMs + 6 * 60 * 60 * 1000).toISOString();
      break;
    case 'active_pro':
      plan = 'pro';
      status = 'active';
      currentPeriodEnd = calculatePeriodEndIso(nowMs, 'monthly');
      break;
    case 'past_due_grace':
      plan = 'pro';
      status = 'past_due';
      pastDueSince = new Date(nowMs - 2 * dayMs).toISOString();
      currentPeriodEnd = calculateGraceEndIso(nowMs - 2 * dayMs, PAST_DUE_GRACE_DAYS);
      break;
    case 'expired':
      plan = 'free';
      status = 'expired';
      trialStartedAt = new Date(nowMs - 16 * dayMs).toISOString();
      trialEndsAt = new Date(nowMs - 1 * dayMs).toISOString();
      break;
    case 'canceled':
      plan = 'pro';
      status = 'canceled';
      cancelAtPeriodEnd = true;
      currentPeriodEnd = new Date(nowMs + 12 * dayMs).toISOString();
      break;
  }

  const next: BillingStoreSnapshot = {
    ...store,
    subscription: {
      ...store.subscription,
      plan,
      status,
      trialStartedAt,
      trialEndsAt,
      currentPeriodEnd,
      pastDueSince,
      cancelAtPeriodEnd,
      accountType: params.accountType,
      updatedBySource: 'demo_service',
    },
    demoNowOffsetDays: 0,
  };
  saveBillingStore(next);
  return next;
}
