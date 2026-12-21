import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Lock,
  Play,
  Plug,
  RefreshCw,
  ShieldAlert,
  Unplug,
  XCircle,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { fetchIntegrations, fetchSyncJobs, updateIntegrationStatus } from '../services/stage4Service';
import { getProviderAdapter } from '../integrations/adapters/registry';
import { isProviderLiveEnabled } from '../integrations/config';
import type { CoreProviderId, SyncJobRecord } from '../integrations/types';
import type { IntegrationItem, IntegrationProviderId } from '../types/stage4';
import {
  Badge,
  Breadcrumbs,
  Button,
  EmptyState,
  Modal,
  PageErrorState,
  PageLoadingState,
  PageStateBar,
  PartialDataBanner,
  PermissionDeniedState,
  ProviderLogoTile,
} from '../components/ui';

type PendingAction = {
  item: IntegrationItem;
  action: 'connect' | 'reauthorize' | 'disconnect';
};

function isCoreProvider(id: IntegrationProviderId): id is CoreProviderId {
  return id === 'google_ads' || id === 'meta_ads' || id === 'ga4';
}

function statusBadge(item: IntegrationItem) {
  const isLive = item.dataMode === 'live' && item.status === 'connected';
  switch (item.status) {
    case 'connected':
      return (
        <Badge variant="success" icon={<CheckCircle2 className="w-3 h-3" aria-hidden="true" />}>
          {isLive ? 'LIVE · Connected' : 'Connected (DEMO)'}
        </Badge>
      );
    case 'disconnected':
      return <Badge variant="neutral">Disconnected</Badge>;
    case 'error_expired':
      return (
        <Badge variant="warning" icon={<AlertTriangle className="w-3 h-3" aria-hidden="true" />}>
          Token Expired
        </Badge>
      );
    case 'error_revoked':
      return (
        <Badge variant="error" icon={<XCircle className="w-3 h-3" aria-hidden="true" />}>
          Access Revoked
        </Badge>
      );
    case 'error_quota':
      return (
        <Badge variant="warning" icon={<ShieldAlert className="w-3 h-3" aria-hidden="true" />}>
          Quota / Approval
        </Badge>
      );
  }
}

