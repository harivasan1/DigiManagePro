import type {
  AiInsightCard,
  ApprovalItem,
  AuditLogEntry,
  AutomationRule,
  BillingInvoice,
  ConsentRecord,
  ContentPost,
  ContentStatus,
  CopilotChatMessage,
  CrmLead,
  IntegrationItem,
  IntegrationProviderId,
  LeadStage,
  PlanDefinition,
  PlatformVsCrmSummary,
  PrivacyRequest,
  ReportTemplate,
  RetentionSettings,
  ScheduledReport,
  UsageMeter,
  WhiteLabelSettings,
} from '../types/stage4';
import {
  createAutomationRuleInFirestore,
  createPrivacyRequestInFirestore,
  createScheduledReportInFirestore,
  decideAiInsightInFirestore,
  decideApprovalInBackend,
  getOrgSettingDoc,
  listOrgDocs,
  resolveVerifiedOrgId,
  saveRetentionSettingInFirestore,
  saveWhiteLabelSettingInFirestore,
  toggleAutomationRuleInFirestore,
  updateContentStatusInFirestore,
  updateIntegrationMetadataInFirestore,
  updateLeadStageInFirestore,
} from './firestoreRepo';
import { formatMoney } from './demoDataService';
import {
  fetchAgencyOverview,
  fetchCampaigns,
  fetchClientDashboard,
  fetchGa4Analytics,
} from './metricsService';

/**
 * Swappable Stage 5 data service layer.
 * Uses Firestore (organizations/{orgId}/...) when signed into a verified workspace.
 * Falls back cleanly to clearly labeled DEMO fixtures if an org has no records yet.
 * Metrics remain DEMO DATA. Client SDK NEVER writes directly to auditLogs.
 */

const delay = (ms = 120) => new Promise((resolve) => setTimeout(resolve, ms));

const STORAGE_KEYS = {
  integrations: 'dmp_s4_integrations_v1',
  leads: 'dmp_s4_leads_v1',
  content: 'dmp_s4_content_v1',
  insights: 'dmp_s4_ai_insights_v1',
  approvals: 'dmp_s4_approvals_v1',
  automations: 'dmp_s4_automations_v1',
  schedules: 'dmp_s4_schedules_v1',
  whiteLabel: 'dmp_s4_whitelabel_v1',
  audit: 'dmp_s4_audit_v1',
  privacyRequests: 'dmp_s4_privacy_requests_v1',
  retention: 'dmp_s4_retention_v1',
};

function readStore<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStore<T>(key: string, value: T) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota failures in demo preview
  }
}

// ---------------------------------------------------------------------------
// Seed data
// ---------------------------------------------------------------------------

const INITIAL_INTEGRATIONS: IntegrationItem[] = [
  {
    id: 'google_ads',
    name: 'Google Ads',
    vendor: 'Google',
    category: 'Paid Search & PMax',
    status: 'connected',
    accountLabel: 'MCC 482-910-3341 (3 child accounts)',
    scopesRequested: ['https://www.googleapis.com/auth/adwords'],
    lastSync: '14 mins ago',
    tokenHealth: 'Healthy',
    syncFrequency: 'Every 6 hours',
    apiVersion: 'v26',
    accessTier: 'Explorer',
    dataMode: 'demo',
    featureFlagEnabled: false,
    quotaSummary: 'Cloud project tier: Explorer (no developer token post-9 Sep 2026)',
    isDemoAdapter: true,
  },
  {
    id: 'meta_ads',
    name: 'Meta Ads',
    vendor: 'Meta',
    category: 'Paid Social (FB & IG)',
    status: 'error_expired',
    accountLabel: 'act_291044810 (Kaveri Botanics)',
    scopesRequested: ['ads_read'],
    lastSync: '18 hours ago',
    tokenHealth: 'Expired',
    syncFrequency: 'Every 6 hours (async Insights)',
    apiVersion: 'v27.0',
    accessTier: 'Limited access',
    dataMode: 'demo',
    featureFlagEnabled: false,
    lastErrorCode: 'LIMITED_ACCESS',
    quotaSummary: 'Limited access until Meta App Review & Full Access pass',
    errorTitle: 'Token expired · Limited access tier',
    errorDetail: 'Meta rotated the long-lived token for this ad account. Additionally, Marketing API Full Access is not yet granted so syncs remain restricted. Cached DEMO insights stay readable.',
    nextStep: 'Complete Meta App Review and Business Verification, then reauthorize via OAuth PKCE.',
    isDemoAdapter: true,
  },
  {
    id: 'ga4',
    name: 'Google Analytics 4',
    vendor: 'Google',
    category: 'Web & App Analytics',
    status: 'connected',
    accountLabel: 'Property 384910221 (kaveribotanics.example)',
    scopesRequested: ['https://www.googleapis.com/auth/analytics.readonly'],
    lastSync: '42 mins ago',
    tokenHealth: 'Expiring soon',
    syncFrequency: 'Daily (24–48h attribution lag)',
    apiVersion: 'v1beta',
    accessTier: 'Read-only (Standard)',
    dataMode: 'demo',
    featureFlagEnabled: false,
    quotaSummary: '199,876 / 200,000 daily tokens remaining · 9 concurrent (DEMO)',
    isDemoAdapter: true,
  },
  {
    id: 'search_console',
    name: 'Google Search Console',
    vendor: 'Google',
    category: 'Organic Search & SEO',
    status: 'error_revoked',
    accountLabel: 'sc-domain:deccanfit.example',
    scopesRequested: ['https://www.googleapis.com/auth/webmasters.readonly'],
    lastSync: '3 days ago',
    tokenHealth: 'Revoked',
    syncFrequency: 'Daily',
    apiVersion: 'v1',
    accessTier: 'Approval required',
    dataMode: 'demo',
    featureFlagEnabled: false,
    lastErrorCode: 'ACCESS_REVOKED',
    errorTitle: 'Access was revoked by the account owner',
    errorDetail: 'The Google account owner removed DigiManagePro access in Google Security Settings. Historical SEO queries remain available until retention expires.',
    nextStep: 'Ask the brand owner to approve read-only Search Console access again.',
    isDemoAdapter: true,
  },
  {
    id: 'business_profile',
    name: 'Google Business Profile',
    vendor: 'Google',
    category: 'Local Listings & Reviews',
    status: 'error_quota',
    approvalRequired: true,
    approvalNote: 'Google Business Profile API access requires separate provider review and approval before live tenant connections can be enabled.',
    accountLabel: 'Not yet approved for live access',
    scopesRequested: ['https://www.googleapis.com/auth/business.manage'],
    lastSync: 'Never synced (gated)',
    tokenHealth: 'Quota hit',
    syncFrequency: 'On approval',
    apiVersion: 'v1',
    accessTier: 'Approval required',
    dataMode: 'demo',
    featureFlagEnabled: false,
    lastErrorCode: 'APPROVAL_REQUIRED',
    errorTitle: 'API approval / quota limit reached',
    errorDetail: 'This connector is currently in approval-required demo mode. Requests to Google Business Profile are capped at 0 live queries per minute until provider review passes.',
    nextStep: 'Review docs/LAUNCH_APPROVALS.md before enabling live OAuth.',
    isDemoAdapter: true,
  },
];

