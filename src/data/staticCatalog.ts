import type {
  ApprovalRecord,
  CampaignRecord,
  ClientRecord,
  ContentRecord,
  CurrencyCode,
  LeadRecord,
  RoleName,
} from '../types/domain';

export function formatCurrency(amount: number, currency: CurrencyCode = 'INR'): string {
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumber(value: number, currency: CurrencyCode = 'INR'): string {
  return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US').format(value);
}

export interface ProviderSpec {
  id: string;
  name: string;
  category: 'Paid Media' | 'Analytics' | 'SEO' | 'Local' | 'Social' | 'Messaging';
  apiVersion: string;
  phase: 'MVP (Read-Only)' | 'Phase 2 (Gated)' | 'Phase 3 (Gated)';
  accessStatus: 'Not Approved' | 'Review Required' | 'Gated (0 QPM)';
  scopes: string[];
  mode: string;
  quotaNote: string;
  caveat: string;
}

export const PROVIDER_SPECS: ProviderSpec[] = [
  {
    id: 'google-ads',
    name: 'Google Ads API',
    category: 'Paid Media',
    apiVersion: 'v26 (Oct 2026)',
    phase: 'MVP (Read-Only)',
    accessStatus: 'Review Required',
    scopes: ['https://www.googleapis.com/auth/adwords'],
    mode: 'Read-only in MVP; mutations routed via Approvals Inbox in Phase 2.',
    quotaNote: 'Developer tokens sunset Sep 9, 2026. Access governed by GCP project tier: Explorer (2,880 ops/day), Basic (15,000 ops/day), Standard (unlimited).',
    caveat: 'Requires Google Cloud brand verification & OAuth verification for external production accounts.',
  },
  {
    id: 'meta-ads',
    name: 'Meta Marketing API',
    category: 'Paid Media',
    apiVersion: 'v27.0 (Nov 2026)',
    phase: 'MVP (Read-Only)',
    accessStatus: 'Review Required',
    scopes: ['ads_read', 'ads_management (Ph 2)'],
    mode: 'Read-only insights in MVP; write operations strictly gated behind App Review.',
    quotaNote: 'Full Access requires 500 calls in 15 days with <15% error rate. Monitor X-App-Usage header for BUC limits.',
    caveat: 'Advanced Access + Business Verification + App Review required for external client accounts.',
  },
  {
    id: 'ga4',
    name: 'Google Analytics Data API (GA4)',
    category: 'Analytics',
    apiVersion: 'v1',
    phase: 'MVP (Read-Only)',
    accessStatus: 'Not Approved',
    scopes: ['https://www.googleapis.com/auth/analytics.readonly'],
    mode: 'Read-only sessions, events, and conversions.',
    quotaNote: 'Standard property: 200,000 tokens/day, 40,000/hr, 14,000/project/property/hr, 10 concurrent.',
    caveat: 'Do not equate GA4 sessions with ad platform clicks; thresholding/sampling may apply.',
  },
  {
    id: 'gsc',
    name: 'Google Search Console API',
    category: 'SEO',
    apiVersion: 'v1',
    phase: 'MVP (Read-Only)',
    accessStatus: 'Not Approved',
    scopes: ['https://www.googleapis.com/auth/webmasters.readonly'],
    mode: 'Read-only queries, pages, clicks, impressions, CTR, and position.',
    quotaNote: '1,200 QPM per site/user; max 25,000 rows per request; 50,000 rows/day ceiling per site/search type.',
    caveat: 'Search Console data typically lags 2–3 days behind real time.',
  },
  {
    id: 'gbp',
    name: 'Google Business Profile APIs',
    category: 'Local',
    apiVersion: 'Business Info / Performance',
    phase: 'Phase 2 (Gated)',
    accessStatus: 'Gated (0 QPM)',
    scopes: ['https://www.googleapis.com/auth/business.manage'],
    mode: 'Location profiles, insights, and review replies post-approval.',
    quotaNote: 'Default 0 QPM gate until Basic API Access approved (~300 QPM baseline once granted).',
    caveat: 'Requires owning/managing a verified GBP active for 60+ days with an official website.',
  },
  {
    id: 'meta-social',
    name: 'Instagram & Pages Publishing',
    category: 'Social',
    apiVersion: 'Graph API v27.0',
    phase: 'Phase 2 (Gated)',
    accessStatus: 'Review Required',
    scopes: ['pages_manage_posts', 'pages_read_engagement', 'instagram_content_publish'],
    mode: 'Scheduled publishing and engagement analytics.',
    quotaNote: 'Subject to Meta BUC limits and container publishing caps.',
    caveat: 'Requires Meta App Review screencast, live API call within 30 days, and data deletion callback URL.',
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp Business Cloud API',
    category: 'Messaging',
    apiVersion: 'Cloud API (version-pinned)',
    phase: 'Phase 3 (Gated)',
    accessStatus: 'Review Required',
    scopes: ['Embedded Signup / System User'],
    mode: 'Opt-in template outreach and automated lead follow-up.',
    quotaNote: 'Portfolio tiers: 250 → 2k → 10k → 100k → Unlimited unique users / 24h; ~80 MPS baseline.',
    caveat: 'Mandatory explicit opt-in, category segmentation, opt-out handling, and +1 US marketing restrictions.',
  },
];

export interface RbacRow {
  role: RoleName;
  scope: string;
  integrations: string;
  campaigns: string;
  analytics: string;
  crm: string;
  content: string;
  approvals: string;
  admin: string;
}

export const RBAC_MATRIX: RbacRow[] = [
  { role: 'Super Admin', scope: 'Platform (JIT audited)', integrations: 'Health metadata', campaigns: 'None', analytics: 'Ops only', crm: 'No PII', content: 'None', approvals: 'Policy only', admin: 'Tenant lifecycle' },
  { role: 'Agency Owner', scope: 'Single Org / All clients', integrations: 'Connect / Revoke', campaigns: 'View + Approve', analytics: 'Full + White-label', crm: 'Full Org', content: 'Full + Approve', approvals: 'All tiers', admin: 'Billing, Team, Audit' },
  { role: 'Agency Admin', scope: 'Single Org / All clients', integrations: 'Connect / Revoke', campaigns: 'View + Approve', analytics: 'Full + White-label', crm: 'Full Org', content: 'Full + Approve', approvals: 'Write approvals', admin: 'Team & Audit' },
  { role: 'Marketing Manager', scope: 'Assigned clients', integrations: 'View health', campaigns: 'Propose edits', analytics: 'Build + Schedule', crm: 'View + Assign', content: 'Review + Approve', approvals: 'Low-risk', admin: 'Own audit' },
  { role: 'Campaign Manager', scope: 'Assigned clients', integrations: 'View health', campaigns: 'Draft proposals', analytics: 'Build views', crm: 'Counts only', content: 'View', approvals: 'Draft only', admin: 'None' },
  { role: 'Analyst', scope: 'Assigned clients', integrations: 'Freshness only', campaigns: 'Read-only', analytics: 'Full export / CSV', crm: 'Aggregate only', content: 'View', approvals: 'Read-only', admin: 'None' },
  { role: 'Content Manager', scope: 'Assigned clients', integrations: 'Social link status', campaigns: 'None', analytics: 'Content KPIs', crm: 'None', content: 'Create / Edit', approvals: 'Copy drafts', admin: 'None' },
  { role: 'Sales Executive', scope: 'Assigned clients', integrations: 'None', campaigns: 'None', analytics: 'Lead funnel', crm: 'Assigned pipeline', content: 'None', approvals: 'None', admin: 'None' },
  { role: 'Client Admin', scope: 'Single client', integrations: 'Own OAuth opt.', campaigns: 'Read-only', analytics: 'Read + PDF', crm: 'Own client (opt.)', content: 'Approve', approvals: 'Client actions', admin: 'Client viewers' },
  { role: 'Client Viewer', scope: 'Single client', integrations: 'None', campaigns: 'Read summary', analytics: 'Shared PDFs', crm: 'None', content: 'Read-only', approvals: 'Read summaries', admin: 'None' },
];

export const METRIC_GLOSSARY = [
  {
    term: 'Ad Clicks vs. GA4 Sessions',
    rule: 'Never equate these metrics. Ad clicks record outbound interactions (including duplicates/bounces); GA4 sessions rely on page load and user consent.',
  },
  {
    term: 'Cross-Platform Reach',
    rule: 'Never sum Google Ads reach and Meta Ads reach as deduplicated unique people. Always display per-platform non-deduplicated figures.',
  },
  {
    term: 'Platform Conversions vs. CRM Leads',
    rule: 'Platform conversions follow each network’s attribution model and lookback window. CRM leads and Closed-Won revenue represent verified first-party records.',
  },
  {
    term: 'ROAS Source Transparency',
    rule: 'Always state numerator and denominator currency and window — e.g., Platform ROAS (Google Conversion Value ÷ Cost) vs. Blended CRM ROAS (Won Revenue ÷ Total Ad Spend).',
  },
];

export const PLAN_MATRIX = [
  { name: 'Trial', audience: 'Evaluation (14 days)', clients: 'Up to 2', seats: '2', sync: 'Daily', ai: 'Capped starter pack', portal: 'Watermarked', priceNote: 'Free trial — paid pricing TBD' },
  { name: 'Starter', audience: 'Freelancers & SMBs', clients: 'Up to 3', seats: '3', sync: 'Daily', ai: 'Standard monthly quota', portal: 'Basic branded', priceNote: 'Pricing TBD — pending validation' },
  { name: 'Professional', audience: 'Growing teams', clients: 'Up to 10', seats: '8', sync: 'Multi-daily', ai: 'Expanded + PDF summaries', portal: 'Custom logo & colors', priceNote: 'Pricing TBD — pending validation' },
  { name: 'Agency', audience: 'Multi-client agencies', clients: 'Up to 30+', seats: '25', sync: 'Hourly options', ai: 'Pooled org tokens', portal: 'Custom domain', priceNote: 'Pricing TBD — pending validation' },
  { name: 'Enterprise', audience: 'Brands & holdings', clients: 'Custom', seats: 'Custom', sync: 'Custom SLA', ai: 'Vertex AI + ML (Ph 3)', portal: 'Full DPA & CMEK', priceNote: 'Custom contract' },
];

export const AUTOMATION_RULES_CATALOG = [
  { id: 'rule-1', name: 'Budget Pacing Alert', condition: 'Spend exceeds 85% of monthly client budget before day 22', channel: 'In-App + Email', cooldown: '24 hours', enabled: true },
  { id: 'rule-2', name: 'Platform CPA Spike Guard', condition: '7-day CPA rises >25% above prior 28-day baseline (min 20 conversions)', channel: 'In-App + Approvals Draft', cooldown: '48 hours', enabled: true },
  { id: 'rule-3', name: 'OAuth Token Expiry Warning', condition: 'Provider returns invalid_grant or sync fails twice consecutively', channel: 'Admin Email', cooldown: '12 hours', enabled: true },
  { id: 'rule-4', name: 'DPDP Consent Audit Notice', condition: 'Lead added without documented consent source flag', channel: 'In-App Alert', cooldown: 'Immediate', enabled: false },
];

// Clearly marked illustrative DEMO dataset — loaded strictly by explicit user action.
export interface DemoBundle {
  clients: Omit<ClientRecord, 'id' | 'workspaceId' | 'ownerUid'>[];
  campaigns: (Omit<CampaignRecord, 'id' | 'workspaceId' | 'ownerUid' | 'clientId'> & { clientIndex: number })[];
  leads: (Omit<LeadRecord, 'id' | 'workspaceId' | 'ownerUid' | 'clientId'> & { clientIndex: number })[];
  content: (Omit<ContentRecord, 'id' | 'workspaceId' | 'ownerUid' | 'clientId'> & { clientIndex: number })[];
  approvals: (Omit<ApprovalRecord, 'id' | 'workspaceId' | 'ownerUid' | 'clientId'> & { clientIndex: number })[];
}

export const DEMO_SEED_BUNDLE: DemoBundle = {
  clients: [
    {
      name: 'Kaveri Home Goods',
      industry: 'D2C E-Commerce',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      status: 'Active',
      portalEnabled: true,
      monthlyBudget: 450000,
      isDemo: true,
    },
    {
      name: 'Sahyadri Clinics',
      industry: 'Healthcare & Wellness',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      status: 'Active',
      portalEnabled: true,
      monthlyBudget: 280000,
      isDemo: true,
    },
    {
      name: 'Deccan Cloud Systems',
      industry: 'B2B SaaS',
      currency: 'USD',
      timezone: 'Asia/Kolkata',
      status: 'Active',
      portalEnabled: false,
      monthlyBudget: 12000,
      isDemo: true,
    },
  ],
  campaigns: [
    {
      clientIndex: 0,
      provider: 'Google Ads',
      name: 'IN - Search - Brand & Dining Tables [DEMO]',
      objective: 'Sales',
      status: 'Active',
      dailyBudget: 6500,
      spend: 184200,
      impressions: 92400,
      clicks: 7420,
      platformConversions: 186,
      platformConversionValue: 742000,
      ga4Sessions: 6180,
      currency: 'INR',
      attributionWindow: 'Data-driven / 30d click',
      freshness: 'DEMO',
      apiVersion: 'v26',
      isDemo: true,
    },
    {
      clientIndex: 0,
      provider: 'Meta Ads',
      name: 'IN - IG Reels - Festive Living Room [DEMO]',
      objective: 'Conversions',
      status: 'Active',
      dailyBudget: 5200,
      spend: 149500,
      impressions: 418000,
      clicks: 8910,
      platformConversions: 112,
      platformConversionValue: 418000,
      ga4Sessions: 5240,
      currency: 'INR',
      attributionWindow: '7d click / 1d view',
      freshness: 'DEMO',
      apiVersion: 'v27.0',
      isDemo: true,
    },
    {
      clientIndex: 1,
      provider: 'Google Ads',
      name: 'BLR - Search - Dental Appointments [DEMO]',
      objective: 'Lead Generation',
      status: 'Active',
      dailyBudget: 4000,
      spend: 112800,
      impressions: 58300,
      clicks: 3890,
      platformConversions: 148,
      platformConversionValue: 296000,
      ga4Sessions: 3120,
      currency: 'INR',
      attributionWindow: '30d click',
      freshness: 'DEMO',
      apiVersion: 'v26',
      isDemo: true,
    },
    {
      clientIndex: 1,
      provider: 'Meta Ads',
      name: 'BLR - Lead Form - Skin Consultation [DEMO]',
      objective: 'Leads',
      status: 'Paused',
      dailyBudget: 2500,
      spend: 68400,
      impressions: 204000,
      clicks: 4120,
      platformConversions: 94,
      platformConversionValue: 169200,
      ga4Sessions: 2150,
      currency: 'INR',
      attributionWindow: '7d click / 1d view',
      freshness: 'DEMO',
      apiVersion: 'v27.0',
      isDemo: true,
    },
    {
      clientIndex: 2,
      provider: 'Google Ads',
      name: 'Global - Search - SOC Compliance SaaS [DEMO]',
      objective: 'Pipeline Demos',
      status: 'Active',
      dailyBudget: 280,
      spend: 6940,
      impressions: 34200,
      clicks: 1620,
      platformConversions: 42,
      platformConversionValue: 48000,
      ga4Sessions: 1410,
      currency: 'USD',
      attributionWindow: '30d click',
      freshness: 'DEMO',
      apiVersion: 'v26',
      isDemo: true,
    },
  ],
  leads: [
    {
      clientIndex: 0,
      fullName: 'Anil Deshmukh [DEMO]',
      company: 'Indiranagar Studio',
      sourceChannel: 'Google Ads',
      stage: 'Won',
      dealValue: 148000,
      currency: 'INR',
      assigneeName: 'Vikram Nair',
      consentStatus: 'Granted',
      consentSource: 'Website Quote Form v2 (DEMO)',
      notes: 'Bulk teak dining table inquiry closed after showroom visit.',
      isDemo: true,
    },
    {
      clientIndex: 0,
      fullName: 'Neha Kulkarni [DEMO]',
      company: 'Private Buyer',
      sourceChannel: 'Meta Ads',
      stage: 'Proposal',
      dealValue: 64000,
      currency: 'INR',
      assigneeName: 'Vikram Nair',
      consentStatus: 'Granted',
      consentSource: 'IG Lead Form Checkbox (DEMO)',
      notes: 'Requested fabric swatch delivery before payment.',
      isDemo: true,
    },
    {
      clientIndex: 0,
      fullName: 'Siddharth Rao [DEMO]',
      company: 'Oakridge Interiors',
      sourceChannel: 'Organic Search',
      stage: 'Qualified',
      dealValue: 210000,
      currency: 'INR',
      assigneeName: 'Ananya Sen',
      consentStatus: 'Pending',
      consentSource: 'Inbound Email (DEMO)',
      notes: 'Pending explicit marketing opt-in confirmation.',
      isDemo: true,
    },
    {
      clientIndex: 1,
      fullName: 'Priya Menon [DEMO]',
      company: 'Self',
      sourceChannel: 'Google Ads',
      stage: 'Contacted',
      dealValue: 18000,
      currency: 'INR',
      assigneeName: 'Vikram Nair',
      consentStatus: 'Withdrawn',
      consentSource: 'WhatsApp STOP Reply (DEMO)',
      notes: 'Outreach locked — consent withdrawn.',
      isDemo: true,
    },
    {
      clientIndex: 2,
      fullName: 'Hannah Brooks [DEMO]',
      company: 'Northfield FinTech',
      sourceChannel: 'Google Ads',
      stage: 'New',
      dealValue: 9600,
      currency: 'USD',
      assigneeName: 'Rohan Mehta',
      consentStatus: 'Granted',
      consentSource: 'Demo Request Form GDPR Box (DEMO)',
      notes: 'Needs EU residency and DPA confirmation.',
      isDemo: true,
    },
  ],
  content: [
    {
      clientIndex: 0,
      title: 'Solid Oak Dining Craftsmanship Reel [DEMO]',
      channel: 'Instagram',
      scheduledDate: '2026-12-22',
      status: 'In Review',
      caption: 'Hand-finished joinery built for multi-generational gatherings. Sample caption for approval workflow.',
      authorName: 'Ananya Sen',
      isDemo: true,
    },
    {
      clientIndex: 0,
      title: 'Year-End Care Guide Carousel [DEMO]',
      channel: 'Facebook',
      scheduledDate: '2026-12-26',
      status: 'Approved',
      caption: 'Five practical steps to preserve natural timber finishes through winter humidity changes.',
      authorName: 'Ananya Sen',
      isDemo: true,
    },
    {
      clientIndex: 1,
      title: 'Preventive Dental Checkup Guide [DEMO]',
      channel: 'Google Business',
      scheduledDate: '2026-12-24',
      status: 'Draft',
      caption: 'Gated GBP post draft — publishing disabled until Basic API Access is approved.',
      authorName: 'Ananya Sen',
      isDemo: true,
    },
    {
      clientIndex: 2,
      title: 'DPDP Readiness Checklist for SaaS [DEMO]',
      channel: 'LinkedIn',
      scheduledDate: '2026-12-28',
      status: 'Scheduled',
      caption: 'Preparing consent ledgers and 72-hour breach procedures ahead of May 2027 enforcement.',
      authorName: 'Rohan Mehta',
      isDemo: true,
    },
  ],
  approvals: [
    {
      clientIndex: 0,
      type: 'Budget Shift',
      title: 'Reallocate 15% daily budget from Reels to Search [DEMO]',
      targetName: 'IN - Search - Brand & Dining Tables [DEMO]',
      beforeSummary: 'Google Ads daily budget: INR 6,500 · Meta Reels: INR 5,200',
      afterSummary: 'Google Ads daily budget: INR 7,475 · Meta Reels: INR 4,225',
      evidenceNote: 'DEMO snapshot shows lower cost per platform conversion on Search (30d click) vs. Reels (7d click / 1d view).',
      caveat: 'Different attribution windows apply. Review CRM-confirmed Won deals before approving.',
      status: 'Pending',
      requestedBy: 'Rohan Mehta (Campaign Manager)',
      isDemo: true,
    },
    {
      clientIndex: 1,
      type: 'Campaign Change',
      title: 'Keep Skin Consultation Lead Form paused pending opt-in update [DEMO]',
      targetName: 'BLR - Lead Form - Skin Consultation [DEMO]',
      beforeSummary: 'Status: Paused · Consent disclosure missing itemized category checkbox',
      afterSummary: 'Status: Remains Paused until legal copy is updated',
      evidenceNote: 'One sample lead recorded Withdrawn consent during follow-up.',
      caveat: 'No automatic API write is executed in MVP — manual checklist after approval.',
      status: 'Pending',
      requestedBy: 'Meera Iyer (Agency Owner)',
      isDemo: true,
    },
  ],
};
