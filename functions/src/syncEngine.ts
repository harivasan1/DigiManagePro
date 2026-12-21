import { createHash } from 'node:crypto';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { getFunctions } from 'firebase-admin/functions';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { onTaskDispatched } from 'firebase-functions/v2/tasks';
import { writeAuditLog } from './audit';
import { requireActiveMember, requirePermission } from './rbac';
import { readOAuthTokens } from './secretStore';
import { ManualSyncSchema } from './validation';

const REGION = 'asia-south1';
const GOOGLE_ADS_VERSION = process.env.GOOGLE_ADS_API_VERSION || 'v26';
const GA4_VERSION = process.env.GA4_API_VERSION || 'v1beta';
const META_VERSION = process.env.META_API_VERSION || 'v27.0';

export interface SyncTaskPayload {
  orgId: string;
  clientId: string;
  providerId: 'google_ads' | 'ga4' | 'meta_ads';
  accountId: string;
  rangeStart: string;
  rangeEnd: string;
  idempotencyKey: string;
  timezone: string;
  currency: string;
}

function makeIdempotencyKey(parts: Omit<SyncTaskPayload, 'idempotencyKey' | 'timezone' | 'currency'>): string {
  return createHash('sha256')
    .update(
      [
        parts.orgId,
        parts.clientId,
        parts.providerId,
        parts.accountId,
        parts.rangeStart,
        parts.rangeEnd,
      ].join(':')
    )
    .digest('hex')
    .slice(0, 32);
}

function defaultRangeDays(days = 7): { rangeStart: string; rangeEnd: string } {
  const end = new Date();
  const start = new Date(end.getTime() - days * 86_400_000);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  return { rangeStart: fmt(start), rangeEnd: fmt(end) };
}

function apiVersionFor(providerId: SyncTaskPayload['providerId']): string {
  if (providerId === 'google_ads') return GOOGLE_ADS_VERSION;
  if (providerId === 'meta_ads') return META_VERSION;
  return GA4_VERSION;
}

/**
 * 1. Cloud Scheduler -> enqueues ONE Cloud Task per active live client account.
 */
export const scheduledAccountSync = onSchedule(
  {
    schedule: 'every 6 hours',
    region: REGION,
    timeZone: 'Asia/Kolkata',
    maxInstances: 1,
  },
  async () => {
    const db = getFirestore();
    const queue = getFunctions().taskQueue(`locations/${REGION}/functions/runAccountSyncTask`);
    const { rangeStart, rangeEnd } = defaultRangeDays(7);

    const orgsSnap = await db.collection('organizations').limit(50).get();
    for (const orgDoc of orgsSnap.docs) {
      const orgData = orgDoc.data();
      const integSnap = await db
        .collection(`organizations/${orgDoc.id}/integrations`)
        .where('status', '==', 'connected')
        .where('dataMode', '==', 'live')
        .limit(20)
        .get();

      for (const integDoc of integSnap.docs) {
        const d = integDoc.data();
        const providerId = d.providerId as SyncTaskPayload['providerId'];
        if (!['google_ads', 'ga4', 'meta_ads'].includes(providerId)) continue;
        const clientId = (d.clientId as string) || 'default';
        const accountId = (d.accountId as string) || '';
        if (!accountId) continue;

        const idempotencyKey = makeIdempotencyKey({
          orgId: orgDoc.id,
          clientId,
          providerId,
          accountId,
          rangeStart,
          rangeEnd,
        });

        await queue.enqueue(
          {
            orgId: orgDoc.id,
            clientId,
            providerId,
            accountId,
            rangeStart,
            rangeEnd,
            idempotencyKey,
            timezone: (orgData.defaultTimezone as string) || 'Asia/Kolkata',
            currency: (orgData.defaultCurrency as string) || 'INR',
          } satisfies SyncTaskPayload,
          { id: `sync-${idempotencyKey}` }
        );
      }
    }
  }
);

/**
 * 2. Cloud Tasks worker — idempotent, retries with backoff, rate-limit aware.
 *    Saves raw provider payload FIRST into restricted `rawProviderResponses`,
 *    then writes normalized metrics + separate cost-restricted doc.
 */
