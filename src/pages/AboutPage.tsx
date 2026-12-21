import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Seo } from '../components/Seo';
import { buildBreadcrumbJsonLd } from '../config/seo';
import { PublicShell } from '../components/marketing/PublicShell';
import { PublicPageHeader } from '../components/marketing/PublicPageHeader';

const PRINCIPLES = [
  {
    title: 'Honest definitions first',
    description:
      'Ad clicks stay separate from GA4 sessions, cross-platform reach is never summed, and missing or delayed days are shown openly.',
  },
  {
    title: 'Human judgment over silent automation',
    description:
      'AI-generated summaries cite their window, evidence, and caveats. Any change affecting client budgets or campaigns waits for human approval.',
  },
  {
    title: 'Role-appropriate visibility',
    description:
      'Not every contributor needs billing or ad-cost data. Ten defined roles match workspace visibility to real responsibilities.',
  },
  {
    title: 'Plain transparency about status',
    description:
      'DEMO data, placeholder pricing, draft legal notices, and planned live connectors are clearly labeled rather than disguised as finished claims.',
  },
];

export function AboutPage() {
  return (
    <PublicShell>
      <Seo
        path="/about"
        jsonLd={[
          buildBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'About', path: '/about' },
          ]),
        ]}
      />

      <PublicPageHeader
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'About' }]}
        eyebrow="About DigiManagePro"
        title="Built to replace conflicting marketing spreadsheets with calm accountability"
        intro="DigiManagePro brings campaigns, analytics, leads, approvals, and client reporting into one workspace without hiding caveats or over-promising results."
        relatedLinks={[
          { label: 'Explore features', to: '/features' },
          { label: 'View pricing', to: '/pricing' },
          { label: 'Contact us', to: '/contact' },
        ]}
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-14">
        <section aria-labelledby="who-we-serve" className="space-y-4">
          <h2 id="who-we-serve" className="text-2xl font-semibold text-[var(--dmp-text-heading)]">
            Who it is for
          </h2>
          <p className="text-sm sm:text-base text-[var(--dmp-text-body)] leading-relaxed max-w-3xl">
            DigiManagePro is designed for digital marketing agencies managing multiple client brands, in-house company teams coordinating marketing and sales, and solo marketers who want repeatable reporting without enterprise clutter.
          </p>
        </section>

        <section aria-labelledby="principles-heading" className="space-y-6">
          <h2 id="principles-heading" className="text-2xl font-semibold text-[var(--dmp-text-heading)]">
            Product principles
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {PRINCIPLES.map((item) => (
              <article
                key={item.title}
                className="rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-surface)] p-6 space-y-2"
              >
                <h3 className="text-base font-semibold text-[var(--dmp-text-heading)]">{item.title}</h3>
                <p className="text-sm text-[var(--dmp-text-body)] leading-relaxed">{item.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="how-summary" className="rounded-2xl border border-[var(--dmp-border)] bg-[var(--dmp-surface)] p-6 sm:p-8 space-y-4">
          <h2 id="how-summary" className="text-xl font-semibold text-[var(--dmp-text-heading)]">
            How it works in three lines
          </h2>
          <ol className="space-y-2.5 text-sm text-[var(--dmp-text-body)] list-decimal pl-5">
            <li>Set up a company or solo workspace and preview connectors using safe DEMO adapters.</li>
            <li>Track campaigns, web sessions, CRM leads, and content drafts under one set of clear metric definitions.</li>
            <li>Review recommendations with evidence, approve consequential edits explicitly, and share honest reports.</li>
          </ol>
        </section>

        {/* Future team/founder section placeholder (hidden in UI until real bios are provided):
            TODO: Add verified founder name, background, and team details before public launch. */}

        <section className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--dmp-border)] pt-8">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-[var(--dmp-text-heading)]">Have a question about DigiManagePro?</h2>
            <p className="text-sm text-[var(--dmp-text-muted)]">
              Reach out through the contact page or start a free 15-day preview workspace.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/contact"
              className="min-h-[44px] px-5 rounded-lg border border-[var(--dmp-border)] bg-[var(--dmp-surface)] hover:bg-[var(--dmp-surface-muted)] text-[var(--dmp-text-heading)] text-sm font-medium inline-flex items-center"
            >
              Contact us
            </Link>
            <Link
              to="/signup?plan=free"
              className="min-h-[44px] px-5 rounded-lg bg-[var(--dmp-primary)] hover:bg-[var(--dmp-primary-hover)] text-white text-sm font-medium inline-flex items-center gap-2"
            >
              <span>Start free</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </PublicShell>
  );
}
