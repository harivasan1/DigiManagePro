import { httpsCallable } from 'firebase/functions';
import { functions } from '../../lib/firebase';
import {
  buildIdempotencyKey,
  PROVIDER_API_VERSIONS,
  PROVIDER_MIN_SCOPES,
} from '../config';
import type {
  AdapterContext,
  ConnectRequest,
  ConnectResult,
  DateRangeInput,
  FetchMetricsResult,
  HealthResult,
  MetricLevel,
  ProviderAccount,
  ProviderAdapter,
  RefreshTokenResult,
  RevokeResult,
} from '../types';

export const META_GRAPH_BASE = 'https://graph.facebook.com';

/**
 * Approved Meta Insights fields for v27.0.
 * Deliberately excludes deprecated reach metrics (no `reach_estimated`,
 * `estimated_ad_recallers`, `unique_social_clicks`, etc.).
 */
export const META_INSIGHTS_FIELDS = [
  'date_start',
  'date_stop',
  'campaign_id',
  'campaign_name',
  'ad_id',
  'ad_name',
  'spend',
  'impressions',
  'reach',
  'clicks',
  'inline_link_clicks',
  'actions',
  'action_values',
] as const;

export const DEPRECATED_META_FIELDS = [
  'reach_estimated',
  'estimated_ad_recallers',
  'unique_social_clicks',
  'social_reach',
] as const;

function normalizeAdAccountId(accountId: string): string {
  const digits = accountId.replace(/^act_/, '').replace(/[^0-9]/g, '');
  return `act_${digits}`;
}

/**
 * Guarantees Meta API version (`v27.0`) is ALWAYS embedded in every Graph URL.
 */
export function buildMetaVersionedUrl(
  path: string,
  version: string = PROVIDER_API_VERSIONS.meta_ads
): string {
  const cleanPath = path.replace(/^\/+/, '');
  return `${META_GRAPH_BASE}/${version}/${cleanPath}`;
}

export function buildMetaAsyncInsightsJobUrl(
  accountId: string,
  version: string = PROVIDER_API_VERSIONS.meta_ads
): string {
  return buildMetaVersionedUrl(`${normalizeAdAccountId(accountId)}/insights`, version);
}

export function buildMetaAsyncJobStatusUrl(
  reportRunId: string,
  version: string = PROVIDER_API_VERSIONS.meta_ads
): string {
  return buildMetaVersionedUrl(`${reportRunId.replace(/[^0-9]/g, '')}`, version);
}

export function buildMetaAsyncJobResultsUrl(
  reportRunId: string,
  afterCursor?: string,
  version: string = PROVIDER_API_VERSIONS.meta_ads
): string {
  const base = buildMetaVersionedUrl(`${reportRunId.replace(/[^0-9]/g, '')}/insights`, version);
  const qs = new URLSearchParams({ limit: '500' });
  if (afterCursor) qs.set('after', afterCursor);
  return `${base}?${qs.toString()}`;
}

export function buildMetaInsightsParams(range: DateRangeInput, level: MetricLevel) {
  const metaLevel = level === 'ad' ? 'ad' : level === 'account' ? 'account' : 'campaign';
  return {
    level: metaLevel,
    time_increment: '1',
    time_range: JSON.stringify({ since: range.startDate, until: range.endDate }),
    fields: META_INSIGHTS_FIELDS.join(','),
    async: true,
    use_unified_attribution_setting: true,
  };
}

/**
 * Polls a Meta async Insights job until completion (`Job Completed`) or timeout.
 */
export async function pollMetaAsyncJob(
  checkStatus: () => Promise<{ async_status: string; async_percent_completion: number }>,
  options: { maxPolls?: number; intervalMs?: number; sleepFn?: (ms: number) => Promise<void> } = {}
): Promise<'completed' | 'failed' | 'timeout'> {
  const maxPolls = options.maxPolls ?? 10;
  const intervalMs = options.intervalMs ?? 1500;
  const sleep = options.sleepFn ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));

  for (let i = 0; i < maxPolls; i++) {
    const status = await checkStatus();
    if (status.async_status === 'Job Completed') return 'completed';
    if (status.async_status === 'Job Failed' || status.async_status === 'Job Skipped') return 'failed';
    if (i < maxPolls - 1) await sleep(intervalMs);
  }
  return 'timeout';
}

/**
 * Feature-flagged Meta Marketing API v27.0 client adapter.
 * System user or long-lived tokens live exclusively in Secret Manager via Cloud Functions.
 * Shows "Limited access" clearly until Full Access is granted.
 */
export class LiveMetaAdsAdapter implements ProviderAdapter {
  readonly providerId = 'meta_ads' as const;
  readonly apiVersion = PROVIDER_API_VERSIONS.meta_ads;
  readonly mode = 'live' as const;
  readonly minimumScopes = PROVIDER_MIN_SCOPES.meta_ads;
  readonly defaultAccessTier = 'Limited access' as const;

  async connect(req: ConnectRequest): Promise<ConnectResult> {
    const fn = httpsCallable<Record<string, unknown>, ConnectResult>(functions, 'oauthStart');
    const res = await fn({
      ...req,
      providerId: this.providerId,
      requestedScopes: [...this.minimumScopes],
    });
    return res.data;
  }

  async listAccounts(ctx: AdapterContext): Promise<ProviderAccount[]> {
    const fn = httpsCallable<AdapterContext & { providerId: string }, { accounts: ProviderAccount[] }>(
      functions,
      'providerListAccounts'
    );
    const res = await fn({ ...ctx, providerId: this.providerId });
    return res.data.accounts;
  }

  async fetchMetrics(
    ctx: AdapterContext,
    range: DateRangeInput,
    level: MetricLevel,
    pageToken?: string
  ): Promise<FetchMetricsResult> {
    const idempotencyKey = buildIdempotencyKey({
      orgId: ctx.orgId,
      clientId: ctx.clientId,
      providerId: this.providerId,
      accountId: ctx.accountId ?? '',
      rangeStart: range.startDate,
      rangeEnd: range.endDate,
      level,
    });
    const fn = httpsCallable<Record<string, unknown>, FetchMetricsResult>(functions, 'providerFetchMetrics');
    const res = await fn({
      ...ctx,
      providerId: this.providerId,
      range,
      level,
      insightsParams: buildMetaInsightsParams(range, level),
      idempotencyKey,
      pageToken,
    });
    return res.data;
  }

  async refreshToken(ctx: AdapterContext): Promise<RefreshTokenResult> {
    const fn = httpsCallable<AdapterContext & { providerId: string }, RefreshTokenResult>(
      functions,
      'oauthRefresh'
    );
    const res = await fn({ ...ctx, providerId: this.providerId });
    return res.data;
  }

  async revoke(ctx: AdapterContext): Promise<RevokeResult> {
    const fn = httpsCallable<AdapterContext & { providerId: string }, RevokeResult>(
      functions,
      'oauthRevoke'
    );
    const res = await fn({ ...ctx, providerId: this.providerId });
    return res.data;
  }

  async health(ctx: AdapterContext): Promise<HealthResult> {
    const fn = httpsCallable<AdapterContext & { providerId: string }, HealthResult>(
      functions,
      'providerHealth'
    );
    const res = await fn({ ...ctx, providerId: this.providerId });
    return res.data;
  }
}
