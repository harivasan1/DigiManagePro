import type { BeforeSendEvent } from '@vercel/analytics/react';

const SENSITIVE_PATHS = ['/verify-email', '/accept-invite', '/forgot-password', '/setup-account'];

const SENSITIVE_QUERY_KEYS = new Set([
  'email',
  'mail',
  'client',
  'clientid',
  'clientname',
  'org',
  'orgid',
  'uid',
  'userid',
  'inviteid',
  'invite',
  'token',
  'oobcode',
  'apikey',
  'code',
  'state',
  'session',
  'sessionid',
  'name',
  'phone',
]);

const ALLOWED_PLANS = new Set(['free', 'pro', 'promax']);

const EMAIL_SEGMENT_REGEX = /[^\s/]+@[^\s/]+\.[^\s/]+/;

function sanitizePathname(pathname: string): string {
  const segments = pathname.split('/').map((seg, idx, arr) => {
    if (!seg) return seg;
    const prev = arr[idx - 1]?.toLowerCase() ?? '';
    let decoded = seg;
    try {
      decoded = decodeURIComponent(seg);
    } catch {
      decoded = seg;
    }
    if (EMAIL_SEGMENT_REGEX.test(decoded)) return '[redacted]';
    if ((prev === 'clients' || prev === 'organizations' || prev === 'users' || prev === 'members') && seg !== '') {
      return '[id]';
    }
    return seg;
  });
  return segments.join('/') || '/';
}

/**
 * Strips query parameters, fragments, and dynamic resource IDs/emails so no PII
 * (emails, client names, IDs, or tokens) is ever sent to Vercel Web Analytics.
 */
export function sanitizeAnalyticsUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl, 'https://placeholder.local');
    const lowerPath = parsed.pathname.toLowerCase();

    // Never transmit events for token-bearing auth/invite routes
    if (SENSITIVE_PATHS.some((p) => lowerPath === p || lowerPath.startsWith(`${p}/`))) {
      return null;
    }

    // Drop any event carrying sensitive query parameters (e.g. OAuth/invite/reset tokens or client IDs)
    for (const [key, value] of parsed.searchParams.entries()) {
      const lowerKey = key.toLowerCase();
      if (SENSITIVE_QUERY_KEYS.has(lowerKey) && lowerKey !== 'client') {
        return null;
      }
      if (EMAIL_SEGMENT_REGEX.test(value)) {
        return null;
      }
    }

    // Keep only safe non-PII query parameters
    const safeParams = new URLSearchParams();
    const plan = parsed.searchParams.get('plan')?.trim().toLowerCase();
    if (plan && ALLOWED_PLANS.has(plan)) {
      safeParams.set('plan', plan);
    }

    const safePath = sanitizePathname(parsed.pathname);
    const search = safeParams.toString();
    return `${parsed.origin === 'https://placeholder.local' ? '' : parsed.origin}${safePath}${search ? `?${search}` : ''}`;
  } catch {
    return null;
  }
}

export function sanitizeAnalyticsEvent(event: BeforeSendEvent): BeforeSendEvent | null {
  const safeUrl = sanitizeAnalyticsUrl(event.url);
  if (!safeUrl) return null;
  return {
    ...event,
    url: safeUrl,
  };
}
