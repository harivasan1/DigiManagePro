import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Bot,
  CheckCircle2,
  ClipboardPlus,
  Copy,
  Lock,
  Send,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  XCircle,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  createPendingApprovalFromCopilot,
  decideAiInsight,
  fetchAiInsights,
  loadCopilotFeedback,
  saveCopilotFeedback,
  sendCannedCopilotPrompt,
  type CopilotFeedbackValue,
} from '../services/stage4Service';
import type { AiInsightCard, CopilotChatMessage } from '../types/stage4';
import {
  Badge,
  Breadcrumbs,
  Button,
  EmptyState,
  Input,
  PageErrorState,
  PageLoadingState,
  PageStateBar,
  PartialDataBanner,
  PermissionDeniedState,
  Tabs,
} from '../components/ui';

function confidenceVariant(c: 'High' | 'Medium' | 'Low') {
  return c === 'High' ? 'success' : c === 'Medium' ? 'warning' : 'error';
}

export function AiCopilotPage() {
  const { role, roleProfile, can, deniedReason, previewState, setPreviewState, pushToast } = useWorkspace();
  const [activeTab, setActiveTab] = useState<'insights' | 'chat'>('insights');
  const [insights, setInsights] = useState<AiInsightCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<CopilotChatMessage[]>([
    {
      id: 'msg_init',
      role: 'assistant',
      timestamp: 'DEMO session',
      dateRange: '2026-11-19 to 2026-12-18',
      text: 'AI not configured – demo mode: Ask about spend pacing, CPL, Google vs Meta ROAS, GA4 sessions vs ad clicks, data freshness, or clients needing attention. Responses are computed locally from the 90-day DEMO dataset — no live Gemini API call is executed.',
      confidence: 'Medium',
      caveat: 'Human review required before taking action on any suggestion.',
    },
  ]);
  const [prompt, setPrompt] = useState('');
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<Record<string, CopilotFeedbackValue>>(() => loadCopilotFeedback());

  const canUse = can('copilot:use');
  const canDecide = can('approvals:decide');
  const canViewCosts = can('costs:view');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAiInsights();
      setInsights(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load AI insights.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleInsightDecision = async (item: AiInsightCard, decision: 'Approved' | 'Rejected') => {
    if (!canDecide) {
      pushToast({ title: 'Approval permission required', description: deniedReason('approvals:decide'), variant: 'warning' });
      return;
    }
    const reason =
      decision === 'Approved'
        ? 'Human-verified evidence and routed for next-step review.'
        : 'Rejected after human context review (DEMO).';
    const updated = await decideAiInsight(item.id, decision, reason, roleProfile.userName, role);
    setInsights(updated);
    pushToast({
      title: `AI insight ${decision.toLowerCase()}`,
      description: 'Decision logged in the Audit Log (DEMO).',
      variant: decision === 'Approved' ? 'success' : 'info',
    });
  };

  const handleFeedback = (insightId: string, val: CopilotFeedbackValue) => {
    const next = saveCopilotFeedback(insightId, val);
    setFeedback(next);
    pushToast({ title: val === 'up' ? 'Marked helpful (saved locally)' : 'Marked not helpful (saved locally)', variant: 'info' });
  };

  const handleCopyInsight = (item: AiInsightCard) => {
    const text = `[AI-generated DEMO] ${item.title}\n${item.summary}\nSuggested: ${item.suggestedAction}\nCaveat: ${item.caveats}`;
    void navigator.clipboard?.writeText(text);
    pushToast({ title: 'Copied insight summary', variant: 'success' });
  };

  const handleQueueApproval = async (item: AiInsightCard) => {
    await createPendingApprovalFromCopilot(item, roleProfile.userName, role);
    pushToast({
      title: 'Added to Approvals Inbox (DEMO)',
      description: 'Human sign-off required before any budget or campaign action.',
      variant: 'success',
    });
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed || sending || !canUse) return;
    setMessages((prev) => [
      ...prev,
      { id: `u_${Date.now()}`, role: 'user', text: trimmed, timestamp: 'Just now' },
    ]);
    setPrompt('');
    setSending(true);
    try {
      const reply = await sendCannedCopilotPrompt(trimmed);
      setMessages((prev) => [...prev, reply]);
    } finally {
      setSending(false);
    }
  };

  const effectiveDenied = previewState === 'denied' || !canUse;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <Breadcrumbs items={[{ label: 'Overview', to: '/' }, { label: 'AI Copilot' }]} />
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-[32px] leading-tight font-semibold tracking-tight text-[#0F172A]">
              AI Copilot & Insights
            </h1>
            <Badge variant="warning" icon={<Sparkles className="w-3 h-3" aria-hidden="true" />}>
              AI not configured – demo
            </Badge>
          </div>
          <p className="text-sm text-[#64748B]">
            Evidence-backed DEMO explanations computed directly from the 90-day sample metrics across 8 clients — zero live Gemini API calls.
          </p>
        </div>

        <Tabs
          activeId={activeTab}
          onChange={(v) => setActiveTab(v as 'insights' | 'chat')}
          items={[
            { id: 'insights', label: 'Insight Cards', count: insights.filter((i) => i.status === 'Pending Review').length },
            { id: 'chat', label: 'Copilot Chat' },
          ]}
        />
      </div>

      <PageStateBar value={previewState} onChange={setPreviewState} />

      {effectiveDenied ? (
        <PermissionDeniedState
          description={deniedReason('copilot:use')}
          onResetState={previewState === 'denied' ? () => setPreviewState('ready') : undefined}
        />
      ) : previewState === 'loading' || loading ? (
        <PageLoadingState />
      ) : previewState === 'error' || error ? (
        <PageErrorState
          title="Unable to load AI insight cards"
          description={error ?? 'Simulated AI queue read failure.'}
          onRetry={() => {
            setPreviewState('ready');
            void loadData();
          }}
        />
      ) : previewState === 'empty' ? (
        <EmptyState
          icon={<Bot className="w-6 h-6" aria-hidden="true" />}
          title="No AI-generated insights yet"
          description="Evidence-backed recommendations will appear here once sufficient source windows are available."
          action={<Button onClick={() => setPreviewState('ready')}>Load DEMO Insights</Button>}
        />
      ) : (
        <div className="space-y-5">
          <div
            role="status"
            className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-[#78350F] flex flex-wrap items-center justify-between gap-2"
          >
            <span>
              <strong>AI not configured – demo:</strong> Responses read directly from local DEMO metrics (90 days, 8 clients). No external LLM, rate limit, or API key is used.
              {!canViewCosts && ' Cost metrics are excluded for your role.'}
            </span>
            <Link to="/approvals" className="font-semibold underline whitespace-nowrap">
              Open Approvals Inbox
            </Link>
          </div>
          {previewState === 'partial' && (
            <PartialDataBanner sources="Meta Ads incomplete (expired token) · AI confidence reduced for affected recommendations" />
          )}

          {activeTab === 'insights' ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {insights.map((item) => (
                <article key={item.id} className="dmp-card p-5 flex flex-col gap-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="brand">AI-generated</Badge>
                      <Badge variant={confidenceVariant(item.confidence)}>
                        Confidence: {item.confidence}
                      </Badge>
                      <Badge variant={item.confidence === 'Low' ? 'error' : 'warning'}>
                        Risk: {item.confidence === 'Low' ? 'High' : 'Medium'} · Requires approval
                      </Badge>
                    </div>
                    <Badge
                      variant={
                        item.status === 'Approved'
                          ? 'success'
                          : item.status === 'Rejected'
                          ? 'error'
                          : 'neutral'
                      }
                    >
                      {item.status}
                    </Badge>
                  </div>

                  <div>
                    <p className="text-xs text-[#64748B]">{item.clientName} · {item.dateRange}</p>
                    <h2 className="text-base font-semibold text-[#0F172A] mt-0.5">{item.title}</h2>
                    <p className="text-sm text-[#334155] mt-1.5 leading-relaxed">{item.summary}</p>
                  </div>

                  <div className="rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] p-3 space-y-1.5">
                    <p className="text-xs font-semibold text-[#0F172A]">Supporting Evidence</p>
                    <ul className="space-y-1 text-xs text-[#334155] list-disc pl-4">
                      {item.evidence.map((ev) => (
                        <li key={ev}>{ev}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-lg bg-amber-50/70 border border-amber-200 p-3 text-xs text-[#78350F]">
                    <strong>Caveats:</strong> {item.caveats}
                  </div>

                  <p className="text-xs text-[#334155]">
                    <strong>Suggested action:</strong> {item.suggestedAction}
                  </p>

                  {item.decisionReason && (
                    <p className="text-xs text-[#0F766E] font-medium">Review note: {item.decisionReason}</p>
                  )}

                  <div className="mt-auto pt-3 border-t border-[#E5E7EB] flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      leftIcon={<ClipboardPlus className="w-3.5 h-3.5" aria-hidden="true" />}
                      onClick={() => void handleQueueApproval(item)}
                    >
                      Create approval request
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />}
                      disabled={!canDecide || item.status === 'Approved'}
                      title={!canDecide ? deniedReason('approvals:decide') : undefined}
                      onClick={() => void handleInsightDecision(item, 'Approved')}
                    >
                      Approve
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<XCircle className="w-3.5 h-3.5" aria-hidden="true" />}
                      disabled={!canDecide || item.status === 'Rejected'}
                      title={!canDecide ? deniedReason('approvals:decide') : undefined}
                      onClick={() => void handleInsightDecision(item, 'Rejected')}
                    >
                      Reject
                    </Button>
                    <div className="ml-auto flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="Copy insight summary"
                        onClick={() => handleCopyInsight(item)}
                        className="p-1.5 rounded-md text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label="Mark helpful"
                        aria-pressed={feedback[item.id] === 'up'}
                        onClick={() => handleFeedback(item.id, 'up')}
                        className={`p-1.5 rounded-md cursor-pointer ${
                          feedback[item.id] === 'up'
                            ? 'bg-emerald-50 text-[#15803D]'
                            : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
                        }`}
                      >
                        <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label="Mark not helpful"
                        aria-pressed={feedback[item.id] === 'down'}
                        onClick={() => handleFeedback(item.id, 'down')}
                        className={`p-1.5 rounded-md cursor-pointer ${
                          feedback[item.id] === 'down'
                            ? 'bg-red-50 text-[#B91C1C]'
                            : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
                        }`}
                      >
                        <ThumbsDown className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="dmp-card flex flex-col min-h-[480px] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#E5E7EB] bg-[#F5F3FF]/60 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-lg dmp-btn-gradient inline-flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4 text-white" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold text-[#0F172A]">AI Marketing Copilot (AI not configured – demo)</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Which client needs attention?',
                    'Explain spend vs budget',
                    'Compare Google vs Meta ROAS',
                    'GA4 sessions vs ad clicks',
                    'Check data freshness & alerts',
                  ].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setPrompt(q)}
                      className="text-[11px] px-2.5 py-1 rounded-md bg-white border border-[#E5E7EB] hover:border-[#4F46E5] text-[#334155] cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 p-5 space-y-4 overflow-y-auto max-h-[420px]" role="log" aria-live="polite">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl p-3.5 text-sm space-y-2 ${
                        msg.role === 'user'
                          ? 'dmp-btn-gradient bg-[#4F46E5] text-white shadow-[0_6px_14px_-6px_rgba(79,70,229,0.5)]'
                          : 'bg-[#F8FAFC] border border-[#E5E7EB] text-[#0F172A]'
                      }`}
                    >
                      {msg.role === 'assistant' && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="warning">AI not configured – demo</Badge>
                          {msg.confidence && (
                            <Badge variant={confidenceVariant(msg.confidence)}>
                              {msg.confidence} confidence
                            </Badge>
                          )}
                          {msg.dateRange && (
                            <span className="text-[11px] text-[#64748B] tabular-nums">
                              Window: {msg.dateRange}
                            </span>
                          )}
                        </div>
                      )}
                      <p className="leading-relaxed">{msg.text}</p>
                      {msg.evidence && (
                        <ul className="text-xs text-[#334155] list-disc pl-4 space-y-0.5">
                          {msg.evidence.map((ev) => (
                            <li key={ev}>{ev}</li>
                          ))}
                        </ul>
                      )}
                      {msg.caveat && <p className="text-[11px] text-[#64748B]">{msg.caveat}</p>}
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={(e) => void handleSend(e)} className="p-4 border-t border-[#E5E7EB] bg-white flex gap-2">
                <Input
                  aria-label="Ask the AI Copilot (DEMO)"
                  placeholder="Ask about spend pacing, CPL, or GA4 caveats..."
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                />
                <Button
                  type="submit"
                  loading={sending}
                  disabled={!prompt.trim()}
                  leftIcon={<Send className="w-4 h-4" aria-hidden="true" />}
                >
                  Send
                </Button>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
