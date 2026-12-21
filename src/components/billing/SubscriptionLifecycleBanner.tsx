import { AlertTriangle, Clock, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useBilling } from '../../context/BillingContext';
import { getPlanConfig } from '../../config/plans';

/**
 * Accessible global workspace banner for billing lifecycle states:
 * - trialing: shows days left + stronger reminders at 5, 2, and last day
 * - past_due: amber warning with remaining grace days
 * - expired: read-only notice ("Choose a plan to continue") — view/export allowed, edits blocked
 * - canceled: shows remaining access date until currentPeriodEnd
 */
export function SubscriptionLifecycleBanner() {
  const { subscription, effectiveStatus, daysLeft, graceDaysLeft, reminderLevel } = useBilling();
  const plan = getPlanConfig(subscription.plan);

  if (effectiveStatus === 'active' && !subscription.pendingDowngradePlan) {
    return null;
  }

  if (effectiveStatus === 'expired') {
    return (
      <div
        role="alert"
        aria-live="assertive"
        className="bg-red-50 border-b border-red-200 px-4 sm:px-6 py-2.5 text-xs text-[#991B1B] flex flex-wrap items-center justify-between gap-2"
      >
        <span className="inline-flex items-center gap-2 font-medium">
          <Lock className="w-3.5 h-3.5 text-[#DC2626] shrink-0" aria-hidden="true" />
          <span>
            Read-only mode — your subscription has expired. Your data is kept safely (view and export allowed; create, edit, and sync are paused).
          </span>
        </span>
        <Link
          to="/billing"
          className="min-h-[32px] inline-flex items-center font-semibold underline text-[#991B1B] hover:text-[#7F1D1D] whitespace-nowrap"
        >
          Choose a plan to continue
        </Link>
      </div>
    );
  }

  if (effectiveStatus === 'past_due') {
    return (
      <div
        role="alert"
        aria-live="polite"
        className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-2.5 text-xs text-[#92400E] flex flex-wrap items-center justify-between gap-2"
      >
        <span className="inline-flex items-center gap-2 font-medium">
          <AlertTriangle className="w-3.5 h-3.5 text-[#D97706] shrink-0" aria-hidden="true" />
          <span>
            Payment past due on {plan.name}. You have {graceDaysLeft} {graceDaysLeft === 1 ? 'day' : 'days'} left in your grace period before the workspace becomes read-only.
          </span>
        </span>
        <Link to="/billing" className="min-h-[32px] inline-flex items-center font-semibold underline whitespace-nowrap">
          Retry payment
        </Link>
      </div>
    );
  }

  if (effectiveStatus === 'canceled') {
    const endLabel = subscription.currentPeriodEnd?.slice(0, 10) ?? 'period end';
    return (
      <div
        role="status"
        aria-live="polite"
        className="bg-slate-50 border-b border-[#E5E7EB] px-4 sm:px-6 py-2 text-xs text-[#334155] flex flex-wrap items-center justify-between gap-2"
      >
        <span className="inline-flex items-center gap-2">
          <Clock className="w-3.5 h-3.5 text-[#64748B] shrink-0" aria-hidden="true" />
          <span>
            {plan.name} plan canceled. Full access continues until <strong className="text-[#0F172A]">{endLabel}</strong>; data is kept afterward.
          </span>
        </span>
        <Link to="/billing" className="min-h-[32px] inline-flex items-center font-medium text-[#4F46E5] hover:underline whitespace-nowrap">
          Reactivate plan
        </Link>
      </div>
    );
  }

  if (effectiveStatus === 'trialing') {
    const isUrgent = reminderLevel === 'last_day' || reminderLevel === '2_days';
    const isWarning = reminderLevel === '5_days';
    const reminderPrefix =
      reminderLevel === 'last_day'
        ? 'Last day of your free trial — '
        : reminderLevel === '2_days'
          ? 'Trial reminder (2 days left) — '
          : reminderLevel === '5_days'
            ? 'Trial reminder (5 days left) — '
            : 'Free trial — ';

    return (
      <div
        role={isUrgent ? 'alert' : 'status'}
        aria-live="polite"
        className={`border-b px-4 sm:px-6 py-2 text-xs flex flex-wrap items-center justify-between gap-2 ${
          isUrgent
            ? 'bg-red-50 border-red-200 text-[#991B1B]'
            : isWarning
              ? 'bg-amber-50 border-amber-200 text-[#92400E]'
              : 'bg-indigo-50/70 border-indigo-200 text-[#312E81]'
        }`}
      >
        <span className="inline-flex items-center gap-2 font-medium">
          <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>
            {reminderPrefix}
            <strong>
              {daysLeft} {daysLeft === 1 ? 'day' : 'days'} left
            </strong>
            . Full access enabled, no card required.
          </span>
        </span>
        <Link to="/billing" className="min-h-[32px] inline-flex items-center font-semibold underline whitespace-nowrap">
          View plans
        </Link>
      </div>
    );
  }

  if (subscription.pendingDowngradePlan) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="bg-slate-50 border-b border-[#E5E7EB] px-4 sm:px-6 py-2 text-xs text-[#334155] flex flex-wrap items-center justify-between gap-2"
      >
        <span>
          Downgrade to <strong>{getPlanConfig(subscription.pendingDowngradePlan).name}</strong> scheduled for{' '}
          {subscription.currentPeriodEnd?.slice(0, 10) ?? 'end of current billing period'}.
        </span>
        <Link to="/billing" className="min-h-[32px] inline-flex items-center font-medium text-[#4F46E5] hover:underline whitespace-nowrap">
          Manage in Billing
        </Link>
      </div>
    );
  }

  return null;
}
