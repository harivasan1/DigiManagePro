import { useEffect } from 'react';
import {
  DEFAULT_OG_IMAGE_PATH,
  getCanonicalUrl,
  getSeoForPath,
  SITE_NAME,
  SITE_URL,
} from '../config/seo';

export interface SeoProps {
  /** Logical route path (e.g. '/', '/pricing', '/login'). */
  path: string;
  /** Optional title override. */
  title?: string;
  /** Optional meta description override. */
  description?: string;
  /** Optional robots override (defaults to config entry). */
  robots?: string;
  /** Optional structured data objects emitted as application/ld+json. */
  jsonLd?: Array<Record<string, unknown>>;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  let link = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

/**
 * Lightweight React 19 SEO head manager.
 * Updates document title, meta description, canonical URL (without query strings),
 * robots directive, Open Graph, Twitter cards, and validated JSON-LD scripts.
 */
export function Seo({ path, title, description, robots, jsonLd }: SeoProps) {
  const entry = getSeoForPath(path);
  const resolvedTitle = title ?? entry.title;
  const resolvedDescription = description ?? entry.description;
  const resolvedRobots = robots ?? entry.robots;
  const canonicalUrl = getCanonicalUrl(path);
  const ogImageUrl = `${SITE_URL}${DEFAULT_OG_IMAGE_PATH}`;
  const jsonLdSerialized = jsonLd && jsonLd.length > 0 ? JSON.stringify(jsonLd) : '';

  useEffect(() => {
    document.title = resolvedTitle;
    upsertMeta('name', 'description', resolvedDescription);
    upsertMeta('name', 'robots', resolvedRobots);
    upsertCanonical(canonicalUrl);

    upsertMeta('property', 'og:site_name', SITE_NAME);
    upsertMeta('property', 'og:title', resolvedTitle);
    upsertMeta('property', 'og:description', resolvedDescription);
    upsertMeta('property', 'og:type', entry.ogType ?? 'website');
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', ogImageUrl);

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', resolvedTitle);
    upsertMeta('name', 'twitter:description', resolvedDescription);
    upsertMeta('name', 'twitter:image', ogImageUrl);

    const scriptId = 'dmp-seo-jsonld';
    const existing = document.getElementById(scriptId);
    if (existing) existing.remove();

    if (jsonLdSerialized) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      script.textContent = jsonLdSerialized;
      document.head.appendChild(script);
    }

    return () => {
      const node = document.getElementById(scriptId);
      if (node) node.remove();
    };
  }, [
    resolvedTitle,
    resolvedDescription,
    resolvedRobots,
    canonicalUrl,
    ogImageUrl,
    entry.ogType,
    jsonLdSerialized,
  ]);

  return null;
}
