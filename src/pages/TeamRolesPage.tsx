import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Lock,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserX,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { canInviteTeamMember } from '../config/accountSetup';
import {
  ALL_ROLES,
  PERMISSION_DEFINITIONS,
  ROLE_PROFILES,
  hasPermission,
} from '../config/permissions';
import { PLANS } from '../config/plans';
import { useAuth } from '../context/AuthContext';
import { useBilling } from '../context/BillingContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { DEMO_TEAM_MEMBERS } from '../services/demoDataService';
import { appendAuditLog } from '../services/stage4Service';
import type { DemoRole } from '../types/app';
import { maskEmail } from '../utils/workspaceShortcuts';
import {
  Avatar,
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
} from '../components/ui';

interface ManagedMember {
  id: string;
  name: string;
  email: string;
  role: DemoRole;
  scope: string;
  status: 'Active' | 'Suspended';
  lastActive: string;
}

interface PendingInvite {
  id: string;
  email: string;
  role: DemoRole;
  scope: string;
  sentAt: string;
}

const MEMBERS_STORAGE_KEY = 'dmp_s8_team_members_v1';
const INVITES_STORAGE_KEY = 'dmp_s8_team_invites_v1';

const INITIAL_MEMBERS: ManagedMember[] = DEMO_TEAM_MEMBERS.map((m, idx) => ({
  id: m.id,
  name: m.name,
  email: m.email,
  role: (ALL_ROLES.includes(m.role as DemoRole) ? m.role : 'Analyst') as DemoRole,
  scope: m.scope,
  status: m.status === 'Active' ? 'Active' : 'Suspended',
  lastActive: idx === 0 ? '2 min ago' : idx === 1 ? '1 hr ago' : 'Yesterday',
}));

const INITIAL_INVITES: PendingInvite[] = [
  {
    id: 'inv_1',
    email: 'kavya.patel@demo-agency.example',
    role: 'Analyst',
    scope: 'Kaveri Botanics, Deccan Fit',
    sentAt: '2026-12-18',
  },
];

