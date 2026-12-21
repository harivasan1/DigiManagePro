import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  MailCheck,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { ALL_ROLES } from '../config/permissions';
import {
  buildOrgProfilePayloadFromDraft,
  canInviteTeamMember,
  clearSignupDraftFromSession,
  defaultCompanyDetails,
  defaultSoloDetails,
  loadSignupDraftFromSession,
  saveSignupDraftToSession,
  validateCompanyDetails,
  validateSoloDetails,
  type AccountSetupDraft,
  type AccountType,
  type CompanyDetails,
  type FieldErrors,
  type SoloDetails,
} from '../config/accountSetup';
import { getPlanConfig, type PlanId } from '../config/plans';
import { formatAuthError, useAuth } from '../context/AuthContext';
import { appendAuditLog } from '../services/stage4Service';
import {
  evaluatePasswordStrength,
  getOnboardingPercentComplete,
  getResendCooldownSeconds,
  sanitizePlanParam,
} from '../utils/authHelpers';
import type { DemoRole } from '../types/app';
import { Seo } from '../components/Seo';
import { Badge, BrandMark, Button, GoogleLogo, Input, ProviderLogoTile, Select, Stepper } from '../components/ui';
import {
  AccountTypeSelectorCards,
  CompanyDetailsFields,
  PrivacyNoticeInlineLink,
  SignupPlanCards,
  SoloDetailsFields,
} from '../components/auth/AccountTypeWidgets';

type AuthMode = 'login' | 'signup' | 'forgot' | 'verify' | 'invite';

