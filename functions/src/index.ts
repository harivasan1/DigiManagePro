import { initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore, Timestamp } from 'firebase-admin/firestore';
import { HttpsError, onCall, type CallableRequest } from 'firebase-functions/v2/https';
import {
  TRIAL_DAYS,
  assertOrgActiveAndWithinLimit,
} from './billing';
import { writeAuditLog } from './audit';
import { requireActiveMember, requirePermission, type RoleName } from './rbac';
import { enforceRateLimit } from './rateLimit';
import {
  AcceptInvitationSchema,
  CreateOrganizationSchema,
  DecideApprovalSchema,
  InviteMemberSchema,
} from './validation';

initializeApp();

const REGION = 'asia-south1';
const BASE_OPTIONS = {
  region: REGION,
  enforceAppCheck: true,
  maxInstances: 10,
};

function requireVerifiedCaller(request: CallableRequest<unknown>) {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'You must be signed in.');
  }
  if (!request.auth.token.email_verified) {
    throw new HttpsError(
      'permission-denied',
      'Email verification is required before accessing a workspace.'
    );
  }
  return {
    uid: request.auth.uid,
    email: (request.auth.token.email as string | undefined) ?? '',
    displayName: (request.auth.token.name as string | undefined) || 'Workspace User',
  };
}

/**
 * 1. createOrganization — creates tenant root & assigns caller as Agency Owner atomically.
 */
