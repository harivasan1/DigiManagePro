import type {
  DateRangeOption,
  DemoClient,
  DemoKpiItem,
  DemoNotification,
  DemoTableRow,
  DemoTrendPoint,
  NavItemConfig,
  SupportedCurrency,
} from '../types/app';

/**
 * Swappable DEMO data service layer.
 * No real API keys, tokens, or backend calls are used in Stage 2.
 * Navigation permissions are read directly from src/config/permissions.ts.
 */

export const NAV_CONFIG: NavItemConfig[] = [
  {
    id: 'overview',
    label: 'Overview',
    path: '/',
    group: 'Core',
    stepNumber: 2,
    stepTitle: 'Design System & Shell (Stage 2)',
  },
  {
    id: 'clients',
    label: 'Clients',
    path: '/clients',
    group: 'Core',
    requiredPermission: 'clients:view',
    stepNumber: 3,
    stepTitle: 'Clients Directory & Brand Detail',
  },
  {
    id: 'campaigns',
    label: 'Campaigns',
    path: '/campaigns',
    group: 'Growth',
    requiredPermission: 'campaigns:view',
    stepNumber: 3,
    stepTitle: 'Campaign Explorer & Drill-Downs',
  },
  {
    id: 'analytics',
    label: 'Analytics',
    path: '/analytics',
    group: 'Growth',
    requiredPermission: 'analytics:view',
    stepNumber: 3,
    stepTitle: 'Dashboards & Report Builder',
  },
  {
    id: 'leads',
    label: 'Leads (CRM)',
    path: '/leads',
    group: 'Growth',
    requiredPermission: 'crm:view',
    stepNumber: 4,
    stepTitle: 'Lead CRM, Kanban & Consent',
  },
  {
    id: 'content',
    label: 'Content',
    path: '/content',
    group: 'Growth',
    requiredPermission: 'content:view',
    stepNumber: 4,
    stepTitle: 'Content Calendar & Reviews',
  },
  {
    id: 'reports',
    label: 'Reports',
    path: '/reports',
    group: 'Intelligence',
    requiredPermission: 'reports:export',
    stepNumber: 4,
    stepTitle: 'Reports Library & PDF Export',
  },
  {
    id: 'approvals',
    label: 'Approvals',
    path: '/approvals',
    group: 'Intelligence',
    requiredPermission: 'campaigns:view',
    stepNumber: 4,
    stepTitle: 'Approvals Inbox & Audit Writing',
  },
  {
    id: 'automation',
    label: 'Automation',
    path: '/automation',
    group: 'Intelligence',
    requiredPermission: 'automation:manage',
    stepNumber: 4,
    stepTitle: 'Automation & Alert Rule Builder',
  },
  {
    id: 'ai-copilot',
    label: 'AI Copilot',
    path: '/ai-copilot',
    group: 'Intelligence',
    requiredPermission: 'copilot:use',
    stepNumber: 7,
    stepTitle: 'AI Copilot & Evidence Cards',
  },
  {
    id: 'integrations',
    label: 'Integrations',
    path: '/integrations',
    group: 'Operations',
    requiredPermission: 'integrations:manage',
    stepNumber: 6,
    stepTitle: 'Integration Center & Scopes',
  },
  {
    id: 'billing',
    label: 'Billing',
    path: '/billing',
    group: 'Operations',
    requiredPermission: 'billing:view',
    stepNumber: 4,
    stepTitle: 'Plans, Usage Meters & Invoices',
  },
  {
    id: 'team-roles',
    label: 'Team & Roles',
    path: '/team-roles',
    group: 'Operations',
    requiredPermission: 'team:view',
    stepNumber: 2,
    stepTitle: 'Team & 10-Role Permissions Matrix',
  },
  {
    id: 'admin',
    label: 'Main Admin',
    path: '/admin',
    group: 'Operations',
    requiredPermission: 'security:audit',
    stepNumber: 8,
    stepTitle: 'All Clients, Inquiries & Notices',
  },
  {
    id: 'settings',
    label: 'Settings',
    path: '/settings',
    group: 'Operations',
    requiredPermission: 'security:audit',
    stepNumber: 5,
    stepTitle: 'Audit Log, Security & Privacy',
  },
];

