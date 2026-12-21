/**
 * Server-Authoritative Billing, Trial Lifecycle & Plan Limit Enforcement (Part 4)
 *
 * SECURITY NOTES:
 * - Plan, status, trialStartedAt, trialEndsAt, currentPeriodEnd, and pastDueSince
 *   are writable ONLY by Cloud Functions / Admin SDK — NEVER by the client SDK.
 * - Real payment confirmation MUST happen via a verified server-side webhook
 *   (HMAC-SHA256 / provider signature checked against Secret Manager secret).
 * - Webhook processing MUST be idempotent using `_processedWebhookEvents/{eventId}`.
 * - All timestamps are generated server-side (never trusting browser clocks).
 */
import { FieldValue, Timestamp, getFirestore, type Firestore } from 'firebase-admin/firestore';
import { HttpsError, onCall, onRequest } from 'firebase-functions/v2/https';
import { z } from 'zod';
import { writeAuditLog } from './audit';
import { enforceRateLimit } from './rateLimit';
import { requireActiveMember, requirePermission, requireVerifiedCaller } from './rbac';
import { SafeIdSchema } from './validation';

const DAY_MS = 24 * 60 * 60 * 1000;
export const TRIAL_DAYS = 15;
export const PAST_DUE_GRACE_DAYS = 7;
export const GST_RATE_PCT = 18;

export type BackendPlanId = 'free' | 'pro' | 'promax';
export type BackendBillingCycle = 'monthly' | 'yearly';
export type BackendLimitResource = 'clients' | 'seats' | 'integrations';

// Mirrors src/config/plans.ts — keep synced whenever limits or prices change.
export const BACKEND_PLAN_LIMITS: Record<
  BackendPlanId,
  { monthlyInr: number; yearlyInr: number; clients: number; seats: number; integrations: number }
> = {
  free: { monthlyInr: 0, yearlyInr: 0, clients: 3, seats: 5, integrations: 3 },
  pro: { monthlyInr: 2999, yearlyInr: 29990, clients: 12, seats: 15, integrations: 12 },
  promax: { monthlyInr: 7999, yearlyInr: 79990, clients: 40, seats: 50, integrations: 40 },
};

const BASE_OPTIONS = { region: 'asia-south1', maxInstances: 10, cors: true };

function toMillis(val: unknown): number | null {
  if (!val) return null;
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'string') {
    const parsed = Date.parse(val);
    return Number.isFinite(parsed) ? parsed : null;
  }
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  return null;
}

/**
 * Checks org subscription status and resource limit using server time.
 * Throws `failed-precondition` or `resource-exhausted` if blocked.
 */
export async function assertOrgActiveAndWithinLimit(
  db: Firestore,
  orgId: string,
  resource: BackendLimitResource
): Promise<{ plan: BackendPlanId; limit: number; current: number }> {
  const orgSnap = await db.doc(`organizations/${orgId}`).get();
  if (!orgSnap.exists) {
    throw new HttpsError('not-found', 'Organization not found.');
  }
  const org = orgSnap.data() ?? {};
  const plan: BackendPlanId =
    org.plan === 'pro' || org.plan === 'promax' ? org.plan : 'free';
  const status = String(org.status ?? 'trialing');
  const nowMs = Date.now();

  const trialEndsMs = toMillis(org.trialEndsAt);
  const pastDueSinceMs = toMillis(org.pastDueSince);
  const periodEndMs = toMillis(org.currentPeriodEnd);

  const expired =
    status === 'expired' ||
    (status === 'trialing' && trialEndsMs !== null && nowMs >= trialEndsMs) ||
    (status === 'past_due' && pastDueSinceMs !== null && nowMs >= pastDueSinceMs + PAST_DUE_GRACE_DAYS * DAY_MS) ||
    (status === 'canceled' && periodEndMs !== null && nowMs >= periodEndMs);

  if (expired) {
    throw new HttpsError(
      'failed-precondition',
      'Subscription has expired (read-only mode). Choose a plan in Billing to create or edit records.'
    );
  }

  const limit = BACKEND_PLAN_LIMITS[plan][resource];
  const subcollection =
    resource === 'clients' ? 'clients' : resource === 'seats' ? 'members' : 'integrations';
  const countSnap = await db.collection(`organizations/${orgId}/${subcollection}`).count().get();
  const current = countSnap.data().count;

  if (current >= limit) {
    throw new HttpsError(
      'resource-exhausted',
      `Plan limit reached: ${plan} allows up to ${limit} ${resource}. Upgrade your plan to add more.`
    );
  }

  return { plan, limit, current };
}

