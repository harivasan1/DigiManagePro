import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  Clock,
  Lock,
  Plus,
  XCircle,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { formatMoney } from '../services/demoDataService';
import { fetchAgencyOverview, type AgencyOverviewData } from '../services/metricsService';
import { FilterBar, useUrlFilters } from '../components/analytics/FilterBar';
import { MetricTooltip } from '../components/analytics/MetricTooltip';
import { DataSourceStatusStrip } from '../components/analytics/DataSourceBadge';
import { ClientDashboardSection } from '../components/analytics/ClientDashboardSection';
import {
  Badge,
  Breadcrumbs,
  FreshnessBadge,
  PageErrorState,
  PageLoadingState,
  PageStateBar,
  PartialDataBanner,
  PermissionDeniedState,
  Tabs,
} from '../components/ui';

function MiniSparkline({ values, color = '#4F46E5', label }: { values: number[]; color?: string; label: string }) {
  if (values.length < 2) return null;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const span = Math.max(1, max - min);
  const pts = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * 72;
      const y = 20 - ((v - min) / span) * 16 - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg width="72" height="22" viewBox="0 0 72 22" role="img" aria-label={label} className="shrink-0">
      <polyline fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points={pts} />
    </svg>
  );
}

type HealthSortKey = 'name' | 'health' | 'pacing' | 'crmLeads' | 'roas';

const HEALTH_RANK: Record<string, number> = { critical: 0, warning: 1, good: 2 };

