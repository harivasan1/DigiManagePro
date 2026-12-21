import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronLeft, ChevronRight, Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

/* ============================================================================
 * SegmentedControl — Interactive single-line filter/view selector
 * ============================================================================ */
export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  disabled?: boolean;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  size = 'md',
  className = '',
}: {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
  size?: 'sm' | 'md';
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={`inline-flex items-center gap-1 p-1 rounded-lg bg-[var(--dmp-surface-muted)] border border-[var(--dmp-border)] ${className}`}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            disabled={opt.disabled}
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={`${
              size === 'sm' ? 'px-2.5 py-1.5 text-xs min-h-[34px]' : 'px-3 py-1.5 text-xs sm:text-sm min-h-[38px]'
            } font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              active
                ? 'bg-[var(--dmp-surface)] text-[var(--dmp-text-heading)] shadow-xs border border-[var(--dmp-border)]'
                : 'text-[var(--dmp-text-muted)] hover:text-[var(--dmp-text-heading)] border border-transparent'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

/* ============================================================================
 * Switch — Accessible boolean toggle with compositor-only thumb transform
 * ============================================================================ */
export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  className = '',
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={`flex items-start justify-between gap-4 ${className}`}>
      <div className="space-y-0.5 min-w-0">
        <label htmlFor={id} className="text-sm font-medium text-[var(--dmp-text-heading)] cursor-pointer">
          {label}
        </label>
        {description && <p className="text-xs text-[var(--dmp-text-muted)]">{description}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
          checked
            ? 'bg-[var(--dmp-primary)] border-[var(--dmp-primary)]'
            : 'bg-[var(--dmp-surface-muted)] border-[var(--dmp-border-strong)]'
        }`}
      >
        <span
          aria-hidden="true"
          className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform duration-150 ${
            checked ? 'translate-x-5' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}

/* ============================================================================
 * Checkbox — Styled accessible checkbox with error/disabled states
 * ============================================================================ */
export function Checkbox({
  checked,
  onChange,
  label,
  description,
  error,
  disabled = false,
  className = '',
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  error?: string;
  disabled?: boolean;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={className}>
      <label
        htmlFor={id}
        className={`flex items-start gap-2.5 select-none ${
          disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
        }`}
      >
        <span className="relative mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center">
          <input
            id={id}
            type="checkbox"
            checked={checked}
            disabled={disabled}
            onChange={(e) => onChange(e.target.checked)}
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className={`flex h-4 w-4 items-center justify-center rounded border transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--dmp-primary)] ${
              checked
                ? 'bg-[var(--dmp-primary)] border-[var(--dmp-primary)] text-white'
                : error
                  ? 'border-[var(--dmp-error)] bg-[var(--dmp-surface)]'
                  : 'border-[var(--dmp-border-strong)] bg-[var(--dmp-surface)]'
            }`}
          >
            {checked && <Check className="w-3 h-3 stroke-[2.5]" />}
          </span>
        </span>
        <span className="space-y-0.5">
          <span className="block text-sm font-medium text-[var(--dmp-text-heading)] leading-tight">
            {label}
          </span>
          {description && <span className="block text-xs text-[var(--dmp-text-muted)]">{description}</span>}
        </span>
      </label>
      {error && <p className="mt-1 pl-6 text-xs text-[var(--dmp-error)]">{error}</p>}
    </div>
  );
}

/* ============================================================================
 * RadioGroup — Accessible radio selection list
 * ============================================================================ */
export interface RadioOption<T extends string> {
  value: T;
  label: string;
  description?: string;
  disabled?: boolean;
}

export function RadioGroup<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
  error,
  className = '',
}: {
  name: string;
  legend: string;
  options: RadioOption<T>[];
  value: T;
  onChange: (next: T) => void;
  error?: string;
  className?: string;
}) {
  return (
    <fieldset className={`space-y-2 ${className}`}>
      <legend className="text-xs font-medium text-[var(--dmp-text-heading)] mb-1.5">{legend}</legend>
      <div className="space-y-2">
        {options.map((opt) => {
          const checked = opt.value === value;
          return (
            <label
              key={opt.value}
              className={`flex items-start gap-2.5 p-2.5 rounded-lg border transition-colors ${
                opt.disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
              } ${
                checked
                  ? 'border-[var(--dmp-primary)] bg-[var(--dmp-primary-soft)]'
                  : 'border-[var(--dmp-border)] bg-[var(--dmp-surface)] hover:border-[var(--dmp-border-strong)]'
              }`}
            >
              <input
                type="radio"
                name={name}
                value={opt.value}
                checked={checked}
                disabled={opt.disabled}
                onChange={() => onChange(opt.value)}
                className="mt-0.5 accent-[#4F46E5]"
              />
              <span className="space-y-0.5">
                <span className="block text-sm font-medium text-[var(--dmp-text-heading)] leading-tight">
                  {opt.label}
                </span>
                {opt.description && (
                  <span className="block text-xs text-[var(--dmp-text-muted)]">{opt.description}</span>
                )}
              </span>
            </label>
          );
        })}
      </div>
      {error && <p className="text-xs text-[var(--dmp-error)]">{error}</p>}
    </fieldset>
  );
}

