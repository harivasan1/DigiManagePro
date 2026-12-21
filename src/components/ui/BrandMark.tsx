import { useId } from 'react';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP: Record<NonNullable<BrandMarkProps['size']>, string> = {
  sm: 'w-8 h-8 rounded-[9px]',
  md: 'w-9 h-9 rounded-[10px]',
  lg: 'w-11 h-11 rounded-[12px]',
};

/**
 * Reusable DigiManagePro geometric gradient "D" emblem matching the product visual identity.
 * Pure inline SVG — zero external assets.
 */
export function BrandMark({ size = 'sm', className = '' }: BrandMarkProps) {
  const gradId = useId();
  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 overflow-hidden shadow-[0_6px_16px_-4px_rgba(79,70,229,0.45)] ${SIZE_MAP[size]} ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 40 40" className="w-full h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#9333EA" />
            <stop offset="52%" stopColor="#5B21B6" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="10" fill={`url(#${gradId})`} />
        <path
          d="M12.5 10.5H20.8C26.75 10.5 30.8 14.3 30.8 20C30.8 25.7 26.75 29.5 20.8 29.5H12.5V10.5ZM17.6 14.9V25.1H20.6C23.85 25.1 25.6 23.15 25.6 20C25.6 16.85 23.85 14.9 20.6 14.9H17.6Z"
          fill="#FFFFFF"
        />
      </svg>
    </span>
  );
}
