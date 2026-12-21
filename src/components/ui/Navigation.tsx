import { Check, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export interface TabItem<T extends string = string> {
  id: T;
  label: string;
  count?: number;
}

export function Tabs<T extends string>({
  items,
  activeId,
  onChange,
  variant = 'segmented',
}: {
  items: TabItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
  variant?: 'segmented' | 'underline';
}) {
  if (variant === 'underline') {
    return (
      <div role="tablist" className="flex items-center gap-6 border-b border-[#E5E7EB] overflow-x-auto">
        {items.map((item) => {
          const active = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(item.id)}
              className={`pb-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'border-[#4F46E5] text-[#4F46E5]'
                  : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              {item.label}
              {typeof item.count === 'number' && (
                <span className="ml-1.5 text-xs tabular-nums text-[#64748B]">({item.count})</span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F1F5F9] border border-[#E5E7EB] max-w-full overflow-x-auto"
    >
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              active
                ? 'bg-white text-[#0F172A] shadow-sm'
                : 'text-[#64748B] hover:text-[#0F172A]'
            }`}
          >
            {item.label}
            {typeof item.count === 'number' && (
              <span className="ml-1.5 tabular-nums opacity-75">({item.count})</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#64748B] min-w-0">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5 min-w-0">
            {item.to && !isLast ? (
              <Link to={item.to} className="hover:text-[#0F172A] transition-colors whitespace-nowrap">
                {item.label}
              </Link>
            ) : (
              <span className={`truncate ${isLast ? 'text-[#0F172A] font-medium' : ''}`}>
                {item.label}
              </span>
            )}
            {!isLast && <ChevronRight className="w-3.5 h-3.5 text-[#CBD5E1] shrink-0" aria-hidden="true" />}
          </span>
        );
      })}
    </nav>
  );
}

export interface StepItem {
  title: string;
  description?: string;
}

export function Stepper({
  steps,
  currentStep,
  onStepClick,
}: {
  steps: StepItem[];
  currentStep: number;
  onStepClick?: (index: number) => void;
}) {
  return (
    <ol className="flex flex-col sm:flex-row gap-4 sm:gap-3 w-full" aria-label="Progress steps">
      {steps.map((step, idx) => {
        const completed = idx < currentStep;
        const active = idx === currentStep;
        return (
          <li key={step.title} className="flex-1 min-w-0">
            <button
              type="button"
              onClick={() => onStepClick?.(idx)}
              className={`w-full text-left flex items-start gap-3 p-3 rounded-xl border transition-colors ${
                active
                  ? 'bg-indigo-50/70 border-indigo-200'
                  : 'bg-white border-[#E5E7EB] hover:bg-[#F8FAFC]'
              } ${onStepClick ? 'cursor-pointer' : 'cursor-default'}`}
            >
              <span
                className={`w-6 h-6 rounded-full text-xs font-medium flex items-center justify-center shrink-0 ${
                  completed
                    ? 'bg-[#16A34A] text-white'
                    : active
                    ? 'bg-[#4F46E5] text-white'
                    : 'bg-[#F1F5F9] text-[#64748B]'
                }`}
              >
                {completed ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : idx + 1}
              </span>
              <span className="min-w-0">
                <span className={`block text-xs font-medium truncate ${active ? 'text-[#4F46E5]' : 'text-[#0F172A]'}`}>
                  {step.title}
                </span>
                {step.description && (
                  <span className="block text-xs text-[#64748B] truncate mt-0.5">{step.description}</span>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
