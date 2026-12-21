export const SITE_NAME = 'DigiManagePro';

// Placeholder site URL — override via VITE_SITE_URL in production environment
const rawSiteUrl =
  typeof import.meta !== 'undefined' && import.meta.env?.VITE_SITE_URL
    ? String(import.meta.env.VITE_SITE_URL)
    : typeof process !== 'undefined' && process.env?.VITE_SITE_URL
      ? String(process.env.VITE_SITE_URL)
      : 'https://example.com';

export const SITE_URL = rawSiteUrl.replace(/\/+$/, '');
export const DEFAULT_OG_IMAGE_PATH = '/og-default.svg';
export const DEFAULT_ROBOTS_INDEX = 'index,follow';
export const DEFAULT_ROBOTS_NOINDEX = 'noindex,nofollow';

export interface SeoEntry {
  path: string;
  title: string;
  description: string;
  robots: string;
  ogType?: 'website' | 'article';
  includeInSitemap: boolean;
  changefreq?: 'weekly' | 'monthly' | 'yearly';
  priority?: string;
}

/**
 * Exactly 10 indexable public pages — single source of truth for both
 * runtime <Seo /> tags and build-time sitemap.xml generation.
 */
export const PUBLIC_SEO_PAGES: Record<string, SeoEntry> = {
  '/': {
    path: '/',
    title: 'DigiManagePro — Multi-Client Marketing Workspace',
    description:
      'See every client’s ad spend, GA4 sessions, CRM leads, approvals, and reports in one calm workspace with role-based access and honest metrics.',
    robots: DEFAULT_ROBOTS_INDEX,
    ogType: 'website',
    includeInSitemap: true,
    changefreq: 'weekly',
    priority: '1.0',
  },
  '/features': {
    path: '/features',
    title: 'Features — DigiManagePro Marketing Workspace',
    description:
      'Explore DigiManagePro capabilities across analytics, Lead CRM, content review, approval-gated automation, DEMO AI Copilot, and 10-role governance.',
    robots: DEFAULT_ROBOTS_INDEX,
    ogType: 'website',
    includeInSitemap: true,
    changefreq: 'weekly',
    priority: '0.9',
  },
  '/pricing': {
    path: '/pricing',
    title: 'Pricing — DigiManagePro Plans & Free Trial',
    description:
      'Compare the 15-day Free trial, Pro, and Pro Max plans for agencies, companies, and solo marketers. Placeholder prices shown; GST is added at checkout.',
    robots: DEFAULT_ROBOTS_INDEX,
    ogType: 'website',
    includeInSitemap: true,
    changefreq: 'weekly',
    priority: '0.9',
  },
  '/about': {
    path: '/about',
    title: 'About — DigiManagePro',
    description:
      'Learn why DigiManagePro exists: helping agencies, companies, and solo marketers replace spreadsheet clutter with honest, role-safe reporting.',
    robots: DEFAULT_ROBOTS_INDEX,
    ogType: 'website',
    includeInSitemap: true,
    changefreq: 'monthly',
    priority: '0.7',
  },
  '/contact': {
    path: '/contact',
    title: 'Contact — DigiManagePro',
    description:
      'Send a question about DigiManagePro workspaces, pricing, onboarding, or roles. Our team typically replies within 1–2 business days.',
    robots: DEFAULT_ROBOTS_INDEX,
    ogType: 'website',
    includeInSitemap: true,
    changefreq: 'monthly',
    priority: '0.7',
  },
  '/faq': {
    path: '/faq',
    title: 'FAQ — DigiManagePro Questions & Answers',
    description:
      'Honest answers about the 15-day trial, workspace data isolation, DEMO integrations, AI Copilot approval safeguards, and account roles.',
    robots: DEFAULT_ROBOTS_INDEX,
    ogType: 'website',
    includeInSitemap: true,
    changefreq: 'monthly',
    priority: '0.8',
  },
  '/privacy': {
    path: '/privacy',
    title: 'Privacy Policy (Draft) — DigiManagePro',
    description:
      'Draft Privacy Policy covering workspace data minimization, cookie-free Vercel Web Analytics, audit logs, and DPDP/GDPR review status.',
    robots: DEFAULT_ROBOTS_INDEX,
    ogType: 'article',
    includeInSitemap: true,
    changefreq: 'monthly',
    priority: '0.4',
  },
  '/terms': {
    path: '/terms',
    title: 'Terms of Service (Draft) — DigiManagePro',
    description:
      'Draft Terms of Service for DigiManagePro preview workspaces, acceptable use, trial behavior, and liability placeholders pending legal review.',
    robots: DEFAULT_ROBOTS_INDEX,
    ogType: 'article',
    includeInSitemap: true,
    changefreq: 'monthly',
    priority: '0.4',
  },
  '/refund-policy': {
    path: '/refund-policy',
    title: 'Refund Policy (Draft) — DigiManagePro',
    description:
      'Draft Refund and Cancellation Policy explaining trial expiry, period-end cancellation, and placeholder refund terms pending legal review.',
    robots: DEFAULT_ROBOTS_INDEX,
    ogType: 'article',
    includeInSitemap: true,
    changefreq: 'monthly',
    priority: '0.4',
  },
  '/cookies': {
    path: '/cookies',
    title: 'Cookie Notice (Draft) — DigiManagePro',
    description:
      'Draft Cookie Notice explaining cookie-free Vercel Web Analytics and essential browser storage used for sessions and interface preferences.',
    robots: DEFAULT_ROBOTS_INDEX,
    ogType: 'article',
    includeInSitemap: true,
    changefreq: 'monthly',
    priority: '0.4',
  },
};

