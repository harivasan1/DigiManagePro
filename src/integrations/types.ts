export type CoreProviderId = 'google_ads' | 'meta_ads' | 'ga4';
export type AllProviderId = CoreProviderId | 'search_console' | 'business_profile';

export type MetricLevel = 'customer' | 'account' | 'campaign' | 'ad_group' | 'ad' | 'property';
export type DataMode = 'demo' | 'live';

export type ProviderAccessTier =
  | 'Explorer'
  | 'Basic'
  | 'Standard'
  | 'Limited access'
  | 'Full Access'
  | 'Approval required'
  | 'Read-only (Standard)'
  | 'Unverified (DEMO)';

export type ProviderErrorCode =
  | 'AUTHORIZATION_ERROR'
  | 'TOKEN_EXPIRED'
  | 'ACCESS_REVOKED'
  | 'QUOTA_EXCEEDED'
  | 'RATE_LIMITED'
  | 'LIMITED_ACCESS'
  | 'APPROVAL_REQUIRED'
  | 'FEATURE_FLAG_OFF'
  | 'PROVIDER_UNAVAILABLE'
  | 'INVALID_RESPONSE';

export interface ProviderError {
  code: ProviderErrorCode;
  title: string;
  detail: string;
  nextStep: string;
  retryable: boolean;
  httpStatus?: number;
}

export interface DateRangeInput {
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  timezone: string;
  currency: 'INR' | 'USD' | 'EUR' | 'GBP';
}

export interface AdapterContext {
  orgId: string;
  clientId: string;
  accountId?: string;
  connectionId?: string;
  actorUid?: string;
  mode: DataMode;
}

export interface ProviderAccount {
  id: string;
  name: string;
  currency: 'INR' | 'USD' | 'EUR' | 'GBP';
  timezone: string;
  status: 'active' | 'paused' | 'restricted';
  parentId?: string;
  accessTier: ProviderAccessTier;
  isDemo: boolean;
}

export interface ConnectRequest {
  orgId: string;
  clientId: string;
  redirectOrigin: string;
  requestedScopes?: string[];
}

export interface ConnectResult {
  mode: DataMode;
  status: 'connected' | 'pending_oauth' | 'approval_required' | 'feature_flag_off';
  authorizationUrl?: string;
  stateExpiresAt?: string;
  scopesRequested: string[];
  accessTier: ProviderAccessTier;
  message: string;
}

export interface RefreshTokenResult {
  mode: DataMode;
  tokenHealth: 'Healthy' | 'Expiring soon' | 'Expired' | 'Revoked';
  expiresAt?: string;
  rotatedAt: string;
  storedIn: 'secret_manager' | 'mock_memory';
}

export interface RevokeResult {
  mode: DataMode;
  revoked: boolean;
  revokedAt: string;
  secretDeleted: boolean;
  message: string;
}

export interface QuotaSnapshot {
  tokensPerDayRemaining?: number;
  tokensPerHourRemaining?: number;
  concurrentRequestsRemaining?: number;
  note: string;
}

export interface HealthResult {
  providerId: CoreProviderId;
  mode: DataMode;
  apiVersion: string;
  status: 'healthy' | 'degraded' | 'error' | 'disconnected' | 'limited_access';
  tokenHealth: 'Healthy' | 'Expiring soon' | 'Expired' | 'Revoked' | 'Quota hit' | 'Not connected';
  accessTier: ProviderAccessTier;
  checkedAt: string;
  latencyMs: number;
  quota?: QuotaSnapshot;
  error?: ProviderError;
}

/**
 * Raw provider response envelope saved FIRST to restricted Firestore collection
 * `organizations/{orgId}/rawProviderResponses/{rawId}` before normalization.
 */
export interface RawProviderEnvelope<TPayload = unknown> {
  rawId: string;
  orgId: string;
  clientId: string;
  accountId: string;
  source: CoreProviderId;
  apiVersion: string;
  level: MetricLevel;
  rangeStart: string;
  rangeEnd: string;
  timezone: string;
  currency: string;
  attributionWindow: string;
  fetchedAt: string;
  idempotencyKey: string;
  quota?: QuotaSnapshot;
  isLive: boolean;
  payload: TPayload;
}

/**
 * Normalized metric record adhering strictly to src/config/metrics.ts rules:
 * - Never sums reach across platforms (reachGoogle & reachMeta remain separate fields)
 * - Never mixes ad clicks (linkClicks / allClicks) with GA4 sessions (ga4Sessions)
 * - Separates platform conversions from CRM-confirmed leads
 */
export interface NormalizedMetricRecord {
  id: string;
  orgId: string;
  clientId: string;
  accountId: string;
  entityId: string;
  entityName: string;
  level: MetricLevel;
  source: CoreProviderId;
  providerDate: string; // YYYY-MM-DD in provider timezone
  fetchedAt: string; // ISO-8601
  timezone: string;
  currency: string;
  attributionWindow: string;
  apiVersion: string;
  freshness: 'Live' | 'Fresh' | 'Delayed' | 'Incomplete' | 'Demo';
  isLive: boolean;
  // Paid media non-cost metrics (readable by Analysts)
  impressions?: number;
  linkClicks?: number;
  allClicks?: number;
  reachGoogle?: number; // Strictly scoped to Google Ads — NEVER sum with reachMeta
  reachMeta?: number; // Strictly scoped to Meta Ads — NEVER sum with reachGoogle
  platformConversions?: number;
  // Cost-restricted fields (stored separately in private/costs in Firestore!)
  spend?: number;
  platformConversionValue?: number;
  // GA4 website analytics metrics (NEVER mixed with ad clicks)
  ga4Sessions?: number;
  ga4ActiveUsers?: number;
  ga4EngagedSessions?: number;
  ga4KeyEvents?: number;
}

export interface FetchMetricsResult {
  raw: RawProviderEnvelope;
  normalized: NormalizedMetricRecord[];
  nextPageToken?: string;
  quota?: QuotaSnapshot;
  asyncJobId?: string;
  error?: ProviderError;
}

export interface SyncJobRecord {
  id: string;
  orgId: string;
  clientId: string;
  providerId: CoreProviderId;
  accountId: string;
  idempotencyKey: string;
  status: 'queued' | 'running' | 'succeeded' | 'retrying' | 'failed';
  dataMode: DataMode;
  apiVersion: string;
  startedAt: string;
  finishedAt?: string;
  attempts: number;
  rowsRaw: number;
  rowsNormalized: number;
  errors: string[];
  rangeStart: string;
  rangeEnd: string;
  quotaNote?: string;
}

/**
 * Shared provider adapter interface implemented by Google Ads, GA4, and Meta
 * (both mock/DEMO adapters and feature-flagged live adapters).
 */
export interface ProviderAdapter {
  readonly providerId: CoreProviderId;
  readonly apiVersion: string;
  readonly mode: DataMode;
  readonly minimumScopes: readonly string[];
  readonly defaultAccessTier: ProviderAccessTier;

  connect(req: ConnectRequest): Promise<ConnectResult>;
  listAccounts(ctx: AdapterContext): Promise<ProviderAccount[]>;
  fetchMetrics(
    ctx: AdapterContext,
    range: DateRangeInput,
    level: MetricLevel,
    pageToken?: string
  ): Promise<FetchMetricsResult>;
  refreshToken(ctx: AdapterContext): Promise<RefreshTokenResult>;
  revoke(ctx: AdapterContext): Promise<RevokeResult>;
  health(ctx: AdapterContext): Promise<HealthResult>;
}