export function IntegrationsPage() {
  const { role, roleProfile, activeOrgId, can, deniedReason, previewState, setPreviewState, pushToast } = useWorkspace();
  const [items, setItems] = useState<IntegrationItem[]>([]);
  const [syncJobs, setSyncJobs] = useState<SyncJobRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [submittingId, setSubmittingId] = useState<IntegrationProviderId | null>(null);
  const [syncingId, setSyncingId] = useState<CoreProviderId | null>(null);
  const [showRawScopes, setShowRawScopes] = useState<Record<string, boolean>>({});
  const [selectedJob, setSelectedJob] = useState<SyncJobRecord | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'google' | 'meta' | 'other'>('all');

  const canManage = can('integrations:manage');

  const filteredItems = items.filter((item) => {
    if (categoryFilter === 'all') return true;
    const key = `${item.id} ${item.vendor} ${item.name}`.toLowerCase();
    if (categoryFilter === 'google') return key.includes('google') || key.includes('ga4') || key.includes('search console') || key.includes('business');
    if (categoryFilter === 'meta') return key.includes('meta') || key.includes('instagram') || key.includes('facebook');
    return !key.includes('google') && !key.includes('ga4') && !key.includes('meta');
  });

  const renderConnectorTile = (id: IntegrationProviderId) => (
    <ProviderLogoTile provider={id} size="md" />
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [integRes, jobRes] = await Promise.all([fetchIntegrations(), fetchSyncJobs()]);
      setItems(integRes);
      setSyncJobs(jobRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load integration adapters.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const confirmAction = async () => {
    if (!pendingAction || !canManage) return;
    setSubmittingId(pendingAction.item.id);
    try {
      const updated = await updateIntegrationStatus(
        pendingAction.item.id,
        pendingAction.action,
        roleProfile.userName,
        role
      );
      setItems(updated);
      pushToast({
        title:
          pendingAction.item.approvalRequired && pendingAction.action !== 'disconnect'
            ? `${pendingAction.item.name} remains gated`
            : `${pendingAction.item.name} ${pendingAction.action} simulated`,
        description: 'Tokens are never stored in Firestore or the browser. Approval status stays unverified until provider review completes.',
        variant: pendingAction.item.approvalRequired && pendingAction.action !== 'disconnect' ? 'warning' : 'success',
      });
    } finally {
      setSubmittingId(null);
      setPendingAction(null);
    }
  };

  const handlePreviewSync = async (item: IntegrationItem) => {
    if (!isCoreProvider(item.id)) return;
    setSyncingId(item.id);
    try {
      const adapter = getProviderAdapter(item.id);
      const startedAt = new Date().toISOString();
      const res = await adapter.fetchMetrics(
        {
          orgId: activeOrgId ?? 'org_demo_acme',
          clientId: 'cli_kaveri',
          accountId: item.accountLabel,
          mode: adapter.mode,
        },
        {
          startDate: '2026-12-12',
          endDate: '2026-12-19',
          timezone: 'Asia/Kolkata',
          currency: 'INR',
        },
        item.id === 'ga4' ? 'property' : 'campaign'
      );

      const newJob: SyncJobRecord = {
        id: res.raw.rawId,
        orgId: res.raw.orgId,
        clientId: res.raw.clientId,
        providerId: item.id,
        accountId: res.raw.accountId,
        idempotencyKey: res.raw.idempotencyKey,
        status: res.error?.code === 'LIMITED_ACCESS' ? 'succeeded' : res.error ? 'failed' : 'succeeded',
        dataMode: adapter.mode,
        apiVersion: adapter.apiVersion,
        startedAt,
        finishedAt: new Date().toISOString(),
        attempts: 1,
        rowsRaw: Array.isArray(res.normalized) ? res.normalized.length : 0,
        rowsNormalized: res.normalized.length,
        errors: res.error ? [`${res.error.code} — ${res.error.title}`] : [],
        rangeStart: '2026-12-12',
        rangeEnd: '2026-12-19',
        quotaNote: res.quota?.note,
      };
      setSyncJobs((prev) => [newJob, ...prev].slice(0, 12));

      pushToast({
        title: `${item.name} ${adapter.mode.toUpperCase()} sync preview completed`,
        description: `Raw payload staged first (${res.raw.apiVersion}) → ${res.normalized.length} normalized rows with provenance.`,
        variant: res.error?.code === 'LIMITED_ACCESS' ? 'warning' : 'success',
      });
    } catch (err) {
      pushToast({
        title: `${item.name} sync preview failed`,
        description: err instanceof Error ? err.message : 'Unable to execute adapter.',
        variant: 'error',
      });
    } finally {
      setSyncingId(null);
    }
  };

  const effectiveDenied = previewState === 'denied' || !canManage;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <Breadcrumbs items={[{ label: 'Overview', to: '/' }, { label: 'Integration Center' }]} />
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-[32px] leading-tight font-semibold tracking-tight text-[#0F172A]">
              Integration Center
            </h1>
            <Badge variant="brand">DEMO ADAPTERS</Badge>
          </div>
          <p className="text-sm text-[#64748B]">
            Provider connectors for Google Ads (v26 — no developer token), Meta Marketing API (v27.0), GA4 Data API (v1beta), Search Console, and Business Profile. OAuth tokens live exclusively in Secret Manager via Cloud Functions.
          </p>
        </div>
        <Button
          variant="secondary"
          leftIcon={<RefreshCw className="w-4 h-4" aria-hidden="true" />}
          onClick={() => void loadData()}
          disabled={loading}
        >
          Refresh Health
        </Button>
      </div>

      <PageStateBar value={previewState} onChange={setPreviewState} />

      {effectiveDenied ? (
        <PermissionDeniedState
          description={deniedReason('integrations:manage')}
          onResetState={previewState === 'denied' ? () => setPreviewState('ready') : undefined}
        />
      ) : previewState === 'loading' || loading ? (
        <PageLoadingState />
      ) : previewState === 'error' || error ? (
        <PageErrorState
          title="Unable to fetch connector health"
          description={error ?? 'Simulated provider status check failure. Existing cached data remains protected.'}
          onRetry={() => {
            setPreviewState('ready');
            void loadData();
          }}
        />
      ) : previewState === 'empty' ? (
        <EmptyState
          icon={<Plug className="w-6 h-6" aria-hidden="true" />}
          title="No integrations configured"
          description="Connect a mock provider adapter to preview scopes, token health, and sync diagnostics."
          action={<Button onClick={() => setPreviewState('ready')}>Restore DEMO Connectors</Button>}
        />
      ) : (
        <div className="space-y-6">
          {previewState === 'partial' && (
            <PartialDataBanner sources="Meta Ads (token expired · Limited access) · Search Console (revoked) · Business Profile (approval required)" />
          )}

          <div role="status" className="rounded-xl border border-indigo-200 bg-indigo-50/60 px-4 py-3 text-xs text-[#312E81] flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-[#4F46E5] shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              <strong>Live connections depend on provider approval.</strong> Every provider flag defaults to <strong>OFF (DEMO)</strong> until OAuth verification and provider review complete. Google Ads developer tokens were sunset on 9 Sep 2026 — access levels are scoped per Google Cloud project.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F1F5F9] border border-[#E5E7EB]" role="tablist" aria-label="Filter integrations by provider">
              {(
                [
                  { id: 'all', label: `All (${items.length})` },
                  { id: 'google', label: 'Google' },
                  { id: 'meta', label: 'Meta' },
                  { id: 'other', label: 'Other' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={categoryFilter === tab.id}
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`h-8 px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    categoryFilter === tab.id
                      ? 'bg-white text-[#4338CA] shadow-sm'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-4">
            {filteredItems.map((item) => {
              const hasError = item.status.startsWith('error_');
              const isConnected = item.status === 'connected';
              const isBusy = submittingId === item.id;
              const core = isCoreProvider(item.id);
              const flagOn = isCoreProvider(item.id) ? isProviderLiveEnabled(item.id) : false;
              const isLimitedMeta = item.id === 'meta_ads' && (item.accessTier ?? 'Limited access') === 'Limited access';
              const isLive = item.dataMode === 'live' && isConnected && flagOn;

              return (
                <article
                  key={item.id}
                  className="dmp-card p-5 flex flex-col gap-4"
                  aria-label={`${item.name} integration`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      {renderConnectorTile(item.id)}
                      <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold text-[#0F172A]">{item.name}</h2>
                        <Badge variant={isLive ? 'success' : 'brand'}>{isLive ? 'LIVE' : 'DEMO'}</Badge>
                        {item.apiVersion && <Badge variant="neutral">{item.apiVersion}</Badge>}
                        {isLimitedMeta && <Badge variant="warning">Limited access</Badge>}
                        {item.approvalRequired && <Badge variant="warning">Approval required</Badge>}
                      </div>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        {item.category} · {item.vendor}
                        {item.accessTier && !isLimitedMeta && !item.approvalRequired ? ` · Tier: ${item.accessTier}` : ''}
                      </p>
                      </div>
                    </div>
                    {statusBadge(item)}
                  </div>

                  <dl className="grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] p-2.5">
                      <dt className="text-[#64748B]">Account / Property</dt>
                      <dd className="font-medium text-[#0F172A] mt-0.5 break-words">{item.accountLabel ?? '—'}</dd>
                    </div>
                    <div className="rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] p-2.5">
                      <dt className="text-[#64748B]">Token Health</dt>
                      <dd className="font-medium text-[#0F172A] mt-0.5">{item.tokenHealth}</dd>
                    </div>
                    <div className="rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] p-2.5">
                      <dt className="text-[#64748B]">Last Sync</dt>
                      <dd className="font-medium text-[#0F172A] mt-0.5 tabular-nums">{item.lastSync}</dd>
                    </div>
                    <div className="rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] p-2.5">
                      <dt className="text-[#64748B]">Feature Flag</dt>
                      <dd className="font-medium text-[#0F172A] mt-0.5">
                        {flagOn ? 'LIVE enabled' : 'OFF (DEMO fixture)'}
                      </dd>
                    </div>
                  </dl>

                  {item.quotaSummary && (
                    <div className="rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] px-3 py-2 text-xs text-[#334155]">
                      <span className="font-medium text-[#0F172A]">Quota / Tier:</span> {item.quotaSummary}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-medium text-[#0F172A]">Permissions requested (least privilege)</p>
                      <button
                        type="button"
                        onClick={() => setShowRawScopes((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                        className="text-[11px] font-medium text-[#4F46E5] hover:underline cursor-pointer"
                      >
                        {showRawScopes[item.id] ? 'Plain summary' : 'View raw scopes'}
                      </button>
                    </div>
                    {showRawScopes[item.id] ? (
                      <div className="flex flex-wrap gap-1.5">
                        {item.scopesRequested.map((scope) => (
                          <code
                            key={scope}
                            className="text-[11px] px-2 py-0.5 rounded-md bg-[#F1F5F9] border border-[#E2E8F0] text-[#334155] break-all"
                          >
                            {scope}
                          </code>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[#475569] rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] px-3 py-2">
                        Read-only reporting access ({item.scopesRequested.length} {item.scopesRequested.length === 1 ? 'scope' : 'scopes'}). Cannot modify budgets, pause campaigns, or change account billing.
                      </p>
                    )}
                  </div>

                  {isLimitedMeta && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs text-[#78350F]">
                      <strong>Limited access:</strong> Meta Marketing API v27.0 remains in Limited access until App Review, Business Verification, and Full Access approval are granted. Deprecated reach metrics are never requested.
                    </div>
                  )}

                  {item.approvalNote && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs text-[#78350F]">
                      <strong>Gated connector:</strong> {item.approvalNote}
                    </div>
                  )}

                  {hasError && item.errorTitle && (
                    <div
                      role="alert"
                      className="rounded-lg border border-red-200 bg-red-50/70 p-3 text-xs text-[#991B1B] space-y-1"
                    >
                      <p className="font-semibold">
                        {item.errorTitle}
                        {item.lastErrorCode ? ` (${item.lastErrorCode})` : ''}
                      </p>
                      <p>{item.errorDetail}</p>
                      {item.nextStep && <p className="text-[#7F1D1D]">Next step: {item.nextStep}</p>}
                    </div>
                  )}

                  <div className="mt-auto pt-3 border-t border-[#E5E7EB] flex flex-wrap items-center gap-2">
                    {!isConnected && (
                      <Button
                        variant="primary"
                        size="sm"
                        loading={isBusy}
                        onClick={() =>
                          setPendingAction({
                            item,
                            action: item.status === 'disconnected' ? 'connect' : 'reauthorize',
                          })
                        }
                      >
                        {item.status === 'disconnected' ? 'Connect (DEMO)' : 'Reauthorize (DEMO)'}
                      </Button>
                    )}
                    {isConnected && (
                      <Button
                        variant="secondary"
                        size="sm"
                        loading={isBusy}
                        onClick={() => setPendingAction({ item, action: 'reauthorize' })}
                      >
                        Reauthorize
                      </Button>
                    )}
                    {core && (
                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={<Play className="w-3 h-3" aria-hidden="true" />}
                        loading={syncingId === item.id}
                        onClick={() => void handlePreviewSync(item)}
                      >
                        Run {flagOn ? 'Sync' : 'DEMO Sync'}
                      </Button>
                    )}
                    {item.status !== 'disconnected' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        leftIcon={<Unplug className="w-3.5 h-3.5" aria-hidden="true" />}
                        onClick={() => setPendingAction({ item, action: 'disconnect' })}
                      >
                        Disconnect
                      </Button>
                    )}
                    <span className="ml-auto text-[11px] text-[#64748B]">
                      {isLive ? 'Secret Manager token' : 'DEMO mock adapter'}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Sync Engine Job History */}
          <section className="dmp-card overflow-hidden" aria-label="Recent sync jobs">
            <div className="px-5 py-4 border-b border-[#E5E7EB] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#4F46E5]" aria-hidden="true" />
                <h2 className="text-base font-semibold text-[#0F172A]">Sync Engine Job Log</h2>
                <Badge variant="neutral">Raw → Normalized</Badge>
              </div>
              <p className="text-xs text-[#64748B]">
                Cloud Scheduler → Cloud Tasks (one idempotent job per client account)
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F8FAFC] text-[#64748B] border-b border-[#E5E7EB]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Provider</th>
                    <th className="px-4 py-2.5 font-medium">Status</th>
                    <th className="px-4 py-2.5 font-medium">Mode</th>
                    <th className="px-4 py-2.5 font-medium">Version</th>
                    <th className="px-4 py-2.5 font-medium">Window</th>
                    <th className="px-4 py-2.5 font-medium text-right">Rows (Raw / Norm)</th>
                    <th className="px-4 py-2.5 font-medium">Started</th>
                    <th className="px-4 py-2.5 font-medium">Notes / Errors</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {syncJobs.map((job) => (
                    <tr
                      key={job.id}
                      onClick={() => setSelectedJob(job)}
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedJob(job);
                        }
                      }}
                      className="hover:bg-[#F8FAFC] cursor-pointer focus-visible:outline-none focus-visible:bg-indigo-50/50"
                    >
                      <td className="px-4 py-2.5 font-medium text-[#0F172A]">{job.providerId}</td>
                      <td className="px-4 py-2.5">
                        <Badge
                          variant={
                            job.status === 'succeeded'
                              ? 'success'
                              : job.status === 'failed'
                              ? 'error'
                              : 'warning'
                          }
                        >
                          {job.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 uppercase font-semibold text-[#475569]">{job.dataMode}</td>
                      <td className="px-4 py-2.5 font-mono text-[#334155]">{job.apiVersion}</td>
                      <td className="px-4 py-2.5 tabular-nums text-[#475569]">
                        {job.rangeStart} → {job.rangeEnd}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-[#0F172A]">
                        {job.rowsRaw} / {job.rowsNormalized}
                      </td>
                      <td className="px-4 py-2.5 tabular-nums text-[#64748B] whitespace-nowrap">{job.startedAt}</td>
                      <td className="px-4 py-2.5 text-[#64748B] max-w-[260px] truncate" title={job.errors.join(' · ') || job.quotaNote || 'OK'}>
                        {job.errors[0] ?? job.quotaNote ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      <Modal
        open={Boolean(pendingAction)}
        onClose={() => setPendingAction(null)}
        title={
          pendingAction
            ? `${pendingAction.action === 'disconnect' ? 'Disconnect' : pendingAction.action === 'connect' ? 'Connect' : 'Reauthorize'} ${pendingAction.item.name}?`
            : ''
        }
        description="OAuth PKCE confirmation — tokens are stored only in Secret Manager when live mode is enabled."
        footer={
          <>
            <Button variant="secondary" onClick={() => setPendingAction(null)}>
              Cancel
            </Button>
            <Button
              variant={pendingAction?.action === 'disconnect' ? 'danger' : 'primary'}
              onClick={() => void confirmAction()}
              loading={submittingId !== null}
            >
              Confirm {pendingAction?.action}
            </Button>
          </>
        }
      >
        {pendingAction && (
          <div className="space-y-3 text-sm text-[#334155]">
            <p>
              {pendingAction.action === 'disconnect'
                ? 'Disconnecting revokes access, deletes the Secret Manager credential when live, and pauses scheduled syncs while keeping historical metrics intact.'
                : pendingAction.item.approvalRequired
                ? 'Google Business Profile requires separate API approval. Confirming keeps this adapter in gated DEMO state.'
                : 'This simulates least-privilege OAuth PKCE consent for the scopes below. No live tokens are issued until the provider feature flag is enabled and approved.'}
            </p>
            <div className="rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] p-3 space-y-1">
              <p className="text-xs font-medium text-[#0F172A]">Minimum scopes requested:</p>
              {pendingAction.item.scopesRequested.map((s) => (
                <p key={s} className="text-xs text-[#64748B] break-all">
                  • {s}
                </p>
              ))}
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(selectedJob)}
        onClose={() => setSelectedJob(null)}
        title={selectedJob ? `Sync job · ${selectedJob.providerId}` : 'Sync job detail'}
        description={selectedJob ? `Idempotency key: ${selectedJob.idempotencyKey}` : undefined}
        maxWidthClass="max-w-lg"
        footer={<Button variant="primary" onClick={() => setSelectedJob(null)}>Close</Button>}
      >
        {selectedJob && (
          <dl className="space-y-2.5 text-xs text-[#334155]">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-2.5">
                <dt className="text-[#64748B]">Status / Mode</dt>
                <dd className="font-semibold text-[#0F172A] mt-0.5 uppercase">{selectedJob.status} · {selectedJob.dataMode}</dd>
              </div>
              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-2.5">
                <dt className="text-[#64748B]">API Version</dt>
                <dd className="font-mono font-medium text-[#0F172A] mt-0.5">{selectedJob.apiVersion}</dd>
              </div>
              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-2.5">
                <dt className="text-[#64748B]">Rows (Raw → Normalized)</dt>
                <dd className="font-semibold text-[#0F172A] mt-0.5 tabular-nums">{selectedJob.rowsRaw} → {selectedJob.rowsNormalized}</dd>
              </div>
              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-2.5">
                <dt className="text-[#64748B]">Attempts</dt>
                <dd className="font-semibold text-[#0F172A] mt-0.5 tabular-nums">{selectedJob.attempts}</dd>
              </div>
            </div>
            <div className="rounded-lg border border-[#E5E7EB] p-2.5">
              <dt className="text-[#64748B]">Window</dt>
              <dd className="font-medium text-[#0F172A] mt-0.5 tabular-nums">{selectedJob.rangeStart} → {selectedJob.rangeEnd}</dd>
            </div>
            <div className="rounded-lg border border-[#E5E7EB] p-2.5">
              <dt className="text-[#64748B]">Started / Finished</dt>
              <dd className="font-medium text-[#0F172A] mt-0.5 tabular-nums">{selectedJob.startedAt} / {selectedJob.finishedAt ?? '—'}</dd>
            </div>
            {selectedJob.quotaNote && (
              <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-2.5 text-[#78350F]">
                <strong>Quota note:</strong> {selectedJob.quotaNote}
              </div>
            )}
            {selectedJob.errors.length > 0 && (
              <div className="rounded-lg border border-red-200 bg-red-50/70 p-2.5 text-[#991B1B]">
                <strong>Errors:</strong> {selectedJob.errors.join(' · ')}
              </div>
            )}
          </dl>
        )}
      </Modal>
    </div>
  );
}
