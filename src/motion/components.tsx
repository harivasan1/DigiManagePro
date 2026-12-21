import type { CSSProperties, ReactNode } from 'react';
import { Pause, Play } from 'lucide-react';
import { useMotion } from './MotionContext';
import { useInViewOnce } from './hooks';
import { MOTION_DISTANCE, type MotionDistanceKey } from './tokens';

export interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Stagger or entrance delay in ms (recommended 60–80ms steps). */
  delayMs?: number;
  /** Distance preset mapped to 8 / 16 / 24 px. */
  distance?: MotionDistanceKey;
  /** Render as a semantic element wrapper (default div). */
  as?: 'div' | 'section' | 'article';
}

/**
 * Progressive-enhancement viewport reveal wrapper.
 * - Content renders 100% visible in prerendered HTML and when JS is disabled.
 * - Hides and reveals only after hydration adds .js-motion on <html>.
 * - Animates only transform and opacity.
 */
export function Reveal({
  children,
  className = '',
  delayMs = 0,
  distance = 'md',
  as = 'div',
}: RevealProps) {
  const { ref, isVisible } = useInViewOnce<HTMLDivElement>();
  const style = {
    '--dmp-reveal-delay': `${delayMs}ms`,
    '--dmp-reveal-dist': `${MOTION_DISTANCE[distance]}px`,
  } as CSSProperties;

  const Tag = as;
  return (
    <Tag
      ref={ref as never}
      data-reveal={isVisible ? 'visible' : 'hidden'}
      style={style}
      className={`dmp-reveal ${className}`}
    >
      {children}
    </Tag>
  );
}

/**
 * Visible, keyboard-accessible Pause/Play toggle for autoplaying motion.
 * Persists user preference in localStorage across page reloads.
 */
export function MotionPauseToggle({
  className = '',
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const { paused, reducedMotion, togglePaused } = useMotion();
  const isStopped = paused || reducedMotion;

  return (
    <button
      type="button"
      onClick={togglePaused}
      disabled={reducedMotion}
      aria-pressed={isStopped}
      aria-label={
        reducedMotion
          ? 'Motion paused by system reduced motion preference'
          : paused
            ? 'Resume animations'
            : 'Pause animations'
      }
      title={
        reducedMotion
          ? 'Your device prefers reduced motion'
          : paused
            ? 'Resume page animations'
            : 'Pause page animations'
      }
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--dmp-border)] bg-[var(--dmp-surface)] text-[var(--dmp-text-body)] hover:bg-[var(--dmp-surface-muted)] text-xs font-medium transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap shrink-0 ${
        compact ? 'min-h-[36px] px-2.5' : 'min-h-[40px] px-3'
      } ${className}`}
    >
      {isStopped ? (
        <Play className="w-3.5 h-3.5 text-[var(--dmp-primary)]" aria-hidden="true" />
      ) : (
        <Pause className="w-3.5 h-3.5 text-[var(--dmp-text-muted)]" aria-hidden="true" />
      )}
      <span>{reducedMotion ? 'Reduced motion' : paused ? 'Play motion' : 'Pause motion'}</span>
    </button>
  );
}
