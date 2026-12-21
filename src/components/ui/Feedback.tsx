import { useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  X,
  XCircle,
} from 'lucide-react';
import type { DataFreshness, ToastMessage } from '../../types/app';

export type BadgeVariant = 'neutral' | 'brand' | 'teal' | 'success' | 'warning' | 'error' | 'info';

const BADGE_STYLE: Record<BadgeVariant, string> = {
  neutral: 'bg-[#F1F5F9] text-[#334155] border-[#E2E8F0]',
  brand: 'bg-indigo-50 text-[#4F46E5] border-indigo-200',
  teal: 'bg-teal-50 text-[#0F766E] border-teal-200',
  success: 'bg-green-50 text-[#15803D] border-green-200',
  warning: 'bg-amber-50 text-[#B45309] border-amber-200',
  error: 'bg-red-50 text-[#B91C1C] border-red-200',
  info: 'bg-blue-50 text-[#1D4ED8] border-blue-200',
};

export function Badge({
  variant = 'neutral',
  icon,
  children,
  className = '',
}: {
  variant?: BadgeVariant;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-xs font-medium whitespace-nowrap shrink-0 ${BADGE_STYLE[variant]} ${className}`}
    >
      {icon}
      <span>{children}</span>
    </span>
  );
}

export function FreshnessBadge({ freshness }: { freshness: DataFreshness }) {
  switch (freshness) {
    case 'Fresh':
      return (
        <Badge variant="success" icon={<CheckCircle2 className="w-3 h-3" aria-hidden="true" />}>
          Fresh
        </Badge>
      );
    case 'Delayed':
      return (
        <Badge variant="warning" icon={<Clock className="w-3 h-3" aria-hidden="true" />}>
          Delayed
        </Badge>
      );
    case 'Partial':
      return (
        <Badge variant="info" icon={<Info className="w-3 h-3" aria-hidden="true" />}>
          Partial
        </Badge>
      );
    case 'Sampled':
      return (
        <Badge variant="warning" icon={<AlertTriangle className="w-3 h-3" aria-hidden="true" />}>
          Sampled
        </Badge>
      );
    case 'Missing':
      return (
        <Badge variant="error" icon={<XCircle className="w-3 h-3" aria-hidden="true" />}>
          Missing
        </Badge>
      );
  }
}

export function Tooltip({
  content,
  children,
  align = 'center',
}: {
  content: ReactNode;
  children: ReactNode;
  align?: 'left' | 'center' | 'right';
}) {
  const [open, setOpen] = useState(false);
  const alignClass =
    align === 'left' ? 'left-0' : align === 'right' ? 'right-0' : 'left-1/2 -translate-x-1/2';

  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {children}
      {open && (
        <span
          role="tooltip"
          className={`absolute bottom-full mb-2 w-64 p-3 rounded-xl bg-[#0F172A] text-white text-xs leading-relaxed z-50 shadow-lg dmp-animate-in pointer-events-none ${alignClass}`}
        >
          {content}
        </span>
      )}
    </span>
  );
}

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed bottom-20 lg:bottom-5 right-4 z-50 flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-sm"
    >
      {toasts.map((t) => {
        const icon =
          t.variant === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" aria-hidden="true" />
          ) : t.variant === 'warning' ? (
            <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" aria-hidden="true" />
          ) : t.variant === 'error' ? (
            <XCircle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <Info className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" aria-hidden="true" />
          );
        return (
          <div
            key={t.id}
            role="status"
            className="dmp-card p-3.5 flex items-start gap-3 dmp-animate-in"
          >
            {icon}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[#0F172A]">{t.title}</p>
              {t.description && <p className="text-xs text-[#64748B] mt-0.5">{t.description}</p>}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Dismiss notification"
              className="p-1 rounded-md text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function Skeleton({ className = 'h-4 w-full' }: { className?: string }) {
  return <div className={`rounded-md dmp-skeleton ${className}`} aria-hidden="true" />;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="dmp-card p-10 text-center flex flex-col items-center justify-center">
      <div className="w-12 h-12 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] flex items-center justify-center text-[#64748B] mb-4">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-[#0F172A]">{title}</h3>
      <p className="text-sm text-[#64748B] max-w-md mt-1.5">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Avatar({
  src,
  name,
  size = 'md',
}: {
  src?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const [imgError, setImgError] = useState(false);
  const sizeClass =
    size === 'sm' ? 'w-7 h-7 text-xs' : size === 'lg' ? 'w-11 h-11 text-sm' : 'w-9 h-9 text-xs';
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  if (src && !imgError) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${sizeClass} rounded-full object-cover border border-[#E5E7EB] shrink-0`}
      />
    );
  }

  return (
    <span
      aria-label={name}
      className={`${sizeClass} rounded-full bg-indigo-50 border border-indigo-200 text-[#4F46E5] font-medium inline-flex items-center justify-center shrink-0`}
    >
      {initials || 'DM'}
    </span>
  );
}
