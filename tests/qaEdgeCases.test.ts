/**
 * Part 5 — QA Edge-Case, Idempotency, Production Guard & Auth Error Tests
 * Runs directly via:
 *   npx tsx --test tests/qaEdgeCases.test.ts
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  TRIAL_DAYS,
  calculateDaysRemaining,
  calculateTrialEndIso,
  getDowngradeWarnings,
  resolveEffectiveSubscriptionStatus,
} from '../src/config/plans';
import {
  canInviteTeamMember,
  parsePreselectedPlan,
} from '../src/config/accountSetup';
import { formatAuthError } from '../src/context/AuthContext';
import { MockPaymentProvider } from '../src/payments/mockPaymentProvider';
import { confirmMockCheckoutPayment, createMockCheckoutSession } from '../src/services/billingService';

describe('Trial Expiry Edge Cases (Exact Boundary & Timezones)', () => {
  it('stays trialing 1ms before trialEndsAt and expires exactly at trialEndsAt', () => {
    const startMs = Date.UTC(2026, 11, 1, 12, 0, 0, 0);
    const trialEndsAt = calculateTrialEndIso(startMs, TRIAL_DAYS);
    const endMs = Date.parse(trialEndsAt);

    assert.equal(
      resolveEffectiveSubscriptionStatus(
        { status: 'trialing', trialEndsAt, pastDueSince: null, currentPeriodEnd: null },
        endMs - 1
      ),
      'trialing'
    );
    assert.equal(calculateDaysRemaining(trialEndsAt, endMs - 1), 1);

    assert.equal(
      resolveEffectiveSubscriptionStatus(
        { status: 'trialing', trialEndsAt, pastDueSince: null, currentPeriodEnd: null },
        endMs
      ),
      'expired'
    );
    assert.equal(calculateDaysRemaining(trialEndsAt, endMs), 0);
  });

  it('compares timezone-offset ISO timestamps accurately (IST +05:30 vs EST -05:00 vs UTC)', () => {
    // 2026-12-16T05:30:00+05:30 === 2026-12-16T00:00:00Z === 2026-12-15T19:00:00-05:00
    const endIst = '2026-12-16T05:30:00+05:30';
    const utcBefore = Date.parse('2026-12-15T23:59:59Z');
    const utcExact = Date.parse('2026-12-16T00:00:00Z');
    const estExact = Date.parse('2026-12-15T19:00:00-05:00');

    assert.equal(
      resolveEffectiveSubscriptionStatus(
        { status: 'trialing', trialEndsAt: endIst, pastDueSince: null, currentPeriodEnd: null },
        utcBefore
      ),
      'trialing'
    );
    assert.equal(
      resolveEffectiveSubscriptionStatus(
        { status: 'trialing', trialEndsAt: endIst, pastDueSince: null, currentPeriodEnd: null },
        utcExact
      ),
      'expired'
    );
    assert.equal(
      resolveEffectiveSubscriptionStatus(
        { status: 'trialing', trialEndsAt: endIst, pastDueSince: null, currentPeriodEnd: null },
        estExact
      ),
      'expired'
    );
  });
});

describe('Signup & Seat-Limit Edge Cases', () => {
  it('returns clear message when repeating signup with an existing email', () => {
    const msg = formatAuthError({ code: 'auth/email-already-in-use' });
    assert.match(msg, /already exists/i);
  });

  it('formats Google Auth domain, popup, and JSON Firestore errors clearly', () => {
    assert.match(formatAuthError({ code: 'auth/unauthorized-domain' }), /Authorized domains/i);
    assert.match(formatAuthError({ code: 'auth/popup-blocked' }), /blocked the Google sign-in popup/i);
    assert.equal(formatAuthError({ code: 'auth/cancelled-popup-request' }), '');
    assert.match(
      formatAuthError({ code: 'auth/account-exists-with-different-credential' }),
      /different sign-in method/i
    );
    assert.equal(
      formatAuthError(new Error('{"error":"Permission denied.","authInfo":{"userId":"u1"}}')),
      'Permission denied.'
    );
  });

  it('handles invalid ?plan= query values safely by defaulting to free', () => {
    assert.equal(parsePreselectedPlan(''), 'free');
    assert.equal(parsePreselectedPlan('   '), 'free');
    assert.equal(parsePreselectedPlan('gold'), 'free');
    assert.equal(parsePreselectedPlan('free;drop'), 'free');
    assert.equal(parsePreselectedPlan('undefined'), 'free');
    assert.equal(parsePreselectedPlan('Pro'), 'pro');
    assert.equal(parsePreselectedPlan('PROMAX'), 'promax');
  });

  it('blocks Solo account from inviting a second seat even on Pro Max', () => {
    const gate = canInviteTeamMember({
      accountType: 'solo',
      chosenPlan: 'promax',
      currentMemberCount: 1,
    });
    assert.equal(gate.allowed, false);
    assert.equal(gate.seatLimit, 1);
    assert.equal(gate.upgradeRequired, true);
  });

  it('flags downgrade warnings when usage exceeds Pro or Free limits', () => {
    const proWarnings = getDowngradeWarnings('pro', {
      clients: 18,
      seats: 20,
      integrations: 5,
      aiUsagePerMonth: 620,
      savedReports: 12,
    });
    assert.deepEqual(
      proWarnings.map((w) => w.resource).sort(),
      ['aiUsagePerMonth', 'clients', 'seats']
    );
  });
});

describe('Double-Click Pay Idempotency & Production Guard', () => {
  it('never creates two invoices when confirmPayment or confirmMockCheckoutPayment is called twice for the same session', async () => {
    const provider = new MockPaymentProvider();
    const session = await provider.createCheckout({
      orgId: 'org_qa_1',
      planId: 'pro',
      billingCycle: 'monthly',
    });

    const first = await provider.confirmPayment({
      sessionId: session.sessionId,
      outcome: 'succeeded',
    });
    const second = await provider.confirmPayment({
      sessionId: session.sessionId,
      outcome: 'succeeded',
    });
    assert.equal(first.paymentId, second.paymentId, 'confirmPayment must be idempotent per sessionId');
    assert.equal(first.reference, second.reference);

    // Service-layer test with in-memory localStorage mock
    const mem = new Map<string, string>();
    const prevWindow = (globalThis as { window?: unknown }).window;
    (globalThis as { window?: unknown }).window = {
      localStorage: {
        getItem: (k: string) => mem.get(k) ?? null,
        setItem: (k: string, v: string) => {
          mem.set(k, v);
        },
        removeItem: (k: string) => {
          mem.delete(k);
        },
      },
    };
    try {
      const s = await createMockCheckoutSession({
        orgId: 'org_qa_1',
        planId: 'promax',
        billingCycle: 'monthly',
      });
      const r1 = await confirmMockCheckoutPayment({
        orgId: 'org_qa_1',
        session: s,
        outcome: 'succeeded',
        actor: 'QA Owner',
        role: 'Agency Owner',
        accountType: 'company',
      });
      const invoicesAfterFirst = r1.store.invoices.length;
      const paymentsAfterFirst = r1.store.payments.length;

      const r2 = await confirmMockCheckoutPayment({
        orgId: 'org_qa_1',
        session: s,
        outcome: 'succeeded',
        actor: 'QA Owner',
        role: 'Agency Owner',
        accountType: 'company',
      });
      assert.equal(r2.store.invoices.length, invoicesAfterFirst, 'Double-click must NOT create a second invoice');
      assert.equal(r2.store.payments.length, paymentsAfterFirst, 'Double-click must NOT create a second payment row');
    } finally {
      (globalThis as { window?: unknown }).window = prevWindow;
    }
  });

  it('refuses to run MockPaymentProvider when production mode is enabled', async () => {
    const prodMock = new MockPaymentProvider({ isProdOverride: true });
    await assert.rejects(
      () =>
        prodMock.createCheckout({
          orgId: 'org_prod',
          planId: 'pro',
          billingCycle: 'monthly',
        }),
      /disabled in production mode/i
    );
    await assert.rejects(
      () => prodMock.confirmPayment({ sessionId: 'cs_any', outcome: 'succeeded' }),
      /disabled in production mode/i
    );
    await assert.rejects(
      () => prodMock.cancelSubscription({ orgId: 'org_prod' }),
      /disabled in production mode/i
    );
    await assert.rejects(
      () =>
        prodMock.handleWebhook({
          eventId: 'evt_1',
          type: 'payment.succeeded',
          orgId: 'org_prod',
          occurredAt: new Date().toISOString(),
        }),
      /disabled in production mode/i
    );
  });

  it('keeps handlePaymentWebhook fail-closed outside emulator/mock mode', () => {
    const src = readFileSync(resolve(process.cwd(), 'functions/src/billing.ts'), 'utf8');
    assert.match(src, /ALLOW_MOCK_BILLING_WEBHOOK/);
    assert.match(src, /res\.status\(501\)/);
  });
});
