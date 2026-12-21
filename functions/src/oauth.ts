import { createHash, randomBytes } from 'node:crypto';
import { FieldValue, getFirestore, Timestamp } from 'firebase-admin/firestore';
import { defineSecret, defineString } from 'firebase-functions/params';
import { HttpsError, onCall, onRequest, type CallableRequest } from 'firebase-functions/v2/https';
import { writeAuditLog } from './audit';
import { enforceRateLimit } from './rateLimit';
import { requireActiveMember, requirePermission } from './rbac';
import { deleteOAuthSecret, readOAuthTokens, storeOAuthTokens } from './secretStore';
import { OAuthRevokeSchema, OAuthStartSchema } from './validation';

// Secret Manager references (never stored in .env files or repo)
const GOOGLE_ADS_CLIENT_SECRET = defineSecret('GOOGLE_ADS_CLIENT_SECRET');
const GA4_CLIENT_SECRET = defineSecret('GA4_CLIENT_SECRET');
const META_APP_SECRET = defineSecret('META_APP_SECRET');

// Single domain config value for your real custom domain (e.g. https://app.yourdomain.com)
const OAUTH_REDIRECT_BASE_URL = defineString('OAUTH_REDIRECT_BASE_URL', { default: '' });

const REGION = 'asia-south1';
const STATE_TTL_MS = 10 * 60 * 1000;
const META_VERSION = process.env.META_API_VERSION || 'v27.0';
const GOOGLE_ADS_VERSION = process.env.GOOGLE_ADS_API_VERSION || 'v26';

type ProviderId = 'google_ads' | 'ga4' | 'meta_ads';

interface ProviderOAuthConfig {
  authUrl: string;
  tokenUrl: string;
  revokeUrl?: string;
  scopes: string[];
  clientIdEnv: string;
  clientSecret: ReturnType<typeof defineSecret>;
  apiVersion: string;
  accessTier: string;
  usesPkce: boolean;
}

const PROVIDER_CONFIGS: Record<ProviderId, ProviderOAuthConfig> = {
  google_ads: {
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    revokeUrl: 'https://oauth2.googleapis.com/revoke',
    scopes: ['https://www.googleapis.com/auth/adwords'],
    clientIdEnv: 'GOOGLE_ADS_CLIENT_ID',
    clientSecret: GOOGLE_ADS_CLIENT_SECRET,
    apiVersion: GOOGLE_ADS_VERSION,
    accessTier: 'Explorer',
    usesPkce: true,
  },
  ga4: {
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    revokeUrl: 'https://oauth2.googleapis.com/revoke',
    scopes: ['https://www.googleapis.com/auth/analytics.readonly'],
    clientIdEnv: 'GA4_CLIENT_ID',
    clientSecret: GA4_CLIENT_SECRET,
    apiVersion: 'v1beta',
    accessTier: 'Read-only (Standard)',
    usesPkce: true,
  },
  meta_ads: {
    authUrl: `https://www.facebook.com/${META_VERSION}/dialog/oauth`,
    tokenUrl: `https://graph.facebook.com/${META_VERSION}/oauth/access_token`,
    scopes: ['ads_read'],
    clientIdEnv: 'META_APP_ID',
    clientSecret: META_APP_SECRET,
    apiVersion: META_VERSION,
    accessTier: 'Limited access',
    usesPkce: true,
  },
};

function sha256Base64Url(input: string): string {
  return createHash('sha256').update(input).digest('base64url');
}

function getBaseDomain(): string {
  return (OAUTH_REDIRECT_BASE_URL.value() || '').replace(/\/+$/, '');
}

function getRedirectUri(): string {
  const base = getBaseDomain();
  if (!base) {
    throw new HttpsError(
      'failed-precondition',
      'OAUTH_REDIRECT_BASE_URL is not configured. Set it to your domain (e.g. https://app.yourdomain.com).'
    );
  }
  return `${base}/oauth/callback`;
}

function getAllowedReturnOrigin(): string {
  const base = getBaseDomain();
  try {
    return new URL(base).origin;
  } catch {
    return '';
  }
}

