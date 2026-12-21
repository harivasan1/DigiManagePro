import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Download,
  Info,
  Search,
  Table2,
} from 'lucide-react';
import type { DemoKpiItem } from '../../types/app';
import { FreshnessBadge, Skeleton, Tooltip } from './Feedback';

export function KpiCard({
  item,
  loading = false,
}: {
  item: DemoKpiItem;
  loading?: boolean;
}) {
  if (loading) {
    return (
      <div className="dmp-card p-5 space-y-3">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-8 w-36" />
        <Skeleton className="h-3 w-full" />
      </div>
    );
  }

  const deltaColor =
    item.deltaDirection === 'neutral'
      ? 'text-[#64748B]'
      : item.deltaGood
      ? 'text-[#16A34A]'
      : 'text-[#DC2626]';

  return (
    <article className="dmp-card dmp-card-interactive p-5 flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <h3 className="text-xs font-medium text-[#64748B] truncate">{item.label}</h3>
          <Tooltip
            align="left"
            content={
              <div className="space-y-1.5">
                <p className="font-medium text-white">{item.label}</p>
                <p className="text-slate-200">{item.meta.definition}</p>
                <p className="text-slate-300 pt-1 border-t border-slate-700">
                  Source: {item.meta.source}
                  <br />
                  Range: {item.meta.dateRange}
                  <br />
                  TZ: {item.meta.timezone}
                  {item.meta.currency ? ` · Currency: ${item.meta.currency}` : ''}
                  {item.meta.attributionWindow ? ` · Window: ${item.meta.attributionWindow}` : ''}
                  <br />
                  Updated: {item.meta.lastUpdated}
                </p>
              </div>
            }
          >
            <button
              type="button"
              aria-label={`Metric definition for ${item.label}`}
              className="text-[#94A3B8] hover:text-[#4F46E5] transition-colors shrink-0"
            >
              <Info className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </Tooltip>
        </div>
        <FreshnessBadge freshness={item.meta.freshness} />
      </div>

      <div>
        <p className="text-2xl font-semibold tracking-tight text-[#0F172A] tabular-nums">
          {item.value}
        </p>
        <p className={`mt-1 text-xs font-medium inline-flex items-center gap-1 tabular-nums ${deltaColor}`}>
          {item.deltaDirection === 'up' && <ArrowUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
          {item.deltaDirection === 'down' && <ArrowDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
          <span>{item.deltaLabel}</span>
        </p>
      </div>

      <div className="pt-3 border-t border-[#F1F5F9] space-y-0.5 text-xs text-[#64748B]">
        <p className="truncate">
          {item.meta.source} · {item.meta.timezone}
        </p>
        <p className="truncate tabular-nums">
          Updated {item.meta.lastUpdated}
          {item.meta.governanceNote ? ` · ${item.meta.governanceNote}` : ''}
        </p>
      </div>
    </article>
  );
}

export function ChartCard({
  title,
  subtitle,
  metaLine,
  chart,
  tableAlt,
}: {
  title: string;
  subtitle?: string;
  metaLine: string;
  chart: ReactNode;
  tableAlt: ReactNode;
}) {
  const [mode, setMode] = useState<'chart' | 'table'>('chart');

  return (
    <section className="dmp-card p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-[#0F172A]">{title}</h3>
          {subtitle && <p className="text-xs text-[#64748B] mt-0.5">{subtitle}</p>}
        </div>
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F1F5F9] border border-[#E5E7EB] self-start shrink-0">
          <button
            type="button"
            onClick={() => setMode('chart')}
            aria-pressed={mode === 'chart'}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              mode === 'chart' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#64748B] hover:text-[#0F172A]'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Chart</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('table')}
            aria-pressed={mode === 'table'}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              mode === 'table' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#64748B] hover:text-[#0F172A]'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Table</span>
          </button>
        </div>
      </div>

      <div className="min-w-0">{mode === 'chart' ? chart : tableAlt}</div>

      <p className="text-xs text-[#64748B] pt-3 border-t border-[#F1F5F9] tabular-nums">{metaLine}</p>
    </section>
  );
}

export interface DataTableColumn<T> {
  key: string;
  label: string;
  align?: 'left' | 'right';
  sortable?: boolean;
  defaultVisible?: boolean;
  sortValue?: (row: T) => string | number;
  csvValue?: (row: T) => string | number;
  render: (row: T) => ReactNode;
}

export function DataTable<T extends { id: string }>({
  data,
  columns,
  searchPlaceholder = 'Search rows...',
  getSearchText,
  pageSize = 4,
  emptyTitle = 'No matching rows',
  emptyDescription = 'Try adjusting your search or filter settings.',
  onRowClick,
  enableDensityToggle = false,
  enableCsvExport = false,
  onExportCsv,
  enableSelection = false,
  renderMobileCard,
}: {
  data: T[];
  columns: DataTableColumn<T>[];
  searchPlaceholder?: string;
  getSearchText: (row: T) => string;
  pageSize?: number;
  emptyTitle?: string;
  emptyDescription?: string;
  onRowClick?: (row: T) => void;
  enableDensityToggle?: boolean;
  enableCsvExport?: boolean;
  onExportCsv?: (visibleRows: T[], visibleColumns: DataTableColumn<T>[]) => void;
  enableSelection?: boolean;
  renderMobileCard?: (row: T) => ReactNode;
}) {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [density, setDensity] = useState<'comfortable' | 'compact'>('comfortable');
  const [showChooser, setShowChooser] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [visibleKeys, setVisibleKeys] = useState<string[]>(() =>
    columns.filter((c) => c.defaultVisible !== false).map((c) => c.key)
  );

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQuery(query), 120);
    return () => window.clearTimeout(t);
  }, [query]);

  const activeColumns = useMemo(
    () => columns.filter((c) => visibleKeys.includes(c.key)),
    [columns, visibleKeys]
  );

  const filtered = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    const list = q ? data.filter((r) => getSearchText(r).toLowerCase().includes(q)) : data;
    if (!sortKey) return list;
    const col = columns.find((c) => c.key === sortKey);
    if (!col || !col.sortValue) return list;
    return [...list].sort((a, b) => {
      const va = col.sortValue!(a);
      const vb = col.sortValue!(b);
      if (typeof va === 'number' && typeof vb === 'number') {
        return sortDir === 'asc' ? va - vb : vb - va;
      }
      return sortDir === 'asc'
        ? String(va).localeCompare(String(vb))
        : String(vb).localeCompare(String(va));
    });
  }, [data, debouncedQuery, getSearchText, sortKey, sortDir, columns]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
    setPage(1);
  };

  const toggleColumn = (key: string) => {
    setVisibleKeys((prev) => {
      if (prev.includes(key)) {
        if (prev.length <= 1) return prev;
        return prev.filter((k) => k !== key);
      }
      return [...prev, key];
    });
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const allPageSelected = pagedRows.length > 0 && pagedRows.every((r) => selectedIds.includes(r.id));
  const toggleSelectAllPage = () => {
    if (allPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pagedRows.some((r) => r.id === id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pagedRows.map((r) => r.id)])));
    }
  };

  const cellPadY = density === 'compact' ? 'py-1.5' : 'py-3';

  return (
    <div className="dmp-card overflow-hidden">
      <div className="px-4 py-3 border-b border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="w-full h-9 pl-9 pr-3 text-xs rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] text-[#0F172A] placeholder:text-[#94A3B8] focus:bg-white focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {enableSelection && selectedIds.length > 0 && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-indigo-50 text-xs font-medium text-[#4F46E5]">
              {selectedIds.length} selected (read-only)
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="underline ml-1 hover:text-[#4338CA]"
              >
                Clear
              </button>
            </span>
          )}

          {enableDensityToggle && (
            <div className="inline-flex rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-0.5" role="group" aria-label="Table density">
              {(['comfortable', 'compact'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={density === d}
                  onClick={() => setDensity(d)}
                  className={`px-2 py-1 rounded text-[11px] font-medium capitalize transition-colors ${
                    density === d ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          )}

          {enableCsvExport && onExportCsv && (
            <button
              type="button"
              onClick={() => onExportCsv(filtered, activeColumns)}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#334155] whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-[#64748B]" aria-hidden="true" />
              <span>Export CSV ({filtered.length})</span>
            </button>
          )}

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowChooser((v) => !v)}
              aria-expanded={showChooser}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#334155] whitespace-nowrap"
            >
              <Columns3 className="w-3.5 h-3.5 text-[#64748B]" aria-hidden="true" />
              <span>Columns ({activeColumns.length})</span>
            </button>

            {showChooser && (
              <div className="absolute right-0 mt-1.5 w-52 z-30 rounded-xl border border-[#E5E7EB] bg-white shadow-[0_10px_25px_-5px_rgba(15,23,42,0.1)] p-2 space-y-1 dmp-animate-in">
                <p className="px-2 py-1 text-xs font-medium text-[#64748B]">Toggle columns</p>
                {columns.map((c) => {
                  const checked = visibleKeys.includes(c.key);
                  return (
                    <label
                      key={c.key}
                      className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-[#334155] hover:bg-[#F8FAFC] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleColumn(c.key)}
                        className="rounded border-[#CBD5E1] text-[#4F46E5] focus:ring-[#4F46E5]"
                      />
                      <span className="truncate">{c.label}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile card view when renderer is supplied */}
      {renderMobileCard && (
        <div className="md:hidden divide-y divide-[#F1F5F9]">
          {pagedRows.length === 0 ? (
            <div className="py-10 px-4 text-center">
              <p className="text-sm font-medium text-[#0F172A]">{emptyTitle}</p>
              <p className="text-xs text-[#64748B] mt-1">{emptyDescription}</p>
            </div>
          ) : (
            pagedRows.map((row) => (
              <div
                key={row.id}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={`p-4 ${onRowClick ? 'hover:bg-[#F8FAFC] cursor-pointer' : ''}`}
              >
                {renderMobileCard(row)}
              </div>
            ))
          )}
        </div>
      )}

      <div className={`${renderMobileCard ? 'hidden md:block' : 'block'} overflow-x-auto max-h-[600px]`}>
        <table className="w-full text-left border-collapse">
          <thead className="bg-[#F8FAFC] border-b border-[#E5E7EB] text-xs text-[#64748B] sticky top-0 z-10">
            <tr>
              {enableSelection && (
                <th className="py-2.5 pl-4 pr-2 w-9 sticky left-0 z-20 bg-[#F8FAFC]">
                  <input
                    type="checkbox"
                    aria-label="Select all rows on page"
                    checked={allPageSelected}
                    onChange={toggleSelectAllPage}
                    className="rounded border-[#CBD5E1] accent-[#4F46E5]"
                  />
                </th>
              )}
              {activeColumns.map((col, idx) => {
                const ariaSort =
                  sortKey === col.key ? (sortDir === 'asc' ? 'ascending' : 'descending') : col.sortable ? 'none' : undefined;
                const isFirstSticky = idx === 0 && !enableSelection;
                return (
                  <th
                    key={col.key}
                    aria-sort={ariaSort}
                    className={`py-2.5 px-4 font-medium whitespace-nowrap ${
                      col.align === 'right' ? 'text-right' : 'text-left'
                    } ${isFirstSticky ? 'sticky left-0 z-20 bg-[#F8FAFC]' : ''}`}
                  >
                    {col.sortable ? (
                      <button
                        type="button"
                        onClick={() => handleSort(col.key)}
                        className={`inline-flex items-center gap-1 hover:text-[#0F172A] transition-colors cursor-pointer ${
                          col.align === 'right' ? 'flex-row-reverse' : ''
                        }`}
                      >
                        <span>{col.label}</span>
                        {sortKey === col.key ? (
                          sortDir === 'asc' ? (
                            <ArrowUp className="w-3.5 h-3.5 text-[#4F46E5]" aria-hidden="true" />
                          ) : (
                            <ArrowDown className="w-3.5 h-3.5 text-[#4F46E5]" aria-hidden="true" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3 h-3 opacity-60" aria-hidden="true" />
                        )}
                      </button>
                    ) : (
                      col.label
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9] text-sm text-[#334155]">
            {pagedRows.length === 0 ? (
              <tr>
                <td colSpan={activeColumns.length + (enableSelection ? 1 : 0)} className="py-10 px-4 text-center">
                  <p className="text-sm font-medium text-[#0F172A]">{emptyTitle}</p>
                  <p className="text-xs text-[#64748B] mt-1">{emptyDescription}</p>
                </td>
              </tr>
            ) : (
              pagedRows.map((row) => (
                <tr
                  key={row.id}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={`transition-colors duration-150 ${
                    onRowClick ? 'hover:bg-[#F8FAFC] cursor-pointer' : 'hover:bg-[#F8FAFC]/60'
                  }`}
                >
                  {enableSelection && (
                    <td
                      className={`${cellPadY} pl-4 pr-2 sticky left-0 bg-white`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        aria-label={`Select row ${row.id}`}
                        checked={selectedIds.includes(row.id)}
                        onChange={() => toggleSelectRow(row.id)}
                        className="rounded border-[#CBD5E1] accent-[#4F46E5]"
                      />
                    </td>
                  )}
                  {activeColumns.map((col, idx) => {
                    const isFirstSticky = idx === 0 && !enableSelection;
                    return (
                      <td
                        key={col.key}
                        className={`${cellPadY} px-4 whitespace-nowrap ${
                          col.align === 'right' ? 'text-right tabular-nums' : ''
                        } ${isFirstSticky ? 'sticky left-0 bg-white' : ''}`}
                      >
                        {col.render(row)}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="px-4 py-3 border-t border-[#E5E7EB] bg-[#F8FAFC] flex items-center justify-between gap-3 text-xs text-[#64748B]">
        <span className="tabular-nums">
          Showing {filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
          {Math.min(safePage * pageSize, filtered.length)} of {filtered.length}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            aria-label="Previous page"
            className="h-9 w-9 sm:h-8 sm:w-8 rounded-lg border border-[#E5E7EB] bg-white flex items-center justify-center text-[#334155] hover:bg-[#F1F5F9] disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <span className="px-2 tabular-nums font-medium text-[#0F172A]">
            {safePage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            aria-label="Next page"
            className="h-9 w-9 sm:h-8 sm:w-8 rounded-lg border border-[#E5E7EB] bg-white flex items-center justify-center text-[#334155] hover:bg-[#F1F5F9] disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
