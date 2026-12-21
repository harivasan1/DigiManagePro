import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  GripVertical,
  Info,
  Lock,
  Mail,
  Phone,
  ShieldAlert,
  User,
  Users,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { fetchLeads, moveLeadStage, updateLeadOwnerOrNote } from '../services/stage4Service';
import type { ConsentStatus, CrmLead, LeadStage, PlatformVsCrmSummary } from '../types/stage4';
import { maskEmail, maskPhone } from '../utils/workspaceShortcuts';
import {
  Badge,
  Breadcrumbs,
  Button,
  Drawer,
  EmptyState,
  Input,
  PageErrorState,
  PageLoadingState,
  PageStateBar,
  PartialDataBanner,
  PermissionDeniedState,
  Select,
  Tabs,
} from '../components/ui';

const STAGES: LeadStage[] = ['New', 'Contacted', 'Qualified', 'Proposal', 'Won', 'Lost'];
const OWNERS = ['Arjun Nair', 'Divya Krishnan', 'Ananya Sharma', 'Rohan Mehta'];

function priorityVariant(p: CrmLead['priority']) {
  return p === 'High' ? 'error' : p === 'Medium' ? 'warning' : 'neutral';
}

function consentVariant(c: CrmLead['consentStatus']) {
  return c === 'Granted' ? 'success' : c === 'Pending' ? 'warning' : 'error';
}

