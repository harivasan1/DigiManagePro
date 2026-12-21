import { useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Mail } from 'lucide-react';
import { Seo } from '../components/Seo';
import { buildBreadcrumbJsonLd } from '../config/seo';
import { SITE_FLAGS } from '../config/siteFlags';
import { PublicShell } from '../components/marketing/PublicShell';
import { PublicPageHeader } from '../components/marketing/PublicPageHeader';
import { validateContactForm, type ContactFormErrors } from '../components/marketing/publicPagesData';

interface ContactSubmitReceipt {
  referenceId: string;
  emailDelivered: boolean;
}

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState(''); // Honeypot
  const [errors, setErrors] = useState<ContactFormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [receipt, setReceipt] = useState<ContactSubmitReceipt | null>(null);
  const [statusMessage, setStatusMessage] = useState('');

  const nameRef = useRef<HTMLInputElement | null>(null);
  const emailRef = useRef<HTMLInputElement | null>(null);
  const messageRef = useRef<HTMLTextAreaElement | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    const result = validateContactForm({ name, email, company, message, website });

    if (result.isSpam) {
      setSubmitted(true);
      setReceipt({ referenceId: 'RECEIVED', emailDelivered: false });
      setStatusMessage('Thank you. Your message has been received.');
      return;
    }

    setErrors(result.errors);
    if (!result.valid) {
      setStatusMessage('Please fix the highlighted fields before submitting.');
      if (result.errors.name) nameRef.current?.focus();
      else if (result.errors.email) emailRef.current?.focus();
      else if (result.errors.message) messageRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          company: company.trim(),
          message: message.trim(),
          website,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        referenceId?: string;
        emailDelivered?: boolean;
        error?: string;
      };
      if (!response.ok || !data.ok) {
        const errMsg =
          data.error ||
          (response.status === 404 || response.status === 405
            ? `Contact endpoint is unavailable right now. Please email ${SITE_FLAGS.SUPPORT_EMAIL} directly.`
            : 'Unable to send your message right now. Please try emailing us directly.');
        setSubmitError(errMsg);
        setStatusMessage(errMsg);
        return;
      }

      setSubmitted(true);
      setReceipt({
        referenceId: data.referenceId || 'CONFIRMED',
        emailDelivered: Boolean(data.emailDelivered),
      });
      setStatusMessage(`Message received. Reference ${data.referenceId || 'CONFIRMED'}.`);
    } catch {
      const errMsg = 'Network error while sending your message. Please check your connection or email us directly.';
      setSubmitError(errMsg);
      setStatusMessage(errMsg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicShell>
      <Seo
        path="/contact"
        jsonLd={[
          buildBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Contact', path: '/contact' },
          ]),
        ]}
      />

      <PublicPageHeader
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Contact' }]}
        eyebrow="Contact"
        title="Get in touch with the team"
        intro="Have questions about onboarding, pricing, or connecting your marketing accounts? Send us a message and our team will reply."
        relatedLinks={[
          { label: 'FAQ', to: '/faq' },
          { label: 'Privacy Policy (Draft)', to: '/privacy' },
          { label: 'View pricing', to: '/pricing' },
        ]}
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 rounded-2xl border border-[var(--dmp-border)] bg-[var(--dmp-surface)] p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-semibold text-[var(--dmp-text-heading)]">Send a message</h2>
          </div>

          <div aria-live="polite" className="sr-only">
            {statusMessage}
          </div>

          {submitted ? (
            <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-5 space-y-3 text-sm text-[#134E4A]">
              <p className="font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-[#0F766E] shrink-0" aria-hidden="true" />
                Message received
              </p>
              <p>
                Thanks{name.trim() ? `, ${name.trim()}` : ''}. Your inquiry has been received
                {receipt?.referenceId ? ` (Ref: ${receipt.referenceId})` : ''}. We will reply to{' '}
                <span className="font-medium">{email.trim()}</span> shortly.
              </p>
              {receipt && !receipt.emailDelivered && (
                <p className="text-xs text-[#115E59]">
                  Need an urgent response? You can also email{' '}
                  <a
                    href={`mailto:${SITE_FLAGS.SUPPORT_EMAIL}?subject=${encodeURIComponent(`Inquiry ${receipt.referenceId}`)}`}
                    className="font-medium underline"
                  >
                    {SITE_FLAGS.SUPPORT_EMAIL}
                  </a>{' '}
                  and quote your reference number.
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setReceipt(null);
                  setMessage('');
                  setErrors({});
                  setSubmitError('');
                }}
                className="min-h-[44px] px-4 rounded-lg border border-teal-300 bg-white text-[#115E59] text-xs font-medium hover:bg-teal-50 cursor-pointer"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
              {submitError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[#991B1B] flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" aria-hidden="true" />
                  <span>{submitError}</span>
                </div>
              )}

              {/* Honeypot field hidden from assistive tech and humans */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="contact-website">Leave this field empty</label>
                <input
                  id="contact-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="contact-name" className="block text-xs font-medium text-[var(--dmp-text-heading)]">
                  Name *
                </label>
                <input
                  ref={nameRef}
                  id="contact-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                  }}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'contact-name-error' : undefined}
                  className="w-full min-h-[44px] px-3.5 rounded-lg border border-[var(--dmp-border)] bg-[var(--dmp-bg)] text-sm text-[var(--dmp-text-heading)] focus-visible:outline-2 focus-visible:outline-[var(--dmp-primary)]"
                />
                {errors.name && (
                  <p id="contact-name-error" role="alert" className="text-xs text-[#DC2626]">
                    {errors.name}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="contact-email" className="block text-xs font-medium text-[var(--dmp-text-heading)]">
                  Work email *
                </label>
                <input
                  ref={emailRef}
                  id="contact-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                  }}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'contact-email-error' : undefined}
                  className="w-full min-h-[44px] px-3.5 rounded-lg border border-[var(--dmp-border)] bg-[var(--dmp-bg)] text-sm text-[var(--dmp-text-heading)] focus-visible:outline-2 focus-visible:outline-[var(--dmp-primary)]"
                />
                {errors.email && (
                  <p id="contact-email-error" role="alert" className="text-xs text-[#DC2626]">
                    {errors.email}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="contact-company" className="block text-xs font-medium text-[var(--dmp-text-heading)]">
                  Company (optional)
                </label>
                <input
                  id="contact-company"
                  type="text"
                  autoComplete="organization"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-lg border border-[var(--dmp-border)] bg-[var(--dmp-bg)] text-sm text-[var(--dmp-text-heading)] focus-visible:outline-2 focus-visible:outline-[var(--dmp-primary)]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="contact-message" className="block text-xs font-medium text-[var(--dmp-text-heading)]">
                  Message *
                </label>
                <textarea
                  ref={messageRef}
                  id="contact-message"
                  rows={4}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (errors.message) setErrors((prev) => ({ ...prev, message: undefined }));
                  }}
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? 'contact-message-error' : undefined}
                  placeholder="Tell us what you want to manage or check in DigiManagePro."
                  className="w-full px-3.5 py-3 rounded-lg border border-[var(--dmp-border)] bg-[var(--dmp-bg)] text-sm text-[var(--dmp-text-heading)] focus-visible:outline-2 focus-visible:outline-[var(--dmp-primary)]"
                />
                {errors.message && (
                  <p id="contact-message-error" role="alert" className="text-xs text-[#DC2626]">
                    {errors.message}
                  </p>
                )}
              </div>

              <p className="text-xs text-[var(--dmp-text-muted)] leading-relaxed">
                By submitting, you agree to us using these details solely to respond to your inquiry. See our{' '}
                <Link to="/privacy" className="text-[var(--dmp-primary-text)] hover:underline">
                  Privacy Policy
                </Link>
                .
              </p>

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto min-h-[44px] px-6 rounded-lg dmp-btn-gradient disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
              >
                {submitting ? 'Sending...' : 'Send message'}
              </button>
            </form>
          )}
        </div>

        <aside className="lg:col-span-5 space-y-4">
          <div className="rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-surface)] p-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--dmp-text-heading)]">
              <Mail className="w-4 h-4 text-[var(--dmp-primary-text)]" aria-hidden="true" />
              <span>Support details</span>
            </div>
            <p className="text-sm text-[var(--dmp-text-body)]">
              Email:{' '}
              <a
                href={`mailto:${SITE_FLAGS.SUPPORT_EMAIL}`}
                className="font-medium text-[var(--dmp-primary-text)] hover:underline"
              >
                {SITE_FLAGS.SUPPORT_EMAIL}
              </a>
            </p>
            <p className="text-xs text-[var(--dmp-text-muted)]">
              Response time: {SITE_FLAGS.RESPONSE_TIME}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-surface)] p-6 space-y-2 text-xs text-[var(--dmp-text-muted)]">
            <p className="font-semibold text-[var(--dmp-text-heading)]">Looking for quick answers?</p>
            <p>
              Check the <Link to="/faq" className="text-[var(--dmp-primary-text)] hover:underline">FAQ page</Link> for trial duration, connector setup, and role permissions.
            </p>
          </div>
        </aside>
      </div>
    </PublicShell>
  );
}
