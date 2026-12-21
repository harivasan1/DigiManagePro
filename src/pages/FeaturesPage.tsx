import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BarChart3, CheckCircle2, FileText, ShieldCheck, Users } from 'lucide-react';
import { Seo } from '../components/Seo';
import { buildBreadcrumbJsonLd } from '../config/seo';
import { PublicShell } from '../components/marketing/PublicShell';
import { PublicPageHeader } from '../components/marketing/PublicPageHeader';
import { Reveal } from '../motion';

interface FeatureGroup {
  id: string;
  label: string;
  title: string;
  summary: string;
  points: string[];
  demoLabel: string;
  demoRows: Array<{ label: string; value: string; note: string }>;
  icon: typeof BarChart3;
}

const FEATURE_GROUPS: FeatureGroup[] = [
  {
    id: 'analyze',
    label: 'Analyze',
    title: 'Honest multi-channel analytics',
    summary:
      'Keep ad spend, clicks, GA4 sessions, and CRM-confirmed leads distinct across daily, weekly, and monthly views.',
    points: [
      'Separate link clicks from all clicks across Meta and Google reporting',
      'Never sum reach across platforms or merge ad clicks with GA4 sessions',
      'Surface delayed or missing days clearly instead of zero-filling',
    ],
    demoLabel: 'DEMO DATA · Analytics Registry',
    demoRows: [
      { label: 'Google Ads clicks', value: '11,240', note: 'Source: Google Ads adapter' },
      { label: 'GA4 web sessions', value: '48,920', note: '24–48h reporting lag' },
      { label: 'CRM-confirmed leads', value: '142', note: 'Separate from pixel conversions' },
    ],
    icon: BarChart3,
  },
  {
    id: 'manage',
    label: 'Manage',
    title: 'Client CRM, leads, and content workflows',
    summary:
      'Organize client brands, track incoming enquiries with consent status, and coordinate social content drafts in one place.',
    points: [
      'Client-scoped workspaces prevent accidental cross-brand edits',
      'Kanban lead pipeline with UTM fields and duplicate-lead warnings',
      'Content calendar review flow: Draft → In Review → Approved → Scheduled',
    ],
    demoLabel: 'DEMO DATA · CRM & Content',
    demoRows: [
      { label: 'Pipeline stage', value: 'Qualified', note: 'Owner assigned' },
      { label: 'Consent status', value: 'Recorded', note: 'DPDP readiness tracking' },
      { label: 'Content queue', value: '4 in review', note: 'Reviewer notes attached' },
    ],
    icon: Users,
  },
  {
    id: 'report',
    label: 'Report',
    title: 'Clear client reports with provenance footnotes',
    summary:
      'Build filtered views, export CSV snapshots, and preview client-ready briefs stamped with currency, timezone, and freshness.',
    points: [
      'Every exported summary carries date range, timezone, and currency',
      'Automatic caveats explain attribution windows and reporting delays',
      'Basic and full white-label branding options available by plan',
    ],
    demoLabel: 'DEMO DATA · Report Builder',
    demoRows: [
      { label: 'Export formats', value: 'CSV · PDF preview', note: 'Client-scoped' },
      { label: 'Timezone stamp', value: 'Asia/Kolkata (IST)', note: 'Configurable per client' },
      { label: 'Data freshness', value: 'Sample snapshot', note: 'Clearly labeled DEMO' },
    ],
    icon: FileText,
  },
  {
    id: 'automate',
    label: 'Automate',
    title: 'Approval-gated actions and AI-generated drafts',
    summary:
      'Queue alerts and evidence-backed summaries without letting automation silently alter client campaigns or budgets.',
    points: [
      'All AI Copilot output is labeled AI-generated with evidence and caveats',
      'Before-and-after previews accompany queued recommendations',
      'Mandatory human approval records reviewer identity and reason',
    ],
    demoLabel: 'DEMO DATA · Approvals Inbox',
    demoRows: [
      { label: 'AI Copilot mode', value: 'DEMO only', note: 'No live LLM API calls' },
      { label: 'Budget edits', value: 'Approval required', note: 'Zero silent execution' },
      { label: 'Decision log', value: 'Recorded', note: 'Reason + timestamp' },
    ],
    icon: CheckCircle2,
  },
  {
    id: 'govern',
    label: 'Govern',
    title: '10-role permissions, isolation, and audit history',
    summary:
      'Match workspace access to real team duties — from Agency Owner and Campaign Manager to Analyst and Client Viewer.',
    points: [
      'Cost fields require costs:view and stay hidden from restricted roles',
      'Security rules enforce organization and client membership checks',
      'Append-only workspace audit logs and Privacy Center request tracking',
    ],
    demoLabel: 'DEMO DATA · RBAC Matrix',
    demoRows: [
      { label: 'Roles defined', value: '10 roles', note: 'From rbac.json' },
      { label: 'Analyst cost access', value: 'Restricted', note: 'No costs:view permission' },
      { label: 'Audit trail', value: 'Enabled', note: 'Role & approval events' },
    ],
    icon: ShieldCheck,
  },
];

