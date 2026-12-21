import rbacData from '../../config/rbac.json';

export type TourTabId = 'dashboard' | 'campaigns' | 'crm' | 'copilot' | 'reports';
export type MiniDemoRole = 'Agency Owner' | 'Analyst' | 'Client Viewer';
export type MiniDemoRange = '7d' | '30d' | '90d';

export interface WhoItsForCard {
  id: string;
  title: string;
  outcome: string;
  bullets: [string, string];
  ctaLabel: string;
  to: string;
}

export const WHO_ITS_FOR_CARDS: WhoItsForCard[] = [
  {
    id: 'agencies',
    title: 'Agencies',
    outcome: 'Keep every client account isolated, clear, and review-ready in one place.',
    bullets: [
      'Switch between client workspaces without mixing data',
      'Separate internal analyst views from client approvals',
    ],
    ctaLabel: 'Start free for agencies',
    to: '/signup?plan=free',
  },
  {
    id: 'companies',
    title: 'Companies',
    outcome: 'Give leadership, marketing, and sales one shared view of what is working.',
    bullets: [
      'Track ad performance alongside CRM-confirmed leads',
      'Log approvals and changes with a clear audit trail',
    ],
    ctaLabel: 'Start free for companies',
    to: '/signup?plan=free',
  },
  {
    id: 'solo',
    title: 'Solo marketers',
    outcome: 'Manage campaigns, content, and client reports without spreadsheet clutter.',
    bullets: [
      'Streamlined single-owner setup in a few steps',
      'Honest reporting snapshots ready for weekly reviews',
    ],
    ctaLabel: 'Start free solo',
    to: '/signup?plan=free',
  },
];

export interface HowItWorksStep {
  id: string;
  number: string;
  title: string;
  description: string;
  detail: string;
}

export const HOW_IT_WORKS_STEPS: HowItWorksStep[] = [
  {
    id: 'connect',
    number: '01',
    title: 'Connect your accounts',
    description:
      'Set up your workspace defaults and preview Google Ads, Meta Ads, and GA4 through safe DEMO adapters today.',
    detail: 'Live provider OAuth stays disabled until app review and workspace authorization are complete.',
  },
  {
    id: 'dashboard',
    number: '02',
    title: 'See every client in one dashboard',
    description:
      'Review pacing, web sessions, CRM leads, and alerts side by side with clear definitions and date labels.',
    detail: 'Ad clicks stay separate from GA4 sessions, and cross-platform reach is never summed.',
  },
  {
    id: 'report',
    number: '03',
    title: 'Report and act with approval',
    description:
      'Turn findings into clean client reports or queued suggestions that require a human sign-off before changing.',
    detail: 'Every approval records who decided, when, and why.',
  },
];

export interface ProductTourTab {
  id: TourTabId;
  label: string;
  heading: string;
  summary: string;
  sourceNote: string;
}

export const PRODUCT_TOUR_TABS: ProductTourTab[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    heading: 'Multi-client overview without spreadsheet chaos',
    summary: 'Spot spend pacing, web sessions, CRM-confirmed leads, and pending approvals at a glance.',
    sourceNote: 'DEMO DATA · Last 30 days · Asia/Kolkata (IST) · INR',
  },
  {
    id: 'campaigns',
    label: 'Campaigns',
    heading: 'Campaign drill-downs with honest click definitions',
    summary: 'Link clicks, all clicks, and GA4 sessions remain separate columns so teams never double-count.',
    sourceNote: 'DEMO DATA · Google Ads & Meta Ads adapters · Not live',
  },
  {
    id: 'crm',
    label: 'CRM',
    heading: 'Lead pipeline with consent and duplicate checks',
    summary: 'Track UTM source, owner, DPDP consent state, and CRM-confirmed outcomes apart from ad pixels.',
    sourceNote: 'DEMO DATA · Simulated CRM pipeline',
  },
  {
    id: 'copilot',
    label: 'AI Copilot',
    heading: 'AI-generated summaries backed by evidence and caveats',
    summary: 'Draft explanations show date windows, supporting metrics, and caveats — changes wait for human approval.',
    sourceNote: 'AI-generated (DEMO) · No live LLM calls · Approval required',
  },
  {
    id: 'reports',
    label: 'Reports',
    heading: 'Structured client reports with provenance footnotes',
    summary: 'Export CSV snapshots or preview clean client briefs with automatic timezone, currency, and freshness labels.',
    sourceNote: 'DEMO DATA · Export preview',
  },
];

/**
 * Pure ARIA tablist keyboard navigation helper (ArrowLeft, ArrowRight, Home, End).
 */
export function getNextTabIndex(currentIndex: number, key: string, total: number): number {
  if (total <= 0) return 0;
  if (key === 'ArrowRight') return (currentIndex + 1) % total;
  if (key === 'ArrowLeft') return (currentIndex - 1 + total) % total;
  if (key === 'Home') return 0;
  if (key === 'End') return total - 1;
  return currentIndex;
}

