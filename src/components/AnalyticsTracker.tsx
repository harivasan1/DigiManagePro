import { useEffect, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { sanitizeAnalyticsEvent } from '../utils/analyticsPrivacy';

/**
 * Mounts Vercel Web Analytics once at the app root after the initial paint / idle
 * period so analytics never blocks rendering or impacts Core Web Vitals (LCP/FCP).
 */
export function AnalyticsTracker() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const activate = () => setReady(true);

    if (typeof window === 'undefined') return;
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(activate, { timeout: 2500 });
      return () => {
        if (typeof win.cancelIdleCallback === 'function') win.cancelIdleCallback(id);
      };
    }

    const timer = window.setTimeout(activate, 1200);
    return () => window.clearTimeout(timer);
  }, []);

  if (!ready) return null;
  return <Analytics beforeSend={sanitizeAnalyticsEvent} />;
}