function AuthCardShell({
  title,
  subtitle,
  seoPath,
  children,
  wide = false,
}: {
  title: string;
  subtitle: string;
  seoPath: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="min-h-screen bg-[var(--dmp-bg)] text-[var(--dmp-text-body)] flex flex-col">
      <Seo path={seoPath} robots="noindex,nofollow" />

      <div className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Desktop Branded Visual Panel (hidden on mobile to keep auth forms fast and focused) */}
        <aside
          style={{ backgroundImage: 'var(--dmp-sidebar-bg)' }}
          className={`hidden lg:flex flex-col justify-between gap-6 ${wide ? 'lg:col-span-4 order-2' : 'lg:col-span-6 order-1'} rounded-2xl border border-white/10 p-7 xl:p-9 text-white shadow-[0_24px_60px_-24px_rgba(30,27,75,0.55)]`}
        >
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2.5">
              <BrandMark size="md" />
              <span className="text-xl font-bold tracking-tight text-white">DigiManagePro</span>
            </div>
            <h2 className="text-2xl font-bold text-white leading-snug">
              Keep every client, lead, and approval clear from day one.
            </h2>
            <ul className="space-y-3 text-sm text-[#E0E7FF]">
              {[
                '15-day full-access free trial with no card required',
                'Separate ad clicks, GA4 sessions, and CRM-confirmed leads',
                '10-role permissions with human sign-off for AI-generated suggestions',
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#5EEAD4] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Code-built growth illustration + Google/Meta glyphs */}
          <div className="rounded-xl border border-white/15 bg-white/8 p-4 space-y-3 backdrop-blur-sm">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-white">Sample workspace snapshot</span>
              <span className="px-2 py-0.5 rounded bg-white/15 text-[#E0E7FF] font-medium">DEMO DATA</span>
            </div>
            <svg viewBox="0 0 260 66" className="w-full h-16" role="img" aria-label="Illustrative rising channel performance bars">
              <rect x="8" y="42" width="26" height="20" rx="5" fill="#818CF8" opacity="0.7" />
              <rect x="44" y="34" width="26" height="28" rx="5" fill="#818CF8" opacity="0.8" />
              <rect x="80" y="26" width="26" height="36" rx="5" fill="#A78BFA" opacity="0.9" />
              <rect x="116" y="18" width="26" height="44" rx="5" fill="#60A5FA" />
              <rect x="152" y="10" width="26" height="52" rx="5" fill="#2DD4BF" />
              <path d="M18 36 L57 28 L93 20 L129 13 L165 6" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" fill="none" />
              <circle cx="165" cy="6" r="3.5" fill="#5EEAD4" />
              <rect x="192" y="12" width="60" height="22" rx="8" fill="rgba(255,255,255,0.14)" />
              <text x="222" y="27" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="600">GA4 + Ads</text>
              <rect x="192" y="40" width="60" height="22" rx="8" fill="rgba(255,255,255,0.14)" />
              <text x="222" y="55" textAnchor="middle" fill="#5EEAD4" fontSize="9.5" fontWeight="600">CRM Leads</text>
            </svg>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-lg border border-white/12 bg-white/10 p-2.5">
                <p className="text-[10px] text-[#C7D2FE]">GA4 sessions</p>
                <p className="text-base font-bold text-white tabular-nums">48,920</p>
              </div>
              <div className="rounded-lg border border-white/12 bg-white/10 p-2.5">
                <p className="text-[10px] text-[#C7D2FE]">CRM leads</p>
                <p className="text-base font-bold text-white tabular-nums">142</p>
              </div>
            </div>
            <p className="text-[10px] text-[#C7D2FE]">
              All connectors currently run on safe DEMO adapters. No live ad keys requested.
            </p>
          </div>
        </aside>

        {/* Form Column */}
        <div className={`w-full mx-auto space-y-5 ${wide ? 'lg:col-span-8 max-w-2xl order-1' : 'lg:col-span-6 max-w-md order-2'}`}>
          <div className="flex items-center justify-between gap-3 lg:hidden">
            <Link to="/" className="inline-flex items-center gap-2.5 min-h-[44px]">
              <BrandMark size="md" />
              <span className="text-lg font-bold text-[var(--dmp-text-heading)]">DigiManagePro</span>
            </Link>
            <Badge variant="neutral">Verified Access</Badge>
          </div>

          <div className="dmp-card p-5 sm:p-7 space-y-5">
            <div className="space-y-1">
              <h1 className="text-xl sm:text-2xl font-bold text-[var(--dmp-text-heading)]">{title}</h1>
              <p className="text-xs sm:text-sm text-[var(--dmp-text-muted)] leading-relaxed">{subtitle}</p>
            </div>
            {children}
          </div>

          <footer className="text-center text-xs text-[var(--dmp-text-muted)] flex flex-wrap justify-center gap-x-5 gap-y-2">
            <Link to="/home" className="min-h-[32px] inline-flex items-center hover:text-[var(--dmp-text-heading)]">Home</Link>
            <Link to="/pricing" className="min-h-[32px] inline-flex items-center hover:text-[var(--dmp-text-heading)]">Pricing</Link>
            <Link to="/privacy" className="min-h-[32px] inline-flex items-center hover:text-[var(--dmp-text-heading)]">Privacy (Draft)</Link>
            <Link to="/terms" className="min-h-[32px] inline-flex items-center hover:text-[var(--dmp-text-heading)]">Terms (Draft)</Link>
          </footer>
        </div>
      </div>
    </div>
  );
}

function ErrorBox({ message, focusRef }: { message: string; focusRef?: React.RefObject<HTMLDivElement | null> }) {
  if (!message) return null;
  return (
    <div
      ref={focusRef}
      tabIndex={-1}
      role="alert"
      aria-live="assertive"
      className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-[#991B1B] flex items-start gap-2 focus:outline-2 focus:outline-[#DC2626]"
    >
      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

function PasswordInputField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  placeholder,
  required = true,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (next: string) => void;
  autoComplete: string;
  placeholder?: string;
  required?: boolean;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-medium text-[#334155]">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          placeholder={placeholder}
          required={required}
          className="w-full min-h-[44px] pl-3.5 pr-12 rounded-lg border border-[#E5E7EB] bg-white text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5]"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          className="absolute right-0.5 top-0.5 w-[42px] h-[42px] inline-flex items-center justify-center rounded-md text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
        >
          {visible ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}

function PasswordStrengthMeter({ password }: { password: string }) {
  const result = evaluatePasswordStrength(password);
  const barColors = [
    'bg-[#E2E8F0]',
    'bg-[#DC2626]',
    'bg-[#D97706]',
    'bg-[#4F46E5]',
    'bg-[#0F766E]',
  ];

  return (
    <div className="space-y-2 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-3" aria-live="polite">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-[#475569]">Password strength</span>
        <span className="font-semibold text-[#0F172A]">{result.label}</span>
      </div>
      <div className="grid grid-cols-4 gap-1">
        {[1, 2, 3, 4].map((idx) => (
          <div
            key={idx}
            className={`h-1.5 rounded-full transition-colors ${
              idx <= result.score ? barColors[result.score] : 'bg-[#E2E8F0]'
            }`}
          />
        ))}
      </div>
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px]">
        {result.rules.map((rule) => (
          <li
            key={rule.id}
            className={`flex items-center gap-1.5 ${rule.passed ? 'text-[#0F766E]' : 'text-[#64748B]'}`}
          >
            <Check className={`w-3 h-3 shrink-0 ${rule.passed ? 'opacity-100' : 'opacity-30'}`} aria-hidden="true" />
            <span>{rule.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SignupProgressBar({ step }: { step: 1 | 2 | 3 | 4 }) {
  const labels = ['Account', 'Account type', 'Details', 'Plan'];
  return (
    <div className="space-y-2" aria-label={`Signup progress: Step ${step} of 4`}>
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-[#0F172A]">Step {step} of 4</span>
        <span className="text-[#64748B]">{labels[step - 1]}</span>
      </div>
      <div className="grid grid-cols-4 gap-1.5" role="progressbar" aria-valuenow={step} aria-valuemin={1} aria-valuemax={4}>
        {labels.map((label, idx) => {
          const stepNum = idx + 1;
          const active = stepNum <= step;
          return (
            <div
              key={label}
              className={`h-1.5 rounded-full transition-colors ${active ? 'bg-[#4F46E5]' : 'bg-[#E2E8F0]'}`}
              title={`${stepNum}. ${label}`}
            />
          );
        })}
      </div>
    </div>
  );
}

function SignupWizardPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const planParam = searchParams.get('plan');

  const { user, isEmailVerified, signUpWithEmail, signInWithGoogle, createOrgForUser } = useAuth();

  const [draft, setDraft] = useState<AccountSetupDraft>(() => loadSignupDraftFromSession(planParam));
  const [password, setPassword] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [error, setError] = useState('');
  const errorBoxRef = useRef<HTMLDivElement | null>(null);
  const [accountTypeError, setAccountTypeError] = useState('');
  const [companyErrors, setCompanyErrors] = useState<
    FieldErrors<'companyName' | 'companySize' | 'country' | 'industry' | 'gstNumber' | 'companyRole'>
  >({});
  const [soloErrors, setSoloErrors] = useState<FieldErrors<'fullName' | 'country' | 'primaryFocus'>>({});
  const [busy, setBusy] = useState(false);

  // Sync URL ?plan= changes cleanly using strict sanitizer
  useEffect(() => {
    if (planParam) {
      const nextPlan = sanitizePlanParam(planParam);
      if (['free', 'pro', 'promax'].includes(planParam.trim().toLowerCase())) {
        setDraft((prev) => (prev.chosenPlan === nextPlan ? prev : { ...prev, chosenPlan: nextPlan }));
      }
    }
  }, [planParam]);

  // Persist draft automatically so Back / refresh never loses data
  useEffect(() => {
    saveSignupDraftToSession(draft);
  }, [draft]);

  // If user just completed Google sign-in on Step 1, auto-fill name/email & advance to Step 2
  useEffect(() => {
    if (user && draft.step === 1) {
      setDraft((prev) => ({
        ...prev,
        name: prev.name || user.displayName || '',
        email: prev.email || user.email || '',
        soloDetails: {
          ...prev.soloDetails,
          fullName: prev.soloDetails.fullName || user.displayName || '',
        },
        step: 2,
      }));
    }
  }, [user, draft.step]);

  const updateDraft = (patch: Partial<AccountSetupDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const handleStep1EmailSignup = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (draft.name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      errorBoxRef.current?.focus();
      return;
    }
    if (!draft.email.includes('@')) {
      setError('Please enter a valid email address.');
      errorBoxRef.current?.focus();
      return;
    }
    if (password.length < 6) {
      setError('Please choose a password with at least 6 characters.');
      errorBoxRef.current?.focus();
      return;
    }
    if (!consentAccepted) {
      setError('Please agree to the draft Terms of Service and Privacy Policy to continue.');
      errorBoxRef.current?.focus();
      return;
    }
    setBusy(true);
    try {
      await signUpWithEmail(draft.name, draft.email, password);
      updateDraft({
        soloDetails: {
          ...draft.soloDetails,
          fullName: draft.soloDetails.fullName || draft.name.trim(),
        },
        step: 2,
      });
    } catch (err) {
      setError(formatAuthError(err));
      errorBoxRef.current?.focus();
    } finally {
      setBusy(false);
    }
  };

  const handleStep1Google = async () => {
    setError('');
    setBusy(true);
    try {
      await signInWithGoogle();
      updateDraft({ step: 2 });
    } catch (err) {
      const msg = formatAuthError(err);
      if (msg) {
        setError(msg);
        errorBoxRef.current?.focus();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleStep2Next = () => {
    if (!draft.accountType) {
      setAccountTypeError('Please choose either Company or Solo person to continue.');
      return;
    }
    setAccountTypeError('');
    setDraft((prev) => ({
      ...prev,
      soloDetails:
        prev.accountType === 'solo' && !prev.soloDetails.fullName.trim() && prev.name.trim()
          ? { ...prev.soloDetails, fullName: prev.name.trim() }
          : prev.soloDetails,
      step: 3,
    }));
  };

  const handleStep3Next = () => {
    if (draft.accountType === 'company') {
      const errs = validateCompanyDetails(draft.companyDetails);
      setCompanyErrors(errs);
      if (Object.keys(errs).length > 0) return;
    } else if (draft.accountType === 'solo') {
      const errs = validateSoloDetails(draft.soloDetails);
      setSoloErrors(errs);
      if (Object.keys(errs).length > 0) return;
    } else {
      updateDraft({ step: 2 });
      return;
    }
    updateDraft({ step: 4 });
  };

  const handleStep4Finish = async () => {
    setError('');
    if (!draft.accountType) {
      updateDraft({ step: 2 });
      return;
    }

    // If user is signed in with email/password and hasn't clicked their verification link yet,
    // keep the completed draft in sessionStorage and direct them to /verify-email.
    if (user && !isEmailVerified) {
      saveSignupDraftToSession(draft);
      navigate('/verify-email', { replace: true });
      return;
    }

    setBusy(true);
    try {
      if (user && isEmailVerified) {
        const payload = buildOrgProfilePayloadFromDraft({
          accountType: draft.accountType,
          companyDetails: draft.companyDetails,
          soloDetails: draft.soloDetails,
          chosenPlan: draft.chosenPlan,
          isDemo: true,
        });
        await createOrgForUser(payload);
        appendAuditLog({
          actor: user.displayName || user.email || 'Workspace Owner',
          role: 'Agency Owner',
          action: 'Completed account setup',
          category: 'Auth',
          resource: `Account type: ${draft.accountType}`,
          details: `Created ${draft.accountType} workspace with starting plan "${getPlanConfig(draft.chosenPlan).name}".`,
          severity: 'info',
        });
      }
      navigate('/onboarding', { replace: true });
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const stepMeta: Record<1 | 2 | 3 | 4, { title: string; subtitle: string }> = {
    1: {
      title: 'Create your account',
      subtitle: 'Start with email and password or Google sign-in. Email verification is required before accessing a workspace.',
    },
    2: {
      title: 'Are you a Company or a Solo person?',
      subtitle: 'Choose how you plan to use DigiManagePro. You can change this later in Settings.',
    },
    3: {
      title:
        draft.accountType === 'solo'
          ? 'Tell us about your solo setup'
          : 'Tell us about your company',
      subtitle:
        draft.accountType === 'solo'
          ? 'We only ask for the basics to configure your single-owner workspace.'
          : 'These details set your default currency, onboarding copy, and optional GSTIN readiness.',
    },
    4: {
      title: 'Choose your starting plan',
      subtitle: 'All plans come from the DigiManagePro plan catalog. No payment is collected in this step.',
    },
  };

  const activeMeta = stepMeta[draft.step];

  return (
    <AuthCardShell title={activeMeta.title} subtitle={activeMeta.subtitle} seoPath="/signup" wide={draft.step >= 2}>
      <div className="space-y-5">
        <SignupProgressBar step={draft.step} />
        <ErrorBox message={error} focusRef={errorBoxRef} />

        {draft.step === 1 && (
          <div className="space-y-4">
            {user ? (
              <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-4 text-xs text-[#134E4A] space-y-2">
                <p className="font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
                  Signed in as {user.email}
                </p>
                <p>
                  {isEmailVerified
                    ? 'Your email is verified. Continue to select Company or Solo.'
                    : 'Verification email sent. You can complete your profile questions now and verify before entering your workspace.'}
                </p>
                <Button onClick={() => updateDraft({ step: 2 })} rightIcon={<ArrowRight className="w-4 h-4" aria-hidden="true" />}>
                  Continue to Step 2
                </Button>
              </div>
            ) : (
              <>
                <Button
                  variant="secondary"
                  className="w-full min-h-[44px]"
                  loading={busy}
                  leftIcon={<GoogleLogo className="w-4 h-4" />}
                  onClick={() => void handleStep1Google()}
                >
                  Continue with Google
                </Button>
                <div className="relative text-center">
                  <span className="text-[11px] text-[#64748B] bg-white px-2 relative z-10">or with email</span>
                  <div className="absolute inset-x-0 top-1/2 border-t border-[#E5E7EB]" aria-hidden="true" />
                </div>
                <form onSubmit={(e) => void handleStep1EmailSignup(e)} noValidate className="space-y-3.5">
                  <Input
                    label="Full Name *"
                    value={draft.name}
                    onChange={(e) => updateDraft({ name: e.target.value })}
                    placeholder="Ananya Sharma"
                    autoComplete="name"
                    required
                  />
                  <Input
                    label="Work Email *"
                    type="email"
                    value={draft.email}
                    onChange={(e) => updateDraft({ email: e.target.value })}
                    autoComplete="username"
                    required
                  />
                  <PasswordInputField
                    id="signup-password"
                    label="Password *"
                    value={password}
                    onChange={setPassword}
                    autoComplete="new-password"
                    placeholder="Minimum 6 characters"
                  />
                  <PasswordStrengthMeter password={password} />
                  <label className="flex items-start gap-2.5 text-xs text-[#334155] cursor-pointer min-h-[40px] pt-1">
                    <input
                      type="checkbox"
                      checked={consentAccepted}
                      onChange={(e) => setConsentAccepted(e.target.checked)}
                      className="mt-0.5 w-4 h-4 accent-[#4F46E5] shrink-0"
                    />
                    <span className="leading-relaxed">
                      I agree to the{' '}
                      <Link to="/terms" className="text-[#4F46E5] hover:underline font-medium">
                        Terms (Draft)
                      </Link>{' '}
                      and{' '}
                      <Link to="/privacy" className="text-[#4F46E5] hover:underline font-medium">
                        Privacy Policy (Draft)
                      </Link>
                      .
                    </span>
                  </label>
                  <Button type="submit" className="w-full min-h-[44px]" loading={busy}>
                    Create Account &amp; Continue
                  </Button>
                </form>
              </>
            )}

            <div className="text-center text-xs text-[#64748B] space-y-1.5">
              <p>
                Already registered?{' '}
                <Link to="/login" className="text-[#4F46E5] font-medium hover:underline">
                  Sign in
                </Link>
              </p>
              <p className="text-[11px]">
                Minimal data collected · <PrivacyNoticeInlineLink />
              </p>
            </div>
          </div>
        )}

        {draft.step === 2 && (
          <div className="space-y-5">
            <AccountTypeSelectorCards
              value={draft.accountType}
              onChange={(next) => {
                setAccountTypeError('');
                updateDraft({ accountType: next });
              }}
              error={accountTypeError}
            />
            <div className="pt-4 border-t border-[#E5E7EB] flex items-center justify-between gap-3">
              <Button
                variant="secondary"
                leftIcon={<ArrowLeft className="w-4 h-4" aria-hidden="true" />}
                onClick={() => updateDraft({ step: 1 })}
              >
                Back
              </Button>
              <Button
                rightIcon={<ArrowRight className="w-4 h-4" aria-hidden="true" />}
                onClick={handleStep2Next}
              >
                Continue
              </Button>
            </div>
          </div>
        )}

        {draft.step === 3 && (
          <div className="space-y-5">
            {draft.accountType === 'solo' ? (
              <SoloDetailsFields
                value={draft.soloDetails}
                onChange={(next) => {
                  setSoloErrors({});
                  updateDraft({ soloDetails: next });
                }}
                errors={soloErrors}
              />
            ) : (
              <CompanyDetailsFields
                value={draft.companyDetails}
                onChange={(next) => {
                  setCompanyErrors({});
                  updateDraft({ companyDetails: next });
                }}
                errors={companyErrors}
              />
            )}

            <div className="pt-4 border-t border-[#E5E7EB] flex items-center justify-between gap-3">
              <Button
                variant="secondary"
                leftIcon={<ArrowLeft className="w-4 h-4" aria-hidden="true" />}
                onClick={() => updateDraft({ step: 2 })}
              >
                Back
              </Button>
              <Button
                rightIcon={<ArrowRight className="w-4 h-4" aria-hidden="true" />}
                onClick={handleStep3Next}
              >
                Continue to Plan
              </Button>
            </div>
          </div>
        )}

        {draft.step === 4 && (
          <div className="space-y-5">
            <SignupPlanCards
              selectedPlan={draft.chosenPlan}
              onSelect={(planId) => updateDraft({ chosenPlan: planId })}
            />

            <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-3.5 text-xs text-[#334155] space-y-1">
              <p>
                Account type:{' '}
                <strong className="text-[#0F172A]">
                  {draft.accountType === 'solo' ? 'Solo person' : 'Company'}
                </strong>
                {draft.accountType === 'company'
                  ? ` · ${draft.companyDetails.companyName || 'Company'}`
                  : ` · ${draft.soloDetails.fullName || 'Workspace Owner'}`}
              </p>
              <p>
                Selected plan:{' '}
                <strong className="text-[#0F172A]">
                  {getPlanConfig(draft.chosenPlan).name}
                </strong>{' '}
                — {getPlanConfig(draft.chosenPlan).tagline}
              </p>
              {user && !isEmailVerified && (
                <p className="text-[#B45309] pt-1">
                  Next step: verify your email ({user.email}) so we can initialize your workspace securely.
                </p>
              )}
            </div>

            <div className="pt-4 border-t border-[#E5E7EB] flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
              <Button
                variant="secondary"
                leftIcon={<ArrowLeft className="w-4 h-4" aria-hidden="true" />}
                onClick={() => updateDraft({ step: 3 })}
              >
                Back
              </Button>
              <Button
                loading={busy}
                rightIcon={<ArrowRight className="w-4 h-4" aria-hidden="true" />}
                onClick={() => void handleStep4Finish()}
              >
                {user && !isEmailVerified ? 'Save & Verify Email' : 'Save Plan & Continue to Onboarding'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </AuthCardShell>
  );
}

export function FirstLoginAccountSetupPage() {
  const navigate = useNavigate();
  const { user, organization, updateOrganizationAccountType } = useAuth();
  const [step, setStep] = useState<1 | 2>(1);
  const [accountType, setAccountType] = useState<AccountType | null>(null);
  const [companyDetails, setCompanyDetails] = useState<CompanyDetails>(() => ({
    ...defaultCompanyDetails(),
    companyName: organization?.name ?? '',
  }));
  const [soloDetails, setSoloDetails] = useState<SoloDetails>(() =>
    defaultSoloDetails(user?.displayName ?? '')
  );
  const [typeError, setTypeError] = useState('');
  const [companyErrors, setCompanyErrors] = useState<
    FieldErrors<'companyName' | 'companySize' | 'country' | 'industry' | 'gstNumber' | 'companyRole'>
  >({});
  const [soloErrors, setSoloErrors] = useState<FieldErrors<'fullName' | 'country' | 'primaryFocus'>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleContinue = () => {
    if (!accountType) {
      setTypeError('Please choose Company or Solo person.');
      return;
    }
    setTypeError('');
    setStep(2);
  };

  const handleSave = async () => {
    setError('');
    if (!accountType) {
      setStep(1);
      return;
    }
    if (accountType === 'company') {
      const errs = validateCompanyDetails(companyDetails);
      setCompanyErrors(errs);
      if (Object.keys(errs).length > 0) return;
    } else {
      const errs = validateSoloDetails(soloDetails);
      setSoloErrors(errs);
      if (Object.keys(errs).length > 0) return;
    }
    setBusy(true);
    try {
      await updateOrganizationAccountType({
        accountType,
        ...(accountType === 'company' ? { companyDetails } : { soloDetails }),
      });
      appendAuditLog({
        actor: user?.displayName || user?.email || 'Workspace Owner',
        role: 'Agency Owner',
        action: 'Set initial account type',
        category: 'Auth',
        resource: `organizations/${organization?.orgId ?? 'workspace'}`,
        details: `Completed one-time setup as ${accountType}.`,
        severity: 'info',
      });
      navigate('/', { replace: true });
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthCardShell
      title={step === 1 ? 'Quick check: Company or Solo?' : 'Complete your workspace profile'}
      subtitle="We ask this once for existing accounts so your seats, onboarding copy, and invites match how you work."
      seoPath="/setup-account"
      wide
    >
      <div className="space-y-5">
        <ErrorBox message={error} />
        {step === 1 ? (
          <>
            <AccountTypeSelectorCards
              value={accountType}
              onChange={(next) => {
                setTypeError('');
                setAccountType(next);
              }}
              error={typeError}
            />
            <div className="pt-4 border-t border-[#E5E7EB] flex justify-end">
              <Button rightIcon={<ArrowRight className="w-4 h-4" aria-hidden="true" />} onClick={handleContinue}>
                Continue
              </Button>
            </div>
          </>
        ) : (
          <>
            {accountType === 'solo' ? (
              <SoloDetailsFields
                value={soloDetails}
                onChange={(next) => {
                  setSoloErrors({});
                  setSoloDetails(next);
                }}
                errors={soloErrors}
              />
            ) : (
              <CompanyDetailsFields
                value={companyDetails}
                onChange={(next) => {
                  setCompanyErrors({});
                  setCompanyDetails(next);
                }}
                errors={companyErrors}
              />
            )}
            <div className="pt-4 border-t border-[#E5E7EB] flex items-center justify-between gap-3">
              <Button
                variant="secondary"
                leftIcon={<ArrowLeft className="w-4 h-4" aria-hidden="true" />}
                onClick={() => setStep(1)}
              >
                Back
              </Button>
              <Button loading={busy} onClick={() => void handleSave()}>
                Save &amp; Go to Dashboard
              </Button>
            </div>
          </>
        )}
      </div>
    </AuthCardShell>
  );
}

export function AuthScreenPage({ mode }: { mode: AuthMode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const {
    user,
    signInWithEmail,
    signInWithGoogle,
    sendReset,
    resendVerification,
    refreshUserVerification,
    acceptOrgInvite,
    logout,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [inviteId, setInviteId] = useState(searchParams.get('inviteId') ?? '');
  const [error, setError] = useState('');
  const errorBoxRef = useRef<HTMLDivElement | null>(null);
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const [lastVerifySentAt, setLastVerifySentAt] = useState<number | null>(null);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());

  const cooldownSec = getResendCooldownSeconds(lastVerifySentAt, nowTick, 60);

  useEffect(() => {
    if (mode !== 'verify' || cooldownSec <= 0) return;
    const id = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [mode, cooldownSec]);

  const fromPath = (location.state as { from?: string } | null)?.from || '/';

  if (mode === 'signup') {
    return <SignupWizardPage />;
  }

  const handleGoogle = async () => {
    setError('');
    setBusy(true);
    try {
      await signInWithGoogle();
      navigate(fromPath, { replace: true });
    } catch (err) {
      const msg = formatAuthError(err);
      if (msg) {
        setError(msg);
        errorBoxRef.current?.focus();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await signInWithEmail(email, password);
        navigate(fromPath, { replace: true });
        return;
      }
      if (mode === 'forgot') {
        await sendReset(email);
        setInfo(`Password reset link requested for ${email.trim()}. Check your inbox.`);
        return;
      }
      if (mode === 'invite') {
        const res = await acceptOrgInvite(inviteId.trim());
        setInfo(`Joined organization as ${res.role}.`);
        navigate('/', { replace: true });
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  if (mode === 'verify') {
    return (
      <AuthCardShell
        title="Verify your email address"
        subtitle="Email verification is strictly required before accessing any DigiManagePro workspace."
        seoPath="/verify-email"
      >
        <div className="space-y-4">
          <div className="rounded-lg bg-indigo-50/70 border border-indigo-200 p-3.5 text-xs text-[#312E81] flex items-start gap-2.5">
            <MailCheck className="w-4 h-4 text-[#4F46E5] shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              We sent a verification link to <strong>{user?.email ?? 'your email'}</strong>. Click the link, then refresh status below.
            </p>
          </div>
          <ErrorBox message={error} focusRef={errorBoxRef} />
          {info && (
            <p aria-live="polite" className="text-xs text-[#0F766E] bg-teal-50 border border-teal-200 rounded-lg px-3 py-2">{info}</p>
          )}
          <div className="space-y-2">
            <Button
              className="w-full min-h-[44px]"
              loading={busy}
              onClick={async () => {
                setError('');
                setInfo('');
                setBusy(true);
                try {
                  const verified = await refreshUserVerification();
                  if (verified) {
                    navigate('/onboarding', { replace: true });
                  } else {
                    setInfo('Email is not marked verified yet. Please click the link in your inbox first.');
                  }
                } catch (err) {
                  setError(formatAuthError(err));
                  errorBoxRef.current?.focus();
                } finally {
                  setBusy(false);
                }
              }}
            >
              I Have Verified My Email
            </Button>
            <Button
              variant="secondary"
              className="w-full min-h-[44px]"
              disabled={busy || cooldownSec > 0}
              onClick={async () => {
                setError('');
                setInfo('');
                try {
                  await resendVerification();
                  const sentAt = Date.now();
                  setLastVerifySentAt(sentAt);
                  setNowTick(sentAt);
                  setInfo('Verification email re-sent.');
                } catch (err) {
                  setError(formatAuthError(err));
                  errorBoxRef.current?.focus();
                }
              }}
            >
              {cooldownSec > 0 ? `Resend available in ${cooldownSec}s` : 'Resend Verification Email'}
            </Button>
            <Button
              variant="ghost"
              className="w-full min-h-[44px]"
              onClick={async () => {
                await logout();
                navigate('/login', { replace: true });
              }}
            >
              Sign out
            </Button>
          </div>
        </div>
      </AuthCardShell>
    );
  }

  if (mode === 'login') {
    return (
      <AuthCardShell
        title="Sign in to DigiManagePro"
        subtitle="Authenticate with Google or Email/Password. Protected workspace routes require a verified email."
        seoPath="/login"
      >
        <div className="space-y-4">
          <Button
            variant="secondary"
            className="w-full min-h-[44px]"
            loading={busy}
            leftIcon={<GoogleLogo className="w-4 h-4" />}
            onClick={() => void handleGoogle()}
          >
            Continue with Google
          </Button>
          <div className="relative text-center">
            <span className="text-[11px] text-[#64748B] bg-white px-2 relative z-10">or with email</span>
            <div className="absolute inset-x-0 top-1/2 border-t border-[#E5E7EB]" aria-hidden="true" />
          </div>
          <ErrorBox message={error} focusRef={errorBoxRef} />
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
            <Input
              label="Work Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              required
            />
            <PasswordInputField
              id="login-password"
              label="Password"
              value={password}
              onChange={setPassword}
              autoComplete="current-password"
              placeholder="Enter your password"
            />
            <div className="flex items-center justify-between text-xs">
              <Link to="/forgot-password" className="text-[#4F46E5] hover:underline">Forgot password?</Link>
              <Link to="/accept-invite" className="text-[#64748B] hover:text-[#0F172A]">Have an invite?</Link>
            </div>
            <Button type="submit" className="w-full min-h-[44px]" loading={busy}>Sign In</Button>
          </form>
          <div className="pt-2 border-t border-[#F1F5F9] text-center space-y-1.5 text-xs text-[#64748B]">
            <p>
              New here?{' '}
              <Link to="/signup?plan=free" className="text-[#4F46E5] font-medium hover:underline">
                Start free
              </Link>
            </p>
            <p>
              <Link to="/pricing" className="hover:text-[#0F172A] underline">
                View plans &amp; pricing
              </Link>
            </p>
          </div>
        </div>
      </AuthCardShell>
    );
  }

  if (mode === 'forgot') {
    return (
      <AuthCardShell
        title="Reset your password"
        subtitle="We will send a Firebase password reset link to your registered email."
        seoPath="/forgot-password"
      >
        {info ? (
          <div aria-live="polite" className="space-y-4 text-sm text-[#115E59] bg-teal-50 border border-teal-200 rounded-lg p-4">
            <p>{info}</p>
            <Link to="/login" className="inline-flex text-xs font-medium text-[#4F46E5] hover:underline">
              Return to sign in
            </Link>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <ErrorBox message={error} focusRef={errorBoxRef} />
            <Input
              label="Work Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              required
            />
            <Button type="submit" className="w-full min-h-[44px]" loading={busy}>
              Send Reset Link
            </Button>
            <div className="text-center">
              <Link to="/login" className="text-xs text-[#64748B] hover:text-[#0F172A]">Back to Sign In</Link>
            </div>
          </form>
        )}
      </AuthCardShell>
    );
  }

  return (
    <AuthCardShell
      title="Accept team invitation"
      subtitle="Single-use, expiring invitations are verified against your signed-in email before joining an organization."
      seoPath="/accept-invite"
    >
      <div className="space-y-4">
        <ErrorBox message={error} focusRef={errorBoxRef} />
        {info && (
          <div aria-live="polite" className="rounded-lg bg-teal-50 border border-teal-200 p-3 text-xs text-[#115E59] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{info}</span>
          </div>
        )}
        {inviteId.trim() && (
          <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-3.5 text-xs space-y-1">
            <p className="font-semibold text-[#0F172A]">Invitation preview</p>
            <p className="text-[#475569]">ID: <code className="font-mono text-[#0F172A]">{inviteId.trim()}</code></p>
            <p className="text-[#64748B]">
              {user
                ? `Signed in as ${user.email}. Role and expiration are verified when you accept.`
                : 'Sign in with the invited email address to validate and accept this invitation.'}
            </p>
          </div>
        )}
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <Input
            label="Invitation ID"
            value={inviteId}
            onChange={(e) => setInviteId(e.target.value)}
            placeholder="inv_..."
            required
          />
          {!user && (
            <p className="text-xs text-[#64748B]">
              You need to <Link to="/login" className="text-[#4F46E5] underline">sign in first</Link> with the invited email.
            </p>
          )}
          <Button type="submit" className="w-full min-h-[44px]" loading={busy} disabled={!user || !inviteId.trim()}>
            Accept &amp; Join Organization
          </Button>
          <p className="text-[11px] text-[#64748B]">
            If an invite shows invalid or expired, ask your workspace owner to send a fresh invitation from Team &amp; Roles.
          </p>
        </form>
      </div>
    </AuthCardShell>
  );
}

interface OnboardingInviteDraft {
  id: string;
  email: string;
  role: DemoRole;
}

interface OnboardingDraftState {
  step: number;
  agencyName: string;
  currency: 'INR' | 'USD' | 'EUR' | 'GBP';
  timezone: string;
  isDemoOrg: boolean;
  firstClientName: string;
  firstClientIndustry: string;
  firstClientCurrency: 'INR' | 'USD' | 'EUR' | 'GBP';
  firstClientTimezone: string;
  firstClientBudget: string;
  demoProviders: {
    googleAds: boolean;
    metaAds: boolean;
    ga4: boolean;
  };
  invites: OnboardingInviteDraft[];
}

const DEFAULT_ONBOARDING_DRAFT: OnboardingDraftState = {
  step: 0,
  agencyName: 'Acme Digital Agency',
  currency: 'INR',
  timezone: 'Asia/Kolkata',
  isDemoOrg: true,
  firstClientName: 'Kaveri Botanics',
  firstClientIndustry: 'D2C Skincare',
  firstClientCurrency: 'INR',
  firstClientTimezone: 'Asia/Kolkata',
  firstClientBudget: '450000',
  demoProviders: {
    googleAds: true,
    metaAds: true,
    ga4: true,
  },
  invites: [{ id: 'inv_draft_1', email: 'analyst@acmedigital.example', role: 'Analyst' }],
};

export function OnboardingWizardPage() {
  const navigate = useNavigate();
  const { createOrgForUser, organization, memberCount, user } = useAuth();
  const signupDraft = loadSignupDraftFromSession();
  const accountType: AccountType =
    organization?.accountType ?? signupDraft.accountType ?? 'company';
  const chosenPlan: PlanId =
    organization?.chosenPlan ?? signupDraft.chosenPlan ?? 'free';
  const isSolo = accountType === 'solo';
  const inviteGate = canInviteTeamMember({
    accountType,
    chosenPlan,
    currentMemberCount: memberCount,
  });

  const storageKey = `dmp_onboarding_draft_v1_${user?.uid ?? 'guest'}`;

  const [draft, setDraft] = useState<OnboardingDraftState>(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) {
        return {
          ...DEFAULT_ONBOARDING_DRAFT,
          agencyName:
            organization?.name ||
            (signupDraft.accountType === 'solo'
              ? `${signupDraft.soloDetails.fullName || 'My'}'s Workspace`
              : signupDraft.companyDetails.companyName || DEFAULT_ONBOARDING_DRAFT.agencyName),
          invites: isSolo ? [] : DEFAULT_ONBOARDING_DRAFT.invites,
        };
      }
      const parsed = JSON.parse(raw) as Partial<OnboardingDraftState>;
      return {
        ...DEFAULT_ONBOARDING_DRAFT,
        ...parsed,
        demoProviders: {
          ...DEFAULT_ONBOARDING_DRAFT.demoProviders,
          ...(parsed.demoProviders ?? {}),
        },
        invites: Array.isArray(parsed.invites) ? parsed.invites : DEFAULT_ONBOARDING_DRAFT.invites,
      };
    } catch {
      return DEFAULT_ONBOARDING_DRAFT;
    }
  });

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<DemoRole>('Campaign Manager');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Persist draft automatically on every change so refreshing resumes cleanly
  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(draft));
    } catch {
      // Ignore storage quota issues in demo preview
    }
  }, [draft, storageKey]);

  const updateDraft = (patch: Partial<OnboardingDraftState>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const steps = isSolo
    ? [
        { title: 'Workspace', description: 'Personal defaults' },
        { title: 'First Brand', description: 'Project & budget' },
        { title: 'Accounts (DEMO)', description: 'Mock adapters' },
        { title: 'Launch', description: 'Solo owner ready' },
      ]
    : [
        { title: 'Organization', description: 'Team & locale' },
        { title: 'First Client', description: 'Brand & budget' },
        { title: 'Accounts (DEMO)', description: 'Mock adapters' },
        { title: 'Invite Team', description: '10-role invites' },
      ];

  const handleAddInvite = () => {
    if (!inviteGate.allowed) return;
    const trimmed = inviteEmail.trim();
    if (!trimmed || !trimmed.includes('@')) return;
    updateDraft({
      invites: [
        ...draft.invites,
        { id: `inv_${Date.now()}`, email: trimmed, role: inviteRole },
      ],
    });
    setInviteEmail('');
  };

  const handleRemoveInvite = (id: string) => {
    updateDraft({ invites: draft.invites.filter((i) => i.id !== id) });
  };

  const handleResetDraft = () => {
    setDraft(DEFAULT_ONBOARDING_DRAFT);
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
  };

  const handleCreate = async () => {
    setError('');
    setBusy(true);
    try {
      if (user && !organization) {
        const companyPayload = signupDraft.accountType === 'company' ? signupDraft.companyDetails : undefined;
        const soloPayload = signupDraft.accountType === 'solo' ? signupDraft.soloDetails : undefined;
        await createOrgForUser({
          name: draft.agencyName.trim(),
          defaultCurrency: draft.currency,
          defaultTimezone: draft.timezone,
          accountType,
          ...(companyPayload ? { companyDetails: companyPayload } : {}),
          ...(soloPayload ? { soloDetails: soloPayload } : {}),
          chosenPlan,
          isDemo: draft.isDemoOrg,
        });
      }
      clearSignupDraftFromSession();
      try {
        window.localStorage.removeItem(storageKey);
      } catch {
        // ignore
      }
      navigate('/', { replace: true });
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const progressPct = getOnboardingPercentComplete(draft.step + 1, steps.length);

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-10 px-4">
      <Seo path="/onboarding" robots="noindex,nofollow" />
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/home" className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
            <span className="w-8 h-8 rounded-lg bg-[#4F46E5] text-white flex items-center justify-center text-sm">D</span>
            <span>DigiManagePro</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={isSolo ? 'neutral' : 'brand'}>
              {isSolo ? 'Solo workspace' : 'Company workspace'}
            </Badge>
            <Badge variant="brand">{progressPct}% complete · Auto-saved</Badge>
            <button
              type="button"
              onClick={() => navigate('/', { replace: true })}
              className="text-xs text-[#4F46E5] hover:underline font-medium cursor-pointer"
            >
              Skip for now
            </button>
            <button
              type="button"
              onClick={handleResetDraft}
              className="text-xs text-[#64748B] hover:text-[#0F172A] underline cursor-pointer"
            >
              Reset draft
            </button>
          </div>
        </div>

        <Stepper steps={steps} currentStep={draft.step} onStepClick={(idx) => updateDraft({ step: idx })} />

        <div className="dmp-card p-6 sm:p-8 space-y-6">
          <ErrorBox message={error} />

          {draft.step === 0 && (
            <div className="space-y-4">
              <h1 className="text-xl font-semibold text-[#0F172A]">
                {isSolo ? '1. Set up your solo workspace' : '1. Set up your company workspace'}
              </h1>
              <p className="text-xs text-[#64748B]">
                {isSolo ? (
                  <>
                    One streamlined workspace for your independent work — owner only. Starting plan:{' '}
                    <strong className="text-[#0F172A]">{getPlanConfig(chosenPlan).name}</strong>.
                  </>
                ) : user?.email ? (
                  <>
                    Signed in as <strong>{user.email}</strong>. Manage teams, clients, and member invitations from one workspace. Role <strong>Agency Owner</strong> is assigned server-side inside{' '}
                    <code>organizations/&#123;orgId&#125;/members/&#123;uid&#125;</code>.
                  </>
                ) : (
                  <>
                    Set up your company workspace for teams, clients, and inviting members — progress saves locally in DEMO mode.
                  </>
                )}
              </p>
              <Input
                label={isSolo ? 'Workspace Name' : 'Organization Name'}
                value={draft.agencyName}
                onChange={(e) => updateDraft({ agencyName: e.target.value })}
                required
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Default Currency"
                  value={draft.currency}
                  onChange={(e) => updateDraft({ currency: e.target.value as 'INR' | 'USD' | 'EUR' | 'GBP' })}
                  options={[
                    { value: 'INR', label: 'INR (₹)' },
                    { value: 'USD', label: 'USD ($)' },
                    { value: 'EUR', label: 'EUR (€)' },
                    { value: 'GBP', label: 'GBP (£)' },
                  ]}
                />
                <Select
                  label="Primary Timezone"
                  value={draft.timezone}
                  onChange={(e) => updateDraft({ timezone: e.target.value })}
                  options={[
                    { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST)' },
                    { value: 'UTC', label: 'UTC' },
                    { value: 'America/New_York', label: 'America/New_York (EST)' },
                    { value: 'Europe/London', label: 'Europe/London (GMT)' },
                    { value: 'Europe/Berlin', label: 'Europe/Berlin (CET)' },
                  ]}
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-[#334155] cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.isDemoOrg}
                  onChange={(e) => updateDraft({ isDemoOrg: e.target.checked })}
                  className="accent-[#4F46E5]"
                />
                <span>Mark this workspace as DEMO (keeps DEMO DATA banners visible)</span>
              </label>
            </div>
          )}

          {draft.step === 1 && (
            <div className="space-y-4">
              <h1 className="text-xl font-semibold text-[#0F172A]">
                {isSolo ? '2. Add your first brand or project' : '2. Add your first client brand'}
              </h1>
              <p className="text-xs text-[#64748B]">
                {isSolo
                  ? 'Keep campaigns, leads, and reports neatly separated by brand or business.'
                  : 'Every record in DigiManagePro is scoped to a specific client so teams only see assigned accounts.'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Client / Brand Name"
                  value={draft.firstClientName}
                  onChange={(e) => updateDraft({ firstClientName: e.target.value })}
                  placeholder="e.g., Kaveri Botanics"
                  required
                />
                <Input
                  label="Industry"
                  value={draft.firstClientIndustry}
                  onChange={(e) => updateDraft({ firstClientIndustry: e.target.value })}
                  placeholder="e.g., D2C Skincare"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Select
                  label="Client Currency"
                  value={draft.firstClientCurrency}
                  onChange={(e) => updateDraft({ firstClientCurrency: e.target.value as 'INR' | 'USD' | 'EUR' | 'GBP' })}
                  options={[
                    { value: 'INR', label: 'INR (₹)' },
                    { value: 'USD', label: 'USD ($)' },
                    { value: 'EUR', label: 'EUR (€)' },
                    { value: 'GBP', label: 'GBP (£)' },
                  ]}
                />
                <Select
                  label="Client Timezone"
                  value={draft.firstClientTimezone}
                  onChange={(e) => updateDraft({ firstClientTimezone: e.target.value })}
                  options={[
                    { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST)' },
                    { value: 'America/New_York', label: 'America/New_York' },
                    { value: 'Europe/London', label: 'Europe/London' },
                    { value: 'Europe/Berlin', label: 'Europe/Berlin' },
                    { value: 'UTC', label: 'UTC' },
                  ]}
                />
                <Input
                  label="Monthly Ad Budget"
                  type="number"
                  min={0}
                  value={draft.firstClientBudget}
                  onChange={(e) => updateDraft({ firstClientBudget: e.target.value })}
                />
              </div>
            </div>
          )}

          {draft.step === 2 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-xl font-semibold text-[#0F172A]">3. Connect ad &amp; analytics accounts (DEMO)</h1>
                <Badge variant="warning">Mock Adapters Only</Badge>
              </div>
              <p className="text-xs text-[#64748B]">
                Live provider OAuth is postponed. Select which DEMO adapters to preview for{' '}
                <strong>{draft.firstClientName || 'your first brand'}</strong> — zero API keys or live credentials are requested.
              </p>
              <div className="space-y-3">
                {[
                  {
                    key: 'googleAds' as const,
                    title: 'Google Ads (v26 · DEMO)',
                    subtitle: 'Explorer tier preview (no developer token post-9 Sep 2026). Read-only GAQL mock.',
                    badge: 'DEMO Ready',
                  },
                  {
                    key: 'metaAds' as const,
                    title: 'Meta Ads (v27.0 · DEMO)',
                    subtitle: 'Marked Limited access until Meta App Review passes. Mock Insights snapshots.',
                    badge: 'Limited access',
                  },
                  {
                    key: 'ga4' as const,
                    title: 'GA4 Data API (v1beta · DEMO)',
                    subtitle: 'Web sessions, engagement rate, and key events. Includes standard 24–48h lag.',
                    badge: 'DEMO Ready',
                  },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex items-start justify-between gap-3 p-4 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] cursor-pointer hover:border-[#4F46E5]"
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={draft.demoProviders[item.key]}
                        onChange={(e) =>
                          updateDraft({
                            demoProviders: {
                              ...draft.demoProviders,
                              [item.key]: e.target.checked,
                            },
                          })
                        }
                        className="mt-2.5 accent-[#4F46E5]"
                      />
                      <ProviderLogoTile
                        provider={item.key === 'googleAds' ? 'google_ads' : item.key === 'metaAds' ? 'meta_ads' : 'ga4'}
                        size="sm"
                      />
                      <div>
                        <p className="text-sm font-semibold text-[#0F172A]">{item.title}</p>
                        <p className="text-xs text-[#64748B] mt-0.5">{item.subtitle}</p>
                      </div>
                    </div>
                    <Badge variant={item.key === 'metaAds' ? 'warning' : 'neutral'}>{item.badge}</Badge>
                  </label>
                ))}
              </div>
            </div>
          )}

          {draft.step === 3 && (
            <div className="space-y-5">
              {!inviteGate.allowed ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h1 className="text-xl font-semibold text-[#0F172A]">4. Ready to launch your solo workspace</h1>
                    <Badge variant="neutral">Available on upgrade</Badge>
                  </div>
                  <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-4 flex items-start gap-3 text-xs text-[#334155]">
                    <Lock className="w-4 h-4 text-[#4F46E5] shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="space-y-1">
                      <p className="font-semibold text-[#0F172A]">Team invitations — available on upgrade</p>
                      <p className="leading-relaxed">{inviteGate.reason}</p>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="space-y-1">
                    <h1 className="text-xl font-semibold text-[#0F172A]">4. Invite your team (optional)</h1>
                    <p className="text-xs text-[#64748B]">
                      Invite teammates with any of the 10 RBAC roles and client-scoped access. Invitations are saved as DEMO drafts until backend email dispatch is enabled.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end">
                    <div className="flex-1">
                      <Input
                        label="Teammate Email"
                        type="email"
                        value={inviteEmail}
                        onChange={(e) => setInviteEmail(e.target.value)}
                        placeholder="name@agency.example"
                      />
                    </div>
                    <div className="sm:w-56">
                      <Select
                        label="Role"
                        value={inviteRole}
                        onChange={(e) => setInviteRole(e.target.value as DemoRole)}
                        options={ALL_ROLES.map((r) => ({ value: r, label: r }))}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      leftIcon={<Plus className="w-4 h-4" aria-hidden="true" />}
                      onClick={handleAddInvite}
                      disabled={!inviteEmail.trim().includes('@')}
                    >
                      Add
                    </Button>
                  </div>

                  {draft.invites.length > 0 && (
                    <div className="rounded-xl border border-[#E5E7EB] divide-y divide-[#F1F5F9]">
                      {draft.invites.map((inv) => (
                        <div key={inv.id} className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
                          <div className="min-w-0">
                            <p className="font-medium text-[#0F172A] truncate">{inv.email}</p>
                            <p className="text-[#64748B]">{inv.role} · DEMO draft</p>
                          </div>
                          <button
                            type="button"
                            aria-label={`Remove ${inv.email}`}
                            onClick={() => handleRemoveInvite(inv.id)}
                            className="p-1.5 rounded-md text-[#64748B] hover:text-[#DC2626] hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              <div className="rounded-xl bg-teal-50/70 border border-teal-200 p-4 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-xs text-[#134E4A] space-y-1">
                  <p className="font-semibold">Ready to launch {draft.agencyName}</p>
                  <p>
                    Mode: <strong>{isSolo ? 'Solo' : 'Company'}</strong> · Plan:{' '}
                    <strong>{getPlanConfig(chosenPlan).name}</strong> · Brand:{' '}
                    <strong>{draft.firstClientName || 'Skipped'}</strong> ({draft.firstClientCurrency})
                    {!isSolo && (
                      <>
                        {' '}
                        · Invites queued: <strong>{draft.invites.length}</strong>
                      </>
                    )}
                    .
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-[#E5E7EB] flex items-center justify-between gap-3">
            <Button
              variant="secondary"
              leftIcon={<ArrowLeft className="w-4 h-4" aria-hidden="true" />}
              onClick={() => (draft.step === 0 ? navigate('/home') : updateDraft({ step: draft.step - 1 }))}
            >
              {draft.step === 0 ? 'Public Site' : 'Back'}
            </Button>
            {draft.step < 3 ? (
              <Button
                rightIcon={<ArrowRight className="w-4 h-4" aria-hidden="true" />}
                onClick={() => updateDraft({ step: draft.step + 1 })}
                disabled={draft.step === 0 && draft.agencyName.trim().length < 2}
              >
                Next Step
              </Button>
            ) : (
              <Button
                loading={busy}
                disabled={draft.agencyName.trim().length < 2}
                onClick={() => void handleCreate()}
              >
                {organization ? 'Enter Workspace' : 'Create Workspace & Enter'}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
