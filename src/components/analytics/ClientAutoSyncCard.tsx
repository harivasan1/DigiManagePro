import { useEffect, useState } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import {
  fetchServerConnectorStatus,
  getClientConnectorIds,
  saveClientConnectorIds,
  triggerClientModuleSync,
  type ClientConnectorIds,
  type ServerConnectorFlags,
} from '../../services/connectorSyncService';
import { useWorkspace } from '../../context/WorkspaceContext';
import { Badge, Button, Input, ProviderLogo } from '../ui';

export function ClientAutoSyncCard({
  clientId,
  clientName,
}: {
  clientId: string;
  clientName: string;
}) {
  const { pushToast } = useWorkspace();
  const [ids, setIds] = useState<ClientConnectorIds>(() => getClientConnectorIds(clientId));
  const [serverFlags, setServerFlags] = useState<ServerConnectorFlags | null>(null);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    setIds(getClientConnectorIds(clientId));
  }, [clientId]);

  useEffect(() => {
    void fetchServerConnectorStatus()
      .then((res) => setServerFlags(res.connectors))
      .catch(() => setServerFlags(null));
  }, []);

  const handleSaveAndSync = async () => {
    setSyncing(true);
    try {
      saveClientConnectorIds(clientId, ids);
      const res = await triggerClientModuleSync(clientId, clientName, ids);
      setIds((prev) => ({ ...prev, lastSyncedAt: res.syncedAt }));
      pushToast({
        title: `All modules synced for ${clientName}`,
        description:
          res.activeLiveCount > 0
            ? `${res.activeLiveCount} server-connected channel(s) ready across Overview, Campaigns, Analytics & Reports.`
            : 'Account IDs saved. Configure provider keys in Settings → Secrets on the server to pull live data.',
        variant: 'success',
      });
    } catch {
      pushToast({ title: 'Unable to sync connectors right now', variant: 'error' });
    } finally {
      setSyncing(false);
    }
  };

  return (
    <section className="dmp-card p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-[#0F172A]">Connected Accounts &amp; Auto-Sync</h2>
            <Badge variant="neutral">Server Proxy</Badge>
          </div>
          <p className="text-xs text-[#64748B]">
            Link this client&apos;s non-secret account IDs once. All modules automatically fetch through server-side API credentials when configured.
          </p>
        </div>
        <Button
          size="sm"
          loading={syncing}
          leftIcon={<RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />}
          onClick={() => void handleSaveAndSync()}
        >
          Save &amp; Sync All Modules
        </Button>
      </div>

      <div className="rounded-lg border border-indigo-200/80 bg-indigo-50/50 px-3.5 py-2.5 text-xs text-[#312E81] flex items-start gap-2">
        <ShieldCheck className="w-4 h-4 text-[#4F46E5] shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          For security, API keys and OAuth secrets are never stored in the browser. Add keys in <strong>Settings → Secrets</strong> on the server — this app automatically detects them across every module.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Input
          label="Google Ads Customer ID"
          value={ids.googleAdsCustomerId}
          onChange={(e) => setIds({ ...ids, googleAdsCustomerId: e.target.value })}
          placeholder="482-910-3341"
        />
        <Input
          label="Meta Ad Account ID"
          value={ids.metaAdAccountId}
          onChange={(e) => setIds({ ...ids, metaAdAccountId: e.target.value })}
          placeholder="act_291044810"
        />
        <Input
          label="GA4 Property ID"
          value={ids.ga4PropertyId}
          onChange={(e) => setIds({ ...ids, ga4PropertyId: e.target.value })}
          placeholder="384910221"
        />
        <Input
          label="Search Console Site URL"
          value={ids.searchConsoleSite}
          onChange={(e) => setIds({ ...ids, searchConsoleSite: e.target.value })}
          placeholder="https://example.com/"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E5E7EB]">
        <div className="flex flex-wrap gap-2 text-[11px]">
          {(
            [
              ['google_ads', 'Google Ads'],
              ['meta_ads', 'Meta Ads'],
              ['ga4', 'GA4'],
              ['search_console', 'Search Console'],
            ] as const
          ).map(([key, label]) => {
            const live = Boolean(serverFlags?.[key]);
            return (
              <span
                key={key}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${
                  live
                    ? 'bg-teal-50 border-teal-200 text-[#0F766E]'
                    : 'bg-[#F8FAFC] border-[#E5E7EB] text-[#64748B]'
                }`}
              >
                <ProviderLogo provider={key} className="w-3.5 h-3.5" />
                {label}: {live ? 'Live Key Ready' : 'Server Key Needed'}
              </span>
            );
          })}
        </div>
        <span className="text-[11px] text-[#64748B] tabular-nums">
          {ids.lastSyncedAt ? `Last checked: ${new Date(ids.lastSyncedAt).toLocaleString('en-IN')}` : 'Not synced yet'}
        </span>
      </div>
    </section>
  );
}
