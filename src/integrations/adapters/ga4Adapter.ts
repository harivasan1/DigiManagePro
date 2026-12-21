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
import { ConcurrencyLimiter, HttpStatusError, withExponentialBackoff } from './retry';

export const GA4_DEFAULT_CONCURRENCY = 3;

export function buildGa4RunReportUrl(
  propertyId: string,
  version: string = PROVIDER_API_VERSIONS.ga4
): string {
  const cleanId = propertyId.replace(/^properties\//, '').replace(/[^0-9]/g, '');
  return `https://analyticsdata.googleapis.com/${version}/properties/${cleanId}:runReport`;
}

/**
 * Builds a GA4 Data API `runReport` body.
 * Always requests `returnPropertyQuota: true` so token & concurrency headroom are tracked.
 */
export function buildGa4RunReportRequest(range: DateRangeInput, offset = 0, limit = 1000) {
  return {
    dateRanges: [{ startDate: range.startDate, endDate: range.endDate }],
    dimensions: [{ name: 'date' }, { name: 'sessionSourceMedium' }],
    metrics: [
      { name: 'sessions' },
      { name: 'activeUsers' },
      { name: 'engagedSessions' },
      { name: 'keyEvents' },
    ],
    limit,
    offset,
    returnPropertyQuota: true,
    currencyCode: range.currency,
  };
}

/**
 * Executes a GA4 Data API HTTP call under a bounded concurrency limiter and
 * exponential backoff on 429 / 500 / 503 responses.
 */
export async function executeGa4WithProtection<T>(
  limiter: ConcurrencyLimiter,
  fn: () => Promise<Response>,
  sleepFn?: (ms: number) => Promise<void>
): Promise<T> {
  return limiter.run(() =>
    withExponentialBackoff(
      async () => {
        const res = await fn();
        if (!res.ok) {
          const retryHeader = res.headers?.get?.('retry-after');
          const retryAfterMs = retryHeader ? Number(retryHeader) * 1000 : undefined;
          throw new HttpStatusError(
            `GA4 Data API HTTP ${res.status}`,
            res.status,
            Number.isFinite(retryAfterMs) ? retryAfterMs : undefined
          );
        }
        return (await res.json()) as T;
      },
      { maxAttempts: 4, baseDelayMs: 300, maxDelayMs: 8000, sleepFn }
    )
  );
}

/**
 * Feature-flagged GA4 browser client adapter delegating all OAuth-bearing calls
 * to Cloud Functions 2nd Gen.
 */
export class LiveGa4Adapter implements ProviderAdapter {
  readonly providerId = 'ga4' as const;
  readonly apiVersion = PROVIDER_API_VERSIONS.ga4;
  readonly mode = 'live' as const;
  readonly minimumScopes = PROVIDER_MIN_SCOPES.ga4;
  readonly defaultAccessTier = 'Read-only (Standard)' as const;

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
      level: 'property',
      reportRequest: buildGa4RunReportRequest(range),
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
