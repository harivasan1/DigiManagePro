import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  evaluatePasswordStrength,
  getOnboardingPercentComplete,
  getResendCooldownSeconds,
  sanitizePlanParam,
} from '../src/utils/authHelpers.ts';
import { getSeoForPath } from '../src/config/seo.ts';

describe('Stage 5 — Auth Shell, Password Strength, Cooldown & Onboarding', () => {
  it('evaluates password strength rules accurately', () => {
    assert.equal(evaluatePasswordStrength('').score, 0);
    assert.equal(evaluatePasswordStrength('').meetsMinimum, false);
    assert.equal(evaluatePasswordStrength('abc123').meetsMinimum, true);

    const strong = evaluatePasswordStrength('Strong#2026');
    assert.equal(strong.score, 4);
    assert.equal(strong.label, 'Strong');
    assert.equal(strong.rules.every((r) => r.passed), true);

    const weak = evaluatePasswordStrength('abcdef');
    assert.equal(weak.score, 1);
    assert.equal(weak.label, 'Weak');
  });

  it('computes resend verification cooldown seconds cleanly', () => {
    const start = 1_000_000;
    assert.equal(getResendCooldownSeconds(null, start, 60), 0);
    assert.equal(getResendCooldownSeconds(start, start + 15_000, 60), 45);
    assert.equal(getResendCooldownSeconds(start, start + 60_000, 60), 0);
    assert.equal(getResendCooldownSeconds(start, start + 95_000, 60), 0);
  });

  it('sanitizes ?plan= values strictly to allowed plan IDs', () => {
    assert.equal(sanitizePlanParam('pro'), 'pro');
    assert.equal(sanitizePlanParam('PROMAX'), 'promax');
    assert.equal(sanitizePlanParam('enterprise'), 'free');
    assert.equal(sanitizePlanParam('<script>'), 'free');
    assert.equal(sanitizePlanParam(null), 'free');
  });

  it('computes bounded onboarding completion percentages', () => {
    assert.equal(getOnboardingPercentComplete(0, 4), 0);
    assert.equal(getOnboardingPercentComplete(1, 4), 25);
    assert.equal(getOnboardingPercentComplete(2, 4), 50);
    assert.equal(getOnboardingPercentComplete(4, 4), 100);
    assert.equal(getOnboardingPercentComplete(10, 4), 100);
  });

  it('marks all auth and onboarding routes noindex,nofollow and keeps AuthFlowPages free of Recharts', () => {
    for (const p of ['/login', '/signup', '/forgot-password', '/verify-email', '/accept-invite', '/setup-account', '/onboarding']) {
      assert.equal(getSeoForPath(p).robots, 'noindex,nofollow', `${p} must be noindex,nofollow`);
    }
    const authSrc = fs.readFileSync('src/pages/AuthFlowPages.tsx', 'utf8');
    assert.doesNotMatch(authSrc, /from 'recharts'/);
    assert.ok(authSrc.includes('autoComplete="username"'));
    assert.ok(authSrc.includes('autoComplete="current-password"'));
    assert.ok(authSrc.includes('autoComplete="new-password"'));
  });
});
