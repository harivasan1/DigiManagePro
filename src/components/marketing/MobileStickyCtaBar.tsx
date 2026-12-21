import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import {
  FINAL_CTA_SECTION_ID,
  HERO_SECTION_ID,
  isEditableElement,
  shouldShowMobileCta,
} from './publicShellLogic';

/**
 * Sticky bottom CTA bar for mobile viewports.
 * - Hidden while hero is visible, near the final CTA or footer, or while a form input is focused.
 * - Respects safe-area insets and slides with compositor-only transform (zero layout shift).
 */
export function MobileStickyCtaBar() {
  const [heroInView, setHeroInView] = useState(true);
  const [finalCtaInView, setFinalCtaInView] = useState(false);
  const [footerInView, setFooterInView] = useState(false);
  const [inputFocused, setInputFocused] = useState(false);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;

    const observeId = (id: string, cb: (inView: boolean) => void) => {
      const el = document.getElementById(id);
      if (!el) return undefined;
      const obs = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry) cb(entry.isIntersecting);
        },
        { threshold: 0.05 }
      );
      obs.observe(el);
      return obs;
    };

    const heroObs = observeId(HERO_SECTION_ID, setHeroInView);
    const ctaObs = observeId(FINAL_CTA_SECTION_ID, setFinalCtaInView);
    const footerObs = observeId('site-footer', setFooterInView);

    return () => {
      heroObs?.disconnect();
      ctaObs?.disconnect();
      footerObs?.disconnect();
    };
  }, []);

  useEffect(() => {
    const onFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement | null;
      setInputFocused(isEditableElement(target?.tagName, target?.isContentEditable));
    };
    const onFocusOut = () => {
      // Allow focus to settle on next control before re-evaluating
      window.setTimeout(() => {
        const active = document.activeElement as HTMLElement | null;
        setInputFocused(isEditableElement(active?.tagName, active?.isContentEditable));
      }, 60);
    };
    window.addEventListener('focusin', onFocusIn);
    window.addEventListener('focusout', onFocusOut);
    return () => {
      window.removeEventListener('focusin', onFocusIn);
      window.removeEventListener('focusout', onFocusOut);
    };
  }, []);

  const visible = shouldShowMobileCta({
    heroInView,
    finalCtaInView,
    footerInView,
    inputFocused,
  });

  return (
    <div
      aria-hidden={!visible}
      className={`md:hidden fixed inset-x-0 bottom-0 z-30 border-t border-[var(--dmp-border)] bg-[var(--dmp-surface)]/95 backdrop-blur px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-6px_18px_-12px_rgba(15,23,42,0.22)] transition-[transform,opacity] duration-200 ${
        visible
          ? 'translate-y-0 opacity-100 pointer-events-auto'
          : 'translate-y-full opacity-0 pointer-events-none'
      }`}
    >
      <div className="flex items-center justify-between gap-3 max-w-md mx-auto">
        <Link
          to="/pricing"
          tabIndex={visible ? 0 : -1}
          className="inline-flex items-center justify-center min-h-[44px] px-3 rounded-lg border border-[var(--dmp-border)] bg-[var(--dmp-surface)] text-[var(--dmp-text-heading)] text-sm font-medium whitespace-nowrap shrink-0"
        >
          View pricing
        </Link>
        <Link
          to="/signup?plan=free"
          tabIndex={visible ? 0 : -1}
          className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-xl dmp-btn-gradient bg-[var(--dmp-primary-btn)] hover:bg-[var(--dmp-primary-btn-hover)] text-white text-sm font-medium whitespace-nowrap shrink-0"
        >
          <span>Start free</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
