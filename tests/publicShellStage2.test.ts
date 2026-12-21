import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildSvgLinePoints,
  formatDemoInteger,
  formatDemoInr,
  HEADER_COMPACT_SCROLL_PX,
  HERO_DEMO_METRICS,
  isEditableElement,
  MAIN_CONTENT_ID,
  shouldHeaderCompact,
  shouldShowMobileCta,
} from '../src/components/marketing/publicShellLogic.ts';

const readSrc = (relPath: string) => fs.readFileSync(path.resolve(relPath), 'utf8');

describe('Stage 2 — Public Shell, Sticky Header & Mobile CTA', () => {
  it('toggles sticky header compaction strictly past threshold', () => {
    assert.equal(shouldHeaderCompact(0), false);
    assert.equal(shouldHeaderCompact(HEADER_COMPACT_SCROLL_PX), false);
    assert.equal(shouldHeaderCompact(HEADER_COMPACT_SCROLL_PX + 1), true);
    assert.equal(shouldHeaderCompact(240), true);
    assert.equal(shouldHeaderCompact(Number.NaN), false);
  });

  it('shows mobile sticky CTA only after hero and hides near final CTA, footer, input focus, or menu open', () => {
    assert.equal(
      shouldShowMobileCta({ heroInView: true, finalCtaInView: false, footerInView: false, inputFocused: false }),
      false
    );
    assert.equal(
      shouldShowMobileCta({ heroInView: false, finalCtaInView: false, footerInView: false, inputFocused: false }),
      true
    );
    assert.equal(
      shouldShowMobileCta({ heroInView: false, finalCtaInView: true, footerInView: false, inputFocused: false }),
      false
    );
    assert.equal(
      shouldShowMobileCta({ heroInView: false, finalCtaInView: false, footerInView: true, inputFocused: false }),
      false
    );
    assert.equal(
      shouldShowMobileCta({ heroInView: false, finalCtaInView: false, footerInView: false, inputFocused: true }),
      false
    );
    assert.equal(
      shouldShowMobileCta({
        heroInView: false,
        finalCtaInView: false,
        footerInView: false,
        inputFocused: false,
        menuOpen: true,
      }),
      false
    );
  });

  it('detects editable form elements to hide mobile CTA when keyboard opens', () => {
    assert.equal(isEditableElement('INPUT', false), true);
    assert.equal(isEditableElement('textarea', false), true);
    assert.equal(isEditableElement('SELECT', false), true);
    assert.equal(isEditableElement('DIV', true), true);
    assert.equal(isEditableElement('BUTTON', false), false);
    assert.equal(isEditableElement('A', false), false);
  });

  it('defines matching skip link target #main in PublicShell', () => {
    const shell = readSrc('src/components/marketing/PublicShell.tsx');
    assert.equal(MAIN_CONTENT_ID, 'main');
    assert.match(shell, /Skip to main content/);
    assert.match(shell, /href=\{`#\$\{MAIN_CONTENT_ID\}`\}/);
    assert.match(shell, /<main id=\{MAIN_CONTENT_ID\}/);
  });

  it('implements Esc close, focus trap, aria-expanded, aria-controls, and focus return in PublicHeader', () => {
    const header = readSrc('src/components/marketing/PublicHeader.tsx');
    assert.match(header, /e\.key === 'Escape'/);
    assert.match(header, /e\.key === 'Tab'/);
    assert.match(header, /menuButtonRef\.current\?\.focus\(\)/);
    assert.match(header, /aria-expanded=\{mobileMenuOpen\}/);
    assert.match(header, /aria-controls="public-mobile-menu"/);
  });

  it('renders Hero final values immediately under reduced motion / no-JS with DEMO DATA label and chart alt text', () => {
    assert.equal(formatDemoInr(HERO_DEMO_METRICS.spendInr), HERO_DEMO_METRICS.spendFormatted);
    assert.equal(formatDemoInteger(HERO_DEMO_METRICS.ga4Sessions), HERO_DEMO_METRICS.ga4SessionsFormatted);
    const pts = buildSvgLinePoints(HERO_DEMO_METRICS.sparklinePoints, 360, 76, 6);
    assert.equal(pts.split(' ').length, HERO_DEMO_METRICS.sparklinePoints.length);

    const panel = readSrc('src/components/marketing/HeroProductPanel.tsx');
    assert.match(panel, /DEMO DATA/);
    assert.equal(HERO_DEMO_METRICS.clientName, 'Demo Retail Co.');
    assert.match(panel, /HERO_DEMO_METRICS\.clientName/);
    assert.match(panel, /Platform conversions/);
    assert.match(panel, /Ad clicks/);
    assert.match(panel, /GA4 sessions/);
    assert.match(panel, /AI-generated \(DEMO\)/);
    assert.match(panel, /Confidence:/);
    assert.match(panel, /Approve \(DEMO\)/);
    assert.match(panel, /Reject \(DEMO\)/);
    assert.match(panel, /aria-label="Demo dashboard preview"/);
    assert.match(panel, /role="img"/);
    assert.match(panel, /<desc>/);
    assert.match(panel, /const showFinal = !hydrated \|\| shouldPauseMotion;/);
    assert.match(panel, /--dmp-primary-btn/);
  });

  it('uses WCAG AA-compliant --dmp-primary-btn on public white-text primary buttons', () => {
    const files = [
      'src/components/marketing/PublicHeader.tsx',
      'src/components/marketing/MobileStickyCtaBar.tsx',
      'src/components/marketing/PublicShell.tsx',
      'src/components/marketing/HomeHeroSection.tsx',
      'src/components/marketing/HeroProductPanel.tsx',
      'src/components/marketing/HomeTryItSection.tsx',
      'src/components/marketing/HomeSections.tsx',
    ];
    for (const file of files) {
      const content = readSrc(file);
      assert.doesNotMatch(
        content,
        /bg-\[var\(--dmp-primary\)\][^"'`]*text-white|bg-\[var\(--dmp-primary\)\]\s+hover:bg-\[var\(--dmp-primary-hover\)\]\s+text-white/,
        `${file} should use --dmp-primary-btn instead of --dmp-primary for white-text buttons`
      );
    }
  });

  it('makes zero network calls and zero Firebase/Recharts imports in Home hero & public shell modules', () => {
    const files = [
      'src/components/marketing/PublicShell.tsx',
      'src/components/marketing/PublicHeader.tsx',
      'src/components/marketing/PublicFooter.tsx',
      'src/components/marketing/MobileStickyCtaBar.tsx',
      'src/components/marketing/HomeHeroSection.tsx',
      'src/components/marketing/HeroProductPanel.tsx',
      'src/components/marketing/publicShellLogic.ts',
    ];
    for (const file of files) {
      const content = readSrc(file);
      assert.doesNotMatch(content, /\bfetch\s*\(|axios|firebase\/|from 'recharts'/i, `${file} must not perform network calls or import Firebase/Recharts`);
    }
  });
});
