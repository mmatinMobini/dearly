import { ArrowRight, FlaskConical, RotateCw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useSignInDemo } from '@/features/authentication/api/use-auth';
import { useAuthStore } from '@/features/authentication/store/auth-store';
import { isDemoMode } from '@/infrastructure';
import { Logo } from '@/shared/components/logo';
import { DEMO_EMAIL } from '@/shared/constants/app';
import { useDocumentMeta } from '@/shared/hooks/use-document-meta';
import { getErrorMessage } from '@/shared/lib/errors';
import { Alert } from '@/shared/ui/alert';
import { Button, buttonVariants } from '@/shared/ui/button';
import { Spinner } from '@/shared/ui/spinner';

/** Only allow same-app destinations; never bounce back to /demo or the auth screens. */
function demoDestination(value: string | null): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return '/dashboard';
  if (value === '/' || value.startsWith('/demo') || value.startsWith('/auth')) return '/dashboard';
  return value;
}

function DemoBadge({ label = 'Live demo' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[color:color-mix(in_srgb,var(--gold)_35%,transparent)] bg-gold-soft px-2.5 py-1 text-[11px] font-bold uppercase leading-none tracking-[0.08em] text-gold-foreground">
      <FlaskConical className="size-3" aria-hidden="true" />
      {label}
    </span>
  );
}

/**
 * One-click entry into the seeded demo workspace, linked from the landing page
 * as "Try the live demo". In demo mode it signs in the demo account (seeding
 * the sample pages on first use) and forwards to the dashboard. When Supabase
 * is configured the demo workspace does not exist, so a short explanation and
 * account links are shown instead.
 */
export default function DemoEntryPage() {
  useDocumentMeta({
    title: 'Live demo — Dearly',
    description:
      'Step into a sample Dearly workspace with four birthday pages, photos, voice notes, and music — no account needed.',
  });

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const status = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);
  const { mutateAsync: signInDemo, isPending } = useSignInDemo();
  const [error, setError] = useState<string | null>(null);
  const startedRef = useRef(false);
  const target = demoDestination(searchParams.get('redirect'));

  const launch = useCallback(async () => {
    setError(null);
    try {
      await signInDemo();
      navigate(target, { replace: true });
    } catch (cause) {
      setError(getErrorMessage(cause, 'We couldn’t open the demo workspace. Please try again.'));
    }
  }, [navigate, signInDemo, target]);

  useEffect(() => {
    if (!isDemoMode || startedRef.current) return;
    if (status === 'initializing') return;
    startedRef.current = true;
    if (status === 'authenticated' && user?.email === DEMO_EMAIL) {
      navigate(target, { replace: true });
      return;
    }
    void launch();
  }, [launch, navigate, status, target, user?.email]);

  return (
    <main className="paper-gradient relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-4 py-10 sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-1/5 size-80 rounded-full bg-[radial-gradient(circle,rgba(226,146,104,0.32),transparent_65%)] blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-1/6 size-96 rounded-full bg-[radial-gradient(circle,rgba(244,199,106,0.38),transparent_65%)] blur-2xl"
      />

      <div className="relative w-full max-w-[30rem]">
        <div className="flex justify-center">
          <Link
            to="/"
            aria-label="Dearly home"
            className="rounded-[var(--d-radius-sm)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Logo />
          </Link>
        </div>

        <section
          aria-labelledby="demo-heading"
          className="mt-8 rounded-[var(--d-radius-xl)] border border-border bg-surface/95 p-7 shadow-float backdrop-blur-sm sm:p-9"
        >
          {!isDemoMode ? (
            <div className="text-center">
              <DemoBadge label="Demo workspace" />
              <h1
                id="demo-heading"
                className="mt-4 font-display text-[2rem] leading-[1.1] text-foreground"
              >
                The live demo isn’t switched on here.
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                This copy of Dearly is connected to Supabase, so accounts are real and pages are private.
                Create an account to try it for real — or run Dearly without Supabase keys to explore the
                built-in demo workspace.
              </p>
              <div className="mt-6 flex flex-col gap-2.5">
                <Link to="/auth/sign-up" className={buttonVariants({ size: 'lg', className: 'w-full' })}>
                  Create an account
                  <ArrowRight aria-hidden="true" />
                </Link>
                <Link
                  to="/auth/sign-in"
                  className={buttonVariants({ variant: 'secondary', size: 'lg', className: 'w-full' })}
                >
                  Sign in instead
                </Link>
              </div>
            </div>
          ) : error ? (
            <div>
              <div className="flex justify-center">
                <DemoBadge />
              </div>
              <h1
                id="demo-heading"
                className="mt-4 text-center font-display text-[2rem] leading-[1.1] text-foreground"
              >
                We couldn’t open the demo just now.
              </h1>
              <Alert tone="danger" className="mt-5">
                {error}
              </Alert>
              <div className="mt-6 flex flex-col gap-2.5">
                <Button size="lg" className="w-full" onClick={() => void launch()} disabled={isPending}>
                  {isPending ? <Spinner className="size-4" /> : <RotateCw aria-hidden="true" />}
                  Try again
                </Button>
                <Link
                  to="/auth/sign-in"
                  className={buttonVariants({ variant: 'secondary', size: 'lg', className: 'w-full' })}
                >
                  Go to sign in
                </Link>
              </div>
              <p className="mt-5 text-center text-xs leading-relaxed text-subtle">
                Tip: private browsing or blocked site storage can stop the demo from saving.{' '}
                <Link to="/" className="font-semibold text-muted underline-offset-4 hover:underline">
                  Back to home
                </Link>
              </p>
            </div>
          ) : (
            <div className="text-center" role="status" aria-live="polite">
              <div className="flex justify-center">
                <DemoBadge />
              </div>
              <div className="mx-auto mt-5 flex size-16 items-center justify-center rounded-full border border-primary/20 bg-primary-soft text-primary">
                <Spinner className="size-7" />
              </div>
              <h1
                id="demo-heading"
                className="mt-5 font-display text-[2rem] leading-[1.1] text-foreground"
              >
                Setting up your demo workspace…
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Four sample birthdays are on their way — complete with photos, voice notes, and music.
                Everything is created inside this browser, and only you can see it.
              </p>
              <p className="mt-4 text-xs leading-relaxed text-subtle">
                The first visit takes a few seconds while the sample photos and audio are generated. No
                account needed.
              </p>
            </div>
          )}
        </section>

        {isDemoMode && !error ? (
          <p className="mt-5 text-center text-xs text-subtle">
            Prefer to start fresh?{' '}
            <Link to="/auth/sign-up" className="font-semibold text-muted underline-offset-4 hover:underline">
              Create your own account
            </Link>{' '}
            — in demo mode it stays in this browser.
          </p>
        ) : null}
      </div>
    </main>
  );
}
