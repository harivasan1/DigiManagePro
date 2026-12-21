import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  canRoleViewCosts,
  getMiniDemoSnapshot,
  getNextTabIndex,
  HOME_FAQS,
  HOW_IT_WORKS_STEPS,
  PRODUCT_TOUR_TABS,
} from '../src/components/marketing/homeSectionsData.ts';
import { FINAL_CTA_SECTION_ID, PUBLIC_NAV_ANCHORS, VIDEO_SECTION_ID } from '../src/components/marketing/publicShellLogic.ts';

describe('Stage 3 — Home Page Sections & Logic', () => {
  it('supports ARIA tablist keyboard navigation (ArrowRight, ArrowLeft, Home, End)', () => {
    const n = PRODUCT_TOUR_TABS.length;
    assert.equal(n, 5);
    assert.equal(getNextTabIndex(0, 'ArrowRight', n), 1);
    assert.equal(getNextTabIndex(4, 'ArrowRight', n), 0);
    assert.equal(getNextTabIndex(0, 'ArrowLeft', n), 4);
    assert.equal(getNextTabIndex(3, 'Home', n), 0);
    assert.equal(getNextTabIndex(1, 'End', n), 4);
    assert.equal(getNextTabIndex(2, 'Enter', n), 2);
  });

  it('matches actual rbac.json costs:view permission in mini demo', () => {
    assert.equal(canRoleViewCosts('Agency Owner'), true);
    assert.equal(canRoleViewCosts('Client Viewer'), true);
    assert.equal(canRoleViewCosts('Analyst'), false);

    const owner30 = getMiniDemoSnapshot('Agency Owner', '30d');
    const analyst30 = getMiniDemoSnapshot('Analyst', '30d');
    assert.notEqual(owner30.spendInr, null);
    assert.equal(analyst30.spendInr, null);
    assert.ok(analyst30.hiddenCostReason?.includes('costs:view'));
  });

  it('changes KPI values across date ranges and separates ad clicks from GA4 sessions', () => {
    const s7 = getMiniDemoSnapshot('Agency Owner', '7d');
    const s30 = getMiniDemoSnapshot('Agency Owner', '30d');
    const s90 = getMiniDemoSnapshot('Agency Owner', '90d');

    assert.ok((s7.spendInr ?? 0) < (s30.spendInr ?? 0));
    assert.ok((s30.spendInr ?? 0) < (s90.spendInr ?? 0));
    assert.notEqual(s30.adClicks, s30.ga4Sessions);
    assert.equal(s7.series.length, 7);
    assert.equal(s30.series.length, 12);
  });

  it('has at least 8 honest FAQ items with zero pricing numbers', () => {
    assert.ok(HOME_FAQS.length >= 8);
    for (const item of HOME_FAQS) {
      assert.doesNotMatch(item.answer, /₹|\$|2,999|7,999|29,990|79,990/);
      assert.ok(item.answer.length > 20);
    }
  });

  it('defines three How It Works steps and maps all nav anchor hashes to real section IDs', () => {
    assert.equal(HOW_IT_WORKS_STEPS.length, 3);
    const homeSource =
      fs.readFileSync('src/pages/HomeLandingPage.tsx', 'utf8') +
      fs.readFileSync('src/components/marketing/HomeSections.tsx', 'utf8') +
      fs.readFileSync('src/components/marketing/HomeProductTourSection.tsx', 'utf8') +
      fs.readFileSync('src/components/marketing/HomeTryItSection.tsx', 'utf8');

    for (const anchor of PUBLIC_NAV_ANCHORS) {
      if ('hash' in anchor) {
        assert.ok(
          homeSource.includes(`id="${anchor.hash}"`),
          `Missing section id="${anchor.hash}" for nav link ${anchor.label}`
        );
      }
    }
    assert.ok(homeSource.includes(`id={VIDEO_SECTION_ID}`) || homeSource.includes(VIDEO_SECTION_ID));
    assert.ok(homeSource.includes(`id={FINAL_CTA_SECTION_ID}`) || homeSource.includes(FINAL_CTA_SECTION_ID));
  });

  it('lists 5 honest connectors with exact statuses and provider approval note', () => {
    const dataSrc = fs.readFileSync('src/components/marketing/homeSectionsData.ts', 'utf8');
    const sectionsSrc = fs.readFileSync('src/components/marketing/HomeSections.tsx', 'utf8');
    const tourSrc = fs.readFileSync('src/components/marketing/HomeProductTourSection.tsx', 'utf8');
    for (const status of ["'Demo connector'", "'Planned'", "'Approval required'"]) {
      assert.ok(dataSrc.includes(status), `Missing connector status ${status}`);
    }
    for (const name of ['Google Ads', 'Meta Ads', 'Google Analytics 4', 'Search Console', 'Google Business Profile']) {
      assert.ok(dataSrc.includes(`name: '${name}'`), `Missing connector ${name}`);
    }
    assert.match(sectionsSrc, /Live connections depend on each provider(?:'|&apos;|’)s approval\./);
    assert.ok(tourSrc.includes('Demo Retail Co.'));
    assert.doesNotMatch(tourSrc, /Kaveri Botanics/);
  });

  it('keeps Home sections free of live fetch/Firebase/Recharts calls', () => {
    const files = [
      'src/pages/HomeLandingPage.tsx',
      'src/components/marketing/HomeSections.tsx',
      'src/components/marketing/HomeProductTourSection.tsx',
      'src/components/marketing/HomeTryItSection.tsx',
      'src/components/marketing/homeSectionsData.ts',
    ];
    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      assert.doesNotMatch(content, /\bfetch\(/, `${file} must not call fetch()`);
      assert.doesNotMatch(content, /firebase\/firestore/, `${file} must not import Firestore`);
      assert.doesNotMatch(content, /from 'recharts'/, `${file} must not import Recharts`);
    }
  });
});
