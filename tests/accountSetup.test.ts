/**
 * Part 3 — Company / Solo Signup, Account Type & Invite Gate Tests
 * Runs directly via:
 *   npx tsx --test tests/accountSetup.test.ts
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOrgProfilePayloadFromDraft,
  canInviteTeamMember,
  canSwitchAccountType,
  defaultCompanyDetails,
  defaultSoloDetails,
  loadSignupDraftFromSession,
  needsAccountTypeSetup,
  parsePreselectedPlan,
  saveSignupDraftToSession,
  validateCompanyDetails,
  validateGstinFormat,
  validateSoloDetails,
} from '../src/config/accountSetup';

describe('Company & Solo Org Payload Builders', () => {
  it('builds a valid company org payload with normalized GSTIN and no client-supplied role', () => {
    const payload = buildOrgProfilePayloadFromDraft({
      accountType: 'company',
      companyDetails: {
        ...defaultCompanyDetails(),
        companyName: 'Horizon Growth Media',
        companySize: '11-50',
        country: 'India',
        industry: 'Digital Marketing Agency',
        gstNumber: '27aabcu9603r1zm',
        companyRole: 'Founder / CEO',
      },
      soloDetails: defaultSoloDetails(),
      chosenPlan: 'pro',
    });

    assert.equal(payload.accountType, 'company');
    assert.equal(payload.name, 'Horizon Growth Media');
    assert.equal(payload.chosenPlan, 'pro');
    assert.equal(payload.defaultCurrency, 'INR');
    assert.equal(payload.defaultTimezone, 'Asia/Kolkata');
    assert.equal(payload.companyDetails?.gstNumber, '27AABCU9603R1ZM');
    assert.equal(payload.companyDetails?.companySize, '11-50');
    assert.equal(payload.soloDetails, undefined);
    assert.equal('role' in payload, false, 'Must never send role from browser payload');
  });

  it('builds a valid solo org payload with single-owner focus', () => {
    const payload = buildOrgProfilePayloadFromDraft({
      accountType: 'solo',
      companyDetails: defaultCompanyDetails(),
      soloDetails: {
        fullName: 'Priya Menon',
        country: 'United States',
        primaryFocus: 'consultant',
      },
      chosenPlan: 'free',
    });

    assert.equal(payload.accountType, 'solo');
    assert.equal(payload.name, "Priya Menon's Workspace");
    assert.equal(payload.chosenPlan, 'free');
    assert.equal(payload.defaultCurrency, 'USD');
    assert.equal(payload.soloDetails?.primaryFocus, 'consultant');
    assert.equal(payload.companyDetails, undefined);
    assert.equal('role' in payload, false, 'Must never send role from browser payload');
  });
});

describe('Plan Preselection & Draft Persistence', () => {
  it('preselects free, pro, or promax from ?plan= and defaults invalid values to free', () => {
    assert.equal(parsePreselectedPlan('free'), 'free');
    assert.equal(parsePreselectedPlan('pro'), 'pro');
    assert.equal(parsePreselectedPlan('PROMAX'), 'promax');
    assert.equal(parsePreselectedPlan('enterprise'), 'free');
    assert.equal(parsePreselectedPlan(null), 'free');
  });

  it('preserves entered data across Back navigation and draft reload', () => {
    const mem = new Map<string, string>();
    const prevWindow = (globalThis as { window?: unknown }).window;
    (globalThis as { window?: unknown }).window = {
      sessionStorage: {
        getItem: (k: string) => mem.get(k) ?? null,
        setItem: (k: string, v: string) => {
          mem.set(k, v);
        },
        removeItem: (k: string) => {
          mem.delete(k);
        },
      },
    };

    try {
      saveSignupDraftToSession({
        step: 3,
        accountType: 'company',
        companyDetails: {
          ...defaultCompanyDetails(),
          companyName: 'Kaveri Digital',
          companySize: '51-200',
          gstNumber: '29AABCU9603R1ZM',
        },
        soloDetails: defaultSoloDetails('Kaveri Owner'),
        chosenPlan: 'promax',
        name: 'Kaveri Owner',
        email: 'owner@kaveri.example',
        updatedAt: Date.now(),
      });

      const reloaded = loadSignupDraftFromSession();
      assert.equal(reloaded.step, 3);
      assert.equal(reloaded.accountType, 'company');
      assert.equal(reloaded.companyDetails.companyName, 'Kaveri Digital');
      assert.equal(reloaded.companyDetails.companySize, '51-200');
      assert.equal(reloaded.companyDetails.gstNumber, '29AABCU9603R1ZM');
      assert.equal(reloaded.chosenPlan, 'promax');

      // Explicit ?plan= overrides saved plan while keeping entered company data
      const withPlanOverride = loadSignupDraftFromSession('pro');
      assert.equal(withPlanOverride.chosenPlan, 'pro');
      assert.equal(withPlanOverride.companyDetails.companyName, 'Kaveri Digital');
    } finally {
      (globalThis as { window?: unknown }).window = prevWindow;
    }
  });
});

describe('Validation & Existing-User Setup Gate', () => {
  it('validates GSTIN format only when non-empty (no live lookup)', () => {
    assert.equal(validateGstinFormat(''), null);
    assert.equal(validateGstinFormat('   '), null);
    assert.equal(validateGstinFormat('27AABCU9603R1ZM'), null);
    assert.ok(validateGstinFormat('12345') !== null);
    assert.ok(validateGstinFormat('INVALIDGSTIN999') !== null);
  });

  it('returns field errors for missing company and solo required inputs', () => {
    const companyErrs = validateCompanyDetails({
      ...defaultCompanyDetails(),
      companyName: 'A',
      gstNumber: 'BAD',
    });
    assert.ok(companyErrs.companyName);
    assert.ok(companyErrs.gstNumber);

    const soloErrs = validateSoloDetails({
      ...defaultSoloDetails(''),
      fullName: '',
    });
    assert.ok(soloErrs.fullName);
  });

  it('never asks existing users who already have accountType set', () => {
    assert.equal(needsAccountTypeSetup({ accountType: 'company' }), false);
    assert.equal(needsAccountTypeSetup({ accountType: 'solo' }), false);
    assert.equal(needsAccountTypeSetup({}), true);
    assert.equal(needsAccountTypeSetup({ accountType: null }), true);
    assert.equal(needsAccountTypeSetup(null), false);
  });
});

describe('Account Switching & Solo Invitation Blocking', () => {
  it('blocks switching from Company to Solo when more than one member exists', () => {
    const blocked = canSwitchAccountType({ from: 'company', to: 'solo', memberCount: 3 });
    assert.equal(blocked.allowed, false);
    assert.match(blocked.reason, /3 members/i);

    const allowedSingle = canSwitchAccountType({ from: 'company', to: 'solo', memberCount: 1 });
    assert.equal(allowedSingle.allowed, true);

    const allowedUpgrade = canSwitchAccountType({ from: 'solo', to: 'company', memberCount: 1 });
    assert.equal(allowedUpgrade.allowed, true);
  });

  it('blocks team invitations on Solo workspaces and enforces plan seat limits on Company workspaces', () => {
    const soloGate = canInviteTeamMember({
      accountType: 'solo',
      chosenPlan: 'free',
      currentMemberCount: 1,
    });
    assert.equal(soloGate.allowed, false);
    assert.equal(soloGate.upgradeRequired, true);
    assert.match(soloGate.reason, /upgrade/i);

    const companyAllowed = canInviteTeamMember({
      accountType: 'company',
      chosenPlan: 'free',
      currentMemberCount: 2,
    });
    assert.equal(companyAllowed.allowed, true);

    const companyAtCap = canInviteTeamMember({
      accountType: 'company',
      chosenPlan: 'free',
      currentMemberCount: 5,
    });
    assert.equal(companyAtCap.allowed, false);
    assert.equal(companyAtCap.upgradeRequired, true);
  });
});

describe('Backend & Firestore Rules Static Integrity for Part 3', () => {
  it('validates accountType, companyDetails, soloDetails, and chosenPlan in firestore.rules', () => {
    const rules = readFileSync(resolve(process.cwd(), 'firestore.rules'), 'utf8');
    assert.match(rules, /function isValidCompanyDetails/);
    assert.match(rules, /function isValidSoloDetails/);
    assert.match(rules, /'accountType', 'companyDetails', 'soloDetails', 'chosenPlan'/);
    assert.match(rules, /in \['free', 'pro', 'promax'\]/);
  });

  it('assigns Agency Owner server-side in createOrganization and blocks inviteMember for solo orgs', () => {
    const fnSrc = readFileSync(resolve(process.cwd(), 'functions/src/index.ts'), 'utf8');
    assert.match(fnSrc, /role:\s*'Agency Owner'\s*as\s*RoleName/);
    assert.match(fnSrc, /orgData\.accountType === 'solo'/);
    assert.match(fnSrc, /Solo workspaces are owner-only/);
  });
});
