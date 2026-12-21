import { useRef, useState, type KeyboardEvent } from 'react';
import { BarChart3, Bot, CheckCircle2, FileText, Layers, ShieldAlert, Users } from 'lucide-react';
import {
  getNextTabIndex,
  PRODUCT_TOUR_TABS,
  type TourTabId,
} from './homeSectionsData';

const TAB_ICONS: Record<TourTabId, typeof BarChart3> = {
  dashboard: BarChart3,
  campaigns: Layers,
  crm: Users,
  copilot: Bot,
  reports: FileText,
};

function TourPanelBody({ id }: { id: TourTabId }) {
  if (id === 'dashboard') {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Active clients', value: '8 brands', note: 'Isolated scopes' },
            { label: 'Ad spend (DEMO)', value: '₹3,18,000', note: 'Google + Meta' },
            { label: 'GA4 sessions', value: '48,920', note: 'Kept separate' },
            { label: 'CRM leads', value: '142', note: 'Confirmed in CRM' },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-lg border border-[var(--dmp-border)] bg-[var(--dmp-bg)] p-3"
            >
              <p className="text-[11px] text-[var(--dmp-text-muted)]">{kpi.label}</p>
              <p className="text-base sm:text-lg font-semibold text-[var(--dmp-text-heading)] tabular-nums mt-0.5">
                {kpi.value}
              </p>
              <p className="text-[10px] text-[var(--dmp-text-muted)] mt-0.5">{kpi.note}</p>
            </div>
          ))}
        </div>
        <div className="rounded-lg border border-[var(--dmp-border)] bg-[var(--dmp-bg)] p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[var(--dmp-text-heading)]">Daily pacing trend (DEMO)</span>
            <span className="text-[var(--dmp-text-muted)]">IST · INR</span>
          </div>
          <div className="grid grid-cols-12 gap-1.5 items-end h-28" aria-hidden="true">
            {[42, 54, 48, 66, 61, 74, 68, 82, 71, 86, 79, 92].map((h, i) => (
              <div key={i} className="h-full flex flex-col justify-end gap-0.5">
                <div
                  className="w-full rounded-t bg-[var(--dmp-series-google)]/85"
                  style={{ height: `${Math.round(h * 0.56)}%` }}
                />
                <div
                  className="w-full rounded-t bg-[var(--dmp-series-meta)]/80"
                  style={{ height: `${Math.round(h * 0.34)}%` }}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (id === 'campaigns') {
    return (
      <div className="rounded-lg border border-[var(--dmp-border)] bg-[var(--dmp-bg)] overflow-x-auto">
        <table className="w-full min-w-[460px] text-left text-xs border-collapse">
          <thead className="border-b border-[var(--dmp-border)] text-[var(--dmp-text-muted)] bg-[var(--dmp-surface)]">
            <tr>
              <th className="py-2.5 px-3 font-medium">Campaign (DEMO)</th>
              <th className="py-2.5 px-3 font-medium">Channel</th>
              <th className="py-2.5 px-3 font-medium text-right">Link clicks</th>
              <th className="py-2.5 px-3 font-medium text-right">All clicks</th>
              <th className="py-2.5 px-3 font-medium text-right">GA4 sessions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--dmp-border)] text-[var(--dmp-text-body)]">
            <tr>
              <td className="py-2.5 px-3 font-medium text-[var(--dmp-text-heading)]">Search — High Intent</td>
              <td className="py-2.5 px-3">Google Ads</td>
              <td className="py-2.5 px-3 text-right tabular-nums">6,240</td>
              <td className="py-2.5 px-3 text-right tabular-nums">7,180</td>
              <td className="py-2.5 px-3 text-right tabular-nums text-[var(--dmp-text-muted)]">Separate view</td>
            </tr>
            <tr>
              <td className="py-2.5 px-3 font-medium text-[var(--dmp-text-heading)]">Retargeting — Reels</td>
              <td className="py-2.5 px-3">Meta Ads</td>
              <td className="py-2.5 px-3 text-right tabular-nums">4,110</td>
              <td className="py-2.5 px-3 text-right tabular-nums">8,940</td>
              <td className="py-2.5 px-3 text-right tabular-nums text-[var(--dmp-text-muted)]">Separate view</td>
            </tr>
            <tr>
              <td className="py-2.5 px-3 font-medium text-[var(--dmp-text-heading)]">Organic &amp; Referral</td>
              <td className="py-2.5 px-3">GA4 Property</td>
              <td className="py-2.5 px-3 text-right text-[var(--dmp-text-muted)]">—</td>
              <td className="py-2.5 px-3 text-right text-[var(--dmp-text-muted)]">—</td>
              <td className="py-2.5 px-3 text-right tabular-nums">48,920</td>
            </tr>
          </tbody>
        </table>
      </div>
    );
  }

  if (id === 'crm') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          {
            stage: 'New (DEMO)',
            leads: [
              { name: 'Arvind Fabrics', source: 'utm_source=google', consent: 'Consent recorded' },
              { name: 'Nila Wellness', source: 'utm_source=meta', consent: 'Pending review' },
            ],
          },
          {
            stage: 'Qualified',
            leads: [
              { name: 'Orbit Kitchens', source: 'utm_source=google', consent: 'Consent recorded' },
              { name: 'Mehta Dental', source: 'Referral', consent: 'Consent recorded' },
            ],
          },
          {
            stage: 'Won (Confirmed)',
            leads: [
              { name: 'Demo Retail Co.', source: 'utm_source=meta', consent: 'Consent recorded' },
            ],
          },
        ].map((col) => (
          <div
            key={col.stage}
            className="rounded-lg border border-[var(--dmp-border)] bg-[var(--dmp-bg)] p-3 space-y-2"
          >
            <p className="text-xs font-semibold text-[var(--dmp-text-heading)]">{col.stage}</p>
            {col.leads.map((lead) => (
              <div
                key={lead.name}
                className="rounded-md border border-[var(--dmp-border)] bg-[var(--dmp-surface)] p-2.5 space-y-1"
              >
                <p className="text-xs font-medium text-[var(--dmp-text-heading)]">{lead.name}</p>
                <p className="text-[10px] text-[var(--dmp-text-muted)]">{lead.source}</p>
                <p className="text-[10px] text-[var(--dmp-accent-text)] font-medium">{lead.consent}</p>
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  }

  if (id === 'copilot') {
    return (
      <div className="rounded-lg border border-[var(--dmp-border)] bg-[var(--dmp-bg)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--dmp-text-heading)]">
            <Bot className="w-4 h-4 text-[var(--dmp-primary)]" aria-hidden="true" />
            AI-generated summary (DEMO)
          </span>
          <span className="text-[var(--dmp-text-muted)]">No live LLM API call</span>
        </div>
        <p className="text-xs sm:text-sm text-[var(--dmp-text-body)] leading-relaxed">
          Search campaign spend reached 82% of monthly pacing with 4 days left, while GA4 sessions grew over the previous 30-day window.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
          <div className="rounded-md border border-[var(--dmp-border)] bg-[var(--dmp-surface)] p-2.5">
            <p className="font-medium text-[var(--dmp-text-heading)]">Evidence window</p>
            <p className="text-[var(--dmp-text-muted)] mt-0.5">Last 30 days · IST · Sample snapshot</p>
          </div>
          <div className="rounded-md border border-[var(--dmp-border)] bg-[var(--dmp-surface)] p-2.5 flex items-start gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-[#D97706] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-medium text-[var(--dmp-text-heading)]">Caveat</p>
              <p className="text-[var(--dmp-text-muted)]">GA4 reporting carries typical 24–48h processing lag.</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 pt-1 text-xs text-[var(--dmp-accent-text)] font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Suggested changes wait in the Approvals Inbox for human review.</span>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-[var(--dmp-border)] bg-[var(--dmp-bg)] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--dmp-border)]">
        <div>
          <p className="text-xs font-semibold text-[var(--dmp-text-heading)]">
            Weekly Client Summary — Demo Retail Co. (DEMO)
          </p>
          <p className="text-[11px] text-[var(--dmp-text-muted)]">
            Date range: Last 30 days · Asia/Kolkata (IST) · Currency: INR
          </p>
        </div>
        <span className="text-[11px] font-medium text-[var(--dmp-primary-text)]">CSV / PDF Preview</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
        <div className="p-2.5 rounded-md bg-[var(--dmp-surface)] border border-[var(--dmp-border)]">
          <p className="text-[var(--dmp-text-muted)]">Google Ads clicks</p>
          <p className="font-semibold text-[var(--dmp-text-heading)] tabular-nums mt-0.5">11,240</p>
        </div>
        <div className="p-2.5 rounded-md bg-[var(--dmp-surface)] border border-[var(--dmp-border)]">
          <p className="text-[var(--dmp-text-muted)]">GA4 web sessions</p>
          <p className="font-semibold text-[var(--dmp-text-heading)] tabular-nums mt-0.5">48,920</p>
        </div>
        <div className="p-2.5 rounded-md bg-[var(--dmp-surface)] border border-[var(--dmp-border)]">
          <p className="text-[var(--dmp-text-muted)]">CRM-confirmed leads</p>
          <p className="font-semibold text-[var(--dmp-text-heading)] tabular-nums mt-0.5">142</p>
        </div>
      </div>
      <p className="text-[11px] text-[var(--dmp-text-muted)]">
        Footnote: Reach is not summed across platforms. Sample snapshot generated from DEMO adapters.
      </p>
    </div>
  );
}

export function HomeProductTourSection() {
  const [activeId, setActiveId] = useState<TourTabId>('dashboard');
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    const nextIdx = getNextTabIndex(idx, e.key, PRODUCT_TOUR_TABS.length);
    if (nextIdx === idx) return;
    e.preventDefault();
    const nextTab = PRODUCT_TOUR_TABS[nextIdx];
    setActiveId(nextTab.id);
    tabRefs.current[nextIdx]?.focus();
  };

  return (
    <section
      id="product-tour"
      aria-labelledby="product-tour-heading"
      className="border-t border-[var(--dmp-border)] bg-[var(--dmp-surface)] scroll-mt-20"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 space-y-8">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-medium text-[var(--dmp-primary-text)]">Product tour</p>
          <h2
            id="product-tour-heading"
            className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--dmp-text-heading)]"
          >
            Explore every workflow before you sign up
          </h2>
          <p className="text-sm sm:text-base text-[var(--dmp-text-muted)]">
            Switch views below to preview how dashboards, campaigns, leads, AI explanations, and reports stay honest.
          </p>
        </div>

        {/* Accessible ARIA tablist with arrow-key, Home, and End navigation */}
        <div
          role="tablist"
          aria-label="Product tour views"
          className="flex flex-wrap gap-2 p-1.5 rounded-xl bg-[var(--dmp-surface-muted)] border border-[var(--dmp-border)]"
        >
          {PRODUCT_TOUR_TABS.map((tab, idx) => {
            const Icon = TAB_ICONS[tab.id];
            const selected = activeId === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                id={`tour-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`tour-panel-${tab.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveId(tab.id)}
                onKeyDown={(e) => handleKeyDown(e, idx)}
                className={`min-h-[44px] px-4 rounded-lg inline-flex items-center gap-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--dmp-primary)] ${
                  selected
                    ? 'bg-[var(--dmp-surface)] text-[var(--dmp-text-heading)] border border-[var(--dmp-border)] shadow-xs'
                    : 'text-[var(--dmp-text-muted)] hover:text-[var(--dmp-text-heading)] border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* All panels remain in the DOM for crawlers & no-JS readability */}
        <div className="rounded-2xl border border-[var(--dmp-border)] bg-[var(--dmp-surface)] overflow-hidden min-h-[340px]">
          {PRODUCT_TOUR_TABS.map((tab) => {
            const isActive = activeId === tab.id;
            return (
              <div
                key={tab.id}
                id={`tour-panel-${tab.id}`}
                role="tabpanel"
                aria-labelledby={`tour-tab-${tab.id}`}
                hidden={!isActive}
                className={`p-5 sm:p-8 space-y-5 transition-opacity duration-200 ${
                  isActive ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 max-w-2xl">
                    <h3 className="text-lg font-semibold text-[var(--dmp-text-heading)]">{tab.heading}</h3>
                    <p className="text-sm text-[var(--dmp-text-body)]">{tab.summary}</p>
                  </div>
                  <span className="text-[11px] font-medium px-2.5 py-1 rounded border border-[var(--dmp-border)] bg-[var(--dmp-bg)] text-[var(--dmp-text-muted)] whitespace-nowrap">
                    DEMO DATA
                  </span>
                </div>

                <TourPanelBody id={tab.id} />

                <p className="text-xs text-[var(--dmp-text-muted)]">{tab.sourceNote}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
