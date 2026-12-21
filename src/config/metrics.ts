import type { SupportedCurrency } from '../types/app';

export type MetricId =
  | 'spend'
  | 'impressions'
  | 'reachGoogle'
  | 'reachMeta'
  | 'allClicks'
  | 'linkClicks'
  | 'ctr'
  | 'cpc'
  | 'platformConversions'
  | 'crmLeads'
  | 'cpa'
  | 'cpl'
  | 'roas'
  | 'sessions'
  | 'activeUsers'
  | 'engagementRate'
  | 'webConversions';

export interface MetricDefinition {
  id: MetricId;
  name: string;
  shortName: string;
  formula: string;
  definition: string;
  source: string;
  unit: 'currency' | 'number' | 'percent' | 'ratio';
  caveats: string;
  requiresCostPermission?: boolean;
  group: 'Paid Media' | 'Web Analytics (GA4)' | 'CRM Outcomes';
}

export const METRIC_REGISTRY: Record<MetricId, MetricDefinition> = {
  spend: {
    id: 'spend',
    name: 'Ad Spend',
    shortName: 'Spend',
    formula: 'Sum of billed media cost per platform in client currency',
    definition: 'Gross advertising spend reported by Google Ads and/or Meta Ads for the selected date range.',
    source: 'Google Ads / Meta Ads (DEMO)',
    unit: 'currency',
    caveats: 'Excludes agency retainer fees and platform taxes (GST/VAT). Intraday spend may settle with slight lag.',
    requiresCostPermission: true,
    group: 'Paid Media',
  },
  impressions: {
    id: 'impressions',
    name: 'Impressions',
    shortName: 'Impressions',
    formula: 'Total count of ad serves rendered on screen',
    definition: 'Number of times ads were displayed across Google Ads or Meta Ads inventory.',
    source: 'Google Ads / Meta Ads (DEMO)',
    unit: 'number',
    caveats: 'An impression is not a unique person; one user may see the same ad multiple times.',
    group: 'Paid Media',
  },
  reachGoogle: {
    id: 'reachGoogle',
    name: 'Reach (Google Ads)',
    shortName: 'Google Reach',
    formula: 'Provider-estimated unique cookies/accounts on Google inventory',
    definition: 'Estimated unique users reached exclusively inside Google Ads during the selected period.',
    source: 'Google Ads (DEMO)',
    unit: 'number',
    caveats: 'NEVER sum Google Reach with Meta Reach as deduplicated unique people. Scoped strictly to Google Ads.',
    group: 'Paid Media',
  },
  reachMeta: {
    id: 'reachMeta',
    name: 'Reach (Meta Ads)',
    shortName: 'Meta Reach',
    formula: 'Provider-estimated unique Accounts Center profiles on Meta',
    definition: 'Estimated unique accounts reached exclusively inside Meta Ads for the selected period.',
    source: 'Meta Ads (DEMO)',
    unit: 'number',
    caveats: 'NEVER sum Meta Reach with Google Reach or across separate campaigns as deduplicated unique people.',
    group: 'Paid Media',
  },
  allClicks: {
    id: 'allClicks',
    name: 'All Clicks (Platform)',
    shortName: 'All Clicks',
    formula: 'Count of any interaction click on an ad unit',
    definition: 'Includes headline clicks, reactions, profile taps, read-more expands, and outbound clicks.',
    source: 'Google Ads / Meta Ads (DEMO)',
    unit: 'number',
    caveats: 'Kept strictly separate from Link Clicks and GA4 Sessions. Do not equate with website visits.',
    group: 'Paid Media',
  },
  linkClicks: {
    id: 'linkClicks',
    name: 'Link Clicks (Outbound)',
    shortName: 'Link Clicks',
    formula: 'Clicks directing users to a destination URL or form',
    definition: 'Subset of ad clicks intended to navigate to a landing page or lead form.',
    source: 'Google Ads / Meta Ads (DEMO)',
    unit: 'number',
    caveats: 'Still differs from GA4 Sessions due to ad blockers, drop-offs before page load, and repeat clicks.',
    group: 'Paid Media',
  },
  ctr: {
    id: 'ctr',
    name: 'Click-Through Rate (CTR)',
    shortName: 'CTR',
    formula: '(Link Clicks ÷ Impressions) × 100',
    definition: 'Share of ad impressions that generated an outbound link click.',
    source: 'Computed from Google / Meta Ads (DEMO)',
    unit: 'percent',
    caveats: 'Reported using Link Clicks rather than All Clicks to avoid inflating engagement on social feeds.',
    group: 'Paid Media',
  },
  cpc: {
    id: 'cpc',
    name: 'Cost Per Link Click (CPC)',
    shortName: 'CPC',
    formula: 'Ad Spend ÷ Link Clicks',
    definition: 'Average media cost paid for each outbound link click.',
    source: 'Computed from Google / Meta Ads (DEMO)',
    unit: 'currency',
    caveats: 'Undefined when Link Clicks equal 0. Always interpret alongside lead quality and conversion rate.',
    requiresCostPermission: true,
    group: 'Paid Media',
  },
  platformConversions: {
    id: 'platformConversions',
    name: 'Platform Conversions',
    shortName: 'Platform Conv.',
    formula: 'Attributed conversion events reported by each ad network',
    definition: 'Conversions claimed by Google Ads (30d click data-driven) or Meta Ads (7d click / 1d view).',
    source: 'Google Ads / Meta Ads (DEMO)',
    unit: 'number',
    caveats: 'Distinct from CRM-confirmed leads. Cross-channel attribution windows can double-count the same customer.',
    group: 'Paid Media',
  },
  crmLeads: {
    id: 'crmLeads',
    name: 'CRM-Confirmed Leads',
    shortName: 'CRM Leads',
    formula: 'Deduplicated first-party inquiries logged in CRM',
    definition: 'Unique prospective customers verified inside DigiManagePro CRM for the selected date range.',
    source: 'DigiManagePro CRM (DEMO)',
    unit: 'number',
    caveats: 'Kept strictly separate from ad-platform reported conversions. Excludes spam and duplicate imports.',
    group: 'CRM Outcomes',
  },
  cpa: {
    id: 'cpa',
    name: 'Cost Per Platform Conversion (CPA)',
    shortName: 'CPA',
    formula: 'Ad Spend ÷ Platform Conversions',
    definition: 'Average media cost per ad-network attributed conversion event.',
    source: 'Computed from Google / Meta Ads (DEMO)',
    unit: 'currency',
    caveats: 'Subject to conversion lag (typically 3–7 days) and platform attribution rules.',
    requiresCostPermission: true,
    group: 'Paid Media',
  },
  cpl: {
    id: 'cpl',
    name: 'Cost Per CRM Lead (CPL)',
    shortName: 'CPL (CRM)',
    formula: 'Ad Spend ÷ CRM-Confirmed Leads',
    definition: 'Blended media cost per deduplicated lead verified in the CRM.',
    source: 'Ad Spend ÷ CRM Leads (DEMO)',
    unit: 'currency',
    caveats: 'Compare carefully with platform CPA; CPL reflects deduplicated first-party truth.',
    requiresCostPermission: true,
    group: 'CRM Outcomes',
  },
  roas: {
    id: 'roas',
    name: 'Return on Ad Spend (ROAS)',
    shortName: 'ROAS',
    formula: 'Platform Conversion Value ÷ Ad Spend',
    definition: 'Gross platform-attributed conversion value returned for each unit of ad media spend.',
    source: 'Google Ads / Meta Ads (DEMO)',
    unit: 'ratio',
    caveats: 'Based on ad-platform reported value — NOT net profit or CRM-confirmed closed-won revenue.',
    requiresCostPermission: true,
    group: 'Paid Media',
  },
  sessions: {
    id: 'sessions',
    name: 'Sessions (GA4)',
    shortName: 'GA4 Sessions',
    formula: 'Unique GA4 session_start events in property timezone',
    definition: 'Total website sessions recorded by Google Analytics 4 after a user lands on the site.',
    source: 'GA4 Data API (DEMO)',
    unit: 'number',
    caveats: 'Sessions are NOT Ad Clicks. Typical 24–48h processing lag; may include sampling or Google Signals thresholds.',
    group: 'Web Analytics (GA4)',
  },
  activeUsers: {
    id: 'activeUsers',
    name: 'Active Users (GA4)',
    shortName: 'Active Users',
    formula: 'Distinct GA4 users with an engaged session or first_visit',
    definition: 'Number of distinct active visitors tracked by GA4 on the client website.',
    source: 'GA4 Data API (DEMO)',
    unit: 'number',
    caveats: 'Cross-device identity depends on consent mode and browser cookie persistence.',
    group: 'Web Analytics (GA4)',
  },
  engagementRate: {
    id: 'engagementRate',
    name: 'Engagement Rate (GA4)',
    shortName: 'Engagement Rate',
    formula: '(Engaged Sessions ÷ Total Sessions) × 100',
    definition: 'Percentage of sessions lasting >10s, with a key event, or ≥2 page/screen views.',
    source: 'GA4 Data API (DEMO)',
    unit: 'percent',
    caveats: 'GA4 engagement rate replaces legacy bounce rate definitions.',
    group: 'Web Analytics (GA4)',
  },
  webConversions: {
    id: 'webConversions',
    name: 'Web Key Events (GA4)',
    shortName: 'GA4 Key Events',
    formula: 'On-site events marked as key events in GA4',
    definition: 'Website conversion actions (e.g., form_submit, purchase) measured directly in GA4.',
    source: 'GA4 Data API (DEMO)',
    unit: 'number',
    caveats: 'Separate from Google/Meta platform conversions and deduplicated CRM leads.',
    group: 'Web Analytics (GA4)',
  },
};

export const METRIC_LIST: MetricDefinition[] = Object.values(METRIC_REGISTRY);

export function formatMetricValue(
  metricId: MetricId,
  value: number,
  currency: SupportedCurrency
): string {
  const def = METRIC_REGISTRY[metricId];
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  if (def.unit === 'currency') {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: value < 100 ? 1 : 0,
    }).format(value);
  }
  if (def.unit === 'percent') {
    return `${value.toFixed(2)}%`;
  }
  if (def.unit === 'ratio') {
    return `${value.toFixed(2)}x`;
  }
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(Math.round(value));
}
