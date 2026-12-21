import { useEffect, useRef, useState, type RefObject } from 'react';
import { useMotion } from './MotionContext';
import { MOTION_DURATION } from './tokens';

interface InViewOptions {
  threshold?: number;
  rootMargin?: string;
}

/**
 * Observes an element once and flips isVisible to true when it enters the viewport.
 * Immediately returns true when reducedMotion or paused is active.
 */
export function useInViewOnce<T extends HTMLElement = HTMLDivElement>(
  options: InViewOptions = {}
): { ref: RefObject<T | null>; isVisible: boolean } {
  const { shouldPauseMotion, hydrated } = useMotion();
  const ref = useRef<T | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const threshold = options.threshold ?? 0.12;
  const rootMargin = options.rootMargin ?? '0px 0px -40px 0px';

  useEffect(() => {
    if (shouldPauseMotion) {
      setIsVisible(true);
      return;
    }
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setIsVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldPauseMotion, threshold, rootMargin]);

  return { ref, isVisible: !hydrated || shouldPauseMotion || isVisible };
}

/**
 * Tracks whether an element is currently visible in the viewport so continuous
 * loops or timers can pause automatically when scrolled offscreen.
 */
export function useInViewActive<T extends HTMLElement = HTMLDivElement>(
  options: InViewOptions = {}
): { ref: RefObject<T | null>; isActive: boolean } {
  const ref = useRef<T | null>(null);
  const [isActive, setIsActive] = useState(true);
  const threshold = options.threshold ?? 0.1;
  const rootMargin = options.rootMargin ?? '0px';

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setIsActive(entry.isIntersecting);
      },
      { threshold, rootMargin }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold, rootMargin]);

  return { ref, isActive };
}

/**
 * Animates a numeric value once from 0 (or initial) to target using requestAnimationFrame.
 * Immediately displays the final target value when reducedMotion or paused is active.
 */
export function useCountUp(
  target: number,
  options: { active?: boolean; durationMs?: number; decimals?: number } = {}
): number {
  const { shouldPauseMotion } = useMotion();
  const active = options.active ?? true;
  const durationMs = options.durationMs ?? MOTION_DURATION.hero;
  const decimals = options.decimals ?? 0;
  const [value, setValue] = useState<number>(() => (shouldPauseMotion ? target : 0));
  const hasCompletedRef = useRef(false);

  useEffect(() => {
    if (shouldPauseMotion) {
      setValue(target);
      hasCompletedRef.current = true;
      return;
    }
    if (!active) return;

    // On subsequent target changes (e.g., interactive mini demo filter), settle quickly
    const startVal = hasCompletedRef.current ? value : 0;
    const duration = hasCompletedRef.current ? MOTION_DURATION.base : durationMs;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - t, 3);
      const next = startVal + (target - startVal) * eased;
      const factor = Math.pow(10, decimals);
      setValue(Math.round(next * factor) / factor);
      if (t < 1) {
        frameId = window.requestAnimationFrame(tick);
      } else {
        setValue(target);
        hasCompletedRef.current = true;
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, active, durationMs, decimals, shouldPauseMotion]);

  return shouldPauseMotion ? target : value;
}
