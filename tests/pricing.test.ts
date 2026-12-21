import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  formatPlanPrice,
  getPlanPriceInr,
  getYearlySavingsPct,
  hasPlanAccess,
  PLAN_COMPARISON_ROWS,
  PLAN_ORDER,
  PLANS,
  TRIAL_DAYS,
} from '../src/config/plans';

const PRICING_PAGE_PATH = path.resolve(process.cwd(), 'src/pages/PricingPage.tsx');
const PLANS_CONFIG_PATH = path.resolve(process.cwd(), 'src/config/plans.ts');

describe('Central Plans Config (src/config/plans.ts)', () => {
  it('defines Free, Pro, and Pro Max with 15-day trial and placeholder notice', () => {
    const rawConfig = fs.readFileSync(PLANS_CONFIG_PATH, 'utf8');
    assert.match(rawConfig, /Replace placeholder prices before launch\./);
    assert.equal(TRIAL_DAYS, 15);
    assert.deepEqual(PLAN_ORDER, ['free', 'pro', 'promax']);
    assert.equal(PLANS.free.monthlyInr, 0);
    assert.equal(PLANS.free.yearlyInr, 0);
    assert.ok(PLANS.pro.monthlyInr > 0);
    assert.ok(PLANS.pro.yearlyInr > 0);
    assert.ok(PLANS.promax.monthlyInr > PLANS.pro.monthlyInr);
    assert.ok(PLANS.promax.yearlyInr > PLANS.pro.yearlyInr);
    assert.equal(PLANS.promax.badge, 'Most complete');
  });

  it('wires exact signup URLs and CTA labels for all three cards', () => {
    assert.equal(PLANS.free.ctaLabel, 'Start free trial');
    assert.equal(PLANS.free.signupUrl, '/signup?plan=free');
    assert.equal(PLANS.pro.ctaLabel, 'Choose Pro');
    assert.equal(PLANS.pro.signupUrl, '/signup?plan=pro');
    assert.equal(PLANS.promax.ctaLabel, 'Choose Pro Max');
    assert.equal(PLANS.promax.signupUrl, '/signup?plan=promax');
  });

  it('includes every required limit and feature row in PLAN_COMPARISON_ROWS', () => {
    const rowIds = PLAN_COMPARISON_ROWS.map((r) => r.id);
    for (const required of [
      'clients',
      'seats',
      'integrations',
      'syncFrequency',
      'aiUsage',
      'savedReports',
      'whiteLabel',
      'supportLevel',
    ]) {
      assert.ok(rowIds.includes(required), `Missing comparison row: ${required}`);
    }
  });

  it('calculates prices and yearly savings from config and gates expired access', () => {
    assert.equal(getPlanPriceInr(PLANS.pro, 'monthly'), PLANS.pro.monthlyInr);
    assert.equal(getPlanPriceInr(PLANS.pro, 'yearly'), PLANS.pro.yearlyInr);
    assert.ok(getYearlySavingsPct(PLANS.pro) > 0);
    assert.match(formatPlanPrice(PLANS.pro.monthlyInr, 'INR'), /₹/);
    assert.equal(hasPlanAccess('free', 'whiteLabel', 'trialing'), false);
    assert.equal(hasPlanAccess('pro', 'whiteLabel', 'active'), true);
    assert.equal(hasPlanAccess('promax', 'priorityBackfillSupport', 'active'), true);
    assert.equal(hasPlanAccess('promax', 'multiChannelAnalytics', 'expired'), false);
  });
});

describe('Pricing Page (/pricing) integration checks', () => {
  it('reads prices and signup links strictly from src/config/plans.ts', () => {
    const source = fs.readFileSync(PRICING_PAGE_PATH, 'utf8');
    assert.match(source, /from '\.\.\/config\/plans'/);
    assert.match(source, /to=\{plan\.signupUrl\}/);
    assert.match(source, /getPlanPriceInr\(plan, interval\)/);
    assert.match(source, /formatPlanPrice\(/);
    // Ensure no hardcoded INR plan prices inside PricingPage.tsx
    assert.doesNotMatch(source, /2,?999/);
    assert.doesNotMatch(source, /7,?999/);
  });

  it('includes required disclosures and avoids prohibited claims', () => {
    const source = fs.readFileSync(PRICING_PAGE_PATH, 'utf8');
    assert.match(source, /GST is added at checkout\./);
    assert.match(source, /Prices shown are placeholders\./);
    assert.match(source, /Draft – requires legal review/);
    assert.match(source, /15-day/);
    assert.doesNotMatch(source, /unlimited API/i);
    assert.doesNotMatch(source, /guaranteed results/i);
    assert.doesNotMatch(source, /Google approved/i);
    assert.doesNotMatch(source, /Meta approved/i);
  });

  it('includes 8 honest FAQ items, accessible table caption, signed-in plan state, and zero direct Firebase imports', () => {
    const source = fs.readFileSync(PRICING_PAGE_PATH, 'utf8');
    const faqMatches = source.match(/id:\s*'(trial-how|trial-expiry|upgrade-cancel|refund-draft|gst-calc|data-after-end|live-connectors|solo-or-company)'/g) ?? [];
    assert.equal(faqMatches.length, 8);
    assert.match(source, /<caption className="sr-only">/);
    assert.match(source, /Current plan/);
    assert.match(source, /Downgrade at period end/);
    assert.doesNotMatch(source, /firebase\//);
    assert.doesNotMatch(source, /bg-\[var\(--dmp-primary\)\][^"'`]*text-white/);
  });

  it('verifies WCAG 2.2 AA contrast on merged light/dark tokens and primary button fix', () => {
    const relLum = (hex: string) => {
      const c = hex.replace('#', '');
      const ch = [0, 2, 4].map((i) => {
        const s = parseInt(c.slice(i, i + 2), 16) / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
    };
    const contrast = (fg: string, bg: string) => {
      const l1 = relLum(fg);
      const l2 = relLum(bg);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };

    // Document why --dmp-primary-btn (#4F46E5) replaced #6366F1 on white-text buttons
    assert.ok(contrast('#FFFFFF', '#6366F1') < 4.5, 'Expected white on #6366F1 to fail AA normal text');
    assert.ok(contrast('#FFFFFF', '#4F46E5') >= 4.5, 'Expected white on #4F46E5 to pass AA normal text');

    // Light pairs
    assert.ok(contrast('#0F172A', '#F8FAFC') >= 4.5);
    assert.ok(contrast('#334155', '#FFFFFF') >= 4.5);
    assert.ok(contrast('#64748B', '#FFFFFF') >= 4.5);
    assert.ok(contrast('#15803D', '#ECFDF5') >= 4.5);
    assert.ok(contrast('#B45309', '#FFFBEB') >= 4.5);
    assert.ok(contrast('#B91C1C', '#FEF2F2') >= 4.5);
    assert.ok(contrast('#1D4ED8', '#EFF6FF') >= 4.5);

    // Dark pairs
    assert.ok(contrast('#F8FAFC', '#0B1120') >= 4.5);
    assert.ok(contrast('#CBD5E1', '#111827') >= 4.5);
    assert.ok(contrast('#94A3B8', '#111827') >= 4.5);
    assert.ok(contrast('#A5B4FC', '#111827') >= 4.5);
    assert.ok(contrast('#86EFAC', '#111827') >= 4.5);
    assert.ok(contrast('#FCD34D', '#111827') >= 4.5);
    assert.ok(contrast('#FCA5A5', '#111827') >= 4.5);
    assert.ok(contrast('#93C5FD', '#111827') >= 4.5);
  });
});
