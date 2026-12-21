import { useId } from 'react';
import type { IntegrationProviderId } from '../../types/stage4';

interface LogoProps {
  className?: string;
}

/**
 * Official 4-color Google "G" emblem (inline SVG, zero external assets).
 */
export function GoogleLogo({ className = 'w-5 h-5' }: LogoProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09Z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62Z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z"
        fill="#EA4335"
      />
    </svg>
  );
}

/**
 * Official Google Ads angled ribbon emblem (Yellow / Blue / Green).
 */
export function GoogleAdsLogo({ className = 'w-5 h-5' }: LogoProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path
        d="M3.29 16.57 8.95 6.76a3.34 3.34 0 0 1 5.79 3.34l-5.66 9.81a3.34 3.34 0 0 1-5.79-3.34Z"
        fill="#FBBC04"
      />
      <path
        d="M20.71 16.57 15.05 6.76a3.34 3.34 0 0 0-5.79 3.34l5.66 9.81a3.34 3.34 0 0 0 5.79-3.34Z"
        fill="#4285F4"
      />
      <circle cx="6.18" cy="18.24" r="3.34" fill="#34A853" />
    </svg>
  );
}

/**
 * Official Meta infinity-loop emblem with Meta blue gradient.
 */
export function MetaLogo({ className = 'w-6 h-6' }: LogoProps) {
  const gradId = useId();
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="2" y1="12" x2="22" y2="12" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0081FB" />
          <stop offset="55%" stopColor="#0064E0" />
          <stop offset="100%" stopColor="#0082FB" />
        </linearGradient>
      </defs>
      <path
        d="M6.915 4.03c-1.968 0-3.683 1.28-4.871 3.113C.704 9.208 0 11.883 0 14.449c0 .706.07 1.369.21 1.973a6.624 6.624 0 0 0 .265.86 5.297 5.297 0 0 0 .371.761c.696 1.159 1.818 1.927 3.593 1.927 1.497 0 2.633-.671 3.965-2.444.76-1.012 1.144-1.626 2.663-4.32l.756-1.339.186-.325c.061.1.121.196.183.3l2.152 3.595c.724 1.21 1.665 2.556 2.47 3.314 1.046.987 1.992 1.22 3.06 1.22 1.075 0 1.876-.355 2.455-.843a3.743 3.743 0 0 0 .81-.973c.542-.939.861-2.127.861-3.745 0-2.72-.681-5.357-2.084-7.45-1.282-1.912-2.957-2.93-4.716-2.93-1.047 0-2.088.467-3.053 1.308-.652.57-1.257 1.29-1.82 2.05-.69-.875-1.335-1.547-1.958-2.056-1.182-.966-2.315-1.303-3.454-1.303Zm10.16 2.053c1.147 0 2.188.758 2.992 1.999 1.132 1.748 1.647 4.195 1.647 6.4 0 1.548-.368 2.9-1.839 2.9-.58 0-1.027-.23-1.664-1.004-.496-.601-1.343-1.878-2.832-4.358l-.617-1.028a44.908 44.908 0 0 0-1.255-1.98c.07-.109.141-.224.211-.327 1.12-1.667 2.118-2.602 3.358-2.602Zm-10.201.553c1.265 0 2.058.791 2.675 1.446.307.327.737.871 1.234 1.579l-1.02 1.566c-.757 1.163-1.882 3.017-2.837 4.338-1.191 1.649-1.81 1.817-2.486 1.817-.524 0-1.038-.237-1.383-.794-.263-.426-.464-1.13-.464-2.046 0-2.221.63-4.535 1.66-6.088.454-.687.964-1.226 1.533-1.533a2.264 2.264 0 0 1 1.088-.285Z"
        fill={`url(#${gradId})`}
      />
    </svg>
  );
}

/**
 * Official Google Analytics 4 (GA4) emblem (Amber & Orange ascending bars + dot).
 */
export function Ga4Logo({ className = 'w-5 h-5' }: LogoProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path
        d="M16.5 4.5v15a2.5 2.5 0 0 0 5 0v-15a2.5 2.5 0 0 0-5 0Z"
        fill="#F9AB00"
      />
      <path
        d="M9.5 12v7.5a2.5 2.5 0 0 0 5 0V12a2.5 2.5 0 0 0-5 0Z"
        fill="#E37400"
      />
      <circle cx="5" cy="19.5" r="2.5" fill="#E37400" />
    </svg>
  );
}

/**
 * Official-style Google Search Console (Google SEO) emblem — white analytics window
 * with Google blue bar chart, green rising signal, and blue/red/yellow top chrome.
 */