export const DEMO_CLIENTS: DemoClient[] = [
  {
    id: 'cli_kaveri',
    name: 'Kaveri Botanics',
    industry: 'D2C Skincare',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    health: 'On Track',
    monthlyBudget: 450000,
    lastUpdated: '18 Dec 2026, 21:45 IST',
  },
  {
    id: 'cli_northstar',
    name: 'Northstar Mobility',
    industry: 'EV Retail',
    currency: 'USD',
    timezone: 'America/New_York',
    health: 'Watch',
    monthlyBudget: 18000,
    lastUpdated: '18 Dec 2026, 11:15 EST',
  },
  {
    id: 'cli_verve',
    name: 'Verve Health Clinics',
    industry: 'Multi-City Healthcare',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    health: 'At Risk',
    monthlyBudget: 320000,
    lastUpdated: '18 Dec 2026, 19:20 IST',
  },
  {
    id: 'cli_atelier',
    name: 'Atelier Lumina',
    industry: 'Home Decor',
    currency: 'EUR',
    timezone: 'Europe/Berlin',
    health: 'On Track',
    monthlyBudget: 12500,
    lastUpdated: '18 Dec 2026, 17:05 CET',
  },
  {
    id: 'cli_deccan',
    name: 'Deccan Fit Studio',
    industry: 'Fitness & Wellness',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    health: 'On Track',
    monthlyBudget: 260000,
    lastUpdated: '18 Dec 2026, 21:10 IST',
  },
  {
    id: 'cli_veranda',
    name: 'Veranda Homes',
    industry: 'Real Estate & Interiors',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    health: 'Watch',
    monthlyBudget: 520000,
    lastUpdated: '18 Dec 2026, 20:30 IST',
  },
  {
    id: 'cli_monsoon',
    name: 'Monsoon Coffee Roasters',
    industry: 'Specialty Coffee D2C',
    currency: 'GBP',
    timezone: 'Europe/London',
    health: 'On Track',
    monthlyBudget: 9800,
    lastUpdated: '18 Dec 2026, 16:05 GMT',
  },
  {
    id: 'cli_meridian',
    name: 'Meridian Industrial Corp',
    industry: 'B2B Manufacturing',
    currency: 'USD',
    timezone: 'America/Chicago',
    health: 'At Risk',
    monthlyBudget: 14500,
    lastUpdated: '18 Dec 2026, 09:50 CST',
  },
];

export const DATE_RANGES: DateRangeOption[] = [
  { id: 'last_7d', label: 'Last 7 days', startDate: '2026-12-12', endDate: '2026-12-18' },
  { id: 'last_14d', label: 'Last 14 days', startDate: '2026-12-05', endDate: '2026-12-18' },
  { id: 'last_30d', label: 'Last 30 days', startDate: '2026-11-19', endDate: '2026-12-18' },
  { id: 'mtd', label: 'Month to date', startDate: '2026-12-01', endDate: '2026-12-18' },
  { id: 'last_quarter', label: 'Last 90 days', startDate: '2026-09-20', endDate: '2026-12-18' },
];

const FX_FROM_INR: Record<SupportedCurrency, number> = {
  INR: 1,
  USD: 0.012,
  EUR: 0.011,
  GBP: 0.0094,
};

export function convertFromInr(amountInr: number, currency: SupportedCurrency): number {
  return Math.round(amountInr * FX_FROM_INR[currency]);
}

export function formatMoney(amount: number, currency: SupportedCurrency): string {
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCompactNumber(value: number, currency: SupportedCurrency = 'INR'): string {
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value);
}

