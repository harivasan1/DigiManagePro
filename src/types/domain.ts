export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';
export type PlanTier = 'Trial' | 'Starter' | 'Professional' | 'Agency' | 'Enterprise';
export type FreshnessState = 'Fresh' | 'Delayed' | 'Partial' | 'Sampled' | 'Thresholded' | 'Missing' | 'DEMO';

export type RoleName =
  | 'Super Admin'
  | 'Agency Owner'
  | 'Agency Admin'
  | 'Marketing Manager'
  | 'Campaign Manager'
  | 'Analyst'
  | 'Content Manager'
  | 'Sales Executive'
  | 'Client Admin'
  | 'Client Viewer';

export type NavSectionId =
  | 'overview'
  | 'clients'
  | 'campaigns'
  | 'analytics'
  | 'crm'
  | 'content'
  | 'copilot'
  | 'approvals'
  | 'reports'
  | 'portal'
  | 'automation'
  | 'integrations'
  | 'billing'
  | 'team'
  | 'governance';

export interface WorkspaceRecord {
  id: string;
  name: string;
  ownerUid: string;
  planTier: PlanTier;
  defaultCurrency: CurrencyCode;
  defaultTimezone: string;
  dataRegion: string;
  demoSeeded: boolean;
  brandAccent?: string;
}

export interface ClientRecord {
  id: string;
  workspaceId: string;
  ownerUid: string;
  name: string;
  industry: string;
  currency: CurrencyCode;
  timezone: string;
  status: 'Active' | 'Paused' | 'Archived';
  portalEnabled: boolean;
  monthlyBudget: number;
  isDemo: boolean;
}

export interface CampaignRecord {
  id: string;
  workspaceId: string;
  clientId: string;
  ownerUid: string;
  provider: 'Google Ads' | 'Meta Ads';
  name: string;
  objective: string;
  status: 'Active' | 'Paused' | 'Draft';
  dailyBudget: number;
  spend: number;
  impressions?: number;
  clicks: number;
  platformConversions: number;
  platformConversionValue?: number;
  ga4Sessions?: number;
  currency: CurrencyCode;
  attributionWindow: string;
  freshness: FreshnessState;
  apiVersion?: string;
  isDemo: boolean;
}

export type LeadStage = 'New' | 'Contacted' | 'Qualified' | 'Proposal' | 'Won' | 'Lost';

export interface LeadRecord {
  id: string;
  workspaceId: string;
  clientId: string;
  ownerUid: string;
  fullName: string;
  company?: string;
  sourceChannel: string;
  stage: LeadStage;
  dealValue: number;
  currency: CurrencyCode;
  assigneeName?: string;
  consentStatus: 'Granted' | 'Pending' | 'Withdrawn';
  consentSource: string;
  notes?: string;
  isDemo: boolean;
}

export interface ContentRecord {
  id: string;
  workspaceId: string;
  clientId: string;
  ownerUid: string;
  title: string;
  channel: 'Instagram' | 'Facebook' | 'LinkedIn' | 'Google Business';
  scheduledDate: string;
  status: 'Draft' | 'In Review' | 'Approved' | 'Scheduled';
  caption: string;
  authorName: string;
  isDemo: boolean;
}

export interface ApprovalRecord {
  id: string;
  workspaceId: string;
  clientId: string;
  ownerUid: string;
  type: 'Campaign Change' | 'Budget Shift' | 'AI Recommendation' | 'Content Publish';
  title: string;
  targetName: string;
  beforeSummary: string;
  afterSummary: string;
  evidenceNote: string;
  caveat?: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  requestedBy: string;
  reviewerNote?: string;
  isDemo: boolean;
}

export interface AuditLogRecord {
  id: string;
  workspaceId: string;
  ownerUid: string;
  actorName: string;
  actorRole: string;
  action: string;
  resource: string;
  summary: string;
  createdAtLabel?: string;
}

export interface PrivacyRequestRecord {
  id: string;
  workspaceId: string;
  ownerUid: string;
  requestType: 'Access' | 'Correction' | 'Erasure' | 'Grievance';
  subjectLabel: string;
  regulation: 'India DPDP' | 'EU GDPR';
  status: 'Received' | 'Verified' | 'In Progress' | 'Completed';
  notes?: string;
}

export interface CopilotEvidenceItem {
  source: string;
  metric: string;
  value: string;
  note: string;
}

export interface CopilotProposedAction {
  hasAction: boolean;
  type: 'Campaign Change' | 'Budget Shift' | 'AI Recommendation';
  title: string;
  targetName: string;
  beforeSummary: string;
  afterSummary: string;
  rationale: string;
}

export interface CopilotResponse {
  answer: string;
  confidence: 'high' | 'medium' | 'low' | 'insufficient_data';
  evidence: CopilotEvidenceItem[];
  caveats: string[];
  proposedAction: CopilotProposedAction;
  meta: {
    model: string;
    analyzedAt: string;
    isDemoContext: boolean;
  };
}

export interface AutomationRuleRecord {
  id: string;
  workspaceId: string;
  ownerUid: string;
  name: string;
  metric: 'Budget Pacing %' | 'Platform CPA Spike %' | 'Consent Withdrawn Count' | 'Pending Approvals';
  threshold: number;
  channel: 'In-App Alert' | 'In-App + Email' | 'Approvals Draft';
  cooldownHours: number;
  enabled: boolean;
}

export interface TeamInviteRecord {
  id: string;
  workspaceId: string;
  ownerUid: string;
  inviteeName: string;
  role: RoleName;
  scopeLabel: string;
  status: 'Draft' | 'Pending Verification' | 'Revoked';
}