export function OverviewPage() {
  const navigate = useNavigate();
  const {
    role,
    currency,
    setCurrency,
    can,
    previewState,
    setPreviewState,
  } = useWorkspace();
  const { filters, updateFilters } = useUrlFilters('all');
  const [viewMode, setViewMode] = useState<'agency' | 'client'>('agency');
  const [data, setData] = useState<AgencyOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<HealthSortKey>('health');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const canViewCosts = can('costs:view');
  const canSeeAllClients = can('clients:view');

  useEffect(() => {
    if (!canSeeAllClients) setViewMode('client');
  }, [canSeeAllClients]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchAgencyOverview({
      startDate: filters.startDate,
      endDate: filters.endDate,
      clientId: filters.clientId,
      channel: filters.channel,
      comparison: filters.comparison,
      currency,
    })
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load agency overview.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filters.startDate, filters.endDate, filters.clientId, filters.channel, filters.comparison, currency]);

  const sortedClients = useMemo(() => {
    if (!data) return [];
    const list = [...data.clients];
    list.sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case 'name':
          cmp = a.client.name.localeCompare(b.client.name);
          break;
        case 'health':
          cmp = (HEALTH_RANK[a.health] ?? 2) - (HEALTH_RANK[b.health] ?? 2);
          break;
        case 'pacing':
          cmp = a.pacingPct - b.pacingPct;
          break;
        case 'crmLeads':
          cmp = a.crmLeads - b.crmLeads;
          break;
        case 'roas':
          cmp = a.roas - b.roas;
          break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return list;
  }, [data, sortKey, sortDir]);

  const toggleSort = (next: HealthSortKey) => {
    if (sortKey === next) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(next);
      setSortDir(next === 'name' || next === 'health' ? 'asc' : 'desc');
    }
  };

  const renderSortIcon = (key: HealthSortKey) =>
    sortKey === key ? (
      sortDir === 'asc' ? (
        <ArrowUp className="w-3.5 h-3.5 text-[#4F46E5]" aria-hidden="true" />
      ) : (
        <ArrowDown className="w-3.5 h-3.5 text-[#4F46E5]" aria-hidden="true" />
      )
    ) : (
      <ArrowUpDown className="w-3 h-3 opacity-60" aria-hidden="true" />
    );

  const dateRangeLabel = `${filters.startDate} to ${filters.endDate}`;

  // Derive simple deterministic sparklines from existing client metrics (no invented series)
  const spendSpark = data ? data.clients.map((c) => c.spend) : [];
  const leadSpark = data ? data.clients.map((c) => c.crmLeads) : [];
  const roasSpark = data ? data.clients.map((c) => c.roas) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <Breadcrumbs items={[{ label: 'DigiManagePro', to: '/' }, { label: viewMode === 'agency' ? 'Agency Overview' : 'Client Dashboard' }]} />
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-[32px] leading-tight font-semibold tracking-tight text-[#0F172A]">
              {viewMode === 'agency' ? 'Agency Overview Dashboard' : 'Client Dashboard'}
            </h1>
            <Badge variant="brand">DEMO DATA</Badge>
            {data && (
              <span className="text-xs text-[#64748B] tabular-nums inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                Last updated {data.fetchedAt}
              </span>
            )}
          </div>
          <p className="text-sm text-[#64748B]">
            Filterable performance snapshot across paid ads, GA4, CRM leads, approvals, and connector health.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {canSeeAllClients && (
            <Tabs
              items={[
                { id: 'agency', label: 'Agency Overview' },
                { id: 'client', label: 'Client View' },
              ]}
              activeId={viewMode}
              onChange={setViewMode}
            />
          )}
          <Link
            to="/design-system"
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#334155] whitespace-nowrap"
          >
            <span>UI Kit</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <DataSourceStatusStrip />

      <FilterBar
        filters={filters}
        onChange={updateFilters}
        currency={currency}
        onCurrencyChange={setCurrency}
        allowAllClients={canSeeAllClients}
      />

      <PageStateBar value={previewState} onChange={setPreviewState} />

      {previewState === 'denied' && (
        <PermissionDeniedState
          description={`Simulated 403 Permission Denied state for ${role}.`}
          onResetState={() => setPreviewState('ready')}
        />
      )}

      {previewState === 'empty' && (
        <section className="dmp-card p-6 sm:p-8 max-w-2xl mx-auto space-y-5">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-[#0F172A]">Welcome to DigiManagePro — get started</h2>
            <p className="text-sm text-[#64748B]">
              No dashboard metrics match the current filter. Follow these steps to set up your first client workspace.
            </p>
          </div>
          <ol className="space-y-2.5 text-xs text-[#334155]">
            <li className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 py-2.5 flex items-center justify-between gap-2">
              <span>1. Add your first client brand (name, currency, timezone)</span>
              <Link to="/clients" className="text-[#4F46E5] font-medium hover:underline">Open Clients</Link>
            </li>
            <li className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 py-2.5 flex items-center justify-between gap-2">
              <span>2. Connect Google Ads, Meta Ads, or GA4 (DEMO adapters available)</span>
              <Link to="/integrations" className="text-[#4F46E5] font-medium hover:underline">Integrations</Link>
            </li>
            <li className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 py-2.5 flex items-center justify-between gap-2">
              <span>3. Configure approval rules before enabling any budget action</span>
              <Link to="/automation" className="text-[#4F46E5] font-medium hover:underline">Automation</Link>
            </li>
          </ol>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <Link
              to="/clients"
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add your first client</span>
            </Link>
            <button
              type="button"
              onClick={() => setPreviewState('ready')}
              className="h-10 px-4 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] text-[#334155] text-sm font-medium"
            >
              Restore DEMO Data
            </button>
          </div>
        </section>
      )}

      {viewMode === 'client' && previewState !== 'denied' && previewState !== 'empty' && (
        <ClientDashboardSection filters={filters} currency={currency} />
      )}

      {viewMode === 'agency' && previewState !== 'denied' && previewState !== 'empty' && (
        <>
          {(loading || previewState === 'loading') && <PageLoadingState />}
          {(error || previewState === 'error') && (
            <PageErrorState
              title="Unable to load Agency Overview"
              description={error ?? 'Simulated fetch error.'}
              onRetry={() => setPreviewState('ready')}
            />
          )}

          {!loading && !error && previewState !== 'loading' && previewState !== 'error' && data && (
            <div className="space-y-6 dmp-animate-in">
              {(data.hasIncompleteData || previewState === 'partial') && (
                <PartialDataBanner
                  sources={data.incompleteNote}
                  onDismiss={previewState === 'partial' ? () => setPreviewState('ready') : undefined}
                />
              )}

              {/* Agency KPI Cards with Sparklines */}
              <section aria-label="Agency KPI cards" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {canViewCosts ? (
                  <article className="dmp-card dmp-card-interactive p-5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
                        <span>Total Spend vs Budget</span>
                        <MetricTooltip metricId="spend" dateRange={dateRangeLabel} currency={currency} lastUpdated={data.fetchedAt} />
                      </span>
                      <FreshnessBadge freshness={data.hasIncompleteData ? 'Partial' : 'Fresh'} />
                    </div>
                    <div className="flex items-end justify-between gap-2">
                      <p className="text-2xl font-semibold text-[#0F172A] tabular-nums">{formatMoney(data.totalSpend, currency)}</p>
                      <MiniSparkline values={spendSpark} color="#4F46E5" label="Spend distribution across clients" />
                    </div>
                    <p className="text-xs text-[#64748B] tabular-nums">
                      of {formatMoney(data.totalBudget, currency)} budget ({Math.round((data.totalSpend / Math.max(1, data.totalBudget)) * 100)}%)
                    </p>
                  </article>
                ) : (
                  <article className="dmp-card p-5 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Spend vs Budget</span>
                    </div>
                    <p className="text-sm font-medium text-[#0F172A]">Restricted for {role}</p>
                    <p className="text-xs text-[#64748B]">Cost data requires costs:view permission.</p>
                  </article>
                )}

                <article className="dmp-card dmp-card-interactive p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
                      <span>CRM-Confirmed Leads</span>
                      <MetricTooltip metricId="crmLeads" dateRange={dateRangeLabel} lastUpdated={data.fetchedAt} />
                    </span>
                    <FreshnessBadge freshness="Partial" />
                  </div>
                  <div className="flex items-end justify-between gap-2">
                    <p className="text-2xl font-semibold text-[#0F172A] tabular-nums">{data.totalCrmLeads.toLocaleString()}</p>
                    <MiniSparkline values={leadSpark} color="#14B8A6" label="CRM leads across clients" />
                  </div>
                  <p
                    className={`text-xs font-medium inline-flex items-center gap-1 tabular-nums ${
                      data.leadsDeltaPct > 0
                        ? 'text-[#16A34A]'
                        : data.leadsDeltaPct < 0
                        ? 'text-[#DC2626]'
                        : 'text-[#64748B]'
                    }`}
                  >
                    {data.leadsDeltaPct >= 0 ? (
                      <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {data.leadsDeltaPct > 0 ? '+' : ''}
                      {data.leadsDeltaPct}% · {data.totalPlatformConversions} platform conv.
                    </span>
                  </p>
                </article>

                {canViewCosts ? (
                  <article className="dmp-card dmp-card-interactive p-5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
                        <span>Avg. Platform ROAS</span>
                        <MetricTooltip metricId="roas" dateRange={dateRangeLabel} currency={currency} lastUpdated={data.fetchedAt} />
                      </span>
                      <FreshnessBadge freshness="Fresh" />
                    </div>
                    <div className="flex items-end justify-between gap-2">
                      <p className="text-2xl font-semibold text-[#0F172A] tabular-nums">{data.avgRoas.toFixed(2)}x</p>
                      <MiniSparkline values={roasSpark} color="#0EA5E9" label="ROAS across clients" />
                    </div>
                    <p
                      className={`text-xs font-medium tabular-nums ${
                        data.roasDeltaPct > 0
                          ? 'text-[#16A34A]'
                          : data.roasDeltaPct < 0
                          ? 'text-[#DC2626]'
                          : 'text-[#64748B]'
                      }`}
                    >
                      {data.roasDeltaPct > 0 ? '+' : ''}
                      {data.roasDeltaPct}% vs prior window
                    </p>
                  </article>
                ) : (
                  <article className="dmp-card p-5 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Avg. Platform ROAS</span>
                    </div>
                    <p className="text-sm font-medium text-[#0F172A]">Restricted for {role}</p>
                    <p className="text-xs text-[#64748B]">Cost-derived ratio hidden.</p>
                  </article>
                )}

                <article className="dmp-card dmp-card-interactive p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#64748B]">Pending Approvals</span>
                    <Badge variant="warning">{data.pendingApprovals.length} open</Badge>
                  </div>
                  <p className="text-2xl font-semibold text-[#0F172A] tabular-nums">{data.pendingApprovals.length}</p>
                  <p className="text-xs text-[#64748B]">
                    {data.alerts.length} active alerts ·{' '}
                    <Link to="/approvals" className="text-[#4F46E5] font-medium hover:underline">
                      Open inbox
                    </Link>
                  </p>
                </article>
              </section>

              {/* Visual Overview Row: Performance Chart + Spend Split Donut (matching Screens 5 & 18) */}
              {data.clients.length > 0 && (() => {
                const chartColors = ['#2563EB', '#7C3AED', '#0D9488', '#4F46E5', '#F59E0B'];
                const maxLeads = Math.max(...data.clients.map((c) => c.crmLeads), 1);
                const maxSpend = Math.max(...data.clients.map((c) => c.spend), 1);
                const w = 520;
                const h = 156;
                const padX = 36;
                const padY = 18;
                const plotW = w - padX * 2;
                const plotH = h - padY * 2;
                const step = data.clients.length > 1 ? plotW / (data.clients.length - 1) : plotW;
                const leadPts = data.clients
                  .map((c, i) => `${(padX + i * step).toFixed(1)},${(padY + plotH - (c.crmLeads / maxLeads) * plotH).toFixed(1)}`)
                  .join(' ');
                const spendPts = data.clients
                  .map((c, i) => `${(padX + i * step).toFixed(1)},${(padY + plotH - (c.spend / maxSpend) * plotH).toFixed(1)}`)
                  .join(' ');

                // Donut segments from real client spend (or CRM leads if costs hidden)
                const metricTotal = canViewCosts
                  ? Math.max(1, data.clients.reduce((s, c) => s + c.spend, 0))
                  : Math.max(1, data.clients.reduce((s, c) => s + c.crmLeads, 0));
                const r = 52;
                const circ = 2 * Math.PI * r;
                let offset = 0;
                const slices = data.clients.slice(0, 5).map((c, i) => {
                  const rawVal = canViewCosts ? c.spend : c.crmLeads;
                  const frac = rawVal / metricTotal;
                  const dash = frac * circ;
                  const slice = {
                    id: c.client.id,
                    name: c.client.name,
                    pct: Math.round(frac * 100),
                    dash,
                    offset,
                    color: chartColors[i % chartColors.length],
                  };
                  offset += dash;
                  return slice;
                });

                return (
                  <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                    {/* Performance Overview (multi-series SVG line chart) */}
                    <article className="lg:col-span-8 dmp-card p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h2 className="text-base font-semibold text-[#0F172A]">Performance Overview</h2>
                          <p className="text-xs text-[#64748B]">
                            Relative client pacing across {dateRangeLabel} (independent normalized scales · DEMO DATA)
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-[#334155]">
                          {canViewCosts && (
                            <span className="inline-flex items-center gap-1.5">
                              <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]" aria-hidden="true" />
                              Spend
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-[#0D9488]" aria-hidden="true" />
                            CRM Leads
                          </span>
                        </div>
                      </div>

                      <div className="overflow-x-auto">
                        <svg
                          viewBox={`0 0 ${w} ${h}`}
                          role="img"
                          aria-label="Normalized spend and CRM lead comparison across active clients"
                          className="w-full min-w-[360px] h-[176px]"
                        >
                          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                            const y = padY + t * plotH;
                            return (
                              <line
                                key={t}
                                x1={padX}
                                y1={y}
                                x2={w - padX}
                                y2={y}
                                stroke="var(--dmp-border)"
                                strokeDasharray={t === 1 ? undefined : '4 4'}
                              />
                            );
                          })}
                          {canViewCosts && (
                            <polyline
                              fill="none"
                              stroke="#2563EB"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              points={spendPts}
                            />
                          )}
                          <polyline
                            fill="none"
                            stroke="#0D9488"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            points={leadPts}
                          />
                          {data.clients.map((c, i) => {
                            const cx = padX + i * step;
                            const ly = padY + plotH - (c.crmLeads / maxLeads) * plotH;
                            const sy = padY + plotH - (c.spend / maxSpend) * plotH;
                            return (
                              <g key={c.client.id}>
                                {canViewCosts && <circle cx={cx} cy={sy} r="3.5" fill="#2563EB" />}
                                <circle cx={cx} cy={ly} r="3.5" fill="#0D9488" />
                                <text
                                  x={cx}
                                  y={h - 2}
                                  textAnchor="middle"
                                  fill="var(--dmp-text-muted)"
                                  fontSize="10"
                                >
                                  {c.client.name.split(' ')[0]}
                                </text>
                              </g>
                            );
                          })}
                        </svg>
                      </div>
                    </article>

                    {/* Channel / Client Share Donut */}
                    <article className="lg:col-span-4 dmp-card p-5 flex flex-col justify-between gap-4">
                      <div>
                        <h2 className="text-base font-semibold text-[#0F172A]">
                          {canViewCosts ? 'Spend Share' : 'Lead Share'}
                        </h2>
                        <p className="text-xs text-[#64748B]">
                          {canViewCosts ? 'Active client budget share (additive)' : 'CRM-confirmed lead distribution'}
                        </p>
                      </div>

                      <div className="flex items-center gap-4">
                        <svg viewBox="0 0 132 132" className="w-[124px] h-[124px] shrink-0" role="img" aria-label={canViewCosts ? 'Spend share donut chart' : 'Lead share donut chart'}>
                          <circle cx="66" cy="66" r={r} fill="none" stroke="var(--dmp-surface-muted)" strokeWidth="18" />
                          {slices.map((s) => (
                            <circle
                              key={s.id}
                              cx="66"
                              cy="66"
                              r={r}
                              fill="none"
                              stroke={s.color}
                              strokeWidth="18"
                              strokeDasharray={`${s.dash} ${circ}`}
                              strokeDashoffset={-s.offset}
                              transform="rotate(-90 66 66)"
                            />
                          ))}
                          <text x="66" y="63" textAnchor="middle" fill="var(--dmp-text-heading)" fontSize="14" fontWeight="700">
                            {data.clients.length}
                          </text>
                          <text x="66" y="79" textAnchor="middle" fill="var(--dmp-text-muted)" fontSize="9.5">
                            clients
                          </text>
                        </svg>

                        <ul className="space-y-2 text-xs min-w-0 flex-1">
                          {slices.map((s) => (
                            <li key={s.id} className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 min-w-0">
                                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} aria-hidden="true" />
                                <span className="truncate text-[#334155] font-medium">{s.name.split(' ')[0]}</span>
                              </span>
                              <span className="tabular-nums font-semibold text-[#0F172A] shrink-0">{s.pct}%</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </article>
                  </section>
                );
              })()}

              {/* Sortable Client Health & Spend vs Budget Table */}
              <section className="dmp-card overflow-hidden">
                <div className="px-5 py-4 border-b border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-[#0F172A]">Client Health &amp; Spend Pacing</h2>
                    <p className="text-xs text-[#64748B]">Rule-based Good / Warning / Critical classification with projected month-end pace.</p>
                  </div>
                  <span className="text-xs text-[#64748B] tabular-nums">Updated {data.fetchedAt} · {currency}</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs min-w-[740px]">
                    <thead className="bg-[#F8FAFC] border-b border-[#E5E7EB] text-[#64748B]">
                      <tr>
                        <th className="py-2.5 px-5 font-medium" aria-sort={sortKey === 'name' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                          <button type="button" onClick={() => toggleSort('name')} className="inline-flex items-center gap-1 hover:text-[#0F172A]">
                            Client {renderSortIcon('name')}
                          </button>
                        </th>
                        <th className="py-2.5 px-3 font-medium" aria-sort={sortKey === 'health' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                          <button type="button" onClick={() => toggleSort('health')} className="inline-flex items-center gap-1 hover:text-[#0F172A]">
                            Health {renderSortIcon('health')}
                          </button>
                        </th>
                        {canViewCosts && (
                          <th className="py-2.5 px-3 font-medium" aria-sort={sortKey === 'pacing' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                            <button type="button" onClick={() => toggleSort('pacing')} className="inline-flex items-center gap-1 hover:text-[#0F172A]">
                              Spend Pacing &amp; Est. Month-End {renderSortIcon('pacing')}
                            </button>
                          </th>
                        )}
                        <th className="py-2.5 px-3 font-medium text-right" aria-sort={sortKey === 'crmLeads' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                          <button type="button" onClick={() => toggleSort('crmLeads')} className="inline-flex items-center gap-1 flex-row-reverse hover:text-[#0F172A]">
                            CRM Leads {renderSortIcon('crmLeads')}
                          </button>
                        </th>
                        {canViewCosts && (
                          <th className="py-2.5 px-3 font-medium text-right" aria-sort={sortKey === 'roas' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                            <button type="button" onClick={() => toggleSort('roas')} className="inline-flex items-center gap-1 flex-row-reverse hover:text-[#0F172A]">
                              ROAS {renderSortIcon('roas')}
                            </button>
                          </th>
                        )}
                        <th className="py-2.5 px-5 font-medium">Data Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9]">
                      {sortedClients.map((item) => {
                        const healthBadge =
                          item.health === 'good' ? (
                            <Badge variant="success" icon={<CheckCircle2 className="w-3 h-3" />}>Good</Badge>
                          ) : item.health === 'warning' ? (
                            <Badge variant="warning" icon={<AlertTriangle className="w-3 h-3" />}>Warning</Badge>
                          ) : (
                            <Badge variant="error" icon={<XCircle className="w-3 h-3" />}>Critical</Badge>
                          );

                        const barColor =
                          item.health === 'critical'
                            ? 'bg-[#DC2626]'
                            : item.health === 'warning'
                            ? 'bg-[#F59E0B]'
                            : 'bg-[#4F46E5]';

                        // Projected month-end based on current pacing vs 100% reference
                        const estMonthEnd = Math.round(item.budget * (item.pacingPct / 100));
                        const paceDelta = item.pacingPct - 100;
                        const paceLabel =
                          paceDelta > 5
                            ? `Over pace (+${paceDelta}%)`
                            : paceDelta < -15
                            ? `Under pace (${paceDelta}%)`
                            : 'On track';
                        const paceColor =
                          paceDelta > 5 ? 'text-[#DC2626]' : paceDelta < -15 ? 'text-[#F59E0B]' : 'text-[#16A34A]';

                        return (
                          <tr
                            key={item.client.id}
                            onClick={() => navigate(`/clients/${item.client.id}`)}
                            className="hover:bg-[#F8FAFC] cursor-pointer transition-colors"
                          >
                            <td className="py-3.5 px-5 max-w-[260px]">
                              <p className="text-sm font-semibold text-[#0F172A] hover:text-[#4F46E5]">{item.client.name}</p>
                              <p className="text-[11px] text-[#64748B] truncate" title={item.reason}>{item.reason}</p>
                            </td>
                            <td className="py-3.5 px-3">{healthBadge}</td>
                            {canViewCosts && (
                              <td className="py-3.5 px-3 min-w-[220px]">
                                <div className="space-y-1">
                                  <div className="flex justify-between gap-2 tabular-nums">
                                    <span className="font-medium text-[#0F172A]">{formatMoney(item.spend, currency)}</span>
                                    <span className="text-[#64748B]">{item.pacingPct}% of {formatMoney(item.budget, currency)}</span>
                                  </div>
                                  <div className="h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
                                    <div className={`h-full rounded-full ${barColor}`} style={{ width: `${Math.min(100, item.pacingPct)}%` }} />
                                  </div>
                                  <p className="text-[11px] flex items-center justify-between gap-2 tabular-nums">
                                    <span className="text-[#64748B]">Est. month-end: {formatMoney(estMonthEnd, currency)}</span>
                                    <span className={`font-medium ${paceColor}`}>{paceLabel}</span>
                                  </p>
                                </div>
                              </td>
                            )}
                            <td className="py-3.5 px-3 text-right font-semibold text-[#0F172A] tabular-nums">{item.crmLeads}</td>
                            {canViewCosts && (
                              <td className="py-3.5 px-3 text-right font-semibold text-[#0F172A] tabular-nums">{item.roas.toFixed(2)}x</td>
                            )}
                            <td className="py-3.5 px-5"><FreshnessBadge freshness={item.freshness} /></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Top & Bottom Clients */}
              {canViewCosts && data.clients.length >= 2 && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <section className="dmp-card p-5 space-y-3">
                    <h3 className="text-sm font-semibold text-[#0F172A]">Top Clients (by Platform ROAS)</h3>
                    <div className="divide-y divide-[#F1F5F9]">
                      {data.topClients.map((c) => (
                        <div key={c.client.id} className="py-2.5 flex items-center justify-between text-xs">
                          <Link to={`/clients/${c.client.id}`} className="font-medium text-[#0F172A] hover:text-[#4F46E5]">{c.client.name}</Link>
                          <span className="tabular-nums font-semibold text-[#16A34A]">{c.roas.toFixed(2)}x · {c.crmLeads} leads</span>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="dmp-card p-5 space-y-3">
                    <h3 className="text-sm font-semibold text-[#0F172A]">Needs Attention (Lowest ROAS)</h3>
                    <div className="divide-y divide-[#F1F5F9]">
                      {data.bottomClients.map((c) => (
                        <div key={c.client.id} className="py-2.5 flex items-center justify-between text-xs">
                          <Link to={`/clients/${c.client.id}`} className="font-medium text-[#0F172A] hover:text-[#4F46E5]">{c.client.name}</Link>
                          <span className="tabular-nums font-semibold text-[#DC2626]">{c.roas.toFixed(2)}x · {c.pacingPct}% pace</span>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              )}

              {/* Alerts, Approvals & Sync Status */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <section className="dmp-card p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-[#0F172A]">Active Alerts</h3>
                  <div className="divide-y divide-[#F1F5F9]">
                    {data.alerts.map((al) => (
                      <div key={al.id} className="py-2.5 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-medium text-[#0F172A]">{al.title}</p>
                          <Badge variant={al.severity === 'critical' ? 'error' : al.severity === 'warning' ? 'warning' : 'info'}>
                            {al.severity}
                          </Badge>
                        </div>
                        <p className="text-xs text-[#64748B]">{al.clientName} · {al.timestamp}</p>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="dmp-card p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-[#0F172A]">Pending Approvals</h3>
                    <Link to="/approvals" className="text-xs font-medium text-[#4F46E5] hover:underline">View all</Link>
                  </div>
                  <div className="divide-y divide-[#F1F5F9]">
                    {data.pendingApprovals.map((ap) => (
                      <div key={ap.id} className="py-2.5 flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[#0F172A] truncate">{ap.title}</p>
                          <p className="text-xs text-[#64748B]">{ap.clientName} · {ap.requestedBy}</p>
                        </div>
                        <Link
                          to="/approvals"
                          className="text-xs font-medium text-[#4F46E5] hover:text-[#4338CA] whitespace-nowrap shrink-0"
                        >
                          Review
                        </Link>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="dmp-card p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-[#0F172A]">Sync Status</h3>
                    <Link to="/integrations" className="text-xs font-medium text-[#4F46E5] hover:underline">Connectors</Link>
                  </div>
                  <div className="divide-y divide-[#F1F5F9]">
                    {data.syncStatuses.map((sy) => (
                      <div key={sy.id} className="py-2.5 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-medium text-[#0F172A] truncate">{sy.source}</p>
                          <FreshnessBadge freshness={sy.status} />
                        </div>
                        <p className="text-xs text-[#64748B] tabular-nums">{sy.lastSync} · {sy.note}</p>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