const INITIAL_LEADS: CrmLead[] = [
  {
    id: 'lead_101',
    name: 'Meghna Iyer',
    company: 'AyurGlow Retail',
    email: 'meghna@ayurglow.example',
    phone: '+91 98200 11204',
    clientId: 'cli_kaveri',
    clientName: 'Kaveri Botanics',
    stage: 'Qualified',
    priority: 'High',
    owner: 'Arjun Nair',
    dueDate: '2026-12-20',
    estimatedValueInr: 185000,
    utmSource: 'google',
    utmCampaign: 'kb_search_brand_q4',
    utmMedium: 'cpc',
    channel: 'Google Ads',
    consentStatus: 'Granted',
    consentUpdatedAt: '2026-12-16 11:20 IST',
    activities: [
      { id: 'act_1', timestamp: '2026-12-17 15:40', actor: 'Arjun Nair', summary: 'Discovery call completed — requested festive bundle quote.', type: 'call' },
      { id: 'act_2', timestamp: '2026-12-16 11:20', actor: 'System (DEMO)', summary: 'DPDP marketing consent recorded via web form checkbox.', type: 'consent' },
    ],
  },
  {
    id: 'lead_102',
    name: 'Raghav Sethi',
    company: 'Pulse Gym Chain',
    email: 'raghav@pulsegym.example',
    phone: '+91 98111 44092',
    clientId: 'cli_deccan',
    clientName: 'Deccan Fit Studio',
    stage: 'New',
    priority: 'High',
    owner: 'Arjun Nair',
    dueDate: '2026-12-19',
    estimatedValueInr: 240000,
    utmSource: 'meta',
    utmCampaign: 'df_reels_leadgen_dec',
    utmMedium: 'paid_social',
    channel: 'Meta Ads',
    consentStatus: 'Granted',
    consentUpdatedAt: '2026-12-18 09:05 IST',
    duplicateOfId: 'lead_105',
    duplicateReason: 'Matches phone suffix and company domain with lead_105 (Raghav S.). Review before calling.',
    activities: [
      { id: 'act_3', timestamp: '2026-12-18 09:05', actor: 'Meta Lead Form (DEMO)', summary: 'Lead submitted from Instagram Reels campaign.', type: 'note' },
    ],
  },
  {
    id: 'lead_103',
    name: 'Tanya Verma',
    company: 'NorthStar Exports',
    email: 'tanya@northstarexports.example',
    phone: '+91 99001 77421',
    clientId: 'cli_veranda',
    clientName: 'Veranda Homes',
    stage: 'Contacted',
    priority: 'Medium',
    owner: 'Divya Krishnan',
    dueDate: '2026-12-22',
    estimatedValueInr: 420000,
    utmSource: 'google',
    utmCampaign: 'vh_pmax_luxury_blr',
    utmMedium: 'cpc',
    channel: 'Google Ads',
    consentStatus: 'Pending',
    consentUpdatedAt: '2026-12-17 17:12 IST',
    activities: [
      { id: 'act_4', timestamp: '2026-12-17 18:00', actor: 'Divya Krishnan', summary: 'Sent intro deck; awaiting explicit WhatsApp follow-up opt-in.', type: 'email' },
    ],
  },
  {
    id: 'lead_104',
    name: 'Karan Malhotra',
    company: 'UrbanNest Interiors',
    email: 'karan@urbannest.example',
    phone: '+91 98450 22910',
    clientId: 'cli_veranda',
    clientName: 'Veranda Homes',
    stage: 'Proposal',
    priority: 'High',
    owner: 'Divya Krishnan',
    dueDate: '2026-12-21',
    estimatedValueInr: 680000,
    utmSource: 'meta',
    utmCampaign: 'vh_carousel_showroom',
    utmMedium: 'paid_social',
    channel: 'Meta Ads',
    consentStatus: 'Granted',
    consentUpdatedAt: '2026-12-12 10:15 IST',
    activities: [
      { id: 'act_5', timestamp: '2026-12-15 14:25', actor: 'Divya Krishnan', summary: 'Proposal shared with pricing schedule and Q1 timeline.', type: 'email' },
      { id: 'act_6', timestamp: '2026-12-13 11:00', actor: 'Divya Krishnan', summary: 'Moved stage from Contacted to Qualified.', type: 'stage' },
    ],
  },
  {
    id: 'lead_105',
    name: 'Raghav S.',
    company: 'Pulse Gym Chain',
    email: 'r.sethi@pulsegym.example',
    phone: '+91 98111 44092',
    clientId: 'cli_deccan',
    clientName: 'Deccan Fit Studio',
    stage: 'Contacted',
    priority: 'Low',
    owner: 'Arjun Nair',
    dueDate: '2026-12-24',
    estimatedValueInr: 120000,
    utmSource: 'google',
    utmCampaign: 'df_nonbrand_fitness',
    utmMedium: 'organic',
    channel: 'Organic',
    consentStatus: 'Withdrawn',
    consentUpdatedAt: '2026-12-17 08:30 IST',
    activities: [
      { id: 'act_7', timestamp: '2026-12-17 08:30', actor: 'Privacy Center', summary: 'Outreach blocked — contact withdrew promotional consent.', type: 'consent' },
    ],
  },
  {
    id: 'lead_106',
    name: 'Sonal Deshpande',
    company: 'Lotus Diagnostics',
    email: 'sonal@lotusdiag.example',
    phone: '+91 97655 31802',
    clientId: 'cli_kaveri',
    clientName: 'Kaveri Botanics',
    stage: 'Won',
    priority: 'Medium',
    owner: 'Arjun Nair',
    dueDate: '2026-12-10',
    estimatedValueInr: 310000,
    utmSource: 'referral',
    utmCampaign: 'partner_health_q4',
    utmMedium: 'referral',
    channel: 'Referral',
    consentStatus: 'Granted',
    consentUpdatedAt: '2026-12-01 13:00 IST',
    activities: [
      { id: 'act_8', timestamp: '2026-12-10 16:40', actor: 'Arjun Nair', summary: 'Signed Q1 retainer — marked Won.', type: 'stage' },
    ],
  },
];

const INITIAL_CONTENT: ContentPost[] = [
  {
    id: 'cnt_01',
    title: 'Winter Botanical Hydration Carousel',
    clientId: 'cli_kaveri',
    clientName: 'Kaveri Botanics',
    platform: 'Instagram',
    publishSupport: 'Direct API (when approved)',
    scheduledDate: '2026-12-19',
    scheduledTime: '11:30',
    status: 'Approved',
    assignee: 'Neha Kapoor',
    caption: 'Cold mornings call for gentle barrier support. Swipe for our 3-step botanical routine.',
    reviewerNote: 'Approved by Priya Kulkarni — keep disclaimer on slide 4.',
    updatedAt: '2 hours ago',
  },
  {
    id: 'cnt_02',
    title: '2027 Strength Mobility Workshop Reel',
    clientId: 'cli_deccan',
    clientName: 'Deccan Fit Studio',
    platform: 'YouTube Shorts',
    publishSupport: 'Draft / manual handoff',
    scheduledDate: '2026-12-20',
    scheduledTime: '18:00',
    status: 'In Review',
    assignee: 'Neha Kapoor',
    caption: 'Two 20-minute sessions a week can change how your joints feel. Book a trial slot.',
    updatedAt: '4 hours ago',
  },
  {
    id: 'cnt_03',
    title: 'Showroom Walk-Through Case Study',
    clientId: 'cli_veranda',
    clientName: 'Veranda Homes',
    platform: 'LinkedIn',
    publishSupport: 'Direct API (when approved)',
    scheduledDate: '2026-12-22',
    scheduledTime: '10:00',
    status: 'Scheduled',
    assignee: 'Divya Krishnan',
    caption: 'How daylight-first layouts cut cooling loads by 18% across three Bengaluru residences.',
    updatedAt: 'Yesterday',
  },
  {
    id: 'cnt_04',
    title: 'Year-End Festive Hours Announcement',
    clientId: 'cli_kaveri',
    clientName: 'Kaveri Botanics',
    platform: 'GBP Post',
    publishSupport: 'Gated (approval required)',
    scheduledDate: '2026-12-24',
    scheduledTime: '09:00',
    status: 'Draft',
    assignee: 'Neha Kapoor',
    caption: 'Updated holiday pickup timings across our Indiranagar and Bandra studios.',
    updatedAt: 'Today',
  },
  {
    id: 'cnt_05',
    title: 'Member Transformation Story (Q4)',
    clientId: 'cli_deccan',
    clientName: 'Deccan Fit Studio',
    platform: 'Facebook',
    publishSupport: 'Direct API (when approved)',
    scheduledDate: '2026-12-26',
    scheduledTime: '17:30',
    status: 'In Review',
    assignee: 'Neha Kapoor',
    caption: 'Consistency beats intensity — read how Rohit built a sustainable morning routine.',
    updatedAt: '1 day ago',
  },
  {
    id: 'cnt_06',
    title: 'Minimalist Teak Dining Edit',
    clientId: 'cli_veranda',
    clientName: 'Veranda Homes',
    platform: 'Instagram',
    publishSupport: 'Direct API (when approved)',
    scheduledDate: '2026-12-28',
    scheduledTime: '12:00',
    status: 'Draft',
    assignee: 'Divya Krishnan',
    caption: 'Hand-finished sustainably sourced teak built for decade-long dining memories.',
    updatedAt: 'Yesterday',
  },
];

const INITIAL_INSIGHTS: AiInsightCard[] = [
  {
    id: 'ins_01',
    title: 'Verve Health pacing high while ROAS lags portfolio average',
    clientName: 'Verve Health Clinics',
    summary: 'Paid search and preventive checkup reels consumed most of the period allocation with lower conversion efficiency and partial GA4 coverage. Review broad-match terms before releasing more spend.',
    evidence: [
      'Pacing near critical band across the 30-day window (2026-11-19 to 2026-12-18).',
      'Last 3 days of Google Ads diagnostics rows are marked Partial.',
      'CRM-confirmed leads are tracked separately from ad-platform reported conversions.',
    ],
    dateRange: '2026-11-19 to 2026-12-18 (IST)',
    caveats: 'GA4 data has a standard 24–48h lag and partial diagnostics events on recent days.',
    confidence: 'Medium',
    suggestedAction: 'Queue a pause review for Diagnostics Broad Match inside Approvals Inbox.',
    status: 'Pending Review',
    generatedAt: 'Today, 08:45 IST',
  },
  {
    id: 'ins_02',
    title: 'Kaveri Botanics & Monsoon Coffee lead ROAS across 8 clients',
    clientName: 'Kaveri Botanics',
    summary: 'Brand search and Advantage+ retargeting continue to outperform prospecting across INR and GBP accounts. Consider shifting incremental budget only after human approval.',
    evidence: [
      'Google Brand & High Intent leads return efficiency over Meta prospecting.',
      'Monsoon Coffee Roasters (GBP) maintains highest engagement rate across GA4 web traffic.',
      'Reminder: Ad clicks and GA4 sessions are measured separately and never equated.',
    ],
    dateRange: '2026-11-19 to 2026-12-18 (UTC/IST)',
    caveats: 'Meta Ads remains in Limited access DEMO tier; last day of Meta data is Delayed.',
    confidence: 'High',
    suggestedAction: 'Draft reallocation proposal for Approvals Inbox review; keep live caps unchanged.',
    status: 'Pending Review',
    generatedAt: 'Today, 09:20 IST',
  },
  {
    id: 'ins_03',
    title: 'Northstar Mobility shows 1 missing Meta day in window',
    clientName: 'Northstar Mobility',
    summary: 'One daily Meta Lead Gen snapshot is missing and recent two days are delayed. Gaps are preserved explicitly rather than zero-filled so CPL trends are not artificially skewed.',
    evidence: [
      'Missing day: 2026-12-14 on Meta Ads (preserved as null gap).',
      'Delayed sync on 2026-12-17 and 2026-12-18 pending async backfill.',
    ],
    dateRange: '2026-11-19 to 2026-12-18 (EST)',
    caveats: 'Do not interpret the missing day as zero spend or zero lead demand.',
    confidence: 'High',
    suggestedAction: 'Wait for connector backfill before exporting final monthly CPL summary.',
    status: 'Pending Review',
    generatedAt: 'Yesterday, 17:10 EST',
  },
  {
    id: 'ins_04',
    title: 'Veranda Homes CRM flags 2 duplicate leads from overlapping forms',
    clientName: 'Veranda Homes',
    summary: 'Phone-suffix matching detected overlapping submissions across Meta Lead Forms and manual imports. Deduplicating before reporting prevents inflating CRM-confirmed leads.',
    evidence: [
      '2 potential duplicates flagged inside the Lead CRM workspace.',
      '1 matching record has Withdrawn consent and must remain blocked from outreach.',
    ],
    dateRange: '2026-12-10 to 2026-12-18 (IST)',
    caveats: 'Heuristic phone/domain match only. Verify identity manually before merging records.',
    confidence: 'High',
    suggestedAction: 'Flag records for Sales Executive verification.',
    status: 'Approved',
    decisionReason: 'Confirmed helpful — routed to Sales Exec queue.',
    generatedAt: '2 days ago',
  },
];

