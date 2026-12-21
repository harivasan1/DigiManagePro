import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { ENV_CONFIG } from '../config/env';
import { auth, db, functions, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  AiInsightCard,
  ApprovalItem,
  AuditLogEntry,
  AutomationRule,
  ContentPost,
  ContentStatus,
  CrmLead,
  IntegrationItem,
  IntegrationProviderId,
  LeadStage,
  PrivacyRequest,
  RetentionSettings,
  ScheduledReport,
  WhiteLabelSettings,
} from '../types/stage4';

/**
 * Resolves the active organization ID strictly from the signed-in user's profile doc.
 * Returns null if unauthenticated, unverified, or no organization has been created yet.
 */
export async function resolveVerifiedOrgId(): Promise<string | null> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return null;
  try {
    const snap = await getDoc(doc(db, 'users', user.uid));
    if (!snap.exists()) return null;
    const orgId = snap.data().activeOrgId as string | undefined;
    return orgId && orgId.length > 0 ? orgId : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
  }
}

export async function listOrgDocs<T>(orgId: string, subcollection: string, maxDocs = 50): Promise<T[]> {
  const path = `organizations/${orgId}/${subcollection}`;
  try {
    const q = query(collection(db, path), limit(maxDocs));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as T);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export function subscribeOrgCollection<T>(
  orgId: string,
  subcollection: string,
  onData: (items: T[]) => void,
  onError?: (err: Error) => void,
  maxDocs = 50
): Unsubscribe {
  const path = `organizations/${orgId}/${subcollection}`;
  const q = query(collection(db, path), limit(maxDocs));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as T);
      onData(rows);
    },
    (err) => {
      if (onError) onError(err);
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export async function updateLeadStageInFirestore(
  orgId: string,
  leadId: string,
  nextStage: LeadStage,
  existingActivities: CrmLead['activities'],
  actor: string
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required.');
  const path = `organizations/${orgId}/leads/${leadId}`;
  const activities = [
    {
      id: `act_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actor,
      summary: `Moved stage to ${nextStage}.`,
      type: 'stage' as const,
    },
    ...(existingActivities ?? []),
  ].slice(0, 50);

  try {
    await updateDoc(doc(db, path), {
      stage: nextStage,
      activities,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateContentStatusInFirestore(
  orgId: string,
  postId: string,
  nextStatus: ContentStatus,
  reviewerNote?: string
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required.');
  const path = `organizations/${orgId}/contentItems/${postId}`;
  try {
    const patch: Record<string, unknown> = {
      status: nextStatus,
      updatedAtLabel: 'Just now',
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    };
    if (reviewerNote?.trim()) {
      patch.reviewerNote = reviewerNote.trim().slice(0, 500);
    }
    await updateDoc(doc(db, path), patch);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function decideApprovalInBackend(
  orgId: string,
  approvalId: string,
  decision: 'Approved' | 'Rejected',
  reason: string,
  actor: string
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required.');

  if (ENV_CONFIG.useCloudFunctions) {
    const fn = httpsCallable(functions, 'decideApproval');
    await fn({ orgId, approvalId, decision, reason });
    return;
  }

  const path = `organizations/${orgId}/approvals/${approvalId}`;
  try {
    await updateDoc(doc(db, path), {
      status: decision,
      decisionBy: actor.slice(0, 120),
      decisionAt: new Date().toISOString().slice(0, 64),
      decisionReason: reason.trim().slice(0, 600),
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function createAutomationRuleInFirestore(
  orgId: string,
  rule: Omit<AutomationRule, 'id' | 'lastTriggered' | 'requiresApproval'>
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required.');
  const ruleId = `aut_${Date.now().toString(36)}`;
  const path = `organizations/${orgId}/automationRules/${ruleId}`;
  const requiresApproval = rule.actionKind === 'Execution (requires approval)';

  try {
    await setDoc(doc(db, path), {
      orgId,
      ...rule,
      requiresApproval,
      lastTriggered: 'Never triggered',
      createdBy: uid,
      updatedBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ruleId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function toggleAutomationRuleInFirestore(
  orgId: string,
  ruleId: string,
  enabled: boolean
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required.');
  const path = `organizations/${orgId}/automationRules/${ruleId}`;
  try {
    await updateDoc(doc(db, path), {
      enabled,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateIntegrationMetadataInFirestore(
  orgId: string,
  providerId: IntegrationProviderId,
  patch: Partial<Pick<IntegrationItem, 'status' | 'tokenHealth' | 'lastSync' | 'errorTitle' | 'errorDetail' | 'nextStep'>>
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required.');
  const path = `organizations/${orgId}/integrations/${providerId}`;
  try {
    await updateDoc(doc(db, path), {
      ...patch,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function saveReportPresetInFirestore(
  orgId: string,
  preset: { id: string; name: string; clientId: string; metrics: string[]; channel?: string; rangePreset?: string }
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required.');
  const path = `organizations/${orgId}/savedReports/${preset.id}`;
  try {
    await setDoc(doc(db, path), {
      orgId,
      name: preset.name.trim().slice(0, 160),
      clientId: preset.clientId,
      metrics: preset.metrics.slice(0, 25),
      channel: preset.channel ?? 'all',
      rangePreset: preset.rangePreset ?? 'last_30d',
      createdBy: uid,
      updatedBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteReportPresetFromFirestore(
  orgId: string,
  reportId: string
): Promise<void> {
  const path = `organizations/${orgId}/savedReports/${reportId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function getOrgSettingDoc<T>(
  orgId: string,
  settingId: 'whiteLabel' | 'retention'
): Promise<T | null> {
  const path = `organizations/${orgId}/settings/${settingId}`;
  try {
    const snap = await getDoc(doc(db, path));
    if (!snap.exists()) return null;
    return snap.data() as T;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveWhiteLabelSettingInFirestore(
  orgId: string,
  settings: WhiteLabelSettings
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required.');
  const path = `organizations/${orgId}/settings/whiteLabel`;
  try {
    const existing = await getDoc(doc(db, path));
    const base = {
      orgId,
      agencyName: settings.agencyName.trim().slice(0, 120),
      logoText: settings.logoText.trim().slice(0, 12),
      primaryColor: settings.primaryColor.trim().slice(0, 20),
      accentColor: settings.accentColor.trim().slice(0, 20),
      footerText: settings.footerText.trim().slice(0, 300),
      customDomainNote: settings.customDomainNote.trim().slice(0, 200),
      showDemoWatermark: Boolean(settings.showDemoWatermark),
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    };
    if (existing.exists()) {
      await updateDoc(doc(db, path), base);
    } else {
      await setDoc(doc(db, path), { ...base, createdBy: uid, createdAt: serverTimestamp() });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveRetentionSettingInFirestore(
  orgId: string,
  settings: RetentionSettings
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required.');
  const path = `organizations/${orgId}/settings/retention`;
  try {
    const existing = await getDoc(doc(db, path));
    const base = {
      orgId,
      rawAnalyticsMonths: Math.max(1, Math.min(120, Math.round(settings.rawAnalyticsMonths))),
      crmLeadMonths: Math.max(1, Math.min(120, Math.round(settings.crmLeadMonths))),
      auditLogYears: Math.max(1, Math.min(20, Math.round(settings.auditLogYears))),
      exportedReportsDays: Math.max(7, Math.min(365, Math.round(settings.exportedReportsDays))),
      currencyDefault: settings.currencyDefault,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    };
    if (existing.exists()) {
      await updateDoc(doc(db, path), base);
    } else {
      await setDoc(doc(db, path), { ...base, createdBy: uid, createdAt: serverTimestamp() });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function decideAiInsightInFirestore(
  orgId: string,
  insightId: string,
  decision: 'Approved' | 'Rejected',
  reason: string
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required.');
  const path = `organizations/${orgId}/aiInsights/${insightId}`;
  try {
    await updateDoc(doc(db, path), {
      status: decision,
      decisionReason: reason.trim().slice(0, 600),
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function createScheduledReportInFirestore(
  orgId: string,
  item: Omit<ScheduledReport, 'id' | 'lastStatus' | 'nextRun'>
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required.');
  const scheduleId = `sch_${Date.now().toString(36)}`;
  const path = `organizations/${orgId}/scheduledReports/${scheduleId}`;
  try {
    await setDoc(doc(db, path), {
      orgId,
      name: item.name.trim().slice(0, 160),
      templateId: item.templateId.slice(0, 80),
      clientName: item.clientName.slice(0, 120),
      frequency: item.frequency,
      nextRun: 'Next cycle (DEMO)',
      recipients: item.recipients.slice(0, 20),
      active: Boolean(item.active),
      lastStatus: 'Queued (DEMO)',
      createdBy: uid,
      updatedBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return scheduleId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function createPrivacyRequestInFirestore(
  orgId: string,
  req: { type: 'Data Export' | 'Data Deletion'; subjectEmail: string; clientName: string; requestedBy: string }
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required.');
  const requestId = `prv_${Date.now().toString(36)}`;
  const path = `organizations/${orgId}/privacyRequests/${requestId}`;
  try {
    await setDoc(doc(db, path), {
      orgId,
      type: req.type,
      subjectEmail: req.subjectEmail.trim().slice(0, 200),
      clientName: req.clientName.trim().slice(0, 120),
      requestedBy: req.requestedBy.trim().slice(0, 120),
      requestedAt: new Date().toISOString().slice(0, 10),
      status: 'Pending Review',
      dueDate: 'In 14 days (DPDP/GDPR SLA)',
      createdBy: uid,
      updatedBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return requestId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export type FirestoreBackedEntities = {
  leads: CrmLead;
  approvals: ApprovalItem;
  auditLogs: AuditLogEntry;
  automationRules: AutomationRule;
  contentItems: ContentPost;
  integrations: IntegrationItem;
  aiInsights: AiInsightCard;
  scheduledReports: ScheduledReport;
  privacyRequests: PrivacyRequest;
};
