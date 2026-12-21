/**
 * Payment Provider Abstraction Interface (Part 4)
 *
 * SECURITY RULE (CRITICAL):
 * - Real payment confirmation MUST come from a verified server-side webhook
 *   (e.g., Razorpay HMAC-SHA256 / Stripe Webhook Signature verified inside Cloud Functions).
 * - NEVER trust a browser redirect, client callback, or client-supplied status/amount
 *   to unlock paid features in production.
 * - Webhook handlers MUST be idempotent: record every processed `eventId` atomically
 *   inside `_processedWebhookEvents/{eventId}` and ignore duplicates safely.
 */
import type { BillingCycle, PlanId } from '../config/plans';

export type PaymentProviderName = 'mock' | 'razorpay' | 'stripe';

export interface CreateCheckoutInput {
  orgId: string;
  planId: PlanId;
  billingCycle: BillingCycle;
  couponCode?: string;
  customerEmail?: string;
}

export interface CheckoutSession {
  sessionId: string;
  provider: PaymentProviderName;
  orgId: string;
  planId: PlanId;
  billingCycle: BillingCycle;
  subtotalInr: number;
  gstRatePct: number;
  gstAmountInr: number;
  totalInr: number;
  couponCode?: string;
  status: 'open' | 'succeeded' | 'failed' | 'canceled';
  isDemo: boolean;
  createdAt: string;
}

export interface ConfirmPaymentInput {
  sessionId: string;
  outcome: 'succeeded' | 'failed' | 'canceled';
  failureReason?: string;
}

export interface PaymentConfirmationResult {
  paymentId: string;
  sessionId: string;
  status: 'succeeded' | 'failed' | 'canceled';
  amountInr: number;
  methodLabel: string;
  reference: string;
  failureReason?: string;
  processedAt: string;
}

export interface CancelSubscriptionInput {
  orgId: string;
  reason?: string;
  immediate?: boolean;
}

export interface CancelSubscriptionResult {
  orgId: string;
  cancelAtPeriodEnd: boolean;
  effectiveAt: string;
  provider: PaymentProviderName;
}

export interface WebhookEventPayload {
  eventId: string;
  type: 'payment.succeeded' | 'payment.failed' | 'subscription.canceled' | 'invoice.past_due';
  orgId: string;
  sessionId?: string;
  planId?: PlanId;
  billingCycle?: BillingCycle;
  amountInr?: number;
  occurredAt: string;
  /**
   * In production (Razorpay / Stripe), raw signature header MUST be verified
   * server-side using the provider webhook secret from Secret Manager.
   */
  signature?: string;
}

export interface WebhookHandleResult {
  eventId: string;
  processed: boolean;
  duplicateIgnored: boolean;
  status: 'applied' | 'ignored_duplicate' | 'rejected';
  message: string;
}

export interface PaymentProvider {
  readonly name: PaymentProviderName;
  readonly isMock: boolean;
  createCheckout(input: CreateCheckoutInput): Promise<CheckoutSession>;
  confirmPayment(input: ConfirmPaymentInput): Promise<PaymentConfirmationResult>;
  cancelSubscription(input: CancelSubscriptionInput): Promise<CancelSubscriptionResult>;
  handleWebhook(event: WebhookEventPayload): Promise<WebhookHandleResult>;
}
