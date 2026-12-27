import { ArrowLeft, CalendarHeart, Link2Off, RefreshCw } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Logo } from '@/shared/components/logo';
import { useDocumentMeta } from '@/shared/hooks/use-document-meta';
import { buttonVariants } from '@/shared/ui/button';
import { Spinner } from '@/shared/ui/spinner';
import { isValidShareToken } from '@/shared/utils/share-token';
import { usePublicExperience } from '../api/use-public-experience';
import { PublicExperience } from '../components/public-experience';

function PublicLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="paper-gradient flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center"
    >
      <Logo />
      <div className="flex flex-col items-center gap-2.5">
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
          <Spinner className="size-4 text-primary" />
          Opening something special…
        </span>
        <span className="font-script text-2xl text-primary">one moment</span>
      </div>
    </div>
  );
}

function PublicMessage({
  tone,
  title,
  children,
  onRetry,
  retrying,
}: {
  tone: 'unavailable' | 'error';
  title: string;
  children: React.ReactNode;
  onRetry?: () => void;
  retrying?: boolean;
}) {
  return (
    <div className="paper-gradient flex min-h-dvh flex-col items-center justify-center px-5 py-14 text-center">
      <Link
        to="/"
        aria-label="Dearly home"
        className="rounded-[var(--d-radius-sm)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <Logo />
      </Link>

      <div className="mt-10 w-full max-w-md rounded-[var(--d-radius-2xl)] border border-border bg-surface/90 px-6 py-10 shadow-card backdrop-blur-sm sm:px-9">
        <span
          className={
            tone === 'unavailable'
              ? 'inline-flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary-hover'
              : 'inline-flex size-14 items-center justify-center rounded-full bg-warning-soft text-warning'
          }
        >
          {tone === 'unavailable' ? (
            <Link2Off className="size-6" aria-hidden="true" />
          ) : (
            <RefreshCw className="size-6" aria-hidden="true" />
          )}
        </span>
        <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.18em] text-primary">Dearly</p>
        <h1 className="mt-2.5 font-display text-3xl leading-[1.08] text-foreground sm:text-4xl">{title}</h1>
        <div className="mt-3.5 space-y-3 text-sm leading-relaxed text-muted">{children}</div>

        <div className="mt-7 flex flex-col items-center gap-2">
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
            to="/"
            className={buttonVariants({
              variant: onRetry ? 'secondary' : 'primary',
              size: 'lg',
              className: 'w-full',
            })}
          >
            <CalendarHeart aria-hidden="true" />
            Make a birthday with Dearly
          </Link>
        </div>
      </div>

      <p className="mt-6 flex items-center gap-1.5 text-xs text-muted">
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Already have an account?{' '}
        <Link to="/auth/sign-in" className="font-semibold text-foreground underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </div>
  );
}

export default function PublicBirthdayPage() {
  const { shareToken } = useParams<{ shareToken: string }>();
  const validToken = isValidShareToken(shareToken) ? shareToken : undefined;
  const query = usePublicExperience(validToken);
  const experience = query.data ?? null;

  useDocumentMeta({
    title: experience ? `${experience.page.title} · Dearly` : 'A birthday surprise · Dearly',
    description: experience
      ? `A birthday experience made with care for ${experience.page.recipientName}.`
      : 'A private birthday experience made with Dearly.',
    noindex: true,
  });

  if (validToken && query.isPending) return <PublicLoading />;

  if (query.isError) {
    return (
      <PublicMessage
        tone="error"
        title="We couldn’t open this just now."
        onRetry={() => void query.refetch()}
        retrying={query.isFetching}
      >
        <p>
          Something went wrong while loading this birthday experience. Check your connection and try again — the
          page itself is safe.
        </p>
      </PublicMessage>
    );
  }

  if (!experience) {
    return (
      <PublicMessage tone="unavailable" title="This celebration isn’t available.">
        <p>
          The link may be incomplete, or the birthday page may have been paused by whoever made it.
        </p>
        <p>
          If someone sent this to you, ask them to share the full link again — it only opens while the page is
          live.
        </p>
      </PublicMessage>
    );
  }

  return <PublicExperience experience={experience} mode="live" />;
}
