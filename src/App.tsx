import { lazy, Suspense } from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { BillingProvider } from './context/BillingContext';
import { WorkspaceProvider, useWorkspace } from './context/WorkspaceContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SITE_FLAGS } from './config/siteFlags';
import { HomeLandingPage } from './pages/HomeLandingPage';
import { AnalyticsTracker } from './components/AnalyticsTracker';
import { Breadcrumbs, EmptyState, PageLoadingState, PermissionDeniedState } from './components/ui';

// Lazy-load shell, auth, legal, public subpages, and workspace pages so Home stays light
const AppShell = lazy(() => import('./components/shell/AppShell').then((m) => ({ default: m.AppShell })));
const OverviewPage = lazy(() => import('./pages/OverviewPage').then((m) => ({ default: m.OverviewPage })));
const ClientsPage = lazy(() => import('./pages/ClientsPage').then((m) => ({ default: m.ClientsPage })));
const CampaignsPage = lazy(() => import('./pages/CampaignsPage').then((m) => ({ default: m.CampaignsPage })));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })));
const IntegrationsPage = lazy(() => import('./pages/IntegrationsPage').then((m) => ({ default: m.IntegrationsPage })));
const LeadsCrmPage = lazy(() => import('./pages/LeadsCrmPage').then((m) => ({ default: m.LeadsCrmPage })));
const ContentCalendarPage = lazy(() => import('./pages/ContentCalendarPage').then((m) => ({ default: m.ContentCalendarPage })));
const AiCopilotPage = lazy(() => import('./pages/AiCopilotPage').then((m) => ({ default: m.AiCopilotPage })));
const ApprovalsInboxPage = lazy(() => import('./pages/ApprovalsInboxPage').then((m) => ({ default: m.ApprovalsInboxPage })));
const AutomationPage = lazy(() => import('./pages/AutomationPage').then((m) => ({ default: m.AutomationPage })));
const ReportsLibraryPage = lazy(() => import('./pages/ReportsLibraryPage').then((m) => ({ default: m.ReportsLibraryPage })));
const BillingPage = lazy(() => import('./pages/BillingPage').then((m) => ({ default: m.BillingPage })));
const SettingsPrivacyPage = lazy(() => import('./pages/SettingsPrivacyPage').then((m) => ({ default: m.SettingsPrivacyPage })));
const MainAdminPage = lazy(() => import('./pages/MainAdminPage').then((m) => ({ default: m.MainAdminPage })));
const FeaturesPage = lazy(() => import('./pages/FeaturesPage').then((m) => ({ default: m.FeaturesPage })));
const PricingPage = lazy(() => import('./pages/PricingPage').then((m) => ({ default: m.PricingPage })));
const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const ContactPage = lazy(() => import('./pages/ContactPage').then((m) => ({ default: m.ContactPage })));
const FaqPage = lazy(() => import('./pages/FaqPage').then((m) => ({ default: m.FaqPage })));
const LegalPage = lazy(() => import('./pages/LegalPage').then((m) => ({ default: m.LegalPage })));
const PublicNotFoundPage = lazy(() =>
  import('./pages/ErrorPages').then((m) => ({ default: m.PublicNotFoundPage }))
);
const PublicForbiddenPage = lazy(() =>
  import('./pages/ErrorPages').then((m) => ({ default: m.PublicForbiddenPage }))
);
const MaintenancePage = lazy(() =>
  import('./pages/ErrorPages').then((m) => ({ default: m.MaintenancePage }))
);
const AuthScreenPage = lazy(() => import('./pages/AuthFlowPages').then((m) => ({ default: m.AuthScreenPage })));
const FirstLoginAccountSetupPage = lazy(() =>
  import('./pages/AuthFlowPages').then((m) => ({ default: m.FirstLoginAccountSetupPage }))
);
const OnboardingWizardPage = lazy(() =>
  import('./pages/AuthFlowPages').then((m) => ({ default: m.OnboardingWizardPage }))
);
const DesignSystemPage = lazy(() => import('./pages/DesignSystemPage').then((m) => ({ default: m.DesignSystemPage })));
const ModuleBlueprintPage = lazy(() => import('./pages/ModuleBlueprintPage').then((m) => ({ default: m.ModuleBlueprintPage })));
const TeamRolesPage = lazy(() => import('./pages/TeamRolesPage').then((m) => ({ default: m.TeamRolesPage })));
const OfflinePage = lazy(() => import('./pages/OfflinePage').then((m) => ({ default: m.OfflinePage })));

const WORKSPACE_PATH_PREFIXES = [
  '/clients',
  '/campaigns',
  '/analytics',
  '/integrations',
  '/leads',
  '/content',
  '/ai-copilot',
  '/approvals',
  '/automation',
  '/reports',
  '/billing',
  '/settings',
  '/design-system',
  '/modules',
  '/team-roles',
  '/admin',
];

function RouteFallback() {
  return (
    <div className="min-h-[60vh] bg-[var(--dmp-bg)] p-6 sm:p-10">
      <PageLoadingState />
    </div>
  );
}

function WorkspaceNotFoundPage() {
  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Overview', to: '/' }, { label: '404 Not Found' }]} />
      <EmptyState
        icon={<Compass className="w-6 h-6" aria-hidden="true" />}
        title="404 — Page not found"
        description="This route does not exist inside the DigiManagePro workspace shell."
        action={
          <Link
            to="/"
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Overview</span>
          </Link>
        }
      />
    </div>
  );
}

