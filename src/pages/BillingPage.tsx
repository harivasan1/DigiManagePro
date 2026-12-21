import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CreditCard,
  Download,
  Lock,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  GST_RATE_PCT,
  PAST_DUE_GRACE_DAYS,
  PLAN_ORDER,
  PLANS,
  calculateOrderTotals,
  formatPlanPrice,
  getDowngradeWarnings,
  getPlanConfig,
  getPlanPriceInr,
  getYearlySavingsPct,
  type BillingCycle,
  type PlanId,
} from '../config/plans';
import { useBilling } from '../context/BillingContext';
import { useWorkspace } from '../context/WorkspaceContext';
import type { CheckoutSession, PaymentConfirmationResult } from '../payments/types';
import {
  Badge,
  Breadcrumbs,
  Button,
  EmptyState,
  Input,
  PageErrorState,
  PageLoadingState,
  PageStateBar,
  PermissionDeniedState,
} from '../components/ui';

const PLAN_RANK: Record<PlanId, number> = { free: 0, pro: 1, promax: 2 };

export function BillingPage() {
  const navigate = useNavigate();
  const { can, deniedReason, previewState, setPreviewState, pushToast } = useWorkspace();
  const {
    subscription,
    effectiveStatus,
    isReadOnly,
    daysLeft,
    graceDaysLeft,
    reminderLevel,
    usage,
    invoices,
    payments,
    startFreeTrial,
    startCheckout,
    confirmMockPayment,
    scheduleDowngrade,
    cancelSubscription,
    applyDemoPreset,
  } = useBilling();

  const [cycle, setCycle] = useState<BillingCycle>(subscription.billingCycle);
  const [busy, setBusy] = useState(false);
  const [billingContact, setBillingContact] = useState('billing@demo-agency.example');

  // Checkout modal state
  const [checkoutPlan, setCheckoutPlan] = useState<PlanId | null>(null);
  const [couponCode, setCouponCode] = useState('');
  const [activeSession, setActiveSession] = useState<CheckoutSession | null>(null);
  const [checkoutError, setCheckoutError] = useState('');
  const [paymentResult, setPaymentResult] = useState<PaymentConfirmationResult | null>(null);

  // Downgrade / Cancel modals
  const [downgradeTarget, setDowngradeTarget] = useState<PlanId | null>(null);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  // Synchronous ref lock prevents rapid double-clicks within the same React tick
  const paymentInFlightRef = useRef(false);

  // Keyboard accessibility: close active modal on Escape
  useEffect(() => {
    const anyOpen = Boolean(checkoutPlan || downgradeTarget || cancelModalOpen);
    if (!anyOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCheckoutPlan(null);
        setActiveSession(null);
        setCheckoutError('');
        setDowngradeTarget(null);
        setCancelModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cancelModalOpen, checkoutPlan, downgradeTarget]);

  const canView = can('billing:view');
  const canManage = can('billing:manage');
  const currentPlan = getPlanConfig(subscription.plan);

  const effectiveDenied = previewState === 'denied' || !canView;

  const statusBadgeVariant = (
    effectiveStatus === 'active'
      ? 'success'
      : effectiveStatus === 'trialing'
      ? reminderLevel === 'last_day' || reminderLevel === '2_days'
        ? 'error'
        : 'brand'
      : effectiveStatus === 'past_due'
      ? 'warning'
      : effectiveStatus === 'expired'
      ? 'error'
      : 'neutral'
  ) as 'success' | 'brand' | 'warning' | 'error' | 'neutral';

  const statusLabel: Record<typeof effectiveStatus, string> = {
    trialing: 'Trialing',
    active: 'Active',
    past_due: 'Past due',
    expired: 'Expired (Read-only)',
    canceled: 'Canceled',
  };

  const handleOpenPlanAction = async (targetId: PlanId) => {
    if (!canManage) return;
    setCheckoutError('');
    setPaymentResult(null);
    setActiveSession(null);

    if (targetId === 'free') {
      if (subscription.plan === 'free' && effectiveStatus === 'expired') {
        setBusy(true);
        try {
          await startFreeTrial();
          pushToast({
            title: 'Free 15-day trial restarted (DEMO)',
            description: 'No card required. All features unlocked for 15 days.',
            variant: 'success',
          });
        } finally {
          setBusy(false);
        }
        return;
      }
      if (PLAN_RANK[targetId] < PLAN_RANK[subscription.plan]) {
        setDowngradeTarget(targetId);
      }
      return;
    }

    if (PLAN_RANK[targetId] < PLAN_RANK[subscription.plan] && effectiveStatus === 'active') {
      setDowngradeTarget(targetId);
      return;
    }

    setCheckoutPlan(targetId);
  };

  const handleBeginMockCheckout = async () => {
    if (!checkoutPlan || checkoutPlan === 'free' || paymentInFlightRef.current) return;
    paymentInFlightRef.current = true;
    setCheckoutError('');
    setPaymentResult(null);
    setBusy(true);
    try {
      const session = await startCheckout(checkoutPlan, cycle, couponCode);
      setActiveSession(session);
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'Unable to start checkout.');
    } finally {
      setBusy(false);
      paymentInFlightRef.current = false;
    }
  };

  const handleSimulateOutcome = async (outcome: 'succeeded' | 'failed' | 'canceled') => {
    if (!activeSession || paymentInFlightRef.current) return;
    paymentInFlightRef.current = true;
    setCheckoutError('');
    setBusy(true);
    try {
      const result = await confirmMockPayment(activeSession, outcome);
      setPaymentResult(result);
      if (result.status === 'succeeded') {
        pushToast({
          title: `Payment accepted — ${getPlanConfig(activeSession.planId).name} active (DEMO)`,
          description: 'Invoice created, audit log recorded, and plan features unlocked.',
          variant: 'success',
        });
        setCheckoutPlan(null);
        setActiveSession(null);
        setCouponCode('');
        navigate('/');
      } else {
        setCheckoutError(
          result.failureReason ?? 'Payment was not completed. Your previous plan and access remain unchanged.'
        );
      }
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'Payment confirmation failed.');
    } finally {
      setBusy(false);
      paymentInFlightRef.current = false;
    }
  };

  const handleConfirmDowngrade = async () => {
    if (!downgradeTarget) return;
    setBusy(true);
    try {
      await scheduleDowngrade(downgradeTarget);
      pushToast({
        title: `Downgrade to ${getPlanConfig(downgradeTarget).name} scheduled (DEMO)`,
        description: 'Takes effect at the end of your current billing period.',
        variant: 'info',
      });
      setDowngradeTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmCancel = async () => {
    setBusy(true);
    try {
      await cancelSubscription(cancelReason);
      pushToast({
        title: 'Subscription canceled (DEMO)',
        description: 'You keep full access until the end of your current billing period.',
        variant: 'info',
      });
      setCancelModalOpen(false);
      setCancelReason('');
    } finally {
      setBusy(false);
    }
  };

  const usageRows = [
    { id: 'clients', label: 'Clients', used: usage.clients, limit: currentPlan.limits.clients },
    { id: 'seats', label: 'Team seats', used: usage.seats, limit: currentPlan.limits.seats },
    { id: 'integrations', label: 'Integrations', used: usage.integrations, limit: currentPlan.limits.integrations },
    { id: 'aiUsagePerMonth', label: 'AI prompts / mo', used: usage.aiUsagePerMonth, limit: currentPlan.limits.aiUsagePerMonth },
    { id: 'savedReports', label: 'Saved reports', used: usage.savedReports, limit: currentPlan.limits.savedReports },
    { id: 'syncVolume', label: 'Sync cadence (DEMO)', used: 1, limit: 1, hint: currentPlan.limits.syncFrequencyLabel },
  ];

  const primaryActionLabel =
    effectiveStatus === 'expired'
      ? 'Choose a plan'
      : effectiveStatus === 'past_due'
      ? 'Update payment'
      : effectiveStatus === 'canceled'
      ? 'Reactivate'
      : subscription.plan === 'promax'
      ? 'View plans'
      : 'Upgrade';

  const handlePrimaryAction = () => {
    if (!canManage) return;
    if (effectiveStatus === 'past_due' || effectiveStatus === 'canceled') {
      setCheckoutPlan(subscription.plan === 'free' ? 'pro' : subscription.plan);
      return;
    }
    if (effectiveStatus === 'expired' || subscription.plan === 'free') {
      setCheckoutPlan('pro');
      return;
    }
    setCheckoutPlan('promax');
  };

  const orderTotals = checkoutPlan && checkoutPlan !== 'free' ? calculateOrderTotals(checkoutPlan, cycle, GST_RATE_PCT) : null;
  const downgradeWarnings = downgradeTarget ? getDowngradeWarnings(downgradeTarget, usage) : [];

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <Breadcrumbs items={[{ label: 'Overview', to: '/' }, { label: 'Billing & Plan' }]} />
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl sm:text-[32px] leading-tight font-semibold tracking-tight text-[#0F172A]">
            Billing, Plans &amp; Invoices
          </h1>
          <Badge variant="brand">DEMO · MOCK PAYMENTS</Badge>
        </div>
        <p className="text-sm text-[#64748B]">
          Placeholder pricing from <code>src/config/plans.ts</code>. Zero real payment gateways or keys are connected.
        </p>
      </div>

      <PageStateBar value={previewState} onChange={setPreviewState} />

      {effectiveDenied ? (
        <PermissionDeniedState
          description={deniedReason('billing:view')}
          onResetState={previewState === 'denied' ? () => setPreviewState('ready') : undefined}
        />
      ) : previewState === 'loading' ? (
        <PageLoadingState />
      ) : previewState === 'error' ? (
        <PageErrorState
          title="Unable to load billing workspace"
          description="Simulated billing service error. No subscription data was modified."
          onRetry={() => setPreviewState('ready')}
        />
      ) : previewState === 'empty' ? (
        <EmptyState
          icon={<CreditCard className="w-6 h-6" aria-hidden="true" />}
          title="No billing records yet"
          description="GST invoices and payment history appear here once a plan or trial is active."
          action={<Button onClick={() => setPreviewState('ready')}>Load Billing View</Button>}
        />
      ) : (
        <div className="space-y-6">
          {/* Expired Read-Only Screen Notice */}
          {isReadOnly && (
            <section
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-[#991B1B] flex items-center gap-2">
                  <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Choose a plan to continue</span>
                </h2>
                <p className="text-xs text-[#7F1D1D] leading-relaxed">
                  Your account is in read-only mode. You can view and export your records, and all data is kept safely — creating, editing, and syncing are paused until you activate a paid plan.
                </p>
              </div>
              {canManage && (
                <Button onClick={() => setCheckoutPlan('pro')} className="shrink-0">
                  Upgrade to Pro
                </Button>
              )}
            </section>
          )}

          {/* Past Due Grace Warning */}
          {effectiveStatus === 'past_due' && (
            <section
              role="alert"
              className="rounded-xl border border-amber-200 bg-amber-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-[#92400E] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Payment past due ({graceDaysLeft} of {PAST_DUE_GRACE_DAYS} grace days left)</span>
                </h2>
                <p className="text-xs text-[#78350F] leading-relaxed">
                  Retry your payment before the grace period expires to avoid read-only mode. All client data remains safe.
                </p>
              </div>
              {canManage && (
                <Button onClick={() => setCheckoutPlan(subscription.plan === 'free' ? 'pro' : subscription.plan)} className="shrink-0">
                  Retry payment
                </Button>
              )}
            </section>
          )}

          {!canManage && (
            <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-4 py-3 text-xs text-[#475569] flex items-start gap-2.5">
              <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[#64748B]" aria-hidden="true" />
              <span>
                Read-only billing view: <strong>{deniedReason('billing:manage')}</strong> You can still inspect plan details, usage, and invoices.
              </span>
            </div>
          )}

          {/* Current Plan Summary Card */}
          <section className="dmp-card p-5 sm:p-6 space-y-5 border-indigo-200/80 bg-gradient-to-br from-white via-white to-indigo-50/40">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold text-[#0F172A]">
                    Current plan: {currentPlan.name}
                  </h2>
                  <Badge variant={statusBadgeVariant}>{statusLabel[effectiveStatus]}</Badge>
                  <Badge variant="neutral">{subscription.accountType === 'solo' ? 'Solo' : 'Company'}</Badge>
                </div>
                <p className="text-xs text-[#64748B] leading-relaxed">{currentPlan.tagline}</p>
              </div>

              <div className="text-left sm:text-right text-xs space-y-1 shrink-0">
                {effectiveStatus === 'trialing' ? (
                  <>
                    <p className="text-[#64748B]">Trial remaining</p>
                    <p className="text-base font-semibold text-[#0F172A] tabular-nums">
                      {daysLeft} {daysLeft === 1 ? 'day' : 'days'} left
                    </p>
                    <p className="text-[11px] text-[#64748B]">
                      Ends {subscription.trialEndsAt?.slice(0, 10) ?? '—'}
                    </p>
                  </>
                ) : effectiveStatus === 'active' || effectiveStatus === 'canceled' ? (
                  <>
                    <p className="text-[#64748B]">
                      {effectiveStatus === 'canceled' ? 'Access until' : 'Next renewal'}
                    </p>
                    <p className="text-base font-semibold text-[#0F172A] tabular-nums">
                      {subscription.currentPeriodEnd?.slice(0, 10) ?? '—'}
                    </p>
                    <p className="text-[11px] text-[#64748B] capitalize">
                      {subscription.billingCycle} billing
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-[#64748B]">Access state</p>
                    <p className="text-base font-semibold text-[#DC2626]">
                      {effectiveStatus === 'past_due' ? `${graceDaysLeft}d grace left` : 'Read-only'}
                    </p>
                  </>
                )}
              </div>
            </div>

            {subscription.pendingDowngradePlan && (
              <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-[#92400E]">
                Scheduled downgrade to <strong>{getPlanConfig(subscription.pendingDowngradePlan).name}</strong> at period end ({subscription.currentPeriodEnd?.slice(0, 10) ?? 'next renewal'}).
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E5E7EB]">
              <p className="text-[11px] text-[#64748B]">
                Plan, status, and billing dates are backend-controlled fields (DEMO service active here).
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {canManage && effectiveStatus === 'active' && subscription.plan !== 'free' && (
                  <Button variant="ghost" size="sm" onClick={() => setCancelModalOpen(true)}>
                    Cancel subscription
                  </Button>
                )}
                {canManage && (
                  <Button size="sm" onClick={handlePrimaryAction}>
                    {primaryActionLabel}
                  </Button>
                )}
              </div>
            </div>

            {/* DEMO State Preview Controls */}
            <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-3 space-y-2">
              <p className="text-[11px] font-medium text-[#475569]">
                DEMO lifecycle state preview (no real clock or payments modified):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'trial_15' as const, label: 'Trial (15d)' },
                  { id: 'trial_5' as const, label: 'Reminder (5d)' },
                  { id: 'trial_2' as const, label: 'Reminder (2d)' },
                  { id: 'trial_0' as const, label: 'Last day' },
                  { id: 'active_pro' as const, label: 'Active Pro' },
                  { id: 'past_due_grace' as const, label: 'Past due (grace)' },
                  { id: 'expired' as const, label: 'Expired (read-only)' },
                  { id: 'canceled' as const, label: 'Canceled' },
                ].map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyDemoPreset(preset.id)}
                    className="px-2.5 py-1 rounded-md border border-[#E5E7EB] bg-white hover:border-[#4F46E5] text-[11px] font-medium text-[#334155] cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Usage Meters */}
          <section className="dmp-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#0F172A]">
                Usage meters ({currentPlan.name} limits)
              </h2>
              <Badge variant="neutral">DEMO counts</Badge>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {usageRows.map((m) => {
                const isHint = 'hint' in m && Boolean(m.hint);
                const pct = isHint ? 100 : Math.min(100, Math.round((m.used / Math.max(1, m.limit)) * 100));
                const over = !isHint && m.used > m.limit;
                const near = !isHint && !over && pct >= 80;
                return (
                  <div key={m.id} className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-[#0F172A] truncate">{m.label}</span>
                      {over ? (
                        <Badge variant="error">Over limit</Badge>
                      ) : near ? (
                        <Badge variant="warning">Near limit</Badge>
                      ) : null}
                    </div>
                    <p className="text-base font-semibold text-[#0F172A] tabular-nums">
                      {isHint ? m.hint : `${m.used.toLocaleString('en-IN')} / ${m.limit.toLocaleString('en-IN')}`}
                    </p>
                    <div
                      className="h-2 rounded-full bg-[#E2E8F0] overflow-hidden"
                      role="progressbar"
                      aria-valuenow={pct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={m.label}
                    >
                      <div
                        className={`h-full rounded-full ${
                          over
                            ? 'bg-[#DC2626]'
                            : near
                            ? 'bg-[#F59E0B]'
                            : 'bg-gradient-to-r from-[#6D28D9] to-[#4F46E5]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    {(near || over) && canManage && (
                      <button
                        type="button"
                        onClick={() => setCheckoutPlan(subscription.plan === 'free' ? 'pro' : 'promax')}
                        className="text-[11px] font-medium text-[#4F46E5] hover:underline cursor-pointer"
                      >
                        {over ? 'Limit reached — upgrade plan' : 'Approaching limit — view upgrades'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Plan Selection Cards (Free, Pro, Pro Max) */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">Plans (placeholder INR pricing)</h2>
                <p className="text-xs text-[#64748B]">Replace placeholder prices in <code>src/config/plans.ts</code> before launch.</p>
              </div>
              <div
                className="inline-flex rounded-lg border border-[#E5E7EB] bg-white p-1"
                role="group"
                aria-label="Billing cycle"
              >
                <button
                  type="button"
                  onClick={() => setCycle('monthly')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                    cycle === 'monthly' ? 'bg-[#4F46E5] text-white' : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setCycle('yearly')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                    cycle === 'yearly' ? 'bg-[#4F46E5] text-white' : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  Yearly
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {PLAN_ORDER.map((id) => {
                const plan = PLANS[id];
                const isCurrent = subscription.plan === id && effectiveStatus !== 'expired';
                const isUpgrade = PLAN_RANK[id] > PLAN_RANK[subscription.plan] || effectiveStatus === 'expired';
                const price = getPlanPriceInr(plan, cycle);
                const savingsPct = getYearlySavingsPct(plan);

                return (
                  <article
                    key={id}
                    className={`rounded-xl border p-5 flex flex-col gap-4 bg-white ${
                      id === 'promax' ? 'border-[#4F46E5] ring-1 ring-indigo-500/15 bg-gradient-to-b from-indigo-50/35 to-white' : 'border-[#E5E7EB]'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-semibold text-[#0F172A]">{plan.name}</h3>
                        {isCurrent ? (
                          <Badge variant="success">Current</Badge>
                        ) : plan.badge ? (
                          <Badge variant="brand">{plan.badge}</Badge>
                        ) : null}
                      </div>
                      <p className="text-2xl font-semibold text-[#0F172A] tabular-nums">
                        {formatPlanPrice(price, 'INR')}
                        <span className="text-xs font-normal text-[#64748B]">
                          {price === 0 ? ' / 15 days' : cycle === 'yearly' ? ' / yr' : ' / mo'}
                        </span>
                      </p>
                      {cycle === 'yearly' && savingsPct > 0 && (
                        <p className="text-[11px] font-medium text-[#0F766E]">Save ~{savingsPct}% billed yearly</p>
                      )}
                      <p className="text-xs text-[#64748B] leading-relaxed">{plan.tagline}</p>
                    </div>

                    <ul className="text-xs text-[#334155] space-y-2 border-t border-[#F1F5F9] pt-3">
                      {plan.cardHighlights.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-[#14B8A6] shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>

                    <Button
                      className="mt-auto w-full"
                      variant={isCurrent ? 'secondary' : id === 'free' ? 'secondary' : 'primary'}
                      disabled={!canManage || isCurrent || busy}
                      title={!canManage ? deniedReason('billing:manage') : undefined}
                      onClick={() => void handleOpenPlanAction(id)}
                    >
                      {isCurrent
                        ? 'Current plan'
                        : id === 'free' && effectiveStatus === 'expired'
                        ? 'Restart 15-day trial (DEMO)'
                        : isUpgrade
                        ? `Upgrade to ${plan.name}`
                        : `Downgrade to ${plan.name}`}
                    </Button>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Payment Methods & Billing Contact */}
          <section className="dmp-card p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] flex items-center justify-center shrink-0">
                  <CreditCard className="w-5 h-5 text-[#475569]" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-[#0F172A]">Payment methods (placeholder)</h2>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    No card or UPI details are stored. Razorpay or Stripe can be plugged into the <code>PaymentProvider</code> interface later.
                  </p>
                </div>
              </div>
              <Badge variant="neutral">MOCK provider active</Badge>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-end gap-3 pt-3 border-t border-[#E5E7EB] max-w-md">
              <div className="flex-1">
                <Input
                  label="Billing contact email (DEMO)"
                  type="email"
                  disabled={!canManage}
                  value={billingContact}
                  onChange={(e) => setBillingContact(e.target.value)}
                />
              </div>
              <Button
                variant="secondary"
                size="sm"
                disabled={!canManage || !billingContact.includes('@')}
                onClick={() => pushToast({ title: 'Billing contact updated (DEMO)', variant: 'success' })}
              >
                Save contact
              </Button>
            </div>
          </section>

          {/* Invoices Table (GST ready) */}
          <section className="dmp-card p-5 space-y-3 overflow-x-auto">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#0F172A]">Invoices (GST breakdown — DEMO)</h2>
              <Badge variant="warning">Draft — GST handling needs professional review</Badge>
            </div>
            <p className="text-[11px] text-[#64748B]">
              Illustrative GST invoice layout only — not a real tax invoice. Confirm GSTIN, SAC code, and place-of-supply rules with a qualified tax advisor before launch.
            </p>
            <table className="w-full text-left border-collapse text-xs min-w-[780px]">
              <thead>
                <tr className="border-b border-[#E5E7EB] text-[#64748B]">
                  <th className="py-2.5 pr-3 font-medium">Invoice #</th>
                  <th className="py-2.5 px-3 font-medium">Date</th>
                  <th className="py-2.5 px-3 font-medium">Plan &amp; Period</th>
                  <th className="py-2.5 px-3 font-medium">GSTIN / SAC</th>
                  <th className="py-2.5 px-3 font-medium text-right">Subtotal</th>
                  <th className="py-2.5 px-3 font-medium text-right">GST ({GST_RATE_PCT}%)</th>
                  <th className="py-2.5 px-3 font-medium text-right">Total (INR)</th>
                  <th className="py-2.5 px-3 font-medium">Status</th>
                  <th className="py-2.5 pl-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="py-3 pr-3 font-medium text-[#0F172A] tabular-nums">{inv.invoiceNumber}</td>
                    <td className="py-3 px-3 text-[#334155] tabular-nums">{inv.date}</td>
                    <td className="py-3 px-3 text-[#334155]">
                      <p className="font-medium text-[#0F172A]">{inv.planName}</p>
                      <p className="text-[11px] text-[#64748B]">{inv.period}</p>
                    </td>
                    <td className="py-3 px-3 text-[#64748B]">
                      {inv.gstin} · SAC {inv.sacCode}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums">₹{inv.subtotalInr.toLocaleString('en-IN')}</td>
                    <td className="py-3 px-3 text-right tabular-nums">₹{inv.gstAmountInr.toLocaleString('en-IN')}</td>
                    <td className="py-3 px-3 text-right font-semibold text-[#0F172A] tabular-nums">
                      ₹{inv.totalInr.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-3">
                      <Badge variant={inv.status.startsWith('Paid') ? 'success' : 'error'}>{inv.status}</Badge>
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          pushToast({
                            title: `Download placeholder (${inv.invoiceNumber})`,
                            description: 'No real tax invoice PDF is generated in DEMO mode.',
                            variant: 'info',
                          })
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#4F46E5] hover:underline cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Download</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* Payment History */}
          <section className="dmp-card p-5 space-y-3 overflow-x-auto">
            <h2 className="text-base font-semibold text-[#0F172A]">Payment history (MOCK)</h2>
            {payments.length === 0 ? (
              <p className="text-xs text-[#64748B] py-4">
                No payment attempts yet. Select Pro or Pro Max above to test the simulated checkout screen.
              </p>
            ) : (
              <table className="w-full text-left border-collapse text-xs min-w-[640px]">
                <thead>
                  <tr className="border-b border-[#E5E7EB] text-[#64748B]">
                    <th className="py-2.5 pr-3 font-medium">Date</th>
                    <th className="py-2.5 px-3 font-medium">Reference</th>
                    <th className="py-2.5 px-3 font-medium">Plan</th>
                    <th className="py-2.5 px-3 font-medium">Method</th>
                    <th className="py-2.5 px-3 font-medium text-right">Amount</th>
                    <th className="py-2.5 pl-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 pr-3 text-[#334155] tabular-nums">{p.date}</td>
                      <td className="py-3 px-3 font-medium text-[#0F172A] tabular-nums">{p.reference}</td>
                      <td className="py-3 px-3 text-[#334155] capitalize">
                        {p.planName} ({p.billingCycle})
                      </td>
                      <td className="py-3 px-3 text-[#64748B]">{p.method}</td>
                      <td className="py-3 px-3 text-right font-semibold tabular-nums">
                        ₹{p.amountInr.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 pl-3">
                        <Badge
                          variant={
                            p.status.startsWith('Succeeded')
                              ? 'success'
                              : p.status.startsWith('Failed')
                              ? 'error'
                              : 'neutral'
                          }
                        >
                          {p.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>
      )}

      {/* Checkout & MOCK Payment Simulator Modal */}
      {checkoutPlan && orderTotals && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dmp-checkout-title"
        >
          <div className="w-full max-w-md rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-xl space-y-4 my-auto">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 id="dmp-checkout-title" className="text-base font-semibold text-[#0F172A]">
                    {activeSession ? 'Simulated payment (MOCK)' : `Checkout — ${getPlanConfig(checkoutPlan).name}`}
                  </h2>
                  <Badge variant="brand">DEMO</Badge>
                </div>
                <p className="text-xs text-[#64748B] mt-0.5">
                  No real payment API or card charge is processed.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close checkout"
                onClick={() => {
                  setCheckoutPlan(null);
                  setActiveSession(null);
                  setCheckoutError('');
                }}
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {checkoutError && (
              <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-[#991B1B] flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" aria-hidden="true" />
                <span>{checkoutError}</span>
              </div>
            )}

            <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#475569]">
                  {getPlanConfig(checkoutPlan).name} ({cycle})
                </span>
                <span className="font-medium text-[#0F172A] tabular-nums">
                  ₹{orderTotals.subtotalInr.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#475569]">GST ({orderTotals.gstRatePct}%)</span>
                <span className="font-medium text-[#0F172A] tabular-nums">
                  ₹{orderTotals.gstAmountInr.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#E5E7EB] text-sm font-semibold text-[#0F172A]">
                <span>Total due</span>
                <span className="tabular-nums">₹{orderTotals.totalInr.toLocaleString('en-IN')}</span>
              </div>
            </div>

            {!activeSession ? (
              <>
                <Input
                  label="Coupon code (placeholder)"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="Not active in MOCK mode"
                  helperText="Real coupon validation runs server-side once a payment gateway is connected."
                />
                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <Button variant="secondary" onClick={() => setCheckoutPlan(null)}>
                    Cancel
                  </Button>
                  <Button loading={busy} onClick={() => void handleBeginMockCheckout()}>
                    Pay ₹{orderTotals.totalInr.toLocaleString('en-IN')} (MOCK)
                  </Button>
                </div>
              </>
            ) : (
              <div className="space-y-4">
                <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 p-3 text-xs text-[#312E81] flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#4F46E5]" aria-hidden="true" />
                  <span>
                    Session <strong>{activeSession.sessionId}</strong> ready. Real confirmation requires a verified server-side webhook — choose an outcome below to test both paths.
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <Button loading={busy} onClick={() => void handleSimulateOutcome('succeeded')}>
                    Simulate success
                  </Button>
                  <Button
                    variant="secondary"
                    loading={busy}
                    onClick={() => void handleSimulateOutcome('failed')}
                  >
                    Simulate failure
                  </Button>
                </div>
                {paymentResult?.status === 'failed' && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full"
                    leftIcon={<RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />}
                    onClick={() => void handleBeginMockCheckout()}
                  >
                    Retry checkout
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Downgrade Confirmation Modal */}
      {downgradeTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dmp-downgrade-title"
        >
          <div className="w-full max-w-md rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-xl space-y-4 my-auto">
            <h2 id="dmp-downgrade-title" className="text-base font-semibold text-[#0F172A]">
              Downgrade to {getPlanConfig(downgradeTarget).name}?
            </h2>
            <p className="text-xs text-[#64748B] leading-relaxed">
              This downgrade takes effect at the end of your current billing period ({subscription.currentPeriodEnd?.slice(0, 10) ?? 'period end'}). Your data will not be deleted.
            </p>
            {downgradeWarnings.length > 0 && (
              <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 space-y-1.5 text-xs text-[#92400E]">
                <p className="font-semibold">Current usage exceeds {getPlanConfig(downgradeTarget).name} limits:</p>
                <ul className="list-disc pl-4 space-y-1">
                  {downgradeWarnings.map((w) => (
                    <li key={w.resource}>{w.message}</li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex justify-end gap-2.5 pt-2">
              <Button variant="secondary" onClick={() => setDowngradeTarget(null)}>
                Keep {currentPlan.name}
              </Button>
              <Button loading={busy} onClick={() => void handleConfirmDowngrade()}>
                Schedule downgrade
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Subscription Modal */}
      {cancelModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dmp-cancel-title"
        >
          <div className="w-full max-w-md rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-xl space-y-4 my-auto">
            <h2 id="dmp-cancel-title" className="text-base font-semibold text-[#0F172A]">
              Cancel {currentPlan.name} subscription?
            </h2>
            <p className="text-xs text-[#64748B] leading-relaxed">
              You keep full access until <strong>{subscription.currentPeriodEnd?.slice(0, 10) ?? 'the end of your billing period'}</strong>. After that, the workspace switches to read-only mode and all data is kept safely.
            </p>
            <Input
              label="Reason (optional)"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="e.g., Pausing campaigns for a quarter"
            />
            <div className="flex justify-end gap-2.5 pt-2">
              <Button variant="secondary" onClick={() => setCancelModalOpen(false)}>
                Keep subscription
              </Button>
              <Button variant="danger" loading={busy} onClick={() => void handleConfirmCancel()}>
                Confirm cancellation
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
