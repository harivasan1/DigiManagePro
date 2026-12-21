import { useEffect, useState } from 'react';
import {
  BookmarkPlus,
  Download,
  Lock,
  Printer,
  ShieldAlert,
  Trash2,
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
import { formatMetricValue, METRIC_LIST, METRIC_REGISTRY, type MetricId } from '../config/metrics';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  deleteReportPreset,
  fetchGa4Analytics,
  fetchReportRows,
  hydrateSavedReportsFromFirestore,
  loadSavedReports,
  saveReportPreset,
  type Ga4AnalyticsData,
  type ReportBuilderRow,
  type SavedReportPreset,
} from '../services/metricsService';
import { FilterBar, useUrlFilters } from '../components/analytics/FilterBar';
import { MetricTooltip } from '../components/analytics/MetricTooltip';
import { DataSourceStatusStrip } from '../components/analytics/DataSourceBadge';
import { ClientDashboardSection } from '../components/analytics/ClientDashboardSection';
import {
  Badge,
  Breadcrumbs,
  Button,
  ChartCard,
  FreshnessBadge,
  Input,
  Modal,
  PageErrorState,
  PageLoadingState,
  PageStateBar,
  PartialDataBanner,
  PermissionDeniedState,
  Tabs,
} from '../components/ui';

