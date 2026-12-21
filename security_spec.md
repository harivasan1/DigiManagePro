# Security Specification — Stage 5 (DigiManagePro)

## Data Invariants
1. **Default Deny:** Any path not explicitly matched under `organizations/{orgId}`, `users/{uid}`, or `invitations/{inviteId}` is denied read and write.
2. **Verified Identity:** Every authenticated operation requires `request.auth != null && request.auth.token.email_verified == true`.
3. **Membership-Derived Tenant Isolation:** Access inside `organizations/{orgId}` is strictly derived from `organizations/{orgId}/members/{request.auth.uid}` with `status == 'active'`. Client-supplied `orgId` mismatches are rejected.
4. **Single-Source RBAC:** Role permission gates in `firestore.rules` mirror `src/config/rbac.json`.
5. **Cost Isolation:** Cost-sensitive fields (`monthlyBudget`, `targetCpa`, `targetRoas`) reside under `organizations/{orgId}/clients/{clientId}/private/costs` and are unreadable by `Analyst`, `Content Manager`, and `Sales Executive`.
6. **Client Scope:** Non-org-wide roles can only access clients listed in their `assignedClientIds` array.
7. **Immutable Backend Audit Log:** `auditLogs` forbids all client `create`, `update`, and `delete` operations.
8. **No Secrets in Firestore:** `integrations/{providerId}` stores connector metadata only—never OAuth access/refresh tokens.

## Dirty Dozen Adversarial Payloads (Must All Return `PERMISSION_DENIED`)
1. **Cross-tenant read:** Org A member attempts `getDoc('/organizations/orgB/leads/lead_1')`.
2. **Client Viewer write:** `Client Viewer` attempts `updateDoc` on `leads` or `contentItems`.
3. **Analyst reads cost data:** `Analyst` attempts `getDoc('/organizations/orgA/clients/cli_1/private/costs')`.
4. **Unassigned client read:** `Campaign Manager` assigned only to `['cli_1']` attempts `getDoc('/organizations/orgA/clients/cli_2')`.
5. **Client audit log write:** `Agency Owner` attempts `setDoc('/organizations/orgA/auditLogs/aud_fake', ...)`.
6. **Audit log tampering:** Any user attempts `updateDoc` or `deleteDoc` on an existing `auditLogs` record.
7. **Unverified email access:** Signed-in user with `email_verified: false` attempts `getDoc('/organizations/orgA')`.
8. **Role self-escalation:** `Analyst` attempts `updateDoc('/organizations/orgA/members/uid_analyst', { role: 'Agency Owner' })`.
9. **Shadow field injection:** `Agency Owner` attempts `create` on `clients` with extra ghost field `isAdmin: true`.
10. **Integration token injection:** `Agency Admin` attempts `setDoc` on `integrations/google_ads` containing `accessToken: '...'`.
11. **Terminal approval tampering:** `Agency Owner` attempts to reopen an `Approved` approval back to `Pending`.
12. **Path/ID poisoning:** Attacker sends a 500-character document ID containing invalid symbols (`$`, spaces, `.`).
