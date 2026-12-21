import { DEMO_CLIENTS } from './demoDataService';

export type ManagedClientStatus = 'Active' | 'Trial' | 'Paused' | 'Inactive';

export interface ManagedAdminClient {
  id: string;
  name: string;
  industry: string;
  contactEmail: string;
  assignedManager: string;
  plan: 'Free' | 'Pro' | 'Pro Max';
  status: ManagedClientStatus;
  usedRecently: boolean;
  lastActiveAt: string;
  connectedChannels: ('google_ads' | 'meta_ads' | 'ga4' | 'search_console')[];
  notes: string;
}

export interface AdminNotice {
  id: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'success';
  targetType: 'all' | 'client';
  targetClientId?: string;
  targetEmail?: string;
  active: boolean;
  createdAt: string;
  createdBy: string;
}

export interface AdminActivityEntry {
  id: string;
  clientId?: string;
  email?: string;
  actor: string;
  action: string;
  detail: string;
  category: 'Client' | 'Notice' | 'Sync' | 'Inquiry' | 'Access';
  timestamp: string;
}

const CLIENTS_KEY = 'dmp_admin_clients_v1';
const NOTICES_KEY = 'dmp_admin_notices_v1';
const ACTIVITIES_KEY = 'dmp_admin_activities_v1';

const SEED_CLIENTS: ManagedAdminClient[] = DEMO_CLIENTS.map((c, idx) => ({
  id: c.id,
  name: c.name,
  industry: c.industry,
  contactEmail:
    idx === 0
      ? 'priya@kaveribotanics.example'
      : idx === 1
      ? 'ops@northstarmobility.example'
      : idx === 2
      ? 'growth@verveclinics.example'
      : idx === 3
      ? 'team@atelierlumina.example'
      : 'hello@deccanfit.example',
  assignedManager: idx % 2 === 0 ? 'Divya Krishnan' : 'Rohan Mehta',
  plan: idx === 0 ? 'Pro Max' : idx === 1 || idx === 3 ? 'Pro' : 'Free',
  status: idx === 2 ? 'Paused' : idx === 4 ? 'Trial' : 'Active',
  usedRecently: idx !== 2,
  lastActiveAt: c.lastUpdated,
  connectedChannels:
    idx === 0
      ? ['google_ads', 'meta_ads', 'ga4', 'search_console']
      : idx === 1
      ? ['google_ads', 'meta_ads', 'ga4']
      : idx === 2
      ? ['google_ads']
      : ['meta_ads', 'ga4'],
  notes: idx === 2 ? 'Client paused spending review; follow up via email.' : 'Workspace active and healthy.',
}));

const SEED_NOTICES: AdminNotice[] = [
  {
    id: 'ntc_1',
    title: 'Server-side connector keys ready for mapping',
    message: 'Enter each client Account/Property ID inside Clients or Settings defaults. Secrets stay safely on the server.',
    severity: 'info',
    targetType: 'all',
    active: true,
    createdAt: '2026-12-20 09:30 IST',
    createdBy: 'Main Admin',
  },
  {
    id: 'ntc_2',
    title: 'Usage follow-up needed',
    message: 'Verve Health Clinics has not synced campaigns this week. Check account status or send a follow-up.',
    severity: 'warning',
    targetType: 'client',
    targetClientId: 'cli_verve',
    targetEmail: 'growth@verveclinics.example',
    active: true,
    createdAt: '2026-12-19 17:10 IST',
    createdBy: 'Main Admin',
  },
];

const SEED_ACTIVITIES: AdminActivityEntry[] = [
  {
    id: 'act_1',
    clientId: 'cli_kaveri',
    email: 'priya@kaveribotanics.example',
    actor: 'Divya Krishnan',
    action: 'Dashboard & Reports reviewed',
    detail: 'Checked Google Ads, Meta Ads, and GA4 performance snapshot.',
    category: 'Client',
    timestamp: '2026-12-20 11:20 IST',
  },
  {
    id: 'act_2',
    clientId: 'cli_verve',
    email: 'growth@verveclinics.example',
    actor: 'Main Admin',
    action: 'Marked workspace idle notice',
    detail: 'Flagged as Not Used recently; follow-up notice created.',
    category: 'Notice',
    timestamp: '2026-12-19 17:10 IST',
  },
  {
    id: 'act_3',
    clientId: 'cli_northstar',
    email: 'ops@northstarmobility.example',
    actor: 'Rohan Mehta',
    action: 'Connector IDs verified',
    detail: 'Google Ads Customer ID & GA4 Property ID mapped for auto-sync.',
    category: 'Sync',
    timestamp: '2026-12-18 14:40 IST',
  },
];

export function loadAdminClients(): ManagedAdminClient[] {
  try {
    const raw = window.localStorage.getItem(CLIENTS_KEY);
    if (!raw) return [...SEED_CLIENTS];
    const parsed = JSON.parse(raw) as ManagedAdminClient[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [...SEED_CLIENTS];
  } catch {
    return [...SEED_CLIENTS];
  }
}

export function saveAdminClients(clients: ManagedAdminClient[]): void {
  try {
    window.localStorage.setItem(CLIENTS_KEY, JSON.stringify(clients));
  } catch {
    // ignore storage errors
  }
}

export function loadAdminNotices(): AdminNotice[] {
  try {
    const raw = window.localStorage.getItem(NOTICES_KEY);
    if (!raw) return [...SEED_NOTICES];
    const parsed = JSON.parse(raw) as AdminNotice[];
    return Array.isArray(parsed) ? parsed : [...SEED_NOTICES];
  } catch {
    return [...SEED_NOTICES];
  }
}

export function saveAdminNotices(notices: AdminNotice[]): void {
  try {
    window.localStorage.setItem(NOTICES_KEY, JSON.stringify(notices));
  } catch {
    // ignore storage errors
  }
}

export function loadAdminActivities(): AdminActivityEntry[] {
  try {
    const raw = window.localStorage.getItem(ACTIVITIES_KEY);
    if (!raw) return [...SEED_ACTIVITIES];
    const parsed = JSON.parse(raw) as AdminActivityEntry[];
    return Array.isArray(parsed) ? parsed : [...SEED_ACTIVITIES];
  } catch {
    return [...SEED_ACTIVITIES];
  }
}

export function appendAdminActivity(
  entry: Omit<AdminActivityEntry, 'id' | 'timestamp'>
): AdminActivityEntry[] {
  const current = loadAdminActivities();
  const next: AdminActivityEntry = {
    ...entry,
    id: `act_${Date.now()}`,
    timestamp: new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }),
  };
  const updated = [next, ...current].slice(0, 100);
  try {
    window.localStorage.setItem(ACTIVITIES_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
  return updated;
}
