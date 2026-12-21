import { useEffect, useId, useRef, useState, type InputHTMLAttributes, type SelectHTMLAttributes } from 'react';
import { AlertCircle, Calendar, Check, ChevronDown, Search } from 'lucide-react';
import type { DateRangeOption } from '../../types/app';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  leftIcon?: React.ReactNode;
}

export function Input({ label, helperText, error, leftIcon, id, className = '', disabled, ...rest }: InputProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const descId = `${fieldId}-desc`;

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={fieldId} className="block text-xs font-medium text-[#0F172A]">
          {label}
        </label>
      )}
      <div className="relative">
        {leftIcon && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" aria-hidden="true">
            {leftIcon}
          </span>
        )}
        <input
          id={fieldId}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || helperText ? descId : undefined}
          className={`w-full h-10 rounded-lg border text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-colors duration-150 ${
            leftIcon ? 'pl-9 pr-3' : 'px-3'
          } ${
            error
              ? 'border-[#DC2626] bg-white focus:border-[#DC2626] focus:outline-none focus:ring-2 focus:ring-red-100'
              : disabled
              ? 'border-[#E5E7EB] bg-[#F8FAFC] text-[#94A3B8] cursor-not-allowed'
              : 'border-[#E5E7EB] bg-white hover:border-[#CBD5E1] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-indigo-100'
          } ${className}`}
          {...rest}
        />
      </div>
      {error ? (
        <p id={descId} className="flex items-center gap-1.5 text-xs text-[#DC2626]" role="alert">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : helperText ? (
        <p id={descId} className="text-xs text-[#64748B]">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  helperText?: string;
  error?: string;
  options: SelectOption[];
}

export function Select({ label, helperText, error, options, id, disabled, className = '', ...rest }: SelectProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const descId = `${fieldId}-desc`;

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={fieldId} className="block text-xs font-medium text-[#0F172A]">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          id={fieldId}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || helperText ? descId : undefined}
          className={`w-full h-10 appearance-none rounded-lg border pl-3 pr-9 text-sm text-[#0F172A] transition-colors duration-150 ${
            error
              ? 'border-[#DC2626] bg-white focus:outline-none focus:ring-2 focus:ring-red-100'
              : disabled
              ? 'border-[#E5E7EB] bg-[#F8FAFC] text-[#94A3B8] cursor-not-allowed'
              : 'border-[#E5E7EB] bg-white hover:border-[#CBD5E1] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-indigo-100'
          } ${className}`}
          {...rest}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown className="w-4 h-4 text-[#64748B] pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
      </div>
      {error ? (
        <p id={descId} className="flex items-center gap-1.5 text-xs text-[#DC2626]" role="alert">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : helperText ? (
        <p id={descId} className="text-xs text-[#64748B]">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}

export function MultiSelect({
  label,
  options,
  selected,
  onChange,
  placeholder = 'Select options...',
  disabled = false,
}: {
  label?: string;
  options: SelectOption[];
  selected: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const filtered = options.filter((o) => o.label.toLowerCase().includes(query.trim().toLowerCase()));

  const toggle = (value: string) => {
    if (selected.includes(value)) {
      onChange(selected.filter((v) => v !== value));
    } else {
      onChange([...selected, value]);
    }
  };

  const summary =
    selected.length === 0
      ? placeholder
      : selected.length === 1
      ? options.find((o) => o.value === selected[0])?.label ?? '1 selected'
      : `${selected.length} selected`;

  return (
    <div className="w-full space-y-1.5 relative" ref={wrapperRef}>
      {label && <span className="block text-xs font-medium text-[#0F172A]">{label}</span>}
      <button
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((o) => !o)}
        className={`w-full h-10 px-3 rounded-lg border text-sm flex items-center justify-between gap-2 transition-colors duration-150 ${
          disabled
            ? 'border-[#E5E7EB] bg-[#F8FAFC] text-[#94A3B8] cursor-not-allowed'
            : 'border-[#E5E7EB] bg-white text-[#0F172A] hover:border-[#CBD5E1]'
        }`}
      >
        <span className={selected.length === 0 ? 'text-[#94A3B8] truncate' : 'truncate'}>{summary}</span>
        <ChevronDown className="w-4 h-4 text-[#64748B] shrink-0" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="listbox"
          aria-multiselectable="true"
          className="absolute left-0 right-0 mt-1.5 z-40 rounded-xl border border-[#E5E7EB] bg-white shadow-[0_10px_25px_-5px_rgba(15,23,42,0.1)] p-2 space-y-1.5 dmp-animate-in"
        >
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter..."
              aria-label="Filter options"
              className="w-full h-8 pl-8 pr-2.5 text-xs rounded-md border border-[#E5E7EB] bg-[#F8FAFC] text-[#0F172A]"
            />
          </div>
          <div className="max-h-48 overflow-y-auto space-y-0.5">
            {filtered.length === 0 ? (
              <p className="py-3 text-center text-xs text-[#64748B]">No matching items</p>
            ) : (
              filtered.map((opt) => {
                const checked = selected.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={checked}
                    onClick={() => toggle(opt.value)}
                    className={`w-full px-2.5 py-2 rounded-lg text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                      checked ? 'bg-indigo-50 text-[#4F46E5] font-medium' : 'text-[#334155] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    <span
                      className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                        checked ? 'bg-[#4F46E5] border-[#4F46E5] text-white' : 'border-[#CBD5E1] bg-white'
                      }`}
                    >
                      {checked && <Check className="w-3 h-3" aria-hidden="true" />}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function DateRangePicker({
  ranges,
  value,
  onChange,
  compact = false,
}: {
  ranges: DateRangeOption[];
  value: DateRangeOption;
  onChange: (id: DateRangeOption['id']) => void;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  return (
    <div className="relative shrink-0" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className={`inline-flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white hover:border-[#CBD5E1] hover:bg-[#F8FAFC] text-[#0F172A] transition-colors whitespace-nowrap shrink-0 ${
          compact ? 'h-9 px-2.5 text-xs' : 'h-10 px-3 text-sm'
        }`}
      >
        <Calendar className="w-4 h-4 text-[#64748B] shrink-0" aria-hidden="true" />
        <span className="font-medium">{value.label}</span>
        {!compact && <span className="text-xs text-[#64748B] tabular-nums">{value.startDate} – {value.endDate}</span>}
        <ChevronDown className="w-3.5 h-3.5 text-[#64748B] shrink-0" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-1.5 w-64 z-50 rounded-xl border border-[#E5E7EB] bg-white shadow-[0_10px_25px_-5px_rgba(15,23,42,0.1)] p-1.5 dmp-animate-in"
        >
          {ranges.map((r) => {
            const active = r.id === value.id;
            return (
              <button
                key={r.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  onChange(r.id);
                  setOpen(false);
                }}
                className={`w-full px-3 py-2 rounded-lg text-left flex items-center justify-between gap-2 transition-colors ${
                  active ? 'bg-indigo-50 text-[#4F46E5]' : 'text-[#334155] hover:bg-[#F8FAFC]'
                }`}
              >
                <div>
                  <p className="text-xs font-medium">{r.label}</p>
                  <p className="text-xs text-[#64748B] tabular-nums">{r.startDate} to {r.endDate}</p>
                </div>
                {active && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
