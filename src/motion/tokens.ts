/**
 * DigiManagePro Motion System Tokens
 *
 * Principles:
 * - Animate only compositor properties (transform, opacity; clip-path/filter sparingly).
 * - Never animate width, height, top, left, margin, or box-shadow blur on scroll.
 * - Keep routine feedback fast (150–200ms) and hero choreography <= 600ms total.
 */
export const MOTION_DURATION = {
  fast: 150,
  base: 200,
  slow: 300,
  hero: 600,
} as const;

export const MOTION_EASING = {
  standard: 'cubic-bezier(0.2, 0, 0, 1)',
  out: 'cubic-bezier(0.16, 1, 0.3, 1)',
  inOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
} as const;

export const MOTION_STAGGER = {
  tight: 60,
  default: 70,
  relaxed: 80,
} as const;

export const MOTION_DISTANCE = {
  sm: 8,
  md: 16,
  lg: 24,
} as const;

export type MotionDistanceKey = keyof typeof MOTION_DISTANCE;

export const MOTION_STORAGE_KEY = 'dmp_motion_paused_v1';
