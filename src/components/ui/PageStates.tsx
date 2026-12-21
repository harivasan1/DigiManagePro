import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import type { PagePreviewState } from '../../types/app';
import { Button } from './Button';
import { EmptyState, Skeleton } from './Feedback';

const STATE_OPTIONS: { id: PagePreviewState; label: string }[] = [
  { id: 'ready', label: 'Ready' },
  { id: 'loading', label: 'Loading' },
  { id: 'empty', label: 'Empty' },
  { id: 'error', label: 'Error' },
  { id: 'partial', label: 'Partial Data' },
  { id: 'denied', label: '403 Denied' },
];

export function PageStateBar({
  value,
  onChange,
}: {
  value: PagePreviewState;
  onChange: (next: PagePreviewState) => void;
}) {
  const { isDemoMode, showDemoQaControls, setShowDemoQaControls } = useWorkspace();
  if (!isDemoMode || !showDemoQaControls) return null;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-indigo-50/60 border border-indigo-200">
      <div className="flex items-center gap-2">
        <span className="text-xs font-medium text-[#4F46E5] whitespace-nowrap">
          Demo QA state preview:
        </span>
        <button
          type="button"
          onClick={() => {
            onChange('ready');
            setShowDemoQaControls(false);
          }}
          className="text-xs text-[#64748B] hover:text-[#0F172A] underline underline-offset-2 whitespace-nowrap"
        >
          Hide
        </button>
      </div>
      <div
        role="group"
        aria-label="Preview page UI states"
        className="flex items-center gap-1 p-0.5 rounded-lg bg-white border border-indigo-200 overflow-x-auto max-w-full"
      >
        {STATE_OPTIONS.map((opt) => {
          const active = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(opt.id)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active ? 'bg-[#4F46E5] text-white shadow-sm' : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function PageLoadingState() {
  return (
    <div className="space-y-6" role="status" aria-live="polite" aria-label="Loading page content">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="dmp-card p-5 space-y-3">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-8 w-36" />
            <Skeleton className="h-3 w-full" />
          </div>
        ))}
      </div>
      <div className="dmp-card p-6 space-y-4">
        <Skeleton className="h-5 w-52" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
      <span className="sr-only">Loading data...</span>
    </div>
  );
}

export function PageErrorState({
  title = 'Unable to load DEMO dataset',
  description = 'A simulated source interruption occurred. Cached values remain protected and no live accounts were touched.',
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry: () => void;
}) {
  return (
    <div className="dmp-card p-8 flex flex-col items-center text-center" role="alert">
      <div className="w-12 h-12 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center text-[#DC2626] mb-4">
        <XCircle className="w-6 h-6" aria-hidden="true" />
      </div>
      <h2 className="text-base font-semibold text-[#0F172A]">{title}</h2>
      <p className="text-sm text-[#64748B] max-w-md mt-1.5">{description}</p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <Button variant="primary" leftIcon={<RefreshCw className="w-4 h-4" aria-hidden="true" />} onClick={onRetry}>
          Retry
        </Button>
        <Link
          to="/modules"
          className="inline-flex items-center h-10 px-4 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] text-sm font-medium text-[#0F172A] transition-colors"
        >
          View Data Rules
        </Link>
      </div>
    </div>
  );
}

export function PartialDataBanner({
  sources = 'GA4 Data API (24–48h lag) · Meta Ads (sampled breakdown)',
  onDismiss,
}: {
  sources?: string;
  onDismiss?: () => void;
}) {
  return (
    <div
      role="status"
      className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-start gap-2.5 text-xs text-[#92400E]">
        <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <p className="font-semibold text-[#78350F]">Partial or Delayed Data — Totals Exclude Incomplete Windows</p>
          <p className="mt-0.5 inline-flex items-center gap-1.5 flex-wrap">
            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Affected sources: {sources}. Missing periods are never masked as zero.</span>
          </p>
        </div>
      </div>
      {onDismiss && (
        <Button variant="secondary" size="sm" onClick={onDismiss}>
          Acknowledge
        </Button>
      )}
    </div>
  );
}

export function PermissionDeniedState({
  title = '403 — Permission Denied',
  description,
  onResetState,
}: {
  title?: string;
  description: string;
  onResetState?: () => void;
}) {
  return (
    <EmptyState
      icon={<ShieldAlert className="w-6 h-6 text-[#DC2626]" aria-hidden="true" />}
      title={title}
      description={description}
      action={
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Link
            to="/"
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Overview</span>
          </Link>
          {onResetState && (
            <Button variant="secondary" onClick={onResetState}>
              Return to Ready State
            </Button>
          )}
        </div>
      }
    />
  );
}