export function AnalyticsPage() {
  const { role, currency, setCurrency, can, deniedReason, previewState, setPreviewState, pushToast } = useWorkspace();
  const { filters, updateFilters } = useUrlFilters('all');
  const [activeTab, setActiveTab] = useState<'ga4' | 'builder' | 'client'>('ga4');

  const [ga4Data, setGa4Data] = useState<Ga4AnalyticsData | null>(null);
  const [ga4Loading, setGa4Loading] = useState(true);
  const [ga4Error, setGa4Error] = useState<string | null>(null);

  const [selectedMetrics, setSelectedMetrics] = useState<MetricId[]>(['spend', 'linkClicks', 'sessions', 'crmLeads']);
  const [reportRows, setReportRows] = useState<ReportBuilderRow[]>([]);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportName, setReportName] = useState('Monthly Governed Channel Report');
  const [savedReports, setSavedReports] = useState<SavedReportPreset[]>(() => loadSavedReports());
  const [pdfPreviewOpen, setPdfPreviewOpen] = useState(false);
  const [governanceWarning, setGovernanceWarning] = useState<string | null>(null);

  const canViewCosts = can('costs:view');
  const canExport = can('reports:export');

  useEffect(() => {
    let active = true;
    void hydrateSavedReportsFromFirestore().then((items) => {
      if (active) setSavedReports(items);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (activeTab !== 'ga4') return;
    let active = true;
    setGa4Loading(true);
    setGa4Error(null);
    fetchGa4Analytics({
      startDate: filters.startDate,
      endDate: filters.endDate,
      clientId: filters.clientId,
      channel: filters.channel,
      comparison: filters.comparison,
      currency,
    })
      .then((res) => {
        if (active) setGa4Data(res);
      })
      .catch((err) => {
        if (active) setGa4Error(err instanceof Error ? err.message : 'Unable to load GA4 data.');
      })
      .finally(() => {
        if (active) setGa4Loading(false);
      });
    return () => {
      active = false;
    };
  }, [activeTab, filters.startDate, filters.endDate, filters.clientId, filters.channel, filters.comparison, currency]);

  useEffect(() => {
    if (activeTab !== 'builder') return;
    let active = true;
    setReportLoading(true);
    fetchReportRows({
      startDate: filters.startDate,
      endDate: filters.endDate,
      clientId: filters.clientId,
      channel: filters.channel,
      comparison: filters.comparison,
      currency,
    })
      .then((res) => {
        if (active) setReportRows(res);
      })
      .finally(() => {
        if (active) setReportLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeTab, filters.startDate, filters.endDate, filters.clientId, filters.channel, filters.comparison, currency]);

  const toggleMetric = (id: MetricId) => {
    setGovernanceWarning(null);
    const def = METRIC_REGISTRY[id];
    if (def.requiresCostPermission && !canViewCosts) {
      setGovernanceWarning(deniedReason('costs:view'));
      return;
    }
    if (selectedMetrics.includes(id)) {
      if (selectedMetrics.length <= 1) return;
      setSelectedMetrics(selectedMetrics.filter((m) => m !== id));
      return;
    }
    const next = [...selectedMetrics, id];
    if (next.includes('reachGoogle') && next.includes('reachMeta')) {
      setGovernanceWarning('Note: Google Reach and Meta Reach are displayed in separate columns — never summed as deduplicated unique people.');
    } else if ((next.includes('linkClicks') || next.includes('allClicks')) && next.includes('sessions')) {
      setGovernanceWarning('Note: Ad Clicks and GA4 Sessions are kept in separate columns and must never be summed or equated.');
    }
    setSelectedMetrics(next);
  };

  const visibleReportMetrics = selectedMetrics.filter((id) => !METRIC_REGISTRY[id].requiresCostPermission || canViewCosts);

  const exportCsv = () => {
    const header = ['Client / Campaign', 'Channel', 'Freshness', ...visibleReportMetrics.map((m) => METRIC_REGISTRY[m].shortName)].join(',');
    const lines = reportRows.map((row) =>
      [
        `"${row.clientName.replace(/"/g, '""')}"`,
        row.channel,
        row.freshness,
        ...visibleReportMetrics.map((m) => row.metrics[m].toFixed(2)),
      ].join(',')
    );
    const blob = new Blob([`${header}\n${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `digimanagepro-report-${filters.startDate}-to-${filters.endDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ title: 'CSV exported (DEMO DATA)', variant: 'success' });
  };

  const handleSaveReport = () => {
    if (!reportName.trim()) return;
    const next = saveReportPreset({
      name: reportName.trim(),
      metrics: visibleReportMetrics,
      channel: filters.channel,
      clientId: filters.clientId,
      startDate: filters.startDate,
      endDate: filters.endDate,
    });
    setSavedReports(next);
    pushToast({ title: `Saved "${reportName.trim()}"`, description: 'Synced to workspace Firestore when verified, or local DEMO storage otherwise.', variant: 'success' });
  };

  const dateRangeLabel = `${filters.startDate} to ${filters.endDate}`;

  if (!can('analytics:view')) {
    return (
      <PermissionDeniedState
        title={`403 — Access restricted for ${role}`}
        description={deniedReason('analytics:view')}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <Breadcrumbs items={[{ label: 'Overview', to: '/' }, { label: 'Analytics' }]} />
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl sm:text-[32px] leading-tight font-semibold tracking-tight text-[#0F172A]">
            Analytics &amp; Report Builder
          </h1>
          <Badge variant="brand">DEMO DATA</Badge>
        </div>
        <p className="text-sm text-[#64748B]">
          GA4 website analytics, governed cross-channel Report Builder, CSV exports, and print-ready PDF preview.
        </p>
        <div className="pt-1">
          <DataSourceStatusStrip include={['ga4', 'google_ads', 'meta_ads', 'crm']} />
        </div>
      </div>

      <FilterBar filters={filters} onChange={updateFilters} currency={currency} onCurrencyChange={setCurrency} />
      <PageStateBar value={previewState} onChange={setPreviewState} />

      <Tabs
        items={[
          { id: 'ga4', label: 'GA4 Website Analytics' },
          { id: 'builder', label: 'Report Builder' },
          { id: 'client', label: 'Client Dashboard' },
        ]}
        activeId={activeTab}
        onChange={setActiveTab}
      />

      {previewState === 'denied' && (
        <PermissionDeniedState description={`Simulated 403 state for ${role}.`} onResetState={() => setPreviewState('ready')} />
      )}

      {previewState !== 'denied' && activeTab === 'client' && (
        <ClientDashboardSection filters={filters} currency={currency} />
      )}

      {previewState !== 'denied' && activeTab === 'ga4' && (
        <>
          {(ga4Loading || previewState === 'loading') && <PageLoadingState />}
          {(ga4Error || previewState === 'error') && (
            <PageErrorState title="Unable to load GA4 analytics" description={ga4Error ?? 'Simulated error.'} onRetry={() => setPreviewState('ready')} />
          )}
          {!ga4Loading && !ga4Error && previewState !== 'loading' && previewState !== 'error' && ga4Data && (
            <div className="space-y-6 dmp-animate-in">
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 px-4 py-3 flex items-start gap-2.5 text-xs text-[#334155]">
                <ShieldAlert className="w-4 h-4 text-[#4F46E5] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="text-[#0F172A]">Sessions are NOT Ad Clicks.</strong> GA4 measures on-site website visits
                  recorded after page load; ad-platform clicks record interactions before landing.
                </span>
              </div>

              {(ga4Data.hasIncompleteData || previewState === 'partial') && (
                <PartialDataBanner sources={ga4Data.incompleteNote} />
              )}

              <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[
                  { id: 'sessions' as const, val: ga4Data.sessions, pct: ga4Data.sessionsChangePct, fresh: 'Delayed' as const },
                  { id: 'activeUsers' as const, val: ga4Data.activeUsers, pct: ga4Data.usersChangePct, fresh: 'Delayed' as const },
                  { id: 'engagementRate' as const, val: ga4Data.engagementRate, pct: ga4Data.engagementChangePct, fresh: 'Sampled' as const },
                  { id: 'webConversions' as const, val: ga4Data.keyEvents, pct: ga4Data.keyEventsChangePct, fresh: 'Delayed' as const },
                ].map((k) => (
                  <article key={k.id} className="dmp-card p-5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
                        {METRIC_REGISTRY[k.id].shortName}
                        <MetricTooltip metricId={k.id} dateRange={dateRangeLabel} timezone={ga4Data.timezone} lastUpdated={ga4Data.lastUpdated} />
                      </span>
                      <FreshnessBadge freshness={k.fresh} />
                    </div>
                    <p className="text-2xl font-semibold text-[#0F172A] tabular-nums">
                      {formatMetricValue(k.id, k.val, currency)}
                    </p>
                    <p className="text-xs font-medium text-[#16A34A] tabular-nums">+{k.pct}% vs prior period</p>
                  </article>
                ))}
              </section>

              <ChartCard
                title="GA4 Sessions, Active Users & Web Key Events"
                subtitle="Independent website behavior trend (24–48h settlement lag)."
                metaLine={`Source: GA4 Data API (DEMO) · ${dateRangeLabel} · ${ga4Data.timezone} · Updated ${ga4Data.lastUpdated}`}
                chart={
                  <div className="h-[260px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={ga4Data.dailyTrend} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                        <XAxis dataKey="date" tick={{ fill: '#64748B', fontSize: 12 }} tickLine={false} />
                        <YAxis tick={{ fill: '#64748B', fontSize: 12 }} tickLine={false} axisLine={false} />
                        <RechartsTooltip contentStyle={{ borderRadius: '10px', border: '1px solid #E5E7EB', fontSize: '12px' }} />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Line type="monotone" dataKey="sessions" name="GA4 Sessions" stroke="#4F46E5" strokeWidth={2} />
                        <Line type="monotone" dataKey="activeUsers" name="Active Users" stroke="#14B8A6" strokeWidth={2} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                }
                tableAlt={
                  <table className="w-full text-xs text-left tabular-nums">
                    <thead className="bg-[#F8FAFC] border-b border-[#E5E7EB]">
                      <tr>
                        <th className="py-2 px-3">Date</th>
                        <th className="py-2 px-3 text-right">Sessions</th>
                        <th className="py-2 px-3 text-right">Active Users</th>
                        <th className="py-2 px-3 text-right">Key Events</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9]">
                      {ga4Data.dailyTrend.map((r) => (
                        <tr key={r.date}>
                          <td className="py-2 px-3">{r.date}</td>
                          <td className="py-2 px-3 text-right">{r.sessions.toLocaleString()}</td>
                          <td className="py-2 px-3 text-right">{r.activeUsers.toLocaleString()}</td>
                          <td className="py-2 px-3 text-right">{r.keyEvents.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                }
              />

              <section className="dmp-card overflow-hidden">
                <div className="px-5 py-4 border-b border-[#E5E7EB]">
                  <h2 className="text-base font-semibold text-[#0F172A]">Traffic Sources (Source / Medium)</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-[#F8FAFC] border-b border-[#E5E7EB] text-xs text-[#64748B]">
                      <tr>
                        <th className="py-2.5 px-4 font-medium">Source / Medium</th>
                        <th className="py-2.5 px-3 font-medium text-right">Sessions</th>
                        <th className="py-2.5 px-3 font-medium text-right">Users</th>
                        <th className="py-2.5 px-3 font-medium text-right">Engagement Rate</th>
                        <th className="py-2.5 px-3 font-medium text-right">Key Events</th>
                        <th className="py-2.5 px-4 font-medium">Data Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9] text-xs tabular-nums">
                      {ga4Data.sources.map((s) => (
                        <tr key={s.id} className="hover:bg-[#F8FAFC]/60">
                          <td className="py-3 px-4 font-medium text-[#0F172A]">{s.source} / {s.medium}</td>
                          <td className="py-3 px-3 text-right">{s.sessions.toLocaleString()}</td>
                          <td className="py-3 px-3 text-right">{s.activeUsers.toLocaleString()}</td>
                          <td className="py-3 px-3 text-right">{s.engagementRate.toFixed(1)}%</td>
                          <td className="py-3 px-3 text-right">{s.keyEvents.toLocaleString()}</td>
                          <td className="py-3 px-4"><FreshnessBadge freshness={s.freshness} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}
        </>
      )}

      {previewState !== 'denied' && activeTab === 'builder' && (
        <div className="space-y-6 dmp-animate-in">
          <section className="dmp-card p-5 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
              {[
                { step: '1', label: 'Metrics', desc: `${visibleReportMetrics.length} selected` },
                { step: '2', label: 'Scope & range', desc: `${filters.channel === 'all' ? 'All channels' : filters.channel} · ${dateRangeLabel}` },
                { step: '3', label: 'Preview & export', desc: canExport ? 'CSV & PDF ready' : 'Export role-restricted' },
              ].map((s) => (
                <div key={s.step} className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-2 flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#4F46E5] text-white text-[11px] font-semibold inline-flex items-center justify-center shrink-0">
                    {s.step}
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold text-[#0F172A]">{s.step}. {s.label}</p>
                    <p className="text-[11px] text-[#64748B] truncate tabular-nums">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
              <div className="w-full md:max-w-sm">
                <Input label="Report Name" value={reportName} onChange={(e) => setReportName(e.target.value)} />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="secondary" leftIcon={<BookmarkPlus className="w-4 h-4" />} onClick={handleSaveReport}>
                  Save Report
                </Button>
                <Button
                  variant="secondary"
                  leftIcon={<Download className="w-4 h-4" />}
                  disabled={!canExport}
                  disabledReason={deniedReason('reports:export')}
                  onClick={exportCsv}
                >
                  Export CSV
                </Button>
                <Button
                  variant="primary"
                  leftIcon={<Printer className="w-4 h-4" />}
                  disabled={!canExport}
                  disabledReason={deniedReason('reports:export')}
                  onClick={() => setPdfPreviewOpen(true)}
                >
                  PDF Preview
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-[#0F172A]">Step 1 · Select metrics to include</p>
                <p className="text-[11px] text-[#64748B]">
                  Cross-platform reach and clicks vs. sessions stay in separate columns automatically.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {METRIC_LIST.map((m) => {
                  const locked = Boolean(m.requiresCostPermission && !canViewCosts);
                  const active = visibleReportMetrics.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleMetric(m.id)}
                      title={locked ? deniedReason('costs:view') : m.definition}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        locked
                          ? 'bg-[#F8FAFC] text-[#94A3B8] border-[#E5E7EB]'
                          : active
                          ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                          : 'bg-white text-[#334155] border-[#E5E7EB] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      {locked && <Lock className="w-3 h-3" aria-hidden="true" />}
                      <span>{m.shortName}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {governanceWarning && (
              <div role="status" className="rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-[#92400E] flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#F59E0B]" aria-hidden="true" />
                <span>{governanceWarning}</span>
              </div>
            )}
          </section>

          {reportLoading || previewState === 'loading' ? (
            <PageLoadingState />
          ) : (
            <div className="space-y-5">
              <ChartCard
                title={`Preview: ${reportName}`}
                subtitle="Side-by-side comparison by campaign (DEMO DATA)."
                metaLine={`Date range: ${dateRangeLabel} · Currency: ${currency} · Incomplete sources (Delayed/Partial/Sampled) flagged per row.`}
                chart={
                  <div className="h-[240px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={reportRows.map((r) => ({
                          name: r.clientName.split('·')[1]?.trim().slice(0, 18) ?? r.clientName.slice(0, 18),
                          value: r.metrics[visibleReportMetrics[0] ?? 'linkClicks'],
                        }))}
                        margin={{ top: 8, right: 8, left: -6, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                        <XAxis dataKey="name" tick={{ fill: '#64748B', fontSize: 11 }} tickLine={false} />
                        <YAxis tick={{ fill: '#64748B', fontSize: 11 }} tickLine={false} axisLine={false} />
                        <RechartsTooltip contentStyle={{ borderRadius: '8px', border: '1px solid #E5E7EB', fontSize: '12px' }} />
                        <Bar dataKey="value" name={METRIC_REGISTRY[visibleReportMetrics[0] ?? 'linkClicks'].shortName} fill="#4F46E5" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                }
                tableAlt={
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left tabular-nums">
                      <thead className="bg-[#F8FAFC] border-b border-[#E5E7EB] text-[#64748B]">
                        <tr>
                          <th className="py-2 px-3 font-medium">Client / Campaign</th>
                          {visibleReportMetrics.map((m) => (
                            <th key={m} className="py-2 px-3 font-medium text-right">{METRIC_REGISTRY[m].shortName}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1F5F9]">
                        {reportRows.map((row) => (
                          <tr key={row.id}>
                            <td className="py-2 px-3 font-medium text-[#0F172A]">{row.clientName}</td>
                            {visibleReportMetrics.map((m) => (
                              <td key={m} className="py-2 px-3 text-right">{formatMetricValue(m, row.metrics[m], currency)}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                }
              />

              <section className="dmp-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left tabular-nums">
                    <thead className="bg-[#F8FAFC] border-b border-[#E5E7EB] text-[#64748B]">
                      <tr>
                        <th className="py-2.5 px-4 font-medium">Client / Campaign</th>
                        <th className="py-2.5 px-3 font-medium">Status</th>
                        {visibleReportMetrics.map((m) => (
                          <th key={m} className="py-2.5 px-3 font-medium text-right whitespace-nowrap">
                            <span className="inline-flex items-center gap-1 justify-end">
                              {METRIC_REGISTRY[m].shortName}
                              <MetricTooltip metricId={m} align="right" dateRange={dateRangeLabel} currency={currency} />
                            </span>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9]">
                      {reportRows.map((row) => (
                        <tr key={row.id} className="hover:bg-[#F8FAFC]/60">
                          <td className="py-3 px-4 font-medium text-[#0F172A] whitespace-nowrap">{row.clientName}</td>
                          <td className="py-3 px-3"><FreshnessBadge freshness={row.freshness} /></td>
                          {visibleReportMetrics.map((m) => (
                            <td key={m} className="py-3 px-3 text-right whitespace-nowrap">
                              {formatMetricValue(m, row.metrics[m], currency)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="px-4 py-2.5 bg-[#F8FAFC] border-t border-[#E5E7EB] text-[11px] text-[#64748B]">
                  Footnote: Rows tagged Delayed, Partial, or Sampled represent incomplete source windows. Google Reach and Meta Reach are never combined.
                </p>
              </section>
            </div>
          )}

          {/* Saved Reports Library */}
          {savedReports.length > 0 && (
            <section className="dmp-card p-5 space-y-3">
              <h2 className="text-sm font-semibold text-[#0F172A]">Saved Reports (Firestore / DEMO Fallback)</h2>
              <div className="divide-y divide-[#F1F5F9]">
                {savedReports.map((preset) => (
                  <div key={preset.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => {
                          setReportName(preset.name);
                          setSelectedMetrics(preset.metrics);
                          updateFilters({ channel: preset.channel, clientId: preset.clientId, startDate: preset.startDate, endDate: preset.endDate, rangeId: 'custom' });
                          pushToast({ title: `Loaded "${preset.name}"`, variant: 'info' });
                        }}
                        className="font-medium text-[#0F172A] hover:text-[#4F46E5] truncate block"
                      >
                        {preset.name}
                      </button>
                      <p className="text-[#64748B] tabular-nums">{preset.metrics.length} metrics · {preset.startDate} to {preset.endDate} · Saved {preset.savedAt}</p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Delete ${preset.name}`}
                      onClick={() => setSavedReports(deleteReportPreset(preset.id))}
                      className="p-1.5 rounded-md text-[#64748B] hover:text-[#DC2626] hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Print-ready PDF Preview Modal */}
      <Modal
        open={pdfPreviewOpen}
        onClose={() => setPdfPreviewOpen(false)}
        title="PDF Report Preview"
        description="Print-ready white-label layout with mandatory data provenance footnotes."
        maxWidthClass="max-w-3xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setPdfPreviewOpen(false)}>Close</Button>
            <Button variant="primary" leftIcon={<Printer className="w-4 h-4" />} onClick={() => window.print()}>
              Print / Save PDF
            </Button>
          </>
        }
      >
        <article className="dmp-print-light space-y-5 rounded-xl bg-white p-4 text-xs text-[#334155]">
          <div className="flex items-start justify-between border-b border-[#E5E7EB] pb-3">
            <div>
              <h3 className="text-lg font-semibold text-[#0F172A]">{reportName}</h3>
              <p className="text-[#64748B] tabular-nums">Period: {dateRangeLabel} · Currency: {currency} · DEMO DATA</p>
            </div>
            <Badge variant="brand">DEMO DATA</Badge>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left tabular-nums">
              <thead className="border-b border-[#E5E7EB] text-[#64748B]">
                <tr>
                  <th className="py-2 pr-3 font-medium">Campaign</th>
                  {visibleReportMetrics.map((m) => (
                    <th key={m} className="py-2 px-2 font-medium text-right">{METRIC_REGISTRY[m].shortName}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {reportRows.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 pr-3 font-medium text-[#0F172A]">{r.clientName}</td>
                    {visibleReportMetrics.map((m) => (
                      <td key={m} className="py-2 px-2 text-right">{formatMetricValue(m, r.metrics[m], currency)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <section className="space-y-2 border-t border-[#E5E7EB] pt-3">
            <h4 className="text-xs font-semibold text-[#0F172A]">Appendix: Metric Definitions</h4>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
              {visibleReportMetrics.map((m) => {
                const def = METRIC_REGISTRY[m];
                return (
                  <div key={m} className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-2">
                    <dt className="font-semibold text-[#0F172A]">{def.name} ({def.source})</dt>
                    <dd className="text-[#475569] mt-0.5">{def.definition}</dd>
                  </div>
                );
              })}
            </dl>
          </section>

          <footer className="pt-3 border-t border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[#64748B]">
            <span>
              Governance: Ad Clicks ≠ GA4 Sessions. Google Reach and Meta Reach are never summed as unique people.
            </span>
            <span className="font-semibold text-[#92400E] shrink-0">DRAFT — DEMO DATA (not verified live output)</span>
          </footer>
        </article>
      </Modal>
    </div>
  );
}