/* ============================================================================
 * Pagination — Accessible compact pagination bar
 * ============================================================================ */
export function Pagination({
  page,
  totalPages,
  onPageChange,
  totalItems,
  className = '',
}: {
  page: number;
  totalPages: number;
  onPageChange: (nextPage: number) => void;
  totalItems?: number;
  className?: string;
}) {
  const safeTotal = Math.max(1, totalPages);
  const safePage = Math.min(safeTotal, Math.max(1, page));
  return (
    <nav
      aria-label="Pagination"
      className={`flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--dmp-text-muted)] ${className}`}
    >
      <span className="tabular-nums">
        Page {safePage} of {safeTotal}
        {typeof totalItems === 'number' ? ` · ${totalItems} items` : ''}
      </span>
      <div className="inline-flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage <= 1}
          aria-label="Previous page"
          className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-lg border border-[var(--dmp-border)] bg-[var(--dmp-surface)] text-[var(--dmp-text-heading)] hover:bg-[var(--dmp-surface-muted)] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Prev</span>
        </button>
        <button
          type="button"
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage >= safeTotal}
          aria-label="Next page"
          className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-lg border border-[var(--dmp-border)] bg-[var(--dmp-surface)] text-[var(--dmp-text-heading)] hover:bg-[var(--dmp-surface-muted)] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          <span>Next</span>
          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}

/* ============================================================================
 * Popover — Lightweight Escape & outside-click dismissible popover
 * ============================================================================ */
export function Popover({
  trigger,
  children,
  align = 'end',
  className = '',
}: {
  trigger: (props: { open: boolean; toggle: () => void }) => ReactNode;
  children: ReactNode;
  align?: 'start' | 'end';
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onClick);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onClick);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={`relative inline-block ${className}`}>
      {trigger({ open, toggle: () => setOpen((v) => !v) })}
      {open && (
        <div
          role="dialog"
          className={`absolute z-40 mt-2 w-64 rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-surface)] p-3 shadow-lg dmp-animate-in ${
            align === 'end' ? 'right-0' : 'left-0'
          }`}
        >
          {children}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * Sparkline — Accessible inline SVG sparkline with fixed channel color
 * ============================================================================ */
export function Sparkline({
  data,
  channel = 'google',
  label,
  width = 112,
  height = 32,
  className = '',
}: {
  data: number[];
  channel?: 'google' | 'meta' | 'ga4';
  label: string;
  width?: number;
  height?: number;
  className?: string;
}) {
  const color =
    channel === 'meta'
      ? 'var(--dmp-series-meta)'
      : channel === 'ga4'
        ? 'var(--dmp-series-ga4)'
        : 'var(--dmp-series-google)';

  if (data.length < 2) {
    return <span className="text-xs text-[var(--dmp-text-muted)]">—</span>;
  }

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pad = 3;
  const points = data
    .map((val, idx) => {
      const x = (idx / (data.length - 1)) * (width - pad * 2) + pad;
      const y = height - pad - ((val - min) / range) * (height - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg
      role="img"
      aria-label={label}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={`overflow-visible ${className}`}
    >
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

/* ============================================================================
 * ThemeToggle — Accessible Light / Dark switch (scoped to public/preview shell)
 * ============================================================================ */
export function ThemeToggle({
  className = '',
  showLabel = false,
}: {
  className?: string;
  showLabel?: boolean;
}) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-pressed={isDark}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--dmp-border)] bg-[var(--dmp-surface)] text-[var(--dmp-text-body)] hover:bg-[var(--dmp-surface-muted)] hover:text-[var(--dmp-text-heading)] transition-colors cursor-pointer min-h-[38px] ${
        showLabel ? 'px-3 text-xs font-medium' : 'w-10 h-10 min-w-[40px]'
      } ${className}`}
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-[var(--dmp-warning)]" aria-hidden="true" />
      ) : (
        <Moon className="w-4 h-4" aria-hidden="true" />
      )}
      {showLabel && <span>{isDark ? 'Light mode' : 'Dark mode'}</span>}
    </button>
  );
}
