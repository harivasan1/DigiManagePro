import { PROVIDER_API_VERSIONS, PROVIDER_ATTRIBUTION_WINDOWS } from './config';
import type {
  MetricLevel,
  NormalizedMetricRecord,
  RawProviderEnvelope,
} from './types';

export interface GoogleAdsStreamPayload {
  customer?: { id?: string; descriptiveName?: string; currencyCode?: string; timeZone?: string };
  results?: Array<{
    segments?: { date?: string };
    campaign?: { id?: string; name?: string };
    adGroup?: { id?: string; name?: string };
    adGroupAd?: { ad?: { id?: string; name?: string } };
    metrics?: {
      impressions?: string | number;
      clicks?: string | number;
      interactions?: string | number;
      costMicros?: string | number;
      conversions?: number | string;
      conversionsValue?: number | string;
      uniqueUsers?: number | string;
    };
  }>;
}

export interface Ga4RunReportPayload {
  propertyId?: string;
  metadata?: { currencyCode?: string; timeZone?: string };
  propertyQuota?: {
    tokensPerDay?: { consumed?: number; remaining?: number };
    tokensPerHour?: { consumed?: number; remaining?: number };
    concurrentRequests?: { consumed?: number; remaining?: number };
  };
  rows?: Array<{
    dimensionValues?: Array<{ value?: string }>;
    metricValues?: Array<{ value?: string }>;
  }>;
}

export interface MetaInsightsPayload {
  accountId?: string;
  currency?: string;
  timezone?: string;
  accessTier?: 'Limited access' | 'Full Access';
  data?: Array<{
    date_start?: string;
    date_stop?: string;
    campaign_id?: string;
    campaign_name?: string;
    ad_id?: string;
    ad_name?: string;
    spend?: string | number;
    impressions?: string | number;
    reach?: string | number;
    clicks?: string | number;
    inline_link_clicks?: string | number;
    actions?: Array<{ action_type?: string; value?: string | number }>;
    action_values?: Array<{ action_type?: string; value?: string | number }>;
  }>;
  paging?: { next?: string; cursors?: { after?: string } };
}

function toNum(v: unknown): number {
  const n = Number(v ?? 0);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function makeDocId(parts: string[]): string {
  return parts
    .join('_')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 120);
}

/**
 * Normalizes a Google Ads v26 searchStream payload.
 * Preserves linkClicks (`clicks`) separately from allClicks (`interactions`).
 * Stores Google reach strictly in `reachGoogle` (never summed with Meta).
 */
export function normalizeGoogleAdsRaw(
  raw: RawProviderEnvelope<GoogleAdsStreamPayload>,
  level: MetricLevel
): NormalizedMetricRecord[] {
  const results = raw.payload?.results ?? [];
  return results.map((row, idx) => {
    const providerDate = row.segments?.date ?? raw.rangeStart;
    const entityId =
      level === 'ad'
        ? row.adGroupAd?.ad?.id ?? `ad_${idx}`
        : level === 'ad_group'
        ? row.adGroup?.id ?? `ag_${idx}`
        : level === 'customer'
        ? raw.accountId
        : row.campaign?.id ?? `cmp_${idx}`;
    const entityName =
      level === 'ad'
        ? row.adGroupAd?.ad?.name ?? entityId
        : level === 'ad_group'
        ? row.adGroup?.name ?? entityId
        : level === 'customer'
        ? raw.payload?.customer?.descriptiveName ?? raw.accountId
        : row.campaign?.name ?? entityId;

    const m = row.metrics ?? {};
    const costMicros = toNum(m.costMicros);
    return {
      id: makeDocId(['gads', raw.clientId, entityId, providerDate]),
      orgId: raw.orgId,
      clientId: raw.clientId,
      accountId: raw.accountId,
      entityId,
      entityName,
      level,
      source: 'google_ads',
      providerDate,
      fetchedAt: raw.fetchedAt,
      timezone: raw.timezone,
      currency: raw.currency,
      attributionWindow: raw.attributionWindow || PROVIDER_ATTRIBUTION_WINDOWS.google_ads,
      apiVersion: raw.apiVersion || PROVIDER_API_VERSIONS.google_ads,
      freshness: raw.isLive ? 'Live' : 'Demo',
      isLive: raw.isLive,
      impressions: toNum(m.impressions),
      linkClicks: toNum(m.clicks),
      allClicks: toNum(m.interactions || m.clicks),
      reachGoogle: m.uniqueUsers !== undefined ? toNum(m.uniqueUsers) : undefined,
      platformConversions: toNum(m.conversions),
      spend: Number((costMicros / 1_000_000).toFixed(2)),
      platformConversionValue: toNum(m.conversionsValue),
    };
  });
}

