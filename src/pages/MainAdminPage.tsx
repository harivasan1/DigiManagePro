import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Bell,
  Briefcase,
  CheckCircle2,
  Inbox,
  Mail,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  appendAdminActivity,
  loadAdminActivities,
  loadAdminClients,
  loadAdminNotices,
  saveAdminClients,
  saveAdminNotices,
  type AdminActivityEntry,
  type AdminNotice,
  type ManagedAdminClient,
  type ManagedClientStatus,
} from '../services/adminStore';
import {
  fetchServerConnectorStatus,
  getClientConnectorIds,
  saveClientConnectorIds,
  triggerClientModuleSync,
  type ClientConnectorIds,
  type ServerConnectorFlags,
} from '../services/connectorSyncService';
import {
  Badge,
  Breadcrumbs,
  Button,
  Input,
  Modal,
  PermissionDeniedState,
  ProviderLogo,
  Select,
  Tabs,
} from '../components/ui';

type AdminTab = 'clients' | 'inquiries' | 'notices' | 'lookup';

interface LiveInquiry {
  referenceId: string;
  name: string;
  email: string;
  company: string;
  message: string;
  receivedAt: string;
  emailDelivered: boolean;
  status: 'New' | 'Contacted' | 'Resolved';
}

function statusBadgeVariant(status: ManagedClientStatus) {
  switch (status) {
    case 'Active':
      return 'success';
    case 'Trial':
      return 'brand';
    case 'Paused':
      return 'warning';
    case 'Inactive':
      return 'neutral';
  }
}

