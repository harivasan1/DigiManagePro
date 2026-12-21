# DigiManagePro Firestore Schema (Stage 5)

All application records are strictly tenant-scoped under `organizations/{orgId}`. Access is always derived from the verified `organizations/{orgId}/members/{uid}` document—never from a client-supplied `organizationId` or custom token claim.

Every document includes:
- `orgId` (`string`, immutable after creation)
- `createdBy` (`uid` string, immutable after creation)
- `updatedBy` (`uid` string)
- `createdAt` (`timestamp`, must match `request.time` on create, immutable)
- `updatedAt` (`timestamp`, must match `request.time` on create/update)

## Collection Hierarchy

| Path | Purpose | Notes |
| --- | --- | --- |
| `users/{uid}` | Private user profile & active org pointer (`email`, `displayName`, `activeOrgId`) | Owner-only read/update; cannot self-assign roles |
| `organizations/{orgId}` | Tenant root (name, defaultCurrency, defaultTimezone, planTier, demoFlag) | Created via `createOrganization` (or verified owner bootstrap) |
| `organizations/{orgId}/members/{uid}` | Verified membership (`role`, `assignedClientIds` bounded <= 50, `status`) | Master Gate for all org subcollections; roles from `src/config/rbac.json` |
| `organizations/{orgId}/clients/{clientId}` | Non-cost client brand metadata (name, industry, currency, timezone, status) | Scoped to `assignedClientIds` for non-org-wide roles |
| `organizations/{orgId}/clients/{clientId}/private/costs` | **Cost-restricted data** (monthlyBudget, spendCap, targetCpa, targetRoas) | Isolated so Firestore rules strictly block `Analyst`, `Content Manager`, and `Sales Executive` |
| `organizations/{orgId}/leads/{leadId}` | First-party CRM leads (stage, priority, owner, UTM, consentStatus, activity notes) | Separate from platform ad conversions; client-scoped |
| `organizations/{orgId}/approvals/{approvalId}` | Proposed budget shifts, campaign pauses, report sends (`beforeSummary`, `afterSummary`, `riskLevel`) | Terminal state locked once `Approved` or `Rejected` |
| `organizations/{orgId}/auditLogs/{logId}` | Immutable append-only audit trail | **Client writes strictly denied** (`allow create, update, delete: if false`); written by Cloud Functions only |
| `organizations/{orgId}/savedReports/{reportId}` | Saved Report Builder presets & schedule definitions | Export permission required to create/update |
| `organizations/{orgId}/automationRules/{ruleId}` | Alert & automation rule definitions (`Notification`, `Recommendation`, `Execution`) | Execution rules locked to `requiresApproval: true` |
| `organizations/{orgId}/contentItems/{contentId}` | Content calendar posts (Draft / In Review / Approved / Scheduled) | Transitions to `Approved`/`Scheduled` require `approvals:decide` |
| `organizations/{orgId}/integrations/{providerId}` | Integration connector **metadata only** (status, scopes, lastSync, tokenHealth) | **Never stores OAuth access/refresh tokens or client secrets** |
| `invitations/{inviteId}` | Single-use, expiring org invitations (`orgId`, `role`, `assignedClientIds`, `email`, `expiresAt`, `status`) | Written/accepted via Cloud Functions (with rate limiting); never public listable |
| `_rateLimits/{key}` | Backend-only rate-limit counters for Cloud Functions | Denied to all clients (`allow read, write: if false`) |
| `_oauthStates/{stateHash}` | Ephemeral OAuth CSRF state + PKCE verifier (10m TTL) | Denied to all clients (`allow read, write: if false`); consumed single-use |
| `organizations/{orgId}/integrations/{providerId}/consents/{consentId}` | Immutable OAuth consent metadata (scopes, user, timestamp, Secret Manager flag) | Server-written only; readable by org admins/audit roles |
| `organizations/{orgId}/rawProviderResponses/{rawId}` | Raw Google Ads / GA4 / Meta API payloads saved BEFORE normalization | Restricted to `canManageIntegrations` (Owner/Admin); server-written only |
| `organizations/{orgId}/normalizedMetrics/{metricDocId}` | Provenance-tagged metrics (`source`, `fetchedAt`, `providerDate`, `timezone`, `currency`, `attributionWindow`, `apiVersion`, `freshness`) | Server-written only; client-scoped; cost fields isolated in `private/costs` |
| `organizations/{orgId}/syncJobs/{jobId}` | Sync engine job history (`status`, `startedAt`, `finishedAt`, `rowsRaw`, `rowsNormalized`, `idempotencyKey`, `errors`) | Server-written only; client-scoped |

## RBAC Source of Truth
`src/config/rbac.json` defines all 10 roles and 20 permissions shared by:
1. React UI (`src/config/permissions.ts`)
2. Firestore Security Rules (`firestore.rules`)
3. Cloud Functions 2nd Gen (`functions/src/rbac.ts`)

Note: `Analyst` does **not** hold `costs:view` so cost-restricted records in `clients/{clientId}/private/costs` and `normalizedMetrics/{id}/private/costs` are enforced at the database layer.