const INITIAL_APPROVALS: ApprovalItem[] = [
  {
    id: 'apr_201',
    type: 'Budget Change',
    title: 'Reallocate ₹18,000/mo from Meta Broad to Retargeting',
    clientName: 'Kaveri Botanics',
    requester: 'Rohan Mehta',
    requesterRole: 'Campaign Manager',
    requestedAt: '2026-12-18 10:15 IST',
    riskLevel: 'High',
    status: 'Pending',
    beforeSummary: {
      'Meta Broad Ad Set': '₹80,000 / mo',
      'Meta Retargeting': '₹32,000 / mo',
      'Total Client Budget': '₹112,000 / mo',
    },
    afterSummary: {
      'Meta Broad Ad Set': '₹62,000 / mo (-₹18,000)',
      'Meta Retargeting': '₹50,000 / mo (+₹18,000)',
      'Total Client Budget': '₹112,000 / mo (unchanged)',
    },
    rationale: 'Broad ad set CPL rose 22% over 14 days while retargeting maintains stable CRM qualification.',
  },
  {
    id: 'apr_202',
    type: 'Campaign Pause',
    title: 'Pause legacy "Generic Gym Near Me" broad match campaign',
    clientName: 'Deccan Fit Studio',
    requester: 'Rohan Mehta',
    requesterRole: 'Campaign Manager',
    requestedAt: '2026-12-18 09:20 IST',
    riskLevel: 'Medium',
    status: 'Pending',
    beforeSummary: {
      Status: 'Active',
      'Avg. 7-day Spend': '₹4,200 / day',
      'CRM Confirmed Leads': '1 lead (7d)',
    },
    afterSummary: {
      Status: 'Paused',
      'Avg. 7-day Spend': '₹0 / day',
      'CRM Confirmed Leads': 'Redirects budget to exact-match',
    },
    rationale: 'High spend with low CRM-confirmed lead quality. Will review after mobile landing form fix.',
  },
  {
    id: 'apr_203',
    type: 'Report Send',
    title: 'Send December Mid-Month Executive PDF to client stakeholders',
    clientName: 'Veranda Homes',
    requester: 'Divya Krishnan',
    requesterRole: 'Marketing Manager',
    requestedAt: '2026-12-17 18:05 IST',
    riskLevel: 'Low',
    status: 'Pending',
    beforeSummary: {
      Delivery: 'Draft PDF preview only',
      Recipients: '0 sent',
      'Data Caveat': 'GA4 lag footnote included',
    },
    afterSummary: {
      Delivery: 'Queued email dispatch (DEMO)',
      Recipients: 'priya@kaveribotanics.example, ops@verandahomes.example',
      'Data Caveat': 'Freshness & attribution disclaimers locked',
    },
    rationale: 'All numbers verified against the metric registry; includes non-equivalence disclaimers.',
  },
];

const INITIAL_AUTOMATIONS: AutomationRule[] = [
  {
    id: 'aut_01',
    name: 'Client Monthly Budget Pacing > 90%',
    clientScope: 'All Active Clients',
    metric: 'Budget Pacing %',
    condition: 'exceeds',
    threshold: '90%',
    channel: 'In-App',
    recipient: 'Agency Owner & Campaign Manager',
    actionKind: 'Notification',
    enabled: true,
    lastTriggered: '2 days ago',
    requiresApproval: false,
  },
  {
    id: 'aut_02',
    name: 'Meta Token Expiry Warning',
    clientScope: 'All Connected Accounts',
    metric: 'Token Health Age',
    condition: 'is delayed more than',
    threshold: '12 hours',
    channel: 'Email',
    recipient: 'Agency Admin',
    actionKind: 'Notification',
    enabled: true,
    lastTriggered: '18 hours ago',
    requiresApproval: false,
  },
  {
    id: 'aut_03',
    name: 'CPA Spike — Draft Budget Reallocation',
    clientScope: 'Kaveri Botanics',
    metric: 'CPA / CPL',
    condition: 'increases by %',
    threshold: '20% (vs 14d avg)',
    channel: 'In-App',
    recipient: 'Marketing Manager',
    actionKind: 'Recommendation',
    enabled: true,
    lastTriggered: 'Today, 08:45 IST',
    requiresApproval: false,
  },
  {
    id: 'aut_04',
    name: 'Pause Zero-Conversion Ad Set after ₹15,000 spend',
    clientScope: 'Deccan Fit Studio',
    metric: 'Spend with 0 CRM leads',
    condition: 'exceeds',
    threshold: '₹15,000',
    channel: 'In-App',
    recipient: 'Approvals Inbox',
    actionKind: 'Execution (requires approval)',
    enabled: true,
    lastTriggered: 'Never triggered',
    requiresApproval: true,
  },
];

const REPORT_TEMPLATES: ReportTemplate[] = [
  {
    id: 'tpl_exec',
    name: 'Executive Monthly Summary',
    category: 'Executive',
    description: 'High-level pacing, KPI deltas, CRM-confirmed leads, and plain-language highlights.',
    sections: ['Spend vs Budget', 'Google vs Meta Breakdown', 'GA4 Overview (non-click note)', 'CRM Confirmed Leads', 'Next-Month Priorities'],
    lastGenerated: '2026-12-15',
  },
  {
    id: 'tpl_paid',
    name: 'Paid Acquisition Deep Dive',
    category: 'Paid Ads',
    description: 'Campaign and ad-set comparison with scoped Reach and separated Link vs All clicks.',
    sections: ['Google Ads Table', 'Meta Ads Table', 'Scoped Reach Disclaimer', 'CTR / CPC / CPL Trends'],
    lastGenerated: '2026-12-17',
  },
  {
    id: 'tpl_ga4',
    name: 'GA4 Website Engagement Digest',
    category: 'GA4 & Web',
    description: 'Sessions, active users, engagement rate, source/medium mix, and key web events.',
    sections: ['Sessions Trend', 'Traffic Sources', 'Key Events', 'Attribution Lag Footnote'],
    lastGenerated: '2026-12-14',
  },
  {
    id: 'tpl_crm',
    name: 'Lead Attribution & Consent Audit',
    category: 'Lead Attribution',
    description: 'Platform conversions vs CRM-confirmed leads, UTM breakdown, and consent health.',
    sections: ['Platform vs CRM Gap', 'Funnel Stages', 'UTM Campaign Mix', 'Consent Status Counts'],
    lastGenerated: '2026-12-16',
  },
];

const INITIAL_SCHEDULES: ScheduledReport[] = [
  {
    id: 'sch_01',
    name: 'Kaveri Botanics — Weekly Pulse',
    templateId: 'tpl_paid',
    clientName: 'Kaveri Botanics',
    frequency: 'Weekly',
    nextRun: '2026-12-21 09:00 IST',
    recipients: ['priya@kaveribotanics.example', 'rohan@acmedigital.example'],
    active: true,
    lastStatus: 'Preview ready',
  },
  {
    id: 'sch_02',
    name: 'Veranda Homes — Executive Monthly',
    templateId: 'tpl_exec',
    clientName: 'Veranda Homes',
    frequency: 'Monthly',
    nextRun: '2027-01-01 10:00 IST',
    recipients: ['meera@verandahomes.example'],
    active: true,
    lastStatus: 'Queued (DEMO)',
  },
];

const INITIAL_WHITE_LABEL: WhiteLabelSettings = {
  agencyName: 'Acme Digital Agency',
  logoText: 'AD',
  primaryColor: '#4F46E5',
  accentColor: '#14B8A6',
  footerText: 'Prepared by Acme Digital Agency · Figures reflect authorized source windows and DEMO preview data.',
  customDomainNote: 'reports.acmedigital.example (DNS verification pending in Stage 6)',
  showDemoWatermark: true,
};

