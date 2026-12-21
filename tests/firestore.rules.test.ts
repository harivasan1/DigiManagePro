/**
 * Firestore Security Rules Emulator Test Suite (Stage 5)
 *
 * Requires Java (JDK 11+) and @firebase/rules-unit-testing installed locally:
 *   npm i -D @firebase/rules-unit-testing
 *   firebase emulators:exec --only firestore "npx tsx --test tests/firestore.rules.test.ts"
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, before, after, beforeEach } from 'node:test';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  getDocs,
  serverTimestamp,
  writeBatch,
  Timestamp,
} from 'firebase/firestore';

const PROJECT_ID = 'digimanagepro-rules-test';
const ORG_A = 'org_a';
const ORG_B = 'org_b';
const CLIENT_1 = 'cli_1';
const CLIENT_2 = 'cli_2';

let testEnv: RulesTestEnvironment;

function verifiedCtx(uid: string, email = `${uid}@example.com`) {
  return testEnv.authenticatedContext(uid, {
    email,
    email_verified: true,
  });
}

function unverifiedCtx(uid: string, email = `${uid}@example.com`) {
  return testEnv.authenticatedContext(uid, {
    email,
    email_verified: false,
  });
}

before(async () => {
  const rules = readFileSync(resolve(process.cwd(), 'firestore.rules'), 'utf8');
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules,
      host: '127.0.0.1',
      port: 8080,
    },
  });
});

after(async () => {
  await testEnv?.cleanup();
});

beforeEach(async () => {
  await testEnv.clearFirestore();
  const now = Timestamp.fromDate(new Date('2026-01-15T10:00:00Z'));

  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();

    // Two isolated tenant organizations
    await setDoc(doc(db, 'organizations', ORG_A), {
      orgId: ORG_A,
      name: 'Acme Digital',
      defaultCurrency: 'INR',
      defaultTimezone: 'Asia/Kolkata',
      planTier: 'Agency',
      isDemo: true,
      createdBy: 'uid_owner',
      updatedBy: 'uid_owner',
      createdAt: now,
      updatedAt: now,
    });

    await setDoc(doc(db, 'organizations', ORG_B), {
      orgId: ORG_B,
      name: 'Other Agency',
      defaultCurrency: 'USD',
      defaultTimezone: 'UTC',
      planTier: 'Starter',
      isDemo: true,
      createdBy: 'uid_other_owner',
      updatedBy: 'uid_other_owner',
      createdAt: now,
      updatedAt: now,
    });

    const memberSeed = async (
      orgId: string,
      uid: string,
      role: string,
      assignedClientIds: string[]
    ) => {
      await setDoc(doc(db, 'organizations', orgId, 'members', uid), {
        orgId,
        uid,
        displayName: uid,
        role,
        assignedClientIds,
        status: 'active',
        createdBy: 'uid_owner',
        updatedBy: 'uid_owner',
        createdAt: now,
        updatedAt: now,
      });
    };

    await memberSeed(ORG_A, 'uid_owner', 'Agency Owner', []);
    await memberSeed(ORG_A, 'uid_mgr', 'Marketing Manager', [CLIENT_1]);
    await memberSeed(ORG_A, 'uid_campaign', 'Campaign Manager', [CLIENT_1]);
    await memberSeed(ORG_A, 'uid_analyst', 'Analyst', [CLIENT_1]);
    await memberSeed(ORG_A, 'uid_sales', 'Sales Executive', [CLIENT_1]);
    await memberSeed(ORG_A, 'uid_viewer', 'Client Viewer', [CLIENT_1]);
    await memberSeed(ORG_B, 'uid_other_owner', 'Agency Owner', []);

    // Clients + isolated cost subcollections
    for (const cid of [CLIENT_1, CLIENT_2]) {
      await setDoc(doc(db, 'organizations', ORG_A, 'clients', cid), {
        orgId: ORG_A,
        name: cid === CLIENT_1 ? 'Kaveri Botanics' : 'Dakshin Solar',
        industry: 'D2C',
        currency: 'INR',
        timezone: 'Asia/Kolkata',
        status: 'Active',
        isDemo: true,
        createdBy: 'uid_owner',
        updatedBy: 'uid_owner',
        createdAt: now,
        updatedAt: now,
      });

      await setDoc(doc(db, 'organizations', ORG_A, 'clients', cid, 'private', 'costs'), {
        orgId: ORG_A,
        clientId: cid,
        monthlyBudget: 250000,
        targetCpa: 450,
        targetRoas: 4.2,
        currency: 'INR',
        createdBy: 'uid_owner',
        updatedBy: 'uid_owner',
        createdAt: now,
        updatedAt: now,
      });
    }

    await setDoc(doc(db, 'organizations', ORG_B, 'clients', 'cli_b1'), {
      orgId: ORG_B,
      name: 'Foreign Brand',
      industry: 'SaaS',
      currency: 'USD',
      timezone: 'UTC',
      status: 'Active',
      isDemo: true,
      createdBy: 'uid_other_owner',
      updatedBy: 'uid_other_owner',
      createdAt: now,
      updatedAt: now,
    });

    // Lead for CLIENT_1
    await setDoc(doc(db, 'organizations', ORG_A, 'leads', 'lead_1'), {
      orgId: ORG_A,
      clientId: CLIENT_1,
      clientName: 'Kaveri Botanics',
      name: 'Riya Verma',
      company: 'Verma Retail',
      email: 'riya@example.com',
      phone: '+91 90000 00001',
      stage: 'New',
      priority: 'High',
      owner: 'Arjun Nair',
      dueDate: '2026-02-01',
      estimatedValueInr: 75000,
      utmSource: 'google',
      utmCampaign: 'Search_Brand',
      utmMedium: 'cpc',
      channel: 'Google Ads',
      consentStatus: 'Granted',
      consentUpdatedAt: '2026-01-15',
      createdBy: 'uid_owner',
      updatedBy: 'uid_owner',
      createdAt: now,
      updatedAt: now,
    });

    // Pending & already-decided Approvals
    await setDoc(doc(db, 'organizations', ORG_A, 'approvals', 'app_pending'), {
      orgId: ORG_A,
      clientId: CLIENT_1,
      clientName: 'Kaveri Botanics',
      type: 'Budget Change',
      title: 'Increase Search budget by 10%',
      requester: 'Rohan Mehta',
      requesterRole: 'Campaign Manager',
      riskLevel: 'Medium',
      status: 'Pending',
      rationale: 'Consistent ROAS above target',
      beforeSummary: { dailyBudget: '₹8,000' },
      afterSummary: { dailyBudget: '₹8,800' },
      createdBy: 'uid_campaign',
      updatedBy: 'uid_campaign',
      createdAt: now,
      updatedAt: now,
    });

    await setDoc(doc(db, 'organizations', ORG_A, 'approvals', 'app_approved'), {
      orgId: ORG_A,
      clientId: CLIENT_1,
      clientName: 'Kaveri Botanics',
      type: 'Campaign Pause',
      title: 'Pause low CTR display ad set',
      requester: 'Rohan Mehta',
      requesterRole: 'Campaign Manager',
      riskLevel: 'Low',
      status: 'Approved',
      rationale: 'CTR below threshold',
      beforeSummary: { status: 'Active' },
      afterSummary: { status: 'Paused' },
      decisionBy: 'Ananya Sharma',
      decisionReason: 'Approved after review',
      createdBy: 'uid_campaign',
      updatedBy: 'uid_owner',
      createdAt: now,
      updatedAt: now,
    });

    // Audit log
    await setDoc(doc(db, 'organizations', ORG_A, 'auditLogs', 'log_1'), {
      orgId: ORG_A,
      actorUid: 'uid_owner',
      action: 'ORG_CREATED',
      targetType: 'organization',
      targetId: ORG_A,
      createdAt: now,
    });

    // Integration metadata (no tokens)
    await setDoc(doc(db, 'organizations', ORG_A, 'integrations', 'google_ads'), {
      orgId: ORG_A,
      providerId: 'google_ads',
      status: 'connected',
      tokenHealth: 'healthy',
      scopesRequested: ['adwords.readonly'],
      createdBy: 'uid_owner',
      updatedBy: 'uid_owner',
      createdAt: now,
      updatedAt: now,
    });

    // Pending invitation & internal rate limit doc
    await setDoc(doc(db, 'invitations', 'inv_1'), {
      orgId: ORG_A,
      email: 'invited@example.com',
      role: 'Analyst',
      status: 'pending',
    });

    await setDoc(doc(db, '_rateLimits', 'rl_1'), {
      count: 1,
      windowStart: now,
    });
  });
});

describe('DigiManagePro Firestore Security Rules', () => {
  it('blocks unauthenticated and unverified email users from reading org data', async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(anonDb, 'organizations', ORG_A)));

    const unverifiedDb = unverifiedCtx('uid_owner').firestore();
    await assertFails(getDoc(doc(unverifiedDb, 'organizations', ORG_A)));
    await assertFails(getDoc(doc(unverifiedDb, 'users', 'uid_owner')));
  });

  it('blocks cross-tenant reads and writes across organizations', async () => {
    const ownerADb = verifiedCtx('uid_owner').firestore();
    await assertFails(getDoc(doc(ownerADb, 'organizations', ORG_B)));
    await assertFails(getDoc(doc(ownerADb, 'organizations', ORG_B, 'clients', 'cli_b1')));
    await assertFails(
      setDoc(doc(ownerADb, 'organizations', ORG_B, 'clients', 'cli_injected'), {
        orgId: ORG_B,
        name: 'Injected',
        industry: 'Other',
        currency: 'USD',
        timezone: 'UTC',
        status: 'Active',
        isDemo: true,
        createdBy: 'uid_owner',
        updatedBy: 'uid_owner',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  it('blocks Client Viewer from writing to any tenant collection', async () => {
    const viewerDb = verifiedCtx('uid_viewer').firestore();
    // Can read assigned non-cost client & costs (read-only portal view)
    await assertSucceeds(getDoc(doc(viewerDb, 'organizations', ORG_A, 'clients', CLIENT_1)));
    // Cannot write client, lead, approval, integration, or member role
    await assertFails(
      updateDoc(doc(viewerDb, 'organizations', ORG_A, 'clients', CLIENT_1), {
        name: 'Hacked Name',
        updatedBy: 'uid_viewer',
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      updateDoc(doc(viewerDb, 'organizations', ORG_A, 'leads', 'lead_1'), {
        stage: 'Won',
        updatedBy: 'uid_viewer',
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      updateDoc(doc(viewerDb, 'organizations', ORG_A, 'approvals', 'app_pending'), {
        status: 'Approved',
        decisionReason: 'Self-approve',
        updatedBy: 'uid_viewer',
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      updateDoc(doc(viewerDb, 'organizations', ORG_A, 'integrations', 'google_ads'), {
        status: 'disconnected',
        updatedBy: 'uid_viewer',
        updatedAt: serverTimestamp(),
      })
    );
  });

  it('blocks Analyst from reading cost-restricted subcollection while allowing non-cost client read', async () => {
    const analystDb = verifiedCtx('uid_analyst').firestore();
    await assertSucceeds(getDoc(doc(analystDb, 'organizations', ORG_A, 'clients', CLIENT_1)));
    await assertFails(
      getDoc(doc(analystDb, 'organizations', ORG_A, 'clients', CLIENT_1, 'private', 'costs'))
    );
  });

  it('blocks Sales Executive from reading cost-restricted records while allowing CRM updates', async () => {
    const salesDb = verifiedCtx('uid_sales').firestore();
    await assertFails(
      getDoc(doc(salesDb, 'organizations', ORG_A, 'clients', CLIENT_1, 'private', 'costs'))
    );
    await assertSucceeds(
      updateDoc(doc(salesDb, 'organizations', ORG_A, 'leads', 'lead_1'), {
        stage: 'Contacted',
        updatedBy: 'uid_sales',
        updatedAt: serverTimestamp(),
      })
    );
  });

  it('blocks members from reading unassigned clients or their cost data', async () => {
    const campaignDb = verifiedCtx('uid_campaign').firestore();
    await assertSucceeds(getDoc(doc(campaignDb, 'organizations', ORG_A, 'clients', CLIENT_1)));
    await assertSucceeds(
      getDoc(doc(campaignDb, 'organizations', ORG_A, 'clients', CLIENT_1, 'private', 'costs'))
    );
    await assertFails(getDoc(doc(campaignDb, 'organizations', ORG_A, 'clients', CLIENT_2)));
    await assertFails(
      getDoc(doc(campaignDb, 'organizations', ORG_A, 'clients', CLIENT_2, 'private', 'costs'))
    );
  });

  it('enforces immutable auditLogs (backend-only writes, owner read allowed)', async () => {
    const ownerDb = verifiedCtx('uid_owner').firestore();
    const analystDb = verifiedCtx('uid_analyst').firestore();

    await assertSucceeds(getDoc(doc(ownerDb, 'organizations', ORG_A, 'auditLogs', 'log_1')));
    await assertFails(getDoc(doc(analystDb, 'organizations', ORG_A, 'auditLogs', 'log_1')));

    await assertFails(
      setDoc(doc(ownerDb, 'organizations', ORG_A, 'auditLogs', 'log_forged'), {
        orgId: ORG_A,
        actorUid: 'uid_owner',
        action: 'FORGED',
        createdAt: serverTimestamp(),
      })
    );
    await assertFails(
      updateDoc(doc(ownerDb, 'organizations', ORG_A, 'auditLogs', 'log_1'), {
        action: 'TAMPERED',
      })
    );
    await assertFails(deleteDoc(doc(ownerDb, 'organizations', ORG_A, 'auditLogs', 'log_1')));
  });

  it('blocks role self-escalation and shadow field injection', async () => {
    const viewerDb = verifiedCtx('uid_viewer').firestore();
    await assertFails(
      updateDoc(doc(viewerDb, 'organizations', ORG_A, 'members', 'uid_viewer'), {
        role: 'Agency Owner',
        updatedBy: 'uid_viewer',
        updatedAt: serverTimestamp(),
      })
    );

    const salesDb = verifiedCtx('uid_sales').firestore();
    await assertFails(
      setDoc(doc(salesDb, 'organizations', ORG_A, 'leads', 'lead_shadow'), {
        orgId: ORG_A,
        clientId: CLIENT_1,
        clientName: 'Kaveri Botanics',
        name: 'Shadow Test',
        company: 'Shadow Co',
        email: 'shadow@example.com',
        phone: '+91 90000 00002',
        stage: 'New',
        priority: 'Low',
        owner: 'Arjun Nair',
        dueDate: '2026-02-01',
        estimatedValueInr: 1000,
        utmSource: 'direct',
        utmCampaign: 'none',
        utmMedium: 'none',
        channel: 'Organic',
        consentStatus: 'Granted',
        consentUpdatedAt: '2026-01-15',
        isAdmin: true,
        createdBy: 'uid_sales',
        updatedBy: 'uid_sales',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  it('blocks storing OAuth tokens inside integrations metadata', async () => {
    const ownerDb = verifiedCtx('uid_owner').firestore();
    await assertFails(
      setDoc(doc(ownerDb, 'organizations', ORG_A, 'integrations', 'meta_ads'), {
        orgId: ORG_A,
        providerId: 'meta_ads',
        status: 'connected',
        tokenHealth: 'healthy',
        scopesRequested: ['ads_read'],
        accessToken: 'secret-token-must-never-be-stored',
        refreshToken: 'secret-refresh-token',
        createdBy: 'uid_owner',
        updatedBy: 'uid_owner',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    await assertSucceeds(
      updateDoc(doc(ownerDb, 'organizations', ORG_A, 'integrations', 'google_ads'), {
        tokenHealth: 'expiring_soon',
        updatedBy: 'uid_owner',
        updatedAt: serverTimestamp(),
      })
    );
  });

  it('locks approvals in terminal state and allows Pending -> Approved transitions', async () => {
    const ownerDb = verifiedCtx('uid_owner').firestore();
    await assertSucceeds(
      updateDoc(doc(ownerDb, 'organizations', ORG_A, 'approvals', 'app_pending'), {
        status: 'Approved',
        decisionBy: 'Ananya Sharma',
        decisionReason: 'Verified ROAS',
        updatedBy: 'uid_owner',
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      updateDoc(doc(ownerDb, 'organizations', ORG_A, 'approvals', 'app_approved'), {
        status: 'Pending',
        updatedBy: 'uid_owner',
        updatedAt: serverTimestamp(),
      })
    );
  });

  it('requires requiresApproval=true for execution automation rules', async () => {
    const mgrDb = verifiedCtx('uid_mgr').firestore();
    await assertFails(
      setDoc(doc(mgrDb, 'organizations', ORG_A, 'automationRules', 'rule_unsafe'), {
        orgId: ORG_A,
        name: 'Auto-pause without approval',
        clientScope: 'All clients',
        metric: 'CPA',
        condition: 'exceeds',
        threshold: '600',
        channel: 'In-App',
        recipient: 'owner@example.com',
        actionKind: 'Execution (requires approval)',
        enabled: true,
        requiresApproval: false,
        createdBy: 'uid_mgr',
        updatedBy: 'uid_mgr',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  it('protects invitations and _rateLimits collections from client listing or tampering', async () => {
    const ownerDb = verifiedCtx('uid_owner', 'owner@example.com').firestore();
    const invitedDb = verifiedCtx('uid_invited', 'invited@example.com').firestore();

    await assertSucceeds(getDoc(doc(invitedDb, 'invitations', 'inv_1')));
    await assertFails(getDoc(doc(ownerDb, 'invitations', 'inv_1')));
    await assertFails(getDocs(collection(ownerDb, 'invitations')));
    await assertFails(getDoc(doc(ownerDb, '_rateLimits', 'rl_1')));
    await assertFails(
      setDoc(doc(ownerDb, '_rateLimits', 'rl_2'), { count: 0 })
    );
  });

  it('allows atomic org + Agency Owner bootstrap for a brand-new verified user', async () => {
    const newOwnerDb = verifiedCtx('uid_brandnew', 'founder@example.com').firestore();
    const batch = writeBatch(newOwnerDb);
    batch.set(doc(newOwnerDb, 'organizations', 'org_new'), {
      orgId: 'org_new',
      name: 'Nova Agency',
      defaultCurrency: 'INR',
      defaultTimezone: 'Asia/Kolkata',
      planTier: 'Trial',
      isDemo: false,
      createdBy: 'uid_brandnew',
      updatedBy: 'uid_brandnew',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(newOwnerDb, 'organizations', 'org_new', 'members', 'uid_brandnew'), {
      orgId: 'org_new',
      uid: 'uid_brandnew',
      displayName: 'Founder',
      role: 'Agency Owner',
      assignedClientIds: [],
      status: 'active',
      createdBy: 'uid_brandnew',
      updatedBy: 'uid_brandnew',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await assertSucceeds(batch.commit());
  });
});
