import { getPlanConfig, type PlanId } from './plans';

export type AccountType = 'company' | 'solo';

export type CompanySize = '1-10' | '11-50' | '51-200' | '200+';

export type SoloFocus = 'freelancer' | 'consultant' | 'creator' | 'small business owner';

export interface CompanyDetails {
  companyName: string;
  companySize: CompanySize;
  country: string;
  industry: string;
  gstNumber?: string;
  companyRole: string;
}

export interface SoloDetails {
  fullName: string;
  country: string;
  primaryFocus: SoloFocus;
}

export interface AccountSetupDraft {
  step: 1 | 2 | 3 | 4;
  accountType: AccountType | null;
  companyDetails: CompanyDetails;
  soloDetails: SoloDetails;
  chosenPlan: PlanId;
  name: string;
  email: string;
  updatedAt: number;
}

export const ACCOUNT_SETUP_DRAFT_KEY = 'dmp_signup_account_setup_v1';

export const COMPANY_SIZE_OPTIONS: Array<{ value: CompanySize; label: string }> = [
  { value: '1-10', label: '1–10 people' },
  { value: '11-50', label: '11–50 people' },
  { value: '51-200', label: '51–200 people' },
  { value: '200+', label: '200+ people' },
];

export const SOLO_FOCUS_OPTIONS: Array<{ value: SoloFocus; label: string; description: string }> = [
  {
    value: 'freelancer',
    label: 'Freelancer',
    description: 'Independent marketer running campaigns for clients',
  },
  {
    value: 'consultant',
    label: 'Consultant',
    description: 'Advisor managing strategy, audits, and reporting',
  },
  {
    value: 'creator',
    label: 'Creator',
    description: 'Solo creator tracking ads, audience, and content',
  },
  {
    value: 'small business owner',
    label: 'Small business owner',
    description: 'Owner managing marketing for one business',
  },
];

export const COUNTRY_OPTIONS: string[] = [
  'India',
  'United States',
  'United Kingdom',
  'Singapore',
  'United Arab Emirates',
  'Australia',
  'Canada',
  'Germany',
  'Other',
];

export const INDUSTRY_OPTIONS: string[] = [
  'Digital Marketing Agency',
  'E-commerce & D2C',
  'SaaS & Technology',
  'Healthcare & Wellness',
  'Education & EdTech',
  'Real Estate & Architecture',
  'Finance & FinTech',
  'Hospitality & Food',
  'Manufacturing & B2B',
  'Other',
];

export const COMPANY_ROLE_OPTIONS: string[] = [
  'Founder / CEO',
  'Managing Partner',
  'Marketing Director / Head',
  'Operations Manager',
  'Performance Marketing Lead',
  'Account Manager',
  'Other',
];

/**
 * Basic Indian GSTIN structural check (15 chars: 2 digits + PAN + entity + Z + checksum char).
 * No live government lookup is performed.
 */
export const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export function validateGstinFormat(value: string): string | null {
  const normalized = value.trim().toUpperCase();
  if (!normalized) return null; // optional
  if (!GSTIN_REGEX.test(normalized)) {
    return 'Enter a valid 15-character GSTIN format (e.g., 27AABCU9603R1ZM), or leave blank.';
  }
  return null;
}

export function normalizeGstin(value: string | undefined): string | undefined {
  const cleaned = (value ?? '').trim().toUpperCase();
  return cleaned.length > 0 ? cleaned : undefined;
}

export function parsePreselectedPlan(raw: string | null | undefined): PlanId {
  const normalized = (raw ?? '').trim().toLowerCase();
  if (normalized === 'pro') return 'pro';
  if (normalized === 'promax') return 'promax';
  return 'free';
}

export function defaultCompanyDetails(): CompanyDetails {
  return {
    companyName: '',
    companySize: '1-10',
    country: 'India',
    industry: 'Digital Marketing Agency',
    gstNumber: '',
    companyRole: 'Founder / CEO',
  };
}

export function defaultSoloDetails(fallbackName = ''): SoloDetails {
  return {
    fullName: fallbackName,
    country: 'India',
    primaryFocus: 'freelancer',
  };
}

export function defaultAccountSetupDraft(planParam?: string | null, fallbackName = ''): AccountSetupDraft {
  return {
    step: 1,
    accountType: null,
    companyDetails: defaultCompanyDetails(),
    soloDetails: defaultSoloDetails(fallbackName),
    chosenPlan: parsePreselectedPlan(planParam),
    name: fallbackName,
    email: '',
    updatedAt: Date.now(),
  };
}

export type FieldErrors<T extends string> = Partial<Record<T, string>>;