export function LeadsCrmPage() {
  const { role, roleProfile, can, deniedReason, previewState, setPreviewState, pushToast } = useWorkspace();
  const [leads, setLeads] = useState<CrmLead[]>([]);
  const [comparison, setComparison] = useState<PlatformVsCrmSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [stageFilter, setStageFilter] = useState<'All' | LeadStage>('All');
  const [consentFilter, setConsentFilter] = useState<'All' | ConsentStatus>('All');
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<LeadStage | null>(null);
  const [noteInput, setNoteInput] = useState('');

  const canView = can('crm:view');
  const canManage = can('crm:manage');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchLeads();
      setLeads(res.leads);
      setComparison(res.comparison);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Lead CRM.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredLeads = leads.filter((l) => {
    if (stageFilter !== 'All' && l.stage !== stageFilter) return false;
    if (consentFilter !== 'All' && l.consentStatus !== consentFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      l.name.toLowerCase().includes(q) ||
      l.company.toLowerCase().includes(q) ||
      l.utmCampaign.toLowerCase().includes(q) ||
      l.clientName.toLowerCase().includes(q)
    );
  });

  const selectedLead = leads.find((l) => l.id === selectedLeadId) ?? null;

  const handleMove = async (leadId: string, nextStage: LeadStage) => {
    if (!canManage) {
      pushToast({ title: 'Read-only CRM access', description: deniedReason('crm:manage'), variant: 'warning' });
      return;
    }
    const target = leads.find((l) => l.id === leadId);
    if (!target || target.stage === nextStage) return;
    const previous = leads;
    setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, stage: nextStage } : l)));
    try {
      const updated = await moveLeadStage(leadId, nextStage, roleProfile.userName, role);
      setLeads(updated);
      pushToast({
        title: `Moved ${target.name} to ${nextStage}`,
        description: 'Activity timeline and Audit Log updated (DEMO).',
        variant: 'success',
      });
    } catch (err) {
      setLeads(previous);
      pushToast({
        title: 'Stage move reverted',
        description: err instanceof Error ? err.message : 'Could not save stage change.',
        variant: 'error',
      });
    }
  };

  const handleSaveNote = async () => {
    if (!selectedLead || !noteInput.trim() || !canManage) return;
    const updated = await updateLeadOwnerOrNote(
      selectedLead.id,
      { note: noteInput },
      roleProfile.userName
    );
    setLeads(updated);
    setNoteInput('');
    pushToast({ title: 'Activity note added', variant: 'success' });
  };

  const handleOwnerChange = async (owner: string) => {
    if (!selectedLead || !canManage) return;
    const updated = await updateLeadOwnerOrNote(selectedLead.id, { owner }, roleProfile.userName);
    setLeads(updated);
    pushToast({ title: `Assigned to ${owner}`, variant: 'info' });
  };

  const effectiveDenied = previewState === 'denied' || !canView;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <Breadcrumbs items={[{ label: 'Overview', to: '/' }, { label: 'Leads (CRM)' }]} />
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-[32px] leading-tight font-semibold tracking-tight text-[#0F172A]">
              Lead CRM Pipeline
            </h1>
            <Badge variant="brand">DEMO DATA</Badge>
            {!canManage && canView && <Badge variant="neutral">Read-only</Badge>}
          </div>
          <p className="text-sm text-[#64748B]">
            Drag and drop cards across stages (or change stage inside the drawer using keyboard controls). Platform conversions and CRM-confirmed leads are strictly separated.
          </p>
        </div>
        <div className="w-full sm:w-64">
          <Input
            aria-label="Filter leads"
            placeholder="Search lead, company, UTM..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <PageStateBar value={previewState} onChange={setPreviewState} />

      {effectiveDenied ? (
        <PermissionDeniedState
          description={deniedReason('crm:view')}
          onResetState={previewState === 'denied' ? () => setPreviewState('ready') : undefined}
        />
      ) : previewState === 'loading' || loading ? (
        <PageLoadingState />
      ) : previewState === 'error' || error ? (
        <PageErrorState
          title="Unable to load Lead CRM"
          description={error ?? 'Simulated CRM read failure.'}
          onRetry={() => {
            setPreviewState('ready');
            void loadData();
          }}
        />
      ) : previewState === 'empty' ? (
        <EmptyState
          icon={<Users className="w-6 h-6" aria-hidden="true" />}
          title="No leads in pipeline"
          description="Leads captured from web forms, ad extensions, or CSV imports will appear here with consent metadata."
          action={<Button onClick={() => setPreviewState('ready')}>Load DEMO Pipeline</Button>}
        />
      ) : (
        <div className="space-y-5">
          {previewState === 'partial' && (
            <PartialDataBanner sources="Offline CRM sync paused for 1 brand · Meta Lead Form duplicates awaiting review" />
          )}

          {/* Platform conversions vs CRM-confirmed leads separation */}
          {comparison && (
            <section aria-label="Platform conversions versus CRM confirmed leads" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="dmp-card p-4 space-y-1">
                <p className="text-xs text-[#64748B]">Platform Conversions (Ad Pixels)</p>
                <p className="text-2xl font-semibold text-[#0F172A] tabular-nums">{comparison.platformReportedConversions}</p>
                <p className="text-[11px] text-[#64748B]">Google + Meta reported</p>
              </div>
              <div className="dmp-card p-4 space-y-1">
                <p className="text-xs text-[#64748B]">CRM-Confirmed Leads</p>
                <p className="text-2xl font-semibold text-[#0F172A] tabular-nums">{comparison.crmConfirmedLeads}</p>
                <p className="text-[11px] text-[#0F766E]">Deduplicated in workspace</p>
              </div>
              <div className="dmp-card p-4 space-y-1">
                <p className="text-xs text-[#64748B]">Qualified / Proposal / Won</p>
                <p className="text-2xl font-semibold text-[#0F172A] tabular-nums">{comparison.qualifiedLeads}</p>
                <p className="text-[11px] text-[#64748B]">Sales-verified pipeline</p>
              </div>
              <div className="dmp-card p-4 space-y-1">
                <p className="text-xs text-[#64748B]">Won Deals</p>
                <p className="text-2xl font-semibold text-[#0F172A] tabular-nums">{comparison.wonDeals}</p>
                <p className="text-[11px] text-[#64748B]">Closed revenue records</p>
              </div>
              <div className="sm:col-span-2 xl:col-span-4 rounded-xl border border-indigo-200 bg-indigo-50/60 px-4 py-2.5 text-xs text-[#312E81] flex items-start gap-2">
                <Info className="w-4 h-4 text-[#4F46E5] shrink-0 mt-0.5" aria-hidden="true" />
                <p>{comparison.note}</p>
              </div>
            </section>
          )}

          {!canManage && (
            <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-4 py-2.5 text-xs text-[#64748B] flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{deniedReason('crm:manage')}</span>
            </div>
          )}

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <Tabs
              activeId={viewMode}
              onChange={(v) => setViewMode(v as 'kanban' | 'list')}
              items={[
                { id: 'kanban', label: 'Kanban Board', count: filteredLeads.length },
                { id: 'list', label: 'List View', count: filteredLeads.length },
              ]}
            />
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                aria-label="Filter leads by stage"
                value={stageFilter}
                onChange={(e) => setStageFilter(e.target.value as typeof stageFilter)}
                className="h-9 px-2.5 rounded-lg border border-[#E5E7EB] bg-white text-[#0F172A] font-medium"
              >
                <option value="All">All stages</option>
                {STAGES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <select
                aria-label="Filter leads by consent status"
                value={consentFilter}
                onChange={(e) => setConsentFilter(e.target.value as typeof consentFilter)}
                className="h-9 px-2.5 rounded-lg border border-[#E5E7EB] bg-white text-[#0F172A] font-medium"
              >
                <option value="All">All consent</option>
                <option value="Granted">Granted</option>
                <option value="Pending">Pending</option>
                <option value="Withdrawn">Withdrawn</option>
              </select>
            </div>
          </div>

          {viewMode === 'list' ? (
            <section className="dmp-card overflow-hidden" aria-label="CRM leads list view">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#F8FAFC] border-b border-[#E5E7EB] text-[#64748B]">
                    <tr>
                      <th className="py-2.5 px-4 font-medium">Lead / Company</th>
                      <th className="py-2.5 px-3 font-medium">Stage</th>
                      <th className="py-2.5 px-3 font-medium">Email {!canManage && '(masked)'}</th>
                      <th className="py-2.5 px-3 font-medium">Phone {!canManage && '(masked)'}</th>
                      <th className="py-2.5 px-3 font-medium">Consent</th>
                      <th className="py-2.5 px-3 font-medium">UTM Source</th>
                      <th className="py-2.5 px-4 font-medium text-right">Due</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {filteredLeads.map((lead) => (
                      <tr
                        key={lead.id}
                        onClick={() => setSelectedLeadId(lead.id)}
                        className="hover:bg-[#F8FAFC] cursor-pointer"
                      >
                        <td className="py-3 px-4">
                          <p className="font-semibold text-[#0F172A]">{lead.name}</p>
                          <p className="text-[#64748B]">{lead.company} · {lead.clientName}</p>
                        </td>
                        <td className="py-3 px-3"><Badge variant="neutral">{lead.stage}</Badge></td>
                        <td className="py-3 px-3 font-mono text-[#334155]">{canManage ? lead.email : maskEmail(lead.email)}</td>
                        <td className="py-3 px-3 tabular-nums text-[#334155]">{canManage ? lead.phone : maskPhone(lead.phone)}</td>
                        <td className="py-3 px-3"><Badge variant={consentVariant(lead.consentStatus)}>{lead.consentStatus}</Badge></td>
                        <td className="py-3 px-3 text-[#475569]">{lead.utmSource}</td>
                        <td className="py-3 px-4 text-right tabular-nums text-[#64748B]">{lead.dueDate}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : (
          /* Kanban board (horizontal scroll on small viewports) */
          <div className="flex gap-4 overflow-x-auto pb-3" role="region" aria-label="CRM Kanban pipeline board">
            {STAGES.map((stage) => {
              const stageLeads = filteredLeads.filter((l) => l.stage === stage);
              const isDropActive = dragOverStage === stage;
              return (
                <div
                  key={stage}
                  onDragOver={(e) => {
                    if (!canManage) return;
                    e.preventDefault();
                    setDragOverStage(stage);
                  }}
                  onDragLeave={() => setDragOverStage(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOverStage(null);
                    if (draggingId) {
                      void handleMove(draggingId, stage);
                      setDraggingId(null);
                    }
                  }}
                  className={`w-72 shrink-0 rounded-xl border border-t-[3px] p-3 space-y-3 transition-colors ${
                    stage === 'New'
                      ? 'border-t-[#2563EB]'
                      : stage === 'Contacted'
                      ? 'border-t-[#F59E0B]'
                      : stage === 'Qualified'
                      ? 'border-t-[#16A34A]'
                      : stage === 'Proposal'
                      ? 'border-t-[#7C3AED]'
                      : stage === 'Won'
                      ? 'border-t-[#0D9488]'
                      : 'border-t-[#DC2626]'
                  } ${
                    isDropActive ? 'border-[#4F46E5] bg-indigo-50/50' : 'border-[#E5E7EB] bg-[#F8FAFC]'
                  }`}
                >
                  <div className="flex items-center justify-between px-1">
                    <h2 className="text-sm font-semibold text-[#0F172A]">{stage}</h2>
                    <Badge variant="neutral">{stageLeads.length}</Badge>
                  </div>

                  {stageLeads.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-[#CBD5E1] p-4 text-center text-xs text-[#94A3B8]">
                      No leads in {stage}
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {stageLeads.map((lead) => (
                        <div
                          key={lead.id}
                          draggable={canManage}
                          onDragStart={() => setDraggingId(lead.id)}
                          onDragEnd={() => {
                            setDraggingId(null);
                            setDragOverStage(null);
                          }}
                          className={`rounded-xl bg-white border border-[#E5E7EB] p-3.5 space-y-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-[#CBD5E1] transition-colors ${
                            canManage ? 'cursor-grab active:cursor-grabbing' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="w-8 h-8 rounded-full bg-indigo-50 text-[#4338CA] text-xs font-semibold inline-flex items-center justify-center shrink-0">
                              {lead.name.charAt(0)}
                            </span>
                            <button
                              type="button"
                              onClick={() => setSelectedLeadId(lead.id)}
                              className="text-left min-w-0 flex-1 focus-visible:outline-2 focus-visible:outline-[#4F46E5] rounded"
                            >
                              <p className="text-sm font-semibold text-[#0F172A] truncate hover:text-[#4F46E5]">
                                {lead.name}
                              </p>
                              <p className="text-xs text-[#64748B] truncate">{lead.company}</p>
                            </button>
                            {canManage && <GripVertical className="w-4 h-4 text-[#94A3B8] shrink-0" aria-hidden="true" />}
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            <Badge variant={priorityVariant(lead.priority)}>{lead.priority}</Badge>
                            <Badge variant={consentVariant(lead.consentStatus)}>Consent: {lead.consentStatus}</Badge>
                            {lead.duplicateOfId && (
                              <Badge variant="warning" icon={<AlertTriangle className="w-3 h-3" aria-hidden="true" />}>
                                Duplicate
                              </Badge>
                            )}
                          </div>

                          <div className="text-[11px] text-[#64748B] space-y-1 pt-1 border-t border-[#F1F5F9]">
                            <p className="truncate">
                              <span className="font-medium text-[#334155]">{lead.utmSource}</span> · {lead.utmCampaign}
                            </p>
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate">{lead.owner}</span>
                              <span className="tabular-nums shrink-0">{lead.dueDate}</span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => setSelectedLeadId(lead.id)}
                            className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#4F46E5] hover:text-[#4338CA] py-1 rounded-md hover:bg-indigo-50 transition-colors"
                          >
                            <span>View details</span>
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          )}
        </div>
      )}

      {/* Lead Detail Drawer */}
      <Drawer
        open={Boolean(selectedLead)}
        onClose={() => setSelectedLeadId(null)}
        title={selectedLead?.name ?? ''}
        subtitle={selectedLead ? `${selectedLead.company} · ${selectedLead.clientName}` : undefined}
        footer={
          <Button variant="secondary" onClick={() => setSelectedLeadId(null)}>
            Close
          </Button>
        }
      >
        {selectedLead && (
          <div className="space-y-5 text-sm">
            {selectedLead.duplicateOfId && (
              <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-[#78350F] space-y-2">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">Potential duplicate detected</p>
                    <p className="mt-0.5">{selectedLead.duplicateReason}</p>
                  </div>
                </div>
                <div className="rounded-md border border-amber-200 bg-white/80 p-2 text-[11px] text-[#334155]">
                  <p className="font-semibold text-[#0F172A]">Duplicate merge preview (DEMO)</p>
                  <p className="mt-0.5">
                    Target record ID: <span className="font-mono">{selectedLead.duplicateOfId}</span>. Merging keeps earliest consent timestamp and combines activity notes (no live merge executed).
                  </p>
                </div>
              </div>
            )}

            <div className="rounded-lg border border-indigo-200 bg-indigo-50/50 p-3 text-xs text-[#312E81] space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">AI-generated summary (demo)</span>
                <Badge variant="brand">AI-generated</Badge>
              </div>
              <p className="text-[#334155]">
                {`${selectedLead.name} from ${selectedLead.company} entered via ${selectedLead.utmSource} (${selectedLead.utmCampaign}) and is currently in ${selectedLead.stage}. Consent is ${selectedLead.consentStatus}. Follow up by ${selectedLead.dueDate}.`}
              </p>
            </div>

            {selectedLead.consentStatus === 'Withdrawn' && (
              <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-[#991B1B] flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Outreach blocked — Consent Withdrawn</p>
                  <p className="mt-0.5">Do not call, email, or WhatsApp this contact for promotional follow-up.</p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label="Pipeline Stage (Keyboard Move)"
                value={selectedLead.stage}
                disabled={!canManage}
                onChange={(e) => void handleMove(selectedLead.id, e.target.value as LeadStage)}
                options={STAGES.map((s) => ({ value: s, label: s }))}
              />
              <Select
                label="Assigned Owner"
                value={selectedLead.owner}
                disabled={!canManage}
                onChange={(e) => void handleOwnerChange(e.target.value)}
                options={OWNERS.map((o) => ({ value: o, label: o }))}
              />
            </div>

            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] p-2.5">
                <dt className="text-[#64748B] flex items-center gap-1"><Mail className="w-3 h-3" /> Email</dt>
                <dd className="font-medium text-[#0F172A] mt-0.5 break-all">{canManage ? selectedLead.email : maskEmail(selectedLead.email)}</dd>
              </div>
              <div className="rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] p-2.5">
                <dt className="text-[#64748B] flex items-center gap-1"><Phone className="w-3 h-3" /> Phone</dt>
                <dd className="font-medium text-[#0F172A] mt-0.5 tabular-nums">{canManage ? selectedLead.phone : maskPhone(selectedLead.phone)}</dd>
              </div>
              <div className="rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] p-2.5">
                <dt className="text-[#64748B] flex items-center gap-1"><Calendar className="w-3 h-3" /> Follow-up Due</dt>
                <dd className="font-medium text-[#0F172A] mt-0.5 tabular-nums">{selectedLead.dueDate}</dd>
              </div>
              <div className="rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] p-2.5">
                <dt className="text-[#64748B] flex items-center gap-1"><User className="w-3 h-3" /> Est. Value</dt>
                <dd className="font-medium text-[#0F172A] mt-0.5 tabular-nums">
                  ₹{selectedLead.estimatedValueInr.toLocaleString('en-IN')}
                </dd>
              </div>
            </dl>

            <div className="rounded-lg border border-[#E5E7EB] p-3 space-y-1.5 text-xs">
              <p className="font-semibold text-[#0F172A]">Attribution & Consent Metadata</p>
              <p className="text-[#334155]">
                Source: <strong>{selectedLead.utmSource}</strong> · Medium: <strong>{selectedLead.utmMedium}</strong> · Campaign: <strong>{selectedLead.utmCampaign}</strong>
              </p>
              <p className="text-[#64748B]">
                Consent: <Badge variant={consentVariant(selectedLead.consentStatus)}>{selectedLead.consentStatus}</Badge> (updated {selectedLead.consentUpdatedAt})
              </p>
            </div>

            {canManage && (
              <div className="space-y-2">
                <Input
                  label="Add Activity Note"
                  placeholder="Log call summary or follow-up update..."
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                />
                <Button size="sm" onClick={() => void handleSaveNote()} disabled={!noteInput.trim()}>
                  Save Note
                </Button>
              </div>
            )}

            <div className="space-y-2.5 pt-2 border-t border-[#E5E7EB]">
              <h3 className="text-xs font-semibold text-[#0F172A]">Activity Timeline</h3>
              <ul className="space-y-2.5">
                {selectedLead.activities.map((act) => (
                  <li key={act.id} className="rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] p-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2 text-[#64748B]">
                      <span className="font-medium text-[#0F172A] inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-[#14B8A6]" aria-hidden="true" />
                        {act.actor}
                      </span>
                      <span className="tabular-nums">{act.timestamp}</span>
                    </div>
                    <p className="text-[#334155] mt-1">{act.summary}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
