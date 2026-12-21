import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Cookie, FileText, RefreshCw, ShieldCheck } from 'lucide-react';
import { Seo } from '../components/Seo';
import { buildBreadcrumbJsonLd } from '../config/seo';
import { PublicShell } from '../components/marketing/PublicShell';

export type LegalDoc = 'privacy' | 'terms' | 'refund-policy' | 'cookies';

interface LegalSection {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  contactLink?: boolean;
}

interface LegalDocumentContent {
  path: string;
  label: string;
  title: string;
  intro: string;
  lastUpdated: string;
  sections: LegalSection[];
}

const LEGAL_DOCS: Record<LegalDoc, LegalDocumentContent> = {
  privacy: {
    path: '/privacy',
    label: 'Privacy',
    title: 'Privacy Policy (Draft)',
    intro:
      'This notice is a working draft prepared for the DigiManagePro preview build. Have a qualified lawyer review and finalize it for applicable laws (including India’s DPDP Act and the EU GDPR) before launching to paying customers.',
    lastUpdated: 'Placeholder — update before launch',
    sections: [
      {
        id: 'account-workspace',
        heading: '1. Account & Workspace Information',
        paragraphs: [
          'When you create a DigiManagePro account, we collect the details you provide — such as your name, email address, account type (Company or Solo), country, industry, and optional GST number format — to provision and isolate your workspace. In DEMO mode, sample marketing metrics and billing records are simulated.',
        ],
      },
      {
        id: 'vercel-analytics',
        heading: '2. Website Visitor Analytics (Vercel Web Analytics)',
        paragraphs: [
          'We use Vercel Web Analytics to understand aggregate website usage, identify broken pages, and monitor page performance. It is designed to operate without third-party advertising cookies or cross-site tracking.',
        ],
        bullets: [
          'What it collects: aggregated page view paths, referring website, browser, operating system, device type, country-level region, and performance timing signals.',
          'Why we collect it: to measure public page reach, fix navigation errors, and improve loading speed and reliability.',
          'Personal data safeguards: our client-side filter strips query strings, tokens, emails, and dynamic client/organization IDs before events are sent, and skips token-bearing account routes (such as password reset, email verification, and invite links).',
        ],
      },
      {
        id: 'audit-logs',
        heading: '3. Workspace Audit Logs',
        paragraphs: [
          'Inside authenticated workspaces, DigiManagePro maintains an internal Audit Log recording sign-ins, permission changes, approvals, and key workspace actions scoped to your organization for security and accountability.',
        ],
      },
      {
        id: 'rights-requests',
        heading: '4. Your Privacy Rights & Requests',
        paragraphs: [
          'Organization administrators can submit data export or deletion requests through Settings → Privacy Center. Replace this draft with verified Data Protection Officer and grievance contact details before launch.',
        ],
        contactLink: true,
      },
    ],
  },
  terms: {
    path: '/terms',
    label: 'Terms',
    title: 'Terms of Service (Draft)',
    intro:
      'Placeholder terms governing use of the DigiManagePro preview application. Have qualified legal counsel finalize jurisdiction, liability caps, and SLA commitments before accepting paying customers.',
    lastUpdated: 'Placeholder — update before launch',
    sections: [
      {
        id: 'preview-scope',
        heading: '1. Preview & DEMO Scope',
        paragraphs: [
          'DigiManagePro currently operates with clearly labeled DEMO data adapters and simulated billing checkout. Live advertising platform connections depend on third-party provider approvals and workspace authorization.',
        ],
      },
      {
        id: 'account-responsibility',
        heading: '2. Accounts, Roles & Security',
        paragraphs: [
          'Workspace owners are responsible for verifying user email addresses, assigning appropriate roles from the 10-role permission matrix, and keeping login credentials confidential.',
        ],
      },
      {
        id: 'acceptable-use',
        heading: '3. Acceptable Use & Human Review',
        paragraphs: [
          'You agree not to misuse the platform, attempt cross-tenant access, or rely on DEMO or AI-generated summaries as guaranteed performance advice. Consequential campaign actions require human approval.',
        ],
      },
      {
        id: 'trial-termination',
        heading: '4. Trial Expiry & Contact',
        paragraphs: [
          'After the 15-day free trial ends, workspaces become read-only until a paid plan is selected. Final termination, governing law, and indemnity clauses require legal review before launch.',
        ],
        contactLink: true,
      },
    ],
  },
  'refund-policy': {
    path: '/refund-policy',
    label: 'Refund Policy',
    title: 'Refund Policy (Draft)',
    intro:
      'Placeholder refund and cancellation policy for DigiManagePro. Confirm exact statutory and payment-processor refund rules with legal and finance advisors before turning on live payments.',
    lastUpdated: 'Placeholder — update before launch',
    sections: [
      {
        id: 'free-trial',
        heading: '1. 15-Day Free Trial',
        paragraphs: [
          'No card is collected to start the 15-day free trial, so there is nothing to refund during the trial period. When the trial expires, your workspace enters read-only mode automatically.',
        ],
      },
      {
        id: 'cancellations',
        heading: '2. Subscription Cancellations',
        paragraphs: [
          'When live billing launches, canceling a paid subscription will stop future renewals while preserving full access until the end of the current paid billing period. Your data remains safely stored afterward.',
        ],
      },
      {
        id: 'refund-eligibility',
        heading: '3. Refund Eligibility (Placeholder)',
        paragraphs: [
          'Draft placeholder — requires legal review: Define whether monthly and annual fees are non-refundable, pro-rated, or eligible within a cooling-off window, along with duplicate-charge reversal timelines.',
        ],
        contactLink: true,
      },
    ],
  },
  cookies: {
    path: '/cookies',
    label: 'Cookies',
    title: 'Cookie Notice (Draft)',
    intro:
      'This draft notice explains cookie-free visitor analytics and minimal essential browser storage used by DigiManagePro. Have legal counsel review before launching to paying customers.',
    lastUpdated: 'Placeholder — update before launch',
    sections: [
      {
        id: 'cookie-free-analytics',
        heading: '1. Cookie-Free Visitor Analytics',
        paragraphs: [
          'DigiManagePro uses Vercel Web Analytics on the website to measure aggregate traffic and page performance. Vercel Web Analytics is designed to avoid cookies and does not create persistent cross-site advertising identifiers.',
          'If optional cookie-based analytics tools (such as Google Analytics 4) are added later, this notice will be updated and a consent banner will be shown where required by law.',
        ],
      },
      {
        id: 'essential-storage',
        heading: '2. Essential Browser Storage',
        paragraphs: [
          'We use minimal first-party browser storage strictly needed for the app to function:',
        ],
        bullets: [
          'Authentication session: Firebase Authentication stores sign-in session state so you remain signed in securely.',
          'UI preferences & drafts: theme choice, motion pause preference, signup step progress, and onboarding drafts are stored in sessionStorage or localStorage.',
          'URL sanitization: emails, client names, IDs, and tokens are filtered out before any page view is reported to Vercel Web Analytics.',
        ],
      },
      {
        id: 'managing-storage',
        heading: '3. Managing Browser Storage',
        paragraphs: [
          'You can clear cookies, local storage, and session storage at any time in your browser settings. Clearing essential authentication storage will sign you out of DigiManagePro.',
        ],
        contactLink: true,
      },
    ],
  },
};

