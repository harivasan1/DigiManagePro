import { isProviderLiveEnabled, PROVIDER_API_VERSIONS } from './config';
import type { CoreProviderId, DataMode, ProviderAccessTier } from './types';

export interface DataSourceBadgeInfo {
  id: CoreProviderId | 'crm';
  label: string;
  mode: DataMode;
  freshness: string;
  apiVersion?: string;
  accessTier?: ProviderAccessTier;
  limitedAccess?: boolean;
  verified: boolean;
}

/**
 * Returns honest LIVE / DEMO status per data source.
 * Stays strictly DEMO until BOTH the provider feature flag is enabled AND
 * a verified backend connection reports `dataMode: 'live'`.
 */
export function getDefaultDataSourceStatuses(
  overrides?: Partial<Record<CoreProviderId, { dataMode?: DataMode; lastSync?: string; status?: string; accessTier?: ProviderAccessTier }>>
): DataSourceBadgeInfo[] {
  const gads = overrides?.google_ads;
  const meta = overrides?.meta_ads;
  const ga4 = overrides?.ga4;

  const gadsLive = isProviderLiveEnabled('google_ads') && gads?.dataMode === 'live' && gads?.status === 'connected';
  const metaLive = isProviderLiveEnabled('meta_ads') && meta?.dataMode === 'live' && meta?.status === 'connected';
  const ga4Live = isProviderLiveEnabled('ga4') && ga4?.dataMode === 'live' && ga4?.status === 'connected';

  return [
    {
      id: 'google_ads',
      label: 'Google Ads',
      mode: gadsLive ? 'live' : 'demo',
      freshness: gads?.lastSync ?? '14 mins ago',
      apiVersion: PROVIDER_API_VERSIONS.google_ads,
      accessTier: gads?.accessTier ?? 'Explorer',
      verified: gadsLive,
    },
    {
      id: 'meta_ads',
      label: 'Meta Ads',
      mode: metaLive ? 'live' : 'demo',
      freshness: meta?.lastSync ?? '18 hrs ago',
      apiVersion: PROVIDER_API_VERSIONS.meta_ads,
      accessTier: meta?.accessTier ?? 'Limited access',
      limitedAccess: (meta?.accessTier ?? 'Limited access') === 'Limited access',
      verified: metaLive,
    },
    {
      id: 'ga4',
      label: 'GA4',
      mode: ga4Live ? 'live' : 'demo',
      freshness: ga4?.lastSync ?? '42 mins ago',
      apiVersion: PROVIDER_API_VERSIONS.ga4,
      accessTier: ga4?.accessTier ?? 'Read-only (Standard)',
      verified: ga4Live,
    },
    {
      id: 'crm',
      label: 'CRM Leads',
      mode: 'demo',
      freshness: 'Simulated',
      verified: false,
    },
  ];
}