export const MINI_DEMO_ROLES: MiniDemoRole[] = ['Agency Owner', 'Analyst', 'Client Viewer'];

export const MINI_DEMO_RANGES: Array<{ id: MiniDemoRange; label: string; daysLabel: string }> = [
  { id: '7d', label: '7 days', daysLabel: 'Last 7 days' },
  { id: '30d', label: '30 days', daysLabel: 'Last 30 days' },
  { id: '90d', label: '90 days', daysLabel: 'Last 90 days' },
];

type RbacRoleRecord = {
  permissions: string[];
  summary: string;
};

/**
 * Checks the actual single-source-of-truth RBAC matrix in src/config/rbac.json
 * to determine whether a role can view cost & spend metrics.
 */
export function canRoleViewCosts(role: MiniDemoRole): boolean {
  const roles = rbacData.roles as Record<string, RbacRoleRecord>;
  const record = roles[role];
  if (!record) return false;
  return record.permissions.includes('costs:view');
}

export function getMiniDemoRoleNote(role: MiniDemoRole): string {
  const roles = rbacData.roles as Record<string, RbacRoleRecord>;
  return roles[role]?.summary ?? '';
}

export interface MiniDemoSnapshot {
  role: MiniDemoRole;
  range: MiniDemoRange;
  canViewCosts: boolean;
  dateRangeLabel: string;
  timezone: string;
  currency: string;
  updatedLabel: string;
  spendInr: number | null;
  adClicks: number;
  ga4Sessions: number;
  crmLeads: number;
  series: number[];
  hiddenCostReason: string | null;
}

const RANGE_DATA: Record<
  MiniDemoRange,
  { spendInr: number; adClicks: number; ga4Sessions: number; crmLeads: number; series: number[]; label: string }
> = {
  '7d': {
    spendInr: 76400,
    adClicks: 4180,
    ga4Sessions: 11290,
    crmLeads: 34,
    series: [12, 15, 14, 19, 17, 22, 24],
    label: 'Last 7 days (DEMO)',
  },
  '30d': {
    spendInr: 318000,
    adClicks: 18420,
    ga4Sessions: 48920,
    crmLeads: 142,
    series: [18, 22, 20, 27, 25, 31, 34, 33, 39, 42, 40, 47],
    label: 'Last 30 days (DEMO)',
  },
  '90d': {
    spendInr: 912500,
    adClicks: 53900,
    ga4Sessions: 142600,
    crmLeads: 418,
    series: [28, 32, 30, 38, 41, 39, 46, 52, 49, 55, 58, 63],
    label: 'Last 90 days (DEMO)',
  },
};

export function getMiniDemoSnapshot(role: MiniDemoRole, range: MiniDemoRange): MiniDemoSnapshot {
  const base = RANGE_DATA[range];
  const canViewCosts = canRoleViewCosts(role);

  return {
    role,
    range,
    canViewCosts,
    dateRangeLabel: base.label,
    timezone: 'Asia/Kolkata (IST)',
    currency: 'INR (₹)',
    updatedLabel: 'Sample snapshot (DEMO)',
    spendInr: canViewCosts ? base.spendInr : null,
    adClicks: base.adClicks,
    ga4Sessions: base.ga4Sessions,
    crmLeads: base.crmLeads,
    series: base.series,
    hiddenCostReason: canViewCosts
      ? null
      : `Hidden for ${role}: this role does not include the costs:view permission in rbac.json. Non-cost metrics remain visible.`,
  };
}

export interface OutcomeFeatureCard {
  id: string;
  title: string;
  outcome: string;
  detail: string;
  icon: 'chart' | 'users' | 'file' | 'check' | 'sparkles' | 'shield';
}

export const HOME_OUTCOME_FEATURES: OutcomeFeatureCard[] = [
  {
    id: 'performance',
    title: 'See performance',
    outcome: 'Compare campaigns across channels without mixing ad clicks and web sessions.',
    detail: 'Every metric carries its source, date window, timezone, and currency.',
    icon: 'chart',
  },
  {
    id: 'leads',
    title: 'Manage leads',
    outcome: 'Track enquiries from source tag to qualified follow-up inside one CRM.',
    detail: 'Duplicate warnings and consent status help teams follow up responsibly.',
    icon: 'users',
  },
  {
    id: 'reports',
    title: 'Report to clients',
    outcome: 'Turn clean weekly data into structured client summaries and CSV exports.',
    detail: 'Caveats and freshness notes travel with every exported report.',
    icon: 'file',
  },
  {
    id: 'automate',
    title: 'Automate with approval',
    outcome: 'Queue alerts and draft updates without risking silent budget edits.',
    detail: 'Every consequential change waits for explicit human approval.',
    icon: 'check',
  },
  {
    id: 'ai',
    title: 'Get AI help',
    outcome: 'Ask for plain-language explanations labeled clearly as AI-generated.',
    detail: 'Runs in DEMO mode today with supporting evidence and caveats.',
    icon: 'sparkles',
  },
  {
    id: 'secure',
    title: 'Stay secure',
    outcome: 'Limit what each teammate or client viewer can see with 10-role permissions.',
    detail: 'Workspace isolation and restricted cost fields are built into the rules.',
    icon: 'shield',
  },
];

