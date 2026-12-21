import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Bell,
  Lock,
  Plus,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { useBilling } from '../context/BillingContext';
import { PLANS } from '../config/plans';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  createAutomationRule,
  fetchAutomations,
  toggleAutomationRule,
} from '../services/stage4Service';
import type { AutomationActionKind, AutomationRule } from '../types/stage4';
import {
  Badge,
  Breadcrumbs,
  Button,
  Drawer,
  EmptyState,
  Input,
  Modal,
  PageErrorState,
  PageLoadingState,
  PageStateBar,
  PartialDataBanner,
  PermissionDeniedState,
  Select,
} from '../components/ui';

function kindBadgeVariant(kind: AutomationActionKind) {
  if (kind === 'Notification') return 'info';
  if (kind === 'Recommendation') return 'teal';
  return 'warning';
}

export function AutomationPage() {
  const { role, roleProfile, can, deniedReason, previewState, setPreviewState, pushToast } = useWorkspace();
  const { subscription } = useBilling();
  const [rules, setRules] = useState<AutomationRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [historyRule, setHistoryRule] = useState<AutomationRule | null>(null);

  // Rule builder state
  const [name, setName] = useState('');
  const [clientScope, setClientScope] = useState('All Active Clients');
  const [metric, setMetric] = useState('Budget Pacing %');
  const [condition, setCondition] = useState<AutomationRule['condition']>('exceeds');
  const [threshold, setThreshold] = useState('85%');
  const [channel, setChannel] = useState<AutomationRule['channel']>('In-App');
  const [recipient, setRecipient] = useState('Agency Owner');
  const [actionKind, setActionKind] = useState<AutomationActionKind>('Notification');

  const canManage = can('automation:manage');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAutomations();
      setRules(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load automation rules.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleToggle = async (rule: AutomationRule) => {
    if (!canManage) return;
    const updated = await toggleAutomationRule(rule.id, roleProfile.userName, role);
    setRules(updated);
    pushToast({
      title: `Rule ${rule.enabled ? 'paused' : 'enabled'}`,
      description: rule.name,
      variant: 'info',
    });
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !canManage) return;
    const updated = await createAutomationRule(
      {
        name: name.trim(),
        clientScope,
        metric,
        condition,
        threshold: threshold.trim() || '0',
        channel,
        recipient: recipient.trim() || 'Approvals Inbox',
        actionKind,
        enabled: true,
      },
      roleProfile.userName,
      role
    );
    setRules(updated);
    setModalOpen(false);
    setName('');
    pushToast({
      title: 'Automation rule saved (DEMO)',
      description:
        actionKind === 'Execution (requires approval)'
          ? 'Locked to route through Approvals Inbox before any execution.'
          : 'Saved and logged in the Audit Log.',
      variant: 'success',
    });
  };

  const effectiveDenied = previewState === 'denied' || !canManage;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <Breadcrumbs items={[{ label: 'Overview', to: '/' }, { label: 'Automation & Alerts' }]} />
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-[32px] leading-tight font-semibold tracking-tight text-[#0F172A]">
              Automation & Alerts
            </h1>
            <Badge variant="brand">DEMO DATA</Badge>
          </div>
          <p className="text-sm text-[#64748B]">
            Rule builder separating <strong>Notification</strong>, <strong>Recommendation</strong>, and <strong>Execution</strong>. Execution actions always require human approval.
          </p>
          <p className="text-xs text-[#64748B]">
            Plan: <strong className="text-[#0F172A]">{PLANS[subscription.plan].name}</strong> · {rules.length} active/paused rules (DEMO).
          </p>
        </div>

        <Button
          leftIcon={<Plus className="w-4 h-4" aria-hidden="true" />}
          disabled={!canManage}
          title={!canManage ? deniedReason('automation:manage') : undefined}
          onClick={() => setModalOpen(true)}
        >
          New Rule
        </Button>
      </div>

      <PageStateBar value={previewState} onChange={setPreviewState} />

      {effectiveDenied ? (
        <PermissionDeniedState
          description={deniedReason('automation:manage')}
          onResetState={previewState === 'denied' ? () => setPreviewState('ready') : undefined}
        />
      ) : previewState === 'loading' || loading ? (
        <PageLoadingState />
      ) : previewState === 'error' || error ? (
        <PageErrorState
          title="Unable to load automation rules"
          description={error ?? 'Simulated rule engine failure.'}
          onRetry={() => {
            setPreviewState('ready');
            void loadData();
          }}
        />
      ) : previewState === 'empty' ? (
        <EmptyState
          icon={<Zap className="w-6 h-6" aria-hidden="true" />}
          title="No automation rules configured"
          description="Create alert thresholds to notify your team or queue recommendations safely."
          action={<Button onClick={() => setPreviewState('ready')}>Load DEMO Rules</Button>}
        />
      ) : (
        <div className="space-y-5">
          {previewState === 'partial' && (
            <PartialDataBanner sources="Slack & WhatsApp delivery channels planned for future stage — In-App & Email DEMO active" />
          )}

          {/* Visual Workflow Preview matching reference Screen 15 */}
          <section aria-label="Sample automation flow preview" className="dmp-card p-5 overflow-x-auto">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#F1F5F9]">
              <h2 className="text-sm font-semibold text-[#0F172A]">Visual Rule Flow (Preview)</h2>
              <Badge variant="success">Human approval gated</Badge>
            </div>
            <div className="pt-4 min-w-[600px] flex items-center justify-between gap-3">
              <div className="flex-1 rounded-xl border-2 border-[#C7D2FE] bg-[#EEF2FF]/60 p-3.5 text-center space-y-1">
                <p className="text-[11px] font-semibold text-[#4338CA]">Trigger</p>
                <p className="text-xs font-medium text-[#0F172A]">
                  {rules[0]?.metric ?? 'Budget Pacing %'}
                </p>
              </div>
              <span className="text-[#94A3B8] font-bold text-lg shrink-0" aria-hidden="true">→</span>
              <div className="flex-1 rounded-xl border-2 border-[#FDE68A] bg-[#FFFBEB] p-3.5 text-center space-y-1">
                <p className="text-[11px] font-semibold text-[#B45309]">Condition</p>
                <p className="text-xs font-medium text-[#0F172A] tabular-nums">
                  {rules[0] ? `${rules[0].condition} ${rules[0].threshold}` : 'exceeds 85%'}
                </p>
              </div>
              <span className="text-[#94A3B8] font-bold text-lg shrink-0" aria-hidden="true">→</span>
              <div className="flex-1 space-y-2">
                <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2 flex items-center gap-2 text-xs">
                  <span className="px-1.5 py-0.5 rounded bg-[#059669] text-white text-[10px] font-semibold">Yes</span>
                  <span className="font-medium text-[#0F172A] truncate">Notify / Queue Approval</span>
                </div>
                <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 flex items-center gap-2 text-xs">
                  <span className="px-1.5 py-0.5 rounded bg-[#DC2626] text-white text-[10px] font-semibold">No</span>
                  <span className="font-medium text-[#0F172A] truncate">Keep Monitoring</span>
                </div>
              </div>
            </div>
          </section>

          {/* Tier explanation */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="dmp-card p-4 space-y-1">
              <Badge variant="info" icon={<Bell className="w-3 h-3" aria-hidden="true" />}>Notification</Badge>
              <p className="text-[#334155] pt-1">Sends an alert only. Zero changes made to any ad account or workflow.</p>
            </div>
            <div className="dmp-card p-4 space-y-1">
              <Badge variant="teal">Recommendation</Badge>
              <p className="text-[#334155] pt-1">Generates an evidence-backed card for human review in AI Copilot.</p>
            </div>
            <div className="dmp-card p-4 space-y-1">
              <Badge variant="warning" icon={<ShieldCheck className="w-3 h-3" aria-hidden="true" />}>Execution</Badge>
              <p className="text-[#334155] pt-1">Strictly gated: routes a proposed change into the Approvals Inbox before execution.</p>
            </div>
          </div>

          <div className="space-y-3">
            {rules.map((rule) => (
              <article key={rule.id} className="dmp-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-semibold text-[#0F172A]">{rule.name}</h2>
                    <Badge variant={kindBadgeVariant(rule.actionKind)}>{rule.actionKind}</Badge>
                    {rule.requiresApproval && (
                      <Badge variant="neutral" icon={<Lock className="w-3 h-3" aria-hidden="true" />}>
                        Approval mandatory
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-[#334155]">
                    When <strong>{rule.metric}</strong> {rule.condition} <strong className="tabular-nums">{rule.threshold}</strong> ({rule.clientScope}) → {rule.channel} to <strong>{rule.recipient}</strong>
                  </p>
                  <p className="text-[11px] text-[#64748B]">Last triggered: {rule.lastTriggered}</p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <Button variant="ghost" size="sm" onClick={() => setHistoryRule(rule)}>
                    Run history
                  </Button>
                  <label className="inline-flex items-center gap-2.5 text-xs font-medium text-[#0F172A] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rule.enabled}
                      onChange={() => void handleToggle(rule)}
                      className="w-4 h-4 accent-[#4F46E5] rounded cursor-pointer"
                    />
                    <span>{rule.enabled ? 'Enabled' : 'Paused'}</span>
                  </label>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Alert / Automation Rule"
        description="Execution rules are automatically locked to require human approval."
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="automation-form" disabled={!name.trim()}>
              Save Rule (DEMO)
            </Button>
          </>
        }
      >
        <form id="automation-form" onSubmit={(e) => void handleCreate(e)} className="space-y-4">
          <Input
            label="Rule Name"
            placeholder="e.g., High CPC Alert on Search Brand"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Client Scope"
              value={clientScope}
              onChange={(e) => setClientScope(e.target.value)}
              options={[
                { value: 'All Active Clients', label: 'All Active Clients' },
                { value: 'Kaveri Botanics', label: 'Kaveri Botanics' },
                { value: 'Deccan Fit Studio', label: 'Deccan Fit Studio' },
                { value: 'Veranda Homes', label: 'Veranda Homes' },
              ]}
            />
            <Select
              label="Metric"
              value={metric}
              onChange={(e) => setMetric(e.target.value)}
              options={[
                { value: 'Budget Pacing %', label: 'Budget Pacing %' },
                { value: 'CPA / CPL', label: 'CPA / CPL' },
                { value: 'CTR', label: 'CTR' },
                { value: 'Spend with 0 CRM leads', label: 'Spend with 0 CRM leads' },
                { value: 'Token Health Age', label: 'Token Health Age' },
              ]}
            />
            <Select
              label="Condition"
              value={condition}
              onChange={(e) => setCondition(e.target.value as AutomationRule['condition'])}
              options={[
                { value: 'exceeds', label: 'exceeds' },
                { value: 'drops below', label: 'drops below' },
                { value: 'increases by %', label: 'increases by %' },
                { value: 'is delayed more than', label: 'is delayed more than' },
              ]}
            />
            <Input
              label="Threshold"
              value={threshold}
              onChange={(e) => setThreshold(e.target.value)}
              required
            />
            <Select
              label="Delivery Channel"
              value={channel}
              onChange={(e) => setChannel(e.target.value as AutomationRule['channel'])}
              options={[
                { value: 'In-App', label: 'In-App' },
                { value: 'Email', label: 'Email (DEMO)' },
                { value: 'Slack (planned)', label: 'Slack (planned)' },
                { value: 'WhatsApp (planned)', label: 'WhatsApp (planned)' },
              ]}
            />
            <Input
              label="Recipient"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              required
            />
          </div>
          <Select
            label="Action Type"
            value={actionKind}
            onChange={(e) => setActionKind(e.target.value as AutomationActionKind)}
            options={[
              { value: 'Notification', label: 'Notification (alert only)' },
              { value: 'Recommendation', label: 'Recommendation (draft insight card)' },
              { value: 'Execution (requires approval)', label: 'Execution (mandatory approval queue)' },
            ]}
          />
          {actionKind === 'Execution (requires approval)' && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-[#78350F] flex items-start gap-2">
              <Lock className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" aria-hidden="true" />
              <span>Safety lock active (requiresApproval=true): execution rules can never auto-edit live accounts. They always queue inside Approvals Inbox.</span>
            </div>
          )}

          <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-3 text-xs text-[#334155] space-y-1">
            <p className="font-semibold text-[#0F172A]">Plain-language summary &amp; sample test (DEMO)</p>
            <p>
              If <strong>{metric}</strong> {condition} <strong className="tabular-nums">{threshold || '0'}</strong> for <strong>{clientScope}</strong>, send a <strong>{actionKind}</strong> via <strong>{channel}</strong> to <strong>{recipient || 'Approvals Inbox'}</strong>.
            </p>
            <p className="text-[11px] text-[#64748B]">
              Sample dry-run: No live ads or messages will be sent. Requires approval locked: <strong>{actionKind === 'Execution (requires approval)' ? 'Yes (mandatory)' : 'No'}</strong>.
            </p>
          </div>
        </form>
      </Modal>

      <Drawer
        open={Boolean(historyRule)}
        onClose={() => setHistoryRule(null)}
        title={historyRule ? `Run history · ${historyRule.name}` : 'Run history'}
        subtitle={historyRule ? `${historyRule.clientScope} · ${historyRule.actionKind}` : undefined}
        footer={<Button variant="secondary" onClick={() => setHistoryRule(null)}>Close</Button>}
      >
        {historyRule && (
          <div className="space-y-3 text-xs">
            <p className="text-[#64748B]">DEMO simulation log — no live webhooks or ad mutations executed.</p>
            <ul className="space-y-2">
              {[
                { at: historyRule.lastTriggered, outcome: 'Matched threshold (DEMO)', detail: `${historyRule.metric} ${historyRule.condition} ${historyRule.threshold}` },
                { at: '2026-12-17 09:00 IST', outcome: 'Evaluated · No action', detail: 'Sample check within threshold' },
              ].map((entry) => (
                <li key={entry.at} className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-3 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#0F172A]">{entry.outcome}</span>
                    <span className="text-[#64748B] tabular-nums">{entry.at}</span>
                  </div>
                  <p className="text-[#475569]">{entry.detail}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Drawer>
    </div>
  );
}
