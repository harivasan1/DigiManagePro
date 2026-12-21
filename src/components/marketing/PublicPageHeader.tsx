import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export interface RelatedLinkItem {
  label: string;
  to: string;
}

export function PublicPageHeader({
  breadcrumbs,
  eyebrow,
  title,
  intro,
  relatedLinks = [],
}: {
  breadcrumbs: BreadcrumbItem[];
  eyebrow?: string;
  title: string;
  intro: string;
  relatedLinks?: RelatedLinkItem[];
}) {
  return (
    <section className="border-b border-[var(--dmp-border)] bg-[var(--dmp-surface)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-10 sm:pt-12 sm:pb-14 space-y-5">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--dmp-text-muted)]">
          {breadcrumbs.map((item, idx) => (
            <span key={item.label} className="inline-flex items-center gap-1.5">
              {idx > 0 && <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
              {item.to ? (
                <Link to={item.to} className="hover:text-[var(--dmp-text-heading)] hover:underline">
                  {item.label}
                </Link>
              ) : (
                <span aria-current="page" className="text-[var(--dmp-text-heading)] font-medium">
                  {item.label}
                </span>
              )}
            </span>
          ))}
        </nav>

        <div className="max-w-3xl space-y-3">
          {eyebrow && (
            <p className="text-xs font-medium text-[var(--dmp-primary-text)]">{eyebrow}</p>
          )}
          <h1
            className="text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-tight text-[var(--dmp-text-heading)] leading-[1.15]"
            style={{ textWrap: 'balance' }}
          >
            {title}
          </h1>
          <p className="text-sm sm:text-base text-[var(--dmp-text-body)] leading-relaxed">
            {intro}
          </p>
        </div>

        {relatedLinks.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs font-medium">
            <span className="text-[var(--dmp-text-muted)]">Related:</span>
            {relatedLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="min-h-[36px] inline-flex items-center text-[var(--dmp-primary-text)] hover:underline"
              >
                {link.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