export function validateCompanyDetails(
  details: CompanyDetails
): FieldErrors<'companyName' | 'companySize' | 'country' | 'industry' | 'gstNumber' | 'companyRole'> {
  const errors: FieldErrors<'companyName' | 'companySize' | 'country' | 'industry' | 'gstNumber' | 'companyRole'> = {};
  if (details.companyName.trim().length < 2) {
    errors.companyName = 'Company name must be at least 2 characters.';
  } else if (details.companyName.trim().length > 120) {
    errors.companyName = 'Company name must be 120 characters or fewer.';
  }
  if (!COMPANY_SIZE_OPTIONS.some((o) => o.value === details.companySize)) {
    errors.companySize = 'Please choose a company size.';
  }
  if (!details.country.trim()) {
    errors.country = 'Please select your country.';
  }
  if (!details.industry.trim()) {
    errors.industry = 'Please select an industry.';
  }
  if (!details.companyRole.trim()) {
    errors.companyRole = 'Please select your role in the company.';
  }
  const gstError = validateGstinFormat(details.gstNumber ?? '');
  if (gstError) {
    errors.gstNumber = gstError;
  }
  return errors;
}

export function validateSoloDetails(
  details: SoloDetails
): FieldErrors<'fullName' | 'country' | 'primaryFocus'> {
  const errors: FieldErrors<'fullName' | 'country' | 'primaryFocus'> = {};
  if (details.fullName.trim().length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.';
  } else if (details.fullName.trim().length > 120) {
    errors.fullName = 'Full name must be 120 characters or fewer.';
  }
  if (!details.country.trim()) {
    errors.country = 'Please select your country.';
  }
  if (!SOLO_FOCUS_OPTIONS.some((o) => o.value === details.primaryFocus)) {
    errors.primaryFocus = 'Please select what best describes your work.';
  }
  return errors;
}

export interface CreateOrgProfilePayload {
  name: string;
  defaultCurrency: 'INR' | 'USD' | 'EUR' | 'GBP';
  defaultTimezone: string;
  accountType: AccountType;
  companyDetails?: CompanyDetails;
  soloDetails?: SoloDetails;
  chosenPlan: PlanId;
  isDemo?: boolean;
}

export function buildOrgProfilePayloadFromDraft(params: {
  accountType: AccountType;
  companyDetails: CompanyDetails;
  soloDetails: SoloDetails;
  chosenPlan: PlanId;
  isDemo?: boolean;
}): CreateOrgProfilePayload {
  const country =
    params.accountType === 'company' ? params.companyDetails.country : params.soloDetails.country;
  const defaultCurrency: 'INR' | 'USD' | 'EUR' | 'GBP' =
    country === 'India'
      ? 'INR'
      : country === 'United Kingdom'
      ? 'GBP'
      : country === 'Germany'
      ? 'EUR'
      : country === 'United States'
      ? 'USD'
      : 'INR';
  const defaultTimezone =
    country === 'India'
      ? 'Asia/Kolkata'
      : country === 'United Kingdom'
      ? 'Europe/London'
      : country === 'Germany'
      ? 'Europe/Berlin'
      : country === 'United States'
      ? 'America/New_York'
      : country === 'Singapore'
      ? 'Asia/Singapore'
      : country === 'United Arab Emirates'
      ? 'Asia/Dubai'
      : country === 'Australia'
      ? 'Australia/Sydney'
      : country === 'Canada'
      ? 'America/Toronto'
      : 'UTC';

  if (params.accountType === 'company') {
    const cleanGst = normalizeGstin(params.companyDetails.gstNumber);
    return {
      name: params.companyDetails.companyName.trim().slice(0, 120),
      defaultCurrency,
      defaultTimezone,
      accountType: 'company',
      companyDetails: {
        companyName: params.companyDetails.companyName.trim().slice(0, 120),
        companySize: params.companyDetails.companySize,
        country: params.companyDetails.country.trim().slice(0, 80),
        industry: params.companyDetails.industry.trim().slice(0, 80),
        ...(cleanGst ? { gstNumber: cleanGst } : {}),
        companyRole: params.companyDetails.companyRole.trim().slice(0, 80),
      },
      chosenPlan: params.chosenPlan,
      isDemo: params.isDemo ?? true,
    };
  }

  return {
    name: `${params.soloDetails.fullName.trim()}'s Workspace`.slice(0, 120),
    defaultCurrency,
    defaultTimezone,
    accountType: 'solo',
    soloDetails: {
      fullName: params.soloDetails.fullName.trim().slice(0, 120),
      country: params.soloDetails.country.trim().slice(0, 80),
      primaryFocus: params.soloDetails.primaryFocus,
    },
    chosenPlan: params.chosenPlan,
    isDemo: params.isDemo ?? true,
  };
}

/**
 * Returns true only when an organization has NOT yet recorded its Company or Solo choice.
 * Existing users who already completed the setup are never asked again.
 */
export function needsAccountTypeSetup(
  org: { accountType?: AccountType | null } | null | undefined
): boolean {
  if (!org) return false;
  return org.accountType !== 'company' && org.accountType !== 'solo';
}

