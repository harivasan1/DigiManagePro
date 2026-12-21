import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Info,
  Lock,
  Plus,
  Send,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  createContentPost,
  fetchContentPosts,
  rescheduleContentPost,
  transitionContentStatus,
} from '../services/stage4Service';
import type { ContentPlatform, ContentPost, ContentStatus } from '../types/stage4';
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
  Tabs,
} from '../components/ui';

function statusBadgeVariant(status: ContentStatus) {
  switch (status) {
    case 'Draft':
      return 'neutral';
    case 'In Review':
      return 'warning';
    case 'Approved':
      return 'teal';
    case 'Scheduled':
      return 'success';
  }
}

function platformChipTone(platform: ContentPlatform) {
  switch (platform) {
    case 'Instagram':
      return 'bg-pink-50 text-[#BE185D] border-pink-200 hover:bg-pink-100';
    case 'LinkedIn':
      return 'bg-blue-50 text-[#1D4ED8] border-blue-200 hover:bg-blue-100';
    case 'Facebook':
      return 'bg-indigo-50 text-[#4338CA] border-indigo-200 hover:bg-indigo-100';
    case 'YouTube Shorts':
      return 'bg-amber-50 text-[#B45309] border-amber-200 hover:bg-amber-100';
    case 'GBP Post':
      return 'bg-teal-50 text-[#0F766E] border-teal-200 hover:bg-teal-100';
  }
}

function platformAccentBar(platform: ContentPlatform) {
  switch (platform) {
    case 'Instagram':
      return 'border-l-[3px] border-l-[#EC4899]';
    case 'LinkedIn':
      return 'border-l-[3px] border-l-[#2563EB]';
    case 'Facebook':
      return 'border-l-[3px] border-l-[#4F46E5]';
    case 'YouTube Shorts':
      return 'border-l-[3px] border-l-[#F59E0B]';
    case 'GBP Post':
      return 'border-l-[3px] border-l-[#0D9488]';
  }
}

const DECEMBER_DAYS = Array.from({ length: 31 }, (_, i) => {
  const day = i + 1;
  return `2026-12-${String(day).padStart(2, '0')}`;
});

const ACTIVE_WEEK = ['2026-12-19', '2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25'];

