import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Building2,
  Download,
  Monitor,
  Moon,
  ShieldCheck,
  Sun,
  User,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme, type ThemePreference } from '../context/ThemeContext';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  canSwitchAccountType,
  defaultCompanyDetails,
  defaultSoloDetails,
  validateCompanyDetails,
  validateSoloDetails,
  type AccountType,
  type CompanyDetails,
  type FieldErrors,
  type SoloDetails,
} from '../config/accountSetup';
import { getPlanConfig } from '../config/plans';
import {
  appendAuditLog,
  fetchSecurityAndPrivacy,
  saveRetentionSettings,
  submitPrivacyRequest,
} from '../services/stage4Service';
import type {
  AuditLogEntry,
  ConsentRecord,
  PrivacyRequest,
  RetentionSettings,
} from '../types/stage4';
import { buildCsvDocument, maskEmail } from '../utils/workspaceShortcuts';
import {
  Badge,
  Breadcrumbs,
  Button,
  Drawer,
  EmptyState,
  Input,
  Modal,
  PageErrorState,
  PageLoadingState,
  PageStateBar,
  PartialDataBanner,
  PermissionDeniedState,
  Select,
  Tabs,
} from '../components/ui';
import {
  CompanyDetailsFields,
  PrivacyNoticeInlineLink,
  SoloDetailsFields,
} from '../components/auth/AccountTypeWidgets';
import { ClientAutoSyncCard } from '../components/analytics/ClientAutoSyncCard';

const DEMO_ACCOUNT_TYPE_KEY = 'dmp_demo_account_type_v1';

type SettingsTab =
  | 'profile'
  | 'organization'
  | 'account'
  | 'notifications'
  | 'security'
  | 'appearance'
  | 'integrations'
  | 'audit'
  | 'requests'
  | 'consent'
  | 'retention'
  | 'danger';

interface DemoAccountSnapshot {
  accountType: AccountType;
  companyDetails: CompanyDetails;
  soloDetails: SoloDetails;
}

