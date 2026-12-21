import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ChevronDown, Minus } from 'lucide-react';
import { Seo } from '../components/Seo';
import { buildBreadcrumbJsonLd, buildFaqJsonLd } from '../config/seo';
import {
  formatPlanPrice,
  getPlanPriceInr,
  getYearlySavingsPct,
  GST_RATE_PCT,
  PLAN_COMPARISON_ROWS,
  PLAN_ORDER,
  PLANS,
  TRIAL_DAYS,
  type BillingInterval,
  type SupportedPlanCurrency,
} from '../config/plans';
import { PublicShell } from '../components/marketing/PublicShell';
import { PublicPageHeader } from '../components/marketing/PublicPageHeader';
import { useAuth } from '../context/AuthContext';
import { useBilling } from '../context/BillingContext';
import {
  recommendPlanForProfile,
  TEAM_PROFILE_OPTIONS,
  type TeamProfileChoice,
} from '../components/marketing/publicPagesData';

interface BillingFaqItem {
  id: string;
  question: string;
  answer: string;
}

const BILLING_FAQS: BillingFaqItem[] = [
  {
    id: 'trial-how',
    question: 'How does the 15-day free trial work?',
    answer: `Any new user can start the Free plan for ${TRIAL_DAYS} days with no conditions and no card required. During those ${TRIAL_DAYS} days you receive full workspace access within trial limits to explore dashboards, campaigns, Lead CRM, content workflows, and reporting with DEMO data.`,
  },
  {
    id: 'trial-expiry',
    question: 'What happens after the 15-day trial ends?',
    answer: `After ${TRIAL_DAYS} days the workspace automatically switches to read-only mode until you choose Pro or Pro Max. None of your records, reports, or settings are deleted when the trial expires.`,
  },
  {
    id: 'upgrade-cancel',
    question: 'How do I upgrade, downgrade, or cancel?',
    answer:
      'You can upgrade, downgrade, or cancel from the Billing page inside your workspace. When a paid subscription is canceled, access remains active until the end of the current billing period rather than cutting off immediately.',
  },
  {
    id: 'refund-draft',
    question: 'What is the refund policy? (Draft)',
    answer:
      'Draft policy — requires legal review: Final refund terms, pro-rata credits, and dispute timelines will be published on the Refund Policy page before live payments are enabled.',
  },
  {
    id: 'gst-calc',
    question: 'How are taxes (GST) calculated?',
    answer: `GST (${GST_RATE_PCT}% standard indicative rate for SaaS in India — confirm exact classification with your tax advisor before launch) is added at checkout on top of the displayed plan price. Invoices will include GSTIN and SAC fields where applicable.`,
  },
  {
    id: 'data-after-end',
    question: 'What happens to my data if a plan ends?',
    answer:
      'Your workspace records are preserved in read-only mode if a trial or paid plan ends, so you can review history or reactivate later without losing setup work. Permanent deletion requests follow the Privacy Center workflow.',
  },
  {
    id: 'live-connectors',
    question: 'Are Google Ads, Meta Ads, and GA4 connections live?',
    answer:
      'Not yet. All ad and analytics connectors run with clearly labeled DEMO adapters today. Live connections depend on each provider’s approval and OAuth verification.',
  },
  {
    id: 'solo-or-company',
    question: 'Can solo marketers and agencies use the same plans?',
    answer:
      'Yes. Choose Company or Solo when you sign up. Plan limits apply per workspace, and Solo workspaces remain single-owner until switched to a Company account.',
  },
];

const PLAN_RANK: Record<string, number> = { free: 0, pro: 1, promax: 2 };

