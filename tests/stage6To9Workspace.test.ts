import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  buildCsvDocument,
  escapeCsvCell,
  filterClientsByQuery,
  filterNavByQuery,
  maskEmail,
  maskPhone,
} from '../src/utils/workspaceShortcuts';
import {
  loadCopilotFeedback,
  saveCopilotFeedback,
} from '../src/services/stage4Service';
import { PLANS } from '../src/config/plans';

function srgbToLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = srgbToLuminance(fg);
  const l2 = srgbToLuminance(bg);
  const light = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return Math.round(((light + 0.05) / (dark + 0.05)) * 100) / 100;
}

describe('Stage 6-9 workspace utilities & governance', () => {
  it('escapes CSV cells safely and builds RFC-4180 documents', () => {
    assert.equal(escapeCsvCell('plain'), 'plain');
    assert.equal(escapeCsvCell('hello, "world"'), '"hello, ""world"""');
    const doc = buildCsvDocument(['Name', 'Note'], [['Kaveri, Ltd', 'ok']]);
    assert.equal(doc, 'Name,Note\n"Kaveri, Ltd",ok');
  });

  it('masks email and phone PII for read-only roles', () => {
    assert.equal(maskEmail('ananya.sharma@example.com'), 'an•••••@example.com');
    assert.equal(maskEmail('invalid'), '•••');
    assert.match(maskPhone('+91 98765 43210'), /••••••3210$/);
  });

  it('filters command palette navigation and clients accurately', () => {
    const nav = [
      { id: 'overview', label: 'Overview', path: '/', group: 'Core' },
      { id: 'billing', label: 'Billing & Plan', path: '/billing', group: 'Operations' },
    ];
    assert.equal(filterNavByQuery(nav, 'bill').length, 1);
    assert.equal(filterNavByQuery(nav, 'bill')[0]?.id, 'billing');

    const clients = [
      { id: 'c1', name: 'Kaveri Botanics', industry: 'D2C Skincare', currency: 'INR' },
      { id: 'c2', name: 'Deccan Fit Studio', industry: 'Fitness', currency: 'USD' },
    ];
    assert.equal(filterClientsByQuery(clients, 'skincare').length, 1);
    assert.equal(filterClientsByQuery(clients, 'kaveri')[0]?.id, 'c1');
  });

  it('meets WCAG 2.2 AA contrast (>= 4.5:1) for light and dark semantic text tokens', () => {
    const pairs: Array<[string, string, string]> = [
      ['Light heading on surface', '#0F172A', '#FFFFFF'],
      ['Light body on surface', '#334155', '#FFFFFF'],
      ['Light muted on surface', '#64748B', '#FFFFFF'],
      ['Light heading on bg', '#0F172A', '#F8FAFC'],
      ['Light primary text on primary soft', '#4338CA', '#EEF2FF'],
      ['Light accent text on accent soft', '#0F766E', '#F0FDFA'],
      ['Dark heading on surface', '#F8FAFC', '#111827'],
      ['Dark body on surface', '#CBD5E1', '#111827'],
      ['Dark muted on surface', '#94A3B8', '#111827'],
      ['Dark heading on bg', '#F8FAFC', '#0B1120'],
      ['Dark body on bg', '#CBD5E1', '#0B1120'],
      ['Dark primary text on surface', '#A5B4FC', '#111827'],
      ['Dark accent text on surface', '#5EEAD4', '#111827'],
    ];

    for (const [label, fg, bg] of pairs) {
      const ratio = contrastRatio(fg, bg);
      assert.ok(ratio >= 4.5, `${label} (${fg} on ${bg}) contrast ${ratio}:1 is below 4.5:1`);
    }
  });

  it('keeps Copilot feedback helper resilient without window.localStorage in Node', () => {
    const next = saveCopilotFeedback('ins_test', 'up');
    assert.equal(typeof next, 'object');
    assert.equal(typeof loadCopilotFeedback(), 'object');
  });

  it('keeps PLANS central config intact with free/pro/promax limits', () => {
    assert.ok(PLANS.free.limits.seats > 0);
    assert.ok(PLANS.pro.limits.clients > PLANS.free.limits.clients);
    assert.ok(PLANS.promax.limits.seats > PLANS.pro.limits.seats);
  });

  it('contains a valid performance budget config and no unverified claim phrases in Stage 6-9 pages', () => {
    const budgetPath = path.join(process.cwd(), 'scripts', 'perf-budget.config.json');
    const budget = JSON.parse(fs.readFileSync(budgetPath, 'utf8')) as {
      entryJsMaxKb: number;
      largestLazyChunkMaxKb: number;
      totalCssMaxKb: number;
    };
    assert.ok(budget.entryJsMaxKb > 0);
    assert.ok(budget.largestLazyChunkMaxKb > 0);
    assert.ok(budget.totalCssMaxKb > 0);

    const pagesToCheck = [
      'src/pages/OverviewPage.tsx',
      'src/pages/CampaignsPage.tsx',
      'src/pages/AnalyticsPage.tsx',
      'src/pages/IntegrationsPage.tsx',
      'src/pages/LeadsCrmPage.tsx',
      'src/pages/ContentCalendarPage.tsx',
      'src/pages/AiCopilotPage.tsx',
      'src/pages/ApprovalsInboxPage.tsx',
      'src/pages/AutomationPage.tsx',
      'src/pages/ReportsLibraryPage.tsx',
      'src/pages/BillingPage.tsx',
      'src/pages/TeamRolesPage.tsx',
      'src/pages/SettingsPrivacyPage.tsx',
    ];
    const forbidden = [/SOC\s*2\s*certified/i, /ISO\s*27001\s*certified/i, /99\.99%\s*uptime/i, /Meta\s*Official\s*Partner/i];

    for (const rel of pagesToCheck) {
      const content = fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
      for (const re of forbidden) {
        assert.ok(!re.test(content), `Forbidden unverified claim matching ${re} found in ${rel}`);
      }
    }
  });
});
