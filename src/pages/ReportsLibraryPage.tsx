import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  CalendarClock,
  Eye,
  FileText,
  Lock,
  Palette,
  Plus,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  addScheduledReport,
  fetchReportsLibrary,
  saveWhiteLabelSettings,
} from '../services/stage4Service';
import type {
  ReportTemplate,
  ScheduledReport,
  WhiteLabelSettings,
} from '../types/stage4';
import {
  Badge,
  Breadcrumbs,
  Button,
  EmptyState,
  Input,
  Modal,
  PageErrorState,
  PageLoadingState,
  PageStateBar,
  PartialDataBanner,
  PermissionDeniedState,
  Select,
  Tabs,
} from '../components/ui';

export function ReportsLibraryPage() {
  const { role, roleProfile, can, deniedReason, previewState, setPreviewState, pushToast } = useWorkspace();
  const [activeTab, setActiveTab] = useState<'templates' | 'schedules' | 'whitelabel' | 'portal'>('templates');
  const [templates, setTemplates] = useState<ReportTemplate[]>([]);
  const [schedules, setSchedules] = useState<ScheduledReport[]>([]);
  const [whiteLabel, setWhiteLabel] = useState<WhiteLabelSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [newSchedName, setNewSchedName] = useState('');
  const [newSchedTemplate, setNewSchedTemplate] = useState('tpl_exec');
  const [newSchedClient, setNewSchedClient] = useState('Kaveri Botanics');
  const [newSchedFreq, setNewSchedFreq] = useState<ScheduledReport['frequency']>('Monthly');
  const [newSchedRecipients, setNewSchedRecipients] = useState('priya@kaveribotanics.example');

  const canExport = can('reports:export');
  const canBrand = can('org:manage') || can('clients:manage');
  const canViewCosts = can('costs:view');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchReportsLibrary();
      setTemplates(res.templates);
      setSchedules(res.schedules);
      setWhiteLabel(res.whiteLabel);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load reports library.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleAddSchedule = async (e: FormEvent) => {
    e.preventDefault();
    if (!newSchedName.trim()) return;
    const recipients = newSchedRecipients
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const updated = await addScheduledReport(
      {
        name: newSchedName.trim(),
        templateId: newSchedTemplate,
        clientName: newSchedClient,
        frequency: newSchedFreq,
        recipients: recipients.length > 0 ? recipients : ['stakeholder@client.example'],
        active: true,
      },
      roleProfile.userName,
      role
    );
    setSchedules(updated);
    setScheduleModalOpen(false);
    setNewSchedName('');
    pushToast({
      title: 'Scheduled report queued (DEMO)',
      description: 'No real emails are dispatched in Stage 4.',
      variant: 'success',
    });
  };

  const handleSaveBranding = async (e: FormEvent) => {
    e.preventDefault();
    if (!whiteLabel || !canBrand) return;
    await saveWhiteLabelSettings(whiteLabel, roleProfile.userName, role);
    pushToast({ title: 'White-label branding saved (DEMO)', variant: 'success' });
  };

  const effectiveDenied = previewState === 'denied' || !canExport;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <Breadcrumbs items={[{ label: 'Overview', to: '/' }, { label: 'Reports Library' }]} />
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-[32px] leading-tight font-semibold tracking-tight text-[#0F172A]">
              Reports Library & Client Portal
            </h1>
            <Badge variant="brand">DEMO DATA</Badge>
          </div>
          <p className="text-sm text-[#64748B]">
            Governed report templates, scheduled delivery queues, white-label settings, and a read-only Client Portal preview.
          </p>
        </div>

        <Button
          leftIcon={<Plus className="w-4 h-4" aria-hidden="true" />}
          onClick={() => setScheduleModalOpen(true)}
          disabled={!canExport}
        >
          Schedule Report
        </Button>
      </div>

      <PageStateBar value={previewState} onChange={setPreviewState} />

      {effectiveDenied ? (
        <PermissionDeniedState
          description={deniedReason('reports:export')}
          onResetState={previewState === 'denied' ? () => setPreviewState('ready') : undefined}
        />
      ) : previewState === 'loading' || loading ? (
        <PageLoadingState />
      ) : previewState === 'error' || error ? (
        <PageErrorState
          title="Unable to load Reports Library"
          description={error ?? 'Simulated reporting store failure.'}
          onRetry={() => {
            setPreviewState('ready');
            void loadData();
          }}
        />
      ) : previewState === 'empty' ? (
        <EmptyState
          icon={<FileText className="w-6 h-6" aria-hidden="true" />}
          title="No report templates available"
          description="Save templates or configure scheduled deliveries to share updates with brand stakeholders."
          action={<Button onClick={() => setPreviewState('ready')}>Load DEMO Library</Button>}
        />
      ) : (
        <div className="space-y-5">
          {previewState === 'partial' && (
            <PartialDataBanner sources="White-label custom domain DNS pending · Email dispatch runs in DEMO mode" />
          )}

          <Tabs
            activeId={activeTab}
            onChange={(v) => setActiveTab(v as typeof activeTab)}
            items={[
              { id: 'templates', label: 'Templates', count: templates.length },
              { id: 'schedules', label: 'Scheduled Delivery', count: schedules.length },
              { id: 'whitelabel', label: 'White-Label Settings' },
              { id: 'portal', label: 'Client Portal Preview' },
            ]}
          />

          {activeTab === 'templates' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {templates.map((tpl, idx) => {
                const iconTones = [
                  'bg-blue-50 text-[#2563EB] border-blue-100',
                  'bg-violet-50 text-[#5B21B6] border-violet-100',
                  'bg-teal-50 text-[#0D9488] border-teal-100',
                  'bg-amber-50 text-[#B45309] border-amber-100',
                ];
                return (
                <article key={tpl.id} className="dmp-card dmp-card-interactive p-5 space-y-3 flex flex-col">
                  <div className="flex items-start gap-3">
                    <span className={`w-10 h-10 rounded-xl border inline-flex items-center justify-center shrink-0 ${iconTones[idx % iconTones.length]}`}>
                      <FileText className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge variant="brand">{tpl.category}</Badge>
                        <span className="text-[11px] text-[#64748B] tabular-nums">Last built: {tpl.lastGenerated}</span>
                      </div>
                      <h2 className="text-base font-semibold text-[#0F172A]">{tpl.name}</h2>
                      <p className="text-xs text-[#64748B]">{tpl.description}</p>
                    </div>
                  </div>
                  <ul className="space-y-1 text-xs text-[#334155] list-disc pl-4">
                    {tpl.sections.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                  <div className="mt-auto pt-3 border-t border-[#E5E7EB] flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<Eye className="w-3.5 h-3.5" aria-hidden="true" />}
                      onClick={() => setActiveTab('portal')}
                    >
                      Preview Portal View
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => {
                        setNewSchedTemplate(tpl.id);
                        setScheduleModalOpen(true);
                      }}
                    >
                      Schedule
                    </Button>
                  </div>
                </article>
                );
              })}
            </div>
          )}

          {activeTab === 'schedules' && (
            <div className="space-y-3">
              {schedules.map((sch) => (
                <article key={sch.id} className="dmp-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <CalendarClock className="w-4 h-4 text-[#4F46E5]" aria-hidden="true" />
                      <h2 className="text-sm font-semibold text-[#0F172A]">{sch.name}</h2>
                      <Badge variant="teal">{sch.frequency}</Badge>
                      <Badge variant="neutral">{sch.lastStatus}</Badge>
                    </div>
                    <p className="text-xs text-[#64748B]">
                      Client: <strong className="text-[#334155]">{sch.clientName}</strong> · Next run: <span className="tabular-nums">{sch.nextRun}</span>
                    </p>
                    <p className="text-xs text-[#64748B]">Recipients: {sch.recipients.join(', ')}</p>
                  </div>
                  <Badge variant={sch.active ? 'success' : 'neutral'}>{sch.active ? 'Active (DEMO)' : 'Paused'}</Badge>
                </article>
              ))}
            </div>
          )}

          {activeTab === 'whitelabel' && whiteLabel && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
              <form onSubmit={(e) => void handleSaveBranding(e)} className="dmp-card p-6 space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Palette className="w-4 h-4 text-[#4F46E5]" aria-hidden="true" />
                    <h2 className="text-base font-semibold text-[#0F172A]">White-Label Branding (DEMO)</h2>
                  </div>
                  {!canBrand && (
                    <Badge variant="neutral" icon={<Lock className="w-3 h-3" aria-hidden="true" />}>Read-only</Badge>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Agency Name"
                    value={whiteLabel.agencyName}
                    disabled={!canBrand}
                    onChange={(e) => setWhiteLabel({ ...whiteLabel, agencyName: e.target.value })}
                  />
                  <Input
                    label="Logo Monogram"
                    maxLength={3}
                    value={whiteLabel.logoText}
                    disabled={!canBrand}
                    onChange={(e) => setWhiteLabel({ ...whiteLabel, logoText: e.target.value.toUpperCase() })}
                  />
                  <Input
                    label="Primary Hex Color"
                    type="color"
                    value={whiteLabel.primaryColor}
                    disabled={!canBrand}
                    onChange={(e) => setWhiteLabel({ ...whiteLabel, primaryColor: e.target.value })}
                  />
                  <Input
                    label="Accent Hex Color"
                    type="color"
                    value={whiteLabel.accentColor}
                    disabled={!canBrand}
                    onChange={(e) => setWhiteLabel({ ...whiteLabel, accentColor: e.target.value })}
                  />
                </div>

                <Input
                  label="Report Footer Disclaimer"
                  value={whiteLabel.footerText}
                  disabled={!canBrand}
                  onChange={(e) => setWhiteLabel({ ...whiteLabel, footerText: e.target.value })}
                />

                <p className="text-xs text-[#64748B]">Custom domain: {whiteLabel.customDomainNote}</p>

                <div className="pt-2 flex items-center gap-3">
                  <Button type="submit" disabled={!canBrand}>
                    Save Branding
                  </Button>
                  {!canBrand && <span className="text-xs text-[#64748B]">{deniedReason('clients:manage')}</span>}
                </div>
              </form>

              <aside className="dmp-print-light rounded-2xl border border-[#CBD5E1] bg-white overflow-hidden shadow-sm">
                <div className="px-5 py-3.5 border-b border-[#E5E7EB] flex items-center justify-between gap-2 bg-[#F8FAFC]">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-semibold shrink-0"
                      style={{ backgroundColor: whiteLabel.primaryColor }}
                    >
                      {whiteLabel.logoText}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[#0F172A]">{whiteLabel.agencyName}</p>
                      <p className="text-[11px] text-[#64748B]">Live header &amp; footer preview</p>
                    </div>
                  </div>
                  <Badge variant="brand">DRAFT</Badge>
                </div>
                <div className="p-5 space-y-3 text-xs text-[#334155]">
                  <div className="h-2 rounded-full w-2/3" style={{ backgroundColor: whiteLabel.accentColor }} />
                  <p>Stakeholder PDFs render on a clean light surface even when Dark Mode is enabled.</p>
                  <p className="pt-3 border-t border-[#E5E7EB] text-[11px] text-[#64748B]">{whiteLabel.footerText}</p>
                </div>
              </aside>
            </div>
          )}

          {activeTab === 'portal' && whiteLabel && (
            <section aria-label="Read-only client portal preview" className="dmp-print-light rounded-2xl border border-[#CBD5E1] bg-white overflow-hidden shadow-sm">
              <div className="px-6 py-4 border-b border-[#E5E7EB] flex flex-wrap items-center justify-between gap-3 bg-[#F8FAFC]">
                <div className="flex items-center gap-3">
                  <div
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-white text-sm font-semibold"
                    style={{ backgroundColor: whiteLabel.primaryColor }}
                  >
                    {whiteLabel.logoText}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#0F172A]">{whiteLabel.agencyName} — Client Portal</p>
                    <p className="text-xs text-[#64748B]">Read-only stakeholder view · Kaveri Botanics</p>
                  </div>
                </div>
                <Badge variant="brand">DEMO · Read-Only Portal</Badge>
              </div>
              <div className="p-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {canViewCosts ? (
                    <div className="rounded-xl border border-[#E5E7EB] p-4">
                      <p className="text-xs text-[#64748B]">Monthly Spend (INR)</p>
                      <p className="text-2xl font-semibold text-[#0F172A] tabular-nums mt-1">₹1,12,000</p>
                      <p className="text-[11px] text-[#0F766E] mt-1">On pacing · Google + Meta (DEMO)</p>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-4 flex items-center gap-2 text-xs text-[#64748B]">
                      <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Cost &amp; spend fields hidden for your role (costs:view).</span>
                    </div>
                  )}
                  <div className="rounded-xl border border-[#E5E7EB] p-4">
                    <p className="text-xs text-[#64748B]">CRM-Confirmed Leads</p>
                    <p className="text-2xl font-semibold text-[#0F172A] tabular-nums mt-1">42</p>
                    <p className="text-[11px] text-[#64748B] mt-1">Separate from pixel conversions</p>
                  </div>
                  <div className="rounded-xl border border-[#E5E7EB] p-4">
                    <p className="text-xs text-[#64748B]">GA4 Sessions (Web)</p>
                    <p className="text-2xl font-semibold text-[#0F172A] tabular-nums mt-1">18,420</p>
                    <p className="text-[11px] text-[#64748B] mt-1">24–48h processing lag applies</p>
                  </div>
                </div>
                <p className="text-xs text-[#64748B] border-t border-[#E5E7EB] pt-4 flex flex-wrap justify-between gap-2">
                  <span>{whiteLabel.footerText}</span>
                  <span className="font-semibold text-[#92400E]">DRAFT — DEMO DATA</span>
                </p>
              </div>
            </section>
          )}
        </div>
      )}

      <Modal
        open={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
        title="Schedule Report Delivery"
        description="Creates a DEMO schedule entry without sending live email."
        footer={
          <>
            <Button variant="secondary" onClick={() => setScheduleModalOpen(false)}>Cancel</Button>
            <Button type="submit" form="schedule-form" disabled={!newSchedName.trim()}>Save Schedule</Button>
          </>
        }
      >
        <form id="schedule-form" onSubmit={(e) => void handleAddSchedule(e)} className="space-y-4">
          <Input
            label="Schedule Title"
            placeholder="e.g., Deccan Fit Weekly Performance"
            value={newSchedName}
            onChange={(e) => setNewSchedName(e.target.value)}
            required
          />
          <Select
            label="Template"
            value={newSchedTemplate}
            onChange={(e) => setNewSchedTemplate(e.target.value)}
            options={templates.map((t) => ({ value: t.id, label: t.name }))}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Client"
              value={newSchedClient}
              onChange={(e) => setNewSchedClient(e.target.value)}
              options={[
                { value: 'Kaveri Botanics', label: 'Kaveri Botanics' },
                { value: 'Deccan Fit Studio', label: 'Deccan Fit Studio' },
                { value: 'Veranda Homes', label: 'Veranda Homes' },
              ]}
            />
            <Select
              label="Frequency"
              value={newSchedFreq}
              onChange={(e) => setNewSchedFreq(e.target.value as ScheduledReport['frequency'])}
              options={[
                { value: 'Weekly', label: 'Weekly' },
                { value: 'Bi-weekly', label: 'Bi-weekly' },
                { value: 'Monthly', label: 'Monthly' },
              ]}
            />
          </div>
          <Input
            label="Recipients (comma separated)"
            value={newSchedRecipients}
            onChange={(e) => setNewSchedRecipients(e.target.value)}
          />
          <p className="text-[11px] text-[#64748B] rounded-lg border border-amber-200 bg-amber-50/70 p-2.5 text-[#78350F]">
            External report delivery requires human sign-off in Approvals Inbox when live email is enabled.
          </p>
        </form>
      </Modal>
    </div>
  );
}
