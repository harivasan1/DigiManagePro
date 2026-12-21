import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardCheck,
  Lock,
  XCircle,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { decideApproval, fetchApprovals } from '../services/stage4Service';
import type { ApprovalItem } from '../types/stage4';
import { isEditableElement } from '../utils/workspaceShortcuts';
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
} from '../components/ui';

function riskVariant(risk: ApprovalItem['riskLevel']) {
  return risk === 'High' ? 'error' : risk === 'Medium' ? 'warning' : 'neutral';
}

export function ApprovalsInboxPage() {
  const { role, roleProfile, can, deniedReason, previewState, setPreviewState, pushToast } = useWorkspace();
  const [items, setItems] = useState<ApprovalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'All' | 'Pending' | 'Approved' | 'Rejected'>('All');
  const [activeDecision, setActiveDecision] = useState<{ item: ApprovalItem; decision: 'Approved' | 'Rejected' } | null>(null);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [highRiskConfirmed, setHighRiskConfirmed] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(0);

  const canView = can('campaigns:view') || can('approvals:decide') || can('reports:export');
  const canDecide = can('approvals:decide');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchApprovals();
      setItems(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load approvals queue.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = items.filter((i) => filter === 'All' || i.status === filter);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeDecision || e.metaKey || e.ctrlKey || e.altKey || isEditableElement(e.target)) return;
      if (filtered.length === 0) return;
      const key = e.key.toLowerCase();
      if (key === 'j') {
        e.preventDefault();
        setFocusedIndex((idx) => Math.min(filtered.length - 1, idx + 1));
      } else if (key === 'k') {
        e.preventDefault();
        setFocusedIndex((idx) => Math.max(0, idx - 1));
      } else if (key === 'a' && canDecide) {
        const target = filtered[focusedIndex];
        if (target && target.status === 'Pending') {
          e.preventDefault();
          setReason('');
          setReasonError('');
          setHighRiskConfirmed(false);
          setActiveDecision({ item: target, decision: 'Approved' });
        }
      } else if (key === 'r' && canDecide) {
        const target = filtered[focusedIndex];
        if (target && target.status === 'Pending') {
          e.preventDefault();
          setReason('');
          setReasonError('');
          setHighRiskConfirmed(false);
          setActiveDecision({ item: target, decision: 'Rejected' });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeDecision, filtered, focusedIndex, canDecide]);

  const handleConfirm = async () => {
    if (!activeDecision || !canDecide) return;
    if (reason.trim().length < 5) {
      setReasonError('Please enter a short reason (at least 5 characters) for the audit log.');
      return;
    }
    if (
      activeDecision.decision === 'Approved' &&
      activeDecision.item.riskLevel === 'High' &&
      !highRiskConfirmed
    ) {
      setReasonError('Please check the confirmation box before approving a High-risk change.');
      return;
    }
    const updated = await decideApproval(
      activeDecision.item.id,
      activeDecision.decision,
      reason.trim(),
      roleProfile.userName,
      role
    );
    setItems(updated);
    pushToast({
      title: `${activeDecision.item.type} ${activeDecision.decision.toLowerCase()}`,
      description: 'Recorded in the immutable DEMO Audit Log.',
      variant: activeDecision.decision === 'Approved' ? 'success' : 'info',
    });
    setActiveDecision(null);
    setReason('');
    setReasonError('');
    setHighRiskConfirmed(false);
  };

  const effectiveDenied = previewState === 'denied' || !canView;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <Breadcrumbs items={[{ label: 'Overview', to: '/' }, { label: 'Approvals Inbox' }]} />
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-[32px] leading-tight font-semibold tracking-tight text-[#0F172A]">
              Approvals Inbox
            </h1>
            <Badge variant="brand">DEMO DATA</Badge>
          </div>
          <p className="text-sm text-[#64748B]">
            Human accountability gate for budget changes, campaign pauses, and report sends. Every decision requires a reason and writes to the{' '}
            <Link to="/settings" className="text-[#4F46E5] hover:underline font-medium">
              Audit Log
            </Link>.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter approval status">
          {(['All', 'Pending', 'Approved', 'Rejected'] as const).map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                filter === f
                  ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                  : 'bg-white text-[#334155] border-[#E5E7EB] hover:bg-[#F8FAFC]'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <PageStateBar value={previewState} onChange={setPreviewState} />

      {effectiveDenied ? (
        <PermissionDeniedState
          description={deniedReason('approvals:decide')}
          onResetState={previewState === 'denied' ? () => setPreviewState('ready') : undefined}
        />
      ) : previewState === 'loading' || loading ? (
        <PageLoadingState />
      ) : previewState === 'error' || error ? (
        <PageErrorState
          title="Unable to load Approvals Inbox"
          description={error ?? 'Simulated approval queue failure.'}
          onRetry={() => {
            setPreviewState('ready');
            void loadData();
          }}
        />
      ) : previewState === 'empty' || filtered.length === 0 ? (
        <EmptyState
          icon={<ClipboardCheck className="w-6 h-6" aria-hidden="true" />}
          title="No approvals match this filter"
          description="Proposed budget shifts, campaign pauses, and report sends will appear here for human sign-off."
          action={<Button onClick={() => { setFilter('All'); setPreviewState('ready'); }}>Show All</Button>}
        />
      ) : (
        <div className="space-y-4">
          {previewState === 'partial' && (
            <PartialDataBanner sources="1 proposed change references Meta Ads data with expired token" />
          )}

          {!canDecide && (
            <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-4 py-2.5 text-xs text-[#64748B] flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{deniedReason('approvals:decide')}</span>
            </div>
          )}

          <p className="text-[11px] text-[#64748B]">
            Keyboard shortcuts: <kbd className="px-1.5 py-0.5 rounded border border-[#E5E7EB] bg-white font-mono">j</kbd>/<kbd className="px-1.5 py-0.5 rounded border border-[#E5E7EB] bg-white font-mono">k</kbd> move ·{' '}
            <kbd className="px-1.5 py-0.5 rounded border border-[#E5E7EB] bg-white font-mono">a</kbd> approve ·{' '}
            <kbd className="px-1.5 py-0.5 rounded border border-[#E5E7EB] bg-white font-mono">r</kbd> reject
          </p>

          {filtered.map((item, idx) => (
            <article
              key={item.id}
              onClick={() => setFocusedIndex(idx)}
              className={`dmp-card p-5 space-y-4 transition-shadow ${
                idx === focusedIndex ? 'ring-2 ring-[#4F46E5]/40' : ''
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="brand">{item.type}</Badge>
                    <Badge variant={riskVariant(item.riskLevel)}>Risk: {item.riskLevel}</Badge>
                    <Badge
                      variant={
                        item.status === 'Approved'
                          ? 'success'
                          : item.status === 'Rejected'
                          ? 'error'
                          : 'warning'
                      }
                    >
                      {item.status}
                    </Badge>
                  </div>
                  <h2 className="text-base font-semibold text-[#0F172A]">{item.title}</h2>
                  <p className="text-xs text-[#64748B]">
                    {item.clientName} · Requested by <strong className="text-[#334155]">{item.requester}</strong> ({item.requesterRole}) · {item.requestedAt}
                  </p>
                </div>
              </div>

              <p className="text-sm text-[#334155]">{item.rationale}</p>

              {/* Before / After Preview */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-3.5 space-y-1.5">
                  <p className="font-semibold text-[#64748B]">Before</p>
                  <dl className="space-y-1">
                    {Object.entries(item.beforeSummary).map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-3">
                        <dt className="text-[#64748B]">{k}</dt>
                        <dd className="font-medium text-[#0F172A] text-right tabular-nums">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 space-y-1.5">
                  <p className="font-semibold text-[#4F46E5]">After (Proposed)</p>
                  <dl className="space-y-1">
                    {Object.entries(item.afterSummary).map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-3">
                        <dt className="text-[#4338CA]">{k}</dt>
                        <dd className="font-medium text-[#0F172A] text-right tabular-nums">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>

              {item.decisionReason && (
                <div className="rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] p-3 text-xs text-[#334155]">
                  <strong>Decision by {item.decisionBy} ({item.decisionAt}):</strong> {item.decisionReason}
                </div>
              )}

              <div className="pt-3 border-t border-[#E5E7EB] flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  leftIcon={<CheckCircle2 className="w-4 h-4" aria-hidden="true" />}
                  disabled={!canDecide || item.status !== 'Pending'}
                  title={!canDecide ? deniedReason('approvals:decide') : undefined}
                  onClick={() => {
                    setReason('');
                    setReasonError('');
                    setActiveDecision({ item, decision: 'Approved' });
                  }}
                >
                  Approve
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  leftIcon={<XCircle className="w-4 h-4" aria-hidden="true" />}
                  disabled={!canDecide || item.status !== 'Pending'}
                  title={!canDecide ? deniedReason('approvals:decide') : undefined}
                  onClick={() => {
                    setReason('');
                    setReasonError('');
                    setActiveDecision({ item, decision: 'Rejected' });
                  }}
                >
                  Reject
                </Button>
                <span className="ml-auto text-[11px] text-[#64748B]">
                  {item.status === 'Pending' ? 'Expires in 7 days (DEMO) · ' : ''}Simulated — no live ad account changes executed
                </span>
              </div>
              <p className="text-[11px] text-[#64748B]">
                Audit trail preview: Action logs actor ({roleProfile.userName}), role ({role}), reason, and timestamp to Audit Log.
              </p>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(activeDecision)}
        onClose={() => setActiveDecision(null)}
        title={activeDecision ? `${activeDecision.decision === 'Approved' ? 'Approve' : 'Reject'}: ${activeDecision.item.type}` : ''}
        description="A reason is mandatory and will be recorded in the DEMO Audit Log."
        footer={
          <>
            <Button variant="secondary" onClick={() => setActiveDecision(null)}>
              Cancel
            </Button>
            <Button
              variant={activeDecision?.decision === 'Rejected' ? 'danger' : 'primary'}
              onClick={() => void handleConfirm()}
            >
              Confirm {activeDecision?.decision}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-sm text-[#334155]">{activeDecision?.item.title}</p>
          <Input
            label="Required decision reason"
            placeholder="Explain why you are approving or rejecting this proposal..."
            value={reason}
            error={reasonError}
            onChange={(e) => {
              setReason(e.target.value);
              if (reasonError) setReasonError('');
            }}
          />
          {activeDecision?.decision === 'Approved' && activeDecision.item.riskLevel === 'High' && (
            <label className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50/70 p-3 text-xs text-[#991B1B] cursor-pointer">
              <input
                type="checkbox"
                checked={highRiskConfirmed}
                onChange={(e) => {
                  setHighRiskConfirmed(e.target.checked);
                  if (reasonError) setReasonError('');
                }}
                className="mt-0.5 accent-[#DC2626]"
              />
              <span>
                <strong>High-risk confirmation:</strong> I reviewed the Before / After impact and confirm this approval should be logged.
              </span>
            </label>
          )}
        </div>
      </Modal>
    </div>
  );
}
