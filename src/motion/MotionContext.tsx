import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { MOTION_STORAGE_KEY } from './tokens';

interface MotionContextValue {
  /** True when client React has hydrated (enables .js-motion progressive enhancement). */
  hydrated: boolean;
  /** True when the user's OS prefers reduced motion. */
  reducedMotion: boolean;
  /** True when user explicitly clicked Pause on page animations/autoplay. */
  paused: boolean;
  /** Effective flag: true when continuous/autoplay motion should not run. */
  shouldPauseMotion: boolean;
  setPaused: (next: boolean) => void;
  togglePaused: () => void;
}

const MotionContext = createContext<MotionContextValue | null>(null);

function readStoredPaused(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(MOTION_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function MotionProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [paused, setPausedState] = useState<boolean>(() => readStoredPaused());
  const [reducedMotion, setReducedMotion] = useState(false);

  // Add .js-motion ONLY after hydration so prerendered HTML / no-JS always renders fully visible
  useEffect(() => {
    setHydrated(true);
    document.documentElement.classList.add('js-motion');
    return () => {
      document.documentElement.classList.remove('js-motion');
    };
  }, []);

  // Track OS prefers-reduced-motion live
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const shouldPauseMotion = paused || reducedMotion;

  useEffect(() => {
    document.documentElement.setAttribute('data-motion', shouldPauseMotion ? 'paused' : 'active');
  }, [shouldPauseMotion]);

  const setPaused = useCallback((next: boolean) => {
    setPausedState(next);
    try {
      window.localStorage.setItem(MOTION_STORAGE_KEY, String(next));
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const togglePaused = useCallback(() => {
    setPaused(!paused);
  }, [paused, setPaused]);

  return (
    <MotionContext.Provider
      value={{
        hydrated,
        reducedMotion,
        paused,
        shouldPauseMotion,
        setPaused,
        togglePaused,
      }}
    >
      {children}
    </MotionContext.Provider>
  );
}

export function useMotion(): MotionContextValue {
  const ctx = useContext(MotionContext);
  if (!ctx) {
    return {
      hydrated: false,
      reducedMotion: false,
      paused: false,
      shouldPauseMotion: false,
      setPaused: () => undefined,
      togglePaused: () => undefined,
    };
  }
  return ctx;
}