function WorkspaceForbiddenPage() {
  const { role } = useWorkspace();
  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Overview', to: '/' }, { label: '403 Permission Denied' }]} />
      <PermissionDeniedState
        title="403 — Permission Denied"
        description={`Your current role (${role}) is not authorized to access this resource. Permissions are strictly enforced by Firestore security rules.`}
      />
    </div>
  );
}

function RootEntry() {
  const { user, authReady, isEmailVerified } = useAuth();
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[var(--dmp-bg)] p-6 sm:p-10">
        <PageLoadingState />
      </div>
    );
  }
  if (!user) {
    return <HomeLandingPage />;
  }
  if (!isEmailVerified) {
    return (
      <ProtectedRoute>
        <Suspense fallback={<RouteFallback />}>
          <AppShell>
            <OverviewPage />
          </AppShell>
        </Suspense>
      </ProtectedRoute>
    );
  }
  return (
    <Suspense fallback={<RouteFallback />}>
      <AppShell>
        <OverviewPage />
      </AppShell>
    </Suspense>
  );
}

function CatchAllRoute() {
  const { user, authReady } = useAuth();
  const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';
  const isWorkspaceRoute = WORKSPACE_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (!authReady) {
    return <RouteFallback />;
  }

  // Known private workspace paths keep auth protection; unknown public URLs render branded noindex 404
  if (user || isWorkspaceRoute) {
    return (
      <ProtectedRoute>
        <AppShell>
          <Routes>
            <Route path="/" element={<OverviewPage />} />
            <Route path="/clients" element={<ClientsPage />} />
            <Route path="/clients/:clientId" element={<ClientsPage />} />
            <Route path="/campaigns" element={<CampaignsPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/integrations" element={<IntegrationsPage />} />
            <Route path="/leads" element={<LeadsCrmPage />} />
            <Route path="/content" element={<ContentCalendarPage />} />
            <Route path="/ai-copilot" element={<AiCopilotPage />} />
            <Route path="/approvals" element={<ApprovalsInboxPage />} />
            <Route path="/automation" element={<AutomationPage />} />
            <Route path="/reports" element={<ReportsLibraryPage />} />
            <Route path="/billing" element={<BillingPage />} />
            <Route path="/settings" element={<SettingsPrivacyPage />} />
            <Route path="/design-system" element={<DesignSystemPage />} />
            <Route path="/modules" element={<ModuleBlueprintPage />} />
            <Route path="/team-roles" element={<TeamRolesPage />} />
            <Route path="/admin" element={<MainAdminPage />} />
            <Route path="/403" element={<WorkspaceForbiddenPage />} />
            <Route path="*" element={<WorkspaceNotFoundPage />} />
          </Routes>
        </AppShell>
      </ProtectedRoute>
    );
  }

  return <PublicNotFoundPage />;
}

export default function App() {
  if (SITE_FLAGS.MAINTENANCE_MODE) {
    return (
      <ErrorBoundary>
        <BrowserRouter>
          <Suspense fallback={<RouteFallback />}>
            <MaintenancePage />
          </Suspense>
        </BrowserRouter>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <WorkspaceProvider>
            <BillingProvider>
              <Suspense fallback={<RouteFallback />}>
                <Routes>
                  {/* Public Website */}
                  <Route path="/" element={<RootEntry />} />
                  <Route path="/home" element={<HomeLandingPage />} />
                  <Route path="/features" element={<FeaturesPage />} />
                  <Route path="/pricing" element={<PricingPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/faq" element={<FaqPage />} />
                  <Route path="/privacy" element={<LegalPage doc="privacy" />} />
                  <Route path="/terms" element={<LegalPage doc="terms" />} />
                  <Route path="/refund-policy" element={<LegalPage doc="refund-policy" />} />
                  <Route path="/cookies" element={<LegalPage doc="cookies" />} />

                  {/* Branded Error & Status Pages (noindex) */}
                  <Route path="/offline" element={<OfflinePage />} />
                  <Route path="/403" element={<PublicForbiddenPage />} />
                  <Route path="/404" element={<PublicNotFoundPage />} />
                  <Route path="/maintenance" element={<MaintenancePage />} />

                  {/* Auth Flows (noindex) */}
                  <Route path="/login" element={<AuthScreenPage mode="login" />} />
                  <Route path="/signup" element={<AuthScreenPage mode="signup" />} />
                  <Route path="/forgot-password" element={<AuthScreenPage mode="forgot" />} />
                  <Route path="/verify-email" element={<AuthScreenPage mode="verify" />} />
                  <Route path="/accept-invite" element={<AuthScreenPage mode="invite" />} />
                  <Route
                    path="/setup-account"
                    element={
                      <ProtectedRoute>
                        <FirstLoginAccountSetupPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/onboarding"
                    element={
                      <ProtectedRoute>
                        <OnboardingWizardPage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Protected Workspace Shell or Branded Public 404 */}
                  <Route path="*" element={<CatchAllRoute />} />
                </Routes>
              </Suspense>
            </BillingProvider>
          </WorkspaceProvider>
        </AuthProvider>
      </BrowserRouter>
      <AnalyticsTracker />
    </ErrorBoundary>
  );
}
