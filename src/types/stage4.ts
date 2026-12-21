import type { DemoRole, SupportedCurrency } from './app';

export type IntegrationProviderId =
  | 'google_ads'
  | 'meta_ads'
  | 'ga4'
  | 'search_console'
  | 'business_profile';

export type IntegrationConnectionStatus =
  | 'connected'
  | 'disconnected'
  | 'error_expired'
  | 'error_revoked'
  | 'error_quota';

export interface IntegrationItem {
  id: IntegrationProviderId;
  name: string;
  vendor: 'Google' | 'Meta';
  category: string;
  status: IntegrationConnectionStatus;
  approvalRequired?: boolean;
  approvalNote?: string;
  accountLabel?: string;
  scopesRequested: string[];
  lastSync: string;
  tokenHealth: 'Healthy' | 'Expiring soon' | 'Expired' | 'Revoked' | 'Quota hit' | 'Not connected';
  syncFrequency: string;
  errorTitle?: string;
  errorDetail?: string;
  nextStep?: string;
  apiVersion?: string;
  accessTier?: string;
  dataMode?: 'demo' | 'live';
  featureFlagEnabled?: boolean;
  quotaSummary?: string;
  lastErrorCode?: string;
  secretRefName?: string;
  isDemoAdapter: boolean;
}

export type LeadStage = 'New' | 'Contacted' | 'Qualified' | 'Proposal' | 'Won' | 'Lost';
export type LeadPriority = 'High' | 'Medium' | 'Low';
export type ConsentStatus = 'Granted' | 'Pending' | 'Withdrawn';

export interface LeadActivity {
  id: string;
  timestamp: string;
  actor: string;
  summary: string;
  type: 'note' | 'stage' | 'call' | 'consent' | 'email';
}

export interface CrmLead {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  clientId: string;
  clientName: string;
  stage: LeadStage;
  priority: LeadPriority;
  owner: string;
  dueDate: string;
  estimatedValueInr: number;
  utmSource: string;
  utmCampaign: string;
  utmMedium: string;
  channel: 'Google Ads' | 'Meta Ads' | 'Organic' | 'Referral';
  consentStatus: ConsentStatus;
  consentUpdatedAt: string;
  duplicateOfId?: string;
  duplicateReason?: string;
  activities: LeadActivity[];
}

export interface PlatformVsCrmSummary {
  platformReportedConversions: number;
  crmConfirmedLeads: number;
  qualifiedLeads: number;
  wonDeals: number;
  note: string;
}

export type ContentStatus = 'Draft' | 'In Review' | 'Approved' | 'Scheduled';
export type ContentPlatform = 'Instagram' | 'LinkedIn' | 'Facebook' | 'YouTube Shorts' | 'GBP Post';

export interface ContentPost {
  id: string;
  title: string;
  clientId: string;
  clientName: string;
  platform: ContentPlatform;
  publishSupport: 'Direct API (when approved)' | 'Draft / manual handoff' | 'Gated (approval required)';
  scheduledDate: string; // YYYY-MM-DD
  scheduledTime: string; // HH:mm
  status: ContentStatus;
  assignee: string;
  caption: string;
  reviewerNote?: string;
  updatedAt: string;
}

export type CopilotConfidence = 'High' | 'Medium' | 'Low';

export interface AiInsightCard {
  id: string;
  title: string;
  clientName: string;
  summary: string;
  evidence: string[];
  dateRange: string;
  caveats: string;
  confidence: CopilotConfidence;
  suggestedAction: string;
  status: 'Pending Review' | 'Approved' | 'Rejected';
  decisionReason?: string;
  generatedAt: string;
}

export interface CopilotChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  dateRange?: string;
  evidence?: string[];
  caveat?: string;
  confidence?: CopilotConfidence;
}

export type ApprovalType = 'Budget Change' | 'Campaign Pause' | 'Report Send' | 'Content Publish';
export type RiskLevel = 'High' | 'Medium' | 'Low';
export type ApprovalStatus = 'Pending' | 'Approved' | 'Rejected';

