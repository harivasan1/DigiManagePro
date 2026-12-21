import fs from 'node:fs';
import path from 'node:path';
import { getCanonicalUrl, getIndexablePaths, PUBLIC_SEO_PAGES } from '../src/config/seo.ts';

const siteUrl = (process.env.VITE_SITE_URL || 'https://example.com').replace(/\/+$/, '');
const today = new Date().toISOString().slice(0, 10);
const outDir = path.resolve(process.cwd(), 'dist');

if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

const paths = getIndexablePaths();

const urlEntries = paths
  .map((p) => {
    const entry = PUBLIC_SEO_PAGES[p];
    const loc = getCanonicalUrl(p, siteUrl);
    return [
      '  <url>',
      `    <loc>${loc}</loc>`,
      `    <lastmod>${today}</lastmod>`,
      entry?.changefreq ? `    <changefreq>${entry.changefreq}</changefreq>` : '',
      entry?.priority ? `    <priority>${entry.priority}</priority>` : '',
      '  </url>',
    ]
      .filter(Boolean)
      .join('\n');
  })
  .join('\n');

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlEntries}
</urlset>
`;

const robotsTxt = `User-agent: *
Allow: /
Disallow: /login
Disallow: /signup
Disallow: /forgot-password
Disallow: /verify-email
Disallow: /accept-invite
Disallow: /setup-account
Disallow: /onboarding
Disallow: /billing
Disallow: /settings
Disallow: /clients
Disallow: /campaigns
Disallow: /analytics
Disallow: /integrations
Disallow: /leads
Disallow: /content
Disallow: /ai-copilot
Disallow: /approvals
Disallow: /automation
Disallow: /reports
Disallow: /team-roles
Disallow: /admin
Disallow: /design-system
Disallow: /modules

Sitemap: ${siteUrl}/sitemap.xml
`;

fs.writeFileSync(path.join(outDir, 'sitemap.xml'), sitemapXml, 'utf8');
fs.writeFileSync(path.join(outDir, 'robots.txt'), robotsTxt, 'utf8');
console.log(`Generated sitemap.xml (${paths.length} URLs) and robots.txt for ${siteUrl}`);