function renderPopupResultHtml(type: 'OAUTH_AUTH_SUCCESS' | 'OAUTH_AUTH_ERROR', providerId: string, message: string) {
  const origin = getAllowedReturnOrigin();
  const safeMsg = message.replace(/[<>&"']/g, '');
  const payload = JSON.stringify({ type, providerId, message: safeMsg });
  const targetOrigin = JSON.stringify(origin || '*');
  return `<!doctype html>
<html>
  <body style="font-family:Inter,system-ui,sans-serif;padding:24px;color:#0F172A">
    <p>${safeMsg}</p>
    <script>
      if (window.opener && ${targetOrigin} !== '*') {
        window.opener.postMessage(${payload}, ${targetOrigin});
        window.close();
      }
    </script>
  </body>
</html>`;
}

function requireVerifiedCaller(request: CallableRequest<unknown>) {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Sign-in required.');
  }
  if (!request.auth.token.email_verified) {
    throw new HttpsError('permission-denied', 'Verify your email before connecting providers.');
  }
  return {
    uid: request.auth.uid,
    displayName: (request.auth.token.name as string | undefined) || 'Workspace User',
  };
}

/**
 * 1. oauthStart — validates org membership, client scope, and permissions,
 *    generates cryptographic CSRF `state` + PKCE S256 challenge, and returns
 *    the provider authorization URL (never exposes secrets).
 */
export const oauthStart = onCall(
  { region: REGION, enforceAppCheck: true, maxInstances: 10 },
  async (request) => {
    const caller = requireVerifiedCaller(request);
    await enforceRateLimit('oauth_start', caller.uid, 15, 3600);

    const parsed = OAuthStartSchema.safeParse(request.data);
    if (!parsed.success) {
      throw new HttpsError('invalid-argument', parsed.error.issues[0]?.message ?? 'Invalid OAuth request.');
    }

    const { orgId, clientId, providerId } = parsed.data;
    const db = getFirestore();
    const member = await requireActiveMember(orgId, caller.uid, db);
    requirePermission(member, 'integrations:manage', clientId);

    const cfg = PROVIDER_CONFIGS[providerId];
    const oauthClientId = process.env[cfg.clientIdEnv];
    if (!oauthClientId) {
      throw new HttpsError(
        'failed-precondition',
        `${cfg.clientIdEnv} is not configured. Keep this connector on DEMO until OAuth app credentials are added.`
      );
    }

    const redirectUri = getRedirectUri();
    const rawState = randomBytes(32).toString('base64url');
    const stateHash = sha256Base64Url(rawState);
    const codeVerifier = randomBytes(48).toString('base64url');
    const codeChallenge = sha256Base64Url(codeVerifier);
    const expiresAt = Timestamp.fromMillis(Date.now() + STATE_TTL_MS);

    await db.doc(`_oauthStates/${stateHash}`).set({
      orgId,
      clientId,
      providerId,
      actorUid: caller.uid,
      actorName: member.displayName,
      actorRole: member.role,
      codeVerifier,
      redirectUri,
      scopes: cfg.scopes,
      expiresAt,
      createdAt: FieldValue.serverTimestamp(),
    });

    const params = new URLSearchParams({
      client_id: oauthClientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: cfg.scopes.join(' '),
      state: rawState,
    });
    if (cfg.usesPkce) {
      params.set('code_challenge', codeChallenge);
      params.set('code_challenge_method', 'S256');
    }
    if (providerId === 'google_ads' || providerId === 'ga4') {
      params.set('access_type', 'offline');
      params.set('prompt', 'consent');
    }

    return {
      mode: 'live',
      status: 'pending_oauth',
      authorizationUrl: `${cfg.authUrl}?${params.toString()}`,
      stateExpiresAt: expiresAt.toDate().toISOString(),
      scopesRequested: cfg.scopes,
      accessTier: cfg.accessTier,
      message: `Redirect user popup to ${providerId} authorization URL.`,
    };
  }
);

/**
 * 2. oauthCallback — single-use state + PKCE verification, exchanges auth code,
 *    saves tokens ONLY in Secret Manager, records consent metadata & audit log.
 *    Avoids returning 502/503/504 status codes.
 */
export const oauthCallback = onRequest(
  {
    region: REGION,
    maxInstances: 10,
    secrets: [GOOGLE_ADS_CLIENT_SECRET, GA4_CLIENT_SECRET, META_APP_SECRET],
  },
  async (req, res) => {
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const state = typeof req.query.state === 'string' ? req.query.state : '';
    const oauthErr = typeof req.query.error === 'string' ? req.query.error : '';

    if (oauthErr || !state) {
      res.status(400).send(renderPopupResultHtml('OAUTH_AUTH_ERROR', 'unknown', 'Authorization was cancelled or denied.'));
      return;
    }

    const db = getFirestore();
    const stateHash = sha256Base64Url(state);
    const stateRef = db.doc(`_oauthStates/${stateHash}`);

    try {
      const stateDoc = await db.runTransaction(async (tx) => {
        const snap = await tx.get(stateRef);
        if (!snap.exists) return null;
        const data = snap.data() as {
          orgId: string;
          clientId: string;
          providerId: ProviderId;
          actorUid: string;
          actorName: string;
          actorRole: string;
          codeVerifier: string;
          redirectUri: string;
          scopes: string[];
          expiresAt: Timestamp;
        };
        // Single-use: consume immediately
        tx.delete(stateRef);
        return data;
      });

      if (!stateDoc || stateDoc.expiresAt.toMillis() < Date.now()) {
        res.status(400).send(renderPopupResultHtml('OAUTH_AUTH_ERROR', 'unknown', 'OAuth state expired or already used.'));
        return;
      }

      if (!code) {
        res.status(400).send(renderPopupResultHtml('OAUTH_AUTH_ERROR', stateDoc.providerId, 'Missing authorization code.'));
        return;
      }

      const cfg = PROVIDER_CONFIGS[stateDoc.providerId];
      const oauthClientId = process.env[cfg.clientIdEnv];
      const oauthClientSecret = cfg.clientSecret.value();
      if (!oauthClientId || !oauthClientSecret) {
        res.status(500).send(renderPopupResultHtml('OAUTH_AUTH_ERROR', stateDoc.providerId, 'Provider OAuth credentials are not configured.'));
        return;
      }

      const tokenBody = new URLSearchParams({
        client_id: oauthClientId,
        client_secret: oauthClientSecret,
        code,
        redirect_uri: stateDoc.redirectUri,
        grant_type: 'authorization_code',
      });
      if (cfg.usesPkce) {
        tokenBody.set('code_verifier', stateDoc.codeVerifier);
      }

      const tokenRes = await fetch(cfg.tokenUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: tokenBody.toString(),
      });

      if (!tokenRes.ok) {
        res.status(400).send(renderPopupResultHtml('OAUTH_AUTH_ERROR', stateDoc.providerId, 'Token exchange failed. Please retry.'));
        return;
      }

      const tokenJson = (await tokenRes.json()) as {
        access_token?: string;
        refresh_token?: string;
        token_type?: string;
        expires_in?: number;
        scope?: string;
      };

      if (!tokenJson.access_token) {
        res.status(500).send(renderPopupResultHtml('OAUTH_AUTH_ERROR', stateDoc.providerId, 'Provider did not return an access token.'));
        return;
      }

      // Exchange Meta short-lived token for long-lived token (60d) when applicable
      let finalAccessToken = tokenJson.access_token;
      let expiresIn = tokenJson.expires_in;
      let isLongLived = false;
      if (stateDoc.providerId === 'meta_ads') {
        const exchangeUrl =
          `https://graph.facebook.com/${META_VERSION}/oauth/access_token?` +
          new URLSearchParams({
            grant_type: 'fb_exchange_token',
            client_id: oauthClientId,
            client_secret: oauthClientSecret,
            fb_exchange_token: tokenJson.access_token,
          }).toString();
        const llRes = await fetch(exchangeUrl);
        if (llRes.ok) {
          const llJson = (await llRes.json()) as { access_token?: string; expires_in?: number };
          if (llJson.access_token) {
            finalAccessToken = llJson.access_token;
            expiresIn = llJson.expires_in ?? expiresIn;
            isLongLived = true;
          }
        }
      }

      const secretRefName = await storeOAuthTokens(stateDoc.orgId, stateDoc.clientId, stateDoc.providerId, {
        accessToken: finalAccessToken,
        refreshToken: tokenJson.refresh_token,
        tokenType: tokenJson.token_type ?? 'Bearer',
        expiresAt: expiresIn ? new Date(Date.now() + expiresIn * 1000).toISOString() : undefined,
        scope: tokenJson.scope ?? stateDoc.scopes.join(' '),
        isLongLived,
        storedAt: new Date().toISOString(),
      });

      const consentRef = db
        .collection(`organizations/${stateDoc.orgId}/integrations/${stateDoc.providerId}/consents`)
        .doc();
      const integrationRef = db.doc(`organizations/${stateDoc.orgId}/integrations/${stateDoc.providerId}`);

      await db.runTransaction(async (tx) => {
        tx.set(consentRef, {
          orgId: stateDoc.orgId,
          clientId: stateDoc.clientId,
          providerId: stateDoc.providerId,
          scopesGranted: stateDoc.scopes,
          consentedByUid: stateDoc.actorUid,
          consentedByName: stateDoc.actorName,
          consentedAt: FieldValue.serverTimestamp(),
          apiVersion: cfg.apiVersion,
          secretStoredIn: 'secret_manager',
          status: 'active',
        });

        // Metadata ONLY — zero tokens in Firestore!
        tx.set(
          integrationRef,
          {
            orgId: stateDoc.orgId,
            clientId: stateDoc.clientId,
            providerId: stateDoc.providerId,
            status: 'connected',
            tokenHealth: 'Healthy',
            scopesRequested: cfg.scopes,
            apiVersion: cfg.apiVersion,
            accessTier: cfg.accessTier,
            consentId: consentRef.id,
            secretRefName,
            dataMode: 'live',
            freshness: 'Live',
            errorTitle: '',
            errorDetail: '',
            nextStep: '',
            lastSync: 'Awaiting initial sync',
            isDemoAdapter: false,
            createdBy: stateDoc.actorUid,
            updatedBy: stateDoc.actorUid,
            createdAt: FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );

        await writeAuditLog(
          {
            orgId: stateDoc.orgId,
            actorUid: stateDoc.actorUid,
            actorName: stateDoc.actorName,
            role: stateDoc.actorRole,
            action: `Connected ${stateDoc.providerId} via OAuth PKCE`,
            category: 'Integration',
            resource: `organizations/${stateDoc.orgId}/integrations/${stateDoc.providerId}`,
            details: `Consent ${consentRef.id} recorded for client ${stateDoc.clientId}. Tokens saved exclusively in Secret Manager.`,
            severity: 'info',
          },
          tx
        );
      });

      res
        .status(200)
        .send(
          renderPopupResultHtml(
            'OAUTH_AUTH_SUCCESS',
            stateDoc.providerId,
            'Connection verified. You may close this window.'
          )
        );
    } catch {
      res
        .status(500)
        .send(renderPopupResultHtml('OAUTH_AUTH_ERROR', 'unknown', 'Unexpected error completing OAuth connection.'));
    }
  }
);

/**
 * 3. oauthRefresh — refreshes stored Google OAuth token in Secret Manager without exposing it.
 */
export const oauthRefresh = onCall(
  {
    region: REGION,
    enforceAppCheck: true,
    maxInstances: 10,
    secrets: [GOOGLE_ADS_CLIENT_SECRET, GA4_CLIENT_SECRET, META_APP_SECRET],
  },
  async (request) => {
    const caller = requireVerifiedCaller(request);
    const parsed = OAuthRevokeSchema.safeParse(request.data);
    if (!parsed.success) {
      throw new HttpsError('invalid-argument', 'Invalid refresh request.');
    }
    const { orgId, clientId, providerId } = parsed.data;
    const db = getFirestore();
    const member = await requireActiveMember(orgId, caller.uid, db);
    requirePermission(member, 'integrations:manage', clientId);

    const integRef = db.doc(`organizations/${orgId}/integrations/${providerId}`);
    const snap = await integRef.get();
    const secretRefName = snap.data()?.secretRefName as string | undefined;
    if (!secretRefName) {
      throw new HttpsError('failed-precondition', 'No live Secret Manager credential is linked.');
    }

    const bundle = await readOAuthTokens(secretRefName);
    if (!bundle?.refreshToken && providerId !== 'meta_ads') {
      await integRef.update({
        status: 'error_expired',
        tokenHealth: 'Expired',
        lastErrorCode: 'TOKEN_EXPIRED',
        updatedBy: caller.uid,
        updatedAt: FieldValue.serverTimestamp(),
      });
      throw new HttpsError('failed-precondition', 'Refresh token missing — reauthorization required.');
    }

    const cfg = PROVIDER_CONFIGS[providerId];
    const clientIdVal = process.env[cfg.clientIdEnv];
    const clientSecretVal = cfg.clientSecret.value();
    if (providerId !== 'meta_ads' && clientIdVal && clientSecretVal && bundle?.refreshToken) {
      const res = await fetch(cfg.tokenUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: clientIdVal,
          client_secret: clientSecretVal,
          refresh_token: bundle.refreshToken,
          grant_type: 'refresh_token',
        }).toString(),
      });
      if (!res.ok) {
        await integRef.update({
          status: 'error_revoked',
          tokenHealth: 'Revoked',
          lastErrorCode: 'ACCESS_REVOKED',
          updatedBy: caller.uid,
          updatedAt: FieldValue.serverTimestamp(),
        });
        throw new HttpsError('permission-denied', 'Token refresh failed; access may have been revoked.');
      }
      const next = (await res.json()) as { access_token: string; expires_in?: number };
      const newRef = await storeOAuthTokens(orgId, clientId, providerId, {
        ...bundle,
        accessToken: next.access_token,
        expiresAt: next.expires_in ? new Date(Date.now() + next.expires_in * 1000).toISOString() : bundle.expiresAt,
        storedAt: new Date().toISOString(),
      });
      await integRef.update({
        secretRefName: newRef,
        status: 'connected',
        tokenHealth: 'Healthy',
        lastErrorCode: '',
        updatedBy: caller.uid,
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    return {
      mode: 'live',
      tokenHealth: 'Healthy',
      rotatedAt: new Date().toISOString(),
      storedIn: 'secret_manager',
    };
  }
);

/**
 * 4. oauthRevoke — revokes upstream token best-effort, deletes Secret Manager secret,
 *    updates metadata, and logs an immutable audit event.
 */
export const oauthRevoke = onCall(
  { region: REGION, enforceAppCheck: true, maxInstances: 10 },
  async (request) => {
    const caller = requireVerifiedCaller(request);
    const parsed = OAuthRevokeSchema.safeParse(request.data);
    if (!parsed.success) {
      throw new HttpsError('invalid-argument', 'Invalid revoke request.');
    }
    const { orgId, clientId, providerId } = parsed.data;
    const db = getFirestore();
    const member = await requireActiveMember(orgId, caller.uid, db);
    requirePermission(member, 'integrations:manage', clientId);

    const integRef = db.doc(`organizations/${orgId}/integrations/${providerId}`);
    const snap = await integRef.get();
    const secretRefName = snap.data()?.secretRefName as string | undefined;
    const cfg = PROVIDER_CONFIGS[providerId];

    if (secretRefName && cfg.revokeUrl) {
      try {
        const bundle = await readOAuthTokens(secretRefName);
        if (bundle?.accessToken) {
          await fetch(`${cfg.revokeUrl}?token=${encodeURIComponent(bundle.accessToken)}`, {
            method: 'POST',
          });
        }
      } catch {
        // Proceed with Secret Manager deletion even if upstream revoke already invalidated the token.
      }
    }

    const secretDeleted = await deleteOAuthSecret(orgId, clientId, providerId);

    await db.runTransaction(async (tx) => {
      tx.set(
        integRef,
        {
          orgId,
          providerId,
          status: 'disconnected',
          tokenHealth: 'Not connected',
          dataMode: 'demo',
          freshness: 'Demo',
          secretRefName: '',
          errorTitle: '',
          errorDetail: '',
          nextStep: 'Reconnect with OAuth when authorized by the account owner.',
          updatedBy: caller.uid,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );

      await writeAuditLog(
        {
          orgId,
          actorUid: caller.uid,
          actorName: member.displayName,
          role: member.role,
          action: `Revoked ${providerId} OAuth connection`,
          category: 'Integration',
          resource: `organizations/${orgId}/integrations/${providerId}`,
          details: `Revoked connection for client ${clientId}. Secret Manager entry deleted=${secretDeleted}.`,
          severity: 'warning',
        },
        tx
      );
    });

    return {
      mode: 'live',
      revoked: true,
      revokedAt: new Date().toISOString(),
      secretDeleted,
      message: `${providerId} disconnected and Secret Manager credentials removed.`,
    };
  }
);
