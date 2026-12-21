/**
 * One-time Idempotent DEMO Organization Seed Script (Stage 5)
 *
 * Seeds `org_demo_acme` labeled clearly with `isDemo: true` and NO OAuth tokens.
 * Uses firebase-admin from `/functions` so the root app stays Starter-Tier clean.
 *
 * Usage (Firestore Emulator):
 *   FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 npx tsx scripts/seedDemoOrg.ts
 *
 * Usage (User-owned Firebase project with ADC):
 *   GOOGLE_APPLICATION_CREDENTIALS=/path/to/sa.json \
 *   FIREBASE_PROJECT_ID=your-project-id \
 *   FIRESTORE_DATABASE_ID=your-db-id \
 *   npx tsx scripts/seedDemoOrg.ts --confirm-seed
 */
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const require = createRequire(import.meta.url);
const adminPath = resolve(process.cwd(), 'functions/node_modules/firebase-admin');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const admin = require(adminPath) as typeof import('firebase-admin');

const isEmulator = Boolean(process.env.FIRESTORE_EMULATOR_HOST);
const confirmed = process.argv.includes('--confirm-seed');

if (!isEmulator && !confirmed) {
  console.error(
    'Refusing to seed a live project without --confirm-seed. Set FIRESTORE_EMULATOR_HOST or pass --confirm-seed.'
  );
  process.exit(1);
}

const projectId = process.env.FIREBASE_PROJECT_ID || 'adroit-fact-qskhn';
const databaseId =
  process.env.FIRESTORE_DATABASE_ID ||
  'ai-studio-digimanagepro-00311d64-19fa-4960-ad49-ede142be26c4';
const ownerUid = process.env.SEED_OWNER_UID || 'demo_owner_uid';

if (!admin.apps.length) {
  admin.initializeApp({ projectId });
}

const db = admin.firestore();
if (!isEmulator && databaseId && databaseId !== '(default)') {
  db.settings({ databaseId });
}

const ORG_ID = 'org_demo_acme';

