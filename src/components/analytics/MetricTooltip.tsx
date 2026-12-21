import { Info } from 'lucide-react';
import { METRIC_REGISTRY, type MetricId } from '../../config/metrics';
import { Tooltip } from '../ui';

export function MetricTooltip({
  metricId,
  sourceOverride,
  dateRange,
  timezone,
  currency,
  lastUpdated,
  align = 'left',
}: {
  metricId: MetricId;
  sourceOverride?: string;
  dateRange?: string;
  timezone?: string;
  currency?: string;
  lastUpdated?: string;
  align?: 'left' | 'center' | 'right';
}) {
  const def = METRIC_REGISTRY[metricId];

  return (
    <Tooltip
      align={align}
      content={
        <div className="space-y-1.5 text-left">
          <p className="font-semibold text-white">{def.name}</p>
          <p className="text-slate-200">{def.definition}</p>
          <p className="text-slate-300">
            <strong className="text-white">Formula:</strong> {def.formula}
          </p>
          <p className="text-amber-200">{def.caveats}</p>
          <p className="text-slate-300 pt-1 border-t border-slate-700 leading-snug">
            Source: {sourceOverride ?? def.source}
            {dateRange ? ` · ${dateRange}` : ''}
            {timezone ? ` · ${timezone}` : ''}
            {currency ? ` · ${currency}` : ''}
            {lastUpdated ? ` · Updated ${lastUpdated}` : ''}
          </p>
        </div>
      }
    >
      <button
        type="button"
        aria-label={`Definition for ${def.name}`}
        className="inline-flex items-center text-[#94A3B8] hover:text-[#4F46E5] transition-colors shrink-0 cursor-pointer"
      >
        <Info className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </Tooltip>
  );
}
