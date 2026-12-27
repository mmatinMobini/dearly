import { ArrowLeft, RefreshCw, SearchX } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '@/shared/components/logo';
import { buttonVariants } from '@/shared/ui/button';
import { Spinner } from '@/shared/ui/spinner';

/** Full-screen message used when an editor route can’t find or load its page. */
export function EditorMessage({
  tone,
  title,
  children,
  onRetry,
  retrying,
  backTo = '/dashboard/birthdays',
  backLabel = 'Back to your birthdays',
}: {
  tone: 'not-found' | 'error';
  title: string;
  children: ReactNode;
  onRetry?: () => void;
  retrying?: boolean;
  backTo?: string;
  backLabel?: string;
}) {
  return (
    <div className="paper-gradient flex min-h-dvh flex-col items-center justify-center px-5 py-14 text-center">
      <Link
        to="/dashboard"
        aria-label="Dearly dashboard"
        className="rounded-[var(--d-radius-sm)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <Logo />
      </Link>

      <div className="mt-8 w-full max-w-md rounded-[var(--d-radius-2xl)] border border-border bg-surface px-6 py-9 shadow-card sm:px-9">
        <span
          className={
            tone === 'not-found'
              ? 'inline-flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary-hover'
              : 'inline-flex size-14 items-center justify-center rounded-full bg-warning-soft text-warning'
          }
        >
          {tone === 'not-found' ? (
            <SearchX className="size-6" aria-hidden="true" />
          ) : (
            <RefreshCw className="size-6" aria-hidden="true" />
          )}
        </span>
        <h1 className="mt-4 font-display text-3xl leading-tight text-foreground">{title}</h1>
        <div className="mt-3 space-y-2.5 text-sm leading-relaxed text-muted">{children}</div>
        <div className="mt-6 flex flex-col items-center gap-2">
          {onRetry ? (
            <button
              type="button"
              onClick={onRetry}
              disabled={retrying}
              className={buttonVariants({ size: 'lg', className: 'w-full' })}
            >
              {retrying ? <Spinner className="size-4" /> : <RefreshCw aria-hidden="true" />}
              {retrying ? 'Trying again…' : 'Try again'}
            </button>
          ) : null}
          <Link
            to={backTo}
            className={buttonVariants({
              variant: onRetry ? 'secondary' : 'primary',
              size: 'lg',
              className: 'w-full',
            })}
          >
            <ArrowLeft aria-hidden="true" />
            {backLabel}
          </Link>
        </div>
      </div>
    </div>
  );
}
