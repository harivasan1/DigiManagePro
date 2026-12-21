import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  PAST_DUE_GRACE_DAYS,
  calculateDaysRemaining,
  calculateGraceEndIso,
  canCreateByLimit,
  getTrialReminderLevel,
  hasPlanAccess,
  isWorkspaceReadOnly,
  resolveEffectiveSubscriptionStatus,
  type BillingCycle,
  type BillingUsageSnapshot,
  type LimitCheckResult,
  type LimitResource,
  type PlanFeatures,
  type PlanId,
  type SubscriptionState,
  type SubscriptionStatus,
} from '../config/plans';
import { useAuth } from './AuthContext';
import { useWorkspace } from './WorkspaceContext';
import {
  DEFAULT_DEMO_USAGE,
  cancelSubscriptionService,
  confirmMockCheckoutPayment,
  createMockCheckoutSession,
  loadBillingStore,
  scheduleDowngradeService,
  setDemoSubscriptionPreview,
  startFreeTrialService,
  type BillingInvoiceRecord,
  type BillingStoreSnapshot,
  type PaymentHistoryRecord,
} from '../services/billingService';
import type { CheckoutSession, PaymentConfirmationResult } from '../payments/types';

interface BillingContextValue {
  subscription: SubscriptionState;
  effectiveStatus: SubscriptionStatus;
  isReadOnly: boolean;
  daysLeft: number;
  graceDaysLeft: number;
  reminderLevel: '5_days' | '2_days' | 'last_day' | null;
  usage: BillingUsageSnapshot;
  invoices: BillingInvoiceRecord[];
  payments: PaymentHistoryRecord[];
  isDemoMode: boolean;
  hasAccess: (feature: keyof PlanFeatures | 'whiteLabel', roleAllowed?: boolean) => boolean;
  checkLimit: (resource: LimitResource, currentCountOverride?: number) => LimitCheckResult;
  startFreeTrial: () => Promise<void>;
  startCheckout: (planId: PlanId, billingCycle: BillingCycle, couponCode?: string) => Promise<CheckoutSession>;
  confirmMockPayment: (
    session: CheckoutSession,
    outcome: 'succeeded' | 'failed' | 'canceled',
    failureReason?: string
  ) => Promise<PaymentConfirmationResult>;
  scheduleDowngrade: (targetPlan: PlanId) => Promise<void>;
  cancelSubscription: (reason: string) => Promise<void>;
  applyDemoPreset: (
    preset: 'trial_15' | 'trial_5' | 'trial_2' | 'trial_0' | 'active_pro' | 'past_due_grace' | 'expired' | 'canceled'
  ) => void;
}

const BillingContext = createContext<BillingContextValue | null>(null);

