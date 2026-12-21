import googleAdsFixture from '../fixtures/googleAdsFixture.json';
import ga4Fixture from '../fixtures/ga4Fixture.json';
import metaAdsFixture from '../fixtures/metaAdsFixture.json';
import {
  buildIdempotencyKey,
  buildProviderError,
  PROVIDER_API_VERSIONS,
  PROVIDER_ATTRIBUTION_WINDOWS,
  PROVIDER_MIN_SCOPES,
} from '../config';
import {
  normalizeGa4Raw,
  normalizeGoogleAdsRaw,
  normalizeMetaRaw,
  type Ga4RunReportPayload,
  type GoogleAdsStreamPayload,
  type MetaInsightsPayload,
} from '../normalizer';
import type {
  AdapterContext,
  ConnectRequest,
  ConnectResult,
  CoreProviderId,
  DateRangeInput,
  FetchMetricsResult,
  HealthResult,
  MetricLevel,
  ProviderAccount,
  ProviderAdapter,
  RawProviderEnvelope,
  RefreshTokenResult,
  RevokeResult,
} from '../types';

function makeMockAdapter(providerId: CoreProviderId): ProviderAdapter {
  const apiVersion = PROVIDER_API_VERSIONS[providerId];
  const minimumScopes = PROVIDER_MIN_SCOPES[providerId];
  const defaultAccessTier =
    providerId === 'meta_ads'
      ? 'Limited access'
      : providerId === 'google_ads'
      ? 'Explorer'
      : 'Read-only (Standard)';

  const providerLabel =
    providerId === 'google_ads'
      ? 'Google Ads'
      : providerId === 'meta_ads'
      ? 'Meta Ads'
      : 'GA4 Data API';

  return {
    providerId,
    apiVersion,
    mode: 'demo',
    minimumScopes,
    defaultAccessTier,

    async connect(req: ConnectRequest): Promise<ConnectResult> {
      return {
        mode: 'demo',
        status: 'connected',
        scopesRequested: req.requestedScopes ?? [...minimumScopes],
        accessTier: defaultAccessTier,
        message: `${providerLabel} mock adapter connected in DEMO mode (${apiVersion}). No live OAuth tokens were requested or stored.`,
      };
    },

    async listAccounts(ctx: AdapterContext): Promise<ProviderAccount[]> {
      if (providerId === 'google_ads') {
        return [
          {
            id: '4829103341',
            name: 'Kaveri Botanics - IN (DEMO)',
            currency: 'INR',
            timezone: 'Asia/Kolkata',
            status: 'active',
            parentId: 'mcc_9001234',
            accessTier: 'Explorer',
            isDemo: true,
          },
          {
            id: '4829103342',
            name: 'Dakshin Solar - IN (DEMO)',
            currency: 'INR',
            timezone: 'Asia/Kolkata',
            status: 'active',
            parentId: 'mcc_9001234',
            accessTier: 'Explorer',
            isDemo: true,
          },
        ];
      }
      if (providerId === 'meta_ads') {
        return [
          {
            id: 'act_291044810',
            name: `Kaveri Botanics Social (${ctx.clientId}) [DEMO]`,
            currency: 'INR',
            timezone: 'Asia/Kolkata',
            status: 'restricted',
            accessTier: 'Limited access',
            isDemo: true,
          },
        ];
      }
      return [
        {
          id: 'properties/384910221',
          name: 'kaveribotanics.example GA4 (DEMO)',
          currency: 'INR',
          timezone: 'Asia/Kolkata',
          status: 'active',
          accessTier: 'Read-only (Standard)',
          isDemo: true,
        },
      ];
    },

    async fetchMetrics(
      ctx: AdapterContext,
      range: DateRangeInput,
      level: MetricLevel
    ): Promise<FetchMetricsResult> {
      const fetchedAt = new Date().toISOString();
      const accountId =
        ctx.accountId ??
        (providerId === 'google_ads'
          ? '4829103341'
          : providerId === 'meta_ads'
          ? 'act_291044810'
          : 'properties/384910221');

      const idempotencyKey = buildIdempotencyKey({
        orgId: ctx.orgId,
        clientId: ctx.clientId,
        providerId,
        accountId,
        rangeStart: range.startDate,
        rangeEnd: range.endDate,
        level,
      });

      if (providerId === 'google_ads') {
        const raw: RawProviderEnvelope<GoogleAdsStreamPayload> = {
          rawId: `raw_gads_${Date.now().toString(36)}`,
          orgId: ctx.orgId,
          clientId: ctx.clientId,
          accountId,
          source: 'google_ads',
          apiVersion,
          level,
          rangeStart: range.startDate,
          rangeEnd: range.endDate,
          timezone: range.timezone,
          currency: range.currency,
          attributionWindow: PROVIDER_ATTRIBUTION_WINDOWS.google_ads,
          fetchedAt,
          idempotencyKey,
          isLive: false,
          payload: googleAdsFixture as GoogleAdsStreamPayload,
        };
        return {
          raw,
          normalized: normalizeGoogleAdsRaw(raw, level),
        };
      }

      if (providerId === 'ga4') {
        const payload = ga4Fixture as Ga4RunReportPayload;
        const quota = {
          tokensPerDayRemaining: payload.propertyQuota?.tokensPerDay?.remaining,
          tokensPerHourRemaining: payload.propertyQuota?.tokensPerHour?.remaining,
          concurrentRequestsRemaining: payload.propertyQuota?.concurrentRequests?.remaining,
          note: 'Recorded GA4 propertyQuota snapshot (DEMO).',
        };
        const raw: RawProviderEnvelope<Ga4RunReportPayload> = {
          rawId: `raw_ga4_${Date.now().toString(36)}`,
          orgId: ctx.orgId,
          clientId: ctx.clientId,
          accountId,
          source: 'ga4',
          apiVersion,
          level: 'property',
          rangeStart: range.startDate,
          rangeEnd: range.endDate,
          timezone: range.timezone,
          currency: range.currency,
          attributionWindow: PROVIDER_ATTRIBUTION_WINDOWS.ga4,
          fetchedAt,
          idempotencyKey,
          quota,
          isLive: false,
          payload,
        };
        return {
          raw,
          normalized: normalizeGa4Raw(raw),
          quota,
        };
      }

      const raw: RawProviderEnvelope<MetaInsightsPayload> = {
        rawId: `raw_meta_${Date.now().toString(36)}`,
        orgId: ctx.orgId,
        clientId: ctx.clientId,
        accountId,
        source: 'meta_ads',
        apiVersion,
        level,
        rangeStart: range.startDate,
        rangeEnd: range.endDate,
        timezone: range.timezone,
        currency: range.currency,
        attributionWindow: PROVIDER_ATTRIBUTION_WINDOWS.meta_ads,
        fetchedAt,
        idempotencyKey,
        isLive: false,
        payload: metaAdsFixture as MetaInsightsPayload,
      };
      return {
        raw,
        normalized: normalizeMetaRaw(raw, level),
        error: buildProviderError(
          'LIMITED_ACCESS',
          'Meta Ads',
          'Showing DEMO fixture. Meta Marketing API v27.0 remains in Limited access until Full Access is granted.'
        ),
      };
    },

    async refreshToken(): Promise<RefreshTokenResult> {
      return {
        mode: 'demo',
        tokenHealth: 'Healthy',
        rotatedAt: new Date().toISOString(),
        storedIn: 'mock_memory',
      };
    },

    async revoke(): Promise<RevokeResult> {
      return {
        mode: 'demo',
        revoked: true,
        revokedAt: new Date().toISOString(),
        secretDeleted: false,
        message: `${providerLabel} mock adapter disconnected (no real tokens existed).`,
      };
    },

    async health(): Promise<HealthResult> {
      const checkedAt = new Date().toISOString();
      if (providerId === 'meta_ads') {
        return {
          providerId,
          mode: 'demo',
          apiVersion,
          status: 'limited_access',
          tokenHealth: 'Expired',
          accessTier: 'Limited access',
          checkedAt,
          latencyMs: 42,
          error: buildProviderError('LIMITED_ACCESS', 'Meta Ads'),
        };
      }
      if (providerId === 'ga4') {
        const pq = (ga4Fixture as Ga4RunReportPayload).propertyQuota;
        return {
          providerId,
          mode: 'demo',
          apiVersion,
          status: 'healthy',
          tokenHealth: 'Expiring soon',
          accessTier: 'Read-only (Standard)',
          checkedAt,
          latencyMs: 38,
          quota: {
            tokensPerDayRemaining: pq?.tokensPerDay?.remaining,
            tokensPerHourRemaining: pq?.tokensPerHour?.remaining,
            concurrentRequestsRemaining: pq?.concurrentRequests?.remaining,
            note: 'DEMO propertyQuota snapshot',
          },
        };
      }
      return {
        providerId,
        mode: 'demo',
        apiVersion,
        status: 'healthy',
        tokenHealth: 'Healthy',
        accessTier: 'Explorer',
        checkedAt,
        latencyMs: 31,
      };
    },
  };
}

export const mockGoogleAdsAdapter = makeMockAdapter('google_ads');
export const mockGa4Adapter = makeMockAdapter('ga4');
export const mockMetaAdsAdapter = makeMockAdapter('meta_ads');