export interface InviteGateResult {
  allowed: boolean;
  reason: string;
  seatLimit: number | 'unlimited';
  upgradeRequired: boolean;
}

/**
 * Evaluates whether a workspace can invite another team member.
 * Solo accounts are owner-only workspaces; team invitations are available on upgrade
 * when switching to a Company workspace within plan seat limits.
 */
export function canInviteTeamMember(params: {
  accountType?: AccountType | null;
  chosenPlan?: PlanId | string | null;
  currentMemberCount: number;
}): InviteGateResult {
  const planId = parsePreselectedPlan(params.chosenPlan ?? 'free');
  const plan = getPlanConfig(planId);
  const seatLimit = plan.limits.seats;

  if (params.accountType === 'solo') {
    return {
      allowed: false,
      reason:
        'Solo workspaces are single-owner. Team invitations are available on upgrade — switch to a Company account in Settings to invite members.',
      seatLimit: typeof seatLimit === 'number' ? Math.min(1, seatLimit) : 1,
      upgradeRequired: true,
    };
  }

  if (typeof seatLimit === 'number' && params.currentMemberCount >= seatLimit) {
    return {
      allowed: false,
      reason: `Your ${plan.name} plan allows up to ${seatLimit} team ${seatLimit === 1 ? 'seat' : 'seats'}. Upgrade to add more members.`,
      seatLimit,
      upgradeRequired: true,
    };
  }

  return {
    allowed: true,
    reason: 'Team invitations are available for this workspace.',
    seatLimit: typeof seatLimit === 'number' ? seatLimit : 'unlimited',
    upgradeRequired: false,
  };
}

export interface SwitchAccountTypeResult {
  allowed: boolean;
  reason: string;
}

/**
 * Guards switching between Company and Solo modes.
 * Switching from Company -> Solo is strictly blocked whenever more than one member exists.
 */
export function canSwitchAccountType(params: {
  from: AccountType;
  to: AccountType;
  memberCount: number;
}): SwitchAccountTypeResult {
  if (params.from === params.to) {
    return {
      allowed: false,
      reason: `Your workspace is already configured as ${params.to === 'company' ? 'Company' : 'Solo'}.`,
    };
  }
  if (params.from === 'company' && params.to === 'solo' && params.memberCount > 1) {
    return {
      allowed: false,
      reason: `Cannot switch from Company to Solo while ${params.memberCount} members are in this workspace. Remove extra members first so only the owner remains.`,
    };
  }
  return {
    allowed: true,
    reason:
      params.to === 'solo'
        ? 'Switching to Solo locks this workspace to a single owner and simplifies onboarding copy.'
        : 'Switching to Company enables team seat collaboration, client management copy, and member invitations.',
  };
}

export const PRIVACY_NOTICE_DRAFT_TEXT =
  'Draft – requires legal review. DigiManagePro collects only the minimum workspace details needed to configure your account type, currency defaults, and onboarding experience. GST numbers are optional and validated for format only; no live government lookup is performed. Account type and workspace details stay isolated inside your organization record and are never sold or shared with third-party advertisers.';

export function saveSignupDraftToSession(draft: AccountSetupDraft): void {
  try {
    window.sessionStorage.setItem(
      ACCOUNT_SETUP_DRAFT_KEY,
      JSON.stringify({ ...draft, updatedAt: Date.now() })
    );
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function loadSignupDraftFromSession(planParam?: string | null): AccountSetupDraft {
  try {
    const raw = window.sessionStorage.getItem(ACCOUNT_SETUP_DRAFT_KEY);
    if (!raw) return defaultAccountSetupDraft(planParam);
    const parsed = JSON.parse(raw) as Partial<AccountSetupDraft>;
    const explicitPlan =
      planParam && ['free', 'pro', 'promax'].includes(planParam.trim().toLowerCase())
        ? parsePreselectedPlan(planParam)
        : undefined;
    return {
      step:
        parsed.step === 1 || parsed.step === 2 || parsed.step === 3 || parsed.step === 4
          ? parsed.step
          : 1,
      accountType:
        parsed.accountType === 'company' || parsed.accountType === 'solo'
          ? parsed.accountType
          : null,
      companyDetails: {
        ...defaultCompanyDetails(),
        ...(parsed.companyDetails ?? {}),
      },
      soloDetails: {
        ...defaultSoloDetails(parsed.name ?? ''),
        ...(parsed.soloDetails ?? {}),
      },
      chosenPlan: explicitPlan ?? parsePreselectedPlan(parsed.chosenPlan),
      name: typeof parsed.name === 'string' ? parsed.name : '',
      email: typeof parsed.email === 'string' ? parsed.email : '',
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return defaultAccountSetupDraft(planParam);
  }
}

export function clearSignupDraftFromSession(): void {
  try {
    window.sessionStorage.removeItem(ACCOUNT_SETUP_DRAFT_KEY);
  } catch {
    // Ignore storage errors
  }
}