export function PricingPage() {
  const { user } = useAuth();
  const { subscription } = useBilling();
  const [interval, setInterval] = useState<BillingInterval>('monthly');
  const [currency, setCurrency] = useState<SupportedPlanCurrency>('INR');
  const [fitChoice, setFitChoice] = useState<TeamProfileChoice>('small_agency');
  const [openMobilePlan, setOpenMobilePlan] = useState<string>('pro');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const plans = PLAN_ORDER.map((id) => PLANS[id]);
  const limitRows = PLAN_COMPARISON_ROWS.filter((r) => r.group === 'Limits & Quotas');
  const featureRows = PLAN_COMPARISON_ROWS.filter((r) => r.group === 'Platform Features');
  const fitRec = recommendPlanForProfile(fitChoice);

  return (
    <PublicShell>
      {/* Intentionally omit Product/Offer JSON-LD with prices while placeholder pricing is active */}
      <Seo
        path="/pricing"
        jsonLd={[
          buildBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Pricing', path: '/pricing' },
          ]),
          buildFaqJsonLd(BILLING_FAQS.map((f) => ({ question: f.question, answer: f.answer }))),
        ]}
      />

      <PublicPageHeader
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Pricing' }]}
        eyebrow="Plans & pricing · DEMO mode — no live payments"
        title="Simple plans built to scale with your client roster"
        intro="Start with a 15-day full-access Free trial with no card required. Placeholder prices shown below — GST is added at checkout when live billing launches."
        relatedLinks={[
          { label: 'Compare features', to: '/features' },
          { label: 'FAQ', to: '/faq' },
          { label: 'Refund Policy (Draft)', to: '/refund-policy' },
        ]}
      />

      {/* Billing interval + Currency Controls */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-6">
        <div className="flex flex-wrap items-center justify-center gap-4">
          <div
            role="group"
            aria-label="Billing interval"
            className="inline-flex items-center p-1 rounded-lg bg-[var(--dmp-surface-muted)] border border-[var(--dmp-border)]"
          >
            <button
              type="button"
              aria-pressed={interval === 'monthly'}
              onClick={() => setInterval('monthly')}
              className={`min-h-[40px] px-4 rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                interval === 'monthly'
                  ? 'bg-[var(--dmp-surface)] text-[var(--dmp-text-heading)] shadow-xs border border-[var(--dmp-border)]'
                  : 'text-[var(--dmp-text-muted)] hover:text-[var(--dmp-text-heading)] border border-transparent'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              aria-pressed={interval === 'yearly'}
              onClick={() => setInterval('yearly')}
              className={`min-h-[40px] px-4 rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                interval === 'yearly'
                  ? 'bg-[var(--dmp-surface)] text-[var(--dmp-text-heading)] shadow-xs border border-[var(--dmp-border)]'
                  : 'text-[var(--dmp-text-muted)] hover:text-[var(--dmp-text-heading)] border border-transparent'
              }`}
            >
              Yearly
              <span className="ml-1.5 text-[11px] font-medium text-[var(--dmp-accent-text)]">
                Save ~{getYearlySavingsPct(PLANS.pro)}%
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs text-[var(--dmp-text-muted)]">
            <label htmlFor="pricing-currency" className="whitespace-nowrap">
              Currency
            </label>
            <select
              id="pricing-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as SupportedPlanCurrency)}
              className="min-h-[40px] px-2.5 rounded-lg border border-[var(--dmp-border)] bg-[var(--dmp-surface)] text-xs font-medium text-[var(--dmp-text-heading)] focus-visible:outline-2 focus-visible:outline-[var(--dmp-primary)]"
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($) — indicative</option>
              <option value="EUR">EUR (€) — indicative</option>
              <option value="GBP">GBP (£) — indicative</option>
            </select>
          </div>
        </div>
      </section>

      {/* Three Plan Cards */}
      <section aria-label="Pricing plans" className="max-w-6xl mx-auto px-4 sm:px-6 pb-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
          {plans.map((plan) => {
            const isMostComplete = plan.id === 'promax';
            const priceInr = getPlanPriceInr(plan, interval);
            const perMonthEquivalent =
              interval === 'yearly' && plan.yearlyInr > 0
                ? Math.round(plan.yearlyInr / 12)
                : plan.monthlyInr;

            return (
              <article
                key={plan.id}
                data-plan-card={plan.id}
                className={`rounded-xl bg-[var(--dmp-surface)] p-6 sm:p-7 flex flex-col gap-5 border ${
                  isMostComplete
                    ? 'border-[var(--dmp-primary)] ring-1 ring-indigo-500/20'
                    : 'border-[var(--dmp-border)]'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-semibold text-[var(--dmp-text-heading)]">{plan.name}</h2>
                    {plan.badge && (
                      <span className="text-xs font-medium text-[var(--dmp-primary-text)] whitespace-nowrap">
                        {plan.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-medium text-[var(--dmp-text-body)]">{plan.tagline}</p>
                  <p className="text-xs text-[var(--dmp-text-muted)] leading-relaxed">{plan.description}</p>
                </div>

                <div className="pt-3 border-t border-[var(--dmp-border)]">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-semibold text-[var(--dmp-text-heading)] tabular-nums">
                      {formatPlanPrice(priceInr, currency)}
                    </span>
                    <span className="text-xs text-[var(--dmp-text-muted)]">
                      {priceInr === 0
                        ? `/ ${TRIAL_DAYS} days`
                        : interval === 'yearly'
                          ? '/ year'
                          : '/ month'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--dmp-text-muted)] mt-1 tabular-nums">
                    {priceInr === 0
                      ? plan.trialNote
                      : interval === 'yearly'
                        ? `Equivalent to ${formatPlanPrice(perMonthEquivalent, currency)}/mo · + GST`
                        : 'Placeholder price · GST added at checkout'}
                  </p>
                </div>

                <ul className="space-y-2.5 text-xs sm:text-sm text-[var(--dmp-text-body)] flex-1">
                  {plan.cardHighlights.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[var(--dmp-accent-text)] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                {user && subscription.plan === plan.id && (
                  <p className="text-xs font-medium text-[var(--dmp-accent-text)]">
                    Current plan ({subscription.status})
                  </p>
                )}

                {user ? (
                  subscription.plan === plan.id ? (
                    <Link
                      to="/billing"
                      data-plan-cta={plan.id}
                      className="mt-2 w-full inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-lg text-sm font-medium border border-[var(--dmp-border-strong)] bg-[var(--dmp-surface-muted)] text-[var(--dmp-text-heading)] hover:bg-[var(--dmp-surface-hover)] transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Current plan</span>
                    </Link>
                  ) : (PLAN_RANK[plan.id] ?? 0) > (PLAN_RANK[subscription.plan] ?? 0) ? (
                    <Link
                      to="/billing"
                      data-plan-cta={plan.id}
                      className="mt-2 w-full inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-lg text-sm font-medium bg-[var(--dmp-primary-btn)] hover:bg-[var(--dmp-primary-btn-hover)] text-white transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Upgrade</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  ) : (
                    <Link
                      to="/billing"
                      data-plan-cta={plan.id}
                      className="mt-2 w-full inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-lg text-sm font-medium border border-[var(--dmp-border-strong)] bg-[var(--dmp-surface)] text-[var(--dmp-text-heading)] hover:bg-[var(--dmp-surface-hover)] transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Downgrade at period end</span>
                    </Link>
                  )
                ) : (
                  <Link
                    to={plan.signupUrl}
                    data-plan-cta={plan.id}
                    className={`mt-2 w-full inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isMostComplete
                        ? 'bg-[var(--dmp-primary-btn)] hover:bg-[var(--dmp-primary-btn-hover)] text-white'
                        : 'bg-[var(--dmp-text-heading)] hover:opacity-90 text-[var(--dmp-surface)]'
                    }`}
                  >
                    <span>{plan.ctaLabel}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                )}
              </article>
            );
          })}
        </div>

        <p className="mt-5 text-center text-xs text-[var(--dmp-text-muted)]">
          Prices shown are placeholders. GST is added at checkout. Live ad connectors depend on provider approvals.
        </p>
      </section>

      {/* "Which plan fits me?" Mini Helper */}
      <section aria-labelledby="plan-fit-heading" className="max-w-4xl mx-auto px-4 sm:px-6 pb-16">
        <div className="rounded-2xl border border-[var(--dmp-border)] bg-[var(--dmp-surface)] p-6 sm:p-8 space-y-5">
          <div className="space-y-1">
            <h2 id="plan-fit-heading" className="text-xl font-semibold text-[var(--dmp-text-heading)]">
              Which plan fits me?
            </h2>
            <p className="text-sm text-[var(--dmp-text-muted)]">
              Pick the option closest to your team today — runs locally with zero network calls.
            </p>
          </div>

          <div role="group" aria-label="Team profile selector" className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {TEAM_PROFILE_OPTIONS.map((opt) => {
              const active = fitChoice === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFitChoice(opt.id)}
                  className={`min-h-[48px] text-left rounded-xl border p-4 transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--dmp-primary)] bg-[var(--dmp-bg)]'
                      : 'border-[var(--dmp-border)] bg-[var(--dmp-surface)] hover:border-[var(--dmp-border-strong)]'
                  }`}
                >
                  <p className="text-sm font-semibold text-[var(--dmp-text-heading)]">{opt.label}</p>
                  <p className="text-xs text-[var(--dmp-text-muted)] mt-0.5">{opt.hint}</p>
                </button>
              );
            })}
          </div>

          <div
            aria-live="polite"
            className="rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-bg)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[var(--dmp-text-heading)]">{fitRec.title}</p>
              <p className="text-xs text-[var(--dmp-text-body)]">{fitRec.reason}</p>
            </div>
            <Link
              to={`/signup?plan=${fitRec.planId}`}
              className="min-h-[44px] px-4 rounded-lg bg-[var(--dmp-primary-btn)] hover:bg-[var(--dmp-primary-btn-hover)] text-white text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <span>Choose {PLANS[fitRec.planId].name}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Comparison Table (desktop sticky table + mobile plan-by-plan accordions) */}
      <section aria-labelledby="comparison-heading" className="border-t border-[var(--dmp-border)] bg-[var(--dmp-surface)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-6">
          <div className="max-w-2xl space-y-1.5">
            <h2 id="comparison-heading" className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--dmp-text-heading)]">
              Compare plan limits and features
            </h2>
            <p className="text-sm text-[var(--dmp-text-muted)]">
              Every plan shares the same governed metric registry and security model.
            </p>
          </div>

          {/* Mobile plan-by-plan accordions */}
          <div className="md:hidden space-y-3">
            {plans.map((plan) => {
              const isOpen = openMobilePlan === plan.id;
              return (
                <div
                  key={plan.id}
                  className="rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-bg)] overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenMobilePlan(isOpen ? '' : plan.id)}
                    className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between text-left font-semibold text-sm text-[var(--dmp-text-heading)] cursor-pointer"
                  >
                    <span>
                      {plan.name}{' '}
                      {plan.badge && (
                        <span className="ml-1.5 text-xs font-medium text-[var(--dmp-primary-text)]">
                          ({plan.badge})
                        </span>
                      )}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[var(--dmp-text-muted)] transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  <div hidden={!isOpen} className="px-4 pb-4 space-y-3 border-t border-[var(--dmp-border)]">
                    <dl className="divide-y divide-[var(--dmp-border)] text-xs">
                      {PLAN_COMPARISON_ROWS.map((row) => {
                        const val = row.getValue(plan);
                        return (
                          <div key={row.id} className="py-2.5 flex items-center justify-between gap-3">
                            <dt className="text-[var(--dmp-text-body)]">{row.label}</dt>
                            <dd className="font-medium text-[var(--dmp-text-heading)] text-right">
                              {typeof val === 'boolean' ? (val ? 'Included' : 'Not included') : val}
                            </dd>
                          </div>
                        );
                      })}
                    </dl>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop sticky comparison table */}
          <div className="hidden md:block rounded-xl border border-[var(--dmp-border)] overflow-x-auto max-h-[680px]">
            <table className="w-full min-w-[640px] text-left border-collapse">
              <caption className="sr-only">
                Plan comparison across Free, Pro, and Pro Max limits and platform features from src/config/plans.ts.
              </caption>
              <thead className="sticky top-0 z-20 bg-[var(--dmp-bg)] border-b border-[var(--dmp-border)]">
                <tr>
                  <th
                    scope="col"
                    className="sticky left-0 z-30 bg-[var(--dmp-bg)] py-4 px-5 text-xs font-semibold text-[var(--dmp-text-heading)] w-[34%] border-r border-[var(--dmp-border)]"
                  >
                    Feature or limit
                  </th>
                  {plans.map((plan) => (
                    <th
                      key={plan.id}
                      scope="col"
                      className="py-4 px-4 text-sm font-semibold text-[var(--dmp-text-heading)] text-center whitespace-nowrap"
                    >
                      <div>{plan.name}</div>
                      {plan.badge && (
                        <div className="text-[11px] font-medium text-[var(--dmp-primary-text)] mt-0.5">
                          {plan.badge}
                        </div>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-[var(--dmp-border)] text-sm">
                <tr className="bg-[var(--dmp-bg)]">
                  <th colSpan={4} scope="colgroup" className="py-2.5 px-5 text-xs font-semibold text-[var(--dmp-text-muted)]">
                    Limits &amp; Quotas
                  </th>
                </tr>
                {limitRows.map((row) => (
                  <tr key={row.id} className="hover:bg-[var(--dmp-bg)]">
                    <th
                      scope="row"
                      className="sticky left-0 z-10 bg-[var(--dmp-surface)] py-3.5 px-5 font-medium text-[var(--dmp-text-heading)] border-r border-[var(--dmp-border)]"
                    >
                      <div>{row.label}</div>
                      {row.note && <div className="text-[11px] font-normal text-[var(--dmp-text-muted)] mt-0.5">{row.note}</div>}
                    </th>
                    {plans.map((plan) => {
                      const val = row.getValue(plan);
                      return (
                        <td key={plan.id} className="py-3.5 px-4 text-center text-[var(--dmp-text-body)] tabular-nums">
                          {typeof val === 'boolean' ? (
                            val ? (
                              <span className="inline-flex items-center justify-center text-[var(--dmp-accent-text)]">
                                <Check className="w-4 h-4" aria-hidden="true" />
                                <span className="sr-only">Included</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center justify-center text-[#64748B]">
                                <Minus className="w-4 h-4" aria-hidden="true" />
                                <span className="sr-only">Not included</span>
                              </span>
                            )
                          ) : (
                            <span>{val}</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}

                <tr className="bg-[var(--dmp-bg)]">
                  <th colSpan={4} scope="colgroup" className="py-2.5 px-5 text-xs font-semibold text-[var(--dmp-text-muted)]">
                    Platform Features
                  </th>
                </tr>
                {featureRows.map((row) => (
                  <tr key={row.id} className="hover:bg-[var(--dmp-bg)]">
                    <th
                      scope="row"
                      className="sticky left-0 z-10 bg-[var(--dmp-surface)] py-3.5 px-5 font-medium text-[var(--dmp-text-heading)] border-r border-[var(--dmp-border)]"
                    >
                      <div>{row.label}</div>
                      {row.note && <div className="text-[11px] font-normal text-[var(--dmp-text-muted)] mt-0.5">{row.note}</div>}
                    </th>
                    {plans.map((plan) => {
                      const val = row.getValue(plan);
                      return (
                        <td key={plan.id} className="py-3.5 px-4 text-center">
                          {val ? (
                            <span className="inline-flex items-center justify-center text-[var(--dmp-accent-text)]">
                              <Check className="w-4 h-4" aria-hidden="true" />
                              <span className="sr-only">Included</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center justify-center text-[#64748B]">
                              <Minus className="w-4 h-4" aria-hidden="true" />
                              <span className="sr-only">Not included</span>
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Future real customer testimonials placeholder (intentionally hidden):
          TODO: Add verified customer quotes with explicit permission before launch. */}

      {/* Draft Billing FAQ (all answers remain in DOM) */}
      <section aria-labelledby="billing-faq-heading" className="max-w-3xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-6">
        <div className="text-center space-y-2">
          <p className="text-xs font-medium text-[var(--dmp-warning-text)]">Draft – requires legal review</p>
          <h2 id="billing-faq-heading" className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--dmp-text-heading)]">
            Billing &amp; trial FAQ
          </h2>
          <p className="text-sm text-[var(--dmp-text-muted)]">
            Answers below reflect planned billing behavior and placeholder policies pending legal sign-off.
          </p>
        </div>

        <div className="divide-y divide-[var(--dmp-border)] border-y border-[var(--dmp-border)]">
          {BILLING_FAQS.map((item, idx) => {
            const isOpen = openFaqIdx === idx;
            const panelId = `pricing-faq-${item.id}`;
            return (
              <div key={item.id}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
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
                <div id={panelId} role="region" hidden={!isOpen} className="pb-5 pr-8">
                  <p className="text-sm text-[var(--dmp-text-body)] leading-relaxed">{item.answer}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </PublicShell>
  );
}
