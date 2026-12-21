// Replace placeholder prices before launch.
// Single source of truth for plan names, placeholder pricing, trial length,
// limits, feature comparison rows, and plan-access checks used by:
// - /pricing (PricingPage)
// - /billing (BillingPage)
// - Signup plan selection & workspace plan gating

export type PlanId = 'free' | 'pro' | 'promax';
export type BillingInterval = 'monthly' | 'yearly';
export type SupportedPlanCurrency = 'INR' | 'USD' | 'EUR' | 'GBP';

export const TRIAL_DAYS = 15;
export const PAST_DUE_GRACE_DAYS = 7;
export const TRIAL_REMINDER_DAYS = [5, 2, 0] as const;
export const GST_RATE_PCT = 18;
export const PRICING_ARE_PLACEHOLDERS = true;

export type SubscriptionStatus = 'trialing' | 'active' | 'past_due' | 'expired' | 'canceled';
export type BillingCycle = BillingInterval;
export type LimitResource = 'clients' | 'seats' | 'integrations' | 'aiUsagePerMonth' | 'savedReports';

export interface SubscriptionState {
  plan: PlanId;
  status: SubscriptionStatus;
  billingCycle: BillingCycle;
  trialStartedAt: string | null;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
  pastDueSince: string | null;
  cancelAtPeriodEnd: boolean;
  pendingDowngradePlan: PlanId | null;
  accountType: 'company' | 'solo';
  updatedBySource: 'backend' | 'demo_service';
}

export interface BillingUsageSnapshot {
  clients: number;
  seats: number;
  integrations: number;
  aiUsagePerMonth: number;
  savedReports: number;
}