export function getSampleKpis(client: DemoClient, range: DateRangeOption): DemoKpiItem[] {
  const mult = range.id === 'last_7d' ? 0.25 : range.id === 'last_14d' ? 0.48 : range.id === 'mtd' ? 0.6 : range.id === 'last_quarter' ? 2.8 : 1;
  const spendBase = Math.round(318000 * mult);
  const spendConverted = convertFromInr(spendBase, client.currency);
  const clicks = Math.round(14820 * mult);
  const sessions = Math.round(12640 * mult);
  const crmLeads = Math.round(184 * mult);
  const platformConv = Math.round(246 * mult);

  return [
    {
      id: 'kpi_spend',
      label: 'Ad Spend',
      value: formatMoney(spendConverted, client.currency),
      deltaLabel: '+8.4% vs prior period',
      deltaDirection: 'up',
      deltaGood: true,
      meta: {
        definition: 'Combined gross media spend reported separately by Google Ads and Meta Ads in the client currency.',
        source: 'Google Ads + Meta Ads (DEMO)',
        dateRange: `${range.startDate} to ${range.endDate}`,
        timezone: client.timezone,
        currency: client.currency,
        attributionWindow: 'Spend billed date',
        lastUpdated: client.lastUpdated,
        freshness: 'Fresh',
      },
    },
    {
      id: 'kpi_clicks',
      label: 'Ad Clicks (Platform)',
      value: formatCompactNumber(clicks, client.currency),
      deltaLabel: '+5.1% vs prior period',
      deltaDirection: 'up',
      deltaGood: true,
      meta: {
        definition: 'Total clicks recorded by Google Ads and Meta Ads. Never equated with GA4 website sessions.',
        source: 'Google Ads + Meta Ads (DEMO)',
        dateRange: `${range.startDate} to ${range.endDate}`,
        timezone: client.timezone,
        attributionWindow: 'Interaction date',
        lastUpdated: client.lastUpdated,
        freshness: 'Fresh',
        governanceNote: 'Ad Clicks ≠ GA4 Sessions',
      },
    },
    {
      id: 'kpi_sessions',
      label: 'GA4 Sessions (Web)',
      value: formatCompactNumber(sessions, client.currency),
      deltaLabel: '-1.9% vs prior period',
      deltaDirection: 'down',
      deltaGood: false,
      meta: {
        definition: 'Engaged and non-engaged website sessions measured by Google Analytics 4 after landing.',
        source: 'GA4 Data API (DEMO)',
        dateRange: `${range.startDate} to ${range.endDate}`,
        timezone: client.timezone,
        lastUpdated: client.lastUpdated,
        freshness: 'Delayed',
        governanceNote: 'Typical 24–48h processing lag',
      },
    },
    {
      id: 'kpi_crm_leads',
      label: 'CRM-Confirmed Leads',
      value: formatCompactNumber(crmLeads, client.currency),
      deltaLabel: `${platformConv} platform conv.`,
      deltaDirection: 'up',
      deltaGood: true,
      meta: {
        definition: 'Deduplicated leads verified in the agency CRM. Kept distinct from ad-platform reported conversions.',
        source: 'DigiManagePro CRM (DEMO)',
        dateRange: `${range.startDate} to ${range.endDate}`,
        timezone: client.timezone,
        attributionWindow: 'First-touch lead record',
        lastUpdated: client.lastUpdated,
        freshness: 'Partial',
        governanceNote: 'Platform conversions ≠ CRM leads',
      },
    },
  ];
}

export function getSampleTrend(currency: SupportedCurrency): DemoTrendPoint[] {
  const base = [
    { date: '12 Dec', g: 24000, m: 18000, clicks: 1980, sessions: 1640, pConv: 31, crm: 22 },
    { date: '13 Dec', g: 26500, m: 19200, clicks: 2140, sessions: 1790, pConv: 34, crm: 25 },
    { date: '14 Dec', g: 23100, m: 21400, clicks: 2020, sessions: 1710, pConv: 30, crm: 21 },
    { date: '15 Dec', g: 28900, m: 20100, clicks: 2310, sessions: 1950, pConv: 39, crm: 28 },
    { date: '16 Dec', g: 31200, m: 22600, clicks: 2490, sessions: 2090, pConv: 42, crm: 31 },
    { date: '17 Dec', g: 29400, m: 23500, clicks: 2410, sessions: 2030, pConv: 38, crm: 29 },
    { date: '18 Dec', g: 32600, m: 24800, clicks: 2610, sessions: 2190, pConv: 44, crm: 33 },
  ];
  return base.map((row) => ({
    date: row.date,
    googleSpend: convertFromInr(row.g, currency),
    metaSpend: convertFromInr(row.m, currency),
    adClicks: row.clicks,
    ga4Sessions: row.sessions,
    platformConversions: row.pConv,
    crmLeads: row.crm,
  }));
}

