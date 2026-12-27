import { LoaderCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/features/authentication/store/auth-store';
import { Logo } from '@/shared/components/logo';
import { safeRedirectPath } from './redirect';

function FullPageLoader() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="paper-gradient flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center"
    >
      <Logo />
      <span className="inline-flex items-center gap-2 text-sm font-medium text-muted">
        <LoaderCircle className="size-4 animate-spin text-primary" aria-hidden="true" />
        Getting your workspace ready…
      </span>
    </div>
  );
}

/** Creator-only routes. Guests are sent to sign in with a return path. */
export function ProtectedRoute({ children }: { children?: ReactNode }) {
  const status = useAuthStore((state) => state.status);
  const location = useLocation();

  if (status === 'initializing') return <FullPageLoader />;
  if (status !== 'authenticated') {
    const redirect = `${location.pathname}${location.search}`;
    const params = new URLSearchParams();
    if (redirect && redirect !== '/') params.set('redirect', safeRedirectPath(redirect, '/dashboard'));
    const query = params.toString();
    return <Navigate to={query ? `/auth/sign-in?${query}` : '/auth/sign-in'} replace state={{ from: redirect }} />;
  }
  return children ? <>{children}</> : <Outlet />;
}

/** Sign-in / sign-up routes. Authenticated creators go straight to their workspace. */
export function GuestRoute({ children }: { children?: ReactNode }) {
  const status = useAuthStore((state) => state.status);
  if (status === 'initializing') return <FullPageLoader />;
  if (status === 'authenticated') {
    const params = new URLSearchParams(window.location.search);
    return <Navigate to={safeRedirectPath(params.get('redirect'))} replace />;
  }
  return children ? <>{children}</> : <Outlet />;
}
