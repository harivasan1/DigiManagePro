import { isProviderLiveEnabled } from '../config';
import type { CoreProviderId, ProviderAdapter } from '../types';
import { LiveGa4Adapter } from './ga4Adapter';
import { LiveGoogleAdsAdapter } from './googleAdsAdapter';
import { LiveMetaAdsAdapter } from './metaAdsAdapter';
import { mockGa4Adapter, mockGoogleAdsAdapter, mockMetaAdsAdapter } from './mockAdapters';

const liveAdapters: Record<CoreProviderId, ProviderAdapter> = {
  google_ads: new LiveGoogleAdsAdapter(),
  ga4: new LiveGa4Adapter(),
  meta_ads: new LiveMetaAdsAdapter(),
};

const mockAdapters: Record<CoreProviderId, ProviderAdapter> = {
  google_ads: mockGoogleAdsAdapter,
  ga4: mockGa4Adapter,
  meta_ads: mockMetaAdsAdapter,
};

/**
 * Returns the live adapter ONLY when its explicit feature flag is enabled;
 * otherwise safely returns the recorded-fixture DEMO mock adapter.
 */
export function getProviderAdapter(providerId: CoreProviderId, forceLive?: boolean): ProviderAdapter {
  const useLive = forceLive ?? isProviderLiveEnabled(providerId);
  return useLive ? liveAdapters[providerId] : mockAdapters[providerId];
}

export function listProviderAdapters(): ProviderAdapter[] {
  return [
    getProviderAdapter('google_ads'),
    getProviderAdapter('meta_ads'),
    getProviderAdapter('ga4'),
  ];
}
