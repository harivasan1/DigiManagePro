import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  FileText,
  Play,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { Reveal, useInViewOnce } from '../../motion';
import { ProviderLogoTile } from '../ui/BrandLogos';
import { FINAL_CTA_SECTION_ID, VIDEO_SECTION_ID } from './publicShellLogic';
import {
  HOME_FAQS,
  HOME_INTEGRATIONS,
  HOME_OUTCOME_FEATURES,
  HOME_SECURITY_POINTS,
  HOW_IT_WORKS_STEPS,
  WHO_ITS_FOR_CARDS,
  type OutcomeFeatureCard,
} from './homeSectionsData';
import walkthroughPoster from '../../assets/images/product_walkthrough_poster_1797679360664.jpg';

const ProductWalkthroughPlayer = lazy(() =>
  import('./ProductWalkthroughPlayer').then((m) => ({
    default: m.ProductWalkthroughPlayer,
  }))
);

function StepIllustration({ stepId }: { stepId: string }) {
  if (stepId === 'connect') {
    return (
      <svg viewBox="0 0 360 220" className="w-full h-auto" role="img" aria-label="Illustration of connecting marketing accounts">
        <rect x="16" y="20" width="328" height="180" rx="14" fill="var(--dmp-bg)" stroke="var(--dmp-border)" />
        <rect x="42" y="56" width="84" height="32" rx="8" fill="var(--dmp-surface)" stroke="var(--dmp-border-strong)" />
        <text x="84" y="76" textAnchor="middle" fontSize="11" fill="var(--dmp-text-heading)" fontWeight="500">Google Ads</text>
        <rect x="42" y="100" width="84" height="32" rx="8" fill="var(--dmp-surface)" stroke="var(--dmp-border-strong)" />
        <text x="84" y="120" textAnchor="middle" fontSize="11" fill="var(--dmp-text-heading)" fontWeight="500">Meta Ads</text>
        <rect x="42" y="144" width="84" height="32" rx="8" fill="var(--dmp-surface)" stroke="var(--dmp-border-strong)" />
        <text x="84" y="164" textAnchor="middle" fontSize="11" fill="var(--dmp-text-heading)" fontWeight="500">GA4</text>
        <path d="M126 72 C175 72, 175 116, 224 116" fill="none" stroke="var(--dmp-primary)" strokeWidth="2" />
        <path d="M126 116 L224 116" fill="none" stroke="var(--dmp-accent)" strokeWidth="2" />
        <path d="M126 160 C175 160, 175 116, 224 116" fill="none" stroke="var(--dmp-series-ga4)" strokeWidth="2" />
        <rect x="224" y="84" width="96" height="64" rx="12" fill="var(--dmp-surface)" stroke="var(--dmp-primary)" strokeWidth="1.5" />
        <text x="272" y="112" textAnchor="middle" fontSize="11" fill="var(--dmp-text-heading)" fontWeight="600">Workspace</text>
        <text x="272" y="129" textAnchor="middle" fontSize="9.5" fill="var(--dmp-text-muted)">DEMO adapters</text>
      </svg>
    );
  }
  if (stepId === 'dashboard') {
    return (
      <svg viewBox="0 0 360 220" className="w-full h-auto" role="img" aria-label="Illustration of unified client dashboard">
        <rect x="16" y="20" width="328" height="180" rx="14" fill="var(--dmp-bg)" stroke="var(--dmp-border)" />
        <rect x="34" y="38" width="92" height="50" rx="8" fill="var(--dmp-surface)" stroke="var(--dmp-border)" />
        <rect x="134" y="38" width="92" height="50" rx="8" fill="var(--dmp-surface)" stroke="var(--dmp-border)" />
        <rect x="234" y="38" width="92" height="50" rx="8" fill="var(--dmp-surface)" stroke="var(--dmp-border)" />
        <rect x="46" y="52" width="44" height="6" rx="3" fill="var(--dmp-border-strong)" />
        <rect x="46" y="65" width="60" height="10" rx="4" fill="var(--dmp-primary)" opacity="0.85" />
        <rect x="146" y="52" width="44" height="6" rx="3" fill="var(--dmp-border-strong)" />
        <rect x="146" y="65" width="54" height="10" rx="4" fill="var(--dmp-accent)" opacity="0.85" />
        <rect x="246" y="52" width="44" height="6" rx="3" fill="var(--dmp-border-strong)" />
        <rect x="246" y="65" width="48" height="10" rx="4" fill="var(--dmp-text-heading)" opacity="0.7" />
        <rect x="34" y="102" width="292" height="80" rx="8" fill="var(--dmp-surface)" stroke="var(--dmp-border)" />
        <polyline
          points="52,162 92,150 132,154 172,136 212,140 252,124 304,118"
          fill="none"
          stroke="var(--dmp-primary)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 360 220" className="w-full h-auto" role="img" aria-label="Illustration of reporting and human approval workflow">
      <rect x="16" y="20" width="328" height="180" rx="14" fill="var(--dmp-bg)" stroke="var(--dmp-border)" />
      <rect x="44" y="42" width="272" height="136" rx="10" fill="var(--dmp-surface)" stroke="var(--dmp-border)" />
      <rect x="64" y="62" width="140" height="8" rx="4" fill="var(--dmp-text-heading)" opacity="0.75" />
      <rect x="64" y="80" width="200" height="6" rx="3" fill="var(--dmp-border-strong)" />
      <rect x="64" y="94" width="170" height="6" rx="3" fill="var(--dmp-border-strong)" />
      <rect x="64" y="124" width="110" height="32" rx="8" fill="var(--dmp-primary)" />
      <text x="119" y="144" textAnchor="middle" fontSize="11" fill="#FFFFFF" fontWeight="500">Approve &amp; log</text>
      <circle cx="272" cy="140" r="16" fill="rgba(20, 184, 166, 0.14)" />
      <path d="M265 140 l5 5 l10 -10" fill="none" stroke="var(--dmp-accent-text)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function WhoItsForSection() {
  return (
    <section
      id="who-its-for"
      aria-labelledby="who-its-for-heading"
      className="bg-[var(--dmp-surface)] border-b border-[var(--dmp-border)] scroll-mt-20"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-8">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-medium text-[var(--dmp-primary-text)]">Is this for me?</p>
          <h2
            id="who-its-for-heading"
            className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--dmp-text-heading)]"
          >
            Built for teams and independent marketers alike
          </h2>
          <p className="text-sm sm:text-base text-[var(--dmp-text-muted)]">
            Choose the workspace setup that fits how you manage clients, budgets, and reporting.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {WHO_ITS_FOR_CARDS.map((card, idx) => (
            <Reveal key={card.id} delayMs={idx * 70}>
              <article className="h-full rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-bg)] p-6 flex flex-col justify-between gap-5 transition-transform duration-150 hover:-translate-y-1 focus-within:-translate-y-1">
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-[var(--dmp-text-heading)]">{card.title}</h3>
                  <p className="text-sm text-[var(--dmp-text-body)] leading-relaxed">{card.outcome}</p>
                  <ul className="space-y-1.5 text-xs text-[var(--dmp-text-muted)] pt-1">
                    {card.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-2">
                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[var(--dmp-accent)] shrink-0" aria-hidden="true" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  to={card.to}
                  className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-medium text-[var(--dmp-primary-text)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--dmp-primary)] rounded"
                >
                  <span>{card.ctaLabel}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function HowItWorksSection() {
  const [activeIdx, setActiveIdx] = useState(0);
  const stepRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idxAttr = entry.target.getAttribute('data-step-idx');
            const parsed = idxAttr ? Number(idxAttr) : NaN;
            if (Number.isInteger(parsed)) setActiveIdx(parsed);
          }
        }
      },
      { threshold: 0.5, rootMargin: '-15% 0px -30% 0px' }
    );
    for (const el of stepRefs.current) {
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="bg-[var(--dmp-bg)] scroll-mt-20"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 space-y-10">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-medium text-[var(--dmp-primary-text)]">How it works</p>
          <h2
            id="how-it-works-heading"
            className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--dmp-text-heading)]"
          >
            From setup to reviewed client reports in three steps
          </h2>
          <p className="text-sm sm:text-base text-[var(--dmp-text-muted)]">
            A calm workflow that keeps data accurate and puts people in charge of every change.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Steps column — all three steps always rendered */}
          <div className="lg:col-span-6 space-y-5">
            {HOW_IT_WORKS_STEPS.map((step, idx) => {
              const active = activeIdx === idx;
              return (
                <div
                  key={step.id}
                  ref={(el) => {
                    stepRefs.current[idx] = el;
                  }}
                  data-step-idx={idx}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onFocus={() => setActiveIdx(idx)}
                  className={`rounded-xl border p-5 sm:p-6 transition-colors duration-200 ${
                    active
                      ? 'border-[var(--dmp-primary)] bg-[var(--dmp-surface)]'
                      : 'border-[var(--dmp-border)] bg-[var(--dmp-surface)]/70'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    aria-pressed={active}
                    className="w-full text-left space-y-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--dmp-primary)] rounded"
                  >
                    <span className="text-xs font-semibold text-[var(--dmp-primary-text)] tabular-nums">
                      Step {step.number}
                    </span>
                    <h3 className="text-lg font-semibold text-[var(--dmp-text-heading)]">{step.title}</h3>
                    <p className="text-sm text-[var(--dmp-text-body)] leading-relaxed">{step.description}</p>
                    <p className="text-xs text-[var(--dmp-text-muted)]">{step.detail}</p>
                  </button>

                  {/* Mobile inline illustration per step (no scroll-jacking) */}
                  <div className="mt-4 lg:hidden">
                    <StepIllustration stepId={step.id} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop sticky illustration switcher */}
          <div className="hidden lg:block lg:col-span-6 sticky top-24">
            <div className="rounded-2xl border border-[var(--dmp-border)] bg-[var(--dmp-surface)] p-6">
              <div className="transition-opacity duration-200 opacity-100">
                <StepIllustration stepId={HOW_IT_WORKS_STEPS[activeIdx]?.id ?? 'connect'} />
              </div>
              <p className="mt-3 text-xs text-[var(--dmp-text-muted)]">
                Step {HOW_IT_WORKS_STEPS[activeIdx]?.number}: {HOW_IT_WORKS_STEPS[activeIdx]?.title}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function FeatureIcon({ kind }: { kind: OutcomeFeatureCard['icon'] }) {
  switch (kind) {
    case 'chart':
      return <BarChart3 className="w-5 h-5 text-[var(--dmp-primary)]" aria-hidden="true" />;
    case 'users':
      return <Users className="w-5 h-5 text-[var(--dmp-primary)]" aria-hidden="true" />;
    case 'file':
      return <FileText className="w-5 h-5 text-[var(--dmp-primary)]" aria-hidden="true" />;
    case 'check':
      return <CheckCircle2 className="w-5 h-5 text-[var(--dmp-accent-text)]" aria-hidden="true" />;
    case 'sparkles':
      return <Sparkles className="w-5 h-5 text-[var(--dmp-primary)]" aria-hidden="true" />;
    case 'shield':
      return <ShieldCheck className="w-5 h-5 text-[var(--dmp-accent-text)]" aria-hidden="true" />;
  }
}

export function OutcomeFeaturesSection() {
  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="bg-[var(--dmp-surface)] border-t border-[var(--dmp-border)] scroll-mt-20"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 space-y-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-medium text-[var(--dmp-primary-text)]">Features</p>
            <h2
              id="features-heading"
              className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--dmp-text-heading)]"
            >
              Everything needed to run marketing with clarity
            </h2>
            <p className="text-sm sm:text-base text-[var(--dmp-text-muted)]">
              Practical workflows designed around accurate metrics, lead accountability, and role-safe collaboration.
            </p>
          </div>
          <Link
            to="/features"
            className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-medium text-[var(--dmp-primary-text)] hover:underline whitespace-nowrap shrink-0"
          >
            <span>See all features</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {HOME_OUTCOME_FEATURES.map((item, idx) => (
            <Reveal key={item.id} delayMs={(idx % 3) * 70}>
              <article className="h-full rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-bg)] p-6 space-y-3 transition-transform duration-150 hover:-translate-y-0.5">
                <div className="w-10 h-10 rounded-lg bg-[var(--dmp-surface)] border border-[var(--dmp-border)] flex items-center justify-center">
                  <FeatureIcon kind={item.icon} />
                </div>
                <h3 className="text-base font-semibold text-[var(--dmp-text-heading)]">{item.title}</h3>
                <p className="text-sm text-[var(--dmp-text-body)] leading-relaxed">{item.outcome}</p>
                <p className="text-xs text-[var(--dmp-text-muted)]">{item.detail}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function ConnectorGlyph({
  id,
}: {
  id: 'google-ads' | 'meta-ads' | 'ga4' | 'search-console' | 'business-profile';
}) {
  const map = {
    'google-ads': 'google_ads',
    'meta-ads': 'meta_ads',
    ga4: 'ga4',
    'search-console': 'search_console',
    'business-profile': 'business_profile',
  } as const;
  return <ProviderLogoTile provider={map[id]} size="md" />;
}

export function IntegrationsSection() {
  return (
    <section
      id="integrations"
      aria-labelledby="integrations-heading"
      className="bg-[var(--dmp-bg)] border-t border-[var(--dmp-border)] scroll-mt-20"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 space-y-8">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-medium text-[var(--dmp-primary-text)]">Integrations</p>
          <h2
            id="integrations-heading"
            className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--dmp-text-heading)]"
          >
            Built around the channels marketing teams actually check
          </h2>
          <p className="text-sm sm:text-base text-[var(--dmp-text-muted)]">
            Live connections depend on each provider&apos;s approval. Preview every workflow safely with DEMO adapters today.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {HOME_INTEGRATIONS.map((conn) => (
            <article
              key={conn.id}
              className="rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-surface)] p-6 space-y-3"
            >
              <div className="flex items-center justify-between gap-3">
                <ConnectorGlyph id={conn.id} />
                <span className="text-[11px] font-medium px-2.5 py-1 rounded border border-[var(--dmp-border)] bg-[var(--dmp-bg)] text-[var(--dmp-text-heading)] whitespace-nowrap">
                  {conn.status}
                </span>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-[var(--dmp-text-heading)]">{conn.name}</h3>
                <p className="text-xs text-[var(--dmp-accent-text)] font-medium mt-0.5">{conn.statusDetail}</p>
              </div>
              <p className="text-sm text-[var(--dmp-text-body)] leading-relaxed">{conn.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function SecuritySection() {
  const { ref, isVisible } = useInViewOnce<HTMLDivElement>();

  return (
    <section
      id="security"
      aria-labelledby="security-heading"
      className="bg-[var(--dmp-surface)] border-t border-[var(--dmp-border)] scroll-mt-20"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-medium text-[var(--dmp-primary-text)]">Security &amp; trust</p>
            <h2
              id="security-heading"
              className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--dmp-text-heading)]"
            >
              Designed for tenant isolation and human oversight
            </h2>
            <p className="text-sm sm:text-base text-[var(--dmp-text-muted)]">
              Clear rules govern who sees cost figures, what AI can suggest, and how changes are recorded.
            </p>
          </div>
          <Link
            to="/privacy"
            className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-medium text-[var(--dmp-primary-text)] hover:underline whitespace-nowrap shrink-0"
          >
            <span>Read draft Privacy Policy</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div ref={ref} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {HOME_SECURITY_POINTS.map((item) => (
            <div
              key={item.title}
              className="rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-bg)] p-5 flex items-start gap-3.5"
            >
              <svg
                viewBox="0 0 24 24"
                className="w-6 h-6 shrink-0 mt-0.5 text-[var(--dmp-accent-text)]"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" fill="rgba(20, 184, 166, 0.12)" />
                <path
                  d="M7.5 12.5 L10.5 15.5 L16.5 9"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={isVisible ? 'dmp-check-draw' : ''}
                />
              </svg>
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-[var(--dmp-text-heading)]">{item.title}</h3>
                <p className="text-sm text-[var(--dmp-text-body)] leading-relaxed">{item.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function VideoSection({ startSignal }: { startSignal: number }) {
  const [activated, setActivated] = useState(false);

  useEffect(() => {
    if (startSignal > 0) setActivated(true);
  }, [startSignal]);

  return (
    <section
      id="video"
      aria-labelledby="product-video-heading"
      className="bg-[var(--dmp-bg)] border-t border-[var(--dmp-border)] scroll-mt-20"
    >
      <div id={VIDEO_SECTION_ID} className="max-w-5xl mx-auto px-4 sm:px-6 py-16 sm:py-24 space-y-5 scroll-mt-20">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[var(--dmp-primary-text)]">Walkthrough</p>
            <h2
              id="product-video-heading"
              className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--dmp-text-heading)]"
            >
              See DigiManagePro in action
            </h2>
          </div>
          <span className="text-xs text-[var(--dmp-text-muted)]">Interactive DEMO tour · No live API calls</span>
        </div>

        {!activated ? (
          <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-[var(--dmp-border)] bg-[var(--dmp-surface)]">
            <img
              src={walkthroughPoster}
              alt="Preview poster of the DigiManagePro dashboard walkthrough"
              width={1280}
              height={720}
              loading="lazy"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-slate-900/35 flex flex-col items-center justify-center p-4 text-center gap-3">
              <button
                type="button"
                onClick={() => setActivated(true)}
                className="min-h-[48px] px-6 rounded-xl bg-[var(--dmp-primary-btn)] hover:bg-[var(--dmp-primary-btn-hover)] text-white text-sm font-medium inline-flex items-center gap-2.5 shadow-lg transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>Play interactive walkthrough</span>
              </button>
              <p className="text-xs text-white/95 max-w-md">
                Loads the interactive walkthrough only when you click play.
              </p>
            </div>
          </div>
        ) : (
          <Suspense
            fallback={
              <div className="aspect-[16/9] w-full rounded-2xl border border-[var(--dmp-border)] bg-[var(--dmp-surface)] flex items-center justify-center text-sm text-[var(--dmp-text-muted)]">
                Loading interactive walkthrough…
              </div>
            }
          >
            <ProductWalkthroughPlayer startSignal={startSignal + 1} />
          </Suspense>
        )}

        <div className="rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-surface)] p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-[var(--dmp-text-body)]">
          <div className="space-y-1">
            <p className="font-semibold text-[var(--dmp-text-heading)]">Walkthrough summary</p>
            <p className="leading-relaxed">
              The tour walks through five screens: the multi-client dashboard, campaign drill-downs with separated click and session metrics, the Lead CRM pipeline, AI-generated summaries requiring human approval, and governed client reports.
            </p>
          </div>
          <div className="space-y-1">
            <p className="font-semibold text-[var(--dmp-text-heading)]">Transcript placeholder</p>
            <p className="leading-relaxed text-[var(--dmp-text-muted)]">
              Add a full spoken transcript here once the final narrated product video URL is configured in src/config/marketing.ts.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HomeFaqSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="bg-[var(--dmp-surface)] border-t border-[var(--dmp-border)] scroll-mt-20"
    >
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 sm:py-24 space-y-8">
        <div className="text-center space-y-2">
          <p className="text-xs font-medium text-[var(--dmp-primary-text)]">FAQ</p>
          <h2
            id="faq-heading"
            className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--dmp-text-heading)]"
          >
            Common questions
          </h2>
          <p className="text-sm text-[var(--dmp-text-muted)]">
            Need more detail? Visit the full{' '}
            <Link to="/faq" className="text-[var(--dmp-primary-text)] hover:underline">
              FAQ page
            </Link>
            .
          </p>
        </div>

        <div className="divide-y divide-[var(--dmp-border)] border-y border-[var(--dmp-border)]">
          {HOME_FAQS.map((item, idx) => {
            const isOpen = openIdx === idx;
            const panelId = `home-faq-panel-${item.id}`;
            return (
              <div key={item.id}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="w-full py-5 min-h-[48px] flex items-center justify-between gap-4 text-left text-sm sm:text-base font-medium text-[var(--dmp-text-heading)] hover:text-[var(--dmp-primary)] transition-colors cursor-pointer"
                >
                  <span>{item.question}</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 text-[var(--dmp-text-muted)] transition-transform duration-150 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                <div
                  id={panelId}
                  role="region"
                  aria-label={item.question}
                  hidden={!isOpen}
                  className="pb-5 pr-8"
                >
                  <p className="text-sm text-[var(--dmp-text-body)] leading-relaxed">{item.answer}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function FinalCtaSection() {
  return (
    <section
      id={FINAL_CTA_SECTION_ID}
      aria-labelledby="final-cta-heading"
      className="bg-[var(--dmp-bg)] border-t border-[var(--dmp-border)]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
        <div className="rounded-2xl border border-[var(--dmp-border)] bg-[var(--dmp-surface)] p-8 sm:p-14 text-center space-y-5">
          <h2
            id="final-cta-heading"
            className="mx-auto max-w-2xl text-2xl sm:text-4xl font-semibold tracking-tight text-[var(--dmp-text-heading)]"
            style={{ textWrap: 'balance' }}
          >
            Bring every client report into one calm workspace.
          </h2>
          <p className="mx-auto max-w-xl text-sm sm:text-base text-[var(--dmp-text-muted)]">
            Start with sample DEMO data and explore dashboards, CRM, approvals, and reporting at your own pace.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              to="/signup?plan=free"
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 rounded-xl dmp-btn-gradient bg-[var(--dmp-primary-btn)] hover:bg-[var(--dmp-primary-btn-hover)] text-white text-sm font-medium shadow-[0_8px_20px_-6px_rgba(79,70,229,0.5)] transition-all whitespace-nowrap shrink-0"
            >
              <span>Start free</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to="/pricing"
              className="min-h-[44px] inline-flex items-center px-3 text-sm font-medium text-[var(--dmp-primary-text)] hover:underline whitespace-nowrap shrink-0"
            >
              View pricing
            </Link>
          </div>
          <p className="text-xs text-[var(--dmp-text-muted)]">15 days, no card required</p>
        </div>
      </div>
    </section>
  );
}
