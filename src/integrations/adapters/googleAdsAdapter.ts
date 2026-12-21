import { httpsCallable } from 'firebase/functions';
import { functions } from '../../lib/firebase';
import {
  buildIdempotencyKey,
  buildProviderError,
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
  ProviderError,
  RefreshTokenResult,
  RevokeResult,
} from '../types';

/**
 * Pure GAQL query builders for Google Ads v26 `googleAds:searchStream`.
 *
 * IMPORTANT:
 * Developer tokens were sunset on 9 Sep 2026. Do NOT send a `developer-token`
 * header. Access levels (Explorer, Basic, Standard) are enforced per Google
 * Cloud project automatically via OAuth identity.
 */
export function buildGoogleAdsGaqlQuery(level: MetricLevel, range: DateRangeInput): string {
  const dateClause = `segments.date BETWEEN '${range.startDate}' AND '${range.endDate}'`;
  switch (level) {
    case 'customer':
    case 'account':
      return [
        'SELECT',
        '  customer.id, customer.descriptive_name, customer.currency_code, customer.time_zone,',
        '  segments.date, metrics.impressions, metrics.clicks, metrics.interactions,',
        '  metrics.cost_micros, metrics.conversions, metrics.conversions_value',
        'FROM customer',
        `WHERE ${dateClause}`,
      ].join('\n');
    case 'ad':
      return [
        'SELECT',
        '  segments.date, campaign.id, campaign.name, ad_group.id, ad_group.name,',
        '  ad_group_ad.ad.id, ad_group_ad.ad.name,',
        '  metrics.impressions, metrics.clicks, metrics.interactions,',
        '  metrics.cost_micros, metrics.conversions, metrics.conversions_value',
        'FROM ad_group_ad',
        `WHERE ${dateClause} AND campaign.status != 'REMOVED'`,
      ].join('\n');
    case 'ad_group':
      return [
        'SELECT',
        '  segments.date, campaign.id, campaign.name, ad_group.id, ad_group.name,',
        '  metrics.impressions, metrics.clicks, metrics.interactions,',
        '  metrics.cost_micros, metrics.conversions, metrics.conversions_value',
        'FROM ad_group',
        `WHERE ${dateClause} AND ad_group.status != 'REMOVED'`,
      ].join('\n');
    default:
      return [
        'SELECT',
        '  segments.date, campaign.id, campaign.name, campaign.status,',
        '  metrics.impressions, metrics.clicks, metrics.interactions,',
        '  metrics.cost_micros, metrics.conversions, metrics.conversions_value',
        'FROM campaign',
        `WHERE ${dateClause} AND campaign.status != 'REMOVED'`,
      ].join('\n');
  }
}

export function buildGoogleAdsSearchStreamUrl(
  customerId: string,
  version: string = PROVIDER_API_VERSIONS.google_ads
): string {
  const cleanCustomerId = customerId.replace(/[^0-9]/g, '');
  return `https://googleads.googleapis.com/${version}/customers/${cleanCustomerId}/googleAds:searchStream`;
}

/**
 * Headers for Google Ads v26+ — deliberately omits deprecated `developer-token`.
 */
export function buildGoogleAdsRequestHeaders(accessToken: string, loginCustomerId?: string): Record<string, string> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  };
  if (loginCustomerId) {
    headers['login-customer-id'] = loginCustomerId.replace(/[^0-9]/g, '');
  }
  return headers;
}

export function mapGoogleAdsError(rawError: unknown, httpStatus?: number): ProviderError {
  const serialized = typeof rawError === 'string' ? rawError : JSON.stringify(rawError ?? '');
  if (
    serialized.includes('AUTHORIZATION_ERROR') ||
    serialized.includes('USER_PERMISSION_DENIED') ||
    httpStatus === 403
  ) {
    return buildProviderError(
      'AUTHORIZATION_ERROR',
      'Google Ads',
      'Google Ads returned AUTHORIZATION_ERROR. Confirm this user can access the customer ID and that your Google Cloud project has Explorer, Basic, or Standard access.',
      httpStatus ?? 403
    );
  }
  if (
    serialized.includes('RESOURCE_EXHAUSTED') ||
    serialized.includes('QUOTA_ERROR') ||
    httpStatus === 429
  ) {
    return buildProviderError(
      'QUOTA_EXCEEDED',
      'Google Ads',
      'Google Ads API quota exceeded for your Google Cloud project tier. Retry later or request a Basic/Standard access level upgrade.',
      httpStatus ?? 429
    );
  }
  if (serialized.includes('UNAUTHENTICATED') || httpStatus === 401) {
    return buildProviderError('TOKEN_EXPIRED', 'Google Ads', undefined, 401);
  }
  return buildProviderError('PROVIDER_UNAVAILABLE', 'Google Ads', serialized.slice(0, 260), httpStatus);
}

/**
 * Feature-flagged browser client adapter.
 * All OAuth tokens remain inside Cloud Functions + Secret Manager — never in browser memory.
 */
export class LiveGoogleAdsAdapter implements ProviderAdapter {
  readonly providerId = 'google_ads' as const;
  readonly apiVersion = PROVIDER_API_VERSIONS.google_ads;
  readonly mode = 'live' as const;
  readonly minimumScopes = PROVIDER_MIN_SCOPES.google_ads;
  readonly defaultAccessTier = 'Explorer' as const;

  async connect(req: ConnectRequest): Promise<ConnectResult> {
    const fn = httpsCallable<ConnectRequest, ConnectResult>(functions, 'oauthStart');
    const res = await fn({
      ...req,
      requestedScopes: [...this.minimumScopes],
      // providerId passed via wrapper or backend call
      ...({ providerId: this.providerId } as object),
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
      gaql: buildGoogleAdsGaqlQuery(level, range),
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