export function ContentCalendarPage() {
  const { role, roleProfile, can, deniedReason, previewState, setPreviewState, pushToast } = useWorkspace();
  const [posts, setPosts] = useState<ContentPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'month' | 'week'>('week');
  const [statusFilter, setStatusFilter] = useState<'All' | ContentStatus>('All');
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [dragPostId, setDragPostId] = useState<string | null>(null);
  const [dragOverDate, setDragOverDate] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newClient, setNewClient] = useState('Kaveri Botanics');
  const [newPlatform, setNewPlatform] = useState<ContentPlatform>('Instagram');
  const [newDate, setNewDate] = useState('2026-12-22');
  const [newTime, setNewTime] = useState('10:00');
  const [newCaption, setNewCaption] = useState('');

  const canView = can('content:view');
  const canManage = can('content:manage');
  const canApprove = can('approvals:decide');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchContentPosts();
      setPosts(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load content calendar.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredPosts = useMemo(
    () => posts.filter((p) => statusFilter === 'All' || p.status === statusFilter),
    [posts, statusFilter]
  );

  const selectedPost = posts.find((p) => p.id === selectedPostId) ?? null;

  const handleTransition = async (post: ContentPost, nextStatus: ContentStatus) => {
    if ((nextStatus === 'Approved' || nextStatus === 'Scheduled') && !canApprove) {
      pushToast({ title: 'Approval permission required', description: deniedReason('approvals:decide'), variant: 'warning' });
      return;
    }
    if (nextStatus === 'In Review' && !canManage) {
      pushToast({ title: 'Edit permission required', description: deniedReason('content:manage'), variant: 'warning' });
      return;
    }
    const updated = await transitionContentStatus(post.id, nextStatus, reviewNote, roleProfile.userName, role);
    setPosts(updated);
    setReviewNote('');
    pushToast({
      title: `Post moved to ${nextStatus}`,
      description: `${post.title} updated and logged in Audit Log (DEMO).`,
      variant: 'success',
    });
  };

  const handleReschedule = async (postId: string, nextDate: string, nextTime: string) => {
    if (!canManage) return;
    const updated = await rescheduleContentPost(postId, nextDate, nextTime, roleProfile.userName, role);
    setPosts(updated);
    pushToast({ title: `Rescheduled to ${nextDate} ${nextTime} (DEMO)`, variant: 'info' });
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !canManage) return;
    const updated = await createContentPost(
      {
        title: newTitle.trim(),
        clientId: newClient.toLowerCase().replace(/\s+/g, '_'),
        clientName: newClient,
        platform: newPlatform,
        publishSupport:
          newPlatform === 'YouTube Shorts'
            ? 'Draft / manual handoff'
            : newPlatform === 'GBP Post'
            ? 'Gated (approval required)'
            : 'Direct API (when approved)',
        scheduledDate: newDate,
        scheduledTime: newTime,
        assignee: roleProfile.userName,
        caption: newCaption.trim() || 'Draft caption — edit before review.',
      },
      roleProfile.userName,
      role
    );
    setPosts(updated);
    setCreateOpen(false);
    setNewTitle('');
    setNewCaption('');
    pushToast({ title: 'Draft post created (DEMO)', description: 'Nothing is actually published in DEMO mode.', variant: 'success' });
  };

  const effectiveDenied = previewState === 'denied' || !canView;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <Breadcrumbs items={[{ label: 'Overview', to: '/' }, { label: 'Content Calendar' }]} />
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-[32px] leading-tight font-semibold tracking-tight text-[#0F172A]">
              Content Calendar
            </h1>
            <Badge variant="brand">DEMO DATA</Badge>
          </div>
          <p className="text-sm text-[#64748B]">
            Month and week planning across Draft, In Review, Approved, and Scheduled workflows.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            leftIcon={<Plus className="w-4 h-4" aria-hidden="true" />}
            disabled={!canManage}
            title={!canManage ? deniedReason('content:manage') : undefined}
            onClick={() => setCreateOpen(true)}
          >
            New Draft
          </Button>
          <Tabs
            activeId={viewMode}
            onChange={(v) => setViewMode(v as 'month' | 'week')}
            items={[
              { id: 'week', label: 'Week View' },
              { id: 'month', label: 'Month View' },
            ]}
          />
        </div>
      </div>

      <PageStateBar value={previewState} onChange={setPreviewState} />

      {effectiveDenied ? (
        <PermissionDeniedState
          description={deniedReason('content:view')}
          onResetState={previewState === 'denied' ? () => setPreviewState('ready') : undefined}
        />
      ) : previewState === 'loading' || loading ? (
        <PageLoadingState />
      ) : previewState === 'error' || error ? (
        <PageErrorState
          title="Unable to load content schedule"
          description={error ?? 'Simulated calendar sync failure.'}
          onRetry={() => {
            setPreviewState('ready');
            void loadData();
          }}
        />
      ) : previewState === 'empty' ? (
        <EmptyState
          icon={<CalendarDays className="w-6 h-6" aria-hidden="true" />}
          title="No scheduled content"
          description="Draft posts and review queues will appear here once created."
          action={<Button onClick={() => setPreviewState('ready')}>Load DEMO Calendar</Button>}
        />
      ) : (
        <div className="space-y-5">
          {previewState === 'partial' && (
            <PartialDataBanner sources="YouTube Shorts direct publish unavailable · GBP Posts gated pending API approval" />
          )}

          <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 px-4 py-3 text-xs text-[#312E81] flex items-start gap-2.5">
            <Info className="w-4 h-4 text-[#4F46E5] shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              <strong>Nothing is actually published in DEMO.</strong> Direct API scheduling requires approved provider scopes per network (e.g., Instagram/LinkedIn/Facebook). YouTube Shorts uses manual handoff, and Google Business Profile posts are gated behind API approval. Drag cards between days or edit the date inside the drawer.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter content by status">
              {(['All', 'Draft', 'In Review', 'Approved', 'Scheduled'] as const).map((st) => {
                const active = statusFilter === st;
                return (
                  <button
                    key={st}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                        : 'bg-white text-[#334155] border-[#E5E7EB] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    {st}
                  </button>
                );
              })}
            </div>
            <span className="text-xs text-[#64748B]">December 2026 · IST</span>
          </div>

          {viewMode === 'week' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
              {ACTIVE_WEEK.map((dateStr) => {
                const dayPosts = filteredPosts.filter((p) => p.scheduledDate === dateStr);
                const label = new Date(`${dateStr}T00:00:00`).toLocaleDateString('en-IN', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                });
                return (
                  <section
                    key={dateStr}
                    onDragOver={(e) => {
                      if (!canManage) return;
                      e.preventDefault();
                      setDragOverDate(dateStr);
                    }}
                    onDragLeave={() => setDragOverDate(null)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOverDate(null);
                      if (dragPostId) {
                        const target = posts.find((p) => p.id === dragPostId);
                        if (target && target.scheduledDate !== dateStr) {
                          void handleReschedule(dragPostId, dateStr, target.scheduledTime);
                        }
                        setDragPostId(null);
                      }
                    }}
                    className={`rounded-xl border p-3 space-y-2.5 min-h-[160px] transition-colors ${
                      dragOverDate === dateStr ? 'border-[#4F46E5] bg-indigo-50/60' : 'border-[#E5E7EB] bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <h2 className="text-xs font-semibold text-[#0F172A]">{label}</h2>
                      <span className="text-[11px] text-[#64748B] tabular-nums">{dayPosts.length}</span>
                    </div>
                    {dayPosts.length === 0 ? (
                      <p className="text-xs text-[#94A3B8] pt-4 text-center">Drop post or create draft</p>
                    ) : (
                      dayPosts.map((post) => (
                        <button
                          key={post.id}
                          type="button"
                          draggable={canManage}
                          onDragStart={() => setDragPostId(post.id)}
                          onDragEnd={() => {
                            setDragPostId(null);
                            setDragOverDate(null);
                          }}
                          onClick={() => setSelectedPostId(post.id)}
                          className={`w-full text-left rounded-lg bg-white border border-[#E5E7EB] p-3 space-y-2 hover:border-[#4F46E5] transition-colors cursor-pointer ${platformAccentBar(post.platform)} ${
                            canManage ? 'active:cursor-grabbing' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <Badge variant={statusBadgeVariant(post.status)}>{post.status}</Badge>
                            <span className="text-[11px] text-[#64748B] tabular-nums">{post.scheduledTime}</span>
                          </div>
                          <p className="text-sm font-medium text-[#0F172A] leading-snug">{post.title}</p>
                          <p className="text-[11px] text-[#64748B]">
                            {post.platform} · {post.clientName}
                          </p>
                        </button>
                      ))
                    )}
                  </section>
                );
              })}
            </div>
          ) : (
            <div className="dmp-card p-3 sm:p-4 overflow-x-auto">
              <div className="grid grid-cols-7 gap-2 min-w-[700px]">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d} className="text-xs font-medium text-[#64748B] px-2 pb-1">
                    {d}
                  </div>
                ))}
                {/* Dec 1, 2026 starts on Tuesday (2 empty leading cells) */}
                <div className="rounded-lg bg-[#F8FAFC]/50 min-h-[84px]" aria-hidden="true" />
                <div className="rounded-lg bg-[#F8FAFC]/50 min-h-[84px]" aria-hidden="true" />
                {DECEMBER_DAYS.map((dateStr) => {
                  const dayNum = Number(dateStr.slice(-2));
                  const dayPosts = filteredPosts.filter((p) => p.scheduledDate === dateStr);
                  return (
                    <div
                      key={dateStr}
                      className="rounded-lg border border-[#E5E7EB] bg-white p-2 min-h-[96px] space-y-1.5"
                    >
                      <span className="text-xs font-medium text-[#64748B] tabular-nums">{dayNum}</span>
                      {dayPosts.map((post) => (
                        <button
                          key={post.id}
                          type="button"
                          onClick={() => setSelectedPostId(post.id)}
                          className={`w-full text-left px-1.5 py-1 rounded border text-[11px] font-medium truncate cursor-pointer transition-colors ${platformChipTone(post.platform)}`}
                        >
                          {post.title}
                        </button>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Post Review Queue List (easy mobile scan) */}
          <section className="dmp-card p-5 space-y-3">
            <h2 className="text-base font-semibold text-[#0F172A]">All Posts & Publishing Support</h2>
            <div className="divide-y divide-[#E5E7EB]">
              {filteredPosts.map((post) => (
                <div key={post.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-[#0F172A]">{post.title}</span>
                      <Badge variant={statusBadgeVariant(post.status)}>{post.status}</Badge>
                    </div>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      {post.clientName} · {post.platform} ({post.publishSupport}) · {post.scheduledDate} {post.scheduledTime}
                    </p>
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => setSelectedPostId(post.id)}>
                    Review
                  </Button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      <Drawer
        open={Boolean(selectedPost)}
        onClose={() => setSelectedPostId(null)}
        title={selectedPost?.title ?? ''}
        subtitle={selectedPost ? `${selectedPost.platform} · ${selectedPost.clientName}` : undefined}
        footer={
          <Button variant="secondary" onClick={() => setSelectedPostId(null)}>
            Close
          </Button>
        }
      >
        {selectedPost && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={statusBadgeVariant(selectedPost.status)}>{selectedPost.status}</Badge>
              <Badge variant="neutral">{selectedPost.publishSupport}</Badge>
            </div>

            <div className="rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] p-3 text-xs space-y-2">
              <p className="text-[#64748B] inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                Scheduled: <strong className="text-[#0F172A] tabular-nums">{selectedPost.scheduledDate} at {selectedPost.scheduledTime} IST</strong>
              </p>
              <p className="text-[#64748B]">Assignee: <strong className="text-[#0F172A]">{selectedPost.assignee}</strong></p>
              {canManage && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Input
                    label="Reschedule date"
                    type="date"
                    value={selectedPost.scheduledDate}
                    onChange={(e) => {
                      if (e.target.value) void handleReschedule(selectedPost.id, e.target.value, selectedPost.scheduledTime);
                    }}
                  />
                  <Input
                    label="Time (IST)"
                    type="time"
                    value={selectedPost.scheduledTime}
                    onChange={(e) => {
                      if (e.target.value) void handleReschedule(selectedPost.id, selectedPost.scheduledDate, e.target.value);
                    }}
                  />
                </div>
              )}
            </div>

            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#0F172A]">Caption Draft</p>
              <p className="text-xs text-[#334155] leading-relaxed rounded-lg border border-[#E5E7EB] p-3 bg-white">
                {selectedPost.caption}
              </p>
            </div>

            {selectedPost.reviewerNote && (
              <div className="rounded-lg border border-teal-200 bg-teal-50/70 p-3 text-xs text-[#115E59]">
                <strong>Reviewer note:</strong> {selectedPost.reviewerNote}
              </div>
            )}

            <Input
              label="Reviewer / Workflow Note (optional)"
              placeholder="Add approval comment or revision note..."
              value={reviewNote}
              onChange={(e) => setReviewNote(e.target.value)}
              disabled={!canManage && !canApprove}
            />

            <div className="flex flex-wrap gap-2 pt-2 border-t border-[#E5E7EB]">
              {selectedPost.status === 'Draft' && (
                <Button
                  size="sm"
                  leftIcon={<Send className="w-3.5 h-3.5" aria-hidden="true" />}
                  disabled={!canManage}
                  title={!canManage ? deniedReason('content:manage') : undefined}
                  onClick={() => void handleTransition(selectedPost, 'In Review')}
                >
                  Submit for Review
                </Button>
              )}
              {selectedPost.status === 'In Review' && (
                <>
                  <Button
                    size="sm"
                    leftIcon={<CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />}
                    disabled={!canApprove}
                    title={!canApprove ? deniedReason('approvals:decide') : undefined}
                    onClick={() => void handleTransition(selectedPost, 'Approved')}
                  >
                    Approve Post
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={!canManage}
                    onClick={() => void handleTransition(selectedPost, 'Draft')}
                  >
                    Return to Draft
                  </Button>
                </>
              )}
              {selectedPost.status === 'Approved' && (
                <Button
                  size="sm"
                  disabled={!canApprove}
                  title={!canApprove ? deniedReason('approvals:decide') : undefined}
                  onClick={() => void handleTransition(selectedPost, 'Scheduled')}
                >
                  Mark Scheduled (DEMO)
                </Button>
              )}
            </div>

            {!canApprove && (
              <p className="text-[11px] text-[#64748B] flex items-center gap-1.5">
                <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
                {deniedReason('approvals:decide')}
              </p>
            )}
          </div>
        )}
      </Drawer>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New Content Draft"
        description="Creates a DEMO draft only — nothing is actually published."
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" form="create-content-form" disabled={!newTitle.trim()}>Create Draft</Button>
          </>
        }
      >
        <form id="create-content-form" onSubmit={(e) => void handleCreatePost(e)} className="space-y-4">
          <Input
            label="Post title"
            placeholder="e.g., Monsoon Hydration Reel Launch"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Client"
              value={newClient}
              onChange={(e) => setNewClient(e.target.value)}
              options={[
                { value: 'Kaveri Botanics', label: 'Kaveri Botanics' },
                { value: 'Deccan Fit Studio', label: 'Deccan Fit Studio' },
                { value: 'Veranda Homes', label: 'Veranda Homes' },
              ]}
            />
            <Select
              label="Platform"
              value={newPlatform}
              onChange={(e) => setNewPlatform(e.target.value as ContentPlatform)}
              options={[
                { value: 'Instagram', label: 'Instagram' },
                { value: 'LinkedIn', label: 'LinkedIn' },
                { value: 'Facebook', label: 'Facebook' },
                { value: 'YouTube Shorts', label: 'YouTube Shorts (manual handoff)' },
                { value: 'GBP Post', label: 'GBP Post (approval gated)' },
              ]}
            />
            <Input label="Date" type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} required />
            <Input label="Time (IST)" type="time" value={newTime} onChange={(e) => setNewTime(e.target.value)} required />
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="new-post-caption" className="font-medium text-[#0F172A]">Caption draft</label>
              <span className="tabular-nums text-[#64748B]">{newCaption.length} / 2200 chars</span>
            </div>
            <textarea
              id="new-post-caption"
              rows={4}
              maxLength={2200}
              value={newCaption}
              onChange={(e) => setNewCaption(e.target.value)}
              placeholder="Write your caption preview..."
              className="w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs text-[#0F172A]"
            />
          </div>
          {newCaption.trim() && (
            <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-3 text-xs space-y-1">
              <p className="font-semibold text-[#0F172A]">Preview · {newPlatform}</p>
              <p className="text-[#334155] whitespace-pre-wrap">{newCaption}</p>
            </div>
          )}
        </form>
      </Modal>
    </div>
  );
}
