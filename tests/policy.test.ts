/**
 * Static RBAC & Security Policy Test Suite (Stage 5)
 * Runs directly without Java/emulator:
 *   npx tsx --test tests/policy.test.ts
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

interface RbacConfig {
  version: string;
  permissions: Array<{ key: string }>;
  roles: Record<
    string,
    {
      orgWide: boolean;
      permissions: string[];
    }
  >;
}

const rbacPath = resolve(process.cwd(), 'src/config/rbac.json');
const sharedRbacPath = resolve(process.cwd(), 'functions/src/rbac.shared.json');
const rulesPath = resolve(process.cwd(), 'firestore.rules');

const rbac: RbacConfig = JSON.parse(readFileSync(rbacPath, 'utf8'));
const sharedRbac: RbacConfig = JSON.parse(readFileSync(sharedRbacPath, 'utf8'));
const rules = readFileSync(rulesPath, 'utf8');

const EXPECTED_ROLES = [
  'Platform Super Admin',
  'Agency Owner',
  'Agency Admin',
  'Marketing Manager',
  'Campaign Manager',
  'Analyst',
  'Content Manager',
  'Sales Executive',
  'Client Admin',
  'Client Viewer',
];

describe('Shared RBAC Single Source of Truth', () => {
  it('keeps src/config/rbac.json and functions/src/rbac.shared.json identical', () => {
    assert.deepEqual(sharedRbac, rbac);
  });

  it('defines all 10 expected roles', () => {
    assert.deepEqual(Object.keys(rbac.roles).sort(), [...EXPECTED_ROLES].sort());
  });

  it('every role permission exists in the master permission catalog', () => {
    const validKeys = new Set(rbac.permissions.map((p) => p.key));
    for (const [role, cfg] of Object.entries(rbac.roles)) {
      for (const perm of cfg.permissions) {
        assert.ok(validKeys.has(perm), `Role ${role} has unknown permission: ${perm}`);
      }
    }
  });

  it('excludes costs:view from Analyst, Content Manager, and Sales Executive', () => {
    for (const role of ['Analyst', 'Content Manager', 'Sales Executive']) {
      assert.ok(
        !rbac.roles[role].permissions.includes('costs:view'),
        `${role} must NOT have costs:view`
      );
    }
  });

  it('keeps Client Viewer strictly read-only', () => {
    const viewerPerms = rbac.roles['Client Viewer'].permissions;
    const forbidden = [
      'org:manage',
      'clients:manage',
      'campaigns:propose',
      'crm:manage',
      'content:manage',
      'approvals:decide',
      'automation:manage',
      'integrations:manage',
      'billing:manage',
      'security:audit',
    ];
    for (const perm of forbidden) {
      assert.ok(!viewerPerms.includes(perm), `Client Viewer must NOT have ${perm}`);
    }
  });

  it('restricts org:manage, integrations:manage, and security:audit to org-wide roles', () => {
    const adminPerms = ['org:manage', 'integrations:manage', 'security:audit'];
    for (const [role, cfg] of Object.entries(rbac.roles)) {
      for (const perm of adminPerms) {
        if (cfg.permissions.includes(perm)) {
          assert.ok(cfg.orgWide, `Non-org-wide role ${role} must not have ${perm}`);
        }
      }
    }
  });
});

describe('Firestore Security Rules Static Guards', () => {
  it('starts with a global deny-by-default rule and has no open allow-all rules', () => {
    assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
    assert.doesNotMatch(rules, /allow\s+[\w,\s]+:\s*if\s+true\s*;/);
  });

  it('enforces verified emails and authoritative membership lookup', () => {
    assert.match(rules, /request\.auth\.token\.email_verified == true/);
    assert.match(
      rules,
      /\/databases\/\$\(database\)\/documents\/organizations\/\$\(orgId\)\/members\/\$\(request\.auth\.uid\)/
    );
    assert.match(rules, /\.data\.status == 'active'/);
  });

  it('lists all 10 roles inside isValidRole()', () => {
    for (const role of EXPECTED_ROLES) {
      assert.ok(rules.includes(`'${role}'`), `Missing role '${role}' in firestore.rules`);
    }
  });

  it('excludes Analyst, Content Manager, and Sales Executive from canViewCosts()', () => {
    const fnMatch = rules.match(/function canViewCosts\(orgId\)\s*\{([\s\S]*?)\}/);
    assert.ok(fnMatch, 'canViewCosts() helper missing');
    const body = fnMatch[1];
    assert.ok(body.includes("'Agency Owner'"));
    const allowListMatch = body.match(/in\s*\[([\s\S]*?)\]/);
    assert.ok(allowListMatch, 'canViewCosts allow-list missing');
    const allowList = allowListMatch[1];
    for (const blocked of ['Analyst', 'Content Manager', 'Sales Executive']) {
      assert.ok(!allowList.includes(`'${blocked}'`), `${blocked} must be excluded from canViewCosts`);
    }
  });

  it('keeps auditLogs immutable and _rateLimits fully closed to clients', () => {
    assert.match(rules, /match \/auditLogs\/\{logId\}[\s\S]*?allow create, update, delete: if false;/);
    assert.match(rules, /match \/_rateLimits\/\{key\}\s*\{\s*allow read, write: if false;/);
    assert.match(rules, /match \/invitations\/\{inviteId\}[\s\S]*?allow list: if false;/);
    assert.match(rules, /match \/invitations\/\{inviteId\}[\s\S]*?allow create, update, delete: if false;/);
  });

  it('prevents OAuth tokens from being stored in integrations metadata', () => {
    const fnMatch = rules.match(/function isValidIntegrationMetadata[\s\S]*?\n    \}/);
    assert.ok(fnMatch, 'isValidIntegrationMetadata() helper missing');
    const body = fnMatch[0];
    assert.ok(body.includes('hasOnly('));
    assert.ok(!body.includes("'accessToken'"));
    assert.ok(!body.includes("'refreshToken'"));
    assert.ok(!body.includes("'clientSecret'"));
  });

  it('locks approvals in terminal state and execution automation rules to requiresApproval=true', () => {
    assert.match(rules, /existing\(\)\.status == 'Pending'/);
    assert.match(rules, /incoming\(\)\.status in \['Approved', 'Rejected'\]/);
    assert.match(
      rules,
      /data\.actionKind != 'Execution \(requires approval\)' \|\| data\.requiresApproval == true/
    );
  });

  it('protects Stage 6 OAuth states, consents, raw responses, normalized metrics, and sync jobs', () => {
    assert.match(rules, /match \/_oauthStates\/\{stateHash\}\s*\{\s*allow read, write: if false;/);
    assert.match(rules, /match \/consents\/\{consentId\}[\s\S]*?allow create, update, delete: if false;/);
    assert.match(rules, /match \/rawProviderResponses\/\{rawId\}[\s\S]*?canManageIntegrations\(orgId\)/);
    assert.match(rules, /match \/rawProviderResponses\/\{rawId\}[\s\S]*?allow create, update, delete: if false;/);
    assert.match(rules, /match \/normalizedMetrics\/\{metricDocId\}[\s\S]*?allow create, update, delete: if false;/);
    assert.match(rules, /match \/syncJobs\/\{jobId\}[\s\S]*?allow create, update, delete: if false;/);
    const fnMatch = rules.match(/function isValidIntegrationMetadata[\s\S]*?\n    \}/);
    assert.ok(fnMatch && !fnMatch[0].includes("'developerToken'"));
  });
});
