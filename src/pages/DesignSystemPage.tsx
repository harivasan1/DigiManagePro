import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  FolderOpen,
  Layers,
  Lock,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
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
import {
  DATE_RANGES,
  formatCompactNumber,
  formatMoney,
  getSampleCampaignRows,
  getSampleKpis,
  getSampleTrend,
} from '../services/demoDataService';
import type { DemoTableRow, SupportedCurrency } from '../types/app';
import {
  Avatar,
  Badge,
  Breadcrumbs,
  Button,
  CalendarMiniPreview,
  ChartCard,
  Checkbox,
  DataTable,
  DateRangePicker,
  Drawer,
  EmptyState,
  FreshnessBadge,
  Input,
  KanbanCardPreview,
  KpiCard,
  Modal,
  MultiSelect,
  PageErrorState,
  PageLoadingState,
  PageStateBar,
  Pagination,
  PartialDataBanner,
  PermissionDeniedState,
  Popover,
  RadioGroup,
  SegmentedControl,
  Select,
  Skeleton,
  Sparkline,
  Stepper,
  Switch,
  Tabs,
  ThemeToggle,
  Tooltip,
  type DataTableColumn,
} from '../components/ui';
import { MOTION_DISTANCE, MOTION_DURATION, MOTION_STAGGER, MotionPauseToggle, Reveal } from '../motion';
import { useTheme } from '../context/ThemeContext';

const COLOR_TOKENS = [
  { name: 'Page Background', hex: '#F8FAFC', swatch: 'bg-[#F8FAFC] border border-[#E5E7EB]' },
  { name: 'Card Surface', hex: '#FFFFFF', swatch: 'bg-white border border-[#E5E7EB]' },
  { name: 'Hairline Border', hex: '#E5E7EB', swatch: 'bg-[#E5E7EB]' },
  { name: 'Primary Brand', hex: '#4F46E5', swatch: 'bg-[#4F46E5]' },
  { name: 'Primary Hover', hex: '#4338CA', swatch: 'bg-[#4338CA]' },
  { name: 'Accent Teal', hex: '#14B8A6', swatch: 'bg-[#14B8A6]' },
  { name: 'Success', hex: '#16A34A', swatch: 'bg-[#16A34A]' },
  { name: 'Warning', hex: '#F59E0B', swatch: 'bg-[#F59E0B]' },
  { name: 'Error', hex: '#DC2626', swatch: 'bg-[#DC2626]' },
  { name: 'Info', hex: '#2563EB', swatch: 'bg-[#2563EB]' },
  { name: 'Heading Text', hex: '#0F172A', swatch: 'bg-[#0F172A]' },
  { name: 'Body Text', hex: '#334155', swatch: 'bg-[#334155]' },
  { name: 'Muted Text', hex: '#64748B', swatch: 'bg-[#64748B]' },
];

const TYPE_SCALE = [
  { size: '32px', weight: '600', label: 'Page Display Title', sample: 'Multi-Channel Agency Workspace', className: 'text-[32px] leading-tight font-semibold tracking-tight text-[#0F172A]' },
  { size: '24px', weight: '600', label: 'KPI & Section Heading', sample: '₹3,18,000 Ad Spend', className: 'text-[24px] leading-snug font-semibold tracking-tight text-[#0F172A] tabular-nums' },
  { size: '20px', weight: '600', label: 'Card Group Heading', sample: 'Performance Breakdown', className: 'text-[20px] leading-snug font-semibold text-[#0F172A]' },
  { size: '16px', weight: '600', label: 'Card Title', sample: 'Google Ads vs Meta Ads', className: 'text-[16px] leading-normal font-semibold text-[#0F172A]' },
  { size: '14px', weight: '400', label: 'Body Copy', sample: 'Every metric displays source, date range, timezone, currency, and freshness.', className: 'text-[14px] leading-relaxed font-normal text-[#334155]' },
  { size: '12px', weight: '500', label: 'Caption & Table Header', sample: 'Last updated 18 Dec 2026, 21:45 IST · Attribution: 30d click', className: 'text-[12px] leading-normal font-medium text-[#64748B] tabular-nums' },
];

