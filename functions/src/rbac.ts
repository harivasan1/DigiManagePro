import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import rbacConfig from './rbac.shared.json';

export type RoleName = keyof typeof rbacConfig.roles;
export type PermissionKey = (typeof rbacConfig.permissions)[number]['key'];

export const ALL_ROLES = Object.keys(rbacConfig.roles) as RoleName[];

export interface MemberRecord {
  orgId: string;
  uid: string;
  displayName: string;
  role: RoleName;
  assignedClientIds: string[];
  status: 'active' | 'suspended' | 'invited';
}

export function isValidRole(role: string): role is RoleName {
  return ALL_ROLES.includes(role as RoleName);
}

export function roleHasPermission(role: RoleName, permission: PermissionKey): boolean {
  const entry = rbacConfig.roles[role];
  if (!entry) return false;
  return (entry.permissions as string[]).includes(permission);
}

export function isOrgWideRole(role: RoleName): boolean {
  return Boolean(rbacConfig.roles[role]?.orgWide);
}

export async function requireActiveMember(
  orgId: string,
  uid: string,
  db: Firestore = getFirestore()
): Promise<MemberRecord> {
  const snap = await db.doc(`organizations/${orgId}/members/${uid}`).get();
  if (!snap.exists) {
    throw new HttpsError('permission-denied', 'You are not a member of this organization.');
  }
  const data = snap.data() as MemberRecord;
  if (data.status !== 'active') {
    throw new HttpsError('permission-denied', 'Your organization membership is not active.');
  }
  if (!isValidRole(data.role)) {
    throw new HttpsError('permission-denied', 'Invalid role assigned to member record.');
  }
  return data;
}

export function requirePermission(
  member: MemberRecord,
  permission: PermissionKey,
  clientId?: string
): void {
  if (!roleHasPermission(member.role, permission)) {
    throw new HttpsError(
      'permission-denied',
      `Role "${member.role}" lacks required permission "${permission}".`
    );
  }
  if (
    clientId &&
    !isOrgWideRole(member.role) &&
    !member.assignedClientIds.includes(clientId)
  ) {
    throw new HttpsError(
      'permission-denied',
      `You are not assigned to client "${clientId}".`
    );
  }
}