export interface HomeIntegrationItem {
  id: 'google-ads' | 'meta-ads' | 'ga4' | 'search-console' | 'business-profile';
  name: string;
  status: 'Demo connector' | 'Planned' | 'Approval required';
  statusDetail: string;
  description: string;
}

export const HOME_INTEGRATIONS: HomeIntegrationItem[] = [
  {
    id: 'google-ads',
    name: 'Google Ads',
    status: 'Demo connector',
    statusDetail: 'Simulated fixtures · Live requires approval',
    description: 'Campaign and ad-group reporting modeled with least-privilege, read-only OAuth scope.',
  },
  {
    id: 'meta-ads',
    name: 'Meta Ads',
    status: 'Demo connector',
    statusDetail: 'Simulated fixtures · Live requires approval',
    description: 'Insights structure keeping link clicks separate from all clicks and platform-scoped reach.',
  },
  {
    id: 'ga4',
    name: 'Google Analytics 4',
    status: 'Demo connector',
    statusDetail: 'Simulated fixtures · Live requires approval',
    description: 'Sessions, engagement rate, and key events clearly separated from paid ad clicks.',
  },
  {
    id: 'search-console',
    name: 'Search Console',
    status: 'Planned',
    statusDetail: 'Planned roadmap connector',
    description: 'Organic search clicks and queries planned as a separate read-only reporting source.',
  },
  {
    id: 'business-profile',
    name: 'Google Business Profile',
    status: 'Approval required',
    statusDetail: 'Pending provider API approval',
    description: 'Local presence metrics stay gated until Google Business Profile API access is approved.',
  },
];

export const HOME_SECURITY_POINTS = [
  {
    title: 'Role-based access',
    detail: '10 defined roles separate owners, managers, analysts, sales, content, and client viewers.',
  },
  {
    title: 'Your data stays in your workspace',
    detail: 'Organization and client scopes isolate every record so brands never overlap.',
  },
  {
    title: 'Human approval for AI-suggested changes',
    detail: 'AI-generated recommendations never modify campaigns or budgets on their own.',
  },
  {
    title: 'Audit trail',
    detail: 'Key approvals, role updates, and privacy requests leave a readable workspace history.',
  },
];

export interface HomeFaqItem {
  id: string;
  question: string;
  answer: string;
}

/**
 * Honest Home FAQ — strictly zero pricing numbers inside answers.
 */
export const HOME_FAQS: HomeFaqItem[] = [
  {
    id: 'free-trial',
    question: 'How does the free trial work?',
    answer:
      'Every new workspace starts with a full-access 15-day free trial. No credit or debit card is required to sign up and explore the dashboard, CRM, content calendar, and reporting tools.',
  },
  {
    id: 'after-15-days',
    question: 'What happens after 15 days?',
    answer:
      'When the 15-day trial ends, your workspace switches to read-only mode. Your existing data and setup stay safely stored so you can view or export records until you choose a paid plan on the Pricing page.',
  },
  {
    id: 'integrations',
    question: 'Are Google Ads, Meta Ads, and GA4 live today?',
    answer:
      'No. All connectors currently run on clearly labeled DEMO data adapters with live OAuth turned off. Live connections depend on each provider’s app review and approval.',
  },
  {
    id: 'data-safety',
    question: 'How is my workspace data kept safe and separate?',
    answer:
      'Records are scoped by organization and client, with role-based permissions enforced by database security rules. Cost and spend fields are hidden automatically for roles without cost access.',
  },
  {
    id: 'ai-changes',
    question: 'Can the AI Copilot change my campaigns automatically?',
    answer:
      'No. In this preview the Copilot runs in DEMO mode with no live AI API calls. Every AI-generated summary shows evidence and caveats, and any proposed change requires human approval before execution.',
  },
  {
    id: 'who-its-for',
    question: 'Who is DigiManagePro designed for?',
    answer:
      'It is built for digital marketing agencies managing multiple client brands, in-house company teams coordinating marketing and sales, and solo marketers who want one calm workspace.',
  },
  {
    id: 'cancel-anytime',
    question: 'Can I cancel anytime?',
    answer:
      'Yes. You can manage or cancel your plan from Billing inside your workspace. After cancellation, access stays active until the end of your current period and your data is kept.',
  },
  {
    id: 'data-export',
    question: 'Can I export my reports and data?',
    answer:
      'Yes. Authorized roles can export CSV snapshots from the Reports area and submit full organization data export or deletion requests through the Privacy Center inside Settings.',
  },
];
