import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

export type ThemeMode = 'light' | 'dark';
export type ThemePreference = 'light' | 'dark' | 'system';

export const THEME_STORAGE_KEY = 'dmp_theme_v1';
export const DENSITY_STORAGE_KEY = 'dmp_density_v1';

export type DensityMode = 'comfortable' | 'compact';

interface ThemeContextValue {
  /** Resolved active visual theme ('light' | 'dark'). */
  theme: ThemeMode;
  /** User preference ('light' | 'dark' | 'system'), defaults to 'system'. */
  preference: ThemePreference;
  /** Set resolved theme directly (sets preference to 'light' or 'dark'). */
  setTheme: (next: ThemeMode) => void;
  /** Set explicit preference ('light' | 'dark' | 'system'). */
  setPreference: (next: ThemePreference) => void;
  /** Toggle between light and dark. */
  toggleTheme: () => void;
  /** Table/layout density preference. */
  density: DensityMode;
  setDensity: (next: DensityMode) => void;
  /** User reduced motion override. */
  reducedMotionOverride: boolean;
  setReducedMotionOverride: (next: boolean) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getSystemTheme(): ThemeMode {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function resolveThemePreference(pref: ThemePreference): ThemeMode {
  return pref === 'system' ? getSystemTheme() : pref;
}

function readInitialPreference(): ThemePreference {
  if (typeof window === 'undefined') return 'system';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'system';
}

function readInitialDensity(): DensityMode {
  if (typeof window === 'undefined') return 'comfortable';
  try {
    const saved = window.localStorage.getItem(DENSITY_STORAGE_KEY);
    if (saved === 'compact' || saved === 'comfortable') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'comfortable';
}

function applyThemeToRoot(resolved: ThemeMode) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-theme', resolved);
  root.classList.toggle('dark', resolved === 'dark');
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>(() => readInitialPreference());
  const [theme, setThemeState] = useState<ThemeMode>(() => resolveThemePreference(readInitialPreference()));
  const [density, setDensityState] = useState<DensityMode>(() => readInitialDensity());
  const [reducedMotionOverride, setReducedMotionOverrideState] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem('dmp_reduced_motion_v1') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const resolved = resolveThemePreference(preference);
    setThemeState(resolved);
    applyThemeToRoot(resolved);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, preference);
    } catch {
      // Ignore storage access errors
    }
  }, [preference]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-density', density);
    }
    try {
      window.localStorage.setItem(DENSITY_STORAGE_KEY, density);
    } catch {
      // ignore
    }
  }, [density]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-motion', reducedMotionOverride ? 'paused' : 'active');
    }
    try {
      window.localStorage.setItem('dmp_reduced_motion_v1', reducedMotionOverride ? '1' : '0');
    } catch {
      // ignore
    }
  }, [reducedMotionOverride]);

  // Listen to OS preference changes whenever preference is 'system'
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => {
      if (preference === 'system') {
        const next: ThemeMode = e.matches ? 'dark' : 'light';
        setThemeState(next);
        applyThemeToRoot(next);
      }
    };
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, [preference]);

  const setPreference = useCallback((next: ThemePreference) => setPreferenceState(next), []);
  const setTheme = useCallback((next: ThemeMode) => setPreferenceState(next), []);
  const toggleTheme = useCallback(
    () => setPreferenceState((prev) => (resolveThemePreference(prev) === 'light' ? 'dark' : 'light')),
    []
  );
  const setDensity = useCallback((next: DensityMode) => setDensityState(next), []);
  const setReducedMotionOverride = useCallback((next: boolean) => setReducedMotionOverrideState(next), []);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        preference,
        setTheme,
        setPreference,
        toggleTheme,
        density,
        setDensity,
        reducedMotionOverride,
        setReducedMotionOverride,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return {
      theme: 'light',
      preference: 'system',
      setTheme: () => undefined,
      setPreference: () => undefined,
      toggleTheme: () => undefined,
      density: 'comfortable',
      setDensity: () => undefined,
      reducedMotionOverride: false,
      setReducedMotionOverride: () => undefined,
    };
  }
  return ctx;
}
