import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar, Filter } from 'lucide-react';
import { DATE_RANGES, DEMO_CLIENTS } from '../../services/demoDataService';
import type { ChannelFilter, ComparisonMode } from '../../services/metricsService';
import type { SupportedCurrency } from '../../types/app';

export interface UrlFilterState {
  rangeId: string;
  startDate: string;
  endDate: string;
  clientId: string; // 'all' or specific id
  channel: ChannelFilter;
  comparison: ComparisonMode;
}

export function useUrlFilters(defaultClientId = 'all') {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo<UrlFilterState>(() => {
    const rangeId = searchParams.get('range') ?? 'last_30d';
    const preset = DATE_RANGES.find((r) => r.id === rangeId) ?? DATE_RANGES[2];
    const startDate = searchParams.get('start') ?? preset.startDate;
    const endDate = searchParams.get('end') ?? preset.endDate;
    const rawClient = searchParams.get('client') ?? defaultClientId;
    const clientId =
      rawClient === 'all' || DEMO_CLIENTS.some((c) => c.id === rawClient)
        ? rawClient
        : defaultClientId;
    const rawChannel = searchParams.get('channel') ?? 'all';
    const channel: ChannelFilter =
      rawChannel === 'google' || rawChannel === 'meta' ? rawChannel : 'all';
    const rawCompare = searchParams.get('compare') ?? 'prev_period';
    const comparison: ComparisonMode =
      rawCompare === 'prev_month' || rawCompare === 'none' ? rawCompare : 'prev_period';

    return { rangeId, startDate, endDate, clientId, channel, comparison };
  }, [searchParams, defaultClientId]);

  const updateFilters = (patch: Partial<UrlFilterState>) => {
    const next = { ...filters, ...patch };
    const sp = new URLSearchParams(searchParams);
    sp.set('range', next.rangeId);
    sp.set('start', next.startDate);
    sp.set('end', next.endDate);
    sp.set('client', next.clientId);
    sp.set('channel', next.channel);
    sp.set('compare', next.comparison);
    setSearchParams(sp, { replace: true });
  };

  return { filters, updateFilters };
}

export function FilterBar({
  filters,
  onChange,
  currency,
  onCurrencyChange,
  allowAllClients = true,
}: {
  filters: UrlFilterState;
  onChange: (patch: Partial<UrlFilterState>) => void;
  currency?: SupportedCurrency;
  onCurrencyChange?: (c: SupportedCurrency) => void;
  allowAllClients?: boolean;
}) {
  const handlePreset = (rangeId: string) => {
    if (rangeId === 'custom') {
      onChange({ rangeId: 'custom' });
      return;
    }
    const preset = DATE_RANGES.find((r) => r.id === rangeId);
    if (preset) {
      onChange({
        rangeId: preset.id,
        startDate: preset.startDate,
        endDate: preset.endDate,
      });
    }
  };

  return (
    <div className="dmp-card p-3.5 flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] pr-1">
          <Filter className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Filters</span>
        </span>

        {/* Date Preset */}
        <label className="sr-only" htmlFor="filter-range">Date range preset</label>
        <div className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC]">
          <Calendar className="w-3.5 h-3.5 text-[#64748B] shrink-0" aria-hidden="true" />
          <select
            id="filter-range"
            value={filters.rangeId}
            onChange={(e) => handlePreset(e.target.value)}
            className="bg-transparent text-xs font-medium text-[#0F172A] focus:outline-none"
          >
            {DATE_RANGES.map((r) => (
              <option key={r.id} value={r.id}>{r.label}</option>
            ))}
            <option value="custom">Custom range</option>
          </select>
        </div>

        {/* Custom Start / End inputs */}
        <div className="inline-flex items-center gap-1.5 text-xs text-[#64748B]">
          <input
            type="date"
            aria-label="Start date"
            value={filters.startDate}
            onChange={(e) => onChange({ rangeId: 'custom', startDate: e.target.value })}
            className="h-9 px-2 rounded-lg border border-[#E5E7EB] bg-white text-xs text-[#0F172A] tabular-nums"
          />
          <span>to</span>
          <input
            type="date"
            aria-label="End date"
            value={filters.endDate}
            onChange={(e) => onChange({ rangeId: 'custom', endDate: e.target.value })}
            className="h-9 px-2 rounded-lg border border-[#E5E7EB] bg-white text-xs text-[#0F172A] tabular-nums"
          />
        </div>

        {/* Client selector */}
        <label className="sr-only" htmlFor="filter-client">Client filter</label>
        <select
          id="filter-client"
          value={filters.clientId}
          onChange={(e) => onChange({ clientId: e.target.value })}
          className="h-9 px-2.5 rounded-lg border border-[#E5E7EB] bg-white text-xs font-medium text-[#0F172A]"
        >
          {allowAllClients && <option value="all">All Clients ({DEMO_CLIENTS.length})</option>}
          {DEMO_CLIENTS.map((c) => (
            <option key={c.id} value={c.id}>{c.name} ({c.currency})</option>
          ))}
        </select>

        {/* Channel selector */}
        <label className="sr-only" htmlFor="filter-channel">Channel filter</label>
        <select
          id="filter-channel"
          value={filters.channel}
          onChange={(e) => onChange({ channel: e.target.value as ChannelFilter })}
          className="h-9 px-2.5 rounded-lg border border-[#E5E7EB] bg-white text-xs font-medium text-[#0F172A]"
        >
          <option value="all">All Channels</option>
          <option value="google">Google Ads</option>
          <option value="meta">Meta Ads</option>
        </select>

        {/* Comparison Period */}
        <label className="sr-only" htmlFor="filter-compare">Comparison period</label>
        <select
          id="filter-compare"
          value={filters.comparison}
          onChange={(e) => onChange({ comparison: e.target.value as ComparisonMode })}
          className="h-9 px-2.5 rounded-lg border border-[#E5E7EB] bg-white text-xs font-medium text-[#0F172A]"
        >
          <option value="prev_period">vs Previous period</option>
          <option value="prev_month">vs Previous month</option>
          <option value="none">No comparison</option>
        </select>

        {currency && onCurrencyChange && (
          <select
            aria-label="Display currency"
            value={currency}
            onChange={(e) => onCurrencyChange(e.target.value as SupportedCurrency)}
            className="h-9 px-2.5 rounded-lg border border-[#E5E7EB] bg-white text-xs font-medium text-[#0F172A] ml-auto"
          >
            <option value="INR">INR (₹)</option>
            <option value="USD">USD ($)</option>
            <option value="EUR">EUR (€)</option>
            <option value="GBP">GBP (£)</option>
          </select>
        )}
      </div>
    </div>
  );
}
