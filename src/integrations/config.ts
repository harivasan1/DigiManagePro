import type { CoreProviderId, ProviderError, ProviderErrorCode } from './types';

/**
 * Provider API versions & feature flags.
 *
 * IMPORTANT:
 * - Google Ads developer tokens were sunset on 9 Sep 2026. Access levels
 *   (Explorer, Basic, Standard) are now granted per Google Cloud project.
 * - Meta Marketing API v27.0 version prefix MUST appear in every request URL.
 * - All live flags default to `false` so dashboards stay strictly on DEMO data
 *   until provider approval and OAuth verification are completed.
 */
export const PROVIDER_API_VERSIONS: Record<CoreProviderId, string> = {
  google_ads: (import.meta.env?.VITE_GOOGLE_ADS_API_VERSION as string | undefined) || 'v26',
  ga4: (import.meta.env?.VITE_GA4_API_VERSION as string | undefined) || 'v1beta',
  meta_ads: (import.meta.env?.VITE_META_API_VERSION as string | undefined) || 'v27.0',
};

export const PROVIDER_MIN_SCOPES: Record<CoreProviderId, readonly string[]> = {
  google_ads: ['https://www.googleapis.com/auth/adwords'],
  ga4: ['https://www.googleapis.com/auth/analytics.readonly'],
  meta_ads: ['ads_read'],
};

export const PROVIDER_ATTRIBUTION_WINDOWS: Record<CoreProviderId, string> = {
  google_ads: '30d click (data-driven)',
  ga4: 'Data-driven (GA4 property)',
  meta_ads: '7d click / 1d view',
};

export function isProviderLiveEnabled(providerId: CoreProviderId): boolean {
  if (typeof import.meta === 'undefined' || !import.meta.env) return false;
  switch (providerId) {
    case 'google_ads':
      return import.meta.env.VITE_ENABLE_LIVE_GOOGLE_ADS === 'true';
    case 'ga4':
      return import.meta.env.VITE_ENABLE_LIVE_GA4 === 'true';
    case 'meta_ads':
      return import.meta.env.VITE_ENABLE_LIVE_META_ADS === 'true';
  }
}

export function buildProviderError(
  code: ProviderErrorCode,
  providerName: string,
  detailOverride?: string,
  httpStatus?: number
): ProviderError {
  switch (code) {
    case 'AUTHORIZATION_ERROR':
      return {
        code,
        title: `${providerName} authorization denied`,
        detail:
          detailOverride ??
          `The connected account does not have permission to read this ${providerName} resource, or the Google Cloud project access level does not cover this query.`,
        nextStep:
          'Verify account access, Cloud project API access level (Explorer/Basic/Standard for Google Ads), and reauthorize with least-privilege scopes.',
        retryable: false,
        httpStatus,
      };
    case 'TOKEN_EXPIRED':
      return {
        code,
        title: `${providerName} access token expired`,
        detail:
          detailOverride ??
          `The stored OAuth token in Secret Manager expired and could not refresh automatically. Cached historical records remain readable.`,
        nextStep: 'Reauthorize the connector to rotate credentials in Secret Manager.',
        retryable: false,
        httpStatus: httpStatus ?? 401,
      };
    case 'ACCESS_REVOKED':
      return {
        code,
        title: `${providerName} access revoked`,
        detail:
          detailOverride ??
          `The client or account owner revoked DigiManagePro access inside their provider security settings.`,
        nextStep: 'Request the account owner to re-approve read-only OAuth consent.',
        retryable: false,
        httpStatus: httpStatus ?? 403,
      };
    case 'QUOTA_EXCEEDED':
      return {
        code,
        title: `${providerName} daily quota exhausted`,
        detail:
          detailOverride ??
          `API request quota was reached for this project or property. Scheduled syncs pause until the quota window resets.`,
        nextStep: 'Wait for quota reset, reduce sync frequency, or request a higher access tier.',
        retryable: true,
        httpStatus: httpStatus ?? 429,
      };
    case 'RATE_LIMITED':
      return {
        code,
        title: `${providerName} rate limit reached`,
        detail:
          detailOverride ??
          `Too many concurrent requests were sent. Automatic retries with exponential backoff are queued.`,
        nextStep: 'Allow backoff retries to complete; avoid manual burst refreshes.',
        retryable: true,
        httpStatus: httpStatus ?? 429,
      };
    case 'LIMITED_ACCESS':
      return {
        code,
        title: `${providerName} running in Limited access`,
        detail:
          detailOverride ??
          `Meta Marketing API Full Access is not yet granted. Rate limits and account eligibility are restricted until App Review & Business Verification pass.`,
        nextStep: 'Complete Meta App Review, Business Verification, and Full Access request.',
        retryable: false,
      };
    case 'APPROVAL_REQUIRED':
      return {
        code,
        title: `${providerName} approval required`,
        detail:
          detailOverride ??
          `Provider review and approval are still pending. Live connections remain disabled.`,
        nextStep: 'Complete the items listed in docs/LAUNCH_APPROVALS.md before enabling the flag.',
        retryable: false,
      };
    case 'FEATURE_FLAG_OFF':
      return {
        code,
        title: `${providerName} live adapter disabled`,
        detail:
          detailOverride ??
          `Live API calls are turned off by feature flag. Dashboards safely remain on DEMO fixtures.`,
        nextStep: 'Enable the provider feature flag after OAuth credentials and approvals are verified.',
        retryable: false,
      };
    case 'PROVIDER_UNAVAILABLE':
      return {
        code,
        title: `${providerName} temporarily unavailable`,
        detail: detailOverride ?? `The provider returned a transient server error.`,
        nextStep: 'Scheduled retries will run automatically with exponential backoff.',
        retryable: true,
        httpStatus,
      };
    default:
      return {
        code: 'INVALID_RESPONSE',
        title: `Unexpected ${providerName} response`,
        detail: detailOverride ?? `The payload did not match the expected schema.`,
        nextStep: 'Inspect the restricted rawProviderResponses record for diagnosis.',
        retryable: false,
        httpStatus,
      };
  }
}

export function buildIdempotencyKey(parts: {
  orgId: string;
  clientId: string;
  providerId: CoreProviderId;
  accountId: string;
  rangeStart: string;
  rangeEnd: string;
  level: string;
}): string {
  return [
    parts.orgId,
    parts.clientId,
    parts.providerId,
    parts.accountId,
    parts.rangeStart,
    parts.rangeEnd,
    parts.level,
  ]
    .join(':')
    .replace(/[^a-zA-Z0-9:_-]/g, '_');
}
