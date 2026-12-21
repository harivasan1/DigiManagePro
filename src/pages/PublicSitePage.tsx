import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Check,
  Lock,
  Plug,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { fetchBillingData } from '../services/stage4Service';
import type { PlanDefinition } from '../types/stage4';
import { Badge, Button, Input } from '../components/ui';

type PublicSection = 'home' | 'features' | 'pricing' | 'contact';

export function PublicSitePage({ section }: { section: PublicSection }) {
  const [plans, setPlans] = useState<PlanDefinition[]>([]);
  const [contactSent, setContactSent] = useState(false);
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMsg, setContactMsg] = useState('');

  useEffect(() => {
    void fetchBillingData().then((res) => setPlans(res.plans));
  }, []);

  const handleContact = (e: FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactEmail.trim()) return;
    setContactSent(true);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#334155] flex flex-col">
      {/* Top Public Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#E5E7EB]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/home" className="flex items-center gap-2.5 shrink-0">
            <span className="w-8 h-8 rounded-lg bg-[#4F46E5] text-white flex items-center justify-center font-semibold text-sm">
              D
            </span>
            <span className="text-base font-semibold tracking-tight text-[#0F172A]">DigiManagePro</span>
            <Badge variant="brand">DEMO</Badge>
          </Link>

          <nav aria-label="Public navigation" className="hidden md:flex items-center gap-1">
            {[
              { label: 'Home', to: '/home', id: 'home' },
              { label: 'Features', to: '/features', id: 'features' },
              { label: 'Pricing', to: '/pricing', id: 'pricing' },
              { label: 'Contact', to: '/contact', id: 'contact' },
            ].map((item) => (
              <Link
                key={item.id}
                to={item.to}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  section === item.id
                    ? 'bg-indigo-50 text-[#4F46E5]'
                    : 'text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/login"
              className="px-3 py-2 rounded-lg text-sm font-medium text-[#334155] hover:bg-[#F1F5F9]"
            >
              Sign in
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium transition-colors"
            >
              <span>Open Demo App</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-12">
        {section === 'home' && (
          <>
            <section className="text-center max-w-3xl mx-auto space-y-5">
              <Badge variant="teal">Multi-tenant agency marketing OS · DEMO preview</Badge>
              <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-[#0F172A] leading-tight">
                One governed workspace for every client, channel, and approval.
              </h1>
              <p className="text-base text-[#64748B] leading-relaxed">
                Unite Google Ads, Meta Ads, GA4, Lead CRM, content workflows, client reporting, and approval-gated AI assistance — with tenant isolation and clear data provenance built in.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Link
                  to="/signup"
                  className="inline-flex items-center gap-2 h-11 px-5 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium"
                >
                  <span>Start DEMO Trial</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/onboarding"
                  className="inline-flex items-center h-11 px-5 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-sm font-medium"
                >
                  Preview Onboarding Wizard
                </Link>
              </div>
            </section>

            <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  icon: BarChart3,
                  title: 'Honest Multi-Channel Metrics',
                  desc: 'Ad clicks are never conflated with GA4 sessions, cross-platform reach is never summed, and CRM-confirmed leads stay separate from pixel conversions.',
                },
                {
                  icon: ShieldCheck,
                  title: 'Human-Approved Actions',
                  desc: '10-role permissions, before/after approval previews, mandatory decision reasons, and an append-only audit trail.',
                },
                {
                  icon: Sparkles,
                  title: 'Evidence-Backed AI Copilot',
                  desc: 'Every recommendation shows supporting evidence, date range, caveats, and confidence level — never silent automation.',
                },
              ].map((card) => (
                <article key={card.title} className="dmp-card p-6 space-y-2.5">
                  <div className="w-10 h-10 rounded-lg bg-indigo-50 text-[#4F46E5] flex items-center justify-center">
                    <card.icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h2 className="text-base font-semibold text-[#0F172A]">{card.title}</h2>
                  <p className="text-sm text-[#64748B] leading-relaxed">{card.desc}</p>
                </article>
              ))}
            </section>
          </>
        )}

        {section === 'features' && (
          <section className="space-y-8">
            <div className="space-y-2 max-w-2xl">
              <Badge variant="brand">Platform Capabilities</Badge>
              <h1 className="text-3xl font-semibold tracking-tight text-[#0F172A]">
                Built for agencies managing 5 to 40+ brands
              </h1>
              <p className="text-sm text-[#64748B]">
                Every module reads from one role-to-permission matrix and one metric registry.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { icon: Plug, title: 'Integration Center', desc: 'Least-privilege OAuth scopes, token health diagnostics, and gated API status clarity.' },
                { icon: Users, title: 'Lead CRM & Consent', desc: 'Kanban pipeline, duplicate warnings, UTM tracking, and DPDP consent enforcement.' },
                { icon: BarChart3, title: 'Dashboards & Report Builder', desc: 'URL-synced filters, Google/Meta drill-downs, GA4 view, CSV export, and PDF preview.' },
                { icon: ShieldCheck, title: 'Approvals & Audit Log', desc: 'Before/after previews for budgets, pauses, and report sends with logged reasons.' },
                { icon: Sparkles, title: 'AI Copilot (DEMO)', desc: 'Canned grounded explanations in Stage 4; live Gemini proxy deferred to a later stage.' },
                { icon: Lock, title: 'Privacy Center & Retention', desc: 'Data export/deletion request queues, consent ledger, and retention rules.' },
              ].map((f) => (
                <article key={f.title} className="dmp-card p-5 space-y-2">
                  <f.icon className="w-5 h-5 text-[#4F46E5]" aria-hidden="true" />
                  <h2 className="text-base font-semibold text-[#0F172A]">{f.title}</h2>
                  <p className="text-xs text-[#64748B] leading-relaxed">{f.desc}</p>
                </article>
              ))}
            </div>
          </section>
        )}

        {section === 'pricing' && (
          <section className="space-y-6">
            <div className="space-y-2 max-w-2xl">
              <Badge variant="warning">Indicative Pricing · Pending Validation</Badge>
              <h1 className="text-3xl font-semibold tracking-tight text-[#0F172A]">
                Transparent tiers for teams of every size
              </h1>
              <p className="text-sm text-[#64748B]">
                No real payments are processed in DEMO mode. Final commercial pricing and GST rules are validated before launch.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
              {plans.map((p) => (
                <article
                  key={p.id}
                  className={`rounded-xl border p-4 bg-white flex flex-col gap-3 ${
                    p.recommended ? 'border-[#4F46E5] ring-1 ring-indigo-100' : 'border-[#E5E7EB]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-[#0F172A]">{p.name}</h2>
                    {p.recommended && <Badge variant="brand">Popular</Badge>}
                  </div>
                  <p className="text-lg font-semibold text-[#0F172A] tabular-nums">{p.monthlyInrLabel}</p>
                  <p className="text-[11px] text-[#64748B]">{p.audience}</p>
                  <ul className="text-[11px] text-[#334155] space-y-1 pt-2 border-t border-[#F1F5F9]">
                    {p.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-1.5">
                        <Check className="w-3 h-3 text-[#14B8A6] shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    to="/signup"
                    className="mt-auto w-full inline-flex items-center justify-center h-9 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-medium"
                  >
                    Try DEMO
                  </Link>
                </article>
              ))}
            </div>
          </section>
        )}

        {section === 'contact' && (
          <section className="max-w-xl mx-auto dmp-card p-6 sm:p-8 space-y-5">
            <div className="space-y-1">
              <Badge variant="brand">DEMO Contact Form</Badge>
              <h1 className="text-2xl font-semibold text-[#0F172A]">Contact DigiManagePro</h1>
              <p className="text-sm text-[#64748B]">
                Submissions are simulated locally in Stage 4 — no emails are transmitted.
              </p>
            </div>
            {contactSent ? (
              <div className="rounded-xl bg-teal-50 border border-teal-200 p-4 text-sm text-[#115E59] space-y-2">
                <p className="font-semibold">Inquiry received (DEMO)</p>
                <p>Thanks {contactName}. No external email was sent in this preview build.</p>
                <Button size="sm" variant="secondary" onClick={() => setContactSent(false)}>
                  Send another
                </Button>
              </div>
            ) : (
              <form onSubmit={handleContact} className="space-y-4">
                <Input
                  label="Full Name"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  required
                />
                <Input
                  label="Work Email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  required
                />
                <Input
                  label="Message"
                  placeholder="Tell us how many clients your team manages..."
                  value={contactMsg}
                  onChange={(e) => setContactMsg(e.target.value)}
                />
                <Button type="submit" className="w-full">
                  Submit Inquiry (DEMO)
                </Button>
              </form>
            )}
          </section>
        )}
      </main>

      <footer className="border-t border-[#E5E7EB] bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64748B]">
          <p>DigiManagePro · Stage 4 DEMO Website · No live payments or API keys.</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/home" className="hover:text-[#0F172A]">Home</Link>
            <Link to="/features" className="hover:text-[#0F172A]">Features</Link>
            <Link to="/pricing" className="hover:text-[#0F172A]">Pricing</Link>
            <Link to="/privacy" className="hover:text-[#0F172A]">Privacy</Link>
            <Link to="/cookies" className="hover:text-[#0F172A]">Cookies</Link>
            <Link to="/login" className="hover:text-[#0F172A]">Login</Link>
            <Link to="/signup" className="hover:text-[#0F172A]">Signup</Link>
            <Link to="/forgot-password" className="hover:text-[#0F172A]">Reset Password</Link>
            <Link to="/accept-invite" className="hover:text-[#0F172A]">Accept Invite</Link>
            <Link to="/onboarding" className="hover:text-[#0F172A]">Onboarding</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
