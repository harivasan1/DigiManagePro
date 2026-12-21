/**
 * MOCK Payment Provider (Part 4 / hardened in Part 5 QA — NO real API calls, NO keys)
 *
 * Implements the full PaymentProvider interface so Razorpay or Stripe
 * can be swapped in later without modifying UI components.
 *
 * SECURITY GUARDS:
 * - Refuses to run when ENV_CONFIG.isProd === true (fail-closed in production).
 * - confirmPayment() is idempotent per sessionId so double-clicks never create
 *   duplicate payment records or invoices.
 * - handleWebhook() is idempotent per eventId so replayed events are ignored safely.
 */
import { ENV_CONFIG } from '../config/env';
import { GST_RATE_PCT, calculateOrderTotals } from '../config/plans';
import type {
  CancelSubscriptionInput,
  CancelSubscriptionResult,
  CheckoutSession,
  ConfirmPaymentInput,
  CreateCheckoutInput,
  PaymentConfirmationResult,
  PaymentProvider,
  WebhookEventPayload,
  WebhookHandleResult,
} from './types';

export interface MockPaymentProviderOptions {
  /** Override ONLY used by isolated automated checks; never pass true in app code. */
  isProdOverride?: boolean;
}

export class MockPaymentProvider implements PaymentProvider {
  readonly name = 'mock' as const;
  readonly isMock = true;

  private readonly isProdMode: boolean;
  private sessions = new Map<string, CheckoutSession>();
  private confirmationsBySession = new Map<string, PaymentConfirmationResult>();
  private processedEventIds = new Set<string>();

  constructor(options: MockPaymentProviderOptions = {}) {
    this.isProdMode = options.isProdOverride ?? ENV_CONFIG.isProd;
  }

  private assertMockAllowed(): void {
    if (this.isProdMode) {
      throw new Error(
        'MockPaymentProvider is disabled in production mode (VITE_APP_ENV=production). Configure a verified server-side payment gateway.'
      );
    }
  }

  async createCheckout(input: CreateCheckoutInput): Promise<CheckoutSession> {
    this.assertMockAllowed();
    if (input.planId === 'free') {
      throw new Error('The Free 15-day trial requires no checkout or payment method.');
    }
    const totals = calculateOrderTotals(input.planId, input.billingCycle, GST_RATE_PCT);
    const session: CheckoutSession = {
      sessionId: `mock_cs_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      provider: 'mock',
      orgId: input.orgId,
      planId: input.planId,
      billingCycle: input.billingCycle,
      subtotalInr: totals.subtotalInr,
      gstRatePct: totals.gstRatePct,
      gstAmountInr: totals.gstAmountInr,
      totalInr: totals.totalInr,
      couponCode: input.couponCode?.trim() ? input.couponCode.trim().toUpperCase() : undefined,
      status: 'open',
      isDemo: true,
      createdAt: new Date().toISOString(),
    };
    this.sessions.set(session.sessionId, session);
    return session;
  }

  /**
   * Idempotent per sessionId: repeated/double-clicked calls return the exact
   * first confirmation result so two invoices can never be issued for one session.
   */
  async confirmPayment(input: ConfirmPaymentInput): Promise<PaymentConfirmationResult> {
    this.assertMockAllowed();
    const session = this.sessions.get(input.sessionId);
    if (!session) {
      throw new Error('Checkout session not found or expired. Please start checkout again.');
    }

    const existing = this.confirmationsBySession.get(input.sessionId);
    if (existing) {
      return existing;
    }

    const updated: CheckoutSession = {
      ...session,
      status: input.outcome,
    };
    this.sessions.set(session.sessionId, updated);

    const processedAt = new Date().toISOString();
    const result: PaymentConfirmationResult = {
      paymentId: `mock_pay_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      sessionId: session.sessionId,
      status: input.outcome,
      amountInr: session.totalInr,
      methodLabel: 'MOCK Simulator (No real charge)',
      reference: `MOCK-${session.planId.toUpperCase()}-${Date.now().toString().slice(-6)}`,
      failureReason:
        input.outcome === 'failed'
          ? input.failureReason || 'Simulated bank decline (MOCK mode — no card was charged).'
          : input.outcome === 'canceled'
          ? 'Payment canceled by user before confirmation.'
          : undefined,
      processedAt,
    };

    this.confirmationsBySession.set(input.sessionId, result);
    return result;
  }

  async cancelSubscription(input: CancelSubscriptionInput): Promise<CancelSubscriptionResult> {
    this.assertMockAllowed();
    return {
      orgId: input.orgId,
      cancelAtPeriodEnd: !input.immediate,
      effectiveAt: new Date().toISOString(),
      provider: 'mock',
    };
  }

  /**
   * Idempotent webhook handler: duplicate eventIds are safely ignored
   * so retried webhooks never double-charge, double-invoice, or double-activate.
   */
  async handleWebhook(event: WebhookEventPayload): Promise<WebhookHandleResult> {
    this.assertMockAllowed();
    if (!event.eventId || !event.orgId) {
      return {
        eventId: event.eventId ?? '',
        processed: false,
        duplicateIgnored: false,
        status: 'rejected',
        message: 'Webhook rejected: missing eventId or orgId.',
      };
    }

    if (this.processedEventIds.has(event.eventId)) {
      return {
        eventId: event.eventId,
        processed: false,
        duplicateIgnored: true,
        status: 'ignored_duplicate',
        message: `Duplicate webhook event "${event.eventId}" safely ignored (idempotent).`,
      };
    }

    this.processedEventIds.add(event.eventId);
    return {
      eventId: event.eventId,
      processed: true,
      duplicateIgnored: false,
      status: 'applied',
      message: `MOCK webhook "${event.type}" applied for org "${event.orgId}".`,
    };
  }

  hasProcessedEvent(eventId: string): boolean {
    return this.processedEventIds.has(eventId);
  }
}

export const mockPaymentProvider = new MockPaymentProvider();
