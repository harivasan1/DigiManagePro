import { Link } from 'react-router-dom';
import { ArrowLeft, Layers } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import type { NavItemConfig } from '../types/app';
import {
  Badge,
  Breadcrumbs,
  Button,
  EmptyState,
  PageErrorState,
  PageLoadingState,
  PageStateBar,
  PartialDataBanner,
  PermissionDeniedState,
} from '../components/ui';

export function StepPlaceholderPage({ item }: { item: NavItemConfig }) {
  const { role, activeClient, currency, can, deniedReason, previewState, setPreviewState, pushToast } = useWorkspace();
  const hasAccess = can(item.requiredPermission);
  const effectiveState = !hasAccess ? 'denied' : previewState;

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Breadcrumbs items={[{ label: 'Overview', to: '/' }, { label: item.label }]} />
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl sm:text-[32px] leading-tight font-semibold tracking-tight text-[#0F172A]">
            {item.label}
          </h1>
          <Badge variant="neutral">Scheduled for Stage {item.stepNumber}</Badge>
          <Badge variant="brand">DEMO DATA</Badge>
        </div>
        <p className="text-sm text-[#64748B]">
          Scoped to {activeClient.name} ({currency} · {activeClient.timezone}).
        </p>
      </div>

      <PageStateBar value={previewState} onChange={setPreviewState} />

      {effectiveState === 'denied' && (
        <PermissionDeniedState
          title={`403 — Access restricted for ${role}`}
          description={
            !hasAccess && item.requiredPermission
              ? deniedReason(item.requiredPermission)
              : `Simulated 403 Permission Denied view for ${item.label}.`
          }
          onResetState={hasAccess ? () => setPreviewState('ready') : undefined}
        />
      )}

      {effectiveState === 'loading' && <PageLoadingState />}

      {effectiveState === 'error' && (
        <PageErrorState
          title={`Unable to load ${item.label}`}
          description="Simulated error state. No live provider accounts or APIs were called."
          onRetry={() => setPreviewState('ready')}
        />
      )}

      {(effectiveState === 'ready' || effectiveState === 'empty' || effectiveState === 'partial') && (
        <div className="space-y-4 dmp-animate-in">
          {effectiveState === 'partial' && (
            <PartialDataBanner
              sources={`${item.label} connector not connected yet (Stage ${item.stepNumber})`}
              onDismiss={() => setPreviewState('ready')}
            />
          )}

          <EmptyState
            icon={<Layers className="w-6 h-6" aria-hidden="true" />}
            title={effectiveState === 'empty' ? `No ${item.label.toLowerCase()} records yet` : `${item.stepTitle}`}
            description={
              effectiveState === 'empty'
                ? 'Empty state preview: this view will populate once Stage 3+ modules or real integrations are connected.'
                : `Stage 2 delivers the polished White Professional shell, 10-role permissions matrix, and error/offline/403/404 pages. Continue to Stage ${item.stepNumber} to build out this module.`
            }
            action={
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Link
                  to="/"
                  className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Review Overview</span>
                </Link>
                <Button
                  variant="secondary"
                  onClick={() =>
                    pushToast({
                      title: `${item.label} scheduled for Stage ${item.stepNumber}`,
                      description: 'All data remains strictly DEMO DATA.',
                      variant: 'info',
                    })
                  }
                >
                  Check Stage Status
                </Button>
              </div>
            }
          />
        </div>
      )}
    </div>
  );
}
