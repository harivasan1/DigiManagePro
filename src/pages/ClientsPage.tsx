import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Lock, Search } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { DEMO_CLIENTS, formatMoney } from '../services/demoDataService';
import { FilterBar, useUrlFilters } from '../components/analytics/FilterBar';
import { ClientDashboardSection } from '../components/analytics/ClientDashboardSection';
import { ClientAutoSyncCard } from '../components/analytics/ClientAutoSyncCard';
import {
  Badge,
  Breadcrumbs,
  Ga4Logo,
  GoogleAdsLogo,
  MetaLogo,
  PageStateBar,
  PermissionDeniedState,
} from '../components/ui';

const AVATAR_TONES = [
  'bg-violet-100 text-[#5B21B6]',
  'bg-rose-100 text-[#BE123C]',
  'bg-blue-100 text-[#1D4ED8]',
  'bg-teal-100 text-[#0F766E]',
  'bg-amber-100 text-[#B45309]',
];

function MiniChannelBadges() {
  return (
    <span className="inline-flex items-center gap-1.5" aria-label="Google Ads, Meta Ads, and GA4">
      <span className="w-6 h-6 rounded-full bg-white border border-[#E5E7EB] shadow-[0_1px_2px_rgba(15,23,42,0.06)] inline-flex items-center justify-center" title="Google Ads">
        <GoogleAdsLogo className="w-3.5 h-3.5" />
      </span>
      <span className="w-6 h-6 rounded-full bg-white border border-[#E5E7EB] shadow-[0_1px_2px_rgba(15,23,42,0.06)] inline-flex items-center justify-center" title="Meta Ads">
        <MetaLogo className="w-4 h-4" />
      </span>
      <span className="w-6 h-6 rounded-full bg-white border border-[#E5E7EB] shadow-[0_1px_2px_rgba(15,23,42,0.06)] inline-flex items-center justify-center" title="Google Analytics 4">
        <Ga4Logo className="w-3.5 h-3.5" />
      </span>
    </span>
  );
}