/**
 * Normalizes a GA4 Data API runReport payload.
 * Strictly maps to `ga4Sessions`, `ga4ActiveUsers`, `ga4EngagedSessions`, `ga4KeyEvents`.
 * NEVER writes to `linkClicks`, `allClicks`, or `platformConversions`.
 */
export function normalizeGa4Raw(
  raw: RawProviderEnvelope<Ga4RunReportPayload>
): NormalizedMetricRecord[] {
  const rows = raw.payload?.rows ?? [];
  return rows.map((row, idx) => {
    const providerDate = row.dimensionValues?.[0]?.value ?? raw.rangeStart;
    const sourceMedium = row.dimensionValues?.[1]?.value ?? 'direct / (none)';
    const entityId = makeDocId([raw.accountId, sourceMedium, String(idx)]);
    const vals = row.metricValues ?? [];

    return {
      id: makeDocId(['ga4', raw.clientId, sourceMedium, providerDate]),
      orgId: raw.orgId,
      clientId: raw.clientId,
      accountId: raw.accountId,
      entityId,
      entityName: sourceMedium,
      level: 'property',
      source: 'ga4',
      providerDate,
      fetchedAt: raw.fetchedAt,
      timezone: raw.timezone,
      currency: raw.currency,
      attributionWindow: raw.attributionWindow || PROVIDER_ATTRIBUTION_WINDOWS.ga4,
      apiVersion: raw.apiVersion || PROVIDER_API_VERSIONS.ga4,
      freshness: raw.isLive ? 'Live' : 'Demo',
      isLive: raw.isLive,
      ga4Sessions: toNum(vals[0]?.value),
      ga4ActiveUsers: toNum(vals[1]?.value),
      ga4EngagedSessions: toNum(vals[2]?.value),
      ga4KeyEvents: toNum(vals[3]?.value),
    };
  });
}

/**
 * Normalizes a Meta Marketing API v27.0 Insights payload.
 * - Uses only non-deprecated `reach` scoped strictly to `reachMeta`.
 * - Separates `inline_link_clicks` (linkClicks) from `clicks` (allClicks).
 */
export function normalizeMetaRaw(
  raw: RawProviderEnvelope<MetaInsightsPayload>,
  level: MetricLevel
): NormalizedMetricRecord[] {
  const rows = raw.payload?.data ?? [];
  return rows.map((row, idx) => {
    const providerDate = row.date_start ?? raw.rangeStart;
    const entityId =
      level === 'ad'
        ? row.ad_id ?? `meta_ad_${idx}`
        : level === 'account'
        ? raw.accountId
        : row.campaign_id ?? `meta_cmp_${idx}`;
    const entityName =
      level === 'ad'
        ? row.ad_name ?? entityId
        : level === 'account'
        ? raw.accountId
        : row.campaign_name ?? entityId;

    const conversions = (row.actions ?? []).reduce((sum, a) => {
      if (a.action_type === 'lead' || a.action_type === 'purchase') {
        return sum + toNum(a.value);
      }
      return sum;
    }, 0);

    const conversionValue = (row.action_values ?? []).reduce((sum, a) => {
      if (a.action_type === 'purchase' || a.action_type === 'omni_purchase') {
        return sum + toNum(a.value);
      }
      return sum;
    }, 0);

    return {
      id: makeDocId(['meta', raw.clientId, entityId, providerDate]),
      orgId: raw.orgId,
      clientId: raw.clientId,
      accountId: raw.accountId,
      entityId,
      entityName,
      level,
      source: 'meta_ads',
      providerDate,
      fetchedAt: raw.fetchedAt,
      timezone: raw.timezone,
      currency: raw.currency,
      attributionWindow: raw.attributionWindow || PROVIDER_ATTRIBUTION_WINDOWS.meta_ads,
      apiVersion: raw.apiVersion || PROVIDER_API_VERSIONS.meta_ads,
      freshness: raw.isLive ? 'Live' : 'Demo',
      isLive: raw.isLive,
      impressions: toNum(row.impressions),
      linkClicks: toNum(row.inline_link_clicks),
      allClicks: toNum(row.clicks),
      reachMeta: row.reach !== undefined ? toNum(row.reach) : undefined,
      platformConversions: conversions,
      spend: Number(toNum(row.spend).toFixed(2)),
      platformConversionValue: Number(conversionValue.toFixed(2)),
    };
  });
}

/**
 * Governance helper asserting normalized records never combine cross-platform reach
 * or mix GA4 sessions with ad clicks.
 */
export function assertMetricRegistryCompliance(record: NormalizedMetricRecord): void {
  if (record.reachGoogle !== undefined && record.reachMeta !== undefined) {
    throw new Error('Metric Registry violation: cross-platform reach must never be combined on one record.');
  }
  if (record.source === 'ga4' && (record.linkClicks !== undefined || record.allClicks !== undefined)) {
    throw new Error('Metric Registry violation: GA4 sessions must never be equated with ad clicks.');
  }
}
