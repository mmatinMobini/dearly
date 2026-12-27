import { ArrowLeft, Compass, LayoutDashboard } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/features/authentication/store/auth-store';
import { Logo } from '@/shared/components/logo';
import { useDocumentMeta } from '@/shared/hooks/use-document-meta';
import { buttonVariants } from '@/shared/ui/button';

/** Branded 404 for unknown routes. Never reveals whether a share link existed. */
export default function NotFoundPage() {
  useDocumentMeta({ title: 'Page not found — Dearly', noindex: true });
  const isAuthenticated = useAuthStore((state) => state.status === 'authenticated');
  const location = useLocation();

  return (
    <div className="paper-gradient flex min-h-dvh flex-col items-center justify-center px-5 py-16 text-center">
      <Link
        to="/"
        aria-label="Dearly home"
        className="rounded-[var(--d-radius-sm)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <Logo />
      </Link>

      <span className="mt-12 inline-flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary-hover">
        <Compass className="size-6" aria-hidden="true" />
      </span>
      <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.18em] text-primary">404 · Off the map</p>
      <h1 className="mt-3 max-w-xl font-display text-4xl leading-[1.05] text-foreground sm:text-5xl">
        We couldn’t find that page.
      </h1>
      <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted">
        The link may be mistyped, or the page may have been moved or unpublished. If someone sent you a birthday
        link, double-check it with them — and know it only opens while the page is live.
      </p>
      {location.pathname.startsWith('/b/') ? (
        <p className="mt-3 max-w-md rounded-[var(--d-radius-md)] bg-surface-sunken px-4 py-3 text-sm leading-relaxed text-muted">
          Tip: birth-day links are long and easy to cut off when forwarded. Ask for the full link again.
        </p>
      ) : null}

      <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
        <Link to="/" className={buttonVariants({ size: 'lg' })}>
          <ArrowLeft aria-hidden="true" />
          Back to Dearly
        </Link>
        {isAuthenticated ? (
          <Link to="/dashboard" className={buttonVariants({ variant: 'secondary', size: 'lg' })}>
            <LayoutDashboard aria-hidden="true" />
            Go to dashboard
          </Link>
        ) : (
          <Link to="/auth/sign-in" className={buttonVariants({ variant: 'secondary', size: 'lg' })}>
            Sign in
          </Link>
        )}
      </div>
    </div>
  );
}
