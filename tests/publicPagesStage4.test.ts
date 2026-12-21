import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  filterFaqItems,
  FULL_FAQ_ITEMS,
  recommendPlanForProfile,
  validateContactForm,
} from '../src/components/marketing/publicPagesData.ts';
import { PLAN_ORDER, PLANS, PLAN_COMPARISON_ROWS } from '../src/config/plans.ts';
import { getCanonicalUrl, getIndexablePaths, getSeoForPath, PUBLIC_SEO_PAGES } from '../src/config/seo.ts';

describe('Stage 4 — SEO, Public Pages & Validation', () => {
  it('lists exact 10 indexable public URLs with unique titles and descriptions', () => {
    const paths = getIndexablePaths();
    assert.equal(paths.length, 10);
    const titles = new Set<string>();
    const descriptions = new Set<string>();
    for (const p of paths) {
      const entry = PUBLIC_SEO_PAGES[p];
      assert.equal(entry.robots, 'index,follow');
      assert.ok(entry.title.length > 5 && entry.title.length <= 65, `Title length check failed for ${p}: ${entry.title}`);
      assert.ok(entry.description.length >= 90 && entry.description.length <= 170, `Desc length check failed for ${p}: ${entry.description.length}`);
      titles.add(entry.title);
      descriptions.add(entry.description);
    }
    assert.equal(titles.size, 10);
    assert.equal(descriptions.size, 10);
  });

  it('strips query strings from canonical URLs and marks /404, /403, /offline, /maintenance noindex', () => {
    assert.equal(getCanonicalUrl('/pricing?plan=pro#faq', 'https://digi.example'), 'https://digi.example/pricing');
    assert.equal(getCanonicalUrl('/home?ref=123', 'https://digi.example'), 'https://digi.example/');
    for (const path of ['/404', '/403', '/offline', '/maintenance', '/login', '/signup']) {
      assert.equal(getSeoForPath(path).robots, 'noindex,nofollow', `${path} must be noindex,nofollow`);
    }
  });

  it('keeps plan catalog complete and recommends valid plans in fit helper', () => {
    assert.deepEqual(PLAN_ORDER, ['free', 'pro', 'promax']);
    assert.equal(PLANS.promax.badge, 'Most complete');
    assert.ok(PLAN_COMPARISON_ROWS.length >= 12);
    assert.equal(recommendPlanForProfile('solo').planId, 'free');
    assert.equal(recommendPlanForProfile('small_agency').planId, 'pro');
    assert.equal(recommendPlanForProfile('larger_team').planId, 'promax');
  });

  it('validates contact form fields and catches honeypot spam', () => {
    const spam = validateContactForm({
      name: 'Bot',
      email: 'bot@example.com',
      message: 'Spam message content here',
      website: 'https://spam.example',
    });
    assert.equal(spam.isSpam, true);
    assert.equal(spam.valid, false);

    const invalid = validateContactForm({ name: 'A', email: 'not-an-email', message: 'short' });
    assert.equal(invalid.valid, false);
    assert.ok(invalid.errors.name);
    assert.ok(invalid.errors.email);
    assert.ok(invalid.errors.message);

    const valid = validateContactForm({
      name: 'Riya Patel',
      email: 'riya@agency.example',
      message: 'I would like to explore DigiManagePro for our agency.',
    });
    assert.equal(valid.valid, true);
    assert.equal(valid.isSpam, false);
  });

  it('filters FAQ items cleanly client-side', () => {
    const all = filterFaqItems(FULL_FAQ_ITEMS, '');
    assert.equal(all.length, FULL_FAQ_ITEMS.length);
    const trial = filterFaqItems(FULL_FAQ_ITEMS, 'trial');
    assert.ok(trial.length >= 2);
    const empty = filterFaqItems(FULL_FAQ_ITEMS, 'nonexistent-xyz-token');
    assert.equal(empty.length, 0);
  });

  it('marks all 4 legal docs as DRAFT – requires legal review and avoids price Offer JSON-LD on Pricing', () => {
    const legalSrc = fs.readFileSync('src/pages/LegalPage.tsx', 'utf8');
    assert.ok(legalSrc.includes('DRAFT – requires legal review'));
    assert.ok(legalSrc.includes('Vercel Web Analytics'));
    for (const key of ['privacy:', 'terms:', "'refund-policy':", 'cookies:']) {
      assert.ok(legalSrc.includes(key), `Missing legal doc ${key}`);
    }

    const pricingSrc = fs.readFileSync('src/pages/PricingPage.tsx', 'utf8');
    assert.doesNotMatch(pricingSrc, /'@type':\s*'Offer'|'@type':\s*'Product'/);
  });
});