const StartTrialSchema = z.object({ orgId: SafeIdSchema });
const DowngradeSchema = z.object({
  orgId: SafeIdSchema,
  targetPlan: z.enum(['free', 'pro', 'promax']),
});
const CancelSubSchema = z.object({
  orgId: SafeIdSchema,
  reason: z.string().trim().max(400).optional().default(''),
});
const CreateClientSchema = z.object({
  orgId: SafeIdSchema,
  name: z.string().trim().min(2).max(120),
  industry: z.string().trim().max(80).default('General'),
  currency: z.enum(['INR', 'USD', 'EUR', 'GBP']).default('INR'),
  timezone: z.string().trim().max(64).default('Asia/Kolkata'),
});
const CreateIntegrationSchema = z.object({
  orgId: SafeIdSchema,
  providerId: z.enum(['google_ads', 'meta_ads', 'ga4', 'search_console', 'business_profile']),
  accountLabel: z.string().trim().min(1).max(160),
});
const MockWebhookSchema = z.object({
  eventId: SafeIdSchema,
  type: z.enum(['payment.succeeded', 'payment.failed', 'subscription.canceled', 'invoice.past_due']),
  orgId: SafeIdSchema,
  planId: z.enum(['free', 'pro', 'promax']).optional(),
  billingCycle: z.enum(['monthly', 'yearly']).optional(),
});

/**
 * 1. startFreeTrial — initializes a 15-day server-clock trial (no card required).
 */
export const startFreeTrial = onCall(BASE_OPTIONS, async (request) => {
  const caller = requireVerifiedCaller(request);
  const parsed = StartTrialSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Invalid organization ID.');
  }
  const db = getFirestore();
  const member = await requireActiveMember(parsed.data.orgId, caller.uid, db);
  requirePermission(member, 'billing:manage');

  const nowMs = Date.now();
  const trialStartedAt = Timestamp.fromMillis(nowMs);
  const trialEndsAt = Timestamp.fromMillis(nowMs + TRIAL_DAYS * DAY_MS);

  await db.runTransaction(async (tx) => {
    tx.update(db.doc(`organizations/${parsed.data.orgId}`), {
      plan: 'free',
      status: 'trialing',
      billingCycle: 'monthly',
      trialStartedAt,
      trialEndsAt,
      pastDueSince: FieldValue.delete(),
      cancelAtPeriodEnd: false,
      pendingDowngradePlan: FieldValue.delete(),
      updatedBy: caller.uid,
      updatedAt: FieldValue.serverTimestamp(),
    });
    await writeAuditLog(
      {
        orgId: parsed.data.orgId,
        actorUid: caller.uid,
        actorName: member.displayName,
        role: member.role,
        action: 'Started 15-day Free trial',
        category: 'Billing',
        resource: `organizations/${parsed.data.orgId}`,
        details: `Server-clock trial started. Expires at ${trialEndsAt.toDate().toISOString()}.`,
        severity: 'info',
      },
      tx
    );
  });

  return {
    plan: 'free',
    status: 'trialing',
    trialStartedAt: trialStartedAt.toDate().toISOString(),
    trialEndsAt: trialEndsAt.toDate().toISOString(),
  };
});

/**
 * 2. schedulePlanDowngrade — applies at end of currentPeriodEnd (never deletes data).
 */