export function SearchConsoleLogo({ className = 'w-5 h-5' }: LogoProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect x="2" y="3" width="20" height="17" rx="2.5" fill="#FFFFFF" stroke="#9AA0A6" strokeWidth="1.2" />
      <path d="M2 5.5A2.5 2.5 0 0 1 4.5 3h15A2.5 2.5 0 0 1 22 5.5V7.5H2V5.5Z" fill="#4285F4" />
      <circle cx="4.8" cy="5.25" r="0.85" fill="#FFFFFF" />
      <circle cx="7.4" cy="5.25" r="0.85" fill="#FBBC05" />
      <circle cx="10" cy="5.25" r="0.85" fill="#34A853" />
      <rect x="5" y="13.5" width="2.6" height="4" rx="0.6" fill="#AECBFA" />
      <rect x="9" y="11" width="2.6" height="6.5" rx="0.6" fill="#669DF6" />
      <rect x="13" y="9.5" width="2.6" height="8" rx="0.6" fill="#4285F4" />
      <circle cx="16.5" cy="14.2" r="3" fill="#FFFFFF" stroke="#34A853" strokeWidth="1.6" />
      <path d="M18.6 16.3 21 18.7" stroke="#EA4335" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Official-style Google Business Profile storefront emblem.
 */
export function BusinessProfileLogo({ className = 'w-5 h-5' }: LogoProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path d="M4 9.5h16v10a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19.5v-10Z" fill="#4285F4" />
      <path d="M5 4h14l2 5H3l2-5Z" fill="#1967D2" />
      <path d="M3 9h4.5a2.25 2.25 0 0 1-4.5 0Z" fill="#8AB4F8" />
      <path d="M7.5 9H12a2.25 2.25 0 0 1-4.5 0Z" fill="#E8F0FE" />
      <path d="M12 9h4.5a2.25 2.25 0 0 1-4.5 0Z" fill="#8AB4F8" />
      <path d="M16.5 9H21a2.25 2.25 0 0 1-4.5 0Z" fill="#E8F0FE" />
      <path
        d="M15.8 15.6c0-.25-.02-.48-.06-.7H12.5v1.34h1.87a1.6 1.6 0 0 1-.69 1.05v.87h1.11c.65-.6 1.01-1.48 1.01-2.56Z"
        fill="#FFFFFF"
      />
      <path
        d="M12.5 18.95c.93 0 1.71-.31 2.29-.84l-1.11-.87c-.31.21-.71.33-1.18.33-.9 0-1.66-.61-1.93-1.43H9.42v.89a3.46 3.46 0 0 0 3.08 1.92Z"
        fill="#E8F0FE"
      />
      <path
        d="M10.57 16.14a2.08 2.08 0 0 1 0-1.33v-.89H9.42a3.47 3.47 0 0 0 0 3.11l1.15-.89Z"
        fill="#D2E3FC"
      />
      <path
        d="M12.5 13.38c.51 0 .96.18 1.32.52l.99-.99a3.32 3.32 0 0 0-2.31-.9 3.46 3.46 0 0 0-3.08 1.91l1.15.89c.27-.82 1.03-1.43 1.93-1.43Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

/**
 * Renders the authentic brand symbol for any DigiManagePro integration provider.
 */
export function ProviderLogo({
  provider,
  className = 'w-5 h-5',
}: {
  provider: IntegrationProviderId;
  className?: string;
}) {
  switch (provider) {
    case 'google_ads':
      return <GoogleAdsLogo className={className} />;
    case 'meta_ads':
      return <MetaLogo className={className} />;
    case 'ga4':
      return <Ga4Logo className={className} />;
    case 'search_console':
      return <SearchConsoleLogo className={className} />;
    case 'business_profile':
      return <BusinessProfileLogo className={className} />;
  }
}

/**
 * White bordered container framing multi-color official brand marks cleanly in light & dark modes.
 */
export function ProviderLogoTile({
  provider,
  size = 'md',
}: {
  provider: IntegrationProviderId;
  size?: 'sm' | 'md' | 'lg';
}) {
  const box =
    size === 'sm'
      ? 'w-7 h-7 rounded-lg'
      : size === 'lg'
      ? 'w-11 h-11 rounded-xl'
      : 'w-10 h-10 rounded-xl';
  const icon = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-6 h-6' : 'w-5 h-5';
  return (
    <span
      className={`${box} bg-white border border-[#E5E7EB] shadow-[0_1px_2px_rgba(15,23,42,0.06)] inline-flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      <ProviderLogo provider={provider} className={icon} />
    </span>
  );
}
