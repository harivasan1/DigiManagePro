/**
 * Google Cloud Secret Manager vault for OAuth tokens.
 * Tokens are NEVER written to Firestore, logs, or returned to the browser.
 * Only the non-sensitive `secretRefName` pointer is stored on integration metadata.
 */
export interface StoredTokenBundle {
  accessToken: string;
  refreshToken?: string;
  tokenType: string;
  expiresAt?: string;
  scope?: string;
  isLongLived?: boolean;
  storedAt: string;
}

export function buildSecretId(orgId: string, clientId: string, providerId: string): string {
  const safe = (v: string) => v.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40);
  return `dmp-oauth-${safe(orgId)}-${safe(clientId)}-${safe(providerId)}`;
}

async function getMetadataAccessToken(): Promise<string> {
  const res = await fetch(
    'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token',
    { headers: { 'Metadata-Flavor': 'Google' } }
  );
  if (!res.ok) {
    throw new Error(`Unable to retrieve Cloud runtime access token for Secret Manager (HTTP ${res.status}).`);
  }
  const body = (await res.json()) as { access_token: string };
  return body.access_token;
}

function getProjectId(): string {
  const pid = process.env.GCLOUD_PROJECT || process.env.GOOGLE_CLOUD_PROJECT || '';
  if (!pid) {
    throw new Error('GOOGLE_CLOUD_PROJECT is required for Secret Manager operations.');
  }
  return pid;
}

export async function storeOAuthTokens(
  orgId: string,
  clientId: string,
  providerId: string,
  bundle: StoredTokenBundle
): Promise<string> {
  const projectId = getProjectId();
  const secretId = buildSecretId(orgId, clientId, providerId);
  const parent = `projects/${projectId}`;
  const secretName = `${parent}/secrets/${secretId}`;
  const token = await getMetadataAccessToken();

  // Create secret container if it does not exist yet (409 = already exists)
  const createRes = await fetch(
    `https://secretmanager.googleapis.com/v1/${parent}/secrets?secretId=${encodeURIComponent(secretId)}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        replication: { automatic: {} },
        labels: {
          managed_by: 'digimanagepro',
          provider: providerId.replace(/[^a-z0-9_-]/g, '_'),
        },
      }),
    }
  );
  if (!createRes.ok && createRes.status !== 409) {
    throw new Error(`Secret Manager create secret failed (HTTP ${createRes.status}).`);
  }

  // Add new immutable secret version
  const payloadBase64 = Buffer.from(JSON.stringify(bundle), 'utf8').toString('base64');
  const addRes = await fetch(`https://secretmanager.googleapis.com/v1/${secretName}:addVersion`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ payload: { data: payloadBase64 } }),
  });
  if (!addRes.ok) {
    throw new Error(`Secret Manager addVersion failed (HTTP ${addRes.status}).`);
  }

  const versionJson = (await addRes.json()) as { name: string };
  return versionJson.name;
}

export async function readOAuthTokens(secretRefName: string): Promise<StoredTokenBundle | null> {
  if (!secretRefName.startsWith('projects/') || !secretRefName.includes('/secrets/dmp-oauth-')) {
    throw new Error('Invalid Secret Manager reference pointer.');
  }
  const token = await getMetadataAccessToken();
  const res = await fetch(`https://secretmanager.googleapis.com/v1/${secretRefName}:access`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`Secret Manager access failed (HTTP ${res.status}).`);
  }
  const body = (await res.json()) as { payload?: { data?: string } };
  if (!body.payload?.data) return null;
  const decoded = Buffer.from(body.payload.data, 'base64').toString('utf8');
  return JSON.parse(decoded) as StoredTokenBundle;
}

export async function deleteOAuthSecret(orgId: string, clientId: string, providerId: string): Promise<boolean> {
  const projectId = getProjectId();
  const secretId = buildSecretId(orgId, clientId, providerId);
  const token = await getMetadataAccessToken();
  const res = await fetch(
    `https://secretmanager.googleapis.com/v1/projects/${projectId}/secrets/${secretId}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  if (res.status === 404) return false;
  if (!res.ok) {
    throw new Error(`Secret Manager delete failed (HTTP ${res.status}).`);
  }
  return true;
}
