import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, RefreshCw, WifiOff } from 'lucide-react';
import { Seo } from '../components/Seo';
import { PublicShell } from '../components/marketing/PublicShell';

export function OfflinePage() {
  const [online, setOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    const onOnline = () => {
      setOnline(true);
      setStatusMessage('Connection restored. You can return to DigiManagePro.');
    };
    const onOffline = () => {
      setOnline(false);
      setStatusMessage('You are offline. Changes cannot be submitted until connectivity returns.');
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const handleRetry = () => {
    const nowOnline = navigator.onLine;
    setOnline(nowOnline);
    setStatusMessage(
      nowOnline
        ? 'Connection detected. Your browser reports online access.'
        : 'Still offline. Please check your network connection and try again.'
    );
  };

  return (
    <PublicShell>
      <Seo path="/offline" robots="noindex,nofollow" />
      <div className="max-w-xl mx-auto px-4 py-16 sm:py-24">
        <div className="rounded-2xl border border-[var(--dmp-border)] bg-[var(--dmp-surface)] p-8 sm:p-10 text-center space-y-5">
          <div className="w-12 h-12 rounded-xl border border-amber-200 bg-amber-50 mx-auto flex items-center justify-center text-[#D97706]">
            <WifiOff className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#92400E]">
              {online ? 'Connection preview' : 'Offline detected'}
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold text-[var(--dmp-text-heading)]">
              You&rsquo;re currently offline
            </h1>
            <p className="text-sm text-[var(--dmp-text-body)] leading-relaxed">
              DigiManagePro cannot refresh snapshots right now. No changes will be submitted while offline, and cached pages remain safe to view.
            </p>
          </div>
          {statusMessage && (
            <p aria-live="polite" className="text-xs font-medium text-[var(--dmp-accent-text)]">
              {statusMessage}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleRetry}
              className="min-h-[44px] px-5 rounded-lg bg-[var(--dmp-primary)] hover:bg-[var(--dmp-primary-hover)] text-white text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Retry connection</span>
            </button>
            <Link
              to="/home"
              className="min-h-[44px] px-4 rounded-lg border border-[var(--dmp-border)] bg-[var(--dmp-bg)] hover:bg-[var(--dmp-surface-muted)] text-[var(--dmp-text-heading)] text-sm font-medium inline-flex items-center gap-2 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to Home</span>
            </Link>
          </div>
        </div>
      </div>
    </PublicShell>
  );
}
