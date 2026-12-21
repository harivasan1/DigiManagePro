import { Link } from 'react-router-dom';
import { ArrowLeft, Compass, ShieldAlert, Wrench } from 'lucide-react';
import { Seo } from '../components/Seo';
import { SITE_FLAGS } from '../config/siteFlags';
import { PublicShell } from '../components/marketing/PublicShell';

function StatusCard({
  icon,
  code,
  title,
  description,
  note,
}: {
  icon: React.ReactNode;
  code: string;
  title: string;
  description: string;
  note?: string;
}) {
  return (
    <div className="max-w-xl mx-auto px-4 py-16 sm:py-24">
      <div className="rounded-2xl border border-[var(--dmp-border)] bg-[var(--dmp-surface)] p-8 sm:p-10 text-center space-y-5">
        <div className="w-12 h-12 rounded-xl border border-[var(--dmp-border)] bg-[var(--dmp-bg)] mx-auto flex items-center justify-center text-[var(--dmp-primary)]">
          {icon}
        </div>
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[var(--dmp-text-muted)] tabular-nums">{code}</p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[var(--dmp-text-heading)]">{title}</h1>
          <p className="text-sm text-[var(--dmp-text-body)] leading-relaxed">{description}</p>
          {note && <p className="text-xs text-[var(--dmp-text-muted)] pt-1">{note}</p>}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to="/home"
            className="min-h-[44px] px-5 rounded-lg bg-[var(--dmp-primary)] hover:bg-[var(--dmp-primary-hover)] text-white text-sm font-medium inline-flex items-center gap-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
          <Link
            to="/contact"
            className="min-h-[44px] px-4 rounded-lg border border-[var(--dmp-border)] bg-[var(--dmp-bg)] hover:bg-[var(--dmp-surface-muted)] text-[var(--dmp-text-heading)] text-sm font-medium inline-flex items-center transition-colors"
          >
            Report a problem
          </Link>
        </div>
      </div>
    </div>
  );
}

export function PublicNotFoundPage() {
  return (
    <PublicShell>
      <Seo path="/404" robots="noindex,nofollow" />
      <StatusCard
        icon={<Compass className="w-6 h-6" aria-hidden="true" />}
        code="404"
        title="Page not found"
        description="We couldn’t find the page you asked for. It may have moved, or the address may contain a typo."
      />
    </PublicShell>
  );
}

export function PublicForbiddenPage() {
  return (
    <PublicShell>
      <Seo path="/403" robots="noindex,nofollow" />
      <StatusCard
        icon={<ShieldAlert className="w-6 h-6" aria-hidden="true" />}
        code="403"
        title="Access denied"
        description="Your current account or role does not have permission to view this page. Sign in with an authorized account if needed."
      />
    </PublicShell>
  );
}

export function MaintenancePage() {
  return (
    <PublicShell>
      <Seo path="/maintenance" robots="noindex,nofollow" />
      <StatusCard
        icon={<Wrench className="w-6 h-6" aria-hidden="true" />}
        code={SITE_FLAGS.MAINTENANCE_MODE ? 'Maintenance Active' : 'Maintenance Preview'}
        title={SITE_FLAGS.MAINTENANCE_TITLE}
        description={SITE_FLAGS.MAINTENANCE_MESSAGE}
        note={SITE_FLAGS.MAINTENANCE_WINDOW_LABEL}
      />
    </PublicShell>
  );
}
