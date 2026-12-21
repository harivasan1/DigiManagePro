import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Layers, ShieldCheck } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { ANALYTICS_MODULES } from '../services/moduleBlueprintData';
import {
  Badge,
  Breadcrumbs,
  Button,
  EmptyState,
  PageErrorState,
  PageLoadingState,
  PageStateBar,
  PartialDataBanner,
  PermissionDeniedState,
  Tabs,
} from '../components/ui';

export function ModuleBlueprintPage() {
  const { role, previewState, setPreviewState } = useWorkspace();
  const [filter, setFilter] = useState<'all' | 'MVP' | 'Later'>('all');
  const [expandedId, setExpandedId] = useState<number>(1);

  const filtered = useMemo(
    () => (filter === 'all' ? ANALYTICS_MODULES : ANALYTICS_MODULES.filter((m) => m.phase === filter)),
    [filter]
  );

  const mvpCount = ANALYTICS_MODULES.filter((m) => m.phase === 'MVP').length;
  const laterCount = ANALYTICS_MODULES.filter((m) => m.phase === 'Later').length;

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Breadcrumbs items={[{ label: 'DigiManagePro', to: '/' }, { label: '14 Analytics Modules Blueprint' }]} />
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl sm:text-[32px] leading-tight font-semibold tracking-tight text-[#0F172A]">
            Dashboard &amp; Data Analysis Modules
          </h1>
          <Badge variant="brand">DEMO DATA</Badge>
        </div>
        <p className="text-sm text-[#64748B] max-w-3xl">
          Complete architectural specification for all 14 analytics modules separating MVP from Later phases, including
          purpose, roles, data sources, metric definitions, charts, filters, drill-downs, actions, states, refresh
          frequency, and acceptance criteria.
        </p>
      </div>

      <PageStateBar value={previewState} onChange={setPreviewState} />

      {previewState === 'loading' && <PageLoadingState />}
      {previewState === 'error' && <PageErrorState onRetry={() => setPreviewState('ready')} />}
      {previewState === 'denied' && (
        <PermissionDeniedState
          description={`Simulated 403 Permission Denied view for ${role}.`}
          onResetState={() => setPreviewState('ready')}
        />
      )}
      {previewState === 'empty' && (
        <EmptyState
          icon={<Layers className="w-6 h-6" aria-hidden="true" />}
          title="No analytics module specs selected"
          description="Reset filters to inspect all 14 MVP and Later analytics modules."
          action={<Button onClick={() => setPreviewState('ready')}>Show All Modules</Button>}
        />
      )}

      {(previewState === 'ready' || previewState === 'partial') && (
        <div className="space-y-6 dmp-animate-in">
          {previewState === 'partial' && (
            <PartialDataBanner
              sources="Modules 6, 7, 10, and 12 are marked Later / approval-gated"
              onDismiss={() => setPreviewState('ready')}
            />
          )}

          {/* Mandatory Data Governance Strip */}
          <div className="dmp-card px-5 py-4 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#14B8A6] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1 text-xs text-[#334155]">
              <p className="font-semibold text-[#0F172A]">Non-Negotiable Reporting Rules Across All 14 Modules</p>
              <p className="text-[#64748B]">
                Never equate ad clicks with GA4 sessions · Never sum cross-platform reach as unique people · Separate
                platform conversions from CRM-confirmed leads · Always display source, date range, timezone, currency,
                attribution window, and last-updated time.
              </p>
            </div>
          </div>

          <Tabs
            items={[
              { id: 'all', label: 'All Modules', count: ANALYTICS_MODULES.length },
              { id: 'MVP', label: 'MVP', count: mvpCount },
              { id: 'Later', label: 'Later', count: laterCount },
            ]}
            activeId={filter}
            onChange={setFilter}
          />

          <div className="space-y-3">
            {filtered.map((mod) => {
              const open = expandedId === mod.id;
              return (
                <article key={mod.id} className="dmp-card overflow-hidden">
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setExpandedId(open ? -1 : mod.id)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-medium text-[#64748B] tabular-nums">
                          {String(mod.id).padStart(2, '0')}.
                        </span>
                        <h2 className="text-base font-semibold text-[#0F172A]">{mod.name}</h2>
                        <Badge variant={mod.phase === 'MVP' ? 'brand' : 'neutral'}>{mod.phase}</Badge>
                        {mod.gated && <Badge variant="warning">Approval required</Badge>}
                      </div>
                      <p className="text-xs text-[#64748B]">{mod.purpose}</p>
                    </div>
                    {open ? (
                      <ChevronUp className="w-4 h-4 text-[#64748B] shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#64748B] shrink-0" aria-hidden="true" />
                    )}
                  </button>

                  {open && (
                    <div className="px-5 pb-6 pt-2 border-t border-[#F1F5F9] space-y-5 text-xs text-[#334155]">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                        <div>
                          <p className="font-semibold text-[#0F172A] mb-1">User Roles</p>
                          <p className="text-[#64748B]">{mod.roles.join(' · ')}</p>
                        </div>
                        <div>
                          <p className="font-semibold text-[#0F172A] mb-1">Data Sources</p>
                          <p className="text-[#64748B]">{mod.dataSources.join(' · ')}</p>
                        </div>
                        <div>
                          <p className="font-semibold text-[#0F172A] mb-1">Refresh Frequency</p>
                          <p className="text-[#64748B]">{mod.refreshFrequency}</p>
                        </div>
                      </div>

                      <div>
                        <p className="font-semibold text-[#0F172A] mb-2">Metrics &amp; Definitions</p>
                        <div className="divide-y divide-[#F1F5F9] rounded-xl border border-[#E5E7EB] overflow-hidden">
                          {mod.metrics.map((m) => (
                            <div key={m.name} className="px-3.5 py-2.5 bg-white grid grid-cols-1 sm:grid-cols-3 gap-1">
                              <span className="font-medium text-[#0F172A]">{m.name}</span>
                              <span className="sm:col-span-2 text-[#64748B]">{m.definition}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="space-y-1">
                          <p className="font-semibold text-[#0F172A]">Charts</p>
                          <ul className="list-disc pl-4 space-y-1 text-[#64748B]">
                            {mod.charts.map((c) => <li key={c}>{c}</li>)}
                          </ul>
                        </div>
                        <div className="space-y-1">
                          <p className="font-semibold text-[#0F172A]">Filters</p>
                          <ul className="list-disc pl-4 space-y-1 text-[#64748B]">
                            {mod.filters.map((f) => <li key={f}>{f}</li>)}
                          </ul>
                        </div>
                        <div className="space-y-1">
                          <p className="font-semibold text-[#0F172A]">Drill-downs</p>
                          <ul className="list-disc pl-4 space-y-1 text-[#64748B]">
                            {mod.drillDowns.map((d) => <li key={d}>{d}</li>)}
                          </ul>
                        </div>
                        <div className="space-y-1">
                          <p className="font-semibold text-[#0F172A]">Actions</p>
                          <ul className="list-disc pl-4 space-y-1 text-[#64748B]">
                            {mod.actions.map((a) => <li key={a}>{a}</li>)}
                          </ul>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] p-4">
                        <div>
                          <p className="font-semibold text-[#0F172A] mb-1">Empty State</p>
                          <p className="text-[#64748B]">{mod.states.empty}</p>
                        </div>
                        <div>
                          <p className="font-semibold text-[#0F172A] mb-1">Error State</p>
                          <p className="text-[#64748B]">{mod.states.error}</p>
                        </div>
                        <div>
                          <p className="font-semibold text-[#0F172A] mb-1">Partial-Data State</p>
                          <p className="text-[#64748B]">{mod.states.partial}</p>
                        </div>
                      </div>

                      <div>
                        <p className="font-semibold text-[#0F172A] mb-1">Acceptance Criteria</p>
                        <ul className="list-disc pl-4 space-y-1 text-[#334155]">
                          {mod.acceptanceCriteria.map((ac) => <li key={ac}>{ac}</li>)}
                        </ul>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