export function BillingProvider({ children }: { children: ReactNode }) {
  const { organization, user, memberCount } = useAuth();
  const { role, roleProfile } = useWorkspace();

  const accountType = organization?.accountType ?? 'company';
  const orgId = organization?.orgId ?? 'demo-workspace';

  const [store, setStore] = useState<BillingStoreSnapshot>(() => loadBillingStore(accountType));

  useEffect(() => {
    setStore((prev) => ({
      ...prev,
      subscription: {
        ...prev.subscription,
        accountType,
      },
    }));
  }, [accountType]);

  // Usage snapshot driven by active DEMO counts (seats syncs with AuthContext when available)
  const usage: BillingUsageSnapshot = useMemo(
    () => ({
      ...DEFAULT_DEMO_USAGE,
      seats: organization ? Math.max(1, memberCount) : DEFAULT_DEMO_USAGE.seats,
    }),
    [memberCount, organization]
  );

  // NOTE: Authoritative expiration checks run on the server using server timestamps.
  // This UI snapshot uses Date.now() solely to reflect status banners between server syncs.
  const referenceNowMs = Date.now() + store.demoNowOffsetDays * 24 * 60 * 60 * 1000;

  const effectiveStatus = resolveEffectiveSubscriptionStatus(store.subscription, referenceNowMs);
  const isReadOnly = isWorkspaceReadOnly(effectiveStatus);

  const daysLeft = useMemo(() => {
    if (effectiveStatus === 'expired') return 0;
    if (store.subscription.status === 'trialing') {
      return calculateDaysRemaining(store.subscription.trialEndsAt, referenceNowMs);
    }
    return calculateDaysRemaining(store.subscription.currentPeriodEnd, referenceNowMs);
  }, [
    effectiveStatus,
    referenceNowMs,
    store.subscription.currentPeriodEnd,
    store.subscription.status,
    store.subscription.trialEndsAt,
  ]);

  const graceDaysLeft = useMemo(() => {
    if (effectiveStatus !== 'past_due' || !store.subscription.pastDueSince) return 0;
    const graceEnd = calculateGraceEndIso(Date.parse(store.subscription.pastDueSince), PAST_DUE_GRACE_DAYS);
    return calculateDaysRemaining(graceEnd, referenceNowMs);
  }, [effectiveStatus, referenceNowMs, store.subscription.pastDueSince]);

  const reminderLevel = getTrialReminderLevel(daysLeft, effectiveStatus);

  const hasAccess = useCallback(
    (feature: keyof PlanFeatures | 'whiteLabel', roleAllowed: boolean = true) =>
      hasPlanAccess(store.subscription.plan, feature, effectiveStatus, roleAllowed),
    [effectiveStatus, store.subscription.plan]
  );

  const checkLimit = useCallback(
    (resource: LimitResource, currentCountOverride?: number) =>
      canCreateByLimit(
        store.subscription.plan,
        resource,
        currentCountOverride ?? usage[resource],
        effectiveStatus
      ),
    [effectiveStatus, store.subscription.plan, usage]
  );

  const startFreeTrial = useCallback(async () => {
    const next = await startFreeTrialService({
      orgId,
      actor: user?.displayName || roleProfile.userName,
      role,
      accountType,
    });
    setStore(next);
  }, [accountType, orgId, role, roleProfile.userName, user?.displayName]);

  const startCheckout = useCallback(
    async (planId: PlanId, billingCycle: BillingCycle, couponCode?: string) => {
      return createMockCheckoutSession({
        orgId,
        planId,
        billingCycle,
        couponCode,
        customerEmail: user?.email ?? undefined,
      });
    },
    [orgId, user?.email]
  );

  const confirmMockPayment = useCallback(
    async (
      session: CheckoutSession,
      outcome: 'succeeded' | 'failed' | 'canceled',
      failureReason?: string
    ) => {
      const { store: next, confirmation } = await confirmMockCheckoutPayment({
        orgId,
        session,
        outcome,
        actor: user?.displayName || roleProfile.userName,
        role,
        accountType,
        failureReason,
      });
      setStore(next);
      return confirmation;
    },
    [accountType, orgId, role, roleProfile.userName, user?.displayName]
  );

  const scheduleDowngrade = useCallback(
    async (targetPlan: PlanId) => {
      const next = await scheduleDowngradeService({
        orgId,
        targetPlan,
        actor: user?.displayName || roleProfile.userName,
        role,
        accountType,
      });
      setStore(next);
    },
    [accountType, orgId, role, roleProfile.userName, user?.displayName]
  );

  const cancelSubscription = useCallback(
    async (reason: string) => {
      const next = await cancelSubscriptionService({
        orgId,
        reason,
        actor: user?.displayName || roleProfile.userName,
        role,
        accountType,
      });
      setStore(next);
    },
    [accountType, orgId, role, roleProfile.userName, user?.displayName]
  );

  const applyDemoPreset = useCallback(
    (
      preset: 'trial_15' | 'trial_5' | 'trial_2' | 'trial_0' | 'active_pro' | 'past_due_grace' | 'expired' | 'canceled'
    ) => {
      const next = setDemoSubscriptionPreview({ preset, accountType });
      setStore(next);
    },
    [accountType]
  );

  return (
    <BillingContext.Provider
      value={{
        subscription: store.subscription,
        effectiveStatus,
        isReadOnly,
        daysLeft,
        graceDaysLeft,
        reminderLevel,
        usage,
        invoices: store.invoices,
        payments: store.payments,
        isDemoMode: store.isDemoMode,
        hasAccess,
        checkLimit,
        startFreeTrial,
        startCheckout,
        confirmMockPayment,
        scheduleDowngrade,
        cancelSubscription,
        applyDemoPreset,
      }}
    >
      {children}
    </BillingContext.Provider>
  );
}

export function useBilling(): BillingContextValue {
  const ctx = useContext(BillingContext);
  if (!ctx) throw new Error('useBilling must be used inside BillingProvider');
  return ctx;
}
