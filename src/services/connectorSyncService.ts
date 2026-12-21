/**
 * Client-side service for non-secret connector account IDs and server-proxy sync.
 * API keys and OAuth secrets NEVER live in the browser or localStorage — they stay
 * strictly in server-side environment variables via /api/connectors/*.
 */

export interface ClientConnectorIds {
  googleAdsCustomerId: string;
  metaAdAccountId: string;
  ga4PropertyId: string;
  searchConsoleSite: string;
  autoSync: boolean;
  lastSyncedAt?: string;
}

export interface ServerConnectorFlags {
  google_ads: boolean;
  meta_ads: boolean;
  ga4: boolean;
  search_console: boolean;
  business_profile: boolean;
  gemini: boolean;
}

export interface ConnectorSyncResponse {
  ok: boolean;
  clientId: string;
  clientName: string;
  syncedAt: string;
  activeLiveCount: number;
  channels: Array<{
    providerId: 'google_ads' | 'meta_ads' | 'ga4' | 'search_console';
    accountId: string;
    serverConfigured: boolean;
    mode: 'live_ready' | 'demo_fallback';
  }>;
}

const STORAGE_KEY = 'dmp_client_connector_ids_v1';

const DEFAULT_IDS: Record<string, ClientConnectorIds> = {
  cli_kaveri: {
    googleAdsCustomerId: '482-910-3341',
    metaAdAccountId: 'act_291044810',
    ga4PropertyId: '384910221',
    searchConsoleSite: 'https://kaveribotanics.example/',
    autoSync: true,
    lastSyncedAt: '2026-12-18T16:15:00.000Z',
  },
  cli_northstar: {
    googleAdsCustomerId: '719-204-8821',
    metaAdAccountId: 'act_603881204',
    ga4PropertyId: '402198512',
    searchConsoleSite: 'https://northstarmobility.example/',
    autoSync: true,
  },
};

export function emptyConnectorIds(): ClientConnectorIds {
  return {
    googleAdsCustomerId: '',
    metaAdAccountId: '',
    ga4PropertyId: '',
    searchConsoleSite: '',
    autoSync: true,
  };
}

export function loadAllClientConnectorIds(): Record<string, ClientConnectorIds> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_IDS };
    const parsed = JSON.parse(raw) as Record<string, ClientConnectorIds>;
    return { ...DEFAULT_IDS, ...parsed };
  } catch {
    return { ...DEFAULT_IDS };
  }
}

export function getClientConnectorIds(clientId: string): ClientConnectorIds {
  const all = loadAllClientConnectorIds();
  return all[clientId] ? { ...emptyConnectorIds(), ...all[clientId] } : emptyConnectorIds();
}

export function saveClientConnectorIds(clientId: string, next: ClientConnectorIds): void {
  const all = loadAllClientConnectorIds();
  all[clientId] = { ...next };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    // ignore quota errors
  }
}

export async function fetchServerConnectorStatus(): Promise<{
  checkedAt: string;
  connectors: ServerConnectorFlags;
}> {
  const res = await fetch('/api/connectors/status');
  if (!res.ok) {
    throw new Error('Unable to check server connector status.');
  }
  const data = (await res.json()) as {
    checkedAt: string;
    connectors: ServerConnectorFlags;
  };
  return {
    checkedAt: data.checkedAt,
    connectors: data.connectors,
  };
}

export async function triggerClientModuleSync(
  clientId: string,
  clientName: string,
  accountIds: ClientConnectorIds
): Promise<ConnectorSyncResponse> {
  const res = await fetch('/api/connectors/sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      clientId,
      clientName,
      accountIds: {
        googleAdsCustomerId: accountIds.googleAdsCustomerId,
        metaAdAccountId: accountIds.metaAdAccountId,
        ga4PropertyId: accountIds.ga4PropertyId,
        searchConsoleSite: accountIds.searchConsoleSite,
      },
    }),
  });
  if (!res.ok) {
    throw new Error('Unable to sync client data right now.');
  }
  const data = (await res.json()) as ConnectorSyncResponse;
  saveClientConnectorIds(clientId, { ...accountIds, lastSyncedAt: data.syncedAt });
  return data;
}