export const NOINDEX_SEO_PAGES: Record<string, SeoEntry> = {
  '/login': {
    path: '/login',
    title: 'Sign In — DigiManagePro',
    description: 'Sign in to your DigiManagePro workspace.',
    robots: DEFAULT_ROBOTS_NOINDEX,
    includeInSitemap: false,
  },
  '/signup': {
    path: '/signup',
    title: 'Create Account — DigiManagePro',
    description: 'Create a DigiManagePro account and start your 15-day free trial.',
    robots: DEFAULT_ROBOTS_NOINDEX,
    includeInSitemap: false,
  },
  '/forgot-password': {
    path: '/forgot-password',
    title: 'Reset Password — DigiManagePro',
    description: 'Request a password reset link for your DigiManagePro account.',
    robots: DEFAULT_ROBOTS_NOINDEX,
    includeInSitemap: false,
  },
  '/verify-email': {
    path: '/verify-email',
    title: 'Verify Email — DigiManagePro',
    description: 'Verify your email address to access your DigiManagePro workspace.',
    robots: DEFAULT_ROBOTS_NOINDEX,
    includeInSitemap: false,
  },
  '/accept-invite': {
    path: '/accept-invite',
    title: 'Accept Invitation — DigiManagePro',
    description: 'Accept an invitation to join a DigiManagePro organization.',
    robots: DEFAULT_ROBOTS_NOINDEX,
    includeInSitemap: false,
  },
  '/setup-account': {
    path: '/setup-account',
    title: 'Account Setup — DigiManagePro',
    description: 'Choose Company or Solo setup for your DigiManagePro workspace.',
    robots: DEFAULT_ROBOTS_NOINDEX,
    includeInSitemap: false,
  },
  '/onboarding': {
    path: '/onboarding',
    title: 'Workspace Onboarding — DigiManagePro',
    description: 'Configure your initial DigiManagePro workspace settings.',
    robots: DEFAULT_ROBOTS_NOINDEX,
    includeInSitemap: false,
  },
  '/billing': {
    path: '/billing',
    title: 'Billing — DigiManagePro',
    description: 'Manage your DigiManagePro plan, trial status, and invoices.',
    robots: DEFAULT_ROBOTS_NOINDEX,
    includeInSitemap: false,
  },
  '/settings': {
    path: '/settings',
    title: 'Settings & Privacy — DigiManagePro',
    description: 'Manage workspace settings, roles, and privacy requests.',
    robots: DEFAULT_ROBOTS_NOINDEX,
    includeInSitemap: false,
  },
  '/admin': {
    path: '/admin',
    title: 'Main Admin — DigiManagePro',
    description: 'Manage all clients, inquiries, notices, and workspace activities.',
    robots: DEFAULT_ROBOTS_NOINDEX,
    includeInSitemap: false,
  },
  '/offline': {
    path: '/offline',
    title: 'Offline — DigiManagePro',
    description: 'You are currently offline.',
    robots: DEFAULT_ROBOTS_NOINDEX,
    includeInSitemap: false,
  },
  '/403': {
    path: '/403',
    title: 'Access Denied — DigiManagePro',
    description: 'You do not have permission to view this page.',
    robots: DEFAULT_ROBOTS_NOINDEX,
    includeInSitemap: false,
  },
  '/404': {
    path: '/404',
    title: 'Page Not Found — DigiManagePro',
    description: 'The requested page could not be found.',
    robots: DEFAULT_ROBOTS_NOINDEX,
    includeInSitemap: false,
  },
  '/maintenance': {
    path: '/maintenance',
    title: 'Maintenance — DigiManagePro',
    description: 'DigiManagePro is temporarily undergoing scheduled maintenance.',
    robots: DEFAULT_ROBOTS_NOINDEX,
    includeInSitemap: false,
  },
};