export function DesignSystemPage() {
  const {
    activeClient,
    currency,
    setCurrency,
    dateRange,
    setDateRangeId,
    role,
    can,
    deniedReason,
    previewState,
    setPreviewState,
    pushToast,
  } = useWorkspace();

  const [tab, setTab] = useState<'overview' | 'components' | 'tokens'>('overview');
  const [showSkeletons, setShowSkeletons] = useState(false);
  const [buttonLoading, setButtonLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedRow, setSelectedRow] = useState<DemoTableRow | null>(null);
  const [selectedChannels, setSelectedChannels] = useState<string[]>(['google', 'meta']);
  const [currentStep, setCurrentStep] = useState(1);
  const [segmentValue, setSegmentValue] = useState<'all' | 'google' | 'meta'>('all');
  const [switchOn, setSwitchOn] = useState(true);
  const [checkOn, setCheckOn] = useState(true);
  const [radioValue, setRadioValue] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [pageIdx, setPageIdx] = useState(1);
  const { theme } = useTheme();

  const kpis = useMemo(() => getSampleKpis(activeClient, dateRange), [activeClient, dateRange]);
  const trendData = useMemo(() => getSampleTrend(currency), [currency]);
  const tableRows = useMemo(() => getSampleCampaignRows(currency), [currency]);

  const columns: DataTableColumn<DemoTableRow>[] = useMemo(
    () => [
      {
        key: 'campaign',
        label: 'Campaign',
        sortable: true,
        sortValue: (r) => r.campaign,
        render: (r) => (
          <div className="min-w-0">
            <p className="font-medium text-[#0F172A] truncate max-w-[240px]">{r.campaign}</p>
            <p className="text-xs text-[#64748B]">{r.clientName} · {r.channel}</p>
          </div>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        sortable: true,
        sortValue: (r) => r.status,
        render: (r) => (
          <Badge variant={r.status === 'Active' ? 'success' : r.status === 'Learning' ? 'info' : 'neutral'}>
            {r.status}
          </Badge>
        ),
      },
      {
        key: 'spend',
        label: `Spend (${currency})`,
        align: 'right',
        sortable: true,
        sortValue: (r) => r.spend,
        render: (r) => <span className="font-medium text-[#0F172A]">{formatMoney(r.spend, currency)}</span>,
      },
      {
        key: 'adClicks',
        label: 'Ad Clicks',
        align: 'right',
        sortable: true,
        sortValue: (r) => r.adClicks,
        render: (r) => formatCompactNumber(r.adClicks, currency),
      },
      {
        key: 'ga4Sessions',
        label: 'GA4 Sessions',
        align: 'right',
        sortable: true,
        sortValue: (r) => r.ga4Sessions,
        render: (r) => formatCompactNumber(r.ga4Sessions, currency),
      },
      {
        key: 'platformConversions',
        label: 'Platform Conv.',
        align: 'right',
        sortable: true,
        sortValue: (r) => r.platformConversions,
        render: (r) => formatCompactNumber(r.platformConversions, currency),
      },
      {
        key: 'crmLeads',
        label: 'CRM Leads',
        align: 'right',
        sortable: true,
        sortValue: (r) => r.crmLeads,
        render: (r) => <span className="font-medium text-[#0F172A]">{formatCompactNumber(r.crmLeads, currency)}</span>,
      },
      {
        key: 'freshness',
        label: 'Data Status',
        sortable: true,
        sortValue: (r) => r.freshness,
        render: (r) => <FreshnessBadge freshness={r.freshness} />,
      },
      {
        key: 'attributionWindow',
        label: 'Attribution',
        defaultVisible: false,
        render: (r) => <span className="text-xs text-[#64748B]">{r.attributionWindow}</span>,
      },
    ],
    [currency]
  );

  const triggerLoadingPreview = () => {
    setButtonLoading(true);
    window.setTimeout(() => {
      setButtonLoading(false);
      pushToast({
        title: 'Demo action completed',
        description: 'No external API or backend request was made.',
        variant: 'success',
      });
    }, 1100);
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2 min-w-0">
          <Breadcrumbs items={[{ label: 'DigiManagePro', to: '/' }, { label: 'Step 1: Design System & Shell' }]} />
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-[32px] leading-tight font-semibold tracking-tight text-[#0F172A]">
              Design System &amp; Layout Shell
            </h1>
            <Badge variant="brand">DEMO DATA</Badge>
          </div>
          <p className="text-sm text-[#64748B] max-w-2xl">
            White Professional visual foundation for {activeClient.name} ({currency} · {activeClient.timezone}). Review
            tokens, reusable components, role-based navigation, and the 14-module analytics blueprint before Step 2.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            aria-label="Preview currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value as SupportedCurrency)}
            className="h-10 px-3 rounded-lg border border-[#E5E7EB] bg-white text-sm font-medium text-[#0F172A] hover:border-[#CBD5E1]"
          >
            <option value="INR">INR (₹)</option>
            <option value="USD">USD ($)</option>
            <option value="EUR">EUR (€)</option>
            <option value="GBP">GBP (£)</option>
          </select>
          <Link
            to="/modules"
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium transition-colors whitespace-nowrap"
          >
            <span>14 Analytics Modules</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Page State Preview Controls (Stage 2 QA) */}
      <PageStateBar value={previewState} onChange={setPreviewState} />

      {previewState === 'loading' && <PageLoadingState />}
      {previewState === 'error' && (
        <PageErrorState onRetry={() => setPreviewState('ready')} />
      )}
      {previewState === 'denied' && (
        <PermissionDeniedState
          description={`Simulated 403 state for ${role}. Unauthorized routes and actions explain the required permission cleanly.`}
          onResetState={() => setPreviewState('ready')}
        />
      )}
      {previewState === 'empty' && (
        <EmptyState
          icon={<FolderOpen className="w-6 h-6" aria-hidden="true" />}
          title="No DEMO records in this view"
          description="Empty states always explain what will appear once data is loaded and provide a clear next action."
          action={
            <Button variant="primary" onClick={() => setPreviewState('ready')}>
              Restore DEMO Data
            </Button>
          }
        />
      )}

      {(previewState === 'ready' || previewState === 'partial') && (
        <>
          {previewState === 'partial' && (
            <PartialDataBanner onDismiss={() => setPreviewState('ready')} />
          )}

          {/* Primary View Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <Tabs
              items={[
                { id: 'overview', label: 'Data Display & Shell' },
                { id: 'components', label: 'Component States' },
                { id: 'tokens', label: 'Tokens & Typography' },
              ]}
              activeId={tab}
              onChange={setTab}
            />

            <div className="flex items-center gap-2 text-xs text-[#64748B] tabular-nums">
              <span>Role: <strong className="font-medium text-[#0F172A]">{role}</strong></span>
              <span aria-hidden="true">·</span>
              <span>{dateRange.startDate} to {dateRange.endDate}</span>
            </div>
          </div>

          {tab === 'overview' && (
        <div className="space-y-8 dmp-animate-in">
          {/* Marketing Data Governance Strip */}
          <div className="dmp-card px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[#14B8A6] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs text-[#334155] space-y-0.5">
                <p className="font-medium text-[#0F172A]">Marketing Data Governance Rules Active</p>
                <p className="text-[#64748B]">
                  Ad Clicks ≠ GA4 Sessions · Cross-platform Reach is never summed as unique people · Platform Conversions ≠ CRM-Confirmed Leads
                </p>
              </div>
            </div>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />}
              onClick={() => setShowSkeletons((s) => !s)}
            >
              {showSkeletons ? 'Show Data' : 'Preview Skeletons'}
            </Button>
          </div>

          {/* 4 KPI Cards */}
          <section aria-label="Governed KPI cards" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {kpis.map((item) => (
              <KpiCard key={item.id} item={item} loading={showSkeletons} />
            ))}
          </section>

          {/* Chart Card with Table Alternative */}
          <ChartCard
            title="Ad Clicks vs GA4 Sessions (Kept Distinct)"
            subtitle="Illustrative DEMO comparison showing platform clicks and website sessions side by side — never summed."
            metaLine={`Source: Google Ads + Meta Ads + GA4 (DEMO) · ${dateRange.startDate} to ${dateRange.endDate} · ${activeClient.timezone} · Updated ${activeClient.lastUpdated}`}
            chart={
              <div className="h-[290px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={trendData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                    <XAxis dataKey="date" tick={{ fill: '#64748B', fontSize: 12 }} axisLine={{ stroke: '#E5E7EB' }} tickLine={false} />
                    <YAxis tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E5E7EB',
                        borderRadius: '10px',
                        fontSize: '12px',
                        boxShadow: '0 10px 25px -5px rgba(15,23,42,0.1)',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                    <Bar dataKey="adClicks" name="Ad Clicks (Platform)" fill="#4F46E5" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="ga4Sessions" name="GA4 Sessions (Web)" fill="#14B8A6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            }
            tableAlt={
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#F8FAFC] border-b border-[#E5E7EB] text-xs text-[#64748B]">
                    <tr>
                      <th className="py-2.5 px-3 font-medium">Date</th>
                      <th className="py-2.5 px-3 font-medium text-right">Ad Clicks (Platform)</th>
                      <th className="py-2.5 px-3 font-medium text-right">GA4 Sessions (Web)</th>
                      <th className="py-2.5 px-3 font-medium text-right">Platform Conv.</th>
                      <th className="py-2.5 px-3 font-medium text-right">CRM Leads</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9] tabular-nums">
                    {trendData.map((row) => (
                      <tr key={row.date}>
                        <td className="py-2.5 px-3 font-medium text-[#0F172A]">{row.date}</td>
                        <td className="py-2.5 px-3 text-right">{formatCompactNumber(row.adClicks, currency)}</td>
                        <td className="py-2.5 px-3 text-right">{formatCompactNumber(row.ga4Sessions, currency)}</td>
                        <td className="py-2.5 px-3 text-right">{formatCompactNumber(row.platformConversions, currency)}</td>
                        <td className="py-2.5 px-3 text-right font-medium text-[#0F172A]">{formatCompactNumber(row.crmLeads, currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            }
          />

          {/* Sortable, Paginated Data Table with Column Chooser */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <h2 className="text-xl font-semibold text-[#0F172A]">Sortable Data Table Specimen</h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Includes live search, column sorting, pagination, column chooser, and click-to-inspect drawer.
                </p>
              </div>
              <span className="text-xs text-[#64748B]">Click any row to open the detail drawer</span>
            </div>

            <DataTable
              data={tableRows}
              columns={columns}
              searchPlaceholder="Search campaigns or clients..."
              getSearchText={(r) => `${r.campaign} ${r.clientName} ${r.channel} ${r.status}`}
              pageSize={4}
              onRowClick={(row) => setSelectedRow(row)}
            />
          </div>

          {/* Delivery Sequence Stepper */}
          <section className="dmp-card p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">7-Step Delivery Plan</h2>
                <p className="text-xs text-[#64748B]">
                  Building incrementally for review. Currently paused at Step 1 for approval.
                </p>
              </div>
              <Badge variant="info">Review Checkpoint 1 / 7</Badge>
            </div>
            <Stepper
              steps={[
                { title: 'Design System & Shell', description: 'Ready for review' },
                { title: 'Marketing Website', description: 'Next up' },
                { title: 'Auth & Onboarding', description: 'Pending' },
                { title: 'Dashboards', description: 'Pending' },
              ]}
              currentStep={0}
            />
          </section>
        </div>
      )}

      {tab === 'components' && (
        <div className="space-y-6 dmp-animate-in">
          {/* Buttons & Role-Based Disabled Explanations */}
          <section className="dmp-card p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">Buttons &amp; Role-Gated Actions</h2>
                <p className="text-xs text-[#64748B]">
                  Default, hover, focus-visible, loading, and disabled states with hover explanations.
                </p>
              </div>
              <span className="text-xs text-[#64748B]">Current role: <strong className="text-[#0F172A]">{role}</strong></span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary" leftIcon={<Plus className="w-4 h-4" />} onClick={triggerLoadingPreview} loading={buttonLoading}>
                Primary Action
              </Button>
              <Button variant="secondary" onClick={() => setModalOpen(true)}>
                Open Modal
              </Button>
              <Button variant="teal" leftIcon={<Sparkles className="w-4 h-4" />} onClick={() => pushToast({ title: 'AI draft queued (DEMO)', description: 'Labeled AI-generated and routed to Approvals.', variant: 'info' })}>
                Teal Accent
              </Button>
              <Button variant="ghost" leftIcon={<Bell className="w-4 h-4" />} onClick={() => pushToast({ title: 'Ghost action triggered', variant: 'success' })}>
                Ghost Button
              </Button>
              <Button variant="danger" onClick={() => pushToast({ title: 'Simulated warning toast', description: 'Destructive actions always confirm in a modal.', variant: 'error' })}>
                Danger
              </Button>
              <Button
                variant="secondary"
                leftIcon={<Lock className="w-3.5 h-3.5" />}
                disabled={!can('approvals:decide')}
                disabledReason={deniedReason('approvals:decide')}
                onClick={() => pushToast({ title: 'Approved in DEMO mode', variant: 'success' })}
              >
                {can('approvals:decide') ? 'Approve Change (Enabled)' : 'Approve Change (Locked)'}
              </Button>
              <Button
                variant="primary"
                disabled={!can('billing:manage')}
                disabledReason={deniedReason('billing:manage')}
                onClick={() => pushToast({ title: 'Plan change modal placeholder', variant: 'info' })}
              >
                Manage Plan
              </Button>
            </div>
          </section>

          {/* Form Controls */}
          <section className="dmp-card p-6 space-y-5">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">Form Controls</h2>
              <p className="text-xs text-[#64748B]">Inputs, selects, searchable multi-select, and date-range picker across states.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <Input label="Client Brand Name" placeholder="e.g. Kaveri Botanics" helperText="Isolated per workspace." leftIcon={<Search className="w-4 h-4" />} />
              <Input label="With Validation Error" defaultValue="invalid-email" error="Enter a valid workspace email address." />
              <Input label="Disabled Field" defaultValue="Read-only provider ID" disabled />
              <Select
                label="Attribution Window"
                defaultValue="30d"
                options={[
                  { value: '30d', label: '30-day click · Data-driven' },
                  { value: '7d1d', label: '7-day click / 1-day view' },
                  { value: 'last', label: 'Last click (non-direct)' },
                ]}
              />
              <MultiSelect
                label="Active Channels"
                selected={selectedChannels}
                onChange={setSelectedChannels}
                options={[
                  { value: 'google', label: 'Google Ads' },
                  { value: 'meta', label: 'Meta Ads' },
                  { value: 'ga4', label: 'GA4 Website Analytics' },
                  { value: 'gsc', label: 'Search Console (Later)' },
                  { value: 'gbp', label: 'Business Profile (Approval required)' },
                ]}
              />
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[#0F172A]">Date Range Picker</span>
                <DateRangePicker ranges={DATE_RANGES} value={dateRange} onChange={setDateRangeId} />
              </div>
            </div>
          </section>

          {/* Badges, Freshness, Avatars, Tooltips */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="dmp-card p-6 space-y-4">
              <h2 className="text-base font-semibold text-[#0F172A]">Badges &amp; Data Freshness</h2>
              <p className="text-xs text-[#64748B]">Semantic state always pairs color with icon and explicit text (no color-only meaning).</p>
              <div className="flex flex-wrap gap-2">
                <FreshnessBadge freshness="Fresh" />
                <FreshnessBadge freshness="Delayed" />
                <FreshnessBadge freshness="Partial" />
                <FreshnessBadge freshness="Sampled" />
                <FreshnessBadge freshness="Missing" />
              </div>
              <div className="flex flex-wrap gap-2 pt-2 border-t border-[#F1F5F9]">
                <Badge variant="brand">DEMO DATA</Badge>
                <Badge variant="teal" icon={<Sparkles className="w-3 h-3" />}>AI-generated</Badge>
                <Badge variant="warning">Approval required</Badge>
                <Badge variant="success" icon={<CheckCircle2 className="w-3 h-3" />}>Verified</Badge>
              </div>
            </div>

            <div className="dmp-card p-6 space-y-4">
              <h2 className="text-base font-semibold text-[#0F172A]">Avatars &amp; Tooltips</h2>
              <div className="flex items-center gap-4">
                <Avatar src="/src/assets/images/avatar_agency_owner_1797656499161.jpg" name="Ananya Sharma" size="lg" />
                <Avatar src="/src/assets/images/avatar_campaign_lead_1797656499014.jpg" name="Karthik Rao" size="md" />
                <Avatar name="Meera Nair" size="md" />
                <Avatar name="Kaveri Botanics" size="sm" />
              </div>
              <div className="pt-2 border-t border-[#F1F5F9]">
                <Tooltip content="Tooltips support keyboard focus and mouse hover to keep dense dashboards clean while preserving metric definitions.">
                  <button type="button" className="text-xs font-medium text-[#4F46E5] underline underline-offset-4">
                    Hover or focus to inspect accessible tooltip
                  </button>
                </Tooltip>
              </div>
            </div>
          </section>

          {/* Interactive Stepper, Kanban Card & Calendar Preview */}
          <section className="dmp-card p-6 space-y-5">
            <h2 className="text-base font-semibold text-[#0F172A]">Workflow Previews (Stepper, Kanban, Calendar)</h2>
            <Stepper
              steps={[
                { title: 'Organization', description: 'Agency workspace' },
                { title: 'First Client', description: 'Currency & TZ' },
                { title: 'Connect Accounts', description: 'OAuth scopes' },
                { title: 'Invite Team', description: 'RBAC roles' },
              ]}
              currentStep={currentStep}
              onStepClick={setCurrentStep}
            />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2">
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#64748B]">Kanban Card Preview (DEMO)</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <KanbanCardPreview title="Priya Menon" company="Kaveri Retail" channel="Google Ads" valueLabel={formatMoney(45000, 'INR')} consent="Granted" />
                  <KanbanCardPreview title="Rohan Verma" company="Deccan Labs" channel="Meta Ads" valueLabel={formatMoney(68000, 'INR')} consent="Pending" />
                </div>
              </div>
              <CalendarMiniPreview />
            </div>
          </section>

          {/* Skeleton & Empty State */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="dmp-card p-6 space-y-3">
              <h2 className="text-base font-semibold text-[#0F172A]">Skeleton Loader</h2>
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-24 w-full rounded-xl" />
            </div>
            <EmptyState
              icon={<FolderOpen className="w-6 h-6" aria-hidden="true" />}
              title="No saved reports yet"
              description="Build your first cross-channel report in Analytics or preview the 14 planned modules."
              action={
                <Link
                  to="/modules"
                  className="inline-flex items-center gap-2 h-9 px-3.5 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-medium transition-colors"
                >
                  <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Explore 14 Modules</span>
                </Link>
              }
            />
          </section>
        </div>
      )}

      {tab === 'tokens' && (
        <div className="space-y-6 dmp-animate-in">
          <section className="dmp-card p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">White Professional Color Palette</h2>
              <p className="text-xs text-[#64748B]">Clean white and soft-gray surfaces with one primary brand indigo (#4F46E5) and teal accent (#14B8A6).</p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {COLOR_TOKENS.map((token) => (
                <div key={token.hex} className="rounded-xl border border-[#E5E7EB] p-3 bg-white space-y-2.5">
                  <div className={`h-14 w-full rounded-lg ${token.swatch}`} />
                  <div>
                    <p className="text-xs font-medium text-[#0F172A] truncate">{token.name}</p>
                    <p className="text-xs text-[#64748B] font-mono tabular-nums">{token.hex}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="dmp-card p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">Typography Scale — Inter</h2>
              <p className="text-xs text-[#64748B]">Sizes 12 / 14 / 16 / 20 / 24 / 32 px · Maximum 3 weights (400 Regular, 500 Medium, 600 SemiBold) · Tabular numerals on metrics.</p>
            </div>
            <div className="divide-y divide-[#F1F5F9]">
              {TYPE_SCALE.map((row) => (
                <div key={row.size} className="py-4 flex flex-col md:flex-row md:items-baseline gap-2 md:gap-6">
                  <div className="w-44 shrink-0 text-xs text-[#64748B] tabular-nums">
                    <span className="font-medium text-[#0F172A]">{row.size}</span> · w{row.weight} · {row.label}
                  </div>
                  <p className={row.className}>{row.sample}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="dmp-card p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#0F172A]">8-pt Spacing &amp; 12 px Radius Scale</h2>
            <div className="flex flex-wrap items-end gap-4">
              {[8, 16, 24, 32, 48].map((px) => (
                <div key={px} className="flex flex-col items-center gap-2">
                  <div
                    className="rounded-md bg-indigo-100 border border-indigo-200"
                    style={{ width: px, height: px }}
                  />
                  <span className="text-xs text-[#64748B] tabular-nums">{px}px</span>
                </div>
              ))}
            </div>
          </section>

          <section className="dmp-card p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">Extended Controls (Stage 1)</h2>
                <p className="text-xs text-[#64748B]">
                  All primitives read semantic CSS custom properties so they work cleanly in both light and dark scopes.
                </p>
              </div>
              <ThemeToggle showLabel />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              <div className="space-y-4">
                <SegmentedControl
                  ariaLabel="Channel view"
                  value={segmentValue}
                  onChange={setSegmentValue}
                  options={[
                    { value: 'all', label: 'All Channels' },
                    { value: 'google', label: 'Google Ads' },
                    { value: 'meta', label: 'Meta Ads' },
                  ]}
                />
                <Switch
                  checked={switchOn}
                  onChange={setSwitchOn}
                  label="Include GA4 sessions comparison"
                  description="Displayed alongside ad clicks without merging definitions."
                />
                <Checkbox
                  checked={checkOn}
                  onChange={setCheckOn}
                  label="Require human approval for budget shifts"
                  description="Enforced across all 10 roles inside the Approvals Inbox."
                />
                <Popover
                  align="start"
                  trigger={({ open, toggle }) => (
                    <Button variant="secondary" size="sm" onClick={toggle} aria-expanded={open}>
                      Open Metric Popover
                    </Button>
                  )}
                >
                  <p className="text-xs font-semibold text-[var(--dmp-text-heading)]">Ad Clicks vs GA4 Sessions</p>
                  <p className="text-xs text-[var(--dmp-text-muted)] mt-1">
                    Reported separately because ad clicks count platform interactions while GA4 tracks engaged web visits.
                  </p>
                </Popover>
              </div>

              <div className="space-y-4">
                <RadioGroup
                  name="ds-cadence"
                  legend="Report cadence"
                  value={radioValue}
                  onChange={setRadioValue}
                  options={[
                    { value: 'daily', label: 'Daily digest', description: 'Short pacing summary' },
                    { value: 'weekly', label: 'Weekly executive brief', description: 'Recommended for agencies' },
                    { value: 'monthly', label: 'Monthly board report', description: 'Includes attribution caveats' },
                  ]}
                />
                <div className="flex flex-wrap items-center gap-6 pt-2">
                  <div className="space-y-1">
                    <span className="block text-[11px] text-[#64748B]">Google Ads</span>
                    <Sparkline data={[12, 18, 16, 22, 26, 24, 30]} channel="google" label="Sample Google Ads upward trend" />
                  </div>
                  <div className="space-y-1">
                    <span className="block text-[11px] text-[#64748B]">Meta Ads</span>
                    <Sparkline data={[20, 19, 24, 21, 27, 25, 29]} channel="meta" label="Sample Meta Ads trend" />
                  </div>
                  <div className="space-y-1">
                    <span className="block text-[11px] text-[#64748B]">GA4 Sessions</span>
                    <Sparkline data={[40, 44, 42, 48, 52, 51, 58]} channel="ga4" label="Sample GA4 sessions trend" />
                  </div>
                </div>
                <Pagination page={pageIdx} totalPages={4} totalItems={32} onPageChange={setPageIdx} />
              </div>
            </div>
          </section>

          <section className="dmp-card p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">Motion System Tokens &amp; Progressive Enhancement</h2>
                <p className="text-xs text-[#64748B]">
                  Compositor-only transforms/opacity. Documented in <code>MOTION.md</code>. Content remains visible without JavaScript.
                </p>
              </div>
              <MotionPauseToggle />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Reveal delayMs={0} distance="sm" className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-4 space-y-1">
                <p className="text-xs font-medium text-[#4F46E5] tabular-nums">{MOTION_DURATION.fast}ms / {MOTION_DURATION.base}ms / {MOTION_DURATION.slow}ms</p>
                <p className="text-sm font-semibold text-[#0F172A]">Duration Scale</p>
                <p className="text-xs text-[#64748B]">Hero choreography capped at {MOTION_DURATION.hero}ms total.</p>
              </Reveal>
              <Reveal delayMs={MOTION_STAGGER.default} distance="md" className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-4 space-y-1">
                <p className="text-xs font-medium text-[#4F46E5] tabular-nums">{MOTION_DISTANCE.sm}px / {MOTION_DISTANCE.md}px / {MOTION_DISTANCE.lg}px</p>
                <p className="text-sm font-semibold text-[#0F172A]">Distance Scale</p>
                <p className="text-xs text-[#64748B]">One shared translate scale; zero layout geometry animations.</p>
              </Reveal>
              <Reveal delayMs={MOTION_STAGGER.default * 2} distance="lg" className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-4 space-y-1">
                <p className="text-xs font-medium text-[#4F46E5] tabular-nums">{MOTION_STAGGER.tight}–{MOTION_STAGGER.relaxed}ms</p>
                <p className="text-sm font-semibold text-[#0F172A]">Stagger &amp; Reduced Motion</p>
                <p className="text-xs text-[#64748B]">Auto-pauses offscreen and honors prefers-reduced-motion.</p>
              </Reveal>
            </div>
          </section>

          {/* Scoped Public Light / Dark Theme Preview (does not alter legacy app shell) */}
          <section
            data-theme={theme}
            className="rounded-2xl border border-[var(--dmp-border)] bg-[var(--dmp-bg)] p-6 space-y-4 transition-colors"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[var(--dmp-text-heading)]">
                  Public-Scoped Theme Preview ({theme === 'dark' ? 'Dark' : 'Light'})
                </h2>
                <p className="text-xs text-[var(--dmp-text-muted)]">
                  Public pages opt in via <code>data-theme=&quot;{theme}&quot;</code>. Workspace pages adopt dark tokens in Stage 9.
                </p>
              </div>
              <ThemeToggle showLabel />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-surface)] p-4 space-y-1">
                <p className="text-xs text-[var(--dmp-text-muted)]">Google Ads (DEMO)</p>
                <p className="text-xl font-semibold text-[var(--dmp-text-heading)] tabular-nums">₹1,84,200</p>
                <p className="text-xs text-[var(--dmp-primary-text)]">+12.4% vs previous period</p>
              </div>
              <div className="rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-surface)] p-4 space-y-1">
                <p className="text-xs text-[var(--dmp-text-muted)]">Meta Ads (DEMO)</p>
                <p className="text-xl font-semibold text-[var(--dmp-text-heading)] tabular-nums">₹1,33,800</p>
                <p className="text-xs text-[var(--dmp-accent-text)]">7-day click attribution</p>
              </div>
              <div className="rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-surface)] p-4 space-y-1">
                <p className="text-xs text-[var(--dmp-text-muted)]">GA4 Sessions (DEMO)</p>
                <p className="text-xl font-semibold text-[var(--dmp-text-heading)] tabular-nums">48,920</p>
                <p className="text-xs text-[var(--dmp-text-muted)]">Kept separate from ad clicks</p>
              </div>
            </div>
          </section>
        </div>
      )}

        </>
      )}

      {/* Modal Example */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Reusable Modal Specimen"
        description="Accessible dialog with Escape key dismissal, backdrop click, and sticky footer actions."
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                setModalOpen(false);
                pushToast({ title: 'Modal action confirmed (DEMO)', variant: 'success' });
              }}
            >
              Confirm
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input label="Report Name" defaultValue="December Multi-Channel Executive Review" />
          <Select
            label="Delivery Cadence"
            defaultValue="weekly"
            options={[
              { value: 'weekly', label: 'Weekly (Monday 09:00)' },
              { value: 'monthly', label: 'Monthly (1st business day)' },
            ]}
          />
        </div>
      </Modal>

      {/* Row Detail Drawer */}
      <Drawer
        open={Boolean(selectedRow)}
        onClose={() => setSelectedRow(null)}
        title={selectedRow?.campaign ?? 'Campaign Detail'}
        subtitle={selectedRow ? `${selectedRow.clientName} · ${selectedRow.channel}` : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={() => setSelectedRow(null)}>Close</Button>
            <Button
              variant="primary"
              disabled={!can('campaigns:propose')}
              disabledReason={deniedReason('campaigns:propose')}
              onClick={() => {
                setSelectedRow(null);
                pushToast({ title: 'Draft change routed to Approvals (DEMO)', variant: 'info' });
              }}
            >
              Propose Change
            </Button>
          </>
        }
      >
        {selectedRow && (
          <div className="space-y-5 text-sm">
            <div className="flex items-center justify-between gap-2">
              <Badge variant={selectedRow.status === 'Active' ? 'success' : 'neutral'}>{selectedRow.status}</Badge>
              <FreshnessBadge freshness={selectedRow.freshness} />
            </div>

            <dl className="divide-y divide-[#F1F5F9]">
              {[
                ['Spend', formatMoney(selectedRow.spend, currency)],
                ['Ad Clicks (Platform)', formatCompactNumber(selectedRow.adClicks, currency)],
                ['GA4 Sessions (Web)', formatCompactNumber(selectedRow.ga4Sessions, currency)],
                ['Platform Conversions', formatCompactNumber(selectedRow.platformConversions, currency)],
                ['CRM-Confirmed Leads', formatCompactNumber(selectedRow.crmLeads, currency)],
                ['Attribution Window', selectedRow.attributionWindow],
                ['Last Updated', selectedRow.lastUpdated],
              ].map(([k, v]) => (
                <div key={k} className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-xs text-[#64748B]">{k}</dt>
                  <dd className="text-xs font-medium text-[#0F172A] tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>

            <div className="rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] p-3.5 text-xs text-[#64748B]">
              Ad Clicks and GA4 Sessions are reported side by side and never merged into one metric.
              CRM-confirmed leads are verified independently from ad-platform conversions.
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
