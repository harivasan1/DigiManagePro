import type { ReactNode } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { MAIN_CONTENT_ID } from './publicShellLogic';
import { PublicHeader } from './PublicHeader';
import { PublicFooter } from './PublicFooter';
import { MobileStickyCtaBar } from './MobileStickyCtaBar';

export function PublicShell({
  children,
  showMobileCta = false,
}: {
  children: ReactNode;
  showMobileCta?: boolean;
}) {
  const { theme } = useTheme();

  return (
    <div
      data-theme={theme}
      className={`min-h-screen bg-[var(--dmp-bg)] text-[var(--dmp-text-body)] flex flex-col transition-colors duration-200 ${
        showMobileCta ? 'pb-[76px] md:pb-0' : ''
      }`}
    >
      {/* First focusable element: accessible Skip to main content link */}
      <a
        href={`#${MAIN_CONTENT_ID}`}
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[70] focus:px-4 focus:py-2.5 focus:rounded-lg focus:bg-[var(--dmp-primary-btn)] focus:text-white focus:text-sm focus:font-medium focus:shadow-lg"
      >
        Skip to main content
      </a>

      <PublicHeader />

      <main id={MAIN_CONTENT_ID} tabIndex={-1} className="flex-1 w-full outline-none">
        {children}
      </main>

      <PublicFooter />

      {showMobileCta && <MobileStickyCtaBar />}
    </div>
  );
}
