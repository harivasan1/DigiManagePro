export type DemoRole =
  | 'Platform Super Admin'
  | 'Agency Owner'
  | 'Agency Admin'
  | 'Marketing Manager'
  | 'Campaign Manager'
  | 'Analyst'
  | 'Content Manager'
  | 'Sales Executive'
  | 'Client Admin'
  | 'Client Viewer';

export type PermissionKey =
  | 'org:manage'
  | 'clients:view'
  | 'clients:manage'
  | 'campaigns:view'
  | 'campaigns:propose'
  | 'approvals:decide'
  | 'analytics:view'
  | 'costs:view'
  | 'reports:export'
  | 'crm:view'
  | 'crm:manage'
  | 'content:view'
  | 'content:manage'
  | 'automation:manage'
  | 'copilot:use'
  | 'integrations:manage'
  | 'billing:view'
  | 'billing:manage'
  | 'team:view'
  | 'security:audit';

export type PagePreviewState = 'ready' | 'loading' | 'empty' | 'error' | 'partial' | 'denied';

export type SupportedCurrency = 'INR' | 'USD' | 'EUR' | 'GBP';

export type DataFreshness = 'Fresh' | 'Delayed' | 'Partial' | 'Sampled' | 'Missing';

export type SidebarSectionId =
  | 'overview'
  | 'clients'
  | 'campaigns'
  | 'analytics'
  | 'leads'
  | 'content'
  | 'reports'
  | 'approvals'
  | 'automation'
  | 'ai-copilot'
  | 'integrations'
  | 'billing'
  | 'team-roles'
  | 'admin'
  | 'settings';

export interface NavItemConfig {
  id: SidebarSectionId;
  label: string;
  path: string;
  group: 'Core' | 'Growth' | 'Intelligence' | 'Operations';
  requiredPermission?: PermissionKey;
  stepNumber: number;
  stepTitle: string;
}

export interface DemoClient {
  id: string;
  name: string;
  industry: string;
  currency: SupportedCurrency;
  timezone: string;
  health: 'On Track' | 'Watch' | 'At Risk';
  monthlyBudget: number;
  lastUpdated: string;
}

export interface DateRangeOption {
  id: 'last_7d' | 'last_14d' | 'last_30d' | 'mtd' | 'last_quarter';
  label: string;
  startDate: string;
  endDate: string;
}

export interface MetricMetadata {
  definition: string;
  source: string;
  dateRange: string;
  timezone: string;
  currency?: SupportedCurrency;
  attributionWindow?: string;
  lastUpdated: string;
  freshness: DataFreshness;
  governanceNote?: string;
}

export interface DemoKpiItem {
  id: string;
  label: string;
  value: string;
  deltaLabel: string;
  deltaDirection: 'up' | 'down' | 'neutral';
  deltaGood: boolean;
  meta: MetricMetadata;
}

export interface DemoTrendPoint {
  date: string;
  googleSpend: number;
  metaSpend: number;
  adClicks: number;
  ga4Sessions: number;
  platformConversions: number;
  crmLeads: number;
}

export interface DemoTableRow {
  id: string;
  campaign: string;
  clientName: string;
  channel: 'Google Ads' | 'Meta Ads';
  status: 'Active' | 'Paused' | 'Learning';
  spend: number;
  adClicks: number;
  ga4Sessions: number;
  platformConversions: number;
  crmLeads: number;
  attributionWindow: string;
  freshness: DataFreshness;
  lastUpdated: string;
}

export interface DemoNotification {
  id: string;
  title: string;
  description: string;
  severity: 'info' | 'warning' | 'success' | 'error';
  timeLabel: string;
  read: boolean;
  targetPath: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'info' | 'success' | 'warning' | 'error';
}

export interface ModuleSpec {
  id: number;
  name: string;
  phase: 'MVP' | 'Later';
  gated?: boolean;
  purpose: string;
  roles: DemoRole[];
  dataSources: string[];
  metrics: { name: string; definition: string }[];
  charts: string[];
  filters: string[];
  drillDowns: string[];
  actions: string[];
  states: {
    empty: string;
    error: string;
    partial: string;
  };
  refreshFrequency: string;
  acceptanceCriteria: string[];
}
