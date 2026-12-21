import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '../../context/AuthContext';
import { PageLoadingState } from '../ui';

/**
 * Guards every workspace route:
 * 1. Waits for Firebase Auth readiness
 * 2. Redirects unauthenticated visitors to /login
 * 3. Requires verified email before entering a tenant workspace (/verify-email)
 */
export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, authReady, isEmailVerified, loadingOrg, needsAccountSetup } = useAuth();
  const location = useLocation();

  if (!authReady || (user && isEmailVerified && loadingOrg)) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] p-6 sm:p-10">
        <PageLoadingState />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  }

  if (!isEmailVerified) {
    return <Navigate to="/verify-email" replace />;
  }

  if (
    needsAccountSetup &&
    location.pathname !== '/setup-account' &&
    location.pathname !== '/onboarding'
  ) {
    return <Navigate to="/setup-account" replace />;
  }

  return <>{children}</>;
}
