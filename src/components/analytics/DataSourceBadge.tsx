import { AlertTriangle, CheckCircle2, Database } from 'lucide-react';
import {
  getDefaultDataSourceStatuses,
  type DataSourceBadgeInfo,
} from '../../integrations/dataSourceStatus';
import type { CoreProviderId } from '../../integrations/types';

export function DataSourceBadge({
  source,
  compact = false,
}: {
  source: DataSourceBadgeInfo;
  compact?: boolean;
}) {
  const isLive = source.mode === 'live' && source.verified;
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] leading-none font-medium tabular-nums whitespace-nowrap',
        isLive
          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
          : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#334155]',
      ].join(' ')}
      title={`${source.label}${source.apiVersion ? ` (${source.apiVersion})` : ''} · ${
        isLive ? 'Verified LIVE connection' : 'Unverified / DEMO fixture data'
      } · Freshness: ${source.freshness}${source.limitedAccess ? ' · Limited access until Full Access is granted' : ''}`}
    >
      {isLive ? (
        <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" aria-hidden="true" />
      ) : (
        <Database className="w-3 h-3 text-[#4F46E5] shrink-0" aria-hidden="true" />
      )}
      <span className="font-semibold text-[#0F172A]">{source.label}</span>
      <span
        className={[
          'px-1.5 py-0.5 rounded text-[10px] font-semibold tracking-wide uppercase',
          isLive ? 'bg-emerald-600 text-white' : 'bg-indigo-100 text-indigo-700',
        ].join(' ')}
      >
        {isLive ? 'LIVE' : 'DEMO'}
      </span>
      {source.limitedAccess && (
        <span className="inline-flex items-center gap-0.5 text-amber-700">
          <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
          {!compact && 'Limited'}
        </span>
      )}
      {!compact && <span className="text-[#64748B]">· {source.freshness}</span>}
    </span>
  );
}

export function DataSourceStatusStrip({
  sources,
  include,
  compact = false,
}: {
  sources?: DataSourceBadgeInfo[];
  include?: Array<CoreProviderId | 'crm'>;
  compact?: boolean;
}) {
  const list = sources ?? getDefaultDataSourceStatuses();
  const visible = include ? list.filter((s) => include.includes(s.id)) : list;

  return (
    <div
      className="flex flex-wrap items-center gap-2"
      aria-label="Data source verification and freshness status"
    >
      {visible.map((src) => (
        <DataSourceBadge key={src.id} source={src} compact={compact} />
      ))}
    </div>
  );
}