export function getSampleCampaignRows(currency: SupportedCurrency): DemoTableRow[] {
  const raw = [
    {
      id: 'cmp_1',
      campaign: 'Search — Brand & High Intent',
      clientName: 'Kaveri Botanics',
      channel: 'Google Ads' as const,
      status: 'Active' as const,
      spendInr: 124500,
      adClicks: 4820,
      ga4Sessions: 4190,
      platformConversions: 112,
      crmLeads: 84,
      attributionWindow: '30d click · Data-driven',
      freshness: 'Fresh' as const,
      lastUpdated: '18 Dec, 21:40 IST',
    },
    {
      id: 'cmp_2',
      campaign: 'Meta Advantage+ Catalog Retargeting',
      clientName: 'Kaveri Botanics',
      channel: 'Meta Ads' as const,
      status: 'Active' as const,
      spendInr: 96800,
      adClicks: 5930,
      ga4Sessions: 4610,
      platformConversions: 98,
      crmLeads: 62,
      attributionWindow: '7d click / 1d view',
      freshness: 'Fresh' as const,
      lastUpdated: '18 Dec, 21:35 IST',
    },
    {
      id: 'cmp_3',
      campaign: 'Performance Max — Festive Gift Sets',
      clientName: 'Atelier Lumina',
      channel: 'Google Ads' as const,
      status: 'Learning' as const,
      spendInr: 72400,
      adClicks: 2940,
      ga4Sessions: 2420,
      platformConversions: 41,
      crmLeads: 29,
      attributionWindow: '30d click · Data-driven',
      freshness: 'Delayed' as const,
      lastUpdated: '18 Dec, 16:10 IST',
    },
    {
      id: 'cmp_4',
      campaign: 'Meta Reels — Lookalike Skincare 2%',
      clientName: 'Kaveri Botanics',
      channel: 'Meta Ads' as const,
      status: 'Active' as const,
      spendInr: 58300,
      adClicks: 4110,
      ga4Sessions: 3180,
      platformConversions: 35,
      crmLeads: 19,
      attributionWindow: '7d click / 1d view',
      freshness: 'Sampled' as const,
      lastUpdated: '18 Dec, 19:50 IST',
    },
    {
      id: 'cmp_5',
      campaign: 'Search — Diagnostics City Terms',
      clientName: 'Verve Health Clinics',
      channel: 'Google Ads' as const,
      status: 'Paused' as const,
      spendInr: 44100,
      adClicks: 1120,
      ga4Sessions: 940,
      platformConversions: 18,
      crmLeads: 11,
      attributionWindow: '30d click · Last click',
      freshness: 'Partial' as const,
      lastUpdated: '17 Dec, 23:05 IST',
    },
    {
      id: 'cmp_6',
      campaign: 'Meta Lead Gen — Test Drive Forms',
      clientName: 'Northstar Mobility',
      channel: 'Meta Ads' as const,
      status: 'Active' as const,
      spendInr: 109600,
      adClicks: 3680,
      ga4Sessions: 2840,
      platformConversions: 64,
      crmLeads: 41,
      attributionWindow: '7d click / 1d view',
      freshness: 'Missing' as const,
      lastUpdated: '17 Dec, 11:20 IST',
    },
  ];
  return raw.map(({ spendInr, ...rest }) => ({
    ...rest,
    spend: convertFromInr(spendInr, currency),
  }));
}

export const INITIAL_NOTIFICATIONS: DemoNotification[] = [
  {
    id: 'n1',
    title: 'Budget pacing at 84% for Verve Health',
    description: 'Monthly spend threshold (80%) crossed ahead of scheduled review.',
    severity: 'warning',
    timeLabel: '12m ago',
    read: false,
    targetPath: '/analytics',
  },
  {
    id: 'n2',
    title: '2 AI proposals awaiting approval',
    description: 'Draft budget reallocations require human sign-off before execution.',
    severity: 'info',
    timeLabel: '48m ago',
    read: false,
    targetPath: '/ai-copilot',
  },
  {
    id: 'n3',
    title: 'GA4 data processing delay noted',
    description: 'Intraday events for 18 Dec are marked Delayed until pipeline settles.',
    severity: 'warning',
    timeLabel: '2h ago',
    read: false,
    targetPath: '/integrations',
  },
  {
    id: 'n4',
    title: 'Weekly client digest prepared',
    description: 'Kaveri Botanics PDF preview is ready for review before send.',
    severity: 'success',
    timeLabel: '1d ago',
    read: true,
    targetPath: '/reports',
  },
];

export const DEMO_TEAM_MEMBERS = [
  { id: 'm1', name: 'Ananya Sharma', email: 'ananya@acmedigital.example', role: 'Agency Owner' as const, scope: 'All Clients', status: 'Active' },
  { id: 'm2', name: 'Siddharth Menon', email: 'sid@acmedigital.example', role: 'Agency Admin' as const, scope: 'All Clients', status: 'Active' },
  { id: 'm3', name: 'Divya Krishnan', email: 'divya@acmedigital.example', role: 'Marketing Manager' as const, scope: 'Kaveri, Northstar', status: 'Active' },
  { id: 'm4', name: 'Rohan Mehta', email: 'rohan@acmedigital.example', role: 'Campaign Manager' as const, scope: 'Kaveri, Verve', status: 'Active' },
  { id: 'm5', name: 'Karthik Rao', email: 'karthik@acmedigital.example', role: 'Analyst' as const, scope: 'All Assigned', status: 'Active' },
  { id: 'm6', name: 'Neha Kapoor', email: 'neha@acmedigital.example', role: 'Content Manager' as const, scope: 'Kaveri, Atelier', status: 'Active' },
  { id: 'm7', name: 'Arjun Nair', email: 'arjun@acmedigital.example', role: 'Sales Executive' as const, scope: 'Northstar, Verve', status: 'Active' },
  { id: 'm8', name: 'Priya Kulkarni', email: 'priya@kaveribotanics.example', role: 'Client Admin' as const, scope: 'Kaveri Botanics', status: 'Active' },
  { id: 'm9', name: 'Meera Nair', email: 'meera@kaveribotanics.example', role: 'Client Viewer' as const, scope: 'Kaveri Botanics', status: 'Invited (DEMO)' },
];
