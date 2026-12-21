/**
 * Part 4 — Billing, Trial Lifecycle, Plan Limits & Security Rules Tests
 * Runs directly via:
 *   npx tsx --test tests/billing.test.ts
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  GST_RATE_PCT,
  PAST_DUE_GRACE_DAYS,
  TRIAL_DAYS,
  calculateDaysRemaining,
  calculateOrderTotals,
  calculateTrialEndIso,
  canCreateByLimit,
  getDowngradeWarnings,
  getTrialReminderLevel,
  hasPlanAccess,
  isWorkspaceReadOnly,
  resolveEffectiveSubscriptionStatus,
} from '../src/config/plans';
import { MockPaymentProvider } from '../src/payments/mockPaymentProvider';

const DAY_MS = 24 * 60 * 60 * 1000;

describe('Trial Dates, Reminders & Expiry to Read-Only', () => {
  it('calculates trialEndsAt as server start + 15 days from plans.ts', () => {
    const startMs = Date.UTC(2026, 11, 1, 0, 0, 0);
    const endIso = calculateTrialEndIso(startMs, TRIAL_DAYS);
    assert.equal(TRIAL_DAYS, 15);
    assert.equal(Date.parse(endIso) - startMs, 15 * DAY_MS);
    assert.equal(calculateDaysRemaining(endIso, startMs), 15);
  });

  it('triggers reminders at 5 days, 2 days, and last day only while trialing', () => {
    assert.equal(getTrialReminderLevel(6, 'trialing'), null);
    assert.equal(getTrialReminderLevel(5, 'trialing'), '5_days');
    assert.equal(getTrialReminderLevel(3, 'trialing'), '5_days');
    assert.equal(getTrialReminderLevel(2, 'trialing'), '2_days');
    assert.equal(getTrialReminderLevel(1, 'trialing'), 'last_day');
    assert.equal(getTrialReminderLevel(0, 'trialing'), 'last_day');
    assert.equal(getTrialReminderLevel(2, 'active'), null);
  });

  it('transitions expired trials to read-only while preserving data status', () => {
    const startMs = Date.UTC(2026, 11, 1);
    const trialEndsAt = calculateTrialEndIso(startMs, TRIAL_DAYS);

    const day14 = resolveEffectiveSubscriptionStatus(
      { status: 'trialing', trialEndsAt, pastDueSince: null, currentPeriodEnd: null },
      startMs + 14 * DAY_MS
    );
    assert.equal(day14, 'trialing');
    assert.equal(isWorkspaceReadOnly(day14), false);

    const day15 = resolveEffectiveSubscriptionStatus(
      { status: 'trialing', trialEndsAt, pastDueSince: null, currentPeriodEnd: null },
      startMs + 15 * DAY_MS
    );
    assert.equal(day15, 'expired');
    assert.equal(isWorkspaceReadOnly(day15), true);
  });

  it('enforces past_due 7-day grace period before moving to expired read-only', () => {
    const pastDueMs = Date.UTC(2026, 11, 1);
    const pastDueSince = new Date(pastDueMs).toISOString();

    const withinGrace = resolveEffectiveSubscriptionStatus(
      { status: 'past_due', trialEndsAt: null, pastDueSince, currentPeriodEnd: null },
      pastDueMs + (PAST_DUE_GRACE_DAYS - 1) * DAY_MS
    );
    assert.equal(withinGrace, 'past_due');
    assert.equal(isWorkspaceReadOnly(withinGrace), false);

    const afterGrace = resolveEffectiveSubscriptionStatus(
      { status: 'past_due', trialEndsAt: null, pastDueSince, currentPeriodEnd: null },
      pastDueMs + PAST_DUE_GRACE_DAYS * DAY_MS
    );
    assert.equal(afterGrace, 'expired');
    assert.equal(isWorkspaceReadOnly(afterGrace), true);
  });

  it('keeps access on canceled subscriptions until currentPeriodEnd', () => {
    const nowMs = Date.UTC(2026, 11, 1);
    const currentPeriodEnd = new Date(nowMs + 10 * DAY_MS).toISOString();

    assert.equal(
      resolveEffectiveSubscriptionStatus(
        { status: 'canceled', trialEndsAt: null, pastDueSince: null, currentPeriodEnd },
        nowMs + 5 * DAY_MS
      ),
      'canceled'
    );
    assert.equal(
      resolveEffectiveSubscriptionStatus(
        { status: 'canceled', trialEndsAt: null, pastDueSince: null, currentPeriodEnd },
        nowMs + 10 * DAY_MS
      ),
      'expired'
    );
  });
});

describe('Plan Limits, hasPlanAccess & Downgrade Warnings', () => {
  it('combines subscription status, plan feature, and RBAC role permission in hasPlanAccess()', () => {
    assert.equal(hasPlanAccess('pro', 'whiteLabel', 'active', true), true);
    assert.equal(hasPlanAccess('free', 'whiteLabel', 'active', true), false);
    assert.equal(hasPlanAccess('promax', 'whiteLabel', 'active', false), false);
    assert.equal(hasPlanAccess('promax', 'whiteLabel', 'expired', true), false);
    assert.equal(hasPlanAccess('promax', 'priorityBackfillSupport', 'active', true), true);
    assert.equal(hasPlanAccess('pro', 'priorityBackfillSupport', 'active', true), false);
  });

  it('enforces plan resource limits and blocks creation when expired', () => {
    const ok = canCreateByLimit('free', 'clients', 2, 'trialing');
    assert.equal(ok.allowed, true);

    const capped = canCreateByLimit('free', 'clients', 3, 'trialing');
    assert.equal(capped.allowed, false);
    assert.match(capped.reason, /limit/i);

    const expired = canCreateByLimit('promax', 'clients', 0, 'expired');
    assert.equal(expired.allowed, false);
    assert.match(expired.reason, /read-only/i);
  });

  it('warns when downgrading while current usage exceeds the new plan limits', () => {
    const warnings = getDowngradeWarnings('free', {
      clients: 8,
      seats: 6,
      integrations: 3,
      aiUsagePerMonth: 142,
      savedReports: 4,
    });
    const resources = warnings.map((w) => w.resource);
    assert.ok(resources.includes('clients'));
    assert.ok(resources.includes('seats'));
    assert.ok(resources.includes('aiUsagePerMonth'));
    assert.ok(!resources.includes('savedReports'));
  });
});

describe('Mock Payment Provider & Idempotent Webhooks', () => {
  it('computes GST order totals from config and handles success/failure outcomes', async () => {
    const provider = new MockPaymentProvider();
    const totals = calculateOrderTotals('pro', 'monthly', GST_RATE_PCT);
    assert.equal(totals.subtotalInr, 2999);
    assert.equal(totals.gstRatePct, 18);
    assert.equal(totals.totalInr, totals.subtotalInr + totals.gstAmountInr);

    const session = await provider.createCheckout({
      orgId: 'org_test_1',
      planId: 'pro',
      billingCycle: 'monthly',
    });
    assert.equal(session.totalInr, totals.totalInr);
    assert.equal(session.isDemo, true);

    const failed = await provider.confirmPayment({
      sessionId: session.sessionId,
      outcome: 'failed',
    });
    assert.equal(failed.status, 'failed');
    assert.ok(failed.failureReason);

    const retrySession = await provider.createCheckout({
      orgId: 'org_test_1',
      planId: 'pro',
      billingCycle: 'monthly',
    });
    const ok = await provider.confirmPayment({
      sessionId: retrySession.sessionId,
      outcome: 'succeeded',
    });
    assert.equal(ok.status, 'succeeded');
  });

  it('ignores duplicate webhook eventIds (idempotency)', async () => {
    const provider = new MockPaymentProvider();
    const evt = {
      eventId: 'evt_idempotent_123',
      type: 'payment.succeeded' as const,
      orgId: 'org_test_1',
      planId: 'pro' as const,
      billingCycle: 'monthly' as const,
      occurredAt: new Date().toISOString(),
    };
    const first = await provider.handleWebhook(evt);
    assert.equal(first.processed, true);
    assert.equal(first.duplicateIgnored, false);

    const second = await provider.handleWebhook(evt);
    assert.equal(second.processed, false);
    assert.equal(second.duplicateIgnored, true);
    assert.equal(second.status, 'ignored_duplicate');
  });
});

describe('Firestore Security Rules — Client Cannot Write Billing Fields', () => {
  const rules = readFileSync(resolve(process.cwd(), 'firestore.rules'), 'utf8');

  it('blocks clients from setting plan, status, trial dates, or currentPeriodEnd on create', () => {
    assert.match(
      rules,
      /!incoming\(\)\.keys\(\)\.hasAny\(\['plan', 'status', 'billingCycle', 'trialStartedAt', 'trialEndsAt', 'currentPeriodEnd', 'pastDueSince', 'cancelAtPeriodEnd', 'pendingDowngradePlan'\]\)/
    );
  });

  it('excludes all subscription and billing fields from organization allow update', () => {
    const orgMatch = rules.match(/match \/organizations\/\{orgId\}\s*\{[\s\S]*?allow delete: if false;/);
    assert.ok(orgMatch, 'organizations match block missing');
    const updateMatch = orgMatch[0].match(/affectedKeys\(\)\.hasOnly\(\[([^\]]+)\]\)/);
    assert.ok(updateMatch, 'organization affectedKeys().hasOnly() missing');
    const writableFields = updateMatch[1];
    for (const forbidden of [
      "'plan'",
      "'status'",
      "'billingCycle'",
      "'trialStartedAt'",
      "'trialEndsAt'",
      "'currentPeriodEnd'",
      "'pastDueSince'",
      "'cancelAtPeriodEnd'",
      "'pendingDowngradePlan'",
      "'chosenPlan'",
    ]) {
      assert.ok(
        !writableFields.includes(forbidden),
        `Client must NOT be allowed to update ${forbidden} on organizations`
      );
    }
  });

  it('locks invoices, payments, and _processedWebhookEvents against all client writes', () => {
    assert.match(rules, /match \/invoices\/\{invoiceId\}[\s\S]*?allow create, update, delete: if false;/);
    assert.match(rules, /match \/payments\/\{paymentId\}[\s\S]*?allow create, update, delete: if false;/);
    assert.match(rules, /match \/_processedWebhookEvents\/\{eventId\}\s*\{\s*allow read, write: if false;/);
  });
});
