import { useState } from 'react';
import { Check, Sparkles, X } from 'lucide-react';
import { useCountUp, useInViewOnce, useMotion } from '../../motion';
import {
  buildSvgLinePoints,
  formatDemoInteger,
  formatDemoInr,
  HERO_DEMO_METRICS,
} from './publicShellLogic';

const CHART_WIDTH = 190;
const CHART_HEIGHT = 60;
const SESSIONS_POINTS = buildSvgLinePoints(HERO_DEMO_METRICS.sparklinePoints, CHART_WIDTH, CHART_HEIGHT, 6);
const AD_CLICKS_POINTS = buildSvgLinePoints(HERO_DEMO_METRICS.adClicksPoints, CHART_WIDTH, CHART_HEIGHT, 6);

/**
 * Code-built HTML/CSS/SVG animated DEMO product panel for the Home hero.
 * - Zero external images, zero network calls, zero looping animations.
 * - Ad clicks and GA4 sessions are rendered in TWO separate charts with independent scales.
 * - Under prefers-reduced-motion, paused motion, or no-JS, renders final values immediately.
 */
export function HeroProductPanel() {
  const { shouldPauseMotion, hydrated } = useMotion();
  const { ref, isVisible } = useInViewOnce<HTMLDivElement>({ threshold: 0.15, rootMargin: '0px' });
  const [aiDecision, setAiDecision] = useState<'none' | 'approved' | 'rejected'>('none');

  const animateNow = hydrated && isVisible && !shouldPauseMotion;

  const spendVal = useCountUp(HERO_DEMO_METRICS.spendInr, { active: animateNow, durationMs: 280 });
  const sessionsVal = useCountUp(HERO_DEMO_METRICS.ga4Sessions, { active: animateNow, durationMs: 280 });
  const leadsVal = useCountUp(HERO_DEMO_METRICS.crmLeads, { active: animateNow, durationMs: 240 });
  const convVal = useCountUp(HERO_DEMO_METRICS.platformConversions, { active: animateNow, durationMs: 240 });

  // Always show final values when not hydrated (SSR/prerender/no-JS) or motion paused
  const showFinal = !hydrated || shouldPauseMotion;
  const spendText = showFinal ? HERO_DEMO_METRICS.spendFormatted : formatDemoInr(spendVal);
  const sessionsText = showFinal ? HERO_DEMO_METRICS.ga4SessionsFormatted : formatDemoInteger(sessionsVal);
  const leadsText = showFinal ? HERO_DEMO_METRICS.crmLeadsFormatted : formatDemoInteger(leadsVal);
  const convText = showFinal ? HERO_DEMO_METRICS.platformConversionsFormatted : formatDemoInteger(convVal);

  return (
    <div
      ref={ref}
      role="region"
      aria-label="Demo dashboard preview"
      className="relative rounded-2xl border border-[var(--dmp-border)] bg-[var(--dmp-surface)] p-4 sm:p-5 shadow-[var(--dmp-shadow-hover)] min-h-[380px] flex flex-col justify-between gap-3.5 overflow-hidden"
    >
      {/* Panel header: generic client name + DEMO DATA tag */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--dmp-border)]">
        <div>
          <p className="text-xs font-semibold text-[var(--dmp-text-heading)]">
            {HERO_DEMO_METRICS.clientName} — Overview
          </p>
          <p className="text-[11px] text-[var(--dmp-text-muted)] tabular-nums">
            {HERO_DEMO_METRICS.dateRangeLabel} · {HERO_DEMO_METRICS.updatedLabel}
          </p>
        </div>
        <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[var(--dmp-primary-soft)] text-[var(--dmp-primary-text)] border border-[var(--dmp-primary)]/20 whitespace-nowrap shrink-0">
          DEMO DATA
        </span>
      </div>

      {/* 4 separate KPI tiles: Ad spend, GA4 sessions, CRM-confirmed leads, Platform conversions */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-bg)] p-2.5">
          <p className="text-[11px] text-[var(--dmp-text-muted)] truncate">Ad spend</p>
          <p className="mt-0.5 text-sm sm:text-base font-semibold text-[var(--dmp-text-heading)] tabular-nums truncate">
            {spendText}
          </p>
          <p className="text-[10px] text-[var(--dmp-success-text)] tabular-nums truncate">
            {HERO_DEMO_METRICS.deltaLabel}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-bg)] p-2.5">
          <p className="text-[11px] text-[var(--dmp-text-muted)] truncate">GA4 sessions</p>
          <p className="mt-0.5 text-sm sm:text-base font-semibold text-[var(--dmp-text-heading)] tabular-nums truncate">
            {sessionsText}
          </p>
          <p className="text-[10px] text-[var(--dmp-text-muted)] truncate">
            Website visits (GA4)
          </p>
        </div>

        <div className="rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-bg)] p-2.5">
          <p className="text-[11px] text-[var(--dmp-text-muted)] truncate">CRM-confirmed leads</p>
          <p className="mt-0.5 text-sm sm:text-base font-semibold text-[var(--dmp-text-heading)] tabular-nums truncate">
            {leadsText}
          </p>
          <p className="text-[10px] text-[var(--dmp-accent-text)] truncate">
            First-party verified
          </p>
        </div>

        <div className="rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-bg)] p-2.5">
          <p className="text-[11px] text-[var(--dmp-text-muted)] truncate">Platform conversions</p>
          <p className="mt-0.5 text-sm sm:text-base font-semibold text-[var(--dmp-text-heading)] tabular-nums truncate">
            {convText}
          </p>
          <p className="text-[10px] text-[var(--dmp-text-muted)] truncate">
            Ad-network attributed
          </p>
        </div>
      </div>

      {/* Two SEPARATE small charts — never share a scale */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-bg)] p-3 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-medium text-[var(--dmp-text-heading)]">Ad clicks</span>
            <span className="text-[var(--dmp-text-muted)] tabular-nums">{HERO_DEMO_METRICS.adClicksFormatted}</span>
          </div>
          <p className="text-[10px] text-[var(--dmp-text-muted)]">Source: Google &amp; Meta Ads (own scale: 0–25k)</p>
          <svg
            role="img"
            aria-label="Ad clicks trend rising across 12 intervals on its own 0 to 25 index scale"
            viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
            width={CHART_WIDTH}
            height={CHART_HEIGHT}
            className="w-full h-[56px] overflow-visible"
          >
            <desc>
              Illustrative DEMO ad clicks trend (Google and Meta Ads) on its own independent scale, kept strictly separate from GA4 sessions.
            </desc>
            <line x1="0" y1="16" x2={CHART_WIDTH} y2="16" stroke="var(--dmp-border)" strokeDasharray="3 4" />
            <line x1="0" y1="44" x2={CHART_WIDTH} y2="44" stroke="var(--dmp-border)" strokeDasharray="3 4" />
            <polyline
              fill="none"
              stroke="var(--dmp-channel-google)"
              strokeWidth="2.25"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={AD_CLICKS_POINTS}
              className="dmp-line-draw"
              style={
                animateNow
                  ? {
                      strokeDasharray: 260,
                      animation: 'dmp-line-draw 280ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
                    }
                  : undefined
              }
            />
          </svg>
        </div>

        <div className="rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-bg)] p-3 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-medium text-[var(--dmp-text-heading)]">GA4 sessions</span>
            <span className="text-[var(--dmp-text-muted)] tabular-nums">{HERO_DEMO_METRICS.ga4SessionsFormatted}</span>
          </div>
          <p className="text-[10px] text-[var(--dmp-text-muted)]">Source: GA4 Data API (own scale: 0–50k)</p>
          <svg
            role="img"
            aria-label="GA4 sessions trend rising across 12 intervals on its own 0 to 50 index scale"
            viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
            width={CHART_WIDTH}
            height={CHART_HEIGHT}
            className="w-full h-[56px] overflow-visible"
          >
            <desc>
              Illustrative DEMO GA4 website sessions trend on its own independent scale, kept strictly separate from ad platform clicks.
            </desc>
            <line x1="0" y1="16" x2={CHART_WIDTH} y2="16" stroke="var(--dmp-border)" strokeDasharray="3 4" />
            <line x1="0" y1="44" x2={CHART_WIDTH} y2="44" stroke="var(--dmp-border)" strokeDasharray="3 4" />
            <polyline
              fill="none"
              stroke="var(--dmp-channel-ga4)"
              strokeWidth="2.25"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={SESSIONS_POINTS}
              className="dmp-line-draw"
              style={
                animateNow
                  ? {
                      strokeDasharray: 260,
                      animation: 'dmp-line-draw 280ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
                    }
                  : undefined
              }
            />
          </svg>
        </div>
      </div>

      {/* Google vs Meta Spend Comparison (spend is additive; reach stays separate) */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-medium text-[var(--dmp-text-heading)]">Channel spend split (DEMO)</span>
          <span className="text-[var(--dmp-text-muted)] tabular-nums">Reach stays separate</span>
        </div>

        <div className="space-y-1 text-[11px]">
          <div className="flex items-center justify-between tabular-nums">
            <span className="text-[var(--dmp-text-body)] font-medium">Google Ads</span>
            <span className="text-[var(--dmp-text-muted)]">
              {HERO_DEMO_METRICS.googleSpendFormatted} ({HERO_DEMO_METRICS.googleSharePct}%)
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-[var(--dmp-surface-muted)] overflow-hidden">
            <div
              className="h-full rounded-full origin-left dmp-bar-grow"
              style={{
                width: `${HERO_DEMO_METRICS.googleSharePct}%`,
                backgroundColor: 'var(--dmp-channel-google)',
                transform: animateNow ? undefined : 'scaleX(1)',
                animation: animateNow
                  ? 'dmp-bar-grow 260ms cubic-bezier(0.16, 1, 0.3, 1) both'
                  : undefined,
              }}
            />
          </div>
        </div>

        <div className="space-y-1 text-[11px]">
          <div className="flex items-center justify-between tabular-nums">
            <span className="text-[var(--dmp-text-body)] font-medium">Meta Ads</span>
            <span className="text-[var(--dmp-text-muted)]">
              {HERO_DEMO_METRICS.metaSpendFormatted} ({HERO_DEMO_METRICS.metaSharePct}%)
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-[var(--dmp-surface-muted)] overflow-hidden">
            <div
              className="h-full rounded-full origin-left dmp-bar-grow"
              style={{
                width: `${HERO_DEMO_METRICS.metaSharePct}%`,
                backgroundColor: 'var(--dmp-channel-meta)',
                transform: animateNow ? undefined : 'scaleX(1)',
                animation: animateNow
                  ? 'dmp-bar-grow 260ms cubic-bezier(0.16, 1, 0.3, 1) 60ms both'
                  : undefined,
              }}
            />
          </div>
        </div>
      </div>

      {/* AI-generated Insight Card with qualitative confidence + DEMO-only Approve/Reject */}
      <div
        className="rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-primary-soft)]/55 p-3 space-y-2"
        style={
          animateNow
            ? {
                animation: 'dmp-fade-in 240ms cubic-bezier(0.16, 1, 0.3, 1) 80ms both',
              }
            : undefined
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--dmp-primary-text)]">
            <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>AI-generated (DEMO)</span>
          </span>
          <span className="px-2 py-0.5 rounded bg-[var(--dmp-warning-soft)] text-[var(--dmp-warning-text)] font-medium">
            Confidence: {HERO_DEMO_METRICS.aiConfidence}
          </span>
        </div>
        <p className="text-xs text-[var(--dmp-text-body)] leading-snug">
          Google Search pacing is ahead of Meta by 16 percentage points this period. Queue a budget review before applying any change.
        </p>
        <p className="text-[10px] text-[var(--dmp-text-muted)] leading-snug">
          Reason: {HERO_DEMO_METRICS.aiConfidenceReason} Evidence: {HERO_DEMO_METRICS.dateRangeLabel}. Caveat: no live AI API call.
        </p>

        {aiDecision === 'none' ? (
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => setAiDecision('approved')}
              className="min-h-[36px] px-3 rounded-lg bg-[var(--dmp-primary-btn)] hover:bg-[var(--dmp-primary-btn-hover)] text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Approve (DEMO)</span>
            </button>
            <button
              type="button"
              onClick={() => setAiDecision('rejected')}
              className="min-h-[36px] px-3 rounded-lg border border-[var(--dmp-border-strong)] bg-[var(--dmp-surface)] text-[var(--dmp-text-heading)] hover:bg-[var(--dmp-surface-hover)] text-xs font-medium inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reject (DEMO)</span>
            </button>
          </div>
        ) : (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--dmp-border)] bg-[var(--dmp-surface)] px-2.5 py-1.5 text-[11px] text-[var(--dmp-text-heading)]"
          >
            <span>
              DEMO confirmation: marked <strong>{aiDecision}</strong> locally. No real change was executed.
            </span>
            <button
              type="button"
              onClick={() => setAiDecision('none')}
              className="text-[var(--dmp-primary-text)] font-medium underline cursor-pointer"
            >
              Reset
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
