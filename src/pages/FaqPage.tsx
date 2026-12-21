import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Link2, Search } from 'lucide-react';
import { Seo } from '../components/Seo';
import { buildBreadcrumbJsonLd, buildFaqJsonLd } from '../config/seo';
import { PublicShell } from '../components/marketing/PublicShell';
import { PublicPageHeader } from '../components/marketing/PublicPageHeader';
import {
  FAQ_GROUPS,
  filterFaqItems,
  FULL_FAQ_ITEMS,
} from '../components/marketing/publicPagesData';

export function FaqPage() {
  const [query, setQuery] = useState('');
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({ 'trial-how': true });

  const filtered = useMemo(() => filterFaqItems(FULL_FAQ_ITEMS, query), [query]);

  const toggleItem = (id: string) => {
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <PublicShell>
      <Seo
        path="/faq"
        jsonLd={[
          buildBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'FAQ', path: '/faq' },
          ]),
          buildFaqJsonLd(FULL_FAQ_ITEMS.map((item) => ({ question: item.question, answer: item.answer }))),
        ]}
      />

      <PublicPageHeader
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'FAQ' }]}
        eyebrow="Frequently asked questions"
        title="Straight answers about DigiManagePro"
        intro="Learn how the 15-day trial, workspace isolation, DEMO integrations, AI approval rules, and roles work."
        relatedLinks={[
          { label: 'Explore features', to: '/features' },
          { label: 'View pricing', to: '/pricing' },
          { label: 'Contact us', to: '/contact' },
        ]}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-10">
        {/* Client-side search filter */}
        <div className="relative">
          <label htmlFor="faq-search" className="sr-only">
            Filter questions
          </label>
          <Search
            className="w-4 h-4 text-[var(--dmp-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="faq-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter questions (e.g. trial, GA4, privacy, AI)..."
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-surface)] text-sm text-[var(--dmp-text-heading)] focus-visible:outline-2 focus-visible:outline-[var(--dmp-primary)]"
          />
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-surface)] p-8 text-center space-y-2">
            <p className="text-sm font-medium text-[var(--dmp-text-heading)]">No questions matched “{query}”.</p>
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-xs font-medium text-[var(--dmp-primary-text)] hover:underline cursor-pointer"
            >
              Clear search filter
            </button>
          </div>
        ) : (
          <div className="space-y-10">
            {FAQ_GROUPS.map((group) => {
              const items = filtered.filter((item) => item.group === group);
              if (items.length === 0) return null;
              return (
                <section key={group} aria-labelledby={`faq-group-${group.replace(/\s+/g, '-')}`} className="space-y-3">
                  <h2
                    id={`faq-group-${group.replace(/\s+/g, '-')}`}
                    className="text-lg font-semibold text-[var(--dmp-text-heading)]"
                  >
                    {group}
                  </h2>
                  <div className="rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-surface)] divide-y divide-[var(--dmp-border)]">
                    {items.map((item) => {
                      const isOpen = Boolean(openIds[item.id] || query.trim().length > 0);
                      const panelId = `faq-answer-${item.id}`;
                      return (
                        <div key={item.id} id={item.id} className="scroll-mt-24 px-5">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              aria-expanded={isOpen}
                              aria-controls={panelId}
                              onClick={() => toggleItem(item.id)}
                              className="flex-1 py-4 min-h-[48px] flex items-center justify-between gap-4 text-left text-sm sm:text-base font-medium text-[var(--dmp-text-heading)] hover:text-[var(--dmp-primary)] transition-colors cursor-pointer"
                            >
                              <span>{item.question}</span>
                              <ChevronDown
                                className={`w-4 h-4 shrink-0 text-[var(--dmp-text-muted)] transition-transform duration-150 ${
                                  isOpen ? 'rotate-180' : ''
                                }`}
                                aria-hidden="true"
                              />
                            </button>
                            <a
                              href={`#${item.id}`}
                              aria-label={`Link to question: ${item.question}`}
                              className="p-2 text-[var(--dmp-text-muted)] hover:text-[var(--dmp-primary)] shrink-0"
                            >
                              <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </a>
                          </div>
                          <div id={panelId} role="region" hidden={!isOpen} className="pb-4 pr-8">
                            <p className="text-sm text-[var(--dmp-text-body)] leading-relaxed">{item.answer}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        <div className="rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-surface)] p-6 text-center space-y-2 text-sm">
          <p className="font-semibold text-[var(--dmp-text-heading)]">Still have a question?</p>
          <p className="text-[var(--dmp-text-muted)]">
            Send it through the <Link to="/contact" className="text-[var(--dmp-primary-text)] hover:underline">Contact page</Link>.
          </p>
        </div>
      </div>
    </PublicShell>
  );
}