export interface DowngradeWarning {
  resource: LimitResource;
  label: string;
  current: number;
  newLimit: number;
  message: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Computes trial end ISO strictly from a server-provided start timestamp.
 */
export function calculateTrialEndIso(
  trialStartedAtMs: number,
  trialDays: number = TRIAL_DAYS
): string {
  return new Date(trialStartedAtMs + trialDays * DAY_MS).toISOString();
}

export function calculateGraceEndIso(
  pastDueSinceMs: number,
  graceDays: number = PAST_DUE_GRACE_DAYS
): string {
  return new Date(pastDueSinceMs + graceDays * DAY_MS).toISOString();
}

export function calculatePeriodEndIso(
  startMs: number,
  cycle: BillingCycle
): string {
  const days = cycle === 'yearly' ? 365 : 30;
  return new Date(startMs + days * DAY_MS).toISOString();
}

/**
 * Returns ceiling whole days remaining until targetIso (0 when expired or invalid).
 * Callers must pass a server timestamp for authoritative decisions.
 */
export function calculateDaysRemaining(
  targetIso: string | number | null | undefined,
  nowMs: number
): number {
  if (targetIso === null || targetIso === undefined) return 0;
  const endMs = typeof targetIso === 'number' ? targetIso : Date.parse(targetIso);
  if (!Number.isFinite(endMs)) return 0;
  const diff = endMs - nowMs;
  if (diff <= 0) return 0;
  return Math.ceil(diff / DAY_MS);
}

/**
 * In-app trial reminder milestones: 5 days left, 2 days left, and last day (<= 1 day).
 */
export function getTrialReminderLevel(
  daysLeft: number,
  status: SubscriptionStatus
): '5_days' | '2_days' | 'last_day' | null {
  if (status !== 'trialing') return null;
  if (daysLeft <= 1) return 'last_day';
  if (daysLeft <= 2) return '2_days';
  if (daysLeft <= 5) return '5_days';
  return null;
}

/**
 * Resolves effective status using a reference timestamp (never mutate DB directly from browser clock).
 * - trialing past trialEndsAt -> expired
 * - past_due past pastDueSince + PAST_DUE_GRACE_DAYS -> expired
 * - canceled past currentPeriodEnd -> expired
 */
export function resolveEffectiveSubscriptionStatus(
  sub: Pick<SubscriptionState, 'status' | 'trialEndsAt' | 'pastDueSince' | 'currentPeriodEnd'>,
  nowMs: number
): SubscriptionStatus {
  if (sub.status === 'expired') return 'expired';
  if (sub.status === 'trialing' && sub.trialEndsAt) {
    const endMs = Date.parse(sub.trialEndsAt);
    if (Number.isFinite(endMs) && nowMs >= endMs) return 'expired';
  }
  if (sub.status === 'past_due' && sub.pastDueSince) {
    const graceEndMs = Date.parse(sub.pastDueSince) + PAST_DUE_GRACE_DAYS * DAY_MS;
    if (Number.isFinite(graceEndMs) && nowMs >= graceEndMs) return 'expired';
  }
  if (sub.status === 'canceled' && sub.currentPeriodEnd) {
    const periodEndMs = Date.parse(sub.currentPeriodEnd);
    if (Number.isFinite(periodEndMs) && nowMs >= periodEndMs) return 'expired';
  }
  return sub.status;
}

export function isWorkspaceReadOnly(status: SubscriptionStatus): boolean {
  return status === 'expired';
}

export function calculateOrderTotals(
  planId: PlanId,
  cycle: BillingCycle,
  gstRatePct: number = GST_RATE_PCT
): { subtotalInr: number; gstRatePct: number; gstAmountInr: number; totalInr: number } {
  const plan = getPlanConfig(planId);
  const subtotalInr = getPlanPriceInr(plan, cycle);
  const gstAmountInr = Math.round((subtotalInr * gstRatePct) / 100);
  return {
    subtotalInr,
    gstRatePct,
    gstAmountInr,
    totalInr: subtotalInr + gstAmountInr,
  };
}

export function getDowngradeWarnings(
  targetPlanId: PlanId,
  usage: BillingUsageSnapshot
): DowngradeWarning[] {
  const target = getPlanConfig(targetPlanId);
  const checks: Array<{ resource: LimitResource; label: string; current: number; newLimit: number }> = [
    { resource: 'clients', label: 'Clients', current: usage.clients, newLimit: target.limits.clients },
    { resource: 'seats', label: 'Team seats', current: usage.seats, newLimit: target.limits.seats },
    { resource: 'integrations', label: 'Integrations', current: usage.integrations, newLimit: target.limits.integrations },
    { resource: 'aiUsagePerMonth', label: 'AI prompts / mo', current: usage.aiUsagePerMonth, newLimit: target.limits.aiUsagePerMonth },
    { resource: 'savedReports', label: 'Saved reports', current: usage.savedReports, newLimit: target.limits.savedReports },
  ];

  return checks
    .filter((c) => c.current > c.newLimit)
    .map((c) => ({
      ...c,
      message: `${c.label}: currently using ${c.current}, which exceeds the ${target.name} limit of ${c.newLimit}.`,
    }));
}

export interface LimitCheckResult {
  allowed: boolean;
  limit: number;
  current: number;
  reason: string;
}

export function canCreateByLimit(
  planId: PlanId,
  resource: LimitResource,
  currentCount: number,
  status: SubscriptionStatus = 'active'
): LimitCheckResult {
  const plan = getPlanConfig(planId);
  const limit = plan.limits[resource];
  if (isWorkspaceReadOnly(status)) {
    return {
      allowed: false,
      limit,
      current: currentCount,
      reason: 'Your subscription has expired (read-only mode). Choose a plan in Billing to create or edit records.',
    };
  }
  if (currentCount >= limit) {
    const labels: Record<LimitResource, string> = {
      clients: 'clients',
      seats: 'team seats',
      integrations: 'integrations',
      aiUsagePerMonth: 'monthly AI prompts',
      savedReports: 'saved reports',
    };
    return {
      allowed: false,
      limit,
      current: currentCount,
      reason: `You have reached the ${plan.name} limit of ${limit} ${labels[resource]}. Upgrade your plan to add more.`,
    };
  }
  return {
    allowed: true,
    limit,
    current: currentCount,
    reason: 'Within plan limit.',
  };
}

/**
 * Placeholder FX conversion rates from INR so a future currency switcher
 * can plug in real localized price books without changing UI components.
 */
const PLACEHOLDER_FX_FROM_INR: Record<SupportedPlanCurrency, number> = {
  INR: 1,
  USD: 0.012,
  EUR: 0.011,
  GBP: 0.0094,
};

export interface PlanLimits {
  clients: number;
  clientsLabel: string;
  seats: number;
  seatsLabel: string;
  integrations: number;
  integrationsLabel: string;
  syncFrequencyLabel: string;
  aiUsagePerMonth: number;
  aiUsageLabel: string;
  savedReports: number;
  savedReportsLabel: string;
  whiteLabel: boolean;
  whiteLabelLabel: string;
  supportLevel: string;
}

export interface PlanFeatures {
  multiChannelAnalytics: boolean;
  leadCrmAndConsent: boolean;
  contentCalendar: boolean;
  approvalsAndAuditLog: boolean;
  scheduledReports: boolean;
  advancedRoleGovernance: boolean;
  priorityBackfillSupport: boolean;
}

export interface PlanConfig {
  id: PlanId;
  name: string;
  tagline: string;
  description: string;
  badge?: string;
  monthlyInr: number; // Replace placeholder prices before launch.
  yearlyInr: number; // Replace placeholder prices before launch. (total billed annually)
  ctaLabel: string;
  signupUrl: string;
  trialNote?: string;
  limits: PlanLimits;
  features: PlanFeatures;
  cardHighlights: string[];
}

export const PLAN_ORDER: PlanId[] = ['free', 'pro', 'promax'];

export const PLANS: Record<PlanId, PlanConfig> = {
  free: {
    id: 'free',
    name: 'Free',
    tagline: '15 days, any user, no conditions.',
    description:
      'Full access during the 15 days. After 15 days the account becomes read-only until a paid plan is chosen, and data is kept.',
    monthlyInr: 0, // Replace placeholder prices before launch.
    yearlyInr: 0, // Replace placeholder prices before launch.
    ctaLabel: 'Start free trial',
    signupUrl: '/signup?plan=free',
    trialNote: 'No card required · Read-only after 15 days',
    limits: {
      clients: 3,
      clientsLabel: 'Up to 3 clients (15-day trial)',
      seats: 5,
      seatsLabel: 'Up to 5 team seats',
      integrations: 3,
      integrationsLabel: '3 connector slots (DEMO)',
      syncFrequencyLabel: 'Daily snapshot (DEMO)',
      aiUsagePerMonth: 50,
      aiUsageLabel: '50 Copilot prompts / mo (DEMO)',
      savedReports: 10,
      savedReportsLabel: 'Up to 10 saved reports',
      whiteLabel: false,
      whiteLabelLabel: 'Standard DigiManagePro footer',
      supportLevel: 'Community & docs',
    },
    features: {
      multiChannelAnalytics: true,
      leadCrmAndConsent: true,
      contentCalendar: true,
      approvalsAndAuditLog: true,
      scheduledReports: true,
      advancedRoleGovernance: true,
      priorityBackfillSupport: false,
    },
    cardHighlights: [
      'Full workspace access for 15 days',
      'No credit or debit card required',
      'Data is kept if trial expires (read-only)',
      'Up to 3 clients and 5 team seats',
    ],
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    tagline: 'For growing agencies and companies.',
    description:
      'Built for teams managing active client portfolios, lead workflows, approvals, and recurring client reports.',
    monthlyInr: 2999, // Replace placeholder prices before launch.
    yearlyInr: 29990, // Replace placeholder prices before launch. (2 months free equivalent)
    ctaLabel: 'Choose Pro',
    signupUrl: '/signup?plan=pro',
    limits: {
      clients: 12,
      clientsLabel: 'Up to 12 clients',
      seats: 15,
      seatsLabel: 'Up to 15 team seats',
      integrations: 12,
      integrationsLabel: '12 connector slots (DEMO / planned)',
      syncFrequencyLabel: 'Every 6 hours (when live)',
      aiUsagePerMonth: 500,
      aiUsageLabel: '500 Copilot prompts / mo',
      savedReports: 50,
      savedReportsLabel: 'Up to 50 saved reports',
      whiteLabel: true,
      whiteLabelLabel: 'Basic branding (logo & footer)',
      supportLevel: 'Email support (business hours)',
    },
    features: {
      multiChannelAnalytics: true,
      leadCrmAndConsent: true,
      contentCalendar: true,
      approvalsAndAuditLog: true,
      scheduledReports: true,
      advancedRoleGovernance: true,
      priorityBackfillSupport: false,
    },
    cardHighlights: [
      'Up to 12 clients and 15 team seats',
      '6-hour sync cadence (when live connectors launch)',
      '500 Copilot prompts / mo quota',
      'Basic white-label logo & report footer',
    ],
  },
  promax: {
    id: 'promax',
    name: 'Pro Max',
    tagline: 'Everything in Pro, plus higher limits and advanced features.',
    description:
      'Designed for larger multi-brand agencies and companies requiring expanded quotas, full white-label branding, and priority support.',
    badge: 'Most complete',
    monthlyInr: 7999, // Replace placeholder prices before launch.
    yearlyInr: 79990, // Replace placeholder prices before launch. (2 months free equivalent)
    ctaLabel: 'Choose Pro Max',
    signupUrl: '/signup?plan=promax',
    limits: {
      clients: 40,
      clientsLabel: 'Up to 40 clients',
      seats: 50,
      seatsLabel: 'Up to 50 team seats',
      integrations: 40,
      integrationsLabel: '40 connector slots (DEMO / planned)',
      syncFrequencyLabel: 'Every 1 hour (when live)',
      aiUsagePerMonth: 2500,
      aiUsageLabel: '2,500 Copilot prompts / mo',
      savedReports: 200,
      savedReportsLabel: 'Up to 200 saved reports',
      whiteLabel: true,
      whiteLabelLabel: 'Full white-label portal & report theme',
      supportLevel: 'Priority email & onboarding support',
    },
    features: {
      multiChannelAnalytics: true,
      leadCrmAndConsent: true,
      contentCalendar: true,
      approvalsAndAuditLog: true,
      scheduledReports: true,
      advancedRoleGovernance: true,
      priorityBackfillSupport: true,
    },
    cardHighlights: [
      'Everything in Pro, plus higher quotas',
      'Up to 40 clients and 50 team seats',
      '1-hour sync cadence (when live connectors launch)',
      'Full white-label branding & priority support',
    ],
  },
};

export interface PlanComparisonRow {
  id: string;
  group: 'Limits & Quotas' | 'Platform Features';
  label: string;
  note?: string;
  getValue: (plan: PlanConfig) => string | boolean;
}

export const PLAN_COMPARISON_ROWS: PlanComparisonRow[] = [
  { id: 'clients', group: 'Limits & Quotas', label: 'Clients', getValue: (p) => p.limits.clientsLabel },
  { id: 'seats', group: 'Limits & Quotas', label: 'Team seats', getValue: (p) => p.limits.seatsLabel },
  { id: 'integrations', group: 'Limits & Quotas', label: 'Integrations', note: 'Subject to provider approvals', getValue: (p) => p.limits.integrationsLabel },
  { id: 'syncFrequency', group: 'Limits & Quotas', label: 'Sync frequency', getValue: (p) => p.limits.syncFrequencyLabel },
  { id: 'aiUsage', group: 'Limits & Quotas', label: 'AI usage per month', note: 'Capped monthly quota; DEMO mode today', getValue: (p) => p.limits.aiUsageLabel },
  { id: 'savedReports', group: 'Limits & Quotas', label: 'Saved reports', getValue: (p) => p.limits.savedReportsLabel },
  { id: 'whiteLabel', group: 'Limits & Quotas', label: 'White-label branding', getValue: (p) => p.limits.whiteLabelLabel },
  { id: 'supportLevel', group: 'Limits & Quotas', label: 'Support level', getValue: (p) => p.limits.supportLevel },
  { id: 'multiChannelAnalytics', group: 'Platform Features', label: 'Google Ads, Meta Ads & GA4 dashboards', note: 'DEMO adapters until live approvals', getValue: (p) => p.features.multiChannelAnalytics },
  { id: 'leadCrmAndConsent', group: 'Platform Features', label: 'Lead CRM & consent tracking', getValue: (p) => p.features.leadCrmAndConsent },
  { id: 'contentCalendar', group: 'Platform Features', label: 'Content calendar & review flow', getValue: (p) => p.features.contentCalendar },
  { id: 'approvalsAndAuditLog', group: 'Platform Features', label: 'Approvals inbox & audit trail', getValue: (p) => p.features.approvalsAndAuditLog },
  { id: 'scheduledReports', group: 'Platform Features', label: 'Scheduled report previews & CSV export', getValue: (p) => p.features.scheduledReports },
  { id: 'advancedRoleGovernance', group: 'Platform Features', label: '10-role RBAC & cost-field restrictions', getValue: (p) => p.features.advancedRoleGovernance },
  { id: 'priorityBackfillSupport', group: 'Platform Features', label: 'Priority backfill & onboarding assistance', getValue: (p) => p.features.priorityBackfillSupport },
];

export function getPlanConfig(planId: string | null | undefined): PlanConfig {
  if (planId === 'pro') return PLANS.pro;
  if (planId === 'promax') return PLANS.promax;
  return PLANS.free;
}

export function getPlanPriceInr(plan: PlanConfig, interval: BillingInterval): number {
  return interval === 'yearly' ? plan.yearlyInr : plan.monthlyInr;
}

export function formatPlanPrice(
  amountInr: number,
  currency: SupportedPlanCurrency = 'INR'
): string {
  if (amountInr <= 0) {
    return currency === 'INR' ? '₹0' : currency === 'USD' ? '$0' : currency === 'EUR' ? '€0' : '£0';
  }
  const converted = Math.round(amountInr * PLACEHOLDER_FX_FROM_INR[currency]);
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(converted);
}

/**
 * Helper used by pricing/billing UI to estimate yearly savings relative to 12 monthly payments.
 */
export function getYearlySavingsPct(plan: PlanConfig): number {
  const fullYear = plan.monthlyInr * 12;
  if (fullYear <= 0 || plan.yearlyInr >= fullYear) return 0;
  return Math.round(((fullYear - plan.yearlyInr) / fullYear) * 100);
}

/**
 * Single source check for plan-gated features combined with subscription status
 * and optional RBAC role permission check.
 */
export function hasPlanAccess(
  planId: PlanId,
  feature: keyof PlanFeatures | 'whiteLabel',
  subscriptionStatus: SubscriptionStatus = 'active',
  roleAllowed: boolean = true
): boolean {
  if (!roleAllowed) return false;
  if (subscriptionStatus === 'expired') return false;
  const plan = PLANS[planId] ?? PLANS.free;
  if (feature === 'whiteLabel') return plan.limits.whiteLabel;
  return Boolean(plan.features[feature]);
}