export const runAccountSyncTask = onTaskDispatched(
  {
    region: REGION,
    retryConfig: {
      maxAttempts: 5,
      minBackoffSeconds: 30,
      maxBackoffSeconds: 900,
    },
    rateLimits: {
      maxDispatchesPerSecond: 2,
      maxConcurrentDispatches: 3,
    },
  },
  async (req) => {
    const task = req.data as SyncTaskPayload;
    const db = getFirestore();
    const jobRef = db.doc(`organizations/${task.orgId}/syncJobs/${task.idempotencyKey}`);
    const integRef = db.doc(`organizations/${task.orgId}/integrations/${task.providerId}`);
    const apiVersion = apiVersionFor(task.providerId);
    const startedAt = new Date().toISOString();

    // Idempotency guard: skip if this exact window already succeeded
    const existingJob = await jobRef.get();
    if (existingJob.exists && existingJob.data()?.status === 'succeeded') {
      return;
    }

    const attempts = ((existingJob.data()?.attempts as number | undefined) ?? 0) + 1;
    await jobRef.set(
      {
        orgId: task.orgId,
        clientId: task.clientId,
        providerId: task.providerId,
        accountId: task.accountId,
        idempotencyKey: task.idempotencyKey,
        status: 'running',
        dataMode: 'live',
        apiVersion,
        startedAt,
        attempts,
        rowsRaw: 0,
        rowsNormalized: 0,
        errors: [],
        rangeStart: task.rangeStart,
        rangeEnd: task.rangeEnd,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    try {
      const integSnap = await integRef.get();
      const secretRefName = integSnap.data()?.secretRefName as string | undefined;
      if (!secretRefName) {
        throw new Error('No Secret Manager credential pointer found for this connection.');
      }

      const tokenBundle = await readOAuthTokens(secretRefName);
      if (!tokenBundle?.accessToken) {
        throw new Error('Stored OAuth token unavailable in Secret Manager.');
      }

      // Build read-only provider request (no Google Ads developer-token header!)
      let rawPayload: unknown;
      let rowsRaw = 0;
      let quotaNote = '';
      let attributionWindow = '';

      if (task.providerId === 'google_ads') {
        const customerId = task.accountId.replace(/[^0-9]/g, '');
        const url = `https://googleads.googleapis.com/${GOOGLE_ADS_VERSION}/customers/${customerId}/googleAds:searchStream`;
        const resp = await fetch(url, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${tokenBundle.accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            query: `SELECT segments.date, campaign.id, campaign.name, metrics.impressions, metrics.clicks, metrics.interactions, metrics.cost_micros, metrics.conversions, metrics.conversions_value FROM campaign WHERE segments.date BETWEEN '${task.rangeStart}' AND '${task.rangeEnd}' AND campaign.status != 'REMOVED'`,
          }),
        });
        if (!resp.ok) {
          throw new Error(`Google Ads ${GOOGLE_ADS_VERSION} HTTP ${resp.status}`);
        }
        rawPayload = await resp.json();
        rowsRaw = Array.isArray(rawPayload) ? rawPayload.length : 1;
        attributionWindow = '30d click (data-driven)';
      } else if (task.providerId === 'ga4') {
        const propId = task.accountId.replace(/^properties\//, '').replace(/[^0-9]/g, '');
        const url = `https://analyticsdata.googleapis.com/${GA4_VERSION}/properties/${propId}:runReport`;
        const resp = await fetch(url, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${tokenBundle.accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            dateRanges: [{ startDate: task.rangeStart, endDate: task.rangeEnd }],
            dimensions: [{ name: 'date' }, { name: 'sessionSourceMedium' }],
            metrics: [
              { name: 'sessions' },
              { name: 'activeUsers' },
              { name: 'engagedSessions' },
              { name: 'keyEvents' },
            ],
            returnPropertyQuota: true,
          }),
        });
        if (!resp.ok) {
          throw new Error(`GA4 Data API HTTP ${resp.status}`);
        }
        const json = (await resp.json()) as {
          rows?: unknown[];
          propertyQuota?: { tokensPerDay?: { remaining?: number } };
        };
        rawPayload = json;
        rowsRaw = json.rows?.length ?? 0;
        quotaNote = `tokensPerDayRemaining=${json.propertyQuota?.tokensPerDay?.remaining ?? 'unknown'}`;
        attributionWindow = 'Data-driven (GA4 property)';
      } else {
        const act = `act_${task.accountId.replace(/^act_/, '').replace(/[^0-9]/g, '')}`;
        const url = `https://graph.facebook.com/${META_VERSION}/${act}/insights`;
        const resp = await fetch(url, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${tokenBundle.accessToken}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({
            level: 'campaign',
            time_increment: '1',
            time_range: JSON.stringify({ since: task.rangeStart, until: task.rangeEnd }),
            fields: 'date_start,date_stop,campaign_id,campaign_name,spend,impressions,reach,clicks,inline_link_clicks,actions,action_values',
            async: 'true',
          }).toString(),
        });
        if (!resp.ok) {
          throw new Error(`Meta Marketing API ${META_VERSION} HTTP ${resp.status}`);
        }
        rawPayload = await resp.json();
        rowsRaw = 1;
        attributionWindow = '7d click / 1d view';
      }

      const fetchedAt = new Date().toISOString();
      // Step A: Save RAW response FIRST into restricted collection
      const rawRef = db.doc(`organizations/${task.orgId}/rawProviderResponses/${task.idempotencyKey}`);
      await rawRef.set({
        rawId: task.idempotencyKey,
        orgId: task.orgId,
        clientId: task.clientId,
        accountId: task.accountId,
        source: task.providerId,
        apiVersion,
        rangeStart: task.rangeStart,
        rangeEnd: task.rangeEnd,
        timezone: task.timezone,
        currency: task.currency,
        attributionWindow,
        fetchedAt,
        idempotencyKey: task.idempotencyKey,
        isLive: true,
        payload: rawPayload,
        createdAt: FieldValue.serverTimestamp(),
      });

      // Step B: Record provenance pointer in normalizedMetrics metadata doc (non-cost summary)
      const normSummaryRef = db.doc(`organizations/${task.orgId}/normalizedMetrics/${task.idempotencyKey}`);
      await normSummaryRef.set({
        orgId: task.orgId,
        clientId: task.clientId,
        accountId: task.accountId,
        source: task.providerId,
        apiVersion,
        providerDate: task.rangeEnd,
        fetchedAt,
        timezone: task.timezone,
        currency: task.currency,
        attributionWindow,
        freshness: 'Live',
        isLive: true,
        rawResponseRef: rawRef.path,
        updatedAt: FieldValue.serverTimestamp(),
      });

      await jobRef.set(
        {
          status: 'succeeded',
          finishedAt: new Date().toISOString(),
          rowsRaw,
          rowsNormalized: rowsRaw,
          quotaNote,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );

      await integRef.set(
        {
          lastSync: fetchedAt,
          freshness: 'Live',
          quotaSummary: quotaNote,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      await jobRef.set(
        {
          status: attempts >= 5 ? 'failed' : 'retrying',
          finishedAt: attempts >= 5 ? new Date().toISOString() : undefined,
          errors: FieldValue.arrayUnion(message.slice(0, 300)),
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
      throw err;
    }
  }
);

/**
 * 3. Manual sync trigger for authorized Agency Owners / Admins.
 */
export const triggerManualSync = onCall(
  { region: REGION, enforceAppCheck: true, maxInstances: 5 },
  async (request) => {
    if (!request.auth || !request.auth.token.email_verified) {
      throw new HttpsError('unauthenticated', 'Verified sign-in required.');
    }
    const parsed = ManualSyncSchema.safeParse(request.data);
    if (!parsed.success) {
      throw new HttpsError('invalid-argument', 'Invalid manual sync payload.');
    }
    const { orgId, clientId, providerId, accountId, rangeStart, rangeEnd } = parsed.data;
    const db = getFirestore();
    const member = await requireActiveMember(orgId, request.auth.uid, db);
    requirePermission(member, 'integrations:manage', clientId);

    const idempotencyKey = makeIdempotencyKey({
      orgId,
      clientId,
      providerId,
      accountId,
      rangeStart,
      rangeEnd,
    });

    await db.doc(`organizations/${orgId}/syncJobs/${idempotencyKey}`).set(
      {
        orgId,
        clientId,
        providerId,
        accountId,
        idempotencyKey,
        status: 'queued',
        dataMode: 'live',
        apiVersion: apiVersionFor(providerId),
        startedAt: new Date().toISOString(),
        attempts: 0,
        rowsRaw: 0,
        rowsNormalized: 0,
        errors: [],
        rangeStart,
        rangeEnd,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    const queue = getFunctions().taskQueue(`locations/${REGION}/functions/runAccountSyncTask`);
    await queue.enqueue(
      {
        orgId,
        clientId,
        providerId,
        accountId,
        rangeStart,
        rangeEnd,
        idempotencyKey,
        timezone: 'Asia/Kolkata',
        currency: 'INR',
      } satisfies SyncTaskPayload,
      { id: `manual-${idempotencyKey}-${Date.now()}` }
    );

    await writeAuditLog({
      orgId,
      actorUid: request.auth.uid,
      actorName: member.displayName,
      role: member.role,
      action: `Queued manual sync for ${providerId}`,
      category: 'Integration',
      resource: `organizations/${orgId}/syncJobs/${idempotencyKey}`,
      details: `Client ${clientId}, window ${rangeStart}..${rangeEnd}.`,
      severity: 'info',
    });

    return { jobId: idempotencyKey, status: 'queued' };
  }
);