const PLAN_CATALOG: PlanDefinition[] = [
  {
    id: 'trial',
    name: 'Trial',
    monthlyInrLabel: '₹0 (14 days)',
    monthlyUsdLabel: '$0 (14 days)',
    audience: 'Evaluating workspace & reporting flows',
    clientsLimit: '2 clients',
    seatsLimit: '2 seats',
    integrationsLimit: '2 mock connectors',
    syncFrequency: 'Daily',
    aiQuota: '25 draft analyses / mo',
    features: ['Agency Overview & Client Dashboard', 'DEMO metric governance', 'CSV exports'],
  },
  {
    id: 'starter',
    name: 'Starter',
    monthlyInrLabel: '₹4,999 / mo*',
    monthlyUsdLabel: '$59 / mo*',
    audience: 'Freelancers & solo consultants',
    clientsLimit: '5 clients',
    seatsLimit: '3 seats',
    integrationsLimit: '6 connectors',
    syncFrequency: 'Daily',
    aiQuota: '100 draft analyses / mo',
    features: ['Lead CRM & Content Calendar', 'Approvals Inbox & Audit Log', 'Scheduled PDF previews'],
  },
  {
    id: 'professional',
    name: 'Professional',
    monthlyInrLabel: '₹12,999 / mo*',
    monthlyUsdLabel: '$149 / mo*',
    audience: 'Growing agencies (5–15 clients)',
    clientsLimit: '15 clients',
    seatsLimit: '8 seats',
    integrationsLimit: '25 connectors',
    syncFrequency: 'Every 6 hours',
    aiQuota: '400 draft analyses / mo',
    features: ['White-label client portal', 'Automation & alert rules', 'GST invoicing & multi-currency'],
    recommended: true,
  },
  {
    id: 'agency',
    name: 'Agency',
    monthlyInrLabel: '₹24,999 / mo*',
    monthlyUsdLabel: '$299 / mo*',
    audience: 'Established multi-brand teams',
    clientsLimit: '40 clients',
    seatsLimit: '20 seats',
    integrationsLimit: '80 connectors',
    syncFrequency: 'Every 2 hours',
    aiQuota: '1,200 draft analyses / mo',
    features: ['Advanced RBAC (10 roles)', 'Privacy Center export/delete workflows', 'Priority onboarding support'],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    monthlyInrLabel: 'Custom*',
    monthlyUsdLabel: 'Custom*',
    audience: 'High-governance & multi-region groups',
    clientsLimit: 'Custom',
    seatsLimit: 'Custom',
    integrationsLimit: 'Custom',
    syncFrequency: 'Custom SLA',
    aiQuota: 'Custom quota',
    features: ['Dedicated tenant isolation', 'Custom data retention policies', 'SSO / Security review package'],
  },
];

const INITIAL_USAGE: UsageMeter[] = [
  { id: 'u_clients', label: 'Active Clients', used: 12, limit: 15, unit: 'clients' },
  { id: 'u_seats', label: 'Team Seats', used: 7, limit: 8, unit: 'seats', overageAlert: true },
  { id: 'u_int', label: 'Connected Integrations', used: 19, limit: 25, unit: 'accounts' },
  { id: 'u_sync', label: 'Monthly Sync Jobs', used: 8420, limit: 10000, unit: 'jobs', overageAlert: true },
  { id: 'u_ai', label: 'AI Copilot Drafts', used: 248, limit: 400, unit: 'requests' },
];

const INITIAL_INVOICES: BillingInvoice[] = [
  {
    id: 'inv_001',
    invoiceNumber: 'DMP-DEMO-2026-12',
    date: '2026-12-01',
    period: 'Dec 2026 (Professional)',
    planName: 'Professional',
    subtotalInr: 12999,
    gstRatePct: 18,
    gstAmountInr: 2340,
    totalInr: 15339,
    gstin: '29AABCU9603R1ZM (DEMO)',
    sacCode: '998314',
    status: 'Paid (DEMO)',
  },
  {
    id: 'inv_002',
    invoiceNumber: 'DMP-DEMO-2026-11',
    date: '2026-11-01',
    period: 'Nov 2026 (Professional)',
    planName: 'Professional',
    subtotalInr: 12999,
    gstRatePct: 18,
    gstAmountInr: 2340,
    totalInr: 15339,
    gstin: '29AABCU9603R1ZM (DEMO)',
    sacCode: '998314',
    status: 'Paid (DEMO)',
  },
  {
    id: 'inv_003',
    invoiceNumber: 'DMP-DEMO-2027-01',
    date: '2027-01-01',
    period: 'Jan 2027 (Draft renewal)',
    planName: 'Professional',
    subtotalInr: 12999,
    gstRatePct: 18,
    gstAmountInr: 2340,
    totalInr: 15339,
    gstin: '29AABCU9603R1ZM (DEMO)',
    sacCode: '998314',
    status: 'Draft (DEMO)',
  },
];

const INITIAL_AUDIT: AuditLogEntry[] = [
  {
    id: 'aud_001',
    timestamp: '2026-12-18 10:15 IST',
    actor: 'Rohan Mehta',
    role: 'Campaign Manager',
    action: 'Proposed budget reallocation',
    category: 'Approval',
    resource: 'Kaveri Botanics · apr_201',
    details: 'Submitted ₹18,000 shift from Meta Broad to Retargeting for approval.',
    severity: 'info',
  },
  {
    id: 'aud_002',
    timestamp: '2026-12-18 09:05 IST',
    actor: 'Meta Ads Adapter (DEMO)',
    role: 'System',
    action: 'Token expired alert',
    category: 'Integration',
    resource: 'act_291044810',
    details: 'Sync paused after Meta long-lived token expired. Cached metrics preserved.',
    severity: 'warning',
  },
  {
    id: 'aud_003',
    timestamp: '2026-12-17 08:30 IST',
    actor: 'Privacy Center',
    role: 'Agency Admin',
    action: 'Consent withdrawn enforced',
    category: 'Privacy',
    resource: 'lead_105 · r.sethi@pulsegym.example',
    details: 'Outreach actions flagged as blocked following opt-out request.',
    severity: 'critical',
  },
  {
    id: 'aud_004',
    timestamp: '2026-12-16 14:12 IST',
    actor: 'Ananya Sharma',
    role: 'Agency Owner',
    action: 'Updated alert rule',
    category: 'Automation',
    resource: 'aut_04',
    details: 'Kept "Require human approval" locked for execution rule.',
    severity: 'info',
  },
  {
    id: 'aud_005',
    timestamp: '2026-12-15 11:40 IST',
    actor: 'Priya Kulkarni',
    role: 'Client Admin',
    action: 'Approved content post',
    category: 'Content',
    resource: 'cnt_01 · Winter Botanical Carousel',
    details: 'Approved with note to keep disclaimer on slide 4.',
    severity: 'info',
  },
];

const INITIAL_PRIVACY_REQUESTS: PrivacyRequest[] = [
  {
    id: 'prv_01',
    type: 'Data Export',
    subjectEmail: 'meghna@ayurglow.example',
    clientName: 'Kaveri Botanics',
    requestedBy: 'Agency Admin',
    requestedAt: '2026-12-16',
    status: 'Completed (DEMO)',
    dueDate: '2026-12-30',
  },
  {
    id: 'prv_02',
    type: 'Data Deletion',
    subjectEmail: 'r.sethi@pulsegym.example',
    clientName: 'Deccan Fit Studio',
    requestedBy: 'Sales Executive',
    requestedAt: '2026-12-17',
    status: 'Pending Review',
    dueDate: '2026-12-31',
  },
];

const INITIAL_CONSENTS: ConsentRecord[] = [
  {
    id: 'con_01',
    contactName: 'Meghna Iyer',
    email: 'meghna@ayurglow.example',
    source: 'kaveribotanics.example/quote',
    purpose: 'Sales follow-up & product quotes',
    status: 'Granted',
    capturedAt: '2026-12-16 11:20 IST',
    updatedAt: '2026-12-16 11:20 IST',
    channel: 'Web Form',
  },
  {
    id: 'con_02',
    contactName: 'Raghav S.',
    email: 'r.sethi@pulsegym.example',
    source: 'deccanfit.example/trial',
    purpose: 'Promotional offers & SMS',
    status: 'Withdrawn',
    capturedAt: '2026-12-08 09:10 IST',
    updatedAt: '2026-12-17 08:30 IST',
    channel: 'Google Lead Extension',
  },
  {
    id: 'con_03',
    contactName: 'Tanya Verma',
    email: 'tanya@northstarexports.example',
    source: 'Showroom inquiry card',
    purpose: 'WhatsApp updates',
    status: 'Pending',
    capturedAt: '2026-12-17 17:12 IST',
    updatedAt: '2026-12-17 17:12 IST',
    channel: 'Manual Import',
  },
];

const INITIAL_RETENTION: RetentionSettings = {
  rawAnalyticsMonths: 24,
  crmLeadMonths: 18,
  auditLogYears: 7,
  exportedReportsDays: 90,
  currencyDefault: 'INR',
};

// ---------------------------------------------------------------------------
// Audit helper (used by mutations across Stage 4)
// ---------------------------------------------------------------------------