export interface ApprovalItem {
  id: string;
  type: ApprovalType;
  title: string;
  clientName: string;
  requester: string;
  requesterRole: DemoRole;
  requestedAt: string;
  riskLevel: RiskLevel;
  status: ApprovalStatus;
  beforeSummary: Record<string, string>;
  afterSummary: Record<string, string>;
  rationale: string;
  decisionBy?: string;
  decisionAt?: string;
  decisionReason?: string;
}

export type AutomationActionKind = 'Notification' | 'Recommendation' | 'Execution (requires approval)';

export interface AutomationRule {
  id: string;
  name: string;
  clientScope: string;
  metric: string;
  condition: 'exceeds' | 'drops below' | 'increases by %' | 'is delayed more than';
  threshold: string;
  channel: 'In-App' | 'Email' | 'Slack (planned)' | 'WhatsApp (planned)';
  recipient: string;
  actionKind: AutomationActionKind;
  enabled: boolean;
  lastTriggered: string;
  requiresApproval: boolean;
}

export interface ReportTemplate {
  id: string;
  name: string;
  category: 'Executive' | 'Paid Ads' | 'GA4 & Web' | 'Lead Attribution';
  description: string;
  sections: string[];
  lastGenerated: string;
}

export interface ScheduledReport {
  id: string;
  name: string;
  templateId: string;
  clientName: string;
  frequency: 'Weekly' | 'Bi-weekly' | 'Monthly';
  nextRun: string;
  recipients: string[];
  active: boolean;
  lastStatus: 'Preview ready' | 'Queued (DEMO)' | 'Paused';
}

export interface WhiteLabelSettings {
  agencyName: string;
  logoText: string;
  primaryColor: string;
  accentColor: string;
  footerText: string;
  customDomainNote: string;
  showDemoWatermark: boolean;
}

export interface PlanDefinition {
  id: 'trial' | 'starter' | 'professional' | 'agency' | 'enterprise';
  name: string;
  monthlyInrLabel: string;
  monthlyUsdLabel: string;
  audience: string;
  clientsLimit: string;
  seatsLimit: string;
  integrationsLimit: string;
  syncFrequency: string;
  aiQuota: string;
  features: string[];
  recommended?: boolean;
}

export interface UsageMeter {
  id: string;
  label: string;
  used: number;
  limit: number;
  unit: string;
  overageAlert?: boolean;
}

export interface BillingInvoice {
  id: string;
  invoiceNumber: string;
  date: string;
  period: string;
  planName: string;
  subtotalInr: number;
  gstRatePct: number;
  gstAmountInr: number;
  totalInr: number;
  gstin: string;
  sacCode: string;
  status: 'Paid (DEMO)' | 'Draft (DEMO)';
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  action: string;
  category: 'Approval' | 'Integration' | 'CRM' | 'Content' | 'Automation' | 'Privacy' | 'Billing' | 'Auth';
  resource: string;
  details: string;
  severity: 'info' | 'warning' | 'critical';
}

export interface PrivacyRequest {
  id: string;
  type: 'Data Export' | 'Data Deletion';
  subjectEmail: string;
  clientName: string;
  requestedBy: string;
  requestedAt: string;
  status: 'Pending Review' | 'In Progress' | 'Completed (DEMO)';
  dueDate: string;
}

export interface ConsentRecord {
  id: string;
  contactName: string;
  email: string;
  source: string;
  purpose: string;
  status: ConsentStatus;
  capturedAt: string;
  updatedAt: string;
  channel: 'Web Form' | 'Meta Lead Form' | 'Google Lead Extension' | 'Manual Import';
}

export interface RetentionSettings {
  rawAnalyticsMonths: number;
  crmLeadMonths: number;
  auditLogYears: number;
  exportedReportsDays: number;
  currencyDefault: SupportedCurrency;
}
