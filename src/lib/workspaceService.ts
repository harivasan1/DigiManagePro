import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { DEMO_SEED_BUNDLE } from '../data/staticCatalog';
import type {
  ApprovalRecord,
  AuditLogRecord,
  AutomationRuleRecord,
  CampaignRecord,
  ClientRecord,
  ContentRecord,
  CurrencyCode,
  LeadRecord,
  LeadStage,
  PrivacyRequestRecord,
  RoleName,
  TeamInviteRecord,
  WorkspaceRecord,
} from '../types/domain';

function makeSafeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export async function ensureUserAndWorkspace(params: {
  uid: string;
  email: string;
  displayName: string;
}): Promise<{ workspace: WorkspaceRecord; theme: 'light' | 'dark' }> {
  const userPath = `users/${params.uid}`;
  let theme: 'light' | 'dark' = 'light';
  let defaultWorkspaceId = `ws_${params.uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24)}`;

  try {
    const userSnap = await getDoc(doc(db, 'users', params.uid));
    if (!userSnap.exists()) {
      await setDoc(doc(db, 'users', params.uid), {
        uid: params.uid,
        email: params.email.slice(0, 200),
        displayName: (params.displayName || 'Agency Owner').slice(0, 120),
        defaultWorkspaceId,
        theme: 'light',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const data = userSnap.data();
      theme = data.theme === 'dark' ? 'dark' : 'light';
      if (typeof data.defaultWorkspaceId === 'string' && data.defaultWorkspaceId.length > 0) {
        defaultWorkspaceId = data.defaultWorkspaceId;
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  const wsPath = `workspaces/${defaultWorkspaceId}`;
  try {
    const wsSnap = await getDoc(doc(db, 'workspaces', defaultWorkspaceId));
    if (!wsSnap.exists()) {
      const initialWs = {
        name: `${(params.displayName || 'Primary').split(' ')[0]}'s Agency Workspace`.slice(0, 120),
        ownerUid: params.uid,
        planTier: 'Trial',
        defaultCurrency: 'INR',
        defaultTimezone: 'Asia/Kolkata',
        dataRegion: 'asia-south1',
        demoSeeded: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'workspaces', defaultWorkspaceId), initialWs);
      await appendAuditLog(defaultWorkspaceId, params.uid, params.displayName || 'Agency Owner', 'Agency Owner', 'Workspace Created', wsPath, 'Initialized new multi-tenant agency workspace.');
      return {
        theme,
        workspace: {
          id: defaultWorkspaceId,
          name: initialWs.name,
          ownerUid: params.uid,
          planTier: 'Trial',
          defaultCurrency: 'INR',
          defaultTimezone: 'Asia/Kolkata',
          dataRegion: 'asia-south1',
          demoSeeded: false,
        },
      };
    }
    const data = wsSnap.data();
    return {
      theme,
      workspace: {
        id: wsSnap.id,
        name: String(data.name),
        ownerUid: String(data.ownerUid),
        planTier: data.planTier,
        defaultCurrency: data.defaultCurrency,
        defaultTimezone: String(data.defaultTimezone),
        dataRegion: String(data.dataRegion),
        demoSeeded: Boolean(data.demoSeeded),
        brandAccent: data.brandAccent ? String(data.brandAccent) : undefined,
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, wsPath);
  }
}

export async function updateUserTheme(uid: string, theme: 'light' | 'dark'): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), { theme, updatedAt: serverTimestamp() });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadWorkspaceBundle(workspaceId: string, ownerUid: string): Promise<{
  clients: ClientRecord[];
  campaigns: CampaignRecord[];
  leads: LeadRecord[];
  content: ContentRecord[];
  approvals: ApprovalRecord[];
  auditLogs: AuditLogRecord[];
  privacyRequests: PrivacyRequestRecord[];
  automationRules: AutomationRuleRecord[];
  teamInvites: TeamInviteRecord[];
}> {
  const fetchCollection = async <T,>(sub: string): Promise<T[]> => {
    const path = `workspaces/${workspaceId}/${sub}`;
    try {
      const q = query(collection(db, path), where('ownerUid', '==', ownerUid), limit(50));
      const snap = await getDocs(q);
      return snap.docs.map((d) => {
        const raw = d.data();
        const createdAtLabel =
          raw.createdAt && typeof raw.createdAt.toDate === 'function'
            ? raw.createdAt.toDate().toISOString().slice(0, 16).replace('T', ' ')
            : undefined;
        return { id: d.id, ...raw, ...(sub === 'audit_logs' ? { createdAtLabel } : {}) } as T;
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  };

  const [
    clients,
    campaigns,
    leads,
    content,
    approvals,
    auditLogs,
    privacyRequests,
    automationRules,
    teamInvites,
  ] = await Promise.all([
    fetchCollection<ClientRecord>('clients'),
    fetchCollection<CampaignRecord>('campaigns'),
    fetchCollection<LeadRecord>('leads'),
    fetchCollection<ContentRecord>('content'),
    fetchCollection<ApprovalRecord>('approvals'),
    fetchCollection<AuditLogRecord>('audit_logs'),
    fetchCollection<PrivacyRequestRecord>('privacy_requests'),
    fetchCollection<AutomationRuleRecord>('automation_rules'),
    fetchCollection<TeamInviteRecord>('team_invites'),
  ]);

  return {
    clients,
    campaigns,
    leads,
    content,
    approvals,
    auditLogs,
    privacyRequests,
    automationRules,
    teamInvites,
  };
}

export async function appendAuditLog(
  workspaceId: string,
  ownerUid: string,
  actorName: string,
  actorRole: string,
  action: string,
  resource: string,
  summary: string
): Promise<void> {
  const path = `workspaces/${workspaceId}/audit_logs`;
  try {
    await setDoc(doc(db, path, makeSafeId('aud')), {
      workspaceId,
      ownerUid,
      actorName: actorName.slice(0, 100),
      actorRole: actorRole.slice(0, 60),
      action: action.slice(0, 120),
      resource: resource.slice(0, 200),
      summary: summary.slice(0, 400),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function seedDemoWorkspace(workspaceId: string, ownerUid: string, actorName: string): Promise<void> {
  const batch = writeBatch(db);
  const clientIds: string[] = [];

  DEMO_SEED_BUNDLE.clients.forEach((c, idx) => {
    const cid = `demo_client_${idx + 1}`;
    clientIds.push(cid);
    batch.set(doc(db, `workspaces/${workspaceId}/clients`, cid), {
      workspaceId,
      ownerUid,
      name: c.name,
      industry: c.industry,
      currency: c.currency,
      timezone: c.timezone,
      status: c.status,
      portalEnabled: c.portalEnabled,
      monthlyBudget: c.monthlyBudget,
      isDemo: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  DEMO_SEED_BUNDLE.campaigns.forEach((cmp, idx) => {
    batch.set(doc(db, `workspaces/${workspaceId}/campaigns`, `demo_camp_${idx + 1}`), {
      workspaceId,
      clientId: clientIds[cmp.clientIndex],
      ownerUid,
      provider: cmp.provider,
      name: cmp.name,
      objective: cmp.objective,
      status: cmp.status,
      dailyBudget: cmp.dailyBudget,
      spend: cmp.spend,
      impressions: cmp.impressions ?? 0,
      clicks: cmp.clicks,
      platformConversions: cmp.platformConversions,
      platformConversionValue: cmp.platformConversionValue ?? 0,
      ga4Sessions: cmp.ga4Sessions ?? 0,
      currency: cmp.currency,
      attributionWindow: cmp.attributionWindow,
      freshness: cmp.freshness,
      apiVersion: cmp.apiVersion ?? 'v1',
      isDemo: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  batch.update(doc(db, 'workspaces', workspaceId), {
    demoSeeded: true,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `workspaces/${workspaceId}`);
  }

  const batch2 = writeBatch(db);
  DEMO_SEED_BUNDLE.leads.forEach((l, idx) => {
    batch2.set(doc(db, `workspaces/${workspaceId}/leads`, `demo_lead_${idx + 1}`), {
      workspaceId,
      clientId: clientIds[l.clientIndex],
      ownerUid,
      fullName: l.fullName,
      company: l.company ?? '',
      sourceChannel: l.sourceChannel,
      stage: l.stage,
      dealValue: l.dealValue,
      currency: l.currency,
      assigneeName: l.assigneeName ?? 'Unassigned',
      consentStatus: l.consentStatus,
      consentSource: l.consentSource,
      notes: l.notes ?? '',
      isDemo: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  DEMO_SEED_BUNDLE.content.forEach((item, idx) => {
    batch2.set(doc(db, `workspaces/${workspaceId}/content`, `demo_post_${idx + 1}`), {
      workspaceId,
      clientId: clientIds[item.clientIndex],
      ownerUid,
      title: item.title,
      channel: item.channel,
      scheduledDate: item.scheduledDate,
      status: item.status,
      caption: item.caption,
      authorName: item.authorName,
      isDemo: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  DEMO_SEED_BUNDLE.approvals.forEach((ap, idx) => {
    batch2.set(doc(db, `workspaces/${workspaceId}/approvals`, `demo_apr_${idx + 1}`), {
      workspaceId,
      clientId: clientIds[ap.clientIndex],
      ownerUid,
      type: ap.type,
      title: ap.title,
      targetName: ap.targetName,
      beforeSummary: ap.beforeSummary,
      afterSummary: ap.afterSummary,
      evidenceNote: ap.evidenceNote,
      caveat: ap.caveat ?? '',
      status: 'Pending',
      requestedBy: ap.requestedBy,
      isDemo: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  try {
    await batch2.commit();
    await appendAuditLog(
      workspaceId,
      ownerUid,
      actorName,
      'Agency Owner',
      'DEMO Dataset Loaded',
      `workspaces/${workspaceId}`,
      'User explicitly loaded clearly tagged DEMO sample records for evaluation.'
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `workspaces/${workspaceId}`);
  }
}

export async function createClient(params: {
  workspaceId: string;
  ownerUid: string;
  actorName: string;
  name: string;
  industry: string;
  currency: CurrencyCode;
  timezone: string;
  monthlyBudget: number;
  portalEnabled: boolean;
}): Promise<string> {
  const id = makeSafeId('cli');
  const path = `workspaces/${params.workspaceId}/clients/${id}`;
  try {
    await setDoc(doc(db, `workspaces/${params.workspaceId}/clients`, id), {
      workspaceId: params.workspaceId,
      ownerUid: params.ownerUid,
      name: params.name.trim().slice(0, 120),
      industry: params.industry.trim().slice(0, 80),
      currency: params.currency,
      timezone: params.timezone.trim().slice(0, 64),
      status: 'Active',
      portalEnabled: params.portalEnabled,
      monthlyBudget: Math.max(0, Number(params.monthlyBudget) || 0),
      isDemo: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog(params.workspaceId, params.ownerUid, params.actorName, 'Agency Owner', 'Client Created', path, `Added client brand ${params.name}`);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateClient(params: {
  workspaceId: string;
  ownerUid: string;
  actorName: string;
  clientId: string;
  name: string;
  industry: string;
  currency: CurrencyCode;
  timezone: string;
  status: ClientRecord['status'];
  portalEnabled: boolean;
  monthlyBudget: number;
}): Promise<void> {
  const path = `workspaces/${params.workspaceId}/clients/${params.clientId}`;
  try {
    await updateDoc(doc(db, `workspaces/${params.workspaceId}/clients`, params.clientId), {
      name: params.name.trim().slice(0, 120),
      industry: params.industry.trim().slice(0, 80),
      currency: params.currency,
      timezone: params.timezone.trim().slice(0, 64),
      status: params.status,
      portalEnabled: params.portalEnabled,
      monthlyBudget: Math.max(0, Number(params.monthlyBudget) || 0),
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog(
      params.workspaceId,
      params.ownerUid,
      params.actorName,
      'Agency Owner',
      'Client Updated',
      path,
      `Updated brand settings for ${params.name} (${params.status}, budget ${params.monthlyBudget} ${params.currency}).`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createCampaignSnapshot(params: {
  workspaceId: string;
  clientId: string;
  ownerUid: string;
  actorName: string;
  provider: CampaignRecord['provider'];
  name: string;
  objective: string;
  status: CampaignRecord['status'];
  dailyBudget: number;
  spend: number;
  impressions: number;
  clicks: number;
  platformConversions: number;
  platformConversionValue: number;
  ga4Sessions: number;
  currency: CurrencyCode;
  attributionWindow: string;
  freshness: CampaignRecord['freshness'];
}): Promise<string> {
  const id = makeSafeId('cmp');
  const path = `workspaces/${params.workspaceId}/campaigns/${id}`;
  try {
    await setDoc(doc(db, `workspaces/${params.workspaceId}/campaigns`, id), {
      workspaceId: params.workspaceId,
      clientId: params.clientId,
      ownerUid: params.ownerUid,
      provider: params.provider,
      name: params.name.trim().slice(0, 160),
      objective: params.objective.trim().slice(0, 80) || 'Conversions',
      status: params.status,
      dailyBudget: Math.max(0, Number(params.dailyBudget) || 0),
      spend: Math.max(0, Number(params.spend) || 0),
      impressions: Math.max(0, Number(params.impressions) || 0),
      clicks: Math.max(0, Number(params.clicks) || 0),
      platformConversions: Math.max(0, Number(params.platformConversions) || 0),
      platformConversionValue: Math.max(0, Number(params.platformConversionValue) || 0),
      ga4Sessions: Math.max(0, Number(params.ga4Sessions) || 0),
      currency: params.currency,
      attributionWindow: params.attributionWindow.trim().slice(0, 64) || '30d click',
      freshness: params.freshness,
      apiVersion: params.provider === 'Google Ads' ? 'v26 (Manual)' : 'v27.0 (Manual)',
      isDemo: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog(
      params.workspaceId,
      params.ownerUid,
      params.actorName,
      'Agency Owner',
      'Campaign Snapshot Logged',
      path,
      `Logged manual ${params.provider} snapshot "${params.name}" (${params.spend} ${params.currency}).`
    );
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createLead(params: {
  workspaceId: string;
  clientId: string;
  ownerUid: string;
  actorName: string;
  fullName: string;
  company: string;
  sourceChannel: string;
  dealValue: number;
  currency: CurrencyCode;
  consentStatus: 'Granted' | 'Pending' | 'Withdrawn';
  consentSource: string;
  notes: string;
}): Promise<string> {
  const id = makeSafeId('lead');
  const path = `workspaces/${params.workspaceId}/leads/${id}`;
  try {
    await setDoc(doc(db, `workspaces/${params.workspaceId}/leads`, id), {
      workspaceId: params.workspaceId,
      clientId: params.clientId,
      ownerUid: params.ownerUid,
      fullName: params.fullName.trim().slice(0, 120),
      company: params.company.trim().slice(0, 120),
      sourceChannel: params.sourceChannel.trim().slice(0, 64),
      stage: 'New',
      dealValue: Math.max(0, Number(params.dealValue) || 0),
      currency: params.currency,
      assigneeName: params.actorName.slice(0, 100),
      consentStatus: params.consentStatus,
      consentSource: params.consentSource.trim().slice(0, 160),
      notes: params.notes.trim().slice(0, 600),
      isDemo: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog(params.workspaceId, params.ownerUid, params.actorName, 'Agency Owner', 'Lead Created', path, `Created lead ${params.fullName} (consent: ${params.consentStatus})`);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateLeadStageOrConsent(params: {
  workspaceId: string;
  ownerUid: string;
  actorName: string;
  leadId: string;
  stage?: LeadStage;
  consentStatus?: 'Granted' | 'Pending' | 'Withdrawn';
  notes?: string;
  dealValue?: number;
}): Promise<void> {
  const path = `workspaces/${params.workspaceId}/leads/${params.leadId}`;
  const patch: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (params.stage) patch.stage = params.stage;
  if (params.consentStatus) patch.consentStatus = params.consentStatus;
  if (typeof params.notes === 'string') patch.notes = params.notes.slice(0, 600);
  if (typeof params.dealValue === 'number') patch.dealValue = Math.max(0, params.dealValue);
  try {
    await updateDoc(doc(db, `workspaces/${params.workspaceId}/leads`, params.leadId), patch);
    await appendAuditLog(
      params.workspaceId,
      params.ownerUid,
      params.actorName,
      'Agency Owner',
      'Lead Updated',
      path,
      `Updated lead record (${Object.keys(patch).filter((k) => k !== 'updatedAt').join(', ')})`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function importLeadsBatch(params: {
  workspaceId: string;
  clientId: string;
  ownerUid: string;
  actorName: string;
  currency: CurrencyCode;
  consentSource: string;
  rows: { fullName: string; company: string; sourceChannel: string; dealValue: number }[];
}): Promise<void> {
  const path = `workspaces/${params.workspaceId}/leads`;
  const batch = writeBatch(db);
  params.rows.slice(0, 25).forEach((row) => {
    const id = makeSafeId('csv');
    batch.set(doc(db, path, id), {
      workspaceId: params.workspaceId,
      clientId: params.clientId,
      ownerUid: params.ownerUid,
      fullName: row.fullName.trim().slice(0, 120),
      company: row.company.trim().slice(0, 120),
      sourceChannel: row.sourceChannel.trim().slice(0, 64) || 'CSV Import',
      stage: 'New',
      dealValue: Math.max(0, Number(row.dealValue) || 0),
      currency: params.currency,
      assigneeName: params.actorName.slice(0, 100),
      consentStatus: 'Pending',
      consentSource: params.consentSource.trim().slice(0, 160),
      notes: 'Imported via bulk CSV upload (verify opt-in before outreach).',
      isDemo: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
  try {
    await batch.commit();
    await appendAuditLog(
      params.workspaceId,
      params.ownerUid,
      params.actorName,
      'Agency Owner',
      'Leads CSV Imported',
      path,
      `Imported ${Math.min(params.rows.length, 25)} leads with consent set to Pending.`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createContentDraft(params: {
  workspaceId: string;
  clientId: string;
  ownerUid: string;
  actorName: string;
  title: string;
  channel: ContentRecord['channel'];
  scheduledDate: string;
  caption: string;
}): Promise<string> {
  const id = makeSafeId('post');
  const path = `workspaces/${params.workspaceId}/content/${id}`;
  try {
    await setDoc(doc(db, `workspaces/${params.workspaceId}/content`, id), {
      workspaceId: params.workspaceId,
      clientId: params.clientId,
      ownerUid: params.ownerUid,
      title: params.title.trim().slice(0, 140),
      channel: params.channel,
      scheduledDate: params.scheduledDate.slice(0, 20),
      status: 'Draft',
      caption: params.caption.trim().slice(0, 1200),
      authorName: params.actorName.slice(0, 100),
      isDemo: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog(params.workspaceId, params.ownerUid, params.actorName, 'Agency Owner', 'Content Drafted', path, `Drafted ${params.channel} post: ${params.title}`);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateContentStatus(params: {
  workspaceId: string;
  ownerUid: string;
  actorName: string;
  contentId: string;
  status: ContentRecord['status'];
}): Promise<void> {
  const path = `workspaces/${params.workspaceId}/content/${params.contentId}`;
  try {
    await updateDoc(doc(db, `workspaces/${params.workspaceId}/content`, params.contentId), {
      status: params.status,
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog(params.workspaceId, params.ownerUid, params.actorName, 'Agency Owner', 'Content Status Changed', path, `Transitioned content item to ${params.status}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createApprovalRequest(params: {
  workspaceId: string;
  clientId: string;
  ownerUid: string;
  actorName: string;
  type: ApprovalRecord['type'];
  title: string;
  targetName: string;
  beforeSummary: string;
  afterSummary: string;
  evidenceNote: string;
  caveat: string;
  isDemo: boolean;
}): Promise<string> {
  const id = makeSafeId('apr');
  const path = `workspaces/${params.workspaceId}/approvals/${id}`;
  try {
    await setDoc(doc(db, `workspaces/${params.workspaceId}/approvals`, id), {
      workspaceId: params.workspaceId,
      clientId: params.clientId,
      ownerUid: params.ownerUid,
      type: params.type,
      title: params.title.trim().slice(0, 160),
      targetName: params.targetName.trim().slice(0, 160),
      beforeSummary: params.beforeSummary.trim().slice(0, 400),
      afterSummary: params.afterSummary.trim().slice(0, 400),
      evidenceNote: params.evidenceNote.trim().slice(0, 600),
      caveat: params.caveat.trim().slice(0, 400),
      status: 'Pending',
      requestedBy: params.actorName.slice(0, 100),
      isDemo: params.isDemo,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog(params.workspaceId, params.ownerUid, params.actorName, 'Agency Owner', 'Approval Requested', path, `Submitted for review: ${params.title}`);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function resolveApprovalRequest(params: {
  workspaceId: string;
  ownerUid: string;
  actorName: string;
  approvalId: string;
  decision: 'Approved' | 'Rejected';
  reviewerNote: string;
}): Promise<void> {
  const path = `workspaces/${params.workspaceId}/approvals/${params.approvalId}`;
  try {
    await updateDoc(doc(db, `workspaces/${params.workspaceId}/approvals`, params.approvalId), {
      status: params.decision,
      reviewerNote: params.reviewerNote.trim().slice(0, 400),
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog(
      params.workspaceId,
      params.ownerUid,
      params.actorName,
      'Agency Owner',
      `Approval ${params.decision}`,
      path,
      params.reviewerNote.trim() || `${params.decision} without additional comment.`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createPrivacyRequest(params: {
  workspaceId: string;
  ownerUid: string;
  actorName: string;
  requestType: PrivacyRequestRecord['requestType'];
  subjectLabel: string;
  regulation: PrivacyRequestRecord['regulation'];
  notes: string;
}): Promise<string> {
  const id = makeSafeId('dsar');
  const path = `workspaces/${params.workspaceId}/privacy_requests/${id}`;
  try {
    await setDoc(doc(db, `workspaces/${params.workspaceId}/privacy_requests`, id), {
      workspaceId: params.workspaceId,
      ownerUid: params.ownerUid,
      requestType: params.requestType,
      subjectLabel: params.subjectLabel.trim().slice(0, 160),
      regulation: params.regulation,
      status: 'Received',
      notes: params.notes.trim().slice(0, 400),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog(params.workspaceId, params.ownerUid, params.actorName, 'Agency Owner', 'Privacy Request Logged', path, `${params.regulation} ${params.requestType} request received.`);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePrivacyRequestStatus(params: {
  workspaceId: string;
  ownerUid: string;
  actorName: string;
  requestId: string;
  status: PrivacyRequestRecord['status'];
}): Promise<void> {
  const path = `workspaces/${params.workspaceId}/privacy_requests/${params.requestId}`;
  try {
    await updateDoc(doc(db, `workspaces/${params.workspaceId}/privacy_requests`, params.requestId), {
      status: params.status,
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog(params.workspaceId, params.ownerUid, params.actorName, 'Agency Owner', 'Privacy Status Updated', path, `DSAR status updated to ${params.status}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateWorkspaceSettings(params: {
  workspaceId: string;
  ownerUid: string;
  actorName: string;
  name: string;
  defaultCurrency: CurrencyCode;
  defaultTimezone: string;
  brandAccent?: string;
}): Promise<void> {
  const path = `workspaces/${params.workspaceId}`;
  const patch: Record<string, unknown> = {
    name: params.name.trim().slice(0, 120),
    defaultCurrency: params.defaultCurrency,
    defaultTimezone: params.defaultTimezone.trim().slice(0, 64),
    updatedAt: serverTimestamp(),
  };
  if (params.brandAccent) patch.brandAccent = params.brandAccent.slice(0, 16);
  try {
    await updateDoc(doc(db, 'workspaces', params.workspaceId), patch);
    await appendAuditLog(params.workspaceId, params.ownerUid, params.actorName, 'Agency Owner', 'Workspace Updated', path, `Updated branding/locale settings for ${params.name}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createAutomationRule(params: {
  workspaceId: string;
  ownerUid: string;
  actorName: string;
  name: string;
  metric: AutomationRuleRecord['metric'];
  threshold: number;
  channel: AutomationRuleRecord['channel'];
  cooldownHours: number;
}): Promise<string> {
  const id = makeSafeId('rule');
  const path = `workspaces/${params.workspaceId}/automation_rules/${id}`;
  try {
    await setDoc(doc(db, `workspaces/${params.workspaceId}/automation_rules`, id), {
      workspaceId: params.workspaceId,
      ownerUid: params.ownerUid,
      name: params.name.trim().slice(0, 120),
      metric: params.metric,
      threshold: Math.max(0, Number(params.threshold) || 0),
      channel: params.channel,
      cooldownHours: Math.max(0, Number(params.cooldownHours) || 24),
      enabled: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog(params.workspaceId, params.ownerUid, params.actorName, 'Agency Owner', 'Automation Rule Created', path, `Created rule "${params.name}" (${params.metric} >= ${params.threshold}).`);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleAutomationRule(params: {
  workspaceId: string;
  ownerUid: string;
  actorName: string;
  ruleId: string;
  enabled: boolean;
}): Promise<void> {
  const path = `workspaces/${params.workspaceId}/automation_rules/${params.ruleId}`;
  try {
    await updateDoc(doc(db, `workspaces/${params.workspaceId}/automation_rules`, params.ruleId), {
      enabled: params.enabled,
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog(params.workspaceId, params.ownerUid, params.actorName, 'Agency Owner', 'Automation Rule Toggled', path, `Rule set to ${params.enabled ? 'enabled' : 'disabled'}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createTeamInvite(params: {
  workspaceId: string;
  ownerUid: string;
  actorName: string;
  inviteeName: string;
  role: RoleName;
  scopeLabel: string;
}): Promise<string> {
  const id = makeSafeId('inv');
  const path = `workspaces/${params.workspaceId}/team_invites/${id}`;
  try {
    await setDoc(doc(db, `workspaces/${params.workspaceId}/team_invites`, id), {
      workspaceId: params.workspaceId,
      ownerUid: params.ownerUid,
      inviteeName: params.inviteeName.trim().slice(0, 100),
      role: params.role,
      scopeLabel: params.scopeLabel.trim().slice(0, 120),
      status: 'Draft',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog(params.workspaceId, params.ownerUid, params.actorName, 'Agency Owner', 'Team Invite Drafted', path, `Drafted ${params.role} invite for ${params.inviteeName}.`);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function revokeTeamInvite(params: {
  workspaceId: string;
  ownerUid: string;
  actorName: string;
  inviteId: string;
}): Promise<void> {
  const path = `workspaces/${params.workspaceId}/team_invites/${params.inviteId}`;
  try {
    await updateDoc(doc(db, `workspaces/${params.workspaceId}/team_invites`, params.inviteId), {
      status: 'Revoked',
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog(params.workspaceId, params.ownerUid, params.actorName, 'Agency Owner', 'Team Invite Revoked', path, 'Revoked draft role invitation.');
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export { addDoc };