export const schedulePlanDowngrade = onCall(BASE_OPTIONS, async (request) => {
  const caller = requireVerifiedCaller(request);
  const parsed = DowngradeSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Invalid downgrade request.');
  }
  const db = getFirestore();
  const member = await requireActiveMember(parsed.data.orgId, caller.uid, db);
  requirePermission(member, 'billing:manage');

  await db.runTransaction(async (tx) => {
    tx.update(db.doc(`organizations/${parsed.data.orgId}`), {
      pendingDowngradePlan: parsed.data.targetPlan,
      updatedBy: caller.uid,
      updatedAt: FieldValue.serverTimestamp(),
    });
    await writeAuditLog(
      {
        orgId: parsed.data.orgId,
        actorUid: caller.uid,
        actorName: member.displayName,
        role: member.role,
        action: 'Scheduled plan downgrade',
        category: 'Billing',
        resource: `organizations/${parsed.data.orgId}`,
        details: `Downgrade to ${parsed.data.targetPlan} scheduled for period end.`,
        severity: 'warning',
      },
      tx
    );
  });

  return { scheduledPlan: parsed.data.targetPlan };
});

/**
 * 3. cancelOrgSubscription — retains access until currentPeriodEnd.
 */
export const cancelOrgSubscription = onCall(BASE_OPTIONS, async (request) => {
  const caller = requireVerifiedCaller(request);
  const parsed = CancelSubSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Invalid cancellation request.');
  }
  const db = getFirestore();
  const member = await requireActiveMember(parsed.data.orgId, caller.uid, db);
  requirePermission(member, 'billing:manage');

  await db.runTransaction(async (tx) => {
    tx.update(db.doc(`organizations/${parsed.data.orgId}`), {
      status: 'canceled',
      cancelAtPeriodEnd: true,
      updatedBy: caller.uid,
      updatedAt: FieldValue.serverTimestamp(),
    });
    await writeAuditLog(
      {
        orgId: parsed.data.orgId,
        actorUid: caller.uid,
        actorName: member.displayName,
        role: member.role,
        action: 'Canceled subscription',
        category: 'Billing',
        resource: `organizations/${parsed.data.orgId}`,
        details: `Subscription canceled at period end. Reason: ${parsed.data.reason || 'None'}.`,
        severity: 'warning',
      },
      tx
    );
  });

  return { status: 'canceled', cancelAtPeriodEnd: true };
});

/**
 * 4. createClient — server-side plan limit enforcement for client creation.
 */
