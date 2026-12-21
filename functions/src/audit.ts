import { FieldValue, getFirestore, type Transaction } from 'firebase-admin/firestore';

export type AuditSeverity = 'info' | 'warning' | 'critical';
export type AuditCategory =
  | 'Approval'
  | 'Integration'
  | 'CRM'
  | 'Content'
  | 'Automation'
  | 'Privacy'
  | 'Billing'
  | 'Auth';

export interface AuditLogInput {
  orgId: string;
  actorUid: string;
  actorName: string;
  role: string;
  action: string;
  category: AuditCategory;
  resource: string;
  details: string;
  severity: AuditSeverity;
}

/**
 * Backend-only immutable audit trail writer.
 * Client SDK writes to organizations/{orgId}/auditLogs are strictly denied in firestore.rules.
 */
export async function writeAuditLog(
  input: AuditLogInput,
  tx?: Transaction
): Promise<string> {
  const db = getFirestore();
  const ref = db.collection(`organizations/${input.orgId}/auditLogs`).doc();
  const payload = {
    orgId: input.orgId,
    actorUid: input.actorUid,
    actorName: input.actorName.slice(0, 120),
    role: input.role.slice(0, 60),
    action: input.action.slice(0, 160),
    category: input.category,
    resource: input.resource.slice(0, 200),
    details: input.details.slice(0, 800),
    severity: input.severity,
    createdBy: input.actorUid,
    updatedBy: input.actorUid,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  };

  if (tx) {
    tx.set(ref, payload);
  } else {
    await ref.set(payload);
  }
  return ref.id;
}
