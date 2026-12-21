import { useEffect, useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useWorkspace } from '../context/WorkspaceContext';
import { formatMoney } from '../services/demoDataService';
import { fetchCampaigns, type CampaignDetailRecord } from '../services/metricsService';
import { FilterBar, useUrlFilters } from '../components/analytics/FilterBar';
import { MetricTooltip } from '../components/analytics/MetricTooltip';
import { DataSourceStatusStrip } from '../components/analytics/DataSourceBadge';
import {
  Badge,
  Breadcrumbs,
  Button,
  ChartCard,
  DataTable,
  Drawer,
  FreshnessBadge,
  PageErrorState,
  PageLoadingState,
  PageStateBar,
  PartialDataBanner,
  PermissionDeniedState,
  Tabs,
  type DataTableColumn,
} from '../components/ui';

export function CampaignsPage() {
  const { role, currency, setCurrency, can, deniedReason, previewState, setPreviewState, pushToast } = useWorkspace();
  const { filters, updateFilters } = useUrlFilters('all');
  const [providerTab, setProviderTab] = useState<'all' | 'google' | 'meta'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Active' | 'Paused' | 'Learning'>('all');
  const [savedView, setSavedView] = useState<'default' | 'high_volume' | 'needs_check'>('default');
  const [rows, setRows] = useState<CampaignDetailRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<CampaignDetailRecord | null>(null);

  const canViewCosts = can('costs:view');
  const canView = can('campaigns:view');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchCampaigns({
      startDate: filters.startDate,
      endDate: filters.endDate,
      clientId: filters.clientId,
      channel: providerTab === 'all' ? filters.channel : providerTab,
      comparison: filters.comparison,
      currency,
    })
      .then((res) => {
        if (active) setRows(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load campaigns.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filters.startDate, filters.endDate, filters.clientId, filters.channel, filters.comparison, providerTab, currency]);

  const displayedRows = useMemo(() => {
    let list = rows;
    if (statusFilter !== 'all') list = list.filter((r) => r.status === statusFilter);
    if (savedView === 'high_volume') list = list.filter((r) => r.linkClicks >= 200);
    if (savedView === 'needs_check') list = list.filter((r) => r.freshness !== 'Fresh' || r.status === 'Learning');
    return list;
  }, [rows, statusFilter, savedView]);

  const columns: DataTableColumn<CampaignDetailRecord>[] = useMemo(() => {
    const base: DataTableColumn<CampaignDetailRecord>[] = [
      {
        key: 'name',
        label: 'Campaign',
        sortable: true,
        sortValue: (r) => r.name,
        csvValue: (r) => `${r.name} (${r.clientName})`,
        render: (r) => (
          <div className="min-w-0">
            <p className="font-medium text-[#0F172A] truncate max-w-[230px]">{r.name}</p>
            <p className="text-xs text-[#64748B]">{r.clientName} · {r.channel} · {r.subUnitsCount} {r.subUnitsLabel}</p>
          </div>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        sortable: true,
        sortValue: (r) => r.status,
        csvValue: (r) => r.status,
        render: (r) => (
          <Badge variant={r.status === 'Active' ? 'success' : r.status === 'Learning' ? 'info' : 'neutral'}>
            {r.status}
          </Badge>
        ),
      },
    ];

    if (canViewCosts) {
      base.push({
        key: 'spend',
        label: `Spend (${currency})`,
        align: 'right',
        sortable: true,
        sortValue: (r) => r.spend,
        csvValue: (r) => r.spend.toFixed(2),
        render: (r) => <span className="font-medium text-[#0F172A]">{formatMoney(r.spend, currency)}</span>,
      });
    }

    base.push(
      {
        key: 'linkClicks',
        label: 'Link Clicks',
        align: 'right',
        sortable: true,
        sortValue: (r) => r.linkClicks,
        csvValue: (r) => r.linkClicks,
        render: (r) => r.linkClicks.toLocaleString(),
      },
      {
        key: 'allClicks',
        label: 'All Clicks',
        align: 'right',
        defaultVisible: false,
        sortable: true,
        sortValue: (r) => r.allClicks,
        csvValue: (r) => r.allClicks,
        render: (r) => r.allClicks.toLocaleString(),
      },
      {
        key: 'ctr',
        label: 'CTR',
        align: 'right',
        sortable: true,
        sortValue: (r) => r.ctr,
        csvValue: (r) => `${r.ctr.toFixed(2)}%`,
        render: (r) => `${r.ctr.toFixed(2)}%`,
      },
      {
        key: 'platformConversions',
        label: 'Platform Conv.',
        align: 'right',
        sortable: true,
        sortValue: (r) => r.platformConversions,
        csvValue: (r) => r.platformConversions,
        render: (r) => r.platformConversions.toLocaleString(),
      }
    );

    if (canViewCosts) {
      base.push({
        key: 'roas',
        label: 'ROAS',
        align: 'right',
        sortable: true,
        sortValue: (r) => r.roas,
        csvValue: (r) => `${r.roas.toFixed(2)}x`,
        render: (r) => <span className="font-medium text-[#0F172A]">{r.roas.toFixed(2)}x</span>,
      });
    }

    base.push({
      key: 'freshness',
      label: 'Freshness',
      sortable: true,
      sortValue: (r) => r.freshness,
      csvValue: (r) => r.freshness,
      render: (r) => <FreshnessBadge freshness={r.freshness} />,
    });

    return base;
  }, [canViewCosts, currency]);

  const handleExportCsv = (visibleRows: CampaignDetailRecord[], visibleCols: DataTableColumn<CampaignDetailRecord>[]) => {
    const headers = visibleCols.map((c) => c.label);
    const body = visibleRows.map((row) =>
      visibleCols.map((col) => {
        const val = col.csvValue ? col.csvValue(row) : '';
        const raw = String(val);
        return raw.includes(',') || raw.includes('"') ? `"${raw.replace(/"/g, '""')}"` : raw;
      })
    );
    const csv = [headers.join(','), ...body.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `digimanagepro-campaigns-${filters.startDate}-to-${filters.endDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ title: `Exported ${visibleRows.length} visible rows (DEMO)`, variant: 'success' });
  };

  if (!canView) {
    return (
      <PermissionDeniedState
        title={`403 — Access restricted for ${role}`}
        description={deniedReason('campaigns:view')}
      />
    );
  }

  const hasIncomplete = displayedRows.some((r) => r.freshness !== 'Fresh');

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <Breadcrumbs items={[{ label: 'Overview', to: '/' }, { label: 'Campaigns' }]} />
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl sm:text-[32px] leading-tight font-semibold tracking-tight text-[#0F172A]">
            Campaign Explorer
          </h1>
          <Badge variant="brand">DEMO DATA</Badge>
        </div>
        <p className="text-sm text-[#64748B]">
          Read-only Google Ads and Meta Ads reporting. Click any campaign row to inspect trend, budget pacing, and conversions.
        </p>
        <div className="pt-1">
          <DataSourceStatusStrip include={['google_ads', 'meta_ads']} />
        </div>
      </div>

      <FilterBar
        filters={filters}
        onChange={updateFilters}
        currency={currency}
        onCurrencyChange={setCurrency}
      />

      <PageStateBar value={previewState} onChange={setPreviewState} />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Tabs
            items={[
              { id: 'all', label: 'All Platforms' },
              { id: 'google', label: 'Google Ads' },
              { id: 'meta', label: 'Meta Ads' },
            ]}
            activeId={providerTab}
            onChange={setProviderTab}
          />
          <select
            aria-label="Filter by campaign status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="h-9 px-2.5 rounded-lg border border-[#E5E7EB] bg-white text-xs font-medium text-[#0F172A]"
          >
            <option value="all">All statuses</option>
            <option value="Active">Active</option>
            <option value="Learning">Learning</option>
            <option value="Paused">Paused</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 text-xs" role="group" aria-label="Saved campaign views">
            {([
              { id: 'default', label: 'All rows' },
              { id: 'high_volume', label: 'High clicks' },
              { id: 'needs_check', label: 'Needs check' },
            ] as const).map((v) => (
              <button
                key={v.id}
                type="button"
                aria-pressed={savedView === v.id}
                onClick={() => setSavedView(v.id)}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                  savedView === v.id
                    ? 'bg-indigo-50 border-indigo-200 text-[#4F46E5]'
                    : 'bg-white border-[#E5E7EB] text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
          {!canViewCosts && (
            <span className="inline-flex items-center gap-1.5 text-xs text-[#64748B]" title={deniedReason('costs:view')}>
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              Spend, CPC &amp; ROAS hidden for {role}
            </span>
          )}
        </div>
      </div>

      {(loading || previewState === 'loading') && <PageLoadingState />}
      {(error || previewState === 'error') && (
        <PageErrorState title="Unable to load campaigns" description={error ?? 'Simulated error.'} onRetry={() => setPreviewState('ready')} />
      )}
      {previewState === 'denied' && (
        <PermissionDeniedState description={`Simulated 403 state for ${role}.`} onResetState={() => setPreviewState('ready')} />
      )}

      {!loading && !error && previewState !== 'loading' && previewState !== 'error' && previewState !== 'denied' && (
        <div className="space-y-4 dmp-animate-in">
          {(hasIncomplete || previewState === 'partial') && (
            <PartialDataBanner sources="One or more campaigns are marked Delayed, Partial, or Sampled." />
          )}

          <DataTable
            data={previewState === 'empty' ? [] : displayedRows}
            columns={columns}
            searchPlaceholder="Filter campaigns by name, client, or status..."
            getSearchText={(r) => `${r.name} ${r.clientName} ${r.channel} ${r.status}`}
            pageSize={6}
            emptyTitle="No matching campaigns"
            emptyDescription="Adjust the channel tab, status filter, saved view, or search term."
            onRowClick={(r) => setSelected(r)}
            enableDensityToggle
            enableCsvExport
            onExportCsv={handleExportCsv}
            enableSelection
            renderMobileCard={(r) => (
              <div className="space-y-2 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0F172A] truncate">{r.name}</p>
                    <p className="text-[#64748B]">{r.clientName} · {r.channel}</p>
                  </div>
                  <Badge variant={r.status === 'Active' ? 'success' : r.status === 'Learning' ? 'info' : 'neutral'}>
                    {r.status}
                  </Badge>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 tabular-nums text-[#334155]">
                  {canViewCosts && <span>Spend: <strong>{formatMoney(r.spend, currency)}</strong></span>}
                  <span>Link clicks: <strong>{r.linkClicks.toLocaleString()}</strong></span>
                  <span>Conv.: <strong>{r.platformConversions}</strong></span>
                  {canViewCosts && <span>ROAS: <strong>{r.roas.toFixed(2)}x</strong></span>}
                </div>
                <FreshnessBadge freshness={r.freshness} />
              </div>
            )}
          />
        </div>
      )}

      {/* Campaign Drill-Down Drawer */}
      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.name ?? 'Campaign Detail'}
        subtitle={selected ? `${selected.clientName} · ${selected.channel} · ${selected.subUnitsCount} ${selected.subUnitsLabel}` : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={() => setSelected(null)}>Close</Button>
            <Button
              variant="primary"
              disabled={!can('campaigns:propose')}
              disabledReason={deniedReason('campaigns:propose')}
              onClick={() => {
                pushToast({
                  title: 'Change queued for Approvals Inbox (DEMO)',
                  description: 'No live ad-platform edit was made.',
                  variant: 'info',
                });
                setSelected(null);
              }}
            >
              Propose Change
            </Button>
          </>
        }
      >
        {selected && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2">
              <Badge variant={selected.status === 'Active' ? 'success' : 'neutral'}>{selected.status}</Badge>
              <FreshnessBadge freshness={selected.freshness} />
            </div>

            {canViewCosts && (
              <div className="rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#0F172A] inline-flex items-center gap-1.5">
                    Spend vs Period Budget
                    <MetricTooltip metricId="spend" currency={currency} lastUpdated={selected.lastUpdated} />
                  </span>
                  <span className="tabular-nums font-semibold text-[#0F172A]">
                    {formatMoney(selected.spend, currency)} / {formatMoney(selected.dailyBudget * 30, currency)}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#E5E7EB] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#4F46E5]"
                    style={{ width: `${Math.min(100, Math.round((selected.spend / Math.max(1, selected.dailyBudget * 30)) * 100))}%` }}
                  />
                </div>
                <p className="text-[11px] text-[#64748B] tabular-nums">Daily budget cap: {formatMoney(selected.dailyBudget, currency)}/day</p>
              </div>
            )}

            <dl className="divide-y divide-[#F1F5F9] text-xs">
              {[
                ['Impressions', selected.impressions.toLocaleString()],
                [`Scoped Reach (${selected.channel})`, selected.reachScoped.toLocaleString()],
                ['Link Clicks (Outbound)', selected.linkClicks.toLocaleString()],
                ['All Clicks (Platform)', selected.allClicks.toLocaleString()],
                ['CTR (Link Clicks ÷ Imp.)', `${selected.ctr.toFixed(2)}%`],
                ['GA4 Sessions (Separate)', selected.ga4Sessions.toLocaleString()],
                ['Platform Conversions', selected.platformConversions.toLocaleString()],
                ...(canViewCosts ? [['Platform ROAS', `${selected.roas.toFixed(2)}x`]] : []),
                ['Attribution Window', selected.attributionWindow],
                ['Last Updated', selected.lastUpdated],
              ].map(([k, v]) => (
                <div key={k} className="py-2 flex items-center justify-between gap-4">
                  <dt className="text-[#64748B]">{k}</dt>
                  <dd className="font-medium text-[#0F172A] tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>

            <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-3 text-[11px] text-[#475569] space-y-1">
              <p className="font-semibold text-[#0F172A]">Attribution &amp; status note</p>
              <p>
                Reported under {selected.attributionWindow}. Ad clicks are distinct from GA4 sessions, and scoped reach is never combined across platforms.
                Status: {selected.status} · Last synced {selected.lastUpdated} (DEMO).
              </p>
            </div>

            <ChartCard
              title="7-Day Campaign Trend"
              subtitle="Daily link clicks & attributed conversions."
              metaLine={`Source: ${selected.channel} (DEMO) · ${selected.attributionWindow}`}
              chart={
                <div className="h-[190px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={selected.trend} margin={{ top: 6, right: 6, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                      <XAxis dataKey="date" tick={{ fill: '#64748B', fontSize: 11 }} tickLine={false} />
                      <YAxis tick={{ fill: '#64748B', fontSize: 11 }} tickLine={false} axisLine={false} />
                      <RechartsTooltip contentStyle={{ borderRadius: '8px', border: '1px solid #E5E7EB', fontSize: '11px' }} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Bar dataKey="conversions" name="Platform Conv." fill="#4F46E5" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              }
              tableAlt={
                <table className="w-full text-xs text-left tabular-nums">
                  <thead className="bg-[#F8FAFC] border-b border-[#E5E7EB]">
                    <tr>
                      <th className="py-1.5 px-2">Date</th>
                      <th className="py-1.5 px-2 text-right">Clicks</th>
                      <th className="py-1.5 px-2 text-right">Conv.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {selected.trend.map((t) => (
                      <tr key={t.date}>
                        <td className="py-1.5 px-2">{t.date}</td>
                        <td className="py-1.5 px-2 text-right">{t.linkClicks}</td>
                        <td className="py-1.5 px-2 text-right">{t.conversions}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              }
            />
          </div>
        )}
      </Drawer>
    </div>
  );
}