function loadDemoAccountSnapshot(): DemoAccountSnapshot {
  try {
    const raw = window.localStorage.getItem(DEMO_ACCOUNT_TYPE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DemoAccountSnapshot>;
      return {
        accountType: parsed.accountType === 'solo' ? 'solo' : 'company',
        companyDetails: { ...defaultCompanyDetails(), companyName: 'Acme Digital Agency (DEMO)', ...(parsed.companyDetails ?? {}) },
        soloDetails: { ...defaultSoloDetails('Ananya Sharma'), ...(parsed.soloDetails ?? {}) },
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    accountType: 'company',
    companyDetails: { ...defaultCompanyDetails(), companyName: 'Acme Digital Agency (DEMO)' },
    soloDetails: defaultSoloDetails('Ananya Sharma'),
  };
}

export function SettingsPrivacyPage() {
  const { user, organization, memberCount, updateOrganizationAccountType } = useAuth();
  const { preference, setPreference, density, setDensity, reducedMotionOverride, setReducedMotionOverride } = useTheme();
  const { role, roleProfile, activeClient, can, deniedReason, previewState, setPreviewState, pushToast } = useWorkspace();

  const [activeTab, setActiveTab] = useState<SettingsTab>('appearance');
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>([]);
  const [requests, setRequests] = useState<PrivacyRequest[]>([]);
  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [retention, setRetention] = useState<RetentionSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Profile & Org preferences (DEMO local)
  const [profileName, setProfileName] = useState(user?.displayName || roleProfile.userName);
  const [profileTimezone, setProfileTimezone] = useState('Asia/Kolkata');
  const [orgDisplayName, setOrgDisplayName] = useState(organization?.companyDetails?.companyName ?? 'Acme Digital Agency (DEMO)');
  const [orgDefaultCurrency, setOrgDefaultCurrency] = useState('INR');
  const [notifEmail, setNotifEmail] = useState(true);
  const [notifApprovals, setNotifApprovals] = useState(true);
  const [notifTokenHealth, setNotifTokenHealth] = useState(true);
  const [defaultAttribution, setDefaultAttribution] = useState('7-day click / 1-day view');
  const [defaultSyncCadence, setDefaultSyncCadence] = useState('Daily snapshot (DEMO)');
  const [responseWindowDays, setResponseWindowDays] = useState(30);

  // Account type switch state
  const [demoAccount, setDemoAccount] = useState<DemoAccountSnapshot>(() => loadDemoAccountSnapshot());
  const [switchModalTarget, setSwitchModalTarget] = useState<AccountType | null>(null);
  const [switchCompanyForm, setSwitchCompanyForm] = useState<CompanyDetails>(() =>
    organization?.companyDetails ?? loadDemoAccountSnapshot().companyDetails
  );
  const [switchSoloForm, setSwitchSoloForm] = useState<SoloDetails>(() =>
    organization?.soloDetails ?? loadDemoAccountSnapshot().soloDetails
  );
  const [switchCompanyErrors, setSwitchCompanyErrors] = useState<
    FieldErrors<'companyName' | 'companySize' | 'country' | 'industry' | 'gstNumber' | 'companyRole'>
  >({});
  const [switchSoloErrors, setSwitchSoloErrors] = useState<FieldErrors<'fullName' | 'country' | 'primaryFocus'>>({});
  const [switchBusy, setSwitchBusy] = useState(false);
  const [switchError, setSwitchError] = useState('');

  // Audit Log filters & drawer
  const [auditCategory, setAuditCategory] = useState<string>('All');
  const [auditActor, setAuditActor] = useState<string>('All');
  const [auditFromDate, setAuditFromDate] = useState<string>('');
  const [auditQuery, setAuditQuery] = useState('');
  const [auditSortDir, setAuditSortDir] = useState<'desc' | 'asc'>('desc');
  const [selectedAudit, setSelectedAudit] = useState<AuditLogEntry | null>(null);

  // Privacy Center form
  const [reqType, setReqType] = useState<'Data Export' | 'Data Deletion'>('Data Export');
  const [reqEmail, setReqEmail] = useState('');
  const [reqClient, setReqClient] = useState('Kaveri Botanics');

  // Danger Zone typed confirmations
  const [dangerAction, setDangerAction] = useState<'transfer' | 'export' | 'delete' | null>(null);
  const [dangerConfirmText, setDangerConfirmText] = useState('');

  const currentAccountType: AccountType = organization?.accountType ?? demoAccount.accountType;
  const effectiveMemberCount = organization ? memberCount : 1;
  const activePlan = getPlanConfig(organization?.chosenPlan ?? 'free');
  const isOwnerOrAdmin = role === 'Agency Owner' || role === 'Platform Super Admin' || role === 'Agency Admin';
  const canAudit = can('security:audit');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchSecurityAndPrivacy();
      setAuditLog(res.auditLog);
      setRequests(res.privacyRequests);
      setConsents(res.consents);
      setRetention(res.retention);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load security & privacy settings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const auditActors = useMemo(
    () => ['All', ...Array.from(new Set(auditLog.map((r) => r.actor)))],
    [auditLog]
  );

  const filteredAudit = useMemo(() => {
    const q = auditQuery.trim().toLowerCase();
    const list = auditLog.filter((row) => {
      if (auditCategory !== 'All' && row.category !== auditCategory) return false;
      if (auditActor !== 'All' && row.actor !== auditActor) return false;
      if (auditFromDate && row.timestamp.slice(0, 10) < auditFromDate) return false;
      if (!q) return true;
      return (
        row.action.toLowerCase().includes(q) ||
        row.actor.toLowerCase().includes(q) ||
        row.resource.toLowerCase().includes(q) ||
        row.details.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) =>
      auditSortDir === 'desc'
        ? b.timestamp.localeCompare(a.timestamp)
        : a.timestamp.localeCompare(b.timestamp)
    );
  }, [auditLog, auditCategory, auditActor, auditFromDate, auditQuery, auditSortDir]);

  const handleExportAuditCsv = () => {
    const headers = ['Timestamp', 'Actor', 'Role', 'Category', 'Action', 'Resource', 'Details'];
    const rows = filteredAudit.map((r) => [
      r.timestamp,
      r.actor,
      r.role,
      r.category,
      r.action,
      r.resource,
      r.details,
    ]);
    const csv = buildCsvDocument(headers, rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `digimanagepro-audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    const entry = appendAuditLog({
      actor: roleProfile.userName,
      role,
      action: 'Exported audit log CSV',
      category: 'Privacy',
      resource: `${filteredAudit.length} rows`,
      details: 'Exported filtered audit trail snapshot (DEMO).',
      severity: 'info',
    });
    setAuditLog((prev) => [entry, ...prev]);
    pushToast({ title: 'Audit CSV exported & logged (DEMO)', variant: 'success' });
  };

  const handleSubmitRequest = async (e: FormEvent) => {
    e.preventDefault();
    if (!reqEmail.trim() || !canAudit) return;
    const res = await submitPrivacyRequest(
      { type: reqType, subjectEmail: reqEmail.trim(), clientName: reqClient },
      roleProfile.userName,
      role
    );
    setRequests(res.privacyRequests);
    setAuditLog(res.auditLog);
    setReqEmail('');
    pushToast({
      title: `${reqType} request queued (DEMO)`,
      description: `Due within ${responseWindowDays} days. Logged in Audit Log.`,
      variant: 'success',
    });
  };

  const handleSaveRetention = async (e: FormEvent) => {
    e.preventDefault();
    if (!retention || !canAudit) return;
    const res = await saveRetentionSettings(retention, roleProfile.userName, role);
    setRetention(res.retention);
    setAuditLog(res.auditLog);
    pushToast({ title: 'Retention settings updated (DEMO)', variant: 'success' });
  };

  const handleOpenSwitchModal = (target: AccountType) => {
    setSwitchError('');
    setSwitchCompanyErrors({});
    setSwitchSoloErrors({});
    setSwitchCompanyForm(organization?.companyDetails ?? demoAccount.companyDetails);
    setSwitchSoloForm(organization?.soloDetails ?? demoAccount.soloDetails);
    setSwitchModalTarget(target);
  };

  const handleConfirmSwitch = async () => {
    if (!switchModalTarget) return;
    setSwitchError('');
    const check = canSwitchAccountType({
      from: currentAccountType,
      to: switchModalTarget,
      memberCount: effectiveMemberCount,
    });
    if (!check.allowed) {
      setSwitchError(check.reason);
      return;
    }

    if (switchModalTarget === 'company') {
      const errs = validateCompanyDetails(switchCompanyForm);
      setSwitchCompanyErrors(errs);
      if (Object.keys(errs).length > 0) return;
    } else {
      const errs = validateSoloDetails(switchSoloForm);
      setSwitchSoloErrors(errs);
      if (Object.keys(errs).length > 0) return;
    }

    setSwitchBusy(true);
    try {
      if (organization) {
        await updateOrganizationAccountType({
          accountType: switchModalTarget,
          ...(switchModalTarget === 'company'
            ? { companyDetails: switchCompanyForm }
            : { soloDetails: switchSoloForm }),
        });
      } else {
        const nextSnapshot: DemoAccountSnapshot = {
          accountType: switchModalTarget,
          companyDetails: switchModalTarget === 'company' ? switchCompanyForm : demoAccount.companyDetails,
          soloDetails: switchModalTarget === 'solo' ? switchSoloForm : demoAccount.soloDetails,
        };
        setDemoAccount(nextSnapshot);
        try {
          window.localStorage.setItem(DEMO_ACCOUNT_TYPE_KEY, JSON.stringify(nextSnapshot));
        } catch {
          // ignore
        }
      }

      const logEntry = appendAuditLog({
        actor: roleProfile.userName,
        role,
        action: 'Changed account type',
        category: 'Auth',
        resource: `organizations/${organization?.orgId ?? 'demo-workspace'}`,
        details: `Switched workspace account type from ${currentAccountType} to ${switchModalTarget}.`,
        severity: 'warning',
      });
      setAuditLog((prev) => [logEntry, ...prev]);
      setSwitchModalTarget(null);
      pushToast({
        title: `Switched to ${switchModalTarget === 'company' ? 'Company' : 'Solo'} mode`,
        description: 'Change recorded in the Audit Log.',
        variant: 'success',
      });
    } catch (err) {
      setSwitchError(err instanceof Error ? err.message : 'Unable to switch account type.');
    } finally {
      setSwitchBusy(false);
    }
  };

  const oppositeType: AccountType = currentAccountType === 'company' ? 'solo' : 'company';
  const switchCheck = canSwitchAccountType({
    from: currentAccountType,
    to: oppositeType,
    memberCount: effectiveMemberCount,
  });

  const isSecurityTab = activeTab === 'audit' || activeTab === 'requests' || activeTab === 'consent' || activeTab === 'retention';
  const effectiveDenied = previewState === 'denied' || (isSecurityTab && !canAudit);

  const requiredConfirmPhrase =
    dangerAction === 'delete'
      ? 'DELETE WORKSPACE'
      : dangerAction === 'transfer'
      ? 'TRANSFER OWNERSHIP'
      : 'EXPORT ALL DATA';

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <Breadcrumbs items={[{ label: 'Overview', to: '/' }, { label: 'Settings & Privacy Center' }]} />
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl sm:text-[32px] leading-tight font-semibold tracking-tight text-[#0F172A]">
            Settings &amp; Privacy Center
          </h1>
          <Badge variant="brand">DEMO DATA</Badge>
        </div>
        <p className="text-sm text-[#64748B]">
          Profile, workspace preferences, appearance (Light / Dark / System), audit log, DPDP/GDPR privacy requests, and danger zone safeguards.
        </p>
      </div>

      <PageStateBar value={previewState} onChange={setPreviewState} />

      <div className="grid grid-cols-1 lg:grid-cols-[230px_minmax(0,1fr)] gap-5 items-start">
        <div className="lg:hidden">
          <Tabs
            activeId={activeTab}
            onChange={(v) => setActiveTab(v as SettingsTab)}
            items={[
              { id: 'appearance', label: 'Appearance' },
              { id: 'profile', label: 'Profile' },
              { id: 'organization', label: 'Organization' },
              { id: 'account', label: 'Account type' },
              { id: 'notifications', label: 'Notifications' },
              { id: 'security', label: 'Security' },
              { id: 'integrations', label: 'Integrations defaults' },
              { id: 'audit', label: 'Audit Log', count: auditLog.length },
              { id: 'requests', label: 'Privacy Center', count: requests.length },
              { id: 'consent', label: 'Consent Ledger', count: consents.length },
              { id: 'retention', label: 'Retention' },
              { id: 'danger', label: 'Danger zone' },
            ]}
          />
        </div>

        <nav aria-label="Settings sections" className="hidden lg:flex flex-col dmp-card p-2 gap-0.5 sticky top-20">
          {([
            { id: 'appearance' as SettingsTab, label: 'Appearance' },
            { id: 'profile' as SettingsTab, label: 'Profile' },
            { id: 'organization' as SettingsTab, label: 'Organization' },
            { id: 'account' as SettingsTab, label: 'Account type' },
            { id: 'notifications' as SettingsTab, label: 'Notifications' },
            { id: 'security' as SettingsTab, label: 'Security' },
            { id: 'integrations' as SettingsTab, label: 'Integrations defaults' },
            { id: 'audit' as SettingsTab, label: 'Audit Log', count: auditLog.length },
            { id: 'requests' as SettingsTab, label: 'Privacy Center', count: requests.length },
            { id: 'consent' as SettingsTab, label: 'Consent Ledger', count: consents.length },
            { id: 'retention' as SettingsTab, label: 'Retention' },
            { id: 'danger' as SettingsTab, label: 'Danger zone' },
          ]).map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-medium text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-indigo-50 text-[#4F46E5]'
                    : item.id === 'danger'
                    ? 'text-[#B91C1C] hover:bg-red-50'
                    : 'text-[#334155] hover:bg-[#F8FAFC]'
                }`}
              >
                <span className="truncate">{item.label}</span>
                {typeof item.count === 'number' && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                      active ? 'bg-indigo-100 text-[#4F46E5]' : 'bg-[#F1F5F9] text-[#64748B]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="min-w-0">

      {effectiveDenied ? (
        <PermissionDeniedState
          description={deniedReason('security:audit')}
          onResetState={previewState === 'denied' ? () => setPreviewState('ready') : undefined}
        />
      ) : previewState === 'loading' || loading ? (
        <PageLoadingState />
      ) : previewState === 'error' || error ? (
        <PageErrorState
          title="Unable to load Settings & Privacy Center"
          description={error ?? 'Simulated read failure.'}
          onRetry={() => {
            setPreviewState('ready');
            void loadData();
          }}
        />
      ) : previewState === 'empty' ? (
        <EmptyState
          icon={<ShieldCheck className="w-6 h-6" aria-hidden="true" />}
          title="No records available"
          description="Security actions, approvals, and privacy requests appear here as an append-only trail."
          action={<Button onClick={() => setPreviewState('ready')}>Load DEMO View</Button>}
        />
      ) : (
        <div className="space-y-5">
          {previewState === 'partial' && (
            <PartialDataBanner sources="DEMO local preferences active — cloud audit streaming deferred" />
          )}

          {activeTab === 'appearance' && (
            <section className="dmp-card p-5 sm:p-6 space-y-6 max-w-2xl">
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">Theme &amp; Accessibility Preferences</h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Saved locally in this browser. Print previews and exported PDF layouts always render in light mode.
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-[#0F172A]">Color theme</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5" role="radiogroup" aria-label="Theme preference">
                  {([
                    { id: 'light' as ThemePreference, label: 'Light', desc: 'Crisp light surfaces', icon: Sun },
                    { id: 'dark' as ThemePreference, label: 'Dark', desc: 'Low-glare dark surfaces', icon: Moon },
                    { id: 'system' as ThemePreference, label: 'System', desc: 'Follow OS setting', icon: Monitor },
                  ]).map((opt) => {
                    const Icon = opt.icon;
                    const active = preference === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setPreference(opt.id)}
                        className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-[#4F46E5] bg-indigo-50/70'
                            : 'border-[#E5E7EB] bg-white hover:bg-[#F8FAFC]'
                        }`}
                      >
                        <Icon className="w-4 h-4 text-[#4F46E5] mb-1.5" aria-hidden="true" />
                        <p className="text-sm font-semibold text-[#0F172A]">{opt.label}</p>
                        <p className="text-[11px] text-[#64748B]">{opt.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E5E7EB]">
                <Select
                  label="Table density"
                  value={density}
                  onChange={(e) => setDensity(e.target.value as 'comfortable' | 'compact')}
                  options={[
                    { value: 'comfortable', label: 'Comfortable (default)' },
                    { value: 'compact', label: 'Compact (more rows visible)' },
                  ]}
                />
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-[#0F172A]">Motion preference</p>
                  <label className="flex items-center gap-2.5 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-2 text-xs text-[#334155] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={reducedMotionOverride}
                      onChange={(e) => setReducedMotionOverride(e.target.checked)}
                      className="accent-[#4F46E5]"
                    />
                    <span>Reduce motion in workspace</span>
                  </label>
                </div>
              </div>
            </section>
          )}

          {activeTab === 'profile' && (
            <section className="dmp-card p-5 sm:p-6 space-y-4 max-w-xl">
              <h2 className="text-base font-semibold text-[#0F172A]">Profile Settings (DEMO)</h2>
              <Input label="Display name" value={profileName} onChange={(e) => setProfileName(e.target.value)} />
              <Input label="Email" value={user?.email ?? 'owner@demo-agency.example'} disabled />
              <Select
                label="Display timezone"
                value={profileTimezone}
                onChange={(e) => setProfileTimezone(e.target.value)}
                options={[
                  { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST)' },
                  { value: 'UTC', label: 'UTC' },
                  { value: 'America/New_York', label: 'America/New_York (ET)' },
                ]}
              />
              <Button onClick={() => pushToast({ title: 'Profile preferences saved (DEMO)', variant: 'success' })}>
                Save Profile
              </Button>
            </section>
          )}

          {activeTab === 'organization' && (
            <section className="dmp-card p-5 sm:p-6 space-y-5 max-w-xl">
              <div className="flex items-center gap-3.5 pb-4 border-b border-[#E5E7EB]">
                <span
                  className="w-12 h-12 rounded-full bg-gradient-to-br from-[#6D28D9] to-[#4F46E5] text-white text-lg font-bold inline-flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  {(orgDisplayName.trim()[0] || 'D').toUpperCase()}
                </span>
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-[#0F172A] truncate">
                    {orgDisplayName || 'Organization Details'}
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    {currentAccountType === 'company' ? 'Digital Marketing Agency' : 'Solo Workspace'} · DEMO
                  </p>
                </div>
              </div>
              <Input label="Workspace name" value={orgDisplayName} onChange={(e) => setOrgDisplayName(e.target.value)} />
              <Select
                label="Default reporting currency"
                value={orgDefaultCurrency}
                onChange={(e) => setOrgDefaultCurrency(e.target.value)}
                options={[
                  { value: 'INR', label: 'INR (₹)' },
                  { value: 'USD', label: 'USD ($)' },
                  { value: 'EUR', label: 'EUR (€)' },
                  { value: 'GBP', label: 'GBP (£)' },
                ]}
              />
              <Button onClick={() => pushToast({ title: 'Organization settings saved (DEMO)', variant: 'success' })}>
                Save Organization
              </Button>
            </section>
          )}

          {activeTab === 'notifications' && (
            <section className="dmp-card p-5 sm:p-6 space-y-4 max-w-xl text-xs">
              <h2 className="text-base font-semibold text-[#0F172A]">Notification Preferences (DEMO)</h2>
              {[
                { label: 'Weekly digest emails (planned)', checked: notifEmail, set: setNotifEmail },
                { label: 'Approvals Inbox requests & decisions', checked: notifApprovals, set: setNotifApprovals },
                { label: 'Integration token expiration alerts', checked: notifTokenHealth, set: setNotifTokenHealth },
              ].map((item) => (
                <label key={item.label} className="flex items-center justify-between gap-3 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-3 cursor-pointer">
                  <span className="font-medium text-[#0F172A]">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={(e) => item.set(e.target.checked)}
                    className="w-4 h-4 accent-[#4F46E5]"
                  />
                </label>
              ))}
              <Button onClick={() => pushToast({ title: 'Notification preferences saved (DEMO)', variant: 'success' })}>
                Save Notifications
              </Button>
            </section>
          )}

          {activeTab === 'security' && (
            <section className="dmp-card p-5 sm:p-6 space-y-4 max-w-2xl text-xs">
              <h2 className="text-base font-semibold text-[#0F172A]">Security Controls</h2>
              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-4 space-y-1">
                <p className="font-semibold text-[#0F172A]">Multi-factor authentication (MFA)</p>
                <p className="text-[#475569]">Recommended for all Agency Owner and Admin accounts. Live MFA enrollment requires Firebase Auth identity configuration.</p>
              </div>
              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-4 space-y-1">
                <p className="font-semibold text-[#0F172A]">Backend-enforced billing &amp; audit logs</p>
                <p className="text-[#475569]">Subscription plan, status, dates, and audit log writes are strictly backend-only under Firestore rules (unchanged in this UI pass).</p>
              </div>
            </section>
          )}

          {activeTab === 'integrations' && (
            <div className="space-y-5">
              <section className="dmp-card p-5 sm:p-6 space-y-4 max-w-xl">
                <h2 className="text-base font-semibold text-[#0F172A]">Integration Defaults</h2>
                <Select
                  label="Default attribution window display"
                  value={defaultAttribution}
                  onChange={(e) => setDefaultAttribution(e.target.value)}
                  options={[
                    { value: '7-day click / 1-day view', label: '7-day click / 1-day view (Meta default)' },
                    { value: '30-day click', label: '30-day click (Google Ads default)' },
                  ]}
                />
                <Select
                  label="Preferred sync cadence"
                  value={defaultSyncCadence}
                  onChange={(e) => setDefaultSyncCadence(e.target.value)}
                  options={[
                    { value: 'Daily snapshot (DEMO)', label: 'Daily snapshot' },
                    { value: 'Every 6 hours (when live)', label: 'Every 6 hours (when live)' },
                    { value: 'Every 1 hour (when live)', label: 'Every 1 hour (when live)' },
                  ]}
                />
                <Button onClick={() => pushToast({ title: 'Integration defaults saved', variant: 'success' })}>
                  Save Defaults
                </Button>
              </section>

              <ClientAutoSyncCard
                clientId={activeClient?.id ?? 'cli_kaveri'}
                clientName={activeClient?.name ?? 'Kaveri Botanics'}
              />
            </div>
          )}

          {activeTab === 'account' && (
            <section className="dmp-card p-5 sm:p-6 space-y-5 max-w-2xl">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="w-10 h-10 rounded-lg bg-indigo-50 border border-indigo-200 text-[#4F46E5] flex items-center justify-center shrink-0">
                    {currentAccountType === 'company' ? (
                      <Building2 className="w-5 h-5" aria-hidden="true" />
                    ) : (
                      <User className="w-5 h-5" aria-hidden="true" />
                    )}
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-[#0F172A]">
                        {currentAccountType === 'company' ? 'Company workspace' : 'Solo workspace'}
                      </h2>
                      <Badge variant={currentAccountType === 'company' ? 'brand' : 'neutral'}>
                        {currentAccountType === 'company' ? 'Company' : 'Solo'}
                      </Badge>
                      {!organization && <Badge variant="warning">DEMO preview</Badge>}
                    </div>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      {currentAccountType === 'company'
                        ? 'Supports teams, multiple clients, and inviting members within your plan seat limits.'
                        : 'Single-owner workspace with simplified onboarding. Team invitations are available on upgrade.'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-3">
                  <p className="text-[#64748B]">Current members</p>
                  <p className="font-semibold text-[#0F172A] mt-0.5 tabular-nums">
                    {effectiveMemberCount} {effectiveMemberCount === 1 ? 'member' : 'members'}
                  </p>
                </div>
                <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-3">
                  <p className="text-[#64748B]">Starting plan</p>
                  <p className="font-semibold text-[#0F172A] mt-0.5">
                    {activePlan.name} ({activePlan.limits.seatsLabel})
                  </p>
                </div>
              </div>

              {!switchCheck.allowed && (
                <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-[#92400E]">
                  {switchCheck.reason}
                </div>
              )}

              <div className="pt-4 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-3">
                <p className="text-[11px] text-[#64748B]">
                  Every switch is recorded in the Audit Log. <PrivacyNoticeInlineLink />
                </p>
                <Button
                  variant="secondary"
                  disabled={!isOwnerOrAdmin || !switchCheck.allowed}
                  onClick={() => handleOpenSwitchModal(oppositeType)}
                >
                  Switch to {oppositeType === 'company' ? 'Company' : 'Solo'}
                </Button>
              </div>
            </section>
          )}

          {activeTab === 'audit' && (
            <section className="dmp-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <p className="text-[#64748B]">
                  Immutable append-only log (DEMO). Entries cannot be edited or deleted by workspace members.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<Download className="w-3.5 h-3.5" aria-hidden="true" />}
                  onClick={handleExportAuditCsv}
                >
                  Export CSV
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <Input
                  aria-label="Search audit log"
                  placeholder="Search action, resource..."
                  value={auditQuery}
                  onChange={(e) => setAuditQuery(e.target.value)}
                />
                <Select
                  aria-label="Filter audit category"
                  value={auditCategory}
                  onChange={(e) => setAuditCategory(e.target.value)}
                  options={['All', 'Approval', 'Integration', 'CRM', 'Content', 'Automation', 'Privacy', 'Billing', 'Auth'].map(
                    (c) => ({ value: c, label: c })
                  )}
                />
                <Select
                  aria-label="Filter audit actor"
                  value={auditActor}
                  onChange={(e) => setAuditActor(e.target.value)}
                  options={auditActors.map((a) => ({ value: a, label: a }))}
                />
                <Input
                  aria-label="Filter from date"
                  type="date"
                  value={auditFromDate}
                  onChange={(e) => setAuditFromDate(e.target.value)}
                />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs min-w-[740px]">
                  <thead>
                    <tr className="border-b border-[#E5E7EB] text-[#64748B]">
                      <th className="py-2.5 pr-3 font-medium">
                        <button
                          type="button"
                          onClick={() => setAuditSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
                          className="font-medium hover:text-[#0F172A] cursor-pointer"
                        >
                          Timestamp {auditSortDir === 'desc' ? '↓' : '↑'}
                        </button>
                      </th>
                      <th className="py-2.5 px-3 font-medium">Actor / Role</th>
                      <th className="py-2.5 px-3 font-medium">Category</th>
                      <th className="py-2.5 px-3 font-medium">Action</th>
                      <th className="py-2.5 px-3 font-medium">Resource</th>
                      <th className="py-2.5 pl-3 font-medium">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {filteredAudit.map((row) => (
                      <tr
                        key={row.id}
                        onClick={() => setSelectedAudit(row)}
                        className="hover:bg-[#F8FAFC] cursor-pointer"
                      >
                        <td className="py-3 pr-3 whitespace-nowrap text-[#64748B] tabular-nums">{row.timestamp}</td>
                        <td className="py-3 px-3">
                          <p className="font-medium text-[#0F172A]">{row.actor}</p>
                          <p className="text-[11px] text-[#64748B]">{row.role}</p>
                        </td>
                        <td className="py-3 px-3">
                          <Badge variant={row.severity === 'critical' ? 'error' : row.severity === 'warning' ? 'warning' : 'neutral'}>
                            {row.category}
                          </Badge>
                        </td>
                        <td className="py-3 px-3 font-medium text-[#0F172A]">{row.action}</td>
                        <td className="py-3 px-3 text-[#334155]">
                          {row.resource.includes('@') && !isOwnerOrAdmin ? maskEmail(row.resource) : row.resource}
                        </td>
                        <td className="py-3 pl-3 text-[#64748B]">{row.details}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activeTab === 'requests' && (
            <div className="space-y-4">
              <div role="status" className="rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-2.5 text-xs text-[#92400E] flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong>DRAFT – requires legal review.</strong> Response window shown below is configurable and illustrative only.
                </span>
                <div className="flex items-center gap-3">
                  <Link to="/privacy" className="underline font-medium">Privacy Policy (draft)</Link>
                  <Link to="/terms" className="underline font-medium">Terms (draft)</Link>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <form onSubmit={(e) => void handleSubmitRequest(e)} className="dmp-card p-5 space-y-4">
                  <h2 className="text-base font-semibold text-[#0F172A]">New Privacy Request (DEMO)</h2>
                  <Select
                    label="Request Type"
                    value={reqType}
                    onChange={(e) => setReqType(e.target.value as 'Data Export' | 'Data Deletion')}
                    options={[
                      { value: 'Data Export', label: 'Data Export / Access' },
                      { value: 'Data Deletion', label: 'Data Deletion (Right to erasure)' },
                    ]}
                  />
                  <Input
                    label="Data Subject Email"
                    type="email"
                    placeholder="person@example.com"
                    value={reqEmail}
                    onChange={(e) => setReqEmail(e.target.value)}
                    required
                  />
                  <Select
                    label="Client Brand Scope"
                    value={reqClient}
                    onChange={(e) => setReqClient(e.target.value)}
                    options={[
                      { value: 'Kaveri Botanics', label: 'Kaveri Botanics' },
                      { value: 'Deccan Fit Studio', label: 'Deccan Fit Studio' },
                      { value: 'Veranda Homes', label: 'Veranda Homes' },
                    ]}
                  />
                  <Input
                    label="Response window (days)"
                    type="number"
                    min={7}
                    max={90}
                    value={responseWindowDays}
                    onChange={(e) => setResponseWindowDays(Math.max(7, Number(e.target.value) || 30))}
                  />
                  <Button type="submit" className="w-full">
                    Submit Request (DEMO)
                  </Button>
                </form>

                <div className="lg:col-span-2 space-y-4">
                  <div className="dmp-card p-5 space-y-3">
                    <h2 className="text-base font-semibold text-[#0F172A]">Active Requests Queue</h2>
                    <div className="divide-y divide-[#E5E7EB]">
                      {requests.map((r) => (
                        <div key={r.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge variant={r.type === 'Data Deletion' ? 'error' : 'info'}>{r.type}</Badge>
                              <span className="text-sm font-medium text-[#0F172A]">
                                {isOwnerOrAdmin ? r.subjectEmail : maskEmail(r.subjectEmail)}
                              </span>
                            </div>
                            <p className="text-xs text-[#64748B] mt-0.5">
                              {r.clientName} · Requested {r.requestedAt} by {r.requestedBy} · Due: {r.dueDate}
                            </p>
                          </div>
                          <Badge variant={r.status.startsWith('Completed') ? 'success' : 'warning'}>{r.status}</Badge>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="dmp-card p-5 space-y-2 text-xs">
                    <h3 className="text-sm font-semibold text-[#0F172A]">Subprocessor List (Placeholder)</h3>
                    <p className="text-[#64748B]">Verify legal contracts, DPAs, and hosting regions before launch.</p>
                    <ul className="divide-y divide-[#F1F5F9]">
                      {[
                        { name: 'Google Cloud / Firebase', role: 'Auth, Firestore database, Cloud Functions (planned)', status: 'Configured' },
                        { name: 'Vercel', role: 'Static SPA hosting & CDN edge delivery', status: 'Configured' },
                        { name: 'Payment Processor (TBD)', role: 'No live processor connected (MOCK mode)', status: 'Pending' },
                      ].map((sp) => (
                        <li key={sp.name} className="py-2 flex items-center justify-between gap-3">
                          <div>
                            <p className="font-medium text-[#0F172A]">{sp.name}</p>
                            <p className="text-[#64748B]">{sp.role}</p>
                          </div>
                          <Badge variant="neutral">{sp.status}</Badge>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'consent' && (
            <section className="dmp-card p-5 overflow-x-auto">
              <h2 className="text-base font-semibold text-[#0F172A] mb-3">Consent Ledger</h2>
              <table className="w-full text-left border-collapse text-xs min-w-[680px]">
                <thead>
                  <tr className="border-b border-[#E5E7EB] text-[#64748B]">
                    <th className="py-2.5 pr-3 font-medium">Contact</th>
                    <th className="py-2.5 px-3 font-medium">Source &amp; Channel</th>
                    <th className="py-2.5 px-3 font-medium">Purpose</th>
                    <th className="py-2.5 px-3 font-medium">Updated</th>
                    <th className="py-2.5 pl-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {consents.map((c) => (
                    <tr key={c.id}>
                      <td className="py-3 pr-3">
                        <p className="font-medium text-[#0F172A]">{c.contactName}</p>
                        <p className="text-[11px] text-[#64748B]">{isOwnerOrAdmin ? c.email : maskEmail(c.email)}</p>
                      </td>
                      <td className="py-3 px-3 text-[#334155]">
                        <p>{c.source}</p>
                        <p className="text-[11px] text-[#64748B]">{c.channel}</p>
                      </td>
                      <td className="py-3 px-3 text-[#334155]">{c.purpose}</td>
                      <td className="py-3 px-3 text-[#64748B] tabular-nums">{c.updatedAt}</td>
                      <td className="py-3 pl-3">
                        <Badge variant={c.status === 'Granted' ? 'success' : c.status === 'Pending' ? 'warning' : 'error'}>
                          {c.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {activeTab === 'retention' && retention && (
            <form onSubmit={(e) => void handleSaveRetention(e)} className="dmp-card p-6 space-y-4 max-w-xl">
              <h2 className="text-base font-semibold text-[#0F172A]">Data Retention Policy (DEMO)</h2>
              <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs text-[#92400E] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#D97706]" aria-hidden="true" />
                <span>Shortening retention windows permanently purges older records once automated jobs are enabled. Review with legal counsel before reducing limits.</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Raw Analytics Retention (months)"
                  type="number"
                  min={3}
                  max={60}
                  value={retention.rawAnalyticsMonths}
                  onChange={(e) => setRetention({ ...retention, rawAnalyticsMonths: Number(e.target.value) })}
                />
                <Input
                  label="CRM Lead Retention (months)"
                  type="number"
                  min={3}
                  max={60}
                  value={retention.crmLeadMonths}
                  onChange={(e) => setRetention({ ...retention, crmLeadMonths: Number(e.target.value) })}
                />
                <Input
                  label="Audit Log Retention (years)"
                  type="number"
                  min={1}
                  max={10}
                  value={retention.auditLogYears}
                  onChange={(e) => setRetention({ ...retention, auditLogYears: Number(e.target.value) })}
                />
                <Input
                  label="Exported Reports Cache (days)"
                  type="number"
                  min={7}
                  max={365}
                  value={retention.exportedReportsDays}
                  onChange={(e) => setRetention({ ...retention, exportedReportsDays: Number(e.target.value) })}
                />
              </div>
              <Button type="submit">Save Retention Policy</Button>
            </form>
          )}

          {activeTab === 'danger' && (
            <section className="rounded-xl border border-red-200 bg-red-50/40 p-5 sm:p-6 space-y-4 max-w-2xl">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h2 className="text-base font-semibold text-[#991B1B]">Danger Zone (DEMO safeguards)</h2>
                  <p className="text-xs text-[#7F1D1D] mt-0.5">
                    Every destructive action requires typing a confirmation phrase. Nothing real is deleted in DEMO mode.
                  </p>
                </div>
              </div>
              <div className="space-y-2.5">
                {[
                  { id: 'export' as const, title: 'Export all workspace data', desc: 'Queues a full DEMO archive export.', btn: 'Request export', variant: 'secondary' as const },
                  { id: 'transfer' as const, title: 'Transfer organization ownership', desc: 'Moves Agency Owner role to another active member.', btn: 'Transfer ownership', variant: 'secondary' as const },
                  { id: 'delete' as const, title: 'Delete organization', desc: 'Irreversible in production — requires typed confirmation.', btn: 'Delete organization', variant: 'danger' as const },
                ].map((item) => (
                  <div key={item.id} className="rounded-lg border border-red-200/80 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[#0F172A]">{item.title}</p>
                      <p className="text-xs text-[#64748B]">{item.desc}</p>
                    </div>
                    <Button
                      variant={item.variant}
                      size="sm"
                      disabled={!isOwnerOrAdmin}
                      onClick={() => {
                        setDangerConfirmText('');
                        setDangerAction(item.id);
                      }}
                    >
                      {item.btn}
                    </Button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
        </div>
      </div>

      {/* Audit Detail Drawer */}
      <Drawer
        open={Boolean(selectedAudit)}
        onClose={() => setSelectedAudit(null)}
        title={selectedAudit?.action ?? 'Audit Event'}
        subtitle={selectedAudit ? `${selectedAudit.timestamp} · ${selectedAudit.category}` : undefined}
        footer={<Button variant="secondary" onClick={() => setSelectedAudit(null)}>Close</Button>}
      >
        {selectedAudit && (
          <dl className="space-y-2.5 text-xs text-[#334155]">
            <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-3">
              <dt className="text-[#64748B]">Actor &amp; Role</dt>
              <dd className="font-semibold text-[#0F172A] mt-0.5">{selectedAudit.actor} ({selectedAudit.role})</dd>
            </div>
            <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-3">
              <dt className="text-[#64748B]">Resource</dt>
              <dd className="font-mono text-[#0F172A] mt-0.5 break-all">{selectedAudit.resource}</dd>
            </div>
            <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-3">
              <dt className="text-[#64748B]">Details</dt>
              <dd className="mt-0.5">{selectedAudit.details}</dd>
            </div>
          </dl>
        )}
      </Drawer>

      {/* Danger Zone Typed Confirmation Modal */}
      <Modal
        open={Boolean(dangerAction)}
        onClose={() => setDangerAction(null)}
        title={`Confirm ${dangerAction === 'delete' ? 'deletion' : dangerAction === 'transfer' ? 'ownership transfer' : 'workspace export'}`}
        description={`Type "${requiredConfirmPhrase}" below to confirm (DEMO simulation only).`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDangerAction(null)}>Cancel</Button>
            <Button
              variant={dangerAction === 'delete' ? 'danger' : 'primary'}
              disabled={dangerConfirmText !== requiredConfirmPhrase}
              onClick={() => {
                appendAuditLog({
                  actor: roleProfile.userName,
                  role,
                  action: `Danger zone: ${dangerAction} (DEMO)`,
                  category: 'Privacy',
                  resource: orgDisplayName,
                  details: 'Confirmed with typed phrase (no live destruction executed).',
                  severity: 'critical',
                });
                setDangerAction(null);
                pushToast({ title: `${dangerAction} confirmed in DEMO mode`, description: 'No real records were deleted.', variant: 'info' });
              }}
            >
              Confirm
            </Button>
          </>
        }
      >
        <Input
          label={`Type ${requiredConfirmPhrase}`}
          value={dangerConfirmText}
          onChange={(e) => setDangerConfirmText(e.target.value)}
          placeholder={requiredConfirmPhrase}
        />
      </Modal>

      {switchModalTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dmp-switch-account-title"
        >
          <div className="w-full max-w-lg rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-xl space-y-4 my-auto">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="dmp-switch-account-title" className="text-base font-semibold text-[#0F172A]">
                  Switch to {switchModalTarget === 'company' ? 'Company' : 'Solo'} mode?
                </h2>
                <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
                  {switchModalTarget === 'solo'
                    ? 'Team invitations will be marked "available on upgrade" and the workspace stays owner-only.'
                    : 'Team seat collaboration and member invitations will be enabled within your plan seat limits.'}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setSwitchModalTarget(null)}
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {switchError && (
              <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-[#991B1B]">
                {switchError}
              </div>
            )}

            {switchModalTarget === 'company' ? (
              <CompanyDetailsFields
                value={switchCompanyForm}
                onChange={(next) => {
                  setSwitchCompanyErrors({});
                  setSwitchCompanyForm(next);
                }}
                errors={switchCompanyErrors}
              />
            ) : (
              <SoloDetailsFields
                value={switchSoloForm}
                onChange={(next) => {
                  setSwitchSoloErrors({});
                  setSwitchSoloForm(next);
                }}
                errors={switchSoloErrors}
              />
            )}

            <div className="pt-3 border-t border-[#E5E7EB] flex items-center justify-end gap-2.5">
              <Button variant="secondary" onClick={() => setSwitchModalTarget(null)}>Cancel</Button>
              <Button loading={switchBusy} onClick={() => void handleConfirmSwitch()}>Confirm switch</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
