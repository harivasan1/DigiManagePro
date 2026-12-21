import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  HelpCircle,
  Lock,
  ShieldAlert,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatMetricValue, METRIC_REGISTRY, type MetricId } from '../../config/metrics';
import { useWorkspace } from '../../context/WorkspaceContext';
import { formatMoney } from '../../services/demoDataService';
import {
  fetchClientDashboard,
  type ClientDashboardData,
  type TrendGranularity,
} from '../../services/metricsService';
import type { SupportedCurrency } from '../../types/app';
import type { UrlFilterState } from './FilterBar';
import { MetricTooltip } from './MetricTooltip';
import { DataSourceStatusStrip } from './DataSourceBadge';
import {
  Badge,
  Button,
  ChartCard,
  FreshnessBadge,
  Modal,
  PageErrorState,
  PageLoadingState,
  PartialDataBanner,
  Tabs,
} from '../ui';

export function ClientDashboardSection({
  filters,
  currency,
  clientIdOverride,
}: {
  filters: UrlFilterState;
  currency: SupportedCurrency;
  clientIdOverride?: string;
}) {
  const { can, deniedReason, previewState, setPreviewState } = useWorkspace();
  const [granularity, setGranularity] = useState<TrendGranularity>('daily');
  const [data, setData] = useState<ClientDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [calcMetricId, setCalcMetricId] = useState<MetricId | null>(null);

  const canViewCosts = can('costs:view');
  const effectiveClientId = clientIdOverride ?? (filters.clientId === 'all' ? 'cli_kaveri' : filters.clientId);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchClientDashboard({
      startDate: filters.startDate,
      endDate: filters.endDate,
      clientId: effectiveClientId,
      channel: filters.channel,
      comparison: filters.comparison,
      granularity,
      currency,
    })
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to fetch client metrics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filters.startDate, filters.endDate, filters.channel, filters.comparison, effectiveClientId, granularity, currency]);

  if (loading || previewState === 'loading') {
    return <PageLoadingState />;
  }

  if (error || previewState === 'error' || !data) {
    return (
      <PageErrorState
        title="Unable to load Client Dashboard"
        description={error ?? 'Simulated fetch error. Try retrying.'}
        onRetry={() => setPreviewState('ready')}
      />
    );
  }

  const visibleKpis = data.kpis.filter((k) => {
    const def = METRIC_REGISTRY[k.metricId];
    return !def.requiresCostPermission || canViewCosts;
  });

  const dateRangeLabel = `${filters.startDate} to ${filters.endDate}`;

  return (
    <div className="space-y-6 dmp-animate-in">
      {/* Header Freshness Strip */}
      <div className="dmp-card px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold text-[#0F172A]">{data.client.name}</h2>
            <FreshnessBadge freshness={data.freshness} />
            <Badge variant="brand">DEMO DATA</Badge>
          </div>
          <p className="text-xs text-[#64748B] tabular-nums">
            {dateRangeLabel} · {data.timezone} · Currency: {data.currency} · Last updated {data.lastUpdated}
          </p>
          <div className="pt-1.5">
            <DataSourceStatusStrip compact />
          </div>
        </div>
        {!canViewCosts && (
          <div className="inline-flex items-center gap-1.5 text-xs text-[#64748B]" title={deniedReason('costs:view')}>
            <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Cost &amp; ROAS metrics hidden for your role</span>
          </div>
        )}
      </div>

      {/* Incomplete data label */}
      {(data.hasIncompleteData || previewState === 'partial') && (
        <PartialDataBanner
          sources="GA4 Sessions (24–48h lag) · Meta Ads reach/breakdowns (sampled)"
        />
      )}

      {/* KPI Tiles */}
      <section aria-label="Client KPI tiles" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {visibleKpis.map((kpi) => {
          const def = METRIC_REGISTRY[kpi.metricId];
          const isCostInverted = kpi.metricId === 'cpc' || kpi.metricId === 'cpa' || kpi.metricId === 'cpl';
          const up = kpi.changePct > 0;
          const down = kpi.changePct < 0;
          const isGood = isCostInverted ? down : up;
          const deltaColor =
            filters.comparison === 'none' || kpi.changePct === 0
              ? 'text-[#64748B]'
              : isGood
              ? 'text-[#16A34A]'
              : 'text-[#DC2626]';

          return (
            <article key={kpi.metricId} className="dmp-card dmp-card-interactive p-4 flex flex-col justify-between gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <h3 className="text-xs font-medium text-[#64748B] truncate">{def.shortName}</h3>
                  <MetricTooltip
                    metricId={kpi.metricId}
                    dateRange={dateRangeLabel}
                    timezone={data.timezone}
                    currency={def.unit === 'currency' ? data.currency : undefined}
                    lastUpdated={data.lastUpdated}
                  />
                </div>
                <FreshnessBadge freshness={kpi.freshness} />
              </div>

              <div>
                <p className="text-2xl font-semibold tracking-tight text-[#0F172A] tabular-nums">
                  {formatMetricValue(kpi.metricId, kpi.value, data.currency)}
                </p>
                <p className={`mt-1 text-xs font-medium inline-flex items-center gap-1 tabular-nums ${deltaColor}`}>
                  {filters.comparison === 'none' ? (
                    <span>Comparison off</span>
                  ) : (
                    <>
                      {up && <ArrowUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                      {down && <ArrowDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                      <span>
                        {kpi.changePct > 0 ? '+' : ''}{kpi.changePct}% {filters.comparison === 'prev_month' ? 'vs prev month' : 'vs prev period'}
                      </span>
                    </>
                  )}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 text-[11px] text-[#64748B] pt-2 border-t border-[#F1F5F9] tabular-nums">
                <span className="truncate">
                  {kpi.attributionWindow ? `${kpi.attributionWindow} · ` : ''}
                  {def.source}
                </span>
                <button
                  type="button"
                  onClick={() => setCalcMetricId(kpi.metricId)}
                  className="inline-flex items-center gap-1 shrink-0 font-medium text-[#4F46E5] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] rounded cursor-pointer"
                >
                  <HelpCircle className="w-3 h-3" aria-hidden="true" />
                  <span>How is this calculated?</span>
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {/* Non-Equivalence Governance Callout */}
      <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-4 flex items-start gap-3 text-xs text-[#334155]">
        <ShieldAlert className="w-4 h-4 text-[#14B8A6] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-semibold text-[#0F172A]">Why Ad Clicks, GA4 Sessions, and Platform Reach Are Shown Separately</p>
          <p className="text-[#64748B]">
            <strong>Link Clicks vs All Clicks:</strong> Link Clicks track outbound taps; All Clicks include reactions and expands.{' '}
            <strong>Ad Clicks ≠ GA4 Sessions:</strong> Drop-offs, blockers, and repeat clicks prevent 1:1 matching.{' '}
            <strong>Google Reach vs Meta Reach:</strong> Never summed across platforms because overlapping people cannot be deduplicated.
          </p>
        </div>
      </div>

      {/* Trend Chart with Daily / Weekly / Monthly Toggle */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-[#0F172A]">Performance Trend</h3>
          <Tabs
            items={[
              { id: 'daily', label: 'Daily' },
              { id: 'weekly', label: 'Weekly' },
              { id: 'monthly', label: 'Monthly' },
            ]}
            activeId={granularity}
            onChange={setGranularity}
          />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {canViewCosts && (
            <ChartCard
              title="Spend Trend (Google vs Meta)"
              subtitle={`${granularity.charAt(0).toUpperCase() + granularity.slice(1)} media spend in ${data.currency}.`}
              metaLine={`Source: Google Ads + Meta Ads (DEMO) · ${dateRangeLabel} · ${data.timezone} · ${data.incompleteNote}`}
              chart={
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.trend} margin={{ top: 8, right: 8, left: -6, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                      <XAxis dataKey="label" tick={{ fill: '#64748B', fontSize: 12 }} tickLine={false} axisLine={{ stroke: '#E5E7EB' }} />
                      <YAxis tick={{ fill: '#64748B', fontSize: 12 }} tickLine={false} axisLine={false} />
                      <RechartsTooltip contentStyle={{ borderRadius: '10px', border: '1px solid #E5E7EB', fontSize: '12px' }} />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      {(filters.channel === 'all' || filters.channel === 'google') && (
                        <Bar dataKey="googleSpend" name="Google Ads Spend" fill="#4F46E5" radius={[6, 6, 0, 0]} />
                      )}
                      {(filters.channel === 'all' || filters.channel === 'meta') && (
                        <Bar dataKey="metaSpend" name="Meta Ads Spend" fill="#14B8A6" radius={[6, 6, 0, 0]} />
                      )}
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              }
              tableAlt={
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#F8FAFC] border-b border-[#E5E7EB] text-[#64748B]">
                      <tr>
                        <th className="py-2 px-3 font-medium">Period</th>
                        <th className="py-2 px-3 font-medium text-right">Google Spend</th>
                        <th className="py-2 px-3 font-medium text-right">Meta Spend</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9] tabular-nums">
                      {data.trend.map((t) => (
                        <tr key={t.label}>
                          <td className="py-2 px-3 font-medium text-[#0F172A]">{t.label}</td>
                          <td className="py-2 px-3 text-right">{formatMoney(t.googleSpend, data.currency)}</td>
                          <td className="py-2 px-3 text-right">{formatMoney(t.metaSpend, data.currency)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              }
            />
          )}

          <ChartCard
            title="Link Clicks vs GA4 Sessions (Separate Series)"
            subtitle="Side-by-side trend — never merged into one combined KPI."
            metaLine={`Source: Ads + GA4 (DEMO) · ${dateRangeLabel} · ${data.timezone} · Delayed GA4 rows flagged.`}
            chart={
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.trend} margin={{ top: 8, right: 8, left: -6, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: '#64748B', fontSize: 12 }} tickLine={false} axisLine={{ stroke: '#E5E7EB' }} />
                    <YAxis tick={{ fill: '#64748B', fontSize: 12 }} tickLine={false} axisLine={false} />
                    <RechartsTooltip contentStyle={{ borderRadius: '10px', border: '1px solid #E5E7EB', fontSize: '12px' }} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Line type="monotone" dataKey="linkClicks" name="Link Clicks (Platform)" stroke="#4F46E5" strokeWidth={2} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="ga4Sessions" name="GA4 Sessions (Web)" stroke="#14B8A6" strokeWidth={2} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="crmLeads" name="CRM Leads" stroke="#F59E0B" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            }
            tableAlt={
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#F8FAFC] border-b border-[#E5E7EB] text-[#64748B]">
                    <tr>
                      <th className="py-2 px-3 font-medium">Period</th>
                      <th className="py-2 px-3 font-medium text-right">Link Clicks</th>
                      <th className="py-2 px-3 font-medium text-right">GA4 Sessions</th>
                      <th className="py-2 px-3 font-medium text-right">CRM Leads</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9] tabular-nums">
                    {data.trend.map((t) => (
                      <tr key={t.label}>
                        <td className="py-2 px-3 font-medium text-[#0F172A]">{t.label}</td>
                        <td className="py-2 px-3 text-right">{t.linkClicks.toLocaleString()}</td>
                        <td className="py-2 px-3 text-right">{t.ga4Sessions.toLocaleString()}</td>
                        <td className="py-2 px-3 text-right">{t.crmLeads.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            }
          />
        </div>
      </div>

      {/* Google vs Meta Channel Breakdown */}
      <section className="dmp-card overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-[#0F172A]">Google vs Meta Breakdown</h3>
            <p className="text-xs text-[#64748B]">Reach is scoped per platform (no combined unique total row).</p>
          </div>
          <span className="text-xs text-[#64748B] tabular-nums">{data.currency} · {data.timezone}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F8FAFC] border-b border-[#E5E7EB] text-xs text-[#64748B]">
              <tr>
                <th className="py-2.5 px-4 font-medium">Channel</th>
                {canViewCosts && <th className="py-2.5 px-3 font-medium text-right">Spend</th>}
                <th className="py-2.5 px-3 font-medium text-right">Impressions</th>
                <th className="py-2.5 px-3 font-medium text-right">Scoped Reach</th>
                <th className="py-2.5 px-3 font-medium text-right">Link Clicks</th>
                <th className="py-2.5 px-3 font-medium text-right">All Clicks</th>
                <th className="py-2.5 px-3 font-medium text-right">CTR</th>
                {canViewCosts && <th className="py-2.5 px-3 font-medium text-right">CPC</th>}
                <th className="py-2.5 px-3 font-medium text-right">Platform Conv.</th>
                {canViewCosts && <th className="py-2.5 px-3 font-medium text-right">ROAS</th>}
                <th className="py-2.5 px-4 font-medium">Status / Window</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] text-xs tabular-nums">
              {data.channelBreakdown.map((row) => (
                <tr key={row.channel} className="hover:bg-[#F8FAFC]/70">
                  <td className="py-3 px-4 font-medium text-[#0F172A] whitespace-nowrap">{row.channel}</td>
                  {canViewCosts && <td className="py-3 px-3 text-right font-medium text-[#0F172A]">{formatMoney(row.spend, data.currency)}</td>}
                  <td className="py-3 px-3 text-right">{row.impressions.toLocaleString()}</td>
                  <td className="py-3 px-3 text-right">{row.reachScoped.toLocaleString()}</td>
                  <td className="py-3 px-3 text-right">{row.linkClicks.toLocaleString()}</td>
                  <td className="py-3 px-3 text-right text-[#64748B]">{row.allClicks.toLocaleString()}</td>
                  <td className="py-3 px-3 text-right">{row.ctr.toFixed(2)}%</td>
                  {canViewCosts && <td className="py-3 px-3 text-right">{formatMoney(row.cpc, data.currency)}</td>}
                  <td className="py-3 px-3 text-right">{row.platformConversions.toLocaleString()}</td>
                  {canViewCosts && <td className="py-3 px-3 text-right font-medium text-[#0F172A]">{row.roas.toFixed(2)}x</td>}
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2 whitespace-nowrap">
                      <FreshnessBadge freshness={row.freshness} />
                      <span className="text-[#64748B]">{row.attributionWindow}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="px-5 py-3 bg-[#F8FAFC] border-t border-[#E5E7EB] text-xs text-[#64748B]">
          Footnote: {data.incompleteNote}
        </p>
      </section>

      <Modal
        open={calcMetricId !== null}
        onClose={() => setCalcMetricId(null)}
        title={calcMetricId ? `How ${METRIC_REGISTRY[calcMetricId].name} is calculated` : 'Metric definition'}
        description={calcMetricId ? `${METRIC_REGISTRY[calcMetricId].source} · ${dateRangeLabel} · ${data.timezone}` : undefined}
        maxWidthClass="max-w-lg"
        footer={<Button variant="primary" onClick={() => setCalcMetricId(null)}>Close</Button>}
      >
        {calcMetricId && (
          <dl className="space-y-3 text-xs text-[#334155]">
            <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-3">
              <dt className="font-semibold text-[#0F172A]">Plain-language definition</dt>
              <dd className="mt-1">{METRIC_REGISTRY[calcMetricId].definition}</dd>
            </div>
            {METRIC_REGISTRY[calcMetricId].formula && (
              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-3">
                <dt className="font-semibold text-[#0F172A]">Formula</dt>
                <dd className="mt-1 font-mono text-[11px] text-[#0F172A]">{METRIC_REGISTRY[calcMetricId].formula}</dd>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-[#E5E7EB] p-2.5">
                <dt className="text-[11px] text-[#64748B]">Source</dt>
                <dd className="font-medium text-[#0F172A] mt-0.5">{METRIC_REGISTRY[calcMetricId].source}</dd>
              </div>
              <div className="rounded-lg border border-[#E5E7EB] p-2.5">
                <dt className="text-[11px] text-[#64748B]">Last updated</dt>
                <dd className="font-medium text-[#0F172A] mt-0.5 tabular-nums">{data.lastUpdated}</dd>
              </div>
            </div>
            {METRIC_REGISTRY[calcMetricId].caveats && (
              <p className="rounded-lg border border-amber-200 bg-amber-50/70 p-2.5 text-[11px] text-[#92400E]">
                {METRIC_REGISTRY[calcMetricId].caveats}
              </p>
            )}
          </dl>
        )}
      </Modal>
    </div>
  );
}