export function appendAuditLog(entry: Omit<AuditLogEntry, 'id' | 'timestamp'>): AuditLogEntry {
  const list = readStore<AuditLogEntry[]>(STORAGE_KEYS.audit, INITIAL_AUDIT);
  const next: AuditLogEntry = {
    ...entry,
    id: `aud_${Date.now()}`,
    timestamp: new Date().toLocaleString('en-IN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }) + ' IST',
  };
  writeStore(STORAGE_KEYS.audit, [next, ...list].slice(0, 100));
  return next;
}

// ---------------------------------------------------------------------------
// 1. Integration Center
// ---------------------------------------------------------------------------

export async function fetchIntegrations(): Promise<IntegrationItem[]> {
  const orgId = await resolveVerifiedOrgId();
  if (orgId) {
    const docs = await listOrgDocs<IntegrationItem>(orgId, 'integrations');
    if (docs.length > 0) return docs;
  }
  await delay();
  return readStore<IntegrationItem[]>(STORAGE_KEYS.integrations, INITIAL_INTEGRATIONS);
}

export async function fetchSyncJobs(): Promise<import('../integrations/types').SyncJobRecord[]> {
  const orgId = await resolveVerifiedOrgId();
  if (orgId) {
    const docs = await listOrgDocs<import('../integrations/types').SyncJobRecord>(orgId, 'syncJobs', 20);
    if (docs.length > 0) return docs;
  }
  await delay(80);
  return [
    {
      id: 'demo_gads_job_1',
      orgId: 'org_demo_acme',
      clientId: 'cli_kaveri',
      providerId: 'google_ads',
      accountId: '4829103341',
      idempotencyKey: 'org_demo:cli_kaveri:google_ads:4829103341:7d',
      status: 'succeeded',
      dataMode: 'demo',
      apiVersion: 'v26',
      startedAt: '2026-12-19 00:46 IST',
      finishedAt: '2026-12-19 00:46 IST',
      attempts: 1,
      rowsRaw: 2,
      rowsNormalized: 2,
      errors: [],
      rangeStart: '2026-12-12',
      rangeEnd: '2026-12-19',
      quotaNote: 'Explorer tier (no developer token)',
    },
    {
      id: 'demo_ga4_job_1',
      orgId: 'org_demo_acme',
      clientId: 'cli_kaveri',
      providerId: 'ga4',
      accountId: 'properties/384910221',
      idempotencyKey: 'org_demo:cli_kaveri:ga4:384910221:7d',
      status: 'succeeded',
      dataMode: 'demo',
      apiVersion: 'v1beta',
      startedAt: '2026-12-19 00:18 IST',
      finishedAt: '2026-12-19 00:18 IST',
      attempts: 1,
      rowsRaw: 2,
      rowsNormalized: 2,
      errors: [],
      rangeStart: '2026-12-12',
      rangeEnd: '2026-12-19',
      quotaNote: 'tokensPerDayRemaining=199876',
    },
    {
      id: 'demo_meta_job_1',
      orgId: 'org_demo_acme',
      clientId: 'cli_kaveri',
      providerId: 'meta_ads',
      accountId: 'act_291044810',
      idempotencyKey: 'org_demo:cli_kaveri:meta_ads:act_291044810:7d',
      status: 'failed',
      dataMode: 'demo',
      apiVersion: 'v27.0',
      startedAt: '2026-12-18 07:05 IST',
      finishedAt: '2026-12-18 07:06 IST',
      attempts: 3,
      rowsRaw: 0,
      rowsNormalized: 0,
      errors: ['TOKEN_EXPIRED — Access token rotated; Limited access tier active.'],
      rangeStart: '2026-12-11',
      rangeEnd: '2026-12-18',
    },
  ];
}

export async function updateIntegrationStatus(
  id: IntegrationProviderId,
  action: 'connect' | 'reauthorize' | 'disconnect',
  actor: string,
  role: string
): Promise<IntegrationItem[]> {
  const orgId = await resolveVerifiedOrgId();
  if (orgId) {
    const docs = await listOrgDocs<IntegrationItem>(orgId, 'integrations');
    const target = docs.find((d) => d.id === id);
    if (target) {
      const patch =
        action === 'disconnect'
          ? {
              status: 'disconnected' as const,
              tokenHealth: 'Not connected' as const,
              errorTitle: '',
              errorDetail: '',
              nextStep: 'Reconnect with OAuth when authorized by the account owner.',
            }
          : target.approvalRequired
          ? {
              status: 'error_quota' as const,
              tokenHealth: 'Quota hit' as const,
              errorTitle: 'Approval still required (DEMO)',
              errorDetail: 'Mock adapter blocked live connection because provider approval is pending.',
            }
          : {
              status: 'connected' as const,
              tokenHealth: 'Healthy' as const,
              lastSync: 'Just now (DEMO)',
              errorTitle: '',
              errorDetail: '',
              nextStep: '',
            };
      await updateIntegrationMetadataInFirestore(orgId, id, patch);
      return listOrgDocs<IntegrationItem>(orgId, 'integrations');
    }
  }
  await delay(140);
  const current = readStore<IntegrationItem[]>(STORAGE_KEYS.integrations, INITIAL_INTEGRATIONS);
  const updated = current.map((item) => {
    if (item.id !== id) return item;
    if (action === 'disconnect') {
      return {
        ...item,
        status: 'disconnected' as const,
        tokenHealth: 'Not connected' as const,
        errorTitle: undefined,
        errorDetail: undefined,
        nextStep: 'Reconnect with OAuth when authorized by the account owner.',
      };
    }
    if (item.approvalRequired) {
      return {
        ...item,
        status: 'error_quota' as const,
        tokenHealth: 'Quota hit' as const,
        errorTitle: 'Approval still required (DEMO)',
        errorDetail: 'Mock adapter blocked live connection because provider approval is pending.',
      };
    }
    return {
      ...item,
      status: 'connected' as const,
      tokenHealth: 'Healthy' as const,
      lastSync: 'Just now (DEMO)',
      errorTitle: undefined,
      errorDetail: undefined,
      nextStep: undefined,
    };
  });
  writeStore(STORAGE_KEYS.integrations, updated);
  appendAuditLog({
    actor,
    role,
    action: `Integration ${action}`,
    category: 'Integration',
    resource: id,
    details: `Mock adapter action "${action}" simulated in DEMO mode.`,
    severity: action === 'disconnect' ? 'warning' : 'info',
  });
  return updated;
}

// ---------------------------------------------------------------------------
// 2. Lead CRM
// ---------------------------------------------------------------------------

export async function fetchLeads(): Promise<{ leads: CrmLead[]; comparison: PlatformVsCrmSummary }> {
  const orgId = await resolveVerifiedOrgId();
  let leads: CrmLead[] = [];
  if (orgId) {
    const docs = await listOrgDocs<CrmLead>(orgId, 'leads');
    if (docs.length > 0) leads = docs;
  }
  if (leads.length === 0) {
    await delay();
    leads = readStore<CrmLead[]>(STORAGE_KEYS.leads, INITIAL_LEADS);
  }
  const qualifiedLeads = leads.filter((l) => ['Qualified', 'Proposal', 'Won'].includes(l.stage)).length;
  const wonDeals = leads.filter((l) => l.stage === 'Won').length;
  return {
    leads,
    comparison: {
      platformReportedConversions: 184,
      crmConfirmedLeads: leads.length,
      qualifiedLeads,
      wonDeals,
      note: 'Platform-reported conversions (from Google/Meta pixels) are NOT equal to CRM-confirmed leads. Duplicates, spam, and delayed offline updates explain the gap.',
    },
  };
}

export async function moveLeadStage(
  leadId: string,
  nextStage: LeadStage,
  actor: string,
  role: string
): Promise<CrmLead[]> {
  const orgId = await resolveVerifiedOrgId();
  if (orgId) {
    const docs = await listOrgDocs<CrmLead>(orgId, 'leads');
    const target = docs.find((l) => l.id === leadId);
    if (target) {
      await updateLeadStageInFirestore(orgId, leadId, nextStage, target.activities, actor);
      return listOrgDocs<CrmLead>(orgId, 'leads');
    }
  }
  await delay(100);
  const leads = readStore<CrmLead[]>(STORAGE_KEYS.leads, INITIAL_LEADS);
  const updated = leads.map((lead) => {
    if (lead.id !== leadId) return lead;
    return {
      ...lead,
      stage: nextStage,
      activities: [
        {
          id: `act_${Date.now()}`,
          timestamp: 'Just now',
          actor,
          summary: `Moved stage from ${lead.stage} to ${nextStage}.`,
          type: 'stage' as const,
        },
        ...lead.activities,
      ],
    };
  });
  writeStore(STORAGE_KEYS.leads, updated);
  appendAuditLog({
    actor,
    role,
    action: `CRM stage updated to ${nextStage}`,
    category: 'CRM',
    resource: leadId,
    details: `Moved lead ${leadId} to ${nextStage}.`,
    severity: 'info',
  });
  return updated;
}

export async function updateLeadOwnerOrNote(
  leadId: string,
  patch: { owner?: string; note?: string },
  actor: string
): Promise<CrmLead[]> {
  await delay(100);
  const leads = readStore<CrmLead[]>(STORAGE_KEYS.leads, INITIAL_LEADS);
  const updated = leads.map((lead) => {
    if (lead.id !== leadId) return lead;
    const activities = [...lead.activities];
    if (patch.note?.trim()) {
      activities.unshift({
        id: `act_${Date.now()}`,
        timestamp: 'Just now',
        actor,
        summary: patch.note.trim(),
        type: 'note',
      });
    }
    if (patch.owner && patch.owner !== lead.owner) {
      activities.unshift({
        id: `act_${Date.now() + 1}`,
        timestamp: 'Just now',
        actor,
        summary: `Reassigned owner from ${lead.owner} to ${patch.owner}.`,
        type: 'stage',
      });
    }
    return { ...lead, owner: patch.owner ?? lead.owner, activities };
  });
  writeStore(STORAGE_KEYS.leads, updated);
  return updated;
}

// ---------------------------------------------------------------------------
// 3. Content Calendar
// ---------------------------------------------------------------------------

export async function fetchContentPosts(): Promise<ContentPost[]> {
  const orgId = await resolveVerifiedOrgId();
  if (orgId) {
    const docs = await listOrgDocs<ContentPost>(orgId, 'contentItems');
    if (docs.length > 0) return docs;
  }
  await delay();
  return readStore<ContentPost[]>(STORAGE_KEYS.content, INITIAL_CONTENT);
}

export async function transitionContentStatus(
  postId: string,
  nextStatus: ContentStatus,
  note: string | undefined,
  actor: string,
  role: string
): Promise<ContentPost[]> {
  const orgId = await resolveVerifiedOrgId();
  if (orgId) {
    const docs = await listOrgDocs<ContentPost>(orgId, 'contentItems');
    if (docs.some((p) => p.id === postId)) {
      await updateContentStatusInFirestore(orgId, postId, nextStatus, note);
      return listOrgDocs<ContentPost>(orgId, 'contentItems');
    }
  }
  await delay(120);
  const posts = readStore<ContentPost[]>(STORAGE_KEYS.content, INITIAL_CONTENT);
  const updated = posts.map((post) =>
    post.id === postId
      ? {
          ...post,
          status: nextStatus,
          reviewerNote: note?.trim() ? note.trim() : post.reviewerNote,
          updatedAt: 'Just now',
        }
      : post
  );
  writeStore(STORAGE_KEYS.content, updated);
  appendAuditLog({
    actor,
    role,
    action: `Content status -> ${nextStatus}`,
    category: 'Content',
    resource: postId,
    details: note?.trim() || `Updated status to ${nextStatus}.`,
    severity: 'info',
  });
  return updated;
}

// ---------------------------------------------------------------------------
// 4. AI Copilot (AI not configured — grounded DEMO responses from metricsService)
// ---------------------------------------------------------------------------

export async function fetchAiInsights(): Promise<AiInsightCard[]> {
  try {
    const orgId = await resolveVerifiedOrgId();
    if (orgId) {
      const docs = await listOrgDocs<AiInsightCard>(orgId, 'aiInsights');
      if (docs.length > 0) return docs;
    }
  } catch {
    // Fall back to DEMO fixtures
  }
  await delay();
  return readStore<AiInsightCard[]>(STORAGE_KEYS.insights, INITIAL_INSIGHTS);
}

export async function decideAiInsight(
  insightId: string,
  decision: 'Approved' | 'Rejected',
  reason: string,
  actor: string,
  role: string
): Promise<AiInsightCard[]> {
  try {
    const orgId = await resolveVerifiedOrgId();
    if (orgId) {
      const docs = await listOrgDocs<AiInsightCard>(orgId, 'aiInsights');
      if (docs.some((i) => i.id === insightId)) {
        await decideAiInsightInFirestore(orgId, insightId, decision, reason);
        return listOrgDocs<AiInsightCard>(orgId, 'aiInsights');
      }
    }
  } catch {
    // Fall back to DEMO fixtures
  }
  await delay(120);
  const list = readStore<AiInsightCard[]>(STORAGE_KEYS.insights, INITIAL_INSIGHTS);
  const updated = list.map((item) =>
    item.id === insightId ? { ...item, status: decision, decisionReason: reason } : item
  );
  writeStore(STORAGE_KEYS.insights, updated);
  appendAuditLog({
    actor,
    role,
    action: `AI insight ${decision.toLowerCase()}`,
    category: 'Approval',
    resource: insightId,
    details: `Reason: ${reason}`,
    severity: 'info',
  });
  return updated;
}

export async function sendCannedCopilotPrompt(prompt: string): Promise<CopilotChatMessage> {
  const startDate = '2026-11-19';
  const endDate = '2026-12-18';
  const dateRange = `${startDate} to ${endDate}`;
  const baseQuery = {
    startDate,
    endDate,
    clientId: 'all',
    channel: 'all' as const,
    comparison: 'prev_period' as const,
    currency: 'INR' as const,
  };
  const lower = prompt.toLowerCase();

  const [overview, ga4, kaveriDash, campaigns] = await Promise.all([
    fetchAgencyOverview(baseQuery),
    fetchGa4Analytics(baseQuery),
    fetchClientDashboard({ ...baseQuery, clientId: 'cli_kaveri' }),
    fetchCampaigns(baseQuery),
  ]);

  const pendingApprovals = readStore<ApprovalItem[]>(STORAGE_KEYS.approvals, INITIAL_APPROVALS).filter(
    (a) => a.status === 'Pending'
  );

  // 1) Spend vs Budget / Pacing / CPL
  if (lower.includes('budget') || lower.includes('spend') || lower.includes('pacing') || lower.includes('cpl')) {
    const pacingPct = overview.totalBudget > 0 ? Math.round((overview.totalSpend / overview.totalBudget) * 100) : 0;
    const highestPacing = [...overview.clients].sort((a, b) => b.pacingPct - a.pacingPct)[0];
    const highestCpl = [...overview.clients].sort((a, b) => b.cpl - a.cpl)[0];
    const lowestCpl = [...overview.clients].sort((a, b) => a.cpl - b.cpl)[0];
    return {
      id: `msg_${Date.now()}`,
      role: 'assistant',
      timestamp: 'Just now · DEMO',
      dateRange,
      text: `AI not configured – demo mode: Across ${overview.clients.length} active DEMO clients, combined spend is ${formatMoney(overview.totalSpend, 'INR')} vs ${formatMoney(overview.totalBudget, 'INR')} period budget (${pacingPct}% pacing, ${overview.spendDeltaPct >= 0 ? '+' : ''}${overview.spendDeltaPct}% vs prior period). ${highestPacing?.client.name ?? 'Top client'} has the highest pacing at ${highestPacing?.pacingPct ?? 0}%.`,
      evidence: [
        `Agency CRM-confirmed leads: ${overview.totalCrmLeads.toLocaleString('en-IN')} (${overview.totalPlatformConversions.toLocaleString('en-IN')} platform-reported conversions kept separate).`,
        `Highest CPL: ${highestCpl?.client.name} at ${formatMoney(Math.round(highestCpl?.cpl ?? 0), 'INR')} · Lowest CPL: ${lowestCpl?.client.name} at ${formatMoney(Math.round(lowestCpl?.cpl ?? 0), 'INR')}.`,
        `Highest budget pacing: ${highestPacing?.client.name} at ${highestPacing?.pacingPct}% (${highestPacing?.freshness} data).`,
      ],
      caveat: 'Computed locally from 90-day DEMO metrics; AI API is not configured. Any budget shifts require human sign-off in Approvals Inbox.',
      confidence: overview.hasIncompleteData ? 'Medium' : 'High',
    };
  }

  // 2) Google vs Meta ROAS comparison
  if (lower.includes('google') || lower.includes('meta') || lower.includes('compare') || lower.includes('roas')) {
    const gRow = kaveriDash.channelBreakdown.find((r) => r.channel === 'Google Ads');
    const mRow = kaveriDash.channelBreakdown.find((r) => r.channel === 'Meta Ads');
    const top = overview.topClients[0];
    const bottom = overview.bottomClients[0];
    return {
      id: `msg_${Date.now()}`,
      role: 'assistant',
      timestamp: 'Just now · DEMO',
      dateRange,
      text: `AI not configured – demo mode: Portfolio average platform ROAS is ${overview.avgRoas.toFixed(2)}x (${overview.roasDeltaPct >= 0 ? '+' : ''}${overview.roasDeltaPct}% vs prior period). Top performer is ${top?.client.name} (${top?.roas.toFixed(2)}x) and lowest is ${bottom?.client.name} (${bottom?.roas.toFixed(2)}x). For Kaveri Botanics, Google Ads returns ${(gRow?.roas ?? 0).toFixed(2)}x vs Meta Ads at ${(mRow?.roas ?? 0).toFixed(2)}x.`,
      evidence: [
        `Kaveri Google Ads: ${formatMoney(gRow?.spend ?? 0, 'INR')} spend · ${(gRow?.roas ?? 0).toFixed(2)}x ROAS (${gRow?.attributionWindow}).`,
        `Kaveri Meta Ads: ${formatMoney(mRow?.spend ?? 0, 'INR')} spend · ${(mRow?.roas ?? 0).toFixed(2)}x ROAS (${mRow?.attributionWindow}).`,
        `Active campaigns analyzed: ${campaigns.length} across 8 clients (Google and Meta reach are never summed).`,
      ],
      caveat: 'Google (30d click) and Meta (7d click / 1d view) use different attribution windows. Computed from DEMO metrics.',
      confidence: 'Medium',
    };
  }

  // 3) GA4 Sessions vs Ad Clicks
  if (lower.includes('ga4') || lower.includes('click') || lower.includes('session')) {
    const totalLinkClicks = kaveriDash.kpis.find((k) => k.metricId === 'linkClicks')?.value ?? 0;
    const totalAllClicks = kaveriDash.kpis.find((k) => k.metricId === 'allClicks')?.value ?? 0;
    const paidSearch = ga4.sources.find((s) => s.medium === 'cpc');
    return {
      id: `msg_${Date.now()}`,
      role: 'assistant',
      timestamp: 'Just now · DEMO',
      dateRange,
      text: `AI not configured – demo mode: Portfolio GA4 recorded ${ga4.sessions.toLocaleString('en-IN')} sessions (${ga4.sessionsChangePct >= 0 ? '+' : ''}${ga4.sessionsChangePct}% vs prior period) and ${ga4.keyEvents.toLocaleString('en-IN')} key events at ${ga4.engagementRate.toFixed(1)}% engagement rate. Ad clicks measure taps on creatives, whereas GA4 sessions measure post-landing website visits — never equate or sum them.`,
      evidence: [
        `GA4 google / cpc: ${(paidSearch?.sessions ?? 0).toLocaleString('en-IN')} sessions · ${paidSearch?.engagementRate.toFixed(1)}% engagement rate (${paidSearch?.freshness}).`,
        `Kaveri Botanics ad clicks split: ${Math.round(totalLinkClicks).toLocaleString('en-IN')} link clicks vs ${Math.round(totalAllClicks).toLocaleString('en-IN')} all clicks.`,
        `GA4 active users: ${ga4.activeUsers.toLocaleString('en-IN')} (${ga4.usersChangePct >= 0 ? '+' : ''}${ga4.usersChangePct}% vs prior period).`,
      ],
      caveat: 'GA4 intraday data trails 24–48h and paid social rows show Sampled status. Computed from DEMO metrics.',
      confidence: 'High',
    };
  }

  // 4) Data freshness, missing days & alerts
  if (lower.includes('fresh') || lower.includes('delay') || lower.includes('missing') || lower.includes('alert') || lower.includes('sync')) {
    return {
      id: `msg_${Date.now()}`,
      role: 'assistant',
      timestamp: 'Just now · DEMO',
      dateRange,
      text: `AI not configured – demo mode: ${overview.alerts.length} active alert(s) detected across ${overview.clients.length} clients. ${overview.incompleteNote}`,
      evidence: overview.alerts.slice(0, 4).map((a) => `[${a.severity.toUpperCase()}] ${a.clientName}: ${a.title} — ${a.detail}`),
      caveat: 'Sync status uses mock DEMO adapters with live API flags turned off.',
      confidence: 'High',
    };
  }

  // 5) Default: Which client needs attention & pending approvals
  const criticalClients = overview.clients.filter((c) => c.health === 'critical');
  const watchClients = overview.clients.filter((c) => c.health === 'warning');
  return {
    id: `msg_${Date.now()}`,
    role: 'assistant',
    timestamp: 'Just now · DEMO',
    dateRange,
    text: `AI not configured – demo mode: Across ${overview.clients.length} clients, ${criticalClients.length} are Critical (${criticalClients.map((c) => c.client.name).join(', ') || 'none'}) and ${watchClients.length} are on Watch (${watchClients.map((c) => c.client.name).join(', ') || 'none'}). You also have ${pendingApprovals.length} pending human approvals waiting in the Approvals Inbox.`,
    evidence: [
      `Total DEMO spend: ${formatMoney(overview.totalSpend, 'INR')} (${overview.totalCrmLeads.toLocaleString('en-IN')} CRM leads, ${overview.avgRoas.toFixed(2)}x avg ROAS).`,
      ...(criticalClients.slice(0, 2).map((c) => `${c.client.name}: ${c.reason}`)),
      `Pending approvals: ${pendingApprovals.length} awaiting human review.`,
    ],
    caveat: 'Computed locally from DEMO metrics — no live Gemini API call was executed.',
    confidence: overview.hasIncompleteData ? 'Medium' : 'High',
  };
}

// ---------------------------------------------------------------------------
// 5. Approvals Inbox (always writes to Audit Log)
// ---------------------------------------------------------------------------

export async function fetchApprovals(): Promise<ApprovalItem[]> {
  const orgId = await resolveVerifiedOrgId();
  if (orgId) {
    const docs = await listOrgDocs<ApprovalItem>(orgId, 'approvals');
    if (docs.length > 0) return docs;
  }
  await delay();
  return readStore<ApprovalItem[]>(STORAGE_KEYS.approvals, INITIAL_APPROVALS);
}

export async function decideApproval(
  id: string,
  decision: 'Approved' | 'Rejected',
  reason: string,
  actor: string,
  role: string
): Promise<ApprovalItem[]> {
  const orgId = await resolveVerifiedOrgId();
  if (orgId) {
    const docs = await listOrgDocs<ApprovalItem>(orgId, 'approvals');
    if (docs.some((a) => a.id === id)) {
      await decideApprovalInBackend(orgId, id, decision, reason, actor);
      return listOrgDocs<ApprovalItem>(orgId, 'approvals');
    }
  }
  await delay(140);
  const items = readStore<ApprovalItem[]>(STORAGE_KEYS.approvals, INITIAL_APPROVALS);
  const target = items.find((i) => i.id === id);
  const updated = items.map((item) =>
    item.id === id
      ? {
          ...item,
          status: decision,
          decisionBy: actor,
          decisionAt: 'Just now',
          decisionReason: reason,
        }
      : item
  );
  writeStore(STORAGE_KEYS.approvals, updated);
  appendAuditLog({
    actor,
    role,
    action: `Approval ${decision}: ${target?.type ?? 'Change'}`,
    category: 'Approval',
    resource: `${target?.clientName ?? 'Workspace'} · ${id}`,
    details: `${decision} — Reason: ${reason}`,
    severity: target?.riskLevel === 'High' ? 'critical' : 'warning',
  });
  return updated;
}

// ---------------------------------------------------------------------------
// 6. Automation & Alerts Builder
// ---------------------------------------------------------------------------

export async function fetchAutomations(): Promise<AutomationRule[]> {
  const orgId = await resolveVerifiedOrgId();
  if (orgId) {
    const docs = await listOrgDocs<AutomationRule>(orgId, 'automationRules');
    if (docs.length > 0) return docs;
  }
  await delay();
  return readStore<AutomationRule[]>(STORAGE_KEYS.automations, INITIAL_AUTOMATIONS);
}

export async function createAutomationRule(
  rule: Omit<AutomationRule, 'id' | 'lastTriggered' | 'requiresApproval'>,
  actor: string,
  role: string
): Promise<AutomationRule[]> {
  const orgId = await resolveVerifiedOrgId();
  if (orgId) {
    await createAutomationRuleInFirestore(orgId, rule);
    return listOrgDocs<AutomationRule>(orgId, 'automationRules');
  }
  await delay(140);
  const current = readStore<AutomationRule[]>(STORAGE_KEYS.automations, INITIAL_AUTOMATIONS);
  const requiresApproval = rule.actionKind === 'Execution (requires approval)';
  const next: AutomationRule = {
    ...rule,
    id: `aut_${Date.now()}`,
    lastTriggered: 'Never triggered (DEMO)',
    requiresApproval,
  };
  const updated = [next, ...current];
  writeStore(STORAGE_KEYS.automations, updated);
  appendAuditLog({
    actor,
    role,
    action: 'Created automation rule',
    category: 'Automation',
    resource: next.name,
    details: `${rule.actionKind} · ${rule.metric} ${rule.condition} ${rule.threshold}`,
    severity: requiresApproval ? 'warning' : 'info',
  });
  return updated;
}

export async function toggleAutomationRule(id: string, actor: string, role: string): Promise<AutomationRule[]> {
  const orgId = await resolveVerifiedOrgId();
  if (orgId) {
    const docs = await listOrgDocs<AutomationRule>(orgId, 'automationRules');
    const target = docs.find((r) => r.id === id);
    if (target) {
      await toggleAutomationRuleInFirestore(orgId, id, !target.enabled);
      return listOrgDocs<AutomationRule>(orgId, 'automationRules');
    }
  }
  await delay(100);
  const current = readStore<AutomationRule[]>(STORAGE_KEYS.automations, INITIAL_AUTOMATIONS);
  const updated = current.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r));
  writeStore(STORAGE_KEYS.automations, updated);
  appendAuditLog({
    actor,
    role,
    action: 'Toggled automation rule',
    category: 'Automation',
    resource: id,
    details: 'Updated enabled state in DEMO workspace.',
    severity: 'info',
  });
  return updated;
}