export function FeaturesPage() {
  const [activeId, setActiveId] = useState(FEATURE_GROUPS[0].id);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        }
      },
      { rootMargin: '-20% 0px -60% 0px', threshold: 0.1 }
    );
    for (const group of FEATURE_GROUPS) {
      const el = document.getElementById(group.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <PublicShell>
      <Seo
        path="/features"
        jsonLd={[
          buildBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Features', path: '/features' },
          ]),
        ]}
      />

      <PublicPageHeader
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Features' }]}
        eyebrow="Platform capabilities"
        title="One governed workspace across every marketing workflow"
        intro="Every screen in DigiManagePro reads from the same 10-role permission matrix and central metric definitions — currently running on safe DEMO data adapters."
        relatedLinks={[
          { label: 'View pricing', to: '/pricing' },
          { label: 'Read FAQ', to: '/faq' },
          { label: 'About DigiManagePro', to: '/about' },
        ]}
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        {/* Mobile jump list */}
        <nav
          aria-label="Jump to feature group"
          className="lg:hidden mb-8 flex flex-wrap gap-2"
        >
          {FEATURE_GROUPS.map((g) => (
            <a
              key={g.id}
              href={`#${g.id}`}
              className={`min-h-[44px] px-4 rounded-lg border text-xs font-medium inline-flex items-center transition-colors ${
                activeId === g.id
                  ? 'border-[var(--dmp-primary)] bg-[var(--dmp-surface)] text-[var(--dmp-primary-text)]'
                  : 'border-[var(--dmp-border)] bg-[var(--dmp-surface)] text-[var(--dmp-text-body)]'
              }`}
            >
              {g.label}
            </a>
          ))}
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Desktop sticky sidebar nav */}
          <aside className="hidden lg:block lg:col-span-3 sticky top-24">
            <nav aria-label="Feature categories" className="space-y-1 border-l border-[var(--dmp-border)]">
              {FEATURE_GROUPS.map((g) => {
                const active = activeId === g.id;
                return (
                  <a
                    key={g.id}
                    href={`#${g.id}`}
                    className={`block pl-4 py-2 text-sm border-l-2 -ml-px transition-colors ${
                      active
                        ? 'border-[var(--dmp-primary)] text-[var(--dmp-primary-text)] font-medium'
                        : 'border-transparent text-[var(--dmp-text-muted)] hover:text-[var(--dmp-text-heading)]'
                    }`}
                  >
                    {g.label}
                  </a>
                );
              })}
            </nav>
          </aside>

          {/* Job-grouped feature sections */}
          <div className="lg:col-span-9 space-y-12">
            {FEATURE_GROUPS.map((group) => {
              const Icon = group.icon;
              return (
                <Reveal key={group.id}>
                  <section
                    id={group.id}
                    aria-labelledby={`heading-${group.id}`}
                    className="rounded-2xl border border-[var(--dmp-border)] bg-[var(--dmp-surface)] p-6 sm:p-8 space-y-6 scroll-mt-24"
                  >
                    <div className="flex items-start gap-3.5">
                      <span className="w-10 h-10 rounded-lg border border-[var(--dmp-border)] bg-[var(--dmp-bg)] flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5 text-[var(--dmp-primary)]" aria-hidden="true" />
                      </span>
                      <div className="space-y-1.5">
                        <p className="text-xs font-medium text-[var(--dmp-primary-text)]">{group.label}</p>
                        <h2
                          id={`heading-${group.id}`}
                          className="text-xl sm:text-2xl font-semibold text-[var(--dmp-text-heading)]"
                        >
                          {group.title}
                        </h2>
                        <p className="text-sm text-[var(--dmp-text-body)] leading-relaxed">
                          {group.summary}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                      <ul className="space-y-2.5 text-sm text-[var(--dmp-text-body)]">
                        {group.points.map((pt) => (
                          <li key={pt} className="flex items-start gap-2.5">
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-[var(--dmp-accent)] shrink-0 mt-2"
                              aria-hidden="true"
                            />
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-bg)] p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-semibold text-[var(--dmp-text-heading)]">Preview snapshot</span>
                          <span className="text-[var(--dmp-text-muted)]">{group.demoLabel}</span>
                        </div>
                        <dl className="divide-y divide-[var(--dmp-border)] text-xs">
                          {group.demoRows.map((row) => (
                            <div key={row.label} className="py-2 flex items-center justify-between gap-3">
                              <div>
                                <dt className="text-[var(--dmp-text-body)] font-medium">{row.label}</dt>
                                <dd className="text-[10px] text-[var(--dmp-text-muted)]">{row.note}</dd>
                              </div>
                              <dd className="font-semibold text-[var(--dmp-text-heading)] tabular-nums text-right">
                                {row.value}
                              </dd>
                            </div>
                          ))}
                        </dl>
                      </div>
                    </div>
                  </section>
                </Reveal>
              );
            })}
          </div>
        </div>
      </div>

      {/* CTA Band */}
      <section className="border-t border-[var(--dmp-border)] bg-[var(--dmp-surface)]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14 text-center space-y-4">
          <h2 className="text-2xl sm:text-3xl font-semibold text-[var(--dmp-text-heading)]">
            Try every workflow with a 15-day free trial
          </h2>
          <p className="text-sm text-[var(--dmp-text-muted)]">
            No card required. All connectors currently operate with clearly labeled DEMO data.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              to="/signup?plan=free"
              className="min-h-[44px] px-6 rounded-lg bg-[var(--dmp-primary)] hover:bg-[var(--dmp-primary-hover)] text-white text-sm font-medium inline-flex items-center gap-2 transition-colors"
            >
              <span>Start free</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to="/pricing"
              className="min-h-[44px] px-3 inline-flex items-center text-sm font-medium text-[var(--dmp-primary-text)] hover:underline"
            >
              View pricing
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
