import type { PlanId } from '../config/plans';

export interface PasswordRuleResult {
  id: 'length' | 'letter' | 'number' | 'symbol';
  label: string;
  passed: boolean;
}

export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Too short' | 'Weak' | 'Fair' | 'Good' | 'Strong';
  rules: PasswordRuleResult[];
  meetsMinimum: boolean;
}

/**
 * Evaluates password strength client-side with an accessible checklist.
 * Firebase minimum is 6 chars; stronger choices earn higher scores.
 */
export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const hasLength = password.length >= 8;
  const hasMinLength = password.length >= 6;
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSymbol = /[^a-zA-Z0-9]/.test(password);

  const rules: PasswordRuleResult[] = [
    { id: 'length', label: 'At least 8 characters', passed: hasLength },
    { id: 'letter', label: 'Contains a letter', passed: hasLetter },
    { id: 'number', label: 'Contains a number', passed: hasNumber },
    { id: 'symbol', label: 'Contains a symbol (!@#…)', passed: hasSymbol },
  ];

  if (!password) {
    return { score: 0, label: 'Too short', rules, meetsMinimum: false };
  }

  const rawScore = rules.filter((r) => r.passed).length as 0 | 1 | 2 | 3 | 4;
  const labelMap: Record<0 | 1 | 2 | 3 | 4, PasswordStrengthResult['label']> = {
    0: 'Too short',
    1: 'Weak',
    2: 'Fair',
    3: 'Good',
    4: 'Strong',
  };

  return {
    score: rawScore,
    label: labelMap[rawScore],
    rules,
    meetsMinimum: hasMinLength,
  };
}

/**
 * Computes remaining cooldown seconds before allowing another verification email resend.
 */
export function getResendCooldownSeconds(
  lastSentAtMs: number | null,
  nowMs: number,
  cooldownSec = 60
): number {
  if (!lastSentAtMs || !Number.isFinite(lastSentAtMs)) return 0;
  const elapsedSec = Math.floor((nowMs - lastSentAtMs) / 1000);
  return Math.max(0, cooldownSec - elapsedSec);
}

/**
 * Sanitizes incoming ?plan= query values strictly to allowed plan IDs.
 */
export function sanitizePlanParam(raw: string | null | undefined): PlanId {
  const cleaned = (raw ?? '').trim().toLowerCase();
  if (cleaned === 'pro') return 'pro';
  if (cleaned === 'promax') return 'promax';
  return 'free';
}

/**
 * Computes onboarding completion percentage for dashboard/wizard checklists.
 */
export function getOnboardingPercentComplete(completedSteps: number, totalSteps: number): number {
  if (totalSteps <= 0) return 0;
  const clamped = Math.max(0, Math.min(completedSteps, totalSteps));
  return Math.round((clamped / totalSteps) * 100);
}