// ---------------------------------------------------------------------------
// 7. Reports Library & White-label Client Portal
// ---------------------------------------------------------------------------

export async function fetchReportsLibrary(): Promise<{
  templates: ReportTemplate[];
  schedules: ScheduledReport[];
  whiteLabel: WhiteLabelSettings;
}> {
  let schedules: ScheduledReport[] | null = null;
  let whiteLabel: WhiteLabelSettings | null = null;
  try {
    const orgId = await resolveVerifiedOrgId();
    if (orgId) {
      const [remoteSchedules, remoteWhiteLabel] = await Promise.all([
        listOrgDocs<ScheduledReport>(orgId, 'scheduledReports'),
        getOrgSettingDoc<WhiteLabelSettings>(orgId, 'whiteLabel'),
      ]);
      if (remoteSchedules.length > 0) schedules = remoteSchedules;
      if (remoteWhiteLabel) whiteLabel = remoteWhiteLabel;
    }
  } catch {
    // Fall back to DEMO localStorage
  }
  if (!schedules || !whiteLabel) await delay();
  return {
    templates: REPORT_TEMPLATES,
    schedules: schedules ?? readStore<ScheduledReport[]>(STORAGE_KEYS.schedules, INITIAL_SCHEDULES),
    whiteLabel: whiteLabel ?? readStore<WhiteLabelSettings>(STORAGE_KEYS.whiteLabel, INITIAL_WHITE_LABEL),
  };
}

