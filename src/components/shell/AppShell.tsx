import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { SubscriptionLifecycleBanner } from '../billing/SubscriptionLifecycleBanner';
import { Seo } from '../Seo';
import {
  BarChart3,
  Bell,
  Bot,
  Briefcase,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  CreditCard,
  FileText,
  HelpCircle,
  Home,
  Keyboard,
  Layers,
  LogOut,
  Menu,
  Plug,
  Search,
  Settings,
  ShieldCheck,
  Users,
  UserCheck,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import { ALL_ROLES, ROLE_PROFILES } from '../../config/permissions';
import { PLANS } from '../../config/plans';
import { useAuth } from '../../context/AuthContext';
import { useBilling } from '../../context/BillingContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { DATE_RANGES } from '../../services/demoDataService';
import type { DemoRole, SidebarSectionId } from '../../types/app';
import { isEditableElement, WORKSPACE_SHORTCUTS } from '../../utils/workspaceShortcuts';
import { Avatar, Badge, BrandMark, DateRangePicker, Modal, ThemeToggle, ToastContainer } from '../ui';
import { CommandPalette } from './CommandPalette';
import { NotificationCenter } from './NotificationCenter';

const SECTION_ICONS: Record<SidebarSectionId, React.ComponentType<{ className?: string }>> = {
  overview: Home,
  clients: Briefcase,
  campaigns: Layers,
  analytics: BarChart3,
  leads: Users,
  content: CalendarDays,
  reports: FileText,
  approvals: ClipboardCheck,
  automation: Zap,
  'ai-copilot': Bot,
  integrations: Plug,
  billing: CreditCard,
  'team-roles': UserCheck,
  admin: ShieldCheck,
  settings: Settings,
};

const GROUPS: ('Core' | 'Growth' | 'Intelligence' | 'Operations')[] = [
  'Core',
  'Growth',
  'Intelligence',
  'Operations',
];

export function AppShell({ children }: { children: ReactNode }) {
  const {
    role,
    setRole,
    roleProfile,
    visibleNavItems,
    clients,
    activeClient,
    setActiveClientId,
    dateRange,
    setDateRangeId,
    isOffline,
    showDemoQaControls,
    setShowDemoQaControls,
    isDemoMode,
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileMenuOpen,
    setMobileMenuOpen,
    setCommandPaletteOpen,
    unreadCount,
    toasts,
    dismissToast,
    pushToast,
  } = useWorkspace();

  const { user, logout } = useAuth();
  const { subscription, effectiveStatus, daysLeft } = useBilling();
  const location = useLocation();
  const navigate = useNavigate();
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const gChordRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('dmp_sidebar_collapsed');
      if (saved === '1') setSidebarCollapsed(true);
    } catch {
      // ignore storage errors
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleSidebar = () => {
    const next = !sidebarCollapsed;
    setSidebarCollapsed(next);
    try {
      window.localStorage.setItem('dmp_sidebar_collapsed', next ? '1' : '0');
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isEditableElement(e.target)) return;
      if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen(true);
        return;
      }
      if (e.key.toLowerCase() === 'g') {
        gChordRef.current = Date.now();
        return;
      }
      if (e.key.toLowerCase() === 'o' && gChordRef.current && Date.now() - gChordRef.current < 1200) {
        gChordRef.current = null;
        e.preventDefault();
        navigate('/');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate]);

  const planLabel =
    effectiveStatus === 'trialing'
      ? `Trial · ${daysLeft}d left`
      : effectiveStatus === 'expired'
      ? 'Expired · Read-only'
      : effectiveStatus === 'past_due'
      ? 'Past due'
      : `${PLANS[subscription.plan]?.name ?? subscription.plan} plan`;

  const planVariant =
    effectiveStatus === 'expired'
      ? 'error'
      : effectiveStatus === 'past_due' || (effectiveStatus === 'trialing' && daysLeft <= 2)
      ? 'warning'
      : effectiveStatus === 'trialing'
      ? 'teal'
      : 'neutral';

  const mobileBottomItems = visibleNavItems
    .filter((item) => ['overview', 'campaigns', 'analytics', 'leads', 'reports', 'content'].includes(item.id))
    .slice(0, 4);

  const handleRoleChange = (nextRole: DemoRole) => {
    setRole(nextRole);
    setUserMenuOpen(false);
    pushToast({
      title: `Role switched to ${nextRole}`,
      description: `${ROLE_PROFILES[nextRole].permissions.length} permissions active · scope: ${ROLE_PROFILES[nextRole].scope}.`,
      variant: 'info',
    });
  };

  return (
    <div className="min-h-screen flex bg-[var(--dmp-bg)] text-[var(--dmp-text-body)] overflow-x-clip">
      <Seo
        path={location.pathname}
        title="DigiManagePro Workspace"
        description="DigiManagePro authenticated marketing analytics workspace."
        robots="noindex,nofollow"
      />
      {/* WCAG 2.2 AA Skip Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#4F46E5] focus:text-white focus:text-sm focus:font-medium focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Desktop Collapsible Deep Indigo-Violet Left Sidebar */}
      <aside
        aria-label="Primary sidebar navigation"
        style={{ backgroundImage: 'var(--dmp-sidebar-bg)' }}
        className={`hidden lg:flex flex-col shrink-0 text-[#E0E7FF] border-r border-white/10 sticky top-0 h-screen shadow-[4px_0_24px_-12px_rgba(30,27,75,0.4)] transition-[width] duration-200 ease-out ${
          sidebarCollapsed ? 'w-[72px]' : 'w-[248px]'
        }`}
      >
        <div className="h-16 px-4 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <Link
            to="/"
            className="flex items-center gap-2.5 min-w-0 rounded-lg focus-visible:outline-2 focus-visible:outline-white/70"
          >
            <BrandMark size="sm" />
            {!sidebarCollapsed && (
              <span className="text-base font-semibold tracking-tight text-white whitespace-nowrap truncate">
                DigiManagePro
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!sidebarCollapsed}
            className="p-2 min-w-[36px] min-h-[36px] rounded-lg text-[#C7D2FE] hover:bg-white/10 hover:text-white transition-colors shrink-0 flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-white/70"
          >
            {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Workspace sections">
          {GROUPS.map((group) => {
            const items = visibleNavItems.filter((item) => item.group === group);
            if (items.length === 0) return null;
            return (
              <div key={group} className="space-y-1">
                {!sidebarCollapsed && (
                  <p className="px-2.5 pb-1 text-[11px] font-medium tracking-wide text-[#A5B4FC]/80">{group}</p>
                )}
                {items.map((item) => {
                  const Icon = SECTION_ICONS[item.id];
                  return (
                    <NavLink
                      key={item.id}
                      to={item.path}
                      end={item.path === '/'}
                      title={sidebarCollapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white/70 ${
                          isActive
                            ? 'bg-white/16 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]'
                            : 'text-[#C7D2FE] hover:bg-white/8 hover:text-white'
                        } ${sidebarCollapsed ? 'justify-center' : ''}`
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  );
                })}
              </div>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 shrink-0">
          {!sidebarCollapsed ? (
            <div className="rounded-xl bg-white/8 border border-white/12 p-3 space-y-1.5 backdrop-blur-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-white">Workspace</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#4F46E5]/60 text-[#E0E7FF] border border-white/15">
                  DEMO DATA
                </span>
              </div>
              <p className="text-xs text-[#C7D2FE] leading-snug truncate" title={user?.email ?? undefined}>
                {user?.email ?? `${roleProfile.shortLabel} · ${roleProfile.scope}`}
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5">
                {isDemoMode && (
                  <button
                    type="button"
                    onClick={() => setShowDemoQaControls(!showDemoQaControls)}
                    className="text-[11px] font-medium text-[#C4B5FD] hover:text-white underline underline-offset-2 cursor-pointer"
                  >
                    {showDemoQaControls ? 'Hide QA state bar' : 'Show QA state bar'}
                  </button>
                )}
                <Link
                  to="/home"
                  className="text-[11px] font-medium text-[#CBD5E1] hover:text-white underline underline-offset-2"
                >
                  Public site
                </Link>
                {user && (
                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="text-[11px] font-medium text-[#FCA5A5] hover:text-white hover:underline underline-offset-2 cursor-pointer"
                  >
                    Sign out
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="flex justify-center" title="DEMO DATA">
              <span className="text-[10px] font-semibold text-[#C7D2FE]">DEMO</span>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Slide-Over Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true" aria-label="Mobile menu">
          <div className="fixed inset-0 bg-[#0F172A]/40" onClick={() => setMobileMenuOpen(false)} />
          <div
            style={{ backgroundImage: 'var(--dmp-sidebar-bg)' }}
            className="relative w-72 max-w-[85vw] h-full border-r border-white/10 flex flex-col shadow-xl dmp-animate-in text-[#E0E7FF]"
          >
            <div className="h-14 px-4 border-b border-white/10 flex items-center justify-between">
              <span className="inline-flex items-center gap-2.5">
                <BrandMark size="sm" />
                <span className="text-base font-semibold text-white">DigiManagePro</span>
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="w-10 h-10 rounded-lg text-[#C7D2FE] hover:bg-white/10 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1" aria-label="Mobile workspace sections">
              {visibleNavItems.map((item) => {
                const Icon = SECTION_ICONS[item.id];
                return (
                  <NavLink
                    key={item.id}
                    to={item.path}
                    end={item.path === '/'}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 min-h-[44px] rounded-lg text-sm font-medium transition-colors ${
                        isActive ? 'bg-white/16 text-white' : 'text-[#C7D2FE] hover:bg-white/8 hover:text-white'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <div className="p-4 border-t border-white/10 space-y-2 bg-black/15">
              <label htmlFor="mobile-role-select" className="block text-xs font-medium text-[#C7D2FE]">
                Demo Role (10 Roles)
              </label>
              <select
                id="mobile-role-select"
                value={role}
                onChange={(e) => handleRoleChange(e.target.value as DemoRole)}
                className="w-full h-11 px-3 text-xs rounded-lg border border-white/15 bg-white/10 text-white"
              >
                {ALL_ROLES.map((r) => (
                  <option key={r} value={r} className="text-[#0F172A]">
                    {r} ({ROLE_PROFILES[r].scope})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-14 lg:h-16 px-3 sm:px-4 lg:px-6 bg-white/95 backdrop-blur border-b border-[#E5E7EB] flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden w-10 h-10 -ml-1 rounded-lg text-[#334155] hover:bg-[#F1F5F9] flex items-center justify-center shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              aria-label="Open global search (Ctrl+K)"
              className="flex items-center justify-between gap-2 h-9 px-3 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] hover:bg-white hover:border-[#CBD5E1] text-xs text-[#64748B] transition-colors w-full max-w-[180px] sm:max-w-[260px] lg:max-w-[300px]"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Search className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">Search...</span>
              </span>
              <span className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-white border border-[#E5E7EB] text-[11px] font-medium text-[#64748B] shrink-0">
                Ctrl+K
              </span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <select
              aria-label="Active client switcher"
              value={activeClient.id}
              onChange={(e) => {
                setActiveClientId(e.target.value);
                const next = clients.find((c) => c.id === e.target.value);
                if (next) {
                  pushToast({
                    title: `Client: ${next.name}`,
                    description: `${next.currency} · ${next.timezone}`,
                    variant: 'info',
                  });
                }
              }}
              className="hidden md:block h-9 max-w-[165px] xl:max-w-[185px] truncate px-2.5 rounded-lg border border-[#E5E7EB] bg-white hover:border-[#CBD5E1] text-xs font-medium text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-indigo-100"
            >
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.currency})
                </option>
              ))}
            </select>

            <Link
              to="/billing"
              className="hidden sm:inline-flex shrink-0 rounded-full focus-visible:outline-2 focus-visible:outline-[var(--dmp-primary)]"
              aria-label={`Current plan: ${planLabel}`}
            >
              <Badge variant={planVariant}>{planLabel}</Badge>
            </Link>

            <div className="hidden xl:block">
              <DateRangePicker ranges={DATE_RANGES} value={dateRange} onChange={setDateRangeId} compact />
            </div>

            <div className="relative">
              <button
                type="button"
                aria-label={`Notifications (${unreadCount} unread)`}
                aria-expanded={notifOpen}
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setUserMenuOpen(false);
                }}
                className="relative h-9 w-9 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] flex items-center justify-center text-[#334155] transition-colors shrink-0"
              >
                <Bell className="w-4 h-4" aria-hidden="true" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-medium flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>
              <NotificationCenter open={notifOpen} onClose={() => setNotifOpen(false)} />
            </div>

            <ThemeToggle className="hidden sm:inline-flex h-9 w-9 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] items-center justify-center shrink-0" />

            <button
              type="button"
              aria-label="Help and data governance rules"
              onClick={() => setHelpOpen(true)}
              className="hidden sm:flex h-9 w-9 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] items-center justify-center text-[#334155] transition-colors shrink-0"
            >
              <HelpCircle className="w-4 h-4" aria-hidden="true" />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen((v) => !v);
                  setNotifOpen(false);
                }}
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                aria-label={`Role switcher menu, current role ${role}`}
                className="flex items-center gap-2 h-9 pl-1 pr-2 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] transition-colors shrink-0"
              >
                <Avatar src={roleProfile.avatarUrl} name={roleProfile.userName} size="sm" />
                <span className="hidden md:block text-left leading-tight">
                  <span className="block text-xs font-medium text-[#0F172A] max-w-[104px] truncate">
                    {roleProfile.shortLabel}
                  </span>
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#64748B] shrink-0" aria-hidden="true" />
              </button>

              {userMenuOpen && (
                <div
                  role="menu"
                  className="fixed sm:absolute right-3 sm:right-0 top-14 sm:top-full sm:mt-2 w-[calc(100vw-1.5rem)] sm:w-80 z-50 rounded-xl border border-[#E5E7EB] bg-white shadow-[0_10px_25px_-5px_rgba(15,23,42,0.12)] p-2 space-y-2 dmp-animate-in"
                >
                  <div className="px-2.5 py-2 border-b border-[#F1F5F9]">
                    <p className="text-sm font-medium text-[#0F172A]">{roleProfile.userName}</p>
                    <p className="text-xs text-[#64748B] truncate">{roleProfile.email}</p>
                    <p className="text-xs text-[#64748B] mt-1">{roleProfile.summary}</p>
                  </div>
                  <div className="px-1 max-h-72 overflow-y-auto space-y-0.5">
                    <p className="px-2 py-1 text-xs font-medium text-[#64748B]">
                      Demo Role Switcher ({ALL_ROLES.length} roles)
                    </p>
                    {ALL_ROLES.map((r) => {
                      const profile = ROLE_PROFILES[r];
                      const active = r === role;
                      return (
                        <button
                          key={r}
                          type="button"
                          role="menuitem"
                          onClick={() => handleRoleChange(r)}
                          className={`w-full px-2.5 py-2 rounded-lg text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                            active
                              ? 'bg-indigo-50 text-[#4F46E5] font-medium'
                              : 'text-[#334155] hover:bg-[#F8FAFC]'
                          }`}
                        >
                          <span className="truncate">{r}</span>
                          <span className="text-[11px] text-[#64748B] shrink-0">{profile.scope}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="pt-2 border-t border-[var(--dmp-border)] flex items-center justify-between gap-2 px-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setUserMenuOpen(false);
                        setShortcutsOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs text-[var(--dmp-text-body)] hover:bg-[var(--dmp-surface-hover)]"
                    >
                      <Keyboard className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Shortcuts (?)</span>
                    </button>
                    {user && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setUserMenuOpen(false);
                          void logout();
                        }}
                        className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium text-[#DC2626] hover:bg-red-500/10"
                      >
                        <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Sign out</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Automatic Offline Banner */}
        {isOffline && (
          <div
            role="alert"
            className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-[#92400E] flex items-center justify-between gap-3"
          >
            <span className="inline-flex items-center gap-2 font-medium">
              <WifiOff className="w-3.5 h-3.5 text-[#F59E0B]" aria-hidden="true" />
              <span>You appear to be offline. Showing locally cached DEMO shell.</span>
            </span>
            <Link to="/offline" className="underline font-medium whitespace-nowrap">
              View Offline Page
            </Link>
          </div>
        )}

        {/* Subscription Lifecycle Banner (Trial / Reminders 5, 2, 0 / Past Due Grace / Expired Read-Only) */}
        <SubscriptionLifecycleBanner />

        {/* Main Viewport */}
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 focus:outline-none"
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 min-h-14 pb-[env(safe-area-inset-bottom)] bg-[var(--dmp-surface)] border-t border-[var(--dmp-border)] grid grid-cols-5"
      >
        {mobileBottomItems.map((item) => {
          const Icon = SECTION_ICONS[item.id];
          const active = location.pathname === item.path;
          return (
            <Link
              key={item.id}
              to={item.path}
              aria-current={active ? 'page' : undefined}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                active ? 'text-[var(--dmp-primary-text)]' : 'text-[var(--dmp-text-muted)]'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span className="truncate max-w-[60px]">{item.label.split(' ')[0]}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Open more navigation sections"
          className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-[var(--dmp-text-muted)]"
        >
          <Menu className="w-4 h-4" aria-hidden="true" />
          <span>More</span>
        </button>
      </nav>

      {/* Help & Quick Review Routes Modal */}
      <Modal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="DigiManagePro Help & Governance"
        description="Design System & 10-Role RBAC Shell (DEMO DATA only)"
      >
        <div className="space-y-4 text-sm text-[var(--dmp-text-body)]">
          <p>
            Every screen uses clearly labeled <strong className="font-medium text-[var(--dmp-text-strong)]">DEMO DATA</strong> via a
            swappable service layer with zero API keys, tokens, or backend calls.
          </p>
          <div className="space-y-2 rounded-xl bg-[var(--dmp-surface-subtle)] border border-[var(--dmp-border)] p-4">
            <h3 className="text-xs font-semibold text-[var(--dmp-text-strong)]">Quick Review Pages</h3>
            <div className="flex flex-wrap gap-2">
              <Link to="/design-system" onClick={() => setHelpOpen(false)} className="text-xs font-medium text-[var(--dmp-primary-text)] underline underline-offset-4">
                Design System UI Kit
              </Link>
              <Link to="/team-roles" onClick={() => setHelpOpen(false)} className="text-xs font-medium text-[var(--dmp-primary-text)] underline underline-offset-4">
                Team &amp; Roles Matrix
              </Link>
              <Link to="/modules" onClick={() => setHelpOpen(false)} className="text-xs font-medium text-[var(--dmp-primary-text)] underline underline-offset-4">
                14 Analytics Modules
              </Link>
              <Link to="/offline" onClick={() => setHelpOpen(false)} className="text-xs font-medium text-[var(--dmp-primary-text)] underline underline-offset-4">
                Offline Page
              </Link>
              <Link to="/403" onClick={() => setHelpOpen(false)} className="text-xs font-medium text-[var(--dmp-primary-text)] underline underline-offset-4">
                403 Denied Page
              </Link>
            </div>
          </div>
          {isDemoMode && (
            <label className="flex items-center justify-between gap-3 rounded-xl border border-[var(--dmp-border)] px-4 py-3 text-xs cursor-pointer">
              <span className="font-medium text-[var(--dmp-text-strong)]">Show Demo QA state bar (Loading / Empty / Error / Partial / 403)</span>
              <input
                type="checkbox"
                checked={showDemoQaControls}
                onChange={(e) => setShowDemoQaControls(e.target.checked)}
                className="rounded border-[var(--dmp-border)] text-[#4F46E5] focus:ring-[#4F46E5]"
              />
            </label>
          )}
          <div className="flex items-center justify-between gap-2 pt-1">
            <p className="text-xs text-[var(--dmp-text-muted)]">
              Shortcuts: <strong className="font-medium text-[var(--dmp-text-strong)]">Ctrl+K</strong> search ·{' '}
              <strong className="font-medium text-[var(--dmp-text-strong)]">g then o</strong> overview ·{' '}
              <strong className="font-medium text-[var(--dmp-text-strong)]">?</strong> help.
            </p>
            <button
              type="button"
              onClick={() => {
                setHelpOpen(false);
                setShortcutsOpen(true);
              }}
              className="text-xs font-medium text-[var(--dmp-primary-text)] hover:underline whitespace-nowrap"
            >
              View all shortcuts
            </button>
          </div>
        </div>
      </Modal>

      {/* Keyboard Shortcuts Modal */}
      <Modal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
        title="Keyboard Shortcuts"
        description="Operate navigation and approvals faster without a mouse."
      >
        <div className="space-y-4">
          {(['Global', 'Approvals Inbox'] as const).map((scope) => (
            <div key={scope} className="space-y-2">
              <h3 className="text-xs font-semibold text-[var(--dmp-text-muted)]">{scope}</h3>
              <dl className="divide-y divide-[var(--dmp-border)] rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-surface-subtle)]">
                {WORKSPACE_SHORTCUTS.filter((s) => s.scope === scope).map((s) => (
                  <div key={s.keys} className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                    <dt className="text-[var(--dmp-text-body)]">{s.label}</dt>
                    <dd className="px-2 py-0.5 rounded border border-[var(--dmp-border)] bg-[var(--dmp-surface)] font-mono text-[11px] font-medium text-[var(--dmp-text-strong)] shrink-0">
                      {s.keys}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </Modal>

      <CommandPalette />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