export function getIndexablePaths(): string[] {
  return Object.values(PUBLIC_SEO_PAGES)
    .filter((entry) => entry.includeInSitemap)
    .map((entry) => entry.path);
}

/**
 * Normalizes a route path to its absolute canonical URL with query strings and hashes stripped.
 * Treats /home as canonical to /.
 */
export function getCanonicalUrl(path: string, baseUrl: string = SITE_URL): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const pathOnly = path.split('?')[0]?.split('#')[0] ?? '/';
  if (pathOnly === '' || pathOnly === '/' || pathOnly === '/home') {
    return `${cleanBase}/`;
  }
  const normalized = pathOnly.startsWith('/') ? pathOnly : `/${pathOnly}`;
  return `${cleanBase}${normalized.replace(/\/+$/, '')}`;
}

export function getSeoForPath(path: string): SeoEntry {
  const pathOnly = (path.split('?')[0]?.split('#')[0] ?? '/').replace(/\/+$/, '') || '/';
  const canonicalPath = pathOnly === '/home' ? '/' : pathOnly;
  if (PUBLIC_SEO_PAGES[canonicalPath]) return PUBLIC_SEO_PAGES[canonicalPath];
  if (NOINDEX_SEO_PAGES[canonicalPath]) return NOINDEX_SEO_PAGES[canonicalPath];
  return {
    path: canonicalPath,
    title: `${SITE_NAME} — Workspace`,
    description: 'DigiManagePro marketing management workspace.',
    robots: DEFAULT_ROBOTS_NOINDEX,
    includeInSitemap: false,
  };
}

export function buildOrganizationJsonLd(baseUrl: string = SITE_URL): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: `${baseUrl.replace(/\/+$/, '')}/`,
    logo: `${baseUrl.replace(/\/+$/, '')}${DEFAULT_OG_IMAGE_PATH}`,
  };
}

export function buildWebSiteJsonLd(baseUrl: string = SITE_URL): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: `${baseUrl.replace(/\/+$/, '')}/`,
  };
}

export function buildSoftwareAppJsonLd(baseUrl: string = SITE_URL): Record<string, unknown> {
  // Placeholder pricing active: intentionally omit Offer / price fields
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: SITE_NAME,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    url: `${baseUrl.replace(/\/+$/, '')}/`,
    description: PUBLIC_SEO_PAGES['/'].description,
  };
}

export function buildFaqJsonLd(
  items: Array<{ question: string; answer: string }>
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>,
  baseUrl: string = SITE_URL
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: getCanonicalUrl(item.path, baseUrl),
    })),
  };
}