export async function addScheduledReport(
  item: Omit<ScheduledReport, 'id' | 'lastStatus' | 'nextRun'>,
  actor: string,
  role: string
): Promise<ScheduledReport[]> {
  try {
    const orgId = await resolveVerifiedOrgId();
    if (orgId) {
      await createScheduledReportInFirestore(orgId, item);
      return listOrgDocs<ScheduledReport>(orgId, 'scheduledReports');
    }
  } catch {
    // Fall back to DEMO localStorage
  }
  await delay(140);
  const current = readStore<ScheduledReport[]>(STORAGE_KEYS.schedules, INITIAL_SCHEDULES);
  const next: ScheduledReport = {
    ...item,
    id: `sch_${Date.now()}`,
    nextRun: 'Next cycle (DEMO)',
    lastStatus: 'Queued (DEMO)',
  };
  const updated = [next, ...current];
  writeStore(STORAGE_KEYS.schedules, updated);
  appendAuditLog({
    actor,
    role,
    action: 'Created scheduled report',
    category: 'Content',
    resource: item.name,
    details: `${item.frequency} to ${item.recipients.join(', ')}`,
    severity: 'info',
  });
  return updated;
}

export async function saveWhiteLabelSettings(
  settings: WhiteLabelSettings,
  actor: string,
  role: string
): Promise<WhiteLabelSettings> {
  try {
    const orgId = await resolveVerifiedOrgId();
    if (orgId) {
      await saveWhiteLabelSettingInFirestore(orgId, settings);
      return settings;
    }
  } catch {
    // Fall back to DEMO localStorage
  }
  await delay(140);
  writeStore(STORAGE_KEYS.whiteLabel, settings);
  appendAuditLog({
    actor,
    role,
    action: 'Updated white-label branding',
    category: 'Content',
    resource: settings.agencyName,
    details: `Updated colors (${settings.primaryColor} / ${settings.accentColor}) and footer.`,
    severity: 'info',
  });
  return settings;
}

// ---------------------------------------------------------------------------
// 8. Billing (no real payments)
// ---------------------------------------------------------------------------

