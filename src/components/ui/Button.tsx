import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'teal';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  disabledReason?: string;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'dmp-btn-gradient bg-[#4F46E5] text-white border border-transparent shadow-[0_4px_12px_-3px_rgba(79,70,229,0.45)] disabled:bg-none disabled:bg-indigo-200 disabled:text-indigo-50 disabled:shadow-none',
  secondary:
    'bg-white text-[#0F172A] border border-[#E5E7EB] hover:bg-[#F8FAFC] hover:border-[#CBD5E1] disabled:bg-[#F8FAFC] disabled:text-[#94A3B8]',
  ghost:
    'bg-transparent text-[#334155] border border-transparent hover:bg-[#F1F5F9] hover:text-[#0F172A] disabled:text-[#94A3B8]',
  danger:
    'bg-[#DC2626] text-white border border-transparent hover:bg-[#B91C1C] disabled:bg-red-200 disabled:text-red-50',
  teal:
    'bg-[#14B8A6] text-white border border-transparent hover:bg-[#0D9488] disabled:bg-teal-200 disabled:text-teal-50',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-lg',
  lg: 'h-11 px-5 text-sm gap-2 rounded-xl',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading = false,
    leftIcon,
    rightIcon,
    disabled,
    disabledReason,
    title,
    className = '',
    children,
    type = 'button',
    ...rest
  },
  ref
) {
  const isDisabled = Boolean(disabled || loading);
  const resolvedTitle = isDisabled && disabledReason ? disabledReason : title;

  const buttonEl = (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      title={resolvedTitle}
      className={`inline-flex items-center justify-center font-medium whitespace-nowrap shrink-0 transition-all duration-150 ease-out cursor-pointer disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" /> : leftIcon}
      <span>{children}</span>
      {!loading && rightIcon}
    </button>
  );

  if (isDisabled && disabledReason) {
    return (
      <span className="inline-flex items-center group relative">
        {buttonEl}
        <span
          role="tooltip"
          className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-normal whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-150 z-40 shadow-lg"
        >
          {disabledReason}
        </span>
      </span>
    );
  }

  return buttonEl;
});