async function seed() {
  const now = admin.firestore.FieldValue.serverTimestamp();
  const baseAudit = {
    orgId: ORG_ID,
    createdBy: ownerUid,
    updatedBy: ownerUid,
    createdAt: now,
    updatedAt: now,
  };

  console.log(`Seeding DEMO organization '${ORG_ID}' (project: ${projectId})...`);

  await db.doc(`organizations/${ORG_ID}`).set(
    {
      orgId: ORG_ID,
      name: 'Acme Digital Agency (DEMO)',
      defaultCurrency: 'INR',
      defaultTimezone: 'Asia/Kolkata',
      planTier: 'Agency',
      isDemo: true,
      ...baseAudit,
    },
    { merge: true }
  );

  await db.doc(`organizations/${ORG_ID}/members/${ownerUid}`).set(
    {
      ...baseAudit,
      uid: ownerUid,
      displayName: 'Ananya Sharma (DEMO)',
      role: 'Agency Owner',
      assignedClientIds: [],
      status: 'active',
    },
    { merge: true }
  );

  const clients = [
    {
      id: 'cli_kaveri',
      name: 'Kaveri Botanics',
      industry: 'D2C Skincare',
      monthlyBudget: 450000,
      targetCpa: 420,
      targetRoas: 4.5,
    },
    {
      id: 'cli_dakshin',
      name: 'Dakshin Solar',
      industry: 'Clean Energy',
      monthlyBudget: 320000,
      targetCpa: 1200,
      targetRoas: 3.8,
    },
    {
      id: 'cli_verve',
      name: 'Verve Athletics',
      industry: 'Apparel',
      monthlyBudget: 280000,
      targetCpa: 540,
      targetRoas: 4.0,
    },
  ];

  for (const client of clients) {
    await db.doc(`organizations/${ORG_ID}/clients/${client.id}`).set(
      {
        ...baseAudit,
        name: client.name,
        industry: client.industry,
        currency: 'INR',
        timezone: 'Asia/Kolkata',
        status: 'Active',
        isDemo: true,
      },
      { merge: true }
    );

    // Cost-restricted subcollection (blocked for Analyst, Content Manager, Sales Executive)
    await db.doc(`organizations/${ORG_ID}/clients/${client.id}/private/costs`).set(
      {
        ...baseAudit,
        clientId: client.id,
        monthlyBudget: client.monthlyBudget,
        targetCpa: client.targetCpa,
        targetRoas: client.targetRoas,
        currency: 'INR',
      },
      { merge: true }
    );
  }

  await db.doc(`organizations/${ORG_ID}/leads/lead_demo_1`).set(
    {
      ...baseAudit,
      clientId: 'cli_kaveri',
      clientName: 'Kaveri Botanics',
      name: 'Meera Iyer',
      company: 'Iyer Wellness Studio',
      email: 'meera.demo@example.com',
      phone: '+91 98000 00011',
      stage: 'Qualified',
      priority: 'High',
      owner: 'Arjun Nair',
      dueDate: '2026-12-28',
      estimatedValueInr: 125000,
      utmSource: 'google',
      utmCampaign: 'Search_Ayurveda_Brand',
      utmMedium: 'cpc',
      channel: 'Google Ads',
      consentStatus: 'Granted',
      consentUpdatedAt: '2026-12-10',
      isDemo: true,
      activities: [
        {
          id: 'act_1',
          type: 'note',
          summary: 'Qualified via discovery call (DEMO record).',
          actor: 'Arjun Nair',
          at: '2026-12-12',
        },
      ],
    },
    { merge: true }
  );

  await db.doc(`organizations/${ORG_ID}/approvals/app_demo_1`).set(
    {
      ...baseAudit,
      clientId: 'cli_kaveri',
      clientName: 'Kaveri Botanics',
      type: 'Budget Change',
      title: 'Shift ₹25,000 from Display to Search Brand (DEMO)',
      requester: 'Rohan Mehta',
      requesterRole: 'Campaign Manager',
      requestedAt: '2026-12-15 10:30 IST',
      riskLevel: 'Medium',
      status: 'Pending',
      rationale: 'Search Brand ROAS exceeds 4.5x target over the last 14 days.',
      beforeSummary: { searchBudget: '₹1,50,000', displayBudget: '₹60,000' },
      afterSummary: { searchBudget: '₹1,75,000', displayBudget: '₹35,000' },
      isDemo: true,
    },
    { merge: true }
  );

  await db.doc(`organizations/${ORG_ID}/contentItems/cnt_demo_1`).set(
    {
      ...baseAudit,
      clientId: 'cli_kaveri',
      clientName: 'Kaveri Botanics',
      title: 'Winter Hydration Routine Carousel (DEMO)',
      platform: 'Instagram',
      publishSupport: 'Direct publish (supported)',
      scheduledDate: '2026-12-22',
      scheduledTime: '18:00',
      status: 'In Review',
      assignee: 'Neha Kapoor',
      caption: 'Three gentle steps for winter-ready skin.',
      updatedAtLabel: '2026-12-15',
    },
    { merge: true }
  );

  await db.doc(`organizations/${ORG_ID}/automationRules/rule_demo_1`).set(
    {
      ...baseAudit,
      name: 'CPL spike alert — Kaveri Search (DEMO)',
      clientScope: 'Kaveri Botanics',
      metric: 'CPL',
      condition: 'increases by %',
      threshold: '20',
      channel: 'In-App',
      recipient: 'divya@acmedigital.example',
      actionKind: 'Notification',
      enabled: true,
      requiresApproval: false,
      lastTriggered: 'Never',
    },
    { merge: true }
  );

  // Integration metadata ONLY — zero OAuth tokens
  const integrations = [
    {
      providerId: 'google_ads',
      name: 'Google Ads',
      vendor: 'Google',
      category: 'Paid Search',
      status: 'connected',
      approvalRequired: false,
      accountLabel: 'MCC 482-103-9921 (DEMO)',
      scopesRequested: ['https://www.googleapis.com/auth/adwords'],
      lastSync: '2026-12-18 10:15 IST',
      tokenHealth: 'healthy',
      syncFrequency: 'Hourly',
      isDemoAdapter: true,
    },
    {
      providerId: 'meta_ads',
      name: 'Meta Ads',
      vendor: 'Meta',
      category: 'Paid Social',
      status: 'connected',
      approvalRequired: false,
      accountLabel: 'Act 9920144512 (DEMO)',
      scopesRequested: ['ads_read', 'read_insights'],
      lastSync: '2026-12-18 10:10 IST',
      tokenHealth: 'healthy',
      syncFrequency: 'Hourly',
      isDemoAdapter: true,
    },
    {
      providerId: 'ga4',
      name: 'Google Analytics 4',
      vendor: 'Google',
      category: 'Web Analytics',
      status: 'connected',
      approvalRequired: false,
      accountLabel: 'GA4 Property 39104422 (DEMO)',
      scopesRequested: ['https://www.googleapis.com/auth/analytics.readonly'],
      lastSync: '2026-12-18 09:50 IST',
      tokenHealth: 'healthy',
      syncFrequency: 'Daily',
      isDemoAdapter: true,
    },
    {
      providerId: 'search_console',
      name: 'Search Console',
      vendor: 'Google',
      category: 'SEO',
      status: 'disconnected',
      approvalRequired: false,
      accountLabel: 'Not connected',
      scopesRequested: ['https://www.googleapis.com/auth/webmasters.readonly'],
      lastSync: 'Never',
      tokenHealth: 'none',
      syncFrequency: 'Daily',
      isDemoAdapter: true,
    },
    {
      providerId: 'business_profile',
      name: 'Google Business Profile',
      vendor: 'Google',
      category: 'Local',
      status: 'disconnected',
      approvalRequired: true,
      approvalNote: 'Requires Google Business Profile API access approval.',
      accountLabel: 'Approval required',
      scopesRequested: ['https://www.googleapis.com/auth/business.manage'],
      lastSync: 'Never',
      tokenHealth: 'none',
      syncFrequency: 'Daily',
      isDemoAdapter: true,
    },
  ];

  for (const item of integrations) {
    await db.doc(`organizations/${ORG_ID}/integrations/${item.providerId}`).set(
      {
        ...baseAudit,
        ...item,
      },
      { merge: true }
    );
  }

  await db.doc(`organizations/${ORG_ID}/auditLogs/log_demo_seed`).set(
    {
      orgId: ORG_ID,
      actorUid: ownerUid,
      action: 'DEMO_ORG_SEEDED',
      targetType: 'organization',
      targetId: ORG_ID,
      detail: 'Initial DEMO workspace records created via seed script.',
      createdAt: now,
    },
    { merge: true }
  );

  console.log(`Seed complete for '${ORG_ID}'.`);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