export const createClient = onCall(BASE_OPTIONS, async (request) => {
  const caller = requireVerifiedCaller(request);
  await enforceRateLimit('create_client', caller.uid, 30, 3600);
  const parsed = CreateClientSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', parsed.error.issues[0]?.message ?? 'Invalid client payload.');
  }

  const db = getFirestore();
  const member = await requireActiveMember(parsed.data.orgId, caller.uid, db);
  requirePermission(member, 'clients:manage');
  await assertOrgActiveAndWithinLimit(db, parsed.data.orgId, 'clients');

  const clientRef = db.collection(`organizations/${parsed.data.orgId}/clients`).doc();
  await clientRef.set({
    orgId: parsed.data.orgId,
    name: parsed.data.name,
    industry: parsed.data.industry,
    currency: parsed.data.currency,
    timezone: parsed.data.timezone,
    status: 'Active',
    isDemo: true,
    createdBy: caller.uid,
    updatedBy: caller.uid,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  return { clientId: clientRef.id };
});

/**
 * 5. createIntegrationMetadata — server-side plan limit enforcement for integrations.
 */
export const createIntegrationMetadata = onCall(BASE_OPTIONS, async (request) => {
  const caller = requireVerifiedCaller(request);
  const parsed = CreateIntegrationSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Invalid integration metadata payload.');
  }

  const db = getFirestore();
  const member = await requireActiveMember(parsed.data.orgId, caller.uid, db);
  requirePermission(member, 'integrations:manage');
  await assertOrgActiveAndWithinLimit(db, parsed.data.orgId, 'integrations');

  const intRef = db.doc(`organizations/${parsed.data.orgId}/integrations/${parsed.data.providerId}`);
  await intRef.set(
    {
      orgId: parsed.data.orgId,
      providerId: parsed.data.providerId,
      accountLabel: parsed.data.accountLabel,
      status: 'disconnected',
      tokenHealth: 'Unknown',
      scopesRequested: [],
      isDemoAdapter: true,
      createdBy: caller.uid,
      updatedBy: caller.uid,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
  return { providerId: parsed.data.providerId };
});

/**
 * 6. handlePaymentWebhook — idempotent server-side webhook receiver (MOCK scaffold).
 *
 * PRODUCTION REQUIREMENT:
 * Before deploying with Razorpay or Stripe, verify the raw request body HMAC signature
 * against the webhook secret loaded from Google Cloud Secret Manager (`defineSecret`).
 * Reject any request with a missing or invalid signature with HTTP 401.
 */
export const handlePaymentWebhook = onRequest({ region: 'asia-south1' }, async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  // Fail closed outside emulator/explicit mock flag until HMAC signature verification is wired.
  const allowMockWebhook =
    process.env.FUNCTIONS_EMULATOR === 'true' ||
    process.env.ALLOW_MOCK_BILLING_WEBHOOK === 'true';
  if (!allowMockWebhook) {
    res.status(501).json({
      error:
        'Live payment webhooks are disabled until provider HMAC signature verification is configured.',
    });
    return;
  }

  const parsed = MockWebhookSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid webhook payload' });
    return;
  }

  const db = getFirestore();
  const eventRef = db.doc(`_processedWebhookEvents/${parsed.data.eventId}`);
  const orgRef = db.doc(`organizations/${parsed.data.orgId}`);

  const outcome = await db.runTransaction(async (tx) => {
    const existingEvent = await tx.get(eventRef);
    if (existingEvent.exists) {
      return { duplicateIgnored: true };
    }

    const nowMs = Date.now();
    tx.set(eventRef, {
      eventId: parsed.data.eventId,
      type: parsed.data.type,
      orgId: parsed.data.orgId,
      processedAt: FieldValue.serverTimestamp(),
    });

    if (parsed.data.type === 'payment.succeeded' && parsed.data.planId && parsed.data.planId !== 'free') {
      const cycle: BackendBillingCycle = parsed.data.billingCycle ?? 'monthly';
      const periodEndMs = nowMs + (cycle === 'yearly' ? 365 : 30) * DAY_MS;
      const subtotalInr =
        cycle === 'yearly'
          ? BACKEND_PLAN_LIMITS[parsed.data.planId].yearlyInr
          : BACKEND_PLAN_LIMITS[parsed.data.planId].monthlyInr;
      const gstAmountInr = Math.round((subtotalInr * GST_RATE_PCT) / 100);
      const totalInr = subtotalInr + gstAmountInr;

      tx.update(orgRef, {
        plan: parsed.data.planId,
        status: 'active',
        billingCycle: cycle,
        currentPeriodEnd: Timestamp.fromMillis(periodEndMs),
        pastDueSince: FieldValue.delete(),
        cancelAtPeriodEnd: false,
        pendingDowngradePlan: FieldValue.delete(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      const invRef = db.collection(`organizations/${parsed.data.orgId}/invoices`).doc();
      tx.set(invRef, {
        orgId: parsed.data.orgId,
        invoiceNumber: `DMP-${new Date(nowMs).getFullYear()}-${invRef.id.slice(0, 6).toUpperCase()}`,
        plan: parsed.data.planId,
        billingCycle: cycle,
        subtotalInr,
        gstRatePct: GST_RATE_PCT,
        gstAmountInr,
        totalInr,
        status: 'paid',
        webhookEventId: parsed.data.eventId,
        createdAt: FieldValue.serverTimestamp(),
      });
    } else if (parsed.data.type === 'invoice.past_due') {
      tx.update(orgRef, {
        status: 'past_due',
        pastDueSince: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
    } else if (parsed.data.type === 'subscription.canceled') {
      tx.update(orgRef, {
        status: 'canceled',
        cancelAtPeriodEnd: true,
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    return { duplicateIgnored: false };
  });

  res.status(200).json({ ok: true, ...outcome });
});
