import { z } from 'zod';
import { ALL_ROLES, type RoleName } from './rbac';

export const SafeIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(128)
  .regex(/^[a-zA-Z0-9_-]+$/, 'Invalid identifier format.');

export const AccountTypeSchema = z.enum(['company', 'solo']);
export const CompanySizeSchema = z.enum(['1-10', '11-50', '51-200', '200+']);
export const SoloFocusSchema = z.enum([
  'freelancer',
  'consultant',
  'creator',
  'small business owner',
]);
export const ChosenPlanSchema = z.enum(['free', 'pro', 'promax']);

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export const CompanyDetailsSchema = z.object({
  companyName: z.string().trim().min(2).max(120),
  companySize: CompanySizeSchema,
  country: z.string().trim().min(2).max(80),
  industry: z.string().trim().min(2).max(80),
  gstNumber: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine((v) => v === '' || GSTIN_REGEX.test(v), {
      message: 'Invalid GSTIN format. Leave blank or enter a valid 15-character GSTIN.',
    })
    .optional(),
  companyRole: z.string().trim().min(2).max(80),
});

export const SoloDetailsSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  country: z.string().trim().min(2).max(80),
  primaryFocus: SoloFocusSchema,
});

export const CreateOrganizationSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    defaultCurrency: z.enum(['INR', 'USD', 'EUR', 'GBP']).default('INR'),
    defaultTimezone: z.string().trim().min(1).max(64).default('Asia/Kolkata'),
    accountType: AccountTypeSchema.default('company'),
    companyDetails: CompanyDetailsSchema.optional(),
    soloDetails: SoloDetailsSchema.optional(),
    chosenPlan: ChosenPlanSchema.default('free'),
    isDemo: z.boolean().optional().default(false),
  })
  .superRefine((val, ctx) => {
    if (val.accountType === 'company' && !val.companyDetails) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['companyDetails'],
        message: 'Company details are required when accountType is company.',
      });
    }
    if (val.accountType === 'solo' && !val.soloDetails) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['soloDetails'],
        message: 'Solo details are required when accountType is solo.',
      });
    }
  });

export const InviteMemberSchema = z.object({
  orgId: SafeIdSchema,
  email: z.string().trim().email().max(200),
  role: z.string().refine((val): val is RoleName => ALL_ROLES.includes(val as RoleName), {
    message: 'Role is not in the central permissions registry.',
  }),
  assignedClientIds: z.array(SafeIdSchema).max(50).default([]),
  expiresInHours: z.number().int().min(1).max(168).default(72),
});

export const AcceptInvitationSchema = z.object({
  inviteId: SafeIdSchema,
});

export const DecideApprovalSchema = z.object({
  orgId: SafeIdSchema,
  approvalId: SafeIdSchema,
  decision: z.enum(['Approved', 'Rejected']),
  reason: z.string().trim().min(5).max(600),
});

export const ProviderIdSchema = z.enum(['google_ads', 'ga4', 'meta_ads']);

export const OAuthStartSchema = z.object({
  orgId: SafeIdSchema,
  clientId: SafeIdSchema,
  providerId: ProviderIdSchema,
});

export const OAuthRevokeSchema = z.object({
  orgId: SafeIdSchema,
  clientId: SafeIdSchema,
  providerId: ProviderIdSchema,
});

export const ManualSyncSchema = z.object({
  orgId: SafeIdSchema,
  clientId: SafeIdSchema,
  providerId: ProviderIdSchema,
  accountId: z.string().trim().min(1).max(120),
  rangeStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  rangeEnd: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});