export function MainAdminPage() {
  const { user } = useAuth();
  const { role, roleProfile, can, deniedReason, pushToast } = useWorkspace();

  const [activeTab, setActiveTab] = useState<AdminTab>('clients');
  const [clients, setClients] = useState<ManagedAdminClient[]>(() => loadAdminClients());
  const [notices, setNotices] = useState<AdminNotice[]>(() => loadAdminNotices());
  const [activities, setActivities] = useState<AdminActivityEntry[]>(() => loadAdminActivities());
  const [search, setSearch] = useState('');
  const [usageFilter, setUsageFilter] = useState<'all' | 'used' | 'unused'>('all');

  // Inquiries from live backend endpoint (/api/contact/inquiries)
  const [inquiries, setInquiries] = useState<LiveInquiry[]>([]);
  const [inqLoading, setInqLoading] = useState(false);
  const [inqError, setInqError] = useState<string | null>(null);

  // Server connector flags (booleans only)
  const [serverFlags, setServerFlags] = useState<ServerConnectorFlags | null>(null);

  // Add client modal
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newIndustry, setNewIndustry] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newManager, setNewManager] = useState('Divya Krishnan');
  const [newPlan, setNewPlan] = useState<'Free' | 'Pro' | 'Pro Max'>('Free');

  // Notice composer
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeMessage, setNoticeMessage] = useState('');
  const [noticeSeverity, setNoticeSeverity] = useState<'info' | 'warning' | 'success'>('info');
  const [noticeTargetType, setNoticeTargetType] = useState<'all' | 'client'>('all');
  const [noticeTargetClientId, setNoticeTargetClientId] = useState(clients[0]?.id ?? '');

  // Client & Email Lookup tab
  const [selectedClientId, setSelectedClientId] = useState<string>(clients[0]?.id ?? '');
  const [lookupEmail, setLookupEmail] = useState('');
  const [connectorDraft, setConnectorDraft] = useState<ClientConnectorIds>(() =>
    getClientConnectorIds(clients[0]?.id ?? '')
  );
  const [syncing, setSyncing] = useState(false);

  const canAdmin = can('security:audit') || role === 'Platform Super Admin' || role === 'Agency Owner' || role === 'Agency Admin';

  useEffect(() => {
    void fetchServerConnectorStatus()
      .then((res) => setServerFlags(res.connectors))
      .catch(() => setServerFlags(null));
  }, []);

  useEffect(() => {
    if (selectedClientId) {
      setConnectorDraft(getClientConnectorIds(selectedClientId));
    }
  }, [selectedClientId]);

  const loadLiveInquiries = useCallback(async () => {
    if (!user) {
      setInqError('Sign in with your verified admin email to view live inquiries submitted from /contact.');
      setInquiries([]);
      return;
    }
    setInqLoading(true);
    setInqError(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/contact/inquiries', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        inquiries?: LiveInquiry[];
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setInqError(data.error || 'Unable to load inquiries for this account.');
        setInquiries([]);
        return;
      }
      setInquiries(data.inquiries ?? []);
    } catch {
      setInqError('Network error while fetching live inquiries.');
    } finally {
      setInqLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (activeTab === 'inquiries' || activeTab === 'lookup') {
      void loadLiveInquiries();
    }
  }, [activeTab, loadLiveInquiries]);

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients.filter((c) => {
      if (usageFilter === 'used' && !c.usedRecently) return false;
      if (usageFilter === 'unused' && c.usedRecently) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.contactEmail.toLowerCase().includes(q) ||
        c.industry.toLowerCase().includes(q) ||
        c.assignedManager.toLowerCase().includes(q)
      );
    });
  }, [clients, search, usageFilter]);

  const selectedClient = clients.find((c) => c.id === selectedClientId) ?? clients[0] ?? null;
  const emailFilter = lookupEmail.trim().toLowerCase();

  const scopedActivities = useMemo(() => {
    return activities.filter((a) => {
      const matchClient = !selectedClient || a.clientId === selectedClient.id || !a.clientId;
      const matchEmail =
        !emailFilter ||
        (a.email || '').toLowerCase().includes(emailFilter) ||
        a.detail.toLowerCase().includes(emailFilter) ||
        a.actor.toLowerCase().includes(emailFilter);
      return matchClient && matchEmail;
    });
  }, [activities, selectedClient, emailFilter]);

  const scopedNotices = useMemo(() => {
    return notices.filter((n) => {
      if (n.targetType === 'all') return true;
      if (selectedClient && n.targetClientId === selectedClient.id) return true;
      if (emailFilter && (n.targetEmail || '').toLowerCase().includes(emailFilter)) return true;
      return false;
    });
  }, [notices, selectedClient, emailFilter]);

  const scopedInquiries = useMemo(() => {
    const targetEmail = emailFilter || selectedClient?.contactEmail.toLowerCase() || '';
    if (!targetEmail) return inquiries;
    return inquiries.filter((i) => i.email.toLowerCase().includes(targetEmail));
  }, [inquiries, emailFilter, selectedClient]);

  const handleToggleStatus = (client: ManagedAdminClient) => {
    const nextStatus: ManagedClientStatus = client.status === 'Active' ? 'Paused' : 'Active';
    const nextUsed = nextStatus === 'Active';
    const updated = clients.map((c) =>
      c.id === client.id ? { ...c, status: nextStatus, usedRecently: nextUsed } : c
    );
    setClients(updated);
    saveAdminClients(updated);
    setActivities(
      appendAdminActivity({
        clientId: client.id,
        email: client.contactEmail,
        actor: roleProfile.userName,
        action: `Changed status to ${nextStatus}`,
        detail: `${client.name} (${client.contactEmail}) marked ${nextUsed ? 'Used / Active' : 'Paused / Idle'}.`,
        category: 'Client',
      })
    );
    pushToast({ title: `${client.name} set to ${nextStatus}`, variant: 'success' });
  };

  const handleToggleUsedFlag = (client: ManagedAdminClient) => {
    const nextUsed = !client.usedRecently;
    const updated = clients.map((c) => (c.id === client.id ? { ...c, usedRecently: nextUsed } : c));
    setClients(updated);
    saveAdminClients(updated);
    setActivities(
      appendAdminActivity({
        clientId: client.id,
        email: client.contactEmail,
        actor: roleProfile.userName,
        action: nextUsed ? 'Marked as Used' : 'Marked as Not Used',
        detail: `Usage status updated for ${client.name}.`,
        category: 'Access',
      })
    );
  };

  const handleAddClient = (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim()) return;
    const id = `cli_${newName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${Date.now().toString().slice(-3)}`;
    const nextClient: ManagedAdminClient = {
      id,
      name: newName.trim(),
      industry: newIndustry.trim() || 'Digital Services',
      contactEmail: newEmail.trim(),
      assignedManager: newManager.trim() || 'Divya Krishnan',
      plan: newPlan,
      status: 'Active',
      usedRecently: true,
      lastActiveAt: 'Just now',
      connectedChannels: ['google_ads', 'ga4'],
      notes: 'Created from Main Admin Control Center.',
    };
    const updated = [nextClient, ...clients];
    setClients(updated);
    saveAdminClients(updated);
    setActivities(
      appendAdminActivity({
        clientId: id,
        email: nextClient.contactEmail,
        actor: roleProfile.userName,
        action: 'Added new client workspace',
        detail: `${nextClient.name} (${nextClient.contactEmail}) on ${nextClient.plan} plan.`,
        category: 'Client',
      })
    );
    setAddOpen(false);
    setNewName('');
    setNewIndustry('');
    setNewEmail('');
    setSelectedClientId(id);
    pushToast({ title: `${nextClient.name} added`, variant: 'success' });
  };

  const handleCreateNotice = (e: FormEvent) => {
    e.preventDefault();
    if (!noticeTitle.trim() || !noticeMessage.trim()) return;
    const targetClient = clients.find((c) => c.id === noticeTargetClientId);
    const next: AdminNotice = {
      id: `ntc_${Date.now()}`,
      title: noticeTitle.trim(),
      message: noticeMessage.trim(),
      severity: noticeSeverity,
      targetType: noticeTargetType,
      targetClientId: noticeTargetType === 'client' ? targetClient?.id : undefined,
      targetEmail: noticeTargetType === 'client' ? targetClient?.contactEmail : undefined,
      active: true,
      createdAt: new Date().toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      createdBy: roleProfile.userName,
    };
    const updated = [next, ...notices];
    setNotices(updated);
    saveAdminNotices(updated);
    setActivities(
      appendAdminActivity({
        clientId: next.targetClientId,
        email: next.targetEmail,
        actor: roleProfile.userName,
        action: 'Published notice',
        detail: `"${next.title}" sent to ${next.targetType === 'all' ? 'All Clients' : targetClient?.name || 'client'}.`,
        category: 'Notice',
      })
    );
    setNoticeTitle('');
    setNoticeMessage('');
    pushToast({ title: 'Notice published', variant: 'success' });
  };

  const handleDeleteNotice = (id: string) => {
    const updated = notices.filter((n) => n.id !== id);
    setNotices(updated);
    saveAdminNotices(updated);
  };

  const handleUpdateInquiryStatus = async (refId: string, status: LiveInquiry['status']) => {
    if (!user) return;
    try {
      const token = await user.getIdToken();
      const res = await fetch(`/api/contact/inquiries/${encodeURIComponent(refId)}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        pushToast({ title: 'Could not update inquiry status', variant: 'error' });
        return;
      }
      setInquiries((prev) => prev.map((i) => (i.referenceId === refId ? { ...i, status } : i)));
      setActivities(
        appendAdminActivity({
          actor: roleProfile.userName,
          action: `Inquiry ${refId} marked ${status}`,
          detail: `Updated contact inquiry status to ${status}.`,
          category: 'Inquiry',
        })
      );
      pushToast({ title: `Inquiry ${refId} → ${status}`, variant: 'success' });
    } catch {
      pushToast({ title: 'Network error updating inquiry', variant: 'error' });
    }
  };

  const handleSyncClientConnectors = async () => {
    if (!selectedClient) return;
    setSyncing(true);
    try {
      saveClientConnectorIds(selectedClient.id, connectorDraft);
      const res = await triggerClientModuleSync(selectedClient.id, selectedClient.name, connectorDraft);
      setConnectorDraft((prev) => ({ ...prev, lastSyncedAt: res.syncedAt }));
      setActivities(
        appendAdminActivity({
          clientId: selectedClient.id,
          email: selectedClient.contactEmail,
          actor: roleProfile.userName,
          action: 'Triggered cross-module connector sync',
          detail: `${res.activeLiveCount} live-ready channel(s) verified via server proxy for ${selectedClient.name}.`,
          category: 'Sync',
        })
      );
      pushToast({
        title: `Synced ${selectedClient.name}`,
        description:
          res.activeLiveCount > 0
            ? `${res.activeLiveCount} server-configured channel(s) synced across modules.`
            : 'Account IDs saved. Add server API credentials in Settings → Secrets to fetch live provider data.',
        variant: 'success',
      });
    } catch {
      pushToast({ title: 'Connector sync failed', variant: 'error' });
    } finally {
      setSyncing(false);
    }
  };

  if (!canAdmin) {
    return (
      <PermissionDeniedState
        title={`403 — Main Admin restricted for ${role}`}
        description={deniedReason('security:audit')}
      />
    );
  }

  const usedCount = clients.filter((c) => c.usedRecently).length;
  const unusedCount = clients.length - usedCount;
  const activeNoticeCount = notices.filter((n) => n.active).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <Breadcrumbs items={[{ label: 'Overview', to: '/' }, { label: 'Main Admin' }]} />
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-[32px] leading-tight font-semibold tracking-tight text-[#0F172A]">
              Main Admin Control Center
            </h1>
            <Badge variant="brand">ADMIN</Badge>
          </div>
          <p className="text-sm text-[#64748B]">
            Manage all clients, live contact inquiries, notices, used/not-used activity, and per-client connector syncs.
          </p>
        </div>

        <Button leftIcon={<Plus className="w-4 h-4" aria-hidden="true" />} onClick={() => setAddOpen(true)}>
          Add Client
        </Button>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          { label: 'Total Clients', value: clients.length, icon: Briefcase, tone: 'text-[#4F46E5] bg-indigo-50' },
          { label: 'Used / Active', value: usedCount, icon: UserCheck, tone: 'text-[#0F766E] bg-teal-50' },
          { label: 'Not Used / Idle', value: unusedCount, icon: Users, tone: 'text-[#B45309] bg-amber-50' },
          { label: 'Live Inquiries', value: inquiries.length, icon: Inbox, tone: 'text-[#2563EB] bg-blue-50' },
          { label: 'Active Notices', value: activeNoticeCount, icon: Bell, tone: 'text-[#6D28D9] bg-violet-50' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="dmp-card p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-medium text-[#64748B]">{card.label}</p>
                <p className="text-2xl font-bold text-[#0F172A] tabular-nums mt-0.5">{card.value}</p>
              </div>
              <span className={`w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0 ${card.tone}`}>
                <Icon className="w-4 h-4" aria-hidden="true" />
              </span>
            </div>
          );
        })}
      </div>

      <Tabs
        activeId={activeTab}
        onChange={(v) => setActiveTab(v as AdminTab)}
        items={[
          { id: 'clients', label: 'All Clients', count: clients.length },
          { id: 'inquiries', label: 'Inquiries (Live)', count: inquiries.length },
          { id: 'notices', label: 'Notices & Activities', count: activeNoticeCount },
          { id: 'lookup', label: 'Client & Email View' },
        ]}
      />

      {activeTab === 'clients' && (
        <section className="dmp-card p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search client, email, manager..."
                className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] text-sm text-[#0F172A] focus-visible:outline-2 focus-visible:outline-[#4F46E5]"
              />
            </div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by usage">
              {([
                { id: 'all', label: 'All' },
                { id: 'used', label: 'Used' },
                { id: 'unused', label: 'Not Used' },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setUsageFilter(opt.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                    usageFilter === opt.id
                      ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                      : 'bg-white text-[#334155] border-[#E5E7EB] hover:bg-[#F8FAFC]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs min-w-[820px]">
              <thead>
                <tr className="border-b border-[#E5E7EB] text-[#64748B]">
                  <th className="py-2.5 pr-3 font-medium">Client</th>
                  <th className="py-2.5 px-3 font-medium">Email &amp; Manager</th>
                  <th className="py-2.5 px-3 font-medium">Plan / Status</th>
                  <th className="py-2.5 px-3 font-medium">Usage</th>
                  <th className="py-2.5 px-3 font-medium">Channels</th>
                  <th className="py-2.5 pl-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {filteredClients.map((client) => (
                  <tr key={client.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 pr-3">
                      <p className="font-semibold text-[#0F172A]">{client.name}</p>
                      <p className="text-[11px] text-[#64748B]">{client.industry}</p>
                    </td>
                    <td className="py-3 px-3">
                      <a
                        href={`mailto:${client.contactEmail}`}
                        className="text-[#4F46E5] hover:underline font-medium inline-flex items-center gap-1"
                      >
                        <Mail className="w-3 h-3" aria-hidden="true" />
                        {client.contactEmail}
                      </a>
                      <p className="text-[11px] text-[#64748B]">{client.assignedManager}</p>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={statusBadgeVariant(client.status)}>{client.status}</Badge>
                        <Badge variant="neutral">{client.plan}</Badge>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => handleToggleUsedFlag(client)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer ${
                          client.usedRecently
                            ? 'bg-teal-50 text-[#0F766E] border-teal-200'
                            : 'bg-amber-50 text-[#B45309] border-amber-200'
                        }`}
                      >
                        {client.usedRecently ? 'Used' : 'Not Used'}
                      </button>
                      <p className="text-[10px] text-[#94A3B8] mt-1">{client.lastActiveAt}</p>
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-flex items-center gap-1.5">
                        {client.connectedChannels.map((ch) => (
                          <span
                            key={ch}
                            className="w-6 h-6 rounded-full bg-white border border-[#E5E7EB] inline-flex items-center justify-center"
                            title={ch}
                          >
                            <ProviderLogo provider={ch} className="w-3.5 h-3.5" />
                          </span>
                        ))}
                      </span>
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setSelectedClientId(client.id);
                            setLookupEmail(client.contactEmail);
                            setActiveTab('lookup');
                          }}
                        >
                          Manage
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleToggleStatus(client)}>
                          {client.status === 'Active' ? 'Pause' : 'Activate'}
                        </Button>
                        <Link
                          to={`/clients/${client.id}`}
                          className="text-[#4F46E5] font-medium hover:underline text-xs"
                        >
                          Open →
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeTab === 'inquiries' && (
        <section className="dmp-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">Live Contact Inquiries</h2>
              <p className="text-xs text-[#64748B]">
                Messages submitted via <code>/contact</code>, protected by verified admin sign-in.
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              loading={inqLoading}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />}
              onClick={() => void loadLiveInquiries()}
            >
              Refresh
            </Button>
          </div>

          {inqError ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-[#92400E] flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#D97706]" aria-hidden="true" />
              <div>
                <p className="font-semibold">{inqError}</p>
                <p className="mt-1">
                  Admin allowlist uses server env <code>ADMIN_EMAILS</code> (defaulting to <code>kharivasan@gmail.com</code>).
                </p>
              </div>
            </div>
          ) : inquiries.length === 0 ? (
            <p className="text-xs text-[#64748B] py-6 text-center">
              No live inquiries recorded in this server session yet. Submit a test message on <code>/contact</code>.
            </p>
          ) : (
            <div className="divide-y divide-[#E5E7EB]">
              {inquiries.map((inq) => (
                <article key={inq.referenceId} className="py-4 flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#0F172A]">{inq.name}</span>
                      <Badge variant="neutral">{inq.referenceId}</Badge>
                      <Badge
                        variant={
                          inq.status === 'Resolved'
                            ? 'success'
                            : inq.status === 'Contacted'
                            ? 'brand'
                            : 'warning'
                        }
                      >
                        {inq.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-[#4F46E5]">
                      <a href={`mailto:${inq.email}`} className="hover:underline">
                        {inq.email}
                      </a>
                      {inq.company ? ` · ${inq.company}` : ''}
                    </p>
                    <p className="text-xs text-[#334155] leading-relaxed">{inq.message}</p>
                    <p className="text-[11px] text-[#94A3B8] tabular-nums">
                      Received: {new Date(inq.receivedAt).toLocaleString('en-IN')}
                      {inq.emailDelivered ? ' · Forwarded by email' : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      aria-label={`Status for ${inq.referenceId}`}
                      value={inq.status}
                      onChange={(e) =>
                        void handleUpdateInquiryStatus(inq.referenceId, e.target.value as LiveInquiry['status'])
                      }
                      className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-xs text-[#0F172A]"
                    >
                      <option value="New">New</option>
                      <option value="Contacted">Contacted</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                    <a
                      href={`mailto:${inq.email}?subject=${encodeURIComponent(`Re: DigiManagePro Inquiry (${inq.referenceId})`)}`}
                      className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#0F172A]"
                    >
                      <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                      Reply
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === 'notices' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form onSubmit={handleCreateNotice} className="lg:col-span-5 dmp-card p-5 space-y-4">
            <h2 className="text-base font-semibold text-[#0F172A] flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#4F46E5]" aria-hidden="true" />
              Post Admin Notice
            </h2>
            <Input
              label="Notice title"
              value={noticeTitle}
              onChange={(e) => setNoticeTitle(e.target.value)}
              placeholder="e.g., Monthly sync window scheduled"
              required
            />
            <div className="space-y-1">
              <label htmlFor="notice-message" className="block text-xs font-medium text-[#0F172A]">
                Message
              </label>
              <textarea
                id="notice-message"
                rows={3}
                value={noticeMessage}
                onChange={(e) => setNoticeMessage(e.target.value)}
                required
                placeholder="Write a notice for all clients or one specific workspace..."
                className="w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs text-[#0F172A]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Severity"
                value={noticeSeverity}
                onChange={(e) => setNoticeSeverity(e.target.value as 'info' | 'warning' | 'success')}
                options={[
                  { value: 'info', label: 'Info' },
                  { value: 'warning', label: 'Warning' },
                  { value: 'success', label: 'Success' },
                ]}
              />
              <Select
                label="Target"
                value={noticeTargetType}
                onChange={(e) => setNoticeTargetType(e.target.value as 'all' | 'client')}
                options={[
                  { value: 'all', label: 'All Clients' },
                  { value: 'client', label: 'Specific Client' },
                ]}
              />
            </div>
            {noticeTargetType === 'client' && (
              <Select
                label="Choose Client & Email"
                value={noticeTargetClientId}
                onChange={(e) => setNoticeTargetClientId(e.target.value)}
                options={clients.map((c) => ({ value: c.id, label: `${c.name} (${c.contactEmail})` }))}
              />
            )}
            <Button type="submit" className="w-full">
              Publish Notice
            </Button>
          </form>

          <div className="lg:col-span-7 space-y-5">
            <section className="dmp-card p-5 space-y-3">
              <h2 className="text-base font-semibold text-[#0F172A]">Active Notices</h2>
              <div className="space-y-2.5">
                {notices.map((n) => (
                  <div key={n.id} className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-3.5 flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={n.severity === 'warning' ? 'warning' : n.severity === 'success' ? 'success' : 'brand'}>
                          {n.severity}
                        </Badge>
                        <span className="text-sm font-semibold text-[#0F172A]">{n.title}</span>
                      </div>
                      <p className="text-xs text-[#334155]">{n.message}</p>
                      <p className="text-[11px] text-[#64748B]">
                        Target: {n.targetType === 'all' ? 'All Clients' : n.targetEmail} · {n.createdAt}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Delete notice ${n.title}`}
                      onClick={() => handleDeleteNotice(n.id)}
                      className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#DC2626] hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </section>

            <section className="dmp-card p-5 space-y-3">
              <h2 className="text-base font-semibold text-[#0F172A] flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#4F46E5]" aria-hidden="true" />
                Recent Admin &amp; Client Activities
              </h2>
              <div className="divide-y divide-[#F1F5F9]">
                {activities.slice(0, 15).map((a) => (
                  <div key={a.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                    <div>
                      <p className="font-medium text-[#0F172A]">
                        {a.action} <span className="text-[#64748B] font-normal">· {a.actor}</span>
                      </p>
                      <p className="text-[#64748B] mt-0.5">{a.detail}</p>
                    </div>
                    <span className="text-[10px] text-[#94A3B8] whitespace-nowrap tabular-nums">{a.timestamp}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {activeTab === 'lookup' && selectedClient && (
        <div className="space-y-5">
          <div className="dmp-card p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            <Select
              label="Choose Client"
              value={selectedClientId}
              onChange={(e) => {
                const id = e.target.value;
                setSelectedClientId(id);
                const found = clients.find((c) => c.id === id);
                if (found) setLookupEmail(found.contactEmail);
              }}
              options={clients.map((c) => ({ value: c.id, label: `${c.name} — ${c.status}` }))}
            />
            <Input
              label="Filter by Email"
              value={lookupEmail}
              onChange={(e) => setLookupEmail(e.target.value)}
              placeholder="name@company.com"
            />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
            {/* Client Basic Management + Auto-Sync Connector IDs */}
            <section className="dmp-card p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-[#0F172A]">{selectedClient.name}</h2>
                  <p className="text-xs text-[#64748B]">
                    {selectedClient.industry} · Manager: {selectedClient.assignedManager}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Badge variant={statusBadgeVariant(selectedClient.status)}>{selectedClient.status}</Badge>
                  <Badge variant={selectedClient.usedRecently ? 'success' : 'warning'}>
                    {selectedClient.usedRecently ? 'Used' : 'Not Used'}
                  </Badge>
                </div>
              </div>

              <div className="rounded-lg border border-indigo-200/80 bg-indigo-50/50 p-3 text-xs text-[#312E81]">
                <strong>Server-side API keys:</strong> For security, raw API keys never enter browser forms. Store keys once in{' '}
                <strong>Settings → Secrets</strong> (server env). Enter non-secret account IDs below so all modules sync automatically.
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Google Ads Customer ID"
                  value={connectorDraft.googleAdsCustomerId}
                  onChange={(e) => setConnectorDraft({ ...connectorDraft, googleAdsCustomerId: e.target.value })}
                  placeholder="482-910-3341"
                />
                <Input
                  label="Meta Ad Account ID"
                  value={connectorDraft.metaAdAccountId}
                  onChange={(e) => setConnectorDraft({ ...connectorDraft, metaAdAccountId: e.target.value })}
                  placeholder="act_291044810"
                />
                <Input
                  label="GA4 Property ID"
                  value={connectorDraft.ga4PropertyId}
                  onChange={(e) => setConnectorDraft({ ...connectorDraft, ga4PropertyId: e.target.value })}
                  placeholder="384910221"
                />
                <Input
                  label="Search Console Site URL"
                  value={connectorDraft.searchConsoleSite}
                  onChange={(e) => setConnectorDraft({ ...connectorDraft, searchConsoleSite: e.target.value })}
                  placeholder="https://example.com/"
                />
              </div>

              {serverFlags && (
                <div className="flex flex-wrap gap-2 text-[11px]">
                  {(
                    [
                      ['google_ads', 'Google Ads'],
                      ['meta_ads', 'Meta Ads'],
                      ['ga4', 'GA4'],
                      ['search_console', 'Search Console'],
                    ] as const
                  ).map(([key, label]) => (
                    <span
                      key={key}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${
                        serverFlags[key]
                          ? 'bg-teal-50 border-teal-200 text-[#0F766E]'
                          : 'bg-[#F8FAFC] border-[#E5E7EB] text-[#64748B]'
                      }`}
                    >
                      <ProviderLogo provider={key} className="w-3.5 h-3.5" />
                      {label}: {serverFlags[key] ? 'Key Ready' : 'DEMO'}
                    </span>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E5E7EB]">
                <span className="text-[11px] text-[#64748B]">
                  {connectorDraft.lastSyncedAt
                    ? `Last synced: ${new Date(connectorDraft.lastSyncedAt).toLocaleString('en-IN')}`
                    : 'Not synced yet'}
                </span>
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" size="sm" onClick={() => handleToggleStatus(selectedClient)}>
                    {selectedClient.status === 'Active' ? 'Pause Client' : 'Activate Client'}
                  </Button>
                  <Button
                    size="sm"
                    loading={syncing}
                    leftIcon={<RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />}
                    onClick={() => void handleSyncClientConnectors()}
                  >
                    Sync All Modules
                  </Button>
                </div>
              </div>
            </section>

            {/* Scoped Notices, Inquiries & Activity Feed */}
            <section className="dmp-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#0F172A]">Activities, Notices &amp; Inquiries</h2>
                <a
                  href={`mailto:${selectedClient.contactEmail}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#4F46E5] hover:underline"
                >
                  <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                  Email Client
                </a>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#0F172A]">Notices ({scopedNotices.length})</p>
                {scopedNotices.length === 0 ? (
                  <p className="text-xs text-[#94A3B8]">No notices targeting this client/email.</p>
                ) : (
                  scopedNotices.map((n) => (
                    <div key={n.id} className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-2.5 text-xs">
                      <p className="font-medium text-[#0F172A]">{n.title}</p>
                      <p className="text-[#64748B]">{n.message}</p>
                    </div>
                  ))
                )}
              </div>

              <div className="space-y-2 pt-2 border-t border-[#E5E7EB]">
                <p className="text-xs font-semibold text-[#0F172A]">
                  Matching Live Inquiries ({scopedInquiries.length})
                </p>
                {scopedInquiries.length === 0 ? (
                  <p className="text-xs text-[#94A3B8]">
                    {inqError ? inqError : 'No inquiries matched this email.'}
                  </p>
                ) : (
                  scopedInquiries.map((i) => (
                    <div key={i.referenceId} className="rounded-lg border border-blue-100 bg-blue-50/50 p-2.5 text-xs">
                      <p className="font-medium text-[#0F172A]">
                        {i.referenceId} · {i.status}
                      </p>
                      <p className="text-[#334155]">{i.message}</p>
                    </div>
                  ))
                )}
              </div>

              <div className="space-y-2 pt-2 border-t border-[#E5E7EB]">
                <p className="text-xs font-semibold text-[#0F172A]">
                  Activity History ({scopedActivities.length})
                </p>
                {scopedActivities.length === 0 ? (
                  <p className="text-xs text-[#94A3B8]">No activity entries match this client/email yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {scopedActivities.map((a) => (
                      <div key={a.id} className="flex items-start justify-between gap-2 text-xs">
                        <span className="inline-flex items-start gap-1.5 text-[#334155]">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#0D9488] shrink-0 mt-0.5" aria-hidden="true" />
                          <span>
                            <strong>{a.action}</strong> — {a.detail}
                          </span>
                        </span>
                        <span className="text-[10px] text-[#94A3B8] whitespace-nowrap">{a.timestamp}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      )}

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Managed Client"
        description="Adds a client workspace into the Main Admin management list."
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="admin-add-client-form" disabled={!newName.trim() || !newEmail.trim()}>
              Create Client
            </Button>
          </>
        }
      >
        <form id="admin-add-client-form" onSubmit={handleAddClient} className="space-y-3.5">
          <Input
            label="Client / Brand name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="e.g., Horizon Retail"
            required
          />
          <Input
            label="Primary contact email"
            type="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="owner@horizonretail.com"
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Industry"
              value={newIndustry}
              onChange={(e) => setNewIndustry(e.target.value)}
              placeholder="e.g., E-Commerce"
            />
            <Input
              label="Assigned manager"
              value={newManager}
              onChange={(e) => setNewManager(e.target.value)}
            />
          </div>
          <Select
            label="Plan"
            value={newPlan}
            onChange={(e) => setNewPlan(e.target.value as 'Free' | 'Pro' | 'Pro Max')}
            options={[
              { value: 'Free', label: 'Free (15-day trial)' },
              { value: 'Pro', label: 'Pro' },
              { value: 'Pro Max', label: 'Pro Max' },
            ]}
          />
        </form>
      </Modal>
    </div>
  );
}
