import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  getDeniedReason,
  hasPermission,
  ROLE_PROFILES,
  type RoleProfile,
} from '../config/permissions';
import { useAuth } from './AuthContext';
import {
  DATE_RANGES,
  DEMO_CLIENTS,
  INITIAL_NOTIFICATIONS,
  NAV_CONFIG,
} from '../services/demoDataService';
import type {
  DateRangeOption,
  DemoClient,
  DemoNotification,
  DemoRole,
  NavItemConfig,
  PagePreviewState,
  PermissionKey,
  SupportedCurrency,
  ToastMessage,
} from '../types/app';

interface WorkspaceContextValue {
  role: DemoRole;
  setRole: (role: DemoRole) => void;
  roleProfile: RoleProfile;
  activeOrgId: string | null;
  activeOrgName: string | null;
  can: (permission?: PermissionKey) => boolean;
  deniedReason: (permission: PermissionKey) => string;
  visibleNavItems: NavItemConfig[];
  clients: DemoClient[];
  activeClient: DemoClient;
  setActiveClientId: (id: string) => void;
  currency: SupportedCurrency;
  setCurrency: (currency: SupportedCurrency) => void;
  dateRange: DateRangeOption;
  setDateRangeId: (id: DateRangeOption['id']) => void;
  previewState: PagePreviewState;
  setPreviewState: (next: PagePreviewState) => void;
  showDemoQaControls: boolean;
  setShowDemoQaControls: (next: boolean) => void;
  isDemoMode: boolean;
  isOffline: boolean;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (next: boolean) => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (next: boolean) => void;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (next: boolean) => void;
  notifications: DemoNotification[];
  unreadCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { membership, organization, firestoreOnline } = useAuth();
  const [roleOverride, setRoleOverride] = useState<DemoRole | null>(null);
  const [activeClientId, setActiveClientId] = useState<string>(DEMO_CLIENTS[0].id);
  const [currencyOverride, setCurrencyOverride] = useState<SupportedCurrency | null>(null);
  const [dateRangeId, setDateRangeId] = useState<DateRangeOption['id']>('last_30d');
  const [previewState, setPreviewState] = useState<PagePreviewState>('ready');
  const [showDemoQaControls, setShowDemoQaControls] = useState<boolean>(false);
  const isDemoMode = organization ? organization.isDemo : true;
  const [navigatorOffline, setNavigatorOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [notifications, setNotifications] = useState<DemoNotification[]>(INITIAL_NOTIFICATIONS);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Reset manual role preview whenever the verified membership changes
  useEffect(() => {
    setRoleOverride(null);
  }, [membership?.orgId, membership?.role]);

  useEffect(() => {
    const onOnline = () => setNavigatorOffline(false);
    const onOffline = () => setNavigatorOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Verified Firestore member role is authoritative; demo switcher overrides only when previewing
  const role: DemoRole = roleOverride ?? membership?.role ?? 'Agency Owner';

  const activeClient = useMemo(
    () => DEMO_CLIENTS.find((c) => c.id === activeClientId) ?? DEMO_CLIENTS[0],
    [activeClientId]
  );

  const currency: SupportedCurrency = currencyOverride ?? organization?.defaultCurrency ?? activeClient.currency;

  const dateRange = useMemo(
    () => DATE_RANGES.find((r) => r.id === dateRangeId) ?? DATE_RANGES[2],
    [dateRangeId]
  );

  const can = useCallback((permission?: PermissionKey) => hasPermission(role, permission), [role]);
  const deniedReason = useCallback((permission: PermissionKey) => getDeniedReason(role, permission), [role]);

  const visibleNavItems = useMemo(
    () => NAV_CONFIG.filter((item) => hasPermission(role, item.requiredPermission)),
    [role]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const handleSetClient = useCallback((id: string) => {
    setActiveClientId(id);
    setCurrencyOverride(null);
  }, []);

  const value: WorkspaceContextValue = {
    role,
    setRole: setRoleOverride,
    roleProfile: ROLE_PROFILES[role],
    activeOrgId: membership?.orgId ?? null,
    activeOrgName: organization?.name ?? null,
    can,
    deniedReason,
    visibleNavItems,
    clients: DEMO_CLIENTS,
    activeClient,
    setActiveClientId: handleSetClient,
    currency,
    setCurrency: setCurrencyOverride,
    dateRange,
    setDateRangeId,
    previewState,
    setPreviewState,
    showDemoQaControls,
    setShowDemoQaControls,
    isDemoMode,
    isOffline: navigatorOffline || !firestoreOnline,
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileMenuOpen,
    setMobileMenuOpen,
    commandPaletteOpen,
    setCommandPaletteOpen,
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    toasts,
    pushToast,
    dismissToast,
  };

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used inside WorkspaceProvider');
  }
  return ctx;
}