function loadList<T>(key: string, fallback: T[]): T[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as T[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return fallback;
}

function saveList<T>(key: string, list: T[]) {
  try {
    window.localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

export function TeamRolesPage() {
  const { organization, memberCount } = useAuth();
  const { subscription } = useBilling();
  const { role, setRole, roleProfile, can, deniedReason, previewState, setPreviewState, pushToast } = useWorkspace();

  const [members, setMembers] = useState<ManagedMember[]>(() => loadList(MEMBERS_STORAGE_KEY, INITIAL_MEMBERS));
  const [invites, setInvites] = useState<PendingInvite[]>(() => loadList(INVITES_STORAGE_KEY, INITIAL_INVITES));
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'All' | DemoRole>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Suspended'>('All');

  // Invite modal state
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<DemoRole>('Analyst');
  const [inviteScope, setInviteScope] = useState('Assigned clients only');

  // Edit / Confirm modals
  const [editingMember, setEditingMember] = useState<ManagedMember | null>(null);
  const [editRole, setEditRole] = useState<DemoRole>('Analyst');
  const [editScope, setEditScope] = useState('');
  const [confirmAction, setConfirmAction] = useState<{
    kind: 'suspend' | 'reactivate' | 'remove';
    member: ManagedMember;
  } | null>(null);

  const canManageTeam = can('org:manage') || role === 'Agency Owner' || role === 'Platform Super Admin' || role === 'Agency Admin';
  const activePlan = PLANS[subscription.plan];
  const usedSeats = members.filter((m) => m.status === 'Active').length + invites.length;
  const seatLimitReached = usedSeats >= activePlan.limits.seats;

  const inviteGate = canInviteTeamMember({
    accountType: organization?.accountType,
    chosenPlan: organization?.chosenPlan ?? subscription.plan,
    currentMemberCount: Math.max(memberCount, usedSeats),
  });

  const ownerCount = members.filter((m) => m.role === 'Agency Owner' && m.status === 'Active').length;

  const filteredMembers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return members.filter((m) => {
      if (roleFilter !== 'All' && m.role !== roleFilter) return false;
      if (statusFilter !== 'All' && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.scope.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q)
      );
    });
  }, [members, query, roleFilter, statusFilter]);

  const effectiveState = !can('team:view') ? 'denied' : previewState;

  const handleSendInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.includes('@') || !canManageTeam || !inviteGate.allowed || seatLimitReached) return;
    const next: PendingInvite = {
      id: `inv_${Date.now()}`,
      email: inviteEmail.trim(),
      role: inviteRole,
      scope: inviteScope.trim() || 'Assigned clients',
      sentAt: new Date().toISOString().slice(0, 10),
    };
    const updated = [next, ...invites];
    setInvites(updated);
    saveList(INVITES_STORAGE_KEY, updated);
    appendAuditLog({
      actor: roleProfile.userName,
      role,
      action: 'Invited team member',
      category: 'Auth',
      resource: next.email,
      details: `Role: ${next.role} · Scope: ${next.scope} (DEMO — no email sent)`,
      severity: 'info',
    });
    setInviteOpen(false);
    setInviteEmail('');
    pushToast({ title: 'Invitation queued (DEMO)', description: 'No live email dispatched.', variant: 'success' });
  };

  const handleSaveMemberEdit = () => {
    if (!editingMember || !canManageTeam) return;
    const isLastOwner = editingMember.role === 'Agency Owner' && ownerCount <= 1;
    if (isLastOwner && editRole !== 'Agency Owner') {
      pushToast({
        title: 'Cannot demote last Agency Owner',
        description: 'Promote another member to Agency Owner before changing this role.',
        variant: 'warning',
      });
      return;
    }
    const isSelf = editingMember.name === roleProfile.userName;
    if (isSelf && editRole !== editingMember.role) {
      pushToast({
        title: 'Self-role change blocked',
        description: 'Ask another owner or admin to change your own role.',
        variant: 'warning',
      });
      return;
    }
    const updated = members.map((m) =>
      m.id === editingMember.id ? { ...m, role: editRole, scope: editScope.trim() || m.scope } : m
    );
    setMembers(updated);
    saveList(MEMBERS_STORAGE_KEY, updated);
    appendAuditLog({
      actor: roleProfile.userName,
      role,
      action: 'Updated member role/scope',
      category: 'Auth',
      resource: editingMember.name,
      details: `Role: ${editingMember.role} → ${editRole} · Scope: ${editScope} (DEMO)`,
      severity: 'warning',
    });
    setEditingMember(null);
    pushToast({ title: 'Member updated & logged (DEMO)', variant: 'success' });
  };

  const handleConfirmMemberAction = () => {
    if (!confirmAction || !canManageTeam) return;
    const { kind, member } = confirmAction;
    if (member.role === 'Agency Owner' && ownerCount <= 1 && (kind === 'remove' || kind === 'suspend')) {
      pushToast({
        title: 'Protected last Agency Owner',
        description: 'The last active Agency Owner cannot be suspended or removed.',
        variant: 'error',
      });
      setConfirmAction(null);
      return;
    }
    const updated =
      kind === 'remove'
        ? members.filter((m) => m.id !== member.id)
        : members.map((m) =>
            m.id === member.id ? { ...m, status: kind === 'suspend' ? ('Suspended' as const) : ('Active' as const) } : m
          );
    setMembers(updated);
    saveList(MEMBERS_STORAGE_KEY, updated);
    appendAuditLog({
      actor: roleProfile.userName,
      role,
      action: kind === 'remove' ? 'Removed team member' : kind === 'suspend' ? 'Suspended team member' : 'Reactivated team member',
      category: 'Auth',
      resource: member.name,
      details: `${member.role} (DEMO)`,
      severity: kind === 'remove' ? 'critical' : 'warning',
    });
    setConfirmAction(null);
    pushToast({ title: `Member ${kind} completed (DEMO)`, variant: kind === 'remove' ? 'info' : 'success' });
  };

  const handleRevokeInvite = (id: string, email: string) => {
    const updated = invites.filter((i) => i.id !== id);
    setInvites(updated);
    saveList(INVITES_STORAGE_KEY, updated);
    appendAuditLog({
      actor: roleProfile.userName,
      role,
      action: 'Revoked invitation',
      category: 'Auth',
      resource: email,
      details: 'Removed from pending DEMO invites queue.',
      severity: 'info',
    });
    pushToast({ title: 'Invitation revoked (DEMO)', variant: 'info' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <Breadcrumbs items={[{ label: 'Overview', to: '/' }, { label: 'Team & Roles' }]} />
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-[32px] leading-tight font-semibold tracking-tight text-[#0F172A]">
              Team &amp; Roles
            </h1>
            <Badge variant="brand">DEMO DATA</Badge>
            {!canManageTeam && <Badge variant="neutral">Read-only</Badge>}
          </div>
          <p className="text-sm text-[#64748B] max-w-3xl">
            Manage workspace members, pending invitations, and client-scoped roles across all 10 RBAC roles.
            In production, every permission is enforced server-side — never by UI alone.
          </p>
        </div>
        <Button
          leftIcon={<Plus className="w-4 h-4" aria-hidden="true" />}
          disabled={!canManageTeam || !inviteGate.allowed || seatLimitReached}
          title={
            !canManageTeam
              ? deniedReason('org:manage')
              : !inviteGate.allowed
              ? inviteGate.reason
              : seatLimitReached
              ? `Seat limit reached (${usedSeats}/${activePlan.limits.seats}). Upgrade plan.`
              : undefined
          }
          onClick={() => setInviteOpen(true)}
        >
          Invite Member
        </Button>
      </div>

      <PageStateBar value={previewState} onChange={setPreviewState} />

      {effectiveState === 'denied' && (
        <PermissionDeniedState
          description={
            !can('team:view')
              ? deniedReason('team:view')
              : 'Simulated 403 Permission Denied state preview for Team & Roles.'
          }
          onResetState={can('team:view') ? () => setPreviewState('ready') : undefined}
        />
      )}

      {effectiveState === 'loading' && <PageLoadingState />}

      {effectiveState === 'error' && (
        <PageErrorState
          title="Unable to load role matrix"
          description="Simulated failure while reading organization membership policies."
          onRetry={() => setPreviewState('ready')}
        />
      )}

      {effectiveState === 'empty' && (
        <EmptyState
          icon={<ShieldCheck className="w-6 h-6" aria-hidden="true" />}
          title="No team members assigned yet"
          description="Invited members appear here with client-scoped roles."
        />
      )}

      {(effectiveState === 'ready' || effectiveState === 'partial') && (
        <div className="space-y-6 dmp-animate-in">
          {effectiveState === 'partial' && (
            <PartialDataBanner
              sources="Team directory (SSO directory sync pending — showing local DEMO snapshot)"
              onDismiss={() => setPreviewState('ready')}
            />
          )}

          {(!inviteGate.allowed || seatLimitReached) && (
            <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs text-[#334155]">
                <Lock className="w-4 h-4 text-[#4F46E5] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#0F172A]">
                    {!inviteGate.allowed
                      ? 'Team invitations — available on upgrade'
                      : `Seat limit reached (${usedSeats} / ${activePlan.limits.seats} on ${activePlan.name})`}
                  </p>
                  <p className="mt-0.5">
                    {!inviteGate.allowed
                      ? inviteGate.reason
                      : 'Upgrade your plan in Billing to invite additional team members.'}
                  </p>
                </div>
              </div>
              <Link
                to={!inviteGate.allowed ? '/settings' : '/billing'}
                className="text-xs font-medium text-[#4F46E5] hover:underline shrink-0"
              >
                {!inviteGate.allowed ? 'Manage account type' : 'Upgrade in Billing'}
              </Link>
            </div>
          )}

          {/* Managed Members Directory */}
          <section className="dmp-card overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E5E7EB] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">
                  Workspace Members ({usedSeats} / {activePlan.limits.seats} seats used)
                </h2>
                <p className="text-xs text-[#64748B]">
                  Last Agency Owner protection and self-escalation prevention are enforced on every action.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Input
                  aria-label="Search team members"
                  placeholder="Search member or scope..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <select
                  aria-label="Filter by role"
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value as typeof roleFilter)}
                  className="h-9 px-2.5 rounded-lg border border-[#E5E7EB] bg-white text-[#0F172A] font-medium"
                >
                  <option value="All">All roles</option>
                  {ALL_ROLES.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                  className="h-9 px-2.5 rounded-lg border border-[#E5E7EB] bg-white text-[#0F172A] font-medium"
                >
                  <option value="All">All statuses</option>
                  <option value="Active">Active</option>
                  <option value="Suspended">Suspended</option>
                </select>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left min-w-[760px]">
                <thead className="bg-[#F8FAFC] border-b border-[#E5E7EB] text-xs text-[#64748B]">
                  <tr>
                    <th className="py-2.5 px-5 font-medium">Member</th>
                    <th className="py-2.5 px-4 font-medium">Role</th>
                    <th className="py-2.5 px-4 font-medium">Client Scope</th>
                    <th className="py-2.5 px-4 font-medium">Last Active</th>
                    <th className="py-2.5 px-4 font-medium">Status</th>
                    <th className="py-2.5 px-5 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {filteredMembers.map((member) => {
                    const isLastOwner = member.role === 'Agency Owner' && ownerCount <= 1;
                    const displayEmail = canManageTeam ? member.email : maskEmail(member.email);
                    return (
                      <tr key={member.id} className="hover:bg-[#F8FAFC]/70">
                        <td className="py-3 px-5">
                          <div className="flex items-center gap-3">
                            <Avatar name={member.name} size="sm" />
                            <div className="min-w-0">
                              <p className="font-medium text-[#0F172A] truncate">{member.name}</p>
                              <p className="text-xs text-[#64748B] truncate font-mono">{displayEmail}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs font-medium text-[#334155] whitespace-nowrap">
                          {member.role}
                          {isLastOwner && <span className="ml-1.5 text-[10px] text-[#64748B]">(last owner)</span>}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#64748B] whitespace-nowrap">{member.scope}</td>
                        <td className="py-3 px-4 text-xs text-[#64748B] tabular-nums whitespace-nowrap">{member.lastActive}</td>
                        <td className="py-3 px-4">
                          <Badge variant={member.status === 'Active' ? 'success' : 'warning'}>{member.status}</Badge>
                        </td>
                        <td className="py-3 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={!canManageTeam}
                              title={!canManageTeam ? deniedReason('org:manage') : undefined}
                              onClick={() => {
                                setEditingMember(member);
                                setEditRole(member.role);
                                setEditScope(member.scope);
                              }}
                            >
                              Edit
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={!canManageTeam || isLastOwner}
                              title={isLastOwner ? 'Last Agency Owner cannot be suspended' : undefined}
                              onClick={() =>
                                setConfirmAction({
                                  kind: member.status === 'Active' ? 'suspend' : 'reactivate',
                                  member,
                                })
                              }
                            >
                              <UserX className="w-3.5 h-3.5" aria-hidden="true" />
                              <span className="sr-only">{member.status === 'Active' ? 'Suspend' : 'Reactivate'}</span>
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={!canManageTeam || isLastOwner}
                              title={isLastOwner ? 'Last Agency Owner cannot be removed' : undefined}
                              onClick={() => setConfirmAction({ kind: 'remove', member })}
                            >
                              <Trash2 className="w-3.5 h-3.5 text-[#DC2626]" aria-hidden="true" />
                              <span className="sr-only">Remove</span>
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Pending Invitations */}
          <section className="dmp-card p-5 space-y-3">
            <h2 className="text-base font-semibold text-[#0F172A]">Pending Invitations ({invites.length})</h2>
            {invites.length === 0 ? (
              <p className="text-xs text-[#64748B]">No pending invitations.</p>
            ) : (
              <div className="divide-y divide-[#F1F5F9]">
                {invites.map((inv) => (
                  <div key={inv.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-medium text-[#0F172A] font-mono">{canManageTeam ? inv.email : maskEmail(inv.email)}</p>
                      <p className="text-[#64748B] mt-0.5">{inv.role} · {inv.scope} · Sent {inv.sentAt}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={!canManageTeam}
                        leftIcon={<RefreshCw className="w-3 h-3" aria-hidden="true" />}
                        onClick={() => pushToast({ title: `Invitation resent to ${inv.email} (DEMO)`, variant: 'info' })}
                      >
                        Resend
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={!canManageTeam}
                        onClick={() => handleRevokeInvite(inv.id, inv.email)}
                      >
                        Revoke
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 10-Role Access Matrix */}
          <section className="dmp-card overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">10-Role Access Matrix</h2>
                <p className="text-xs text-[#64748B]">
                  Highlighted column shows your active demo role (<strong className="text-[#0F172A]">{role}</strong>). Click any role header to preview its UI.
                </p>
              </div>
              <span className="text-xs text-[#64748B] tabular-nums">
                {PERMISSION_DEFINITIONS.length} permissions × {ALL_ROLES.length} roles
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-[#F8FAFC] border-b border-[#E5E7EB]">
                  <tr>
                    <th className="sticky left-0 z-10 bg-[#F8FAFC] py-3 px-4 font-medium text-[#0F172A] min-w-[200px] border-r border-[#E5E7EB]">
                      Permission
                    </th>
                    {ALL_ROLES.map((r) => {
                      const active = r === role;
                      return (
                        <th
                          key={r}
                          className={`py-2.5 px-2.5 text-center align-bottom min-w-[96px] ${
                            active ? 'bg-indigo-50/80 text-[#4F46E5]' : 'text-[#64748B]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setRole(r)}
                            className="font-medium hover:text-[#4F46E5] transition-colors cursor-pointer"
                            title={`Switch demo role to ${r}`}
                          >
                            <span className="block leading-tight">{ROLE_PROFILES[r].shortLabel}</span>
                            <span className="block text-[10px] font-normal text-[#64748B] mt-0.5">
                              {ROLE_PROFILES[r].scope}
                            </span>
                          </button>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {PERMISSION_DEFINITIONS.map((perm) => (
                    <tr key={perm.key} className="hover:bg-[#F8FAFC]/60">
                      <td className="sticky left-0 z-10 bg-white py-2.5 px-4 border-r border-[#F1F5F9]">
                        <p className="font-medium text-[#0F172A]">{perm.label}</p>
                        <p className="text-[11px] text-[#64748B]">{perm.group} · {perm.key}</p>
                      </td>
                      {ALL_ROLES.map((r) => {
                        const allowed = hasPermission(r, perm.key);
                        const active = r === role;
                        return (
                          <td
                            key={r}
                            className={`py-2.5 px-2.5 text-center ${active ? 'bg-indigo-50/40' : ''}`}
                          >
                            {allowed ? (
                              <span className="inline-flex items-center justify-center text-[#16A34A]" title={`${r}: Allowed`}>
                                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                                <span className="sr-only">Allowed</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center justify-center text-[#CBD5E1]" title={`${r}: Denied`}>
                                <Minus className="w-4 h-4" aria-hidden="true" />
                                <span className="sr-only">Denied</span>
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Plain-language Role Descriptions */}
          <section className="dmp-card p-5 space-y-3">
            <h2 className="text-base font-semibold text-[#0F172A]">Plain-language Role Guide</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              {ALL_ROLES.map((r) => (
                <div key={r} className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#0F172A]">{r}</span>
                    <Badge variant="neutral">{ROLE_PROFILES[r].scope}</Badge>
                  </div>
                  <p className="text-[#475569]">{ROLE_PROFILES[r].summary}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Invite Member Modal */}
      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite Team Member (DEMO)"
        description="Creates a pending invite record and logs to the Audit Log — no live email is sent."
        footer={
          <>
            <Button variant="secondary" onClick={() => setInviteOpen(false)}>Cancel</Button>
            <Button type="submit" form="invite-member-form" disabled={!inviteEmail.includes('@')}>Send Invite</Button>
          </>
        }
      >
        <form id="invite-member-form" onSubmit={handleSendInvite} className="space-y-4">
          <Input
            label="Work email"
            type="email"
            placeholder="name@agency.example"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            required
          />
          <Select
            label="Role"
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value as DemoRole)}
            options={ALL_ROLES.map((r) => ({ value: r, label: r }))}
          />
          <Input
            label="Assigned client scope"
            value={inviteScope}
            onChange={(e) => setInviteScope(e.target.value)}
            placeholder="e.g., Kaveri Botanics, Veranda Homes"
          />
        </form>
      </Modal>

      {/* Edit Member Role & Scope Modal */}
      <Modal
        open={Boolean(editingMember)}
        onClose={() => setEditingMember(null)}
        title={editingMember ? `Edit ${editingMember.name}` : 'Edit Member'}
        description="Changes are audited. Last Agency Owner cannot be demoted and self-escalation is blocked."
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditingMember(null)}>Cancel</Button>
            <Button onClick={handleSaveMemberEdit}>Save Changes</Button>
          </>
        }
      >
        {editingMember && (
          <div className="space-y-4">
            <Select
              label="Role"
              value={editRole}
              onChange={(e) => setEditRole(e.target.value as DemoRole)}
              options={ALL_ROLES.map((r) => ({ value: r, label: r }))}
            />
            <Input
              label="Client scope"
              value={editScope}
              onChange={(e) => setEditScope(e.target.value)}
            />
          </div>
        )}
      </Modal>

      {/* Confirm Suspend / Reactivate / Remove */}
      <Modal
        open={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        title={
          confirmAction
            ? `${confirmAction.kind === 'remove' ? 'Remove' : confirmAction.kind === 'suspend' ? 'Suspend' : 'Reactivate'} ${confirmAction.member.name}?`
            : ''
        }
        description="This action writes an entry to the immutable DEMO Audit Log."
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmAction(null)}>Cancel</Button>
            <Button
              variant={confirmAction?.kind === 'remove' ? 'danger' : 'primary'}
              onClick={handleConfirmMemberAction}
            >
              Confirm
            </Button>
          </>
        }
      >
        <p className="text-xs text-[#334155]">
          {confirmAction?.kind === 'remove'
            ? 'Removing this member revokes workspace access in the DEMO directory.'
            : confirmAction?.kind === 'suspend'
            ? 'Suspended members retain their history but cannot sign in until reactivated.'
            : 'Reactivating restores access under their previously assigned role and client scope.'}
        </p>
      </Modal>
    </div>
  );
}
