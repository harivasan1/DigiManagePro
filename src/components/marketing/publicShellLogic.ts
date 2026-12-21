export const MAIN_CONTENT_ID = 'main';
export const HERO_SECTION_ID = 'hero';
export const VIDEO_SECTION_ID = 'product-video';
export const FINAL_CTA_SECTION_ID = 'final-cta';
export const HEADER_COMPACT_SCROLL_PX = 24;

export const HERO_DEMO_METRICS = {
  clientName: 'Demo Retail Co.',
  spendInr: 318000,
  spendFormatted: '₹3,18,000',
  ga4Sessions: 48920,
  ga4SessionsFormatted: '48,920',
  adClicks: 18420,
  adClicksFormatted: '18,420',
  crmLeads: 142,
  crmLeadsFormatted: '142',
  platformConversions: 176,
  platformConversionsFormatted: '176',
  googleSharePct: 58,
  googleSpendFormatted: '₹1,84,200',
  metaSharePct: 42,
  metaSpendFormatted: '₹1,33,800',
  deltaLabel: '+12.4% vs previous 30d',
  dateRangeLabel: 'Last 30 days · IST · INR',
  updatedLabel: 'Sample snapshot (DEMO)',
  sparklinePoints: [18, 22, 20, 27, 25, 31, 34, 33, 39, 42, 40, 47],
  adClicksPoints: [11, 14, 13, 16, 15, 19, 18, 21, 20, 23, 22, 25],
  aiConfidence: 'Medium' as const,
  aiConfidenceReason: 'DEMO fixture uses simulated 30-day pacing with typical attribution lag.',
} as const;

export const PUBLIC_NAV_ANCHORS = [
  { label: 'Features', href: '/#features', hash: 'features' },
  { label: 'How it works', href: '/#how-it-works', hash: 'how-it-works' },
  { label: 'Product tour', href: '/#product-tour', hash: 'product-tour' },
  { label: 'Pricing', to: '/pricing' },
  { label: 'FAQ', href: '/#faq', hash: 'faq' },
] as const;

/**
 * Determines whether the sticky public header should render in compact state.
 */
export function shouldHeaderCompact(scrollY: number): boolean {
  return Number.isFinite(scrollY) && scrollY > HEADER_COMPACT_SCROLL_PX;
}

export interface MobileCtaVisibilityInput {
  heroInView: boolean;
  finalCtaInView: boolean;
  footerInView: boolean;
  inputFocused: boolean;
  menuOpen?: boolean;
}

/**
 * Shows the mobile sticky bottom CTA bar only after the hero scrolls out of view,
 * hiding it near the final CTA band, footer, while typing in a form field, or when the mobile menu is open.
 */
export function shouldShowMobileCta(input: MobileCtaVisibilityInput): boolean {
  if (input.heroInView) return false;
  if (input.finalCtaInView) return false;
  if (input.footerInView) return false;
  if (input.inputFocused) return false;
  if (input.menuOpen) return false;
  return true;
}

/**
 * Returns true if the active element is an editable form control where a mobile on-screen keyboard may appear.
 */
export function isEditableElement(tagName?: string | null, isContentEditable?: boolean): boolean {
  if (isContentEditable) return true;
  if (!tagName) return false;
  const tag = tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select';
}

/**
 * Formats an Indian Rupee integer cleanly without runtime Intl locale surprises in SSR/tests.
 */
export function formatDemoInr(amount: number): string {
  const rounded = Math.round(amount);
  const s = String(Math.abs(rounded));
  const last3 = s.slice(-3);
  const rest = s.slice(0, -3);
  const grouped = rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${last3}` : last3;
  return `${rounded < 0 ? '-' : ''}₹${grouped}`;
}

export function formatDemoInteger(amount: number): string {
  return Math.round(amount).toLocaleString('en-IN');
}

/**
 * Builds an inline SVG polyline path string for the Hero mini trend chart.
 */
export function buildSvgLinePoints(values: readonly number[], width: number, height: number, pad = 6): string {
  if (values.length < 2) return '';
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  return values
    .map((val, idx) => {
      const x = (idx / (values.length - 1)) * (width - pad * 2) + pad;
      const y = height - pad - ((val - min) / span) * (height - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}