export async function fetchBillingData(): Promise<{
  activePlanId: PlanDefinition['id'];
  plans: PlanDefinition[];
  usage: UsageMeter[];
  invoices: BillingInvoice[];
}> {
  await delay();
  return {
    activePlanId: 'professional',
    plans: PLAN_CATALOG,
    usage: INITIAL_USAGE,
    invoices: INITIAL_INVOICES,
  };
}

// ---------------------------------------------------------------------------
// 9. Audit Log & Privacy Center
// ---------------------------------------------------------------------------

export async function fetchSecurityAndPrivacy(): Promise<{
  auditLog: AuditLogEntry[];
  privacyRequests: PrivacyRequest[];
  consents: ConsentRecord[];
  retention: RetentionSettings;
}> {
  const orgId = await resolveVerifiedOrgId();
  let auditLog: AuditLogEntry[] = [];
  let privacyRequests: PrivacyRequest[] | null = null;
  let retention: RetentionSettings | null = null;

  if (orgId) {
    try {
      const docs = await listOrgDocs<AuditLogEntry>(orgId, 'auditLogs', 100);
      if (docs.length > 0) auditLog = docs;
    } catch {
      // Non-audit roles receive permission denied by firestore.rules — surface DEMO fallback cleanly
    }
    try {
      const docs = await listOrgDocs<PrivacyRequest>(orgId, 'privacyRequests', 50);
      if (docs.length > 0) privacyRequests = docs;
    } catch {
      // Keep DEMO fallback
    }
    try {
      const docVal = await getOrgSettingDoc<RetentionSettings>(orgId, 'retention');
      if (docVal) retention = docVal;
    } catch {
      // Keep DEMO fallback
    }
  }
  if (auditLog.length === 0) {
    await delay();
    auditLog = readStore<AuditLogEntry[]>(STORAGE_KEYS.audit, INITIAL_AUDIT);
  }
  return {
    auditLog,
    privacyRequests: privacyRequests ?? readStore<PrivacyRequest[]>(STORAGE_KEYS.privacyRequests, INITIAL_PRIVACY_REQUESTS),
    consents: INITIAL_CONSENTS,
    retention: retention ?? readStore<RetentionSettings>(STORAGE_KEYS.retention, INITIAL_RETENTION),
  };
}

export async function submitPrivacyRequest(
  req: { type: 'Data Export' | 'Data Deletion'; subjectEmail: string; clientName: string },
  actor: string,
  role: string
): Promise<{ privacyRequests: PrivacyRequest[]; auditLog: AuditLogEntry[] }> {
  try {
    const orgId = await resolveVerifiedOrgId();
    if (orgId) {
      await createPrivacyRequestInFirestore(orgId, { ...req, requestedBy: actor });
      const privacyRequests = await listOrgDocs<PrivacyRequest>(orgId, 'privacyRequests', 50);
      let auditLog: AuditLogEntry[] = [];
      try {
        auditLog = await listOrgDocs<AuditLogEntry>(orgId, 'auditLogs', 100);
      } catch {
        auditLog = readStore<AuditLogEntry[]>(STORAGE_KEYS.audit, INITIAL_AUDIT);
      }
      return {
        privacyRequests,
        auditLog: auditLog.length > 0 ? auditLog : readStore<AuditLogEntry[]>(STORAGE_KEYS.audit, INITIAL_AUDIT),
      };
    }
  } catch {
    // Fall back to DEMO localStorage
  }
  await delay(150);
  const current = readStore<PrivacyRequest[]>(STORAGE_KEYS.privacyRequests, INITIAL_PRIVACY_REQUESTS);
  const next: PrivacyRequest = {
    id: `prv_${Date.now()}`,
    type: req.type,
    subjectEmail: req.subjectEmail,
    clientName: req.clientName,
    requestedBy: actor,
    requestedAt: new Date().toISOString().slice(0, 10),
    status: 'Pending Review',
    dueDate: 'In 14 days (DPDP/GDPR SLA)',
  };
  const updated = [next, ...current];
  writeStore(STORAGE_KEYS.privacyRequests, updated);
  appendAuditLog({
    actor,
    role,
    action: `Submitted ${req.type} request`,
    category: 'Privacy',
    resource: req.subjectEmail,
    details: `Scoped to ${req.clientName} (DEMO queue — no real deletion executed).`,
    severity: req.type === 'Data Deletion' ? 'critical' : 'warning',
  });
  return {
    privacyRequests: updated,
    auditLog: readStore<AuditLogEntry[]>(STORAGE_KEYS.audit, INITIAL_AUDIT),
  };
}

export async function saveRetentionSettings(
  settings: RetentionSettings,
  actor: string,
  role: string
): Promise<{ retention: RetentionSettings; auditLog: AuditLogEntry[] }> {
  try {
    const orgId = await resolveVerifiedOrgId();
    if (orgId) {
      await saveRetentionSettingInFirestore(orgId, settings);
      let auditLog: AuditLogEntry[] = [];
      try {
        auditLog = await listOrgDocs<AuditLogEntry>(orgId, 'auditLogs', 100);
      } catch {
        auditLog = readStore<AuditLogEntry[]>(STORAGE_KEYS.audit, INITIAL_AUDIT);
      }
      return {
        retention: settings,
        auditLog: auditLog.length > 0 ? auditLog : readStore<AuditLogEntry[]>(STORAGE_KEYS.audit, INITIAL_AUDIT),
      };
    }
  } catch {
    // Fall back to DEMO localStorage
  }
  await delay(120);
  writeStore(STORAGE_KEYS.retention, settings);
  appendAuditLog({
    actor,
    role,
    action: 'Updated retention policy',
    category: 'Privacy',
    resource: 'Workspace retention',
    details: `Raw analytics ${settings.rawAnalyticsMonths}m · CRM ${settings.crmLeadMonths}m · Audit ${settings.auditLogYears}y`,
    severity: 'warning',
  });
  return {
    retention: settings,
    auditLog: readStore<AuditLogEntry[]>(STORAGE_KEYS.audit, INITIAL_AUDIT),
  };
}

// ---------------------------------------------------------------------------
// Stage 7 Helpers: Content creation/reschedule, Copilot feedback & approval handoff
// ---------------------------------------------------------------------------

const COPILOT_FEEDBACK_KEY = 'dmp_s7_copilot_feedback_v1';

export type CopilotFeedbackValue = 'up' | 'down';

export function loadCopilotFeedback(): Record<string, CopilotFeedbackValue> {
  return readStore<Record<string, CopilotFeedbackValue>>(COPILOT_FEEDBACK_KEY, {});
}

export function saveCopilotFeedback(
  insightId: string,
  value: CopilotFeedbackValue
): Record<string, CopilotFeedbackValue> {
  const current = loadCopilotFeedback();
  const next = { ...current, [insightId]: value };
  writeStore(COPILOT_FEEDBACK_KEY, next);
  return next;
}

export async function createContentPost(
  input: Omit<ContentPost, 'id' | 'updatedAt' | 'status'>,
  actor: string,
  role: string
): Promise<ContentPost[]> {
  await delay(120);
  const current = readStore<ContentPost[]>(STORAGE_KEYS.content, INITIAL_CONTENT);
  const post: ContentPost = {
    ...input,
    id: `cnt_${Date.now()}`,
    status: 'Draft',
    updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
  };
  const updated = [post, ...current];
  writeStore(STORAGE_KEYS.content, updated);
  appendAuditLog({
    actor,
    role,
    action: 'Created content draft',
    category: 'Content',
    resource: post.title,
    details: `${post.platform} · ${post.scheduledDate} ${post.scheduledTime} (DEMO — nothing published)`,
    severity: 'info',
  });
  return updated;
}

export async function rescheduleContentPost(
  postId: string,
  scheduledDate: string,
  scheduledTime: string,
  actor: string,
  role: string
): Promise<ContentPost[]> {
  await delay(100);
  const current = readStore<ContentPost[]>(STORAGE_KEYS.content, INITIAL_CONTENT);
  const updated = current.map((p) =>
    p.id === postId
      ? {
          ...p,
          scheduledDate,
          scheduledTime,
          updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
        }
      : p
  );
  writeStore(STORAGE_KEYS.content, updated);
  appendAuditLog({
    actor,
    role,
    action: 'Rescheduled content post',
    category: 'Content',
    resource: postId,
    details: `Moved to ${scheduledDate} ${scheduledTime} (DEMO)`,
    severity: 'info',
  });
  return updated;
}

export async function createPendingApprovalFromCopilot(
  insight: AiInsightCard,
  actor: string,
  role: string
): Promise<ApprovalItem> {
  await delay(120);
  const current = readStore<ApprovalItem[]>(STORAGE_KEYS.approvals, INITIAL_APPROVALS);
  const approval: ApprovalItem = {
    id: `apr_ai_${Date.now()}`,
    type: 'Budget Change',
    title: `AI suggestion: ${insight.title}`,
    clientName: insight.clientName,
    requester: actor,
    requesterRole: role as ApprovalItem['requesterRole'],
    requestedAt: new Date().toISOString().slice(0, 10),
    riskLevel: insight.confidence === 'Low' ? 'High' : 'Medium',
    status: 'Pending',
    beforeSummary: {
      Source: 'AI Copilot (DEMO)',
      Confidence: insight.confidence,
      Window: insight.dateRange,
    },
    afterSummary: {
      ProposedAction: insight.suggestedAction.slice(0, 90),
      Status: 'Awaiting human approval',
    },
    rationale: `${insight.summary} (AI-generated suggestion — requires human review before execution.)`,
  };
  writeStore(STORAGE_KEYS.approvals, [approval, ...current]);
  appendAuditLog({
    actor,
    role,
    action: 'Queued AI suggestion for approval',
    category: 'Approval',
    resource: approval.id,
    details: `From insight "${insight.title}" (${insight.clientName}) — DEMO`,
    severity: approval.riskLevel === 'High' ? 'warning' : 'info',
  });
  return approval;
}

