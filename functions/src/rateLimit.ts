import { FieldValue, getFirestore, Timestamp } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';

/**
 * Firestore-backed sliding window rate limiter for auth & invitation Cloud Functions.
 * Blocks excessive requests cleanly with resource-exhausted.
 */
export async function enforceRateLimit(
  bucket: string,
  actorKey: string,
  maxRequests: number,
  windowSeconds: number
): Promise<void> {
  const db = getFirestore();
  const safeKey = `${bucket}_${actorKey}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  const ref = db.doc(`_rateLimits/${safeKey}`);
  const nowMs = Date.now();
  const windowMs = windowSeconds * 1000;

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) {
      tx.set(ref, {
        count: 1,
        windowStart: Timestamp.fromMillis(nowMs),
        updatedAt: FieldValue.serverTimestamp(),
      });
      return;
    }
    const data = snap.data() as { count: number; windowStart: Timestamp };
    const elapsed = nowMs - data.windowStart.toMillis();
    if (elapsed > windowMs) {
      tx.set(ref, {
        count: 1,
        windowStart: Timestamp.fromMillis(nowMs),
        updatedAt: FieldValue.serverTimestamp(),
      });
      return;
    }
    if (data.count >= maxRequests) {
      throw new HttpsError(
        'resource-exhausted',
        `Rate limit exceeded for ${bucket}. Please wait before retrying.`
      );
    }
    tx.update(ref, {
      count: data.count + 1,
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
}
