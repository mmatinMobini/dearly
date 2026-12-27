import { Home, RefreshCw, TriangleAlert } from 'lucide-react';
import { useEffect } from 'react';
import { isRouteErrorResponse, Link, useRouteError } from 'react-router-dom';
import { Logo } from '@/shared/components/logo';
import { buttonVariants } from '@/shared/ui/button';

/**
 * Route-level error screen for React Router's `errorElement`. Reports a friendly
 * message and recovery actions; raw error details are logged, never rendered.
 */
export function RouteErrorScreen() {
  const error = useRouteError();

  useEffect(() => {
    console.error('[dearly] Route error', error);
  }, [error]);

  const isChunkError =
    error instanceof Error && /dynamically imported module|Importing a module script failed|Loading chunk/i.test(error.message);
  const status = isRouteErrorResponse(error) ? error.status : null;

  return (
    <div className="paper-gradient flex min-h-dvh flex-col items-center justify-center px-5 py-16 text-center">
      <Link
        to="/"
        aria-label="Dearly home"
        className="rounded-[var(--d-radius-sm)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <Logo />
      </Link>

      <span className="mt-12 inline-flex size-14 items-center justify-center rounded-full bg-warning-soft text-warning">
        <TriangleAlert className="size-6" aria-hidden="true" />
      </span>
      <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.18em] text-primary">
        {status ? `Error ${status}` : 'Something went sideways'}
      </p>
      <h1 className="mt-3 max-w-xl font-display text-4xl leading-[1.05] text-foreground sm:text-5xl">
        {isChunkError ? 'A fresh version of Dearly is available.' : 'This page hit an unexpected snag.'}
      </h1>
      <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted">
        {isChunkError
          ? 'Reload to pick up the latest version. Your saved drafts and birthdays are safe.'
          : 'Your saved work is safe. Try again — if it keeps happening, head back to your dashboard and reopen the page.'}
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
        <button type="button" onClick={() => window.location.reload()} className={buttonVariants({ size: 'lg' })}>
          <RefreshCw aria-hidden="true" />
          Reload page
        </button>
        <Link to="/dashboard" className={buttonVariants({ variant: 'secondary', size: 'lg' })}>
          <Home aria-hidden="true" />
          Go to dashboard
        </Link>
      </div>
    </div>
  );
}