const DOC_ICONS: Record<LegalDoc, typeof ShieldCheck> = {
  privacy: ShieldCheck,
  terms: FileText,
  'refund-policy': RefreshCw,
  cookies: Cookie,
};

export function LegalPage({ doc }: { doc: LegalDoc }) {
  const [mobileTocOpen, setMobileTocOpen] = useState(false);
  const content = LEGAL_DOCS[doc];
  const Icon = DOC_ICONS[doc];

  return (
    <PublicShell>
      <Seo
        path={content.path}
        jsonLd={[
          buildBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: content.label, path: content.path },
          ]),
        ]}
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
        {/* Legal switcher */}
        <nav aria-label="Legal documents" className="flex flex-wrap items-center gap-2 print:hidden">
          {(['privacy', 'terms', 'refund-policy', 'cookies'] as LegalDoc[]).map((key) => {
            const item = LEGAL_DOCS[key];
            const active = key === doc;
            return (
              <Link
                key={key}
                to={item.path}
                className={`min-h-[40px] px-3.5 rounded-lg border text-xs sm:text-sm font-medium inline-flex items-center transition-colors ${
                  active
                    ? 'border-[var(--dmp-primary)] bg-[var(--dmp-surface)] text-[var(--dmp-primary-text)]'
                    : 'border-[var(--dmp-border)] bg-[var(--dmp-bg)] text-[var(--dmp-text-muted)] hover:text-[var(--dmp-text-heading)]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Header & DRAFT banner */}
        <div className="space-y-4 border-b border-[var(--dmp-border)] pb-8">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="font-semibold px-2.5 py-1 rounded border border-amber-300 bg-amber-50 text-[#92400E]">
              DRAFT – requires legal review
            </span>
            <span className="text-[var(--dmp-text-muted)]">Last updated: {content.lastUpdated}</span>
          </div>
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-lg border border-[var(--dmp-border)] bg-[var(--dmp-surface)] text-[var(--dmp-primary)] flex items-center justify-center shrink-0">
              <Icon className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--dmp-text-heading)]">
                {content.title}
              </h1>
              <p className="text-sm text-[var(--dmp-text-body)] leading-relaxed max-w-3xl">
                {content.intro}
              </p>
            </div>
          </div>
        </div>

        {/* Mobile collapsible TOC */}
        <div className="lg:hidden rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-surface)] print:hidden">
          <button
            type="button"
            aria-expanded={mobileTocOpen}
            onClick={() => setMobileTocOpen((v) => !v)}
            className="w-full min-h-[44px] px-4 py-3 flex items-center justify-between text-xs font-semibold text-[var(--dmp-text-heading)] cursor-pointer"
          >
            <span>Table of contents</span>
            <ChevronDown
              className={`w-4 h-4 text-[var(--dmp-text-muted)] transition-transform ${
                mobileTocOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>
          <ul hidden={!mobileTocOpen} className="px-4 pb-3 space-y-1 border-t border-[var(--dmp-border)] text-xs">
            {content.sections.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  onClick={() => setMobileTocOpen(false)}
                  className="min-h-[36px] flex items-center text-[var(--dmp-primary-text)] hover:underline"
                >
                  {s.heading}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Desktop sticky TOC */}
          <aside className="hidden lg:block lg:col-span-4 sticky top-24 print:hidden">
            <nav aria-label="On this page" className="rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-surface)] p-4 space-y-2">
              <p className="text-xs font-semibold text-[var(--dmp-text-heading)]">On this page</p>
              <ul className="space-y-1.5 text-xs">
                {content.sections.map((s) => (
                  <li key={s.id}>
                    <a
                      href={`#${s.id}`}
                      className="text-[var(--dmp-text-muted)] hover:text-[var(--dmp-primary-text)] hover:underline"
                    >
                      {s.heading}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>

          {/* Document body */}
          <article className="lg:col-span-8 rounded-2xl border border-[var(--dmp-border)] bg-[var(--dmp-surface)] p-6 sm:p-8 space-y-8 text-sm leading-relaxed print:border-0 print:p-0">
            {content.sections.map((section) => (
              <section key={section.id} id={section.id} className="space-y-2.5 scroll-mt-24">
                <h2 className="text-base sm:text-lg font-semibold text-[var(--dmp-text-heading)]">
                  <a href={`#${section.id}`} className="hover:text-[var(--dmp-primary)]">
                    {section.heading}
                  </a>
                </h2>
                {section.paragraphs.map((p) => (
                  <p key={p} className="text-[var(--dmp-text-body)]">
                    {p}
                  </p>
                ))}
                {section.bullets && (
                  <ul className="list-disc pl-5 space-y-1.5 text-[var(--dmp-text-body)]">
                    {section.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                )}
                {section.contactLink && (
                  <p className="text-[var(--dmp-text-body)]">
                    Questions can be sent via the{' '}
                    <Link to="/contact" className="text-[var(--dmp-primary-text)] hover:underline">
                      Contact page
                    </Link>
                    .
                  </p>
                )}
              </section>
            ))}
          </article>
        </div>
      </div>
    </PublicShell>
  );
}
