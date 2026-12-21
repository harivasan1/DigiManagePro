import type { PlanId } from '../../config/plans';

/* ============================================================================
 * Pricing "Which plan fits me?" helper
 * ============================================================================ */
export type TeamProfileChoice = 'solo' | 'small_agency' | 'larger_team';

export interface PlanRecommendation {
  planId: PlanId;
  title: string;
  reason: string;
}

export const TEAM_PROFILE_OPTIONS: Array<{ id: TeamProfileChoice; label: string; hint: string }> = [
  { id: 'solo', label: 'Solo', hint: '1 person, a few brands' },
  { id: 'small_agency', label: 'Small agency', hint: '4–12 clients, growing team' },
  { id: 'larger_team', label: 'Larger team', hint: '12+ clients, full branding' },
];

export function recommendPlanForProfile(choice: TeamProfileChoice): PlanRecommendation {
  if (choice === 'solo') {
    return {
      planId: 'free',
      title: 'Start with Free (15-day trial)',
      reason: 'Covers up to 3 clients and lets you test reporting, CRM, and workflows with no card required.',
    };
  }
  if (choice === 'small_agency') {
    return {
      planId: 'pro',
      title: 'Pro fits growing client rosters',
      reason: 'Supports up to 12 clients, 15 team seats, recurring report previews, and basic branding.',
    };
  }
  return {
    planId: 'promax',
    title: 'Pro Max fits larger multi-brand teams',
    reason: 'Supports up to 40 clients, 50 team seats, higher Copilot quotas, and full white-label branding.',
  };
}

/* ============================================================================
 * Contact form validation & honeypot check
 * ============================================================================ */
export interface ContactFormInput {
  name: string;
  email: string;
  company?: string;
  message: string;
  /** Hidden honeypot field — bots fill it, humans leave it blank. */
  website?: string;
}

export interface ContactFormErrors {
  name?: string;
  email?: string;
  message?: string;
}

export function validateContactForm(input: ContactFormInput): {
  isSpam: boolean;
  errors: ContactFormErrors;
  valid: boolean;
} {
  if (input.website && input.website.trim().length > 0) {
    return { isSpam: true, errors: {}, valid: false };
  }

  const errors: ContactFormErrors = {};
  if (input.name.trim().length < 2) {
    errors.name = 'Please enter your name (at least 2 characters).';
  }
  const email = input.email.trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (input.message.trim().length < 10) {
    errors.message = 'Please add a short message (at least 10 characters).';
  }

  return {
    isSpam: false,
    errors,
    valid: Object.keys(errors).length === 0,
  };
}

/* ============================================================================
 * FAQ Catalog & Search Filter
 * ============================================================================ */
export interface FaqCatalogItem {
  id: string;
  group: 'Trial and billing' | 'Data and privacy' | 'Integrations' | 'AI Copilot' | 'Account and roles';
  question: string;
  answer: string;
}

export const FAQ_GROUPS: FaqCatalogItem['group'][] = [
  'Trial and billing',
  'Data and privacy',
  'Integrations',
  'AI Copilot',
  'Account and roles',
];

export const FULL_FAQ_ITEMS: FaqCatalogItem[] = [
  {
    id: 'trial-how',
    group: 'Trial and billing',
    question: 'How does the 15-day free trial work?',
    answer:
      'Every new user starts with full workspace access for 15 days with no card required. You can test dashboards, Lead CRM, content calendar, approvals, and reporting using DEMO data.',
  },
  {
    id: 'trial-after',
    group: 'Trial and billing',
    question: 'What happens after the 15-day trial expires?',
    answer:
      'Your workspace moves to read-only mode until you select a paid plan in Billing. Existing data, settings, and report configurations remain intact.',
  },
  {
    id: 'billing-cancel',
    group: 'Trial and billing',
    question: 'How do cancellation and downgrades work?',
    answer:
      'You can cancel or schedule a downgrade inside Billing. Canceled plans retain access until the end of the current period, and downgrade warnings highlight any usage above the new limit.',
  },
  {
    id: 'billing-gst',
    group: 'Trial and billing',
    question: 'Are displayed prices final and inclusive of GST?',
    answer:
      'No. Prices shown on the Pricing page are placeholders for evaluation only. Applicable GST is added at checkout when live billing is enabled.',
  },
  {
    id: 'privacy-isolation',
    group: 'Data and privacy',
    question: 'Is each client workspace isolated from other accounts?',
    answer:
      'Yes. Every record carries organization and client scoping, and database rules verify membership before allowing reads or writes.',
  },
  {
    id: 'privacy-analytics',
    group: 'Data and privacy',
    question: 'Does the public website use advertising cookies?',
    answer:
      'No. The website uses cookie-free Vercel Web Analytics with a client-side sanitizer that strips query strings, tokens, emails, and workspace IDs before events are sent.',
  },
  {
    id: 'privacy-export',
    group: 'Data and privacy',
    question: 'Can we export or request deletion of workspace data?',
    answer:
      'Yes. Authorized users can export CSV report snapshots and submit data export or deletion requests through Settings → Privacy Center.',
  },
  {
    id: 'int-live',
    group: 'Integrations',
    question: 'Are Google Ads, Meta Ads, and GA4 connected live right now?',
    answer:
      'No. All connectors run on labeled DEMO adapters with live OAuth flags disabled. Live connections depend on each provider’s app review and approval.',
  },
  {
    id: 'int-clicks',
    group: 'Integrations',
    question: 'Why are ad clicks kept separate from GA4 sessions?',
    answer:
      'Ad platforms and GA4 measure user interactions differently, and GA4 carries a typical 24–48 hour processing lag. Keeping them separate avoids misleading totals.',
  },
  {
    id: 'ai-auto',
    group: 'AI Copilot',
    question: 'Does the AI Copilot edit campaigns or budgets automatically?',
    answer:
      'No. It runs in DEMO mode today with zero live LLM API calls. Any AI-generated recommendation shows evidence and caveats and requires human approval before taking effect.',
  },
  {
    id: 'ai-labels',
    group: 'AI Copilot',
    question: 'How is AI-generated content clearly marked?',
    answer:
      'Every summary or proposal drafted by the Copilot is visibly labeled AI-generated along with its date range, supporting metrics, caveats, and confidence context.',
  },
  {
    id: 'roles-cost',
    group: 'Account and roles',
    question: 'Can I hide ad spend and cost metrics from certain team roles?',
    answer:
      'Yes. The 10-role RBAC matrix separates cost visibility (costs:view). Roles without that permission, such as Analyst or Content Manager, do not receive cost fields.',
  },
  {
    id: 'roles-solo',
    group: 'Account and roles',
    question: 'Can a solo marketer switch to a company account later?',
    answer:
      'Yes. Solo accounts start as single-owner workspaces for minimal setup and can switch to a Company account later when inviting teammates is needed.',
  },
];

export function filterFaqItems(items: FaqCatalogItem[], query: string): FaqCatalogItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  return items.filter(
    (item) =>
      item.question.toLowerCase().includes(q) ||
      item.answer.toLowerCase().includes(q) ||
      item.group.toLowerCase().includes(q)
  );
}
