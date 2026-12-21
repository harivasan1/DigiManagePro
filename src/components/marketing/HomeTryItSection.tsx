import { useState } from 'react';
import { HelpCircle, Lock } from 'lucide-react';
import { buildSvgLinePoints, formatDemoInr, formatDemoInteger } from './publicShellLogic';
import {
  getMiniDemoRoleNote,
  getMiniDemoSnapshot,
  MINI_DEMO_RANGES,
  MINI_DEMO_ROLES,
  type MiniDemoRange,
  type MiniDemoRole,
} from './homeSectionsData';

export function HomeTryItSection() {
  const [role, setRole] = useState<MiniDemoRole>('Agency Owner');
  const [range, setRange] = useState<MiniDemoRange>('30d');

  const snapshot = getMiniDemoSnapshot(role, range);
  const svgPoints = buildSvgLinePoints(snapshot.series, 420, 110, 8);
  const roleNote = getMiniDemoRoleNote(role);

  return (
    <section
      id="try-it"
      aria-labelledby="try-it-heading"
      className="bg-[var(--dmp-bg)] border-t border-[var(--dmp-border)] scroll-mt-20"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 space-y-8">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-medium text-[var(--dmp-primary-text)]">Try it yourself</p>
          <h2
            id="try-it-heading"
            className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--dmp-text-heading)]"
          >
            Preview how roles and date ranges change what you see
          </h2>
          <p className="text-sm sm:text-base text-[var(--dmp-text-muted)]">
            Zero network calls — switch between roles from our real permission matrix to see cost visibility rules in action.
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--dmp-border)] bg-[var(--dmp-surface)] p-5 sm:p-8 space-y-6">
          {/* Interactive Controls */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[var(--dmp-border)]">
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[var(--dmp-text-muted)]">View as role</span>
              <div role="group" aria-label="Choose preview role" className="flex flex-wrap gap-2">
                {MINI_DEMO_ROLES.map((r) => {
                  const active = role === r;
                  return (
                    <button
                      key={r}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setRole(r)}
                      className={`min-h-[44px] px-4 rounded-lg text-xs sm:text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--dmp-primary)] ${
                        active
                          ? 'bg-[var(--dmp-primary-btn)] text-white border-[var(--dmp-primary-btn)]'
                          : 'bg-[var(--dmp-bg)] text-[var(--dmp-text-body)] border-[var(--dmp-border)] hover:border-[var(--dmp-border-strong)]'
                      }`}
                    >
                      {r}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[var(--dmp-text-muted)]">Date range</span>
              <div role="group" aria-label="Choose date range" className="flex flex-wrap gap-2">
                {MINI_DEMO_RANGES.map((item) => {
                  const active = range === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setRange(item.id)}
                      className={`min-h-[44px] px-4 rounded-lg text-xs sm:text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--dmp-primary)] ${
                        active
                          ? 'bg-[var(--dmp-text-heading)] text-[var(--dmp-surface)] border-[var(--dmp-text-heading)]'
                          : 'bg-[var(--dmp-bg)] text-[var(--dmp-text-body)] border-[var(--dmp-border)] hover:border-[var(--dmp-border-strong)]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <p className="text-xs text-[var(--dmp-text-muted)]" aria-live="polite">
            <strong className="text-[var(--dmp-text-heading)]">{role}:</strong> {roleNote}
          </p>

          {/* Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Spend card — restricted by rbac.json costs:view */}
            <div
              data-testid="try-it-spend-card"
              className="rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-bg)] p-4 flex flex-col justify-between gap-2 min-h-[120px]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-[var(--dmp-text-muted)]">Ad spend (Google + Meta)</span>
                <span
                  title="Total reported media cost across connected ad accounts. Requires costs:view permission."
                  className="text-[var(--dmp-text-muted)]"
                >
                  <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </div>
              {snapshot.canViewCosts && snapshot.spendInr !== null ? (
                <>
                  <p className="text-2xl font-semibold text-[var(--dmp-text-heading)] tabular-nums">
                    {formatDemoInr(snapshot.spendInr)}
                  </p>
                  <p className="text-[11px] text-[var(--dmp-text-muted)]">{snapshot.currency} · {snapshot.dateRangeLabel}</p>
                </>
              ) : (
                <div className="space-y-1.5">
                  <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--dmp-text-heading)]">
                    <Lock className="w-4 h-4 text-[var(--dmp-primary)] shrink-0" aria-hidden="true" />
                    Restricted
                  </p>
                  <p className="text-[11px] text-[var(--dmp-text-muted)] leading-snug">
                    {snapshot.hiddenCostReason}
                  </p>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-bg)] p-4 flex flex-col justify-between gap-2 min-h-[120px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-[var(--dmp-text-muted)]">Ad clicks (all platforms)</span>
                <span
                  title="Clicks counted inside ad platforms. Kept separate from GA4 sessions because definitions differ."
                  className="text-[var(--dmp-text-muted)]"
                >
                  <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </div>
              <p className="text-2xl font-semibold text-[var(--dmp-text-heading)] tabular-nums">
                {formatDemoInteger(snapshot.adClicks)}
              </p>
              <p className="text-[11px] text-[var(--dmp-text-muted)]">Ad platforms · Not GA4 sessions</p>
            </div>

            <div className="rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-bg)] p-4 flex flex-col justify-between gap-2 min-h-[120px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-[var(--dmp-text-muted)]">GA4 sessions</span>
                <span
                  title="Website visits recorded by GA4. Never merged with Google Ads or Meta Ads clicks."
                  className="text-[var(--dmp-text-muted)]"
                >
                  <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </div>
              <p className="text-2xl font-semibold text-[var(--dmp-text-heading)] tabular-nums">
                {formatDemoInteger(snapshot.ga4Sessions)}
              </p>
              <p className="text-[11px] text-[var(--dmp-text-muted)]">GA4 property · 24–48h lag</p>
            </div>

            <div className="rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-bg)] p-4 flex flex-col justify-between gap-2 min-h-[120px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-[var(--dmp-text-muted)]">CRM-confirmed leads</span>
                <span
                  title="Leads logged in the Lead CRM, tracked separately from ad-platform pixel conversions."
                  className="text-[var(--dmp-text-muted)]"
                >
                  <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </div>
              <p className="text-2xl font-semibold text-[var(--dmp-text-heading)] tabular-nums">
                {formatDemoInteger(snapshot.crmLeads)}
              </p>
              <p className="text-[11px] text-[var(--dmp-text-muted)]">Lead CRM · Verified separately</p>
            </div>
          </div>

          {/* Inline SVG Trend Chart */}
          <div className="rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-bg)] p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-[var(--dmp-text-heading)]">
                GA4 sessions trend — {snapshot.dateRangeLabel}
              </span>
              <span className="text-[var(--dmp-text-muted)]">
                {snapshot.timezone} · {snapshot.updatedLabel}
              </span>
            </div>
            <svg
              viewBox="0 0 420 110"
              className="w-full h-28 overflow-visible"
              role="img"
              aria-label={`Line chart showing GA4 sessions trend for ${snapshot.dateRangeLabel}`}
            >
              <desc>Illustrative DEMO line chart for {snapshot.dateRangeLabel} viewed as {role}.</desc>
              <line x1="0" y1="28" x2="420" y2="28" stroke="var(--dmp-border)" strokeDasharray="3 4" />
              <line x1="0" y1="68" x2="420" y2="68" stroke="var(--dmp-border)" strokeDasharray="3 4" />
              <line x1="0" y1="102" x2="420" y2="102" stroke="var(--dmp-border)" />
              <polyline
                fill="none"
                stroke="var(--dmp-series-ga4)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={svgPoints}
              />
            </svg>
            <p className="text-[11px] text-[var(--dmp-text-muted)]">
              DEMO DATA — Ad clicks and GA4 sessions are plotted and reported separately. No live data is fetched.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