export const createOrganization = onCall(BASE_OPTIONS, async (request) => {
  const caller = requireVerifiedCaller(request);
  await enforceRateLimit('create_org', caller.uid, 5, 3600);

  const parsed = CreateOrganizationSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', parsed.error.issues[0]?.message ?? 'Invalid organization input.');
  }

  const db = getFirestore();
  const orgRef = db.collection('organizations').doc();
  const orgId = orgRef.id;
  const memberRef = db.doc(`organizations/${orgId}/members/${caller.uid}`);
  const userRef = db.doc(`users/${caller.uid}`);

  await db.runTransaction(async (tx) => {
    const cleanCompanyDetails =
      parsed.data.accountType === 'company' && parsed.data.companyDetails
        ? {
            companyName: parsed.data.companyDetails.companyName,
            companySize: parsed.data.companyDetails.companySize,
            country: parsed.data.companyDetails.country,
            industry: parsed.data.companyDetails.industry,
            ...(parsed.data.companyDetails.gstNumber
              ? { gstNumber: parsed.data.companyDetails.gstNumber }
              : {}),
            companyRole: parsed.data.companyDetails.companyRole,
          }
        : undefined;

    const cleanSoloDetails =
      parsed.data.accountType === 'solo' && parsed.data.soloDetails
        ? {
            fullName: parsed.data.soloDetails.fullName,
            country: parsed.data.soloDetails.country,
            primaryFocus: parsed.data.soloDetails.primaryFocus,
          }
        : undefined;

    const trialStartMs = Date.now();
    const trialEndsAt = Timestamp.fromMillis(trialStartMs + TRIAL_DAYS * 24 * 60 * 60 * 1000);

    tx.set(orgRef, {
      orgId,
      name: parsed.data.name,
      defaultCurrency: parsed.data.defaultCurrency,
      defaultTimezone: parsed.data.defaultTimezone,
      planTier: 'Trial',
      plan: 'free',
      status: 'trialing',
      billingCycle: 'monthly',
      trialStartedAt: FieldValue.serverTimestamp(),
      trialEndsAt,
      cancelAtPeriodEnd: false,
      accountType: parsed.data.accountType,
      ...(cleanCompanyDetails ? { companyDetails: cleanCompanyDetails } : {}),
      ...(cleanSoloDetails ? { soloDetails: cleanSoloDetails } : {}),
      chosenPlan: parsed.data.chosenPlan,
      isDemo: parsed.data.isDemo,
      createdBy: caller.uid,
      updatedBy: caller.uid,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    tx.set(memberRef, {
      orgId,
      uid: caller.uid,
      displayName: caller.displayName,
      role: 'Agency Owner' as RoleName,
      assignedClientIds: [],
      status: 'active',
      createdBy: caller.uid,
      updatedBy: caller.uid,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    tx.set(
      userRef,
      {
        uid: caller.uid,
        email: caller.email,
        displayName: caller.displayName,
        activeOrgId: orgId,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    await writeAuditLog(
      {
        orgId,
        actorUid: caller.uid,
        actorName: caller.displayName,
        role: 'Agency Owner',
        action: 'Created organization',
        category: 'Auth',
        resource: `organizations/${orgId}`,
        details: `Initialized ${parsed.data.accountType} tenant "${parsed.data.name}" (${parsed.data.defaultCurrency}, plan: ${parsed.data.chosenPlan}).`,
        severity: 'info',
      },
      tx
    );
  });

  return { orgId, role: 'Agency Owner' };
});

/**
 * 2. inviteMember — creates an expiring, single-use invitation (rate-limited).
 */
export const inviteMember = onCall(BASE_OPTIONS, async (request) => {
  const caller = requireVerifiedCaller(request);
  await enforceRateLimit('invite_member', caller.uid, 20, 3600);

  const parsed = InviteMemberSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', parsed.error.issues[0]?.message ?? 'Invalid invitation payload.');
  }

  const db = getFirestore();
  const member = await requireActiveMember(parsed.data.orgId, caller.uid, db);
  requirePermission(member, 'org:manage');

  // Block team invitations for single-owner Solo workspaces
  const orgSnap = await db.doc(`organizations/${parsed.data.orgId}`).get();
  if (!orgSnap.exists) {
    throw new HttpsError('not-found', 'Organization not found.');
  }
  const orgData = orgSnap.data() ?? {};
  if (orgData.accountType === 'solo') {
    throw new HttpsError(
      'failed-precondition',
      'Solo workspaces are owner-only. Switch to a Company account before inviting team members.'
    );
  }
  await assertOrgActiveAndWithinLimit(db, parsed.data.orgId, 'seats');

  // Non-owners cannot invite Platform Super Admin or Agency Owner
  if (
    member.role !== 'Agency Owner' &&
    member.role !== 'Platform Super Admin' &&
    (parsed.data.role === 'Agency Owner' || parsed.data.role === 'Platform Super Admin')
  ) {
    throw new HttpsError('permission-denied', 'Only Agency Owner can invite owner-level roles.');
  }

  const inviteRef = db.collection('invitations').doc();
  const expiresAt = Timestamp.fromMillis(Date.now() + parsed.data.expiresInHours * 3600 * 1000);

  await db.runTransaction(async (tx) => {
    tx.set(inviteRef, {
      orgId: parsed.data.orgId,
      email: parsed.data.email.toLowerCase(),
      role: parsed.data.role,
      assignedClientIds: parsed.data.assignedClientIds,
      status: 'pending',
      expiresAt,
      createdBy: caller.uid,
      updatedBy: caller.uid,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    await writeAuditLog(
      {
        orgId: parsed.data.orgId,
        actorUid: caller.uid,
        actorName: member.displayName,
        role: member.role,
        action: 'Created member invitation',
        category: 'Auth',
        resource: `invitations/${inviteRef.id}`,
        details: `Invited ${parsed.data.email.toLowerCase()} as ${parsed.data.role} (expires in ${parsed.data.expiresInHours}h).`,
        severity: 'info',
      },
      tx
    );
  });

  return { inviteId: inviteRef.id, expiresAt: expiresAt.toDate().toISOString() };
});

/**
 * 3. acceptInvitation — verifies single-use & expiry, matches verified email, writes member record.
 */
export const acceptInvitation = onCall(BASE_OPTIONS, async (request) => {
  const caller = requireVerifiedCaller(request);
  await enforceRateLimit('accept_invite', caller.uid, 10, 3600);

  const parsed = AcceptInvitationSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Invalid invitation ID.');
  }

  const db = getFirestore();
  const inviteRef = db.doc(`invitations/${parsed.data.inviteId}`);

  const result = await db.runTransaction(async (tx) => {
    const snap = await tx.get(inviteRef);
    if (!snap.exists) {
      throw new HttpsError('not-found', 'Invitation not found.');
    }
    const invite = snap.data() as {
      orgId: string;
      email: string;
      role: RoleName;
      assignedClientIds: string[];
      status: string;
      expiresAt: Timestamp;
    };

    if (invite.status !== 'pending') {
      throw new HttpsError('failed-precondition', 'This invitation has already been used or revoked.');
    }
    if (invite.expiresAt.toMillis() < Date.now()) {
      tx.update(inviteRef, { status: 'expired', updatedBy: caller.uid, updatedAt: FieldValue.serverTimestamp() });
      throw new HttpsError('deadline-exceeded', 'This invitation has expired.');
    }
    if (invite.email.toLowerCase() !== caller.email.toLowerCase()) {
      throw new HttpsError('permission-denied', 'Signed-in email does not match this invitation.');
    }

    const memberRef = db.doc(`organizations/${invite.orgId}/members/${caller.uid}`);
    tx.set(memberRef, {
      orgId: invite.orgId,
      uid: caller.uid,
      displayName: caller.displayName,
      role: invite.role,
      assignedClientIds: invite.assignedClientIds ?? [],
      status: 'active',
      createdBy: caller.uid,
      updatedBy: caller.uid,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    tx.update(inviteRef, {
      status: 'accepted',
      updatedBy: caller.uid,
      updatedAt: FieldValue.serverTimestamp(),
    });

    tx.set(
      db.doc(`users/${caller.uid}`),
      {
        uid: caller.uid,
        email: caller.email,
        displayName: caller.displayName,
        activeOrgId: invite.orgId,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    await writeAuditLog(
      {
        orgId: invite.orgId,
        actorUid: caller.uid,
        actorName: caller.displayName,
        role: invite.role,
        action: 'Accepted invitation',
        category: 'Auth',
        resource: `invitations/${parsed.data.inviteId}`,
        details: `Joined organization as ${invite.role}.`,
        severity: 'info',
      },
      tx
    );

    return { orgId: invite.orgId, role: invite.role };
  });

  return result;
});

/**
 * 4. decideApproval — enforces server-side RBAC, terminal lock, before/after capture & immutable audit log.
 */
export const decideApproval = onCall(BASE_OPTIONS, async (request) => {
  const caller = requireVerifiedCaller(request);
  const parsed = DecideApprovalSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', parsed.error.issues[0]?.message ?? 'Invalid approval decision.');
  }

  const db = getFirestore();
  const member = await requireActiveMember(parsed.data.orgId, caller.uid, db);
  const approvalRef = db.doc(`organizations/${parsed.data.orgId}/approvals/${parsed.data.approvalId}`);

  const outcome = await db.runTransaction(async (tx) => {
    const snap = await tx.get(approvalRef);
    if (!snap.exists) {
      throw new HttpsError('not-found', 'Approval record not found.');
    }
    const existing = snap.data() as {
      status: string;
      clientId: string;
      clientName: string;
      type: string;
      riskLevel: string;
      beforeSummary: Record<string, string>;
      afterSummary: Record<string, string>;
    };

    requirePermission(member, 'approvals:decide', existing.clientId);

    if (existing.status !== 'Pending') {
      throw new HttpsError('failed-precondition', 'This approval has already been finalized.');
    }

    const decisionAt = new Date().toISOString();
    tx.update(approvalRef, {
      status: parsed.data.decision,
      decisionBy: member.displayName,
      decisionAt,
      decisionReason: parsed.data.reason,
      updatedBy: caller.uid,
      updatedAt: FieldValue.serverTimestamp(),
    });

    await writeAuditLog(
      {
        orgId: parsed.data.orgId,
        actorUid: caller.uid,
        actorName: member.displayName,
        role: member.role,
        action: `Approval ${parsed.data.decision}: ${existing.type}`,
        category: 'Approval',
        resource: `${existing.clientName} · ${parsed.data.approvalId}`,
        details: `Decision: ${parsed.data.decision}. Reason: ${parsed.data.reason}. Before=${JSON.stringify(existing.beforeSummary)} After=${JSON.stringify(existing.afterSummary)}`.slice(0, 800),
        severity: existing.riskLevel === 'High' ? 'critical' : 'warning',
      },
      tx
    );

    return {
      approvalId: parsed.data.approvalId,
      status: parsed.data.decision,
      decisionBy: member.displayName,
      decisionAt,
    };
  });

  return outcome;
});

// Stage 6 — OAuth PKCE (Secret Manager-backed) & Sync Engine
export { oauthStart, oauthCallback, oauthRefresh, oauthRevoke } from './oauth';
export { scheduledAccountSync, runAccountSyncTask, triggerManualSync } from './syncEngine';

// Part 4 — Billing, 15-day Trial, Plan Limit Guards & Idempotent Webhook Scaffold
export {
  startFreeTrial,
  schedulePlanDowngrade,
  cancelOrgSubscription,
  createClient,
  createIntegrationMetadata,
  handlePaymentWebhook,
} from './billing';