export function ClientsPage() {
  const { clientId } = useParams<{ clientId?: string }>();
  const { role, currency, setCurrency, can, deniedReason, previewState, setPreviewState } = useWorkspace();
  const { filters, updateFilters } = useUrlFilters(clientId ?? 'all');
  const [search, setSearch] = useState('');

  if (!can('clients:view') && !clientId) {
    return (
      <PermissionDeniedState
        title={`403 — Access restricted for ${role}`}
        description={deniedReason('clients:view')}
      />
    );
  }

  if (clientId) {
    const client = DEMO_CLIENTS.find((c) => c.id === clientId) ?? DEMO_CLIENTS[0];
    const clientTabs = [
      { label: 'Overview', to: `/clients/${client.id}`, active: true },
      { label: 'Campaigns', to: `/campaigns?client=${client.id}`, active: false },
      { label: 'Analytics', to: `/analytics?client=${client.id}`, active: false },
      { label: 'Leads', to: `/leads`, active: false },
      { label: 'Reports', to: `/reports`, active: false },
      { label: 'Settings', to: `/settings`, active: false },
    ];
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Breadcrumbs
            items={[
              { label: 'Overview', to: '/' },
              { label: 'Clients', to: '/clients' },
              { label: client.name },
            ]}
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-[32px] leading-tight font-semibold tracking-tight text-[#0F172A]">
                  {client.name}
                </h1>
                <Badge variant={client.health === 'On Track' ? 'success' : client.health === 'Watch' ? 'warning' : 'error'}>
                  {client.health}
                </Badge>
                <Badge variant="brand">DEMO DATA</Badge>
              </div>
              <p className="text-xs text-[#64748B] tabular-nums">
                {client.industry} · Currency: {client.currency} · Timezone: {client.timezone} · Updated {client.lastUpdated}
              </p>
            </div>
            <Link
              to="/clients"
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#334155]"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>All Clients</span>
            </Link>
          </div>
          <nav aria-label="Client sections" className="flex flex-wrap gap-1 border-b border-[#E5E7EB] pt-1">
            {clientTabs.map((t) => (
              <Link
                key={t.label}
                to={t.to}
                aria-current={t.active ? 'page' : undefined}
                className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors ${
                  t.active
                    ? 'border-[#4F46E5] text-[#4F46E5]'
                    : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {t.label}
              </Link>
            ))}
          </nav>
        </div>

        <FilterBar
          filters={filters}
          onChange={updateFilters}
          currency={currency}
          onCurrencyChange={setCurrency}
          allowAllClients={false}
        />

        <ClientAutoSyncCard clientId={client.id} clientName={client.name} />

        <PageStateBar value={previewState} onChange={setPreviewState} />

        <ClientDashboardSection filters={filters} currency={currency} clientIdOverride={client.id} />
      </div>
    );
  }

  const canViewCosts = can('costs:view');
  const q = search.trim().toLowerCase();
  const visibleClients = q
    ? DEMO_CLIENTS.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.industry.toLowerCase().includes(q) ||
          c.timezone.toLowerCase().includes(q)
      )
    : DEMO_CLIENTS;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <Breadcrumbs items={[{ label: 'Overview', to: '/' }, { label: 'Clients' }]} />
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-[32px] leading-tight font-semibold tracking-tight text-[#0F172A]">
              Clients
            </h1>
            <Badge variant="brand">DEMO DATA</Badge>
          </div>
          <p className="text-sm text-[#64748B]">
            Select any client brand to inspect its full governed dashboard with daily, weekly, and monthly trends.
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl dmp-btn-gradient bg-[#4F46E5] text-white text-xs sm:text-sm font-medium shadow-[0_4px_12px_-3px_rgba(79,70,229,0.45)] whitespace-nowrap shrink-0"
        >
          <span>Agency Overview</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>

      <PageStateBar value={previewState} onChange={setPreviewState} />

      {/* Client Management Table Card matching reference Screen 6 */}
      <section className="dmp-card overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search clients..."
              aria-label="Search clients"
              className="w-full h-10 pl-9 pr-3 text-sm rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] text-[#0F172A] placeholder:text-[#94A3B8] focus:bg-white focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>
          <span className="text-xs text-[#64748B] tabular-nums">
            Showing {visibleClients.length} of {DEMO_CLIENTS.length} clients
          </span>
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden divide-y divide-[#F1F5F9]">
          {visibleClients.map((c, idx) => (
            <div key={c.id} className="p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className={`w-9 h-9 rounded-full font-semibold text-sm inline-flex items-center justify-center shrink-0 ${AVATAR_TONES[idx % AVATAR_TONES.length]}`}>
                    {c.name.charAt(0)}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0F172A] truncate">{c.name}</p>
                    <p className="text-xs text-[#64748B] truncate">{c.industry} · {c.timezone}</p>
                  </div>
                </div>
                <Badge variant={c.health === 'On Track' ? 'success' : c.health === 'Watch' ? 'warning' : 'error'}>
                  {c.health}
                </Badge>
              </div>
              <div className="flex items-center justify-between text-xs">
                <MiniChannelBadges />
                {canViewCosts ? (
                  <span className="font-semibold text-[#0F172A] tabular-nums">{formatMoney(c.monthlyBudget, c.currency)}</span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[#64748B]"><Lock className="w-3 h-3" /> Hidden</span>
                )}
              </div>
              <Link
                to={`/clients/${c.id}`}
                className="w-full inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg dmp-btn-gradient bg-[#4F46E5] text-white text-xs font-medium"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          ))}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-[#F8FAFC] border-b border-[#E5E7EB] text-xs text-[#64748B]">
              <tr>
                <th className="py-3 px-5 font-medium">Client</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium">Connected Accounts (DEMO)</th>
                <th className="py-3 px-4 font-medium text-right">Monthly Budget</th>
                <th className="py-3 px-5 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {visibleClients.map((c, idx) => (
                <tr key={c.id} className="hover:bg-[#F8FAFC] transition-colors">
                  <td className="py-3.5 px-5">
                    <div className="flex items-center gap-3">
                      <span className={`w-9 h-9 rounded-full font-semibold text-sm inline-flex items-center justify-center shrink-0 ${AVATAR_TONES[idx % AVATAR_TONES.length]}`}>
                        {c.name.charAt(0)}
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold text-[#0F172A]">{c.name}</p>
                        <p className="text-xs text-[#64748B]">{c.industry} · {c.timezone}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <Badge variant={c.health === 'On Track' ? 'success' : c.health === 'Watch' ? 'warning' : 'error'}>
                      {c.health}
                    </Badge>
                  </td>
                  <td className="py-3.5 px-4">
                    <MiniChannelBadges />
                  </td>
                  <td className="py-3.5 px-4 text-right tabular-nums">
                    {canViewCosts ? (
                      <span className="font-semibold text-[#0F172A]">{formatMoney(c.monthlyBudget, c.currency)}</span>
                    ) : (
                      <span className="inline-flex items-center justify-end gap-1 text-xs text-[#64748B]">
                        <Lock className="w-3 h-3" aria-hidden="true" /> Hidden
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <Link
                      to={`/clients/${c.id}`}
                      className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-[#EEF2FF] hover:bg-[#E0E7FF] text-[#4338CA] text-xs font-medium transition-colors"
                    >
                      <span>Open</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              ))}
              {visibleClients.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 px-5 text-center text-xs text-[#64748B]">
                    No clients matched &ldquo;{search}&rdquo;.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

