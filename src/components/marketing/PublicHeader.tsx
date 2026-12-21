import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Menu, X } from 'lucide-react';
import { BrandMark, ThemeToggle } from '../ui';
import { useMotion } from '../../motion';
import { PUBLIC_NAV_ANCHORS, shouldHeaderCompact } from './publicShellLogic';

export function PublicHeader() {
  const location = useLocation();
  const { shouldPauseMotion } = useMotion();
  const [isCompact, setIsCompact] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    const onScroll = () => setIsCompact(shouldHeaderCompact(window.scrollY));
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.hash]);

  // Focus trap, Esc-to-close, and focus restoration for the mobile drawer
  useEffect(() => {
    if (mobileMenuOpen) {
      wasOpenRef.current = true;
      const container = drawerRef.current;
      const focusables = container?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      focusables?.[0]?.focus();

      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          setMobileMenuOpen(false);
          return;
        }
        if (e.key === 'Tab' && container) {
          const nodes = Array.from(
            container.querySelectorAll<HTMLElement>(
              'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
            )
          );
          if (nodes.length === 0) return;
          const first = nodes[0];
          const last = nodes[nodes.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      };

      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      menuButtonRef.current?.focus();
    }
  }, [mobileMenuOpen]);

  const handleAnchorClick = (e: React.MouseEvent<HTMLAnchorElement>, hash: string) => {
    const isHomeRoute = location.pathname === '/' || location.pathname === '/home';
    if (!isHomeRoute) return;
    const target = document.getElementById(hash);
    if (!target) return;
    e.preventDefault();
    setMobileMenuOpen(false);
    target.scrollIntoView({ behavior: shouldPauseMotion ? 'auto' : 'smooth', block: 'start' });
    window.history.replaceState(null, '', `${location.pathname}#${hash}`);
  };

  return (
    <header
      data-compact={isCompact ? 'true' : 'false'}
      className="sticky top-0 z-30 h-16 w-full"
    >
      {/* Fixed h-16 outer slot prevents CLS while inner chrome compacts cleanly */}
      <div
        className={`mx-auto w-full border-b transition-[background-color,border-color,box-shadow,transform] duration-200 ${
          isCompact
            ? 'h-14 bg-[var(--dmp-surface)]/95 backdrop-blur border-[var(--dmp-border)] shadow-[0_6px_18px_-12px_rgba(15,23,42,0.28)]'
            : 'h-16 bg-[var(--dmp-surface)]/90 backdrop-blur border-[var(--dmp-border)]'
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between gap-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <Link
            to="/home"
            className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-[var(--dmp-text-heading)] hover:text-[var(--dmp-primary)] transition-colors whitespace-nowrap shrink-0"
          >
            <BrandMark size="sm" />
            <span>DigiManagePro</span>
          </Link>

          {/* Zone 2: Primary Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-[var(--dmp-text-muted)]"
          >
            {PUBLIC_NAV_ANCHORS.map((item) =>
              'to' in item ? (
                <Link
                  key={item.label}
                  to={item.to}
                  className={`py-1 transition-colors hover:text-[var(--dmp-text-heading)] hover:underline underline-offset-4 whitespace-nowrap shrink-0 ${
                    location.pathname === item.to ? 'text-[var(--dmp-text-heading)]' : ''
                  }`}
                >
                  {item.label}
                </Link>
              ) : (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={(e) => handleAnchorClick(e, item.hash)}
                  className="py-1 transition-colors hover:text-[var(--dmp-text-heading)] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  {item.label}
                </a>
              )
            )}
          </nav>

          {/* Zone 3: Theme Toggle + Auth Actions */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <ThemeToggle className="min-w-[40px] min-h-[40px]" />

            <Link
              to="/login"
              className="hidden sm:inline-flex items-center px-3 min-h-[40px] rounded-lg text-sm font-medium text-[var(--dmp-text-body)] hover:text-[var(--dmp-text-heading)] hover:bg-[var(--dmp-surface-muted)] transition-colors whitespace-nowrap shrink-0"
            >
              Login
            </Link>

            <Link
              to="/signup?plan=free"
              className="hidden md:inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 rounded-lg dmp-btn-gradient bg-[var(--dmp-primary-btn)] hover:bg-[var(--dmp-primary-btn-hover)] text-white text-sm font-medium shadow-[0_4px_12px_-3px_rgba(79,70,229,0.45)] transition-all whitespace-nowrap shrink-0"
            >
              <span>Start free</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>

            <button
              ref={menuButtonRef}
              type="button"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="public-mobile-menu"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-lg border border-[var(--dmp-border)] bg-[var(--dmp-surface)] text-[var(--dmp-text-heading)] hover:bg-[var(--dmp-surface-muted)] transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer with focus trap and 44px touch targets */}
      {mobileMenuOpen && (
        <div
          id="public-mobile-menu"
          ref={drawerRef}
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
          className="lg:hidden border-b border-[var(--dmp-border)] bg-[var(--dmp-surface)] px-4 py-4 shadow-lg dmp-animate-in"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1 text-sm font-medium">
            {PUBLIC_NAV_ANCHORS.map((item) =>
              'to' in item ? (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[44px] px-3 flex items-center rounded-lg text-[var(--dmp-text-body)] hover:bg-[var(--dmp-surface-muted)] hover:text-[var(--dmp-text-heading)] transition-colors"
                >
                  {item.label}
                </Link>
              ) : (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={(e) => handleAnchorClick(e, item.hash)}
                  className="min-h-[44px] px-3 flex items-center rounded-lg text-[var(--dmp-text-body)] hover:bg-[var(--dmp-surface-muted)] hover:text-[var(--dmp-text-heading)] transition-colors"
                >
                  {item.label}
                </a>
              )
            )}
            <div className="my-2 border-t border-[var(--dmp-border)]" />
            <Link
              to="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[44px] px-3 flex items-center rounded-lg text-[var(--dmp-text-body)] hover:bg-[var(--dmp-surface-muted)] hover:text-[var(--dmp-text-heading)] transition-colors"
            >
              Login
            </Link>
            <Link
              to="/signup?plan=free"
              onClick={() => setMobileMenuOpen(false)}
              className="mt-1 min-h-[44px] px-4 inline-flex items-center justify-center gap-2 rounded-lg dmp-btn-gradient bg-[var(--dmp-primary-btn)] hover:bg-[var(--dmp-primary-btn-hover)] text-white shadow-[0_4px_12px_-3px_rgba(79,70,229,0.45)] transition-all"
            >
              <span>Start free</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
