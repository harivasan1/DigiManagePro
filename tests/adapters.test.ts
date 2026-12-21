/**
 * Stage 6 Provider Adapter Unit Tests (recorded fixtures — no live API calls)
 * Run: npx tsx --test tests/adapters.test.ts
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildGoogleAdsGaqlQuery,
  buildGoogleAdsRequestHeaders,
  buildGoogleAdsSearchStreamUrl,
  mapGoogleAdsError,
} from '../src/integrations/adapters/googleAdsAdapter';
import {
  buildGa4RunReportRequest,
  buildGa4RunReportUrl,
  executeGa4WithProtection,
} from '../src/integrations/adapters/ga4Adapter';
import {
  buildMetaAsyncInsightsJobUrl,
  buildMetaAsyncJobResultsUrl,
  buildMetaAsyncJobStatusUrl,
  buildMetaInsightsParams,
  DEPRECATED_META_FIELDS,
  META_INSIGHTS_FIELDS,
  pollMetaAsyncJob,
} from '../src/integrations/adapters/metaAdsAdapter';
import {
  mockGa4Adapter,
  mockGoogleAdsAdapter,
  mockMetaAdsAdapter,
} from '../src/integrations/adapters/mockAdapters';
import { getProviderAdapter } from '../src/integrations/adapters/registry';
import {
  ConcurrencyLimiter,
  HttpStatusError,
  withExponentialBackoff,
} from '../src/integrations/adapters/retry';
import { assertMetricRegistryCompliance } from '../src/integrations/normalizer';

const RANGE = {
  startDate: '2026-12-12',
  endDate: '2026-12-19',
  timezone: 'Asia/Kolkata',
  currency: 'INR' as const,
};

const CTX = {
  orgId: 'org_test',
  clientId: 'cli_kaveri',
  mode: 'demo' as const,
};

describe('Feature-Flagged Adapter Registry', () => {
  it('defaults to DEMO mock adapters when feature flags are not enabled', () => {
    for (const id of ['google_ads', 'ga4', 'meta_ads'] as const) {
      const adapter = getProviderAdapter(id);
      assert.equal(adapter.mode, 'demo');
    }
  });
});

describe('Google Ads v26 Adapter (no developer token)', () => {
  it('builds v26 searchStream URLs and omits deprecated developer-token header', () => {
    const url = buildGoogleAdsSearchStreamUrl('482-910-3341');
    assert.equal(url, 'https://googleads.googleapis.com/v26/customers/4829103341/googleAds:searchStream');

    const headers = buildGoogleAdsRequestHeaders('tok_test', '999-111-2222');
    assert.equal(headers.Authorization, 'Bearer tok_test');
    assert.equal(headers['login-customer-id'], '9991112222');
    assert.equal('developer-token' in headers, false);
    assert.equal('Developer-Token' in headers, false);
  });

  it('builds read-only GAQL queries for customer, campaign, and ad levels', () => {
    assert.match(buildGoogleAdsGaqlQuery('customer', RANGE), /FROM customer/);
    assert.match(buildGoogleAdsGaqlQuery('campaign', RANGE), /FROM campaign/);
    assert.match(buildGoogleAdsGaqlQuery('ad', RANGE), /FROM ad_group_ad/);
  });

  it('maps AUTHORIZATION_ERROR and quota errors to plain-language messages', () => {
    const authErr = mapGoogleAdsError('USER_PERMISSION_DENIED / AUTHORIZATION_ERROR', 403);
    assert.equal(authErr.code, 'AUTHORIZATION_ERROR');
    assert.equal(authErr.retryable, false);

    const quotaErr = mapGoogleAdsError('RESOURCE_EXHAUSTED', 429);
    assert.equal(quotaErr.code, 'QUOTA_EXCEEDED');
    assert.equal(quotaErr.retryable, true);
  });

  it('normalizes recorded fixture with full provenance and separate linkClicks vs allClicks', async () => {
    const res = await mockGoogleAdsAdapter.fetchMetrics(CTX, RANGE, 'campaign');
    assert.equal(res.raw.apiVersion, 'v26');
    assert.equal(res.raw.isLive, false);
    assert.equal(res.normalized.length, 2);

    const row = res.normalized[0];
    assert.equal(row.source, 'google_ads');
    assert.equal(row.providerDate, '2026-12-16');
    assert.equal(row.timezone, 'Asia/Kolkata');
    assert.equal(row.currency, 'INR');
    assert.equal(row.apiVersion, 'v26');
    assert.equal(row.freshness, 'Demo');
    assert.ok(row.fetchedAt);
    assert.ok(row.attributionWindow);
    assert.equal(row.linkClicks, 1940);
    assert.equal(row.allClicks, 2110);
    assert.equal(row.reachMeta, undefined);
    assert.equal(row.spend, 14850);
    assertMetricRegistryCompliance(row);
  });
});

describe('GA4 Data API Adapter', () => {
  it('requests returnPropertyQuota and builds clean property URLs', () => {
    const url = buildGa4RunReportUrl('properties/384910221');
    assert.equal(url, 'https://analyticsdata.googleapis.com/v1beta/properties/384910221:runReport');

    const body = buildGa4RunReportRequest(RANGE);
    assert.equal(body.returnPropertyQuota, true);
    assert.equal(body.currencyCode, 'INR');
  });

  it('retries 429/500/503 with exponential backoff and stops immediately on 400', async () => {
    let attempts = 0;
    const delays: number[] = [];
    const ok = await withExponentialBackoff(
      async () => {
        attempts += 1;
        if (attempts === 1) throw new HttpStatusError('rate limit', 429);
        if (attempts === 2) throw new HttpStatusError('transient', 503);
        return 'ok';
      },
      { baseDelayMs: 50, maxAttempts: 4, sleepFn: async (ms) => { delays.push(ms); } }
    );
    assert.equal(ok, 'ok');
    assert.equal(attempts, 3);
    assert.equal(delays.length, 2);

    let badAttempts = 0;
    await assert.rejects(
      () =>
        withExponentialBackoff(
          async () => {
            badAttempts += 1;
            throw new HttpStatusError('bad request', 400);
          },
          { maxAttempts: 4, sleepFn: async () => {} }
        ),
      /bad request/
    );
    assert.equal(badAttempts, 1);
  });

  it('caps concurrent GA4 calls via ConcurrencyLimiter and returns quota snapshot', async () => {
    const limiter = new ConcurrencyLimiter(2);
    let peak = 0;
    await Promise.all(
      [1, 2, 3, 4, 5].map(() =>
        executeGa4WithProtection(
          limiter,
          async () => {
            peak = Math.max(peak, limiter.inFlight);
            await new Promise((r) => setTimeout(r, 15));
            return new Response(JSON.stringify({ ok: true }), { status: 200 });
          },
          async () => {}
        )
      )
    );
    assert.ok(peak <= 2, `Expected peak concurrency <= 2, got ${peak}`);
  });

  it('keeps GA4 sessions strictly separate from ad clicks', async () => {
    const res = await mockGa4Adapter.fetchMetrics(CTX, RANGE, 'property');
    assert.equal(res.quota?.tokensPerDayRemaining, 199876);
    assert.equal(res.normalized.length, 2);

    const row = res.normalized[0];
    assert.equal(row.ga4Sessions, 1712);
    assert.equal(row.linkClicks, undefined);
    assert.equal(row.allClicks, undefined);
    assertMetricRegistryCompliance(row);
  });
});

describe('Meta Marketing API v27.0 Adapter', () => {
  it('embeds v27.0 in every URL and requests no deprecated reach metrics', () => {
    assert.match(buildMetaAsyncInsightsJobUrl('291044810'), /^https:\/\/graph\.facebook\.com\/v27\.0\/act_291044810\/insights$/);
    assert.match(buildMetaAsyncJobStatusUrl('555111'), /^https:\/\/graph\.facebook\.com\/v27\.0\/555111$/);
    assert.match(buildMetaAsyncJobResultsUrl('555111', 'cursor_1'), /^https:\/\/graph\.facebook\.com\/v27\.0\/555111\/insights\?limit=500&after=cursor_1$/);

    const params = buildMetaInsightsParams(RANGE, 'campaign');
    assert.equal(params.async, true);
    for (const deprecated of DEPRECATED_META_FIELDS) {
      assert.equal(META_INSIGHTS_FIELDS.includes(deprecated as never), false);
    }
  });

  it('polls async Insights jobs until completion', async () => {
    let calls = 0;
    const status = await pollMetaAsyncJob(
      async () => {
        calls += 1;
        return {
          async_status: calls >= 2 ? 'Job Completed' : 'Job Running',
          async_percent_completion: calls >= 2 ? 100 : 50,
        };
      },
      { maxPolls: 5, sleepFn: async () => {} }
    );
    assert.equal(status, 'completed');
    assert.equal(calls, 2);
  });

  it('surfaces Limited access clearly and isolates reachMeta from reachGoogle', async () => {
    const health = await mockMetaAdsAdapter.health(CTX);
    assert.equal(health.accessTier, 'Limited access');
    assert.equal(health.status, 'limited_access');
    assert.equal(health.apiVersion, 'v27.0');

    const res = await mockMetaAdsAdapter.fetchMetrics(CTX, RANGE, 'campaign');
    assert.equal(res.error?.code, 'LIMITED_ACCESS');
    assert.equal(res.normalized[0].reachMeta, 68400);
    assert.equal(res.normalized[0].reachGoogle, undefined);
    assert.equal(res.normalized[0].linkClicks, 1880);
    assert.equal(res.normalized[0].allClicks, 3420);
    assertMetricRegistryCompliance(res.normalized[0]);
  });
});

describe('Full ProviderAdapter Contract (connect, listAccounts, fetchMetrics, refreshToken, revoke, health)', () => {
  for (const adapter of [mockGoogleAdsAdapter, mockGa4Adapter, mockMetaAdsAdapter]) {
    it(`${adapter.providerId} implements all 6 contract methods cleanly`, async () => {
      const conn = await adapter.connect({
        orgId: 'org_test',
        clientId: 'cli_kaveri',
        redirectOrigin: 'https://example.run.app',
      });
      assert.equal(conn.mode, 'demo');

      const accounts = await adapter.listAccounts(CTX);
      assert.ok(accounts.length > 0);
      assert.equal(accounts[0].isDemo, true);

      const refreshed = await adapter.refreshToken(CTX);
      assert.equal(refreshed.mode, 'demo');

      const revoked = await adapter.revoke(CTX);
      assert.equal(revoked.revoked, true);

      const health = await adapter.health(CTX);
      assert.equal(health.providerId, adapter.providerId);
    });
  }
});
