import { lazy, Suspense, type ComponentType } from 'react';
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom';
import AuthLayout from '@/app/layouts/auth-layout';
import DashboardLayout from '@/app/layouts/dashboard-layout';
import RootLayout from '@/app/layouts/root-layout';
import NotFoundPage from '@/app/pages/not-found-page';
import { GuestRoute, ProtectedRoute } from '@/app/router/guards';
import { RouteErrorScreen } from '@/app/router/route-error';
import { RouteFallback } from '@/app/router/fallback';
import { getRouterBasename } from '@/shared/lib/paths';
import SignInPage from '@/features/authentication/pages/sign-in-page';
import SignUpPage from '@/features/authentication/pages/sign-up-page';
import ForgotPasswordPage from '@/features/authentication/pages/forgot-password-page';
import ResetPasswordPage from '@/features/authentication/pages/reset-password-page';
import OverviewPage from '@/features/dashboard/pages/overview-page';

function lazyPage(loader: () => Promise<{ default: ComponentType }>, variant: 'page' | 'full' = 'page', label?: string) {
  const Component = lazy(loader);
  return (
    <Suspense fallback={<RouteFallback variant={variant} label={label} />}>
      <Component />
    </Suspense>
  );
}

const LandingPage = lazy(() => import('@/features/landing/pages/landing-page'));

export const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    errorElement: <RouteErrorScreen />,
    children: [
      {
        index: true,
        element: (
          <Suspense fallback={<RouteFallback variant="full" label="Welcome to Dearly…" />}>
            <LandingPage />
          </Suspense>
        ),
      },
      {
        path: 'auth',
        element: (
          <GuestRoute>
            <AuthLayout />
          </GuestRoute>
        ),
        children: [
          { index: true, element: <Navigate to="/auth/sign-in" replace /> },
          { path: 'sign-in', element: <SignInPage /> },
          { path: 'sign-up', element: <SignUpPage /> },
          { path: 'forgot-password', element: <ForgotPasswordPage /> },
          { path: 'reset-password', element: <ResetPasswordPage /> },
        ],
      },
      {
        path: 'dashboard',
        element: (
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        ),
        children: [
          { index: true, element: <OverviewPage /> },
          { path: 'birthdays', element: lazyPage(() => import('@/features/dashboard/pages/birthdays-page')) },
          { path: 'calendar', element: lazyPage(() => import('@/features/birthday-calendar/pages/calendar-page')) },
          { path: 'library', element: lazyPage(() => import('@/features/media-library/pages/library-page')) },
          { path: 'settings', element: lazyPage(() => import('@/features/dashboard/pages/settings-page')) },
        ],
      },
      {
        path: 'dashboard/birthdays/new',
        element: (
          <ProtectedRoute>
            {lazyPage(() => import('@/features/birthday-editor/pages/new-birthday-page'), 'full', 'Opening the wizard…')}
          </ProtectedRoute>
        ),
      },
      {
        path: 'dashboard/birthdays/:id/wizard',
        element: (
          <ProtectedRoute>
            {lazyPage(() => import('@/features/birthday-editor/pages/birthday-wizard-page'), 'full', 'Opening the wizard…')}
          </ProtectedRoute>
        ),
      },
      {
        path: 'dashboard/birthdays/:id/edit',
        element: (
          <ProtectedRoute>
            {lazyPage(() => import('@/features/birthday-editor/pages/studio-page'), 'full', 'Opening the studio…')}
          </ProtectedRoute>
        ),
      },
      {
        path: 'dashboard/birthdays/:id/preview',
        element: (
          <ProtectedRoute>
            {lazyPage(() => import('@/features/birthday-editor/pages/preview-page'), 'full', 'Preparing your preview…')}
          </ProtectedRoute>
        ),
      },
      {
        path: 'demo',
        element: lazyPage(
          () => import('@/features/authentication/pages/demo-entry-page'),
          'full',
          'Setting up the live demo…',
        ),
      },
      {
        path: 'b/:shareToken',
        element: lazyPage(
          () => import('@/features/public-experience/pages/public-birthday-page'),
          'full',
          'Opening something special…',
        ),
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

export function createAppRouter() {
  // Keep routing base-aware so GitHub Pages project sites (/<repo>/) work.
  return createBrowserRouter(routes, { basename: getRouterBasename() });
}
