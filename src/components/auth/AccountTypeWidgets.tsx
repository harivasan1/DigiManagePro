import { useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Check, HelpCircle, User, X } from 'lucide-react';
import {
  COMPANY_ROLE_OPTIONS,
  COMPANY_SIZE_OPTIONS,
  COUNTRY_OPTIONS,
  INDUSTRY_OPTIONS,
  PRIVACY_NOTICE_DRAFT_TEXT,
  SOLO_FOCUS_OPTIONS,
  type AccountType,
  type CompanyDetails,
  type CompanySize,
  type FieldErrors,
  type SoloDetails,
  type SoloFocus,
} from '../../config/accountSetup';
import {
  PLAN_ORDER,
  PLANS,
  TRIAL_DAYS,
  formatPlanPrice,
  getPlanPriceInr,
  getYearlySavingsPct,
  type BillingInterval,
  type PlanId,
} from '../../config/plans';
import { Badge, Button, Input, Select } from '../ui';

export function PrivacyNoticeInlineLink() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-[#4F46E5] hover:underline font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] rounded"
      >
        Privacy notice (draft)
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dmp-privacy-notice-title"
        >
          <div className="w-full max-w-md rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 id="dmp-privacy-notice-title" className="text-base font-semibold text-[#0F172A]">
                    Privacy Notice
                  </h2>
                  <Badge variant="warning">Draft</Badge>
                </div>
                <p className="text-xs text-[#64748B]">Minimal workspace data collection summary</p>
              </div>
              <button
                type="button"
                aria-label="Close privacy notice"
                onClick={() => setOpen(false)}
                className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <p className="text-xs leading-relaxed text-[#334155]">{PRIVACY_NOTICE_DRAFT_TEXT}</p>
            <div className="flex items-center justify-between gap-3">
              <Link to="/privacy" className="text-xs font-medium text-[#4F46E5] hover:underline">
                Open full Privacy Policy
              </Link>
              <Button variant="secondary" size="sm" onClick={() => setOpen(false)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function AccountTypeSelectorCards({
  value,
  onChange,
  error,
}: {
  value: AccountType | null;
  onChange: (next: AccountType) => void;
  error?: string;
}) {
  const options: Array<{
    id: AccountType;
    title: string;
    subtitle: string;
    points: string[];
    icon: typeof Building2;
  }> = [
    {
      id: 'company',
      title: 'Company',
      subtitle: 'Agencies, marketing teams, or businesses managing clients and teammates.',
      points: [
        'Multiple team seats & 10-role permissions',
        'Multi-client workspace setup',
        'Optional GSTIN field for billing readiness',
      ],
      icon: Building2,
    },
    {
      id: 'solo',
      title: 'Solo person',
      subtitle: 'Freelancers, consultants, creators, or solo owners working independently.',
      points: [
        'Single-owner workspace (minimal setup)',
        'Streamlined onboarding for one person',
        'Team invites available later on upgrade',
      ],
      icon: User,
    },
  ];

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      const nextIdx = (idx + 1) % options.length;
      onChange(options[nextIdx].id);
    }
  };

  return (
    <div className="space-y-4">
      <div
        role="radiogroup"
        aria-label="Account type: Company or Solo person"
        className="grid grid-cols-1 sm:grid-cols-2 gap-3.5"
      >
        {options.map((opt, idx) => {
          const selected = value === opt.id;
          const Icon = opt.icon;
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(opt.id)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className={`min-h-[44px] text-left rounded-xl border p-4 sm:p-5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:ring-offset-2 ${
                selected
                  ? 'border-[#4F46E5] bg-indigo-50/50'
                  : 'border-[#E5E7EB] bg-white hover:border-[#CBD5E1] hover:bg-[#F8FAFC]'
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <span
                  className={`w-10 h-10 rounded-lg flex items-center justify-center border ${
                    selected
                      ? 'bg-[#4F46E5] border-[#4F46E5] text-white'
                      : 'bg-[#F8FAFC] border-[#E5E7EB] text-[#334155]'
                  }`}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <span
                  aria-hidden="true"
                  className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                    selected
                      ? 'border-[#4F46E5] bg-[#4F46E5] text-white'
                      : 'border-[#CBD5E1] bg-white'
                  }`}
                >
                  {selected && <Check className="w-3 h-3" />}
                </span>
              </div>
              <p className="text-base font-semibold text-[#0F172A]">{opt.title}</p>
              <p className="text-xs text-[#64748B] mt-1 leading-relaxed">{opt.subtitle}</p>
              <ul className="mt-3.5 space-y-1.5 text-[11px] text-[#334155]">
                {opt.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-[#0F766E] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </button>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="text-xs text-[#DC2626] font-medium">
          {error}
        </p>
      )}

      <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-3 text-xs text-[#475569] flex items-start gap-2.5">
        <HelpCircle className="w-4 h-4 text-[#4F46E5] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          <strong className="text-[#0F172A]">Why we ask this:</strong> This tailors your workspace seats, default onboarding text, and whether team invites are shown. We ask for minimal details only, and you can switch later in Settings.{' '}
          <PrivacyNoticeInlineLink />
        </p>
      </div>
    </div>
  );
}

export function CompanyDetailsFields({
  value,
  onChange,
  errors,
}: {
  value: CompanyDetails;
  onChange: (next: CompanyDetails) => void;
  errors: FieldErrors<'companyName' | 'companySize' | 'country' | 'industry' | 'gstNumber' | 'companyRole'>;
}) {
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <Input
          label="Company name *"
          value={value.companyName}
          onChange={(e) => onChange({ ...value, companyName: e.target.value })}
          placeholder="e.g., Horizon Growth Media"
          error={errors.companyName}
          aria-invalid={Boolean(errors.companyName)}
          required
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <Select
          label="Company size *"
          value={value.companySize}
          onChange={(e) => onChange({ ...value, companySize: e.target.value as CompanySize })}
          options={COMPANY_SIZE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
          aria-invalid={Boolean(errors.companySize)}
        />
        <Select
          label="Country *"
          value={value.country}
          onChange={(e) => onChange({ ...value, country: e.target.value })}
          options={COUNTRY_OPTIONS.map((c) => ({ value: c, label: c }))}
          aria-invalid={Boolean(errors.country)}
        />
      </div>
      {(errors.companySize || errors.country) && (
        <p role="alert" className="text-xs text-[#DC2626]">
          {errors.companySize || errors.country}
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <Select
          label="Industry *"
          value={value.industry}
          onChange={(e) => onChange({ ...value, industry: e.target.value })}
          options={INDUSTRY_OPTIONS.map((i) => ({ value: i, label: i }))}
          aria-invalid={Boolean(errors.industry)}
        />
        <Select
          label="Your role in the company *"
          value={value.companyRole}
          onChange={(e) => onChange({ ...value, companyRole: e.target.value })}
          options={COMPANY_ROLE_OPTIONS.map((r) => ({ value: r, label: r }))}
          aria-invalid={Boolean(errors.companyRole)}
        />
      </div>
      {(errors.industry || errors.companyRole) && (
        <p role="alert" className="text-xs text-[#DC2626]">
          {errors.industry || errors.companyRole}
        </p>
      )}

      <Input
        label="GST number (optional)"
        value={value.gstNumber ?? ''}
        onChange={(e) => onChange({ ...value, gstNumber: e.target.value.toUpperCase() })}
        placeholder="e.g., 27AABCU9603R1ZM"
        helperText="Format check only — no live GST lookup is performed."
        error={errors.gstNumber}
        aria-invalid={Boolean(errors.gstNumber)}
      />

      <p className="text-[11px] text-[#64748B]">
        Fields marked <span className="text-[#0F172A] font-medium">*</span> are required. We collect minimal details only — <PrivacyNoticeInlineLink />.
      </p>
    </div>
  );
}

export function SoloDetailsFields({
  value,
  onChange,
  errors,
}: {
  value: SoloDetails;
  onChange: (next: SoloDetails) => void;
  errors: FieldErrors<'fullName' | 'country' | 'primaryFocus'>;
}) {
  return (
    <div className="space-y-4">
      <Input
        label="Full name *"
        value={value.fullName}
        onChange={(e) => onChange({ ...value, fullName: e.target.value })}
        placeholder="e.g., Priya Menon"
        error={errors.fullName}
        aria-invalid={Boolean(errors.fullName)}
        required
      />

      <Select
        label="Country *"
        value={value.country}
        onChange={(e) => onChange({ ...value, country: e.target.value })}
        options={COUNTRY_OPTIONS.map((c) => ({ value: c, label: c }))}
        aria-invalid={Boolean(errors.country)}
      />
      {errors.country && (
        <p role="alert" className="text-xs text-[#DC2626]">
          {errors.country}
        </p>
      )}

      <fieldset className="space-y-2">
        <legend className="text-xs font-medium text-[#334155]">
          What best describes your work? *
        </legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {SOLO_FOCUS_OPTIONS.map((opt) => {
            const selected = value.primaryFocus === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onChange({ ...value, primaryFocus: opt.value as SoloFocus })}
                className={`min-h-[44px] text-left rounded-lg border p-3 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] ${
                  selected
                    ? 'border-[#4F46E5] bg-indigo-50/50'
                    : 'border-[#E5E7EB] bg-white hover:border-[#CBD5E1]'
                }`}
              >
                <p className="text-xs font-semibold text-[#0F172A]">{opt.label}</p>
                <p className="text-[11px] text-[#64748B] mt-0.5 leading-snug">{opt.description}</p>
              </button>
            );
          })}
        </div>
        {errors.primaryFocus && (
          <p role="alert" className="text-xs text-[#DC2626]">
            {errors.primaryFocus}
          </p>
        )}
      </fieldset>

      <p className="text-[11px] text-[#64748B]">
        Fields marked <span className="text-[#0F172A] font-medium">*</span> are required. We collect minimal details only — <PrivacyNoticeInlineLink />.
      </p>
    </div>
  );
}

export function SignupPlanCards({
  selectedPlan,
  onSelect,
}: {
  selectedPlan: PlanId;
  onSelect: (planId: PlanId) => void;
}) {
  const [interval, setInterval] = useState<BillingInterval>('monthly');

  return (
    <div className="space-y-4">
      <div className="flex justify-center">
        <div
          role="group"
          aria-label="Preview billing interval"
          className="inline-flex items-center p-1 rounded-lg bg-[#F1F5F9] border border-[#E5E7EB]"
        >
          <button
            type="button"
            aria-pressed={interval === 'monthly'}
            onClick={() => setInterval('monthly')}
            className={`min-h-[36px] px-3.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
              interval === 'monthly'
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            aria-pressed={interval === 'yearly'}
            onClick={() => setInterval('yearly')}
            className={`min-h-[36px] px-3.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
              interval === 'yearly'
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Yearly
            <span className="ml-1 text-[10px] font-medium text-[#0F766E]">
              Save ~{getYearlySavingsPct(PLANS.pro)}%
            </span>
          </button>
        </div>
      </div>

      <div
        role="radiogroup"
        aria-label="Choose your starting plan"
        className="grid grid-cols-1 sm:grid-cols-3 gap-3"
      >
        {PLAN_ORDER.map((id) => {
          const plan = PLANS[id];
          const selected = selectedPlan === id;
          const amountInr = getPlanPriceInr(plan, interval);
          const priceLabel = amountInr === 0 ? '₹0' : formatPlanPrice(amountInr, 'INR');

          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onSelect(id)}
              className={`min-h-[44px] text-left rounded-xl border p-4 flex flex-col justify-between gap-3 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] ${
                selected
                  ? 'border-[#4F46E5] bg-indigo-50/40'
                  : 'border-[#E5E7EB] bg-white hover:border-[#CBD5E1]'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#0F172A]">{plan.name}</span>
                  {plan.badge && (
                    <Badge variant={id === 'promax' ? 'brand' : 'neutral'}>{plan.badge}</Badge>
                  )}
                </div>
                <p className="text-xl font-semibold text-[#0F172A] tabular-nums">
                  {priceLabel}
                  <span className="text-xs font-normal text-[#64748B]">
                    {amountInr === 0 ? ` / ${TRIAL_DAYS} days` : interval === 'yearly' ? ' / yr' : ' / mo'}
                  </span>
                </p>
                <p className="text-[11px] text-[#475569] leading-snug">{plan.tagline}</p>
              </div>
              <div className="pt-2 border-t border-[#F1F5F9] space-y-1 text-[11px] text-[#334155]">
                <p>{plan.limits.clientsLabel}</p>
                <p>{plan.limits.seatsLabel}</p>
                <p className="text-[#4F46E5] font-medium pt-1">
                  {selected ? 'Selected' : 'Select plan'}
                </p>
              </div>
            </button>
          );
        })}
      </div>
      <p className="text-[11px] text-[#64748B]">
        Placeholder INR pricing shown (DEMO — no payment is charged during signup). GST is added at checkout in Billing.
      </p>
    </div>
  );
}
