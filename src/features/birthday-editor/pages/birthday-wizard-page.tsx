import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, RefreshCw, SearchX } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useCurrentUser } from '@/features/authentication/api/use-auth';
import { RouteFallback } from '@/app/router/fallback';
import { useBirthdayDetail, useSyncPageCaches } from '@/features/birthdays/api/use-birthdays';
import type { BirthdayPageView } from '@/features/birthdays/model/types';
import { queryKeys } from '@/shared/constants/query-keys';
import { useDocumentMeta } from '@/shared/hooks/use-document-meta';
import { buttonVariants } from '@/shared/ui/button';
import { Spinner } from '@/shared/ui/spinner';
import { getServices } from '@/infrastructure';
import { clampStep } from '../model/wizard-steps';
import { StepDetails } from '../components/wizard/step-details';
import { StepMessage } from '../components/wizard/step-message';
import { StepMusic } from '../components/wizard/step-music';
import { StepPhotos } from '../components/wizard/step-photos';
import { StepPreview } from '../components/wizard/step-preview';
import { StepPublish } from '../components/wizard/step-publish';
import { StepRecipient } from '../components/wizard/step-recipient';
import { StepTheme } from '../components/wizard/step-theme';
import { StepVoice } from '../components/wizard/step-voice';
import { WizardShell } from '../components/wizard/wizard-shell';

function WizardMessage({
  tone,
  title,
  children,
  onRetry,
  retrying,
}: {
  tone: 'not-found' | 'error';
  title: string;
  children: React.ReactNode;
  onRetry?: () => void;
  retrying?: boolean;
}) {
  return (
    <div className="paper-gradient flex min-h-dvh flex-col items-center justify-center px-5 py-14 text-center">
      <Link
        to="/dashboard"
        aria-label="Dearly dashboard"
        className="rounded-[var(--d-radius-sm)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <span className="font-script text-3xl text-primary">Dearly</span>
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
            to="/dashboard/birthdays"
            className={buttonVariants({
              variant: onRetry ? 'secondary' : 'primary',
              size: 'lg',
              className: 'w-full',
            })}
          >
            <ArrowLeft aria-hidden="true" />
            Back to your birthdays
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function BirthdayWizardPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const step = clampStep(searchParams.get('step'));
  const fromStudio = searchParams.get('from') === 'studio';
  const user = useCurrentUser();
  const queryClient = useQueryClient();
  const syncCache = useSyncPageCaches(user.id);
  const detailQuery = useBirthdayDetail(user.id, id);

  const [page, setPageState] = useState<BirthdayPageView | null>(null);
  const pageRef = useRef<BirthdayPageView | null>(null);

  // Adopt server detail whenever the cache changes (initial load, our own patches, status transitions).
  useEffect(() => {
    if (detailQuery.data) {
      pageRef.current = detailQuery.data;
      setPageState(detailQuery.data);
    }
  }, [detailQuery.data]);

  useDocumentMeta({ title: page ? `${page.title} · Wizard — Dearly` : 'Birthday wizard — Dearly' });

  // Lists and activity reflect edits once the creator leaves the wizard.
  useEffect(
    () => () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.birthdays.list(user.id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.birthdays.activities(user.id) });
    },
    [queryClient, user.id],
  );

  const commitPage = useCallback(
    (next: BirthdayPageView) => {
      pageRef.current = next;
      setPageState(next);
      syncCache(next);
    },
    [syncCache],
  );

  /** Persist a page patch to the backend and refresh the cached detail. */
  const save = useCallback(
    async (updater: (current: BirthdayPageView) => BirthdayPageView): Promise<BirthdayPageView> => {
      const current = pageRef.current;
      if (!current) throw new Error('This birthday is still loading. Please try again in a moment.');
      const next = updater(current);
      const saved = await getServices().birthdays.saveDraft(user.id, next);
      commitPage(saved);
      return saved;
    },
    [commitPage, user.id],
  );

  /** Update the cached detail without persisting (media rows are already saved server-side). */
  const patchCached = useCallback(
    (updater: (current: BirthdayPageView) => BirthdayPageView) => {
      const current = pageRef.current;
      if (!current) return;
      commitPage(updater(current));
    },
    [commitPage],
  );

  const goToStep = useCallback(
    (next: number) => {
      const target = clampStep(next);
      setSearchParams((previous) => {
        const params = new URLSearchParams(previous);
        params.set('step', String(target));
        return params;
      });
      if (typeof window !== 'undefined') window.scrollTo({ top: 0 });
    },
    [setSearchParams],
  );

  if (detailQuery.isPending) {
    return <RouteFallback variant="full" label="Opening the wizard…" />;
  }

  if (detailQuery.isError) {
    return (
      <WizardMessage
        tone="error"
        title="We couldn’t open this birthday."
        onRetry={() => void detailQuery.refetch()}
        retrying={detailQuery.isFetching}
      >
        <p>
          Something got in the way while loading your draft. Your work is safe — check your connection and try
          again.
        </p>
      </WizardMessage>
    );
  }

  if (!page) {
    return (
      <WizardMessage tone="not-found" title="We couldn’t find that birthday.">
        <p>The link may be out of date, or the birthday may have been deleted from your workspace.</p>
      </WizardMessage>
    );
  }

  const onContinue = () => goToStep(step + 1);
  const onBack = () => goToStep(step - 1);
  const canGoBack = step > 1;

  const stepProps = {
    ownerId: user.id,
    page,
    save,
    patchCached,
    onContinue,
    onBack,
    canGoBack,
  };

  let content: React.ReactNode;
  switch (step) {
    case 1:
      content = (
        <StepRecipient
          key={`recipient-${page.id}`}
          mode="edit"
          ownerId={user.id}
          page={page}
          onCreate={() => undefined}
          onSave={save}
          onContinue={onContinue}
        />
      );
      break;
    case 2:
      content = <StepDetails key={`details-${page.id}`} {...stepProps} />;
      break;
    case 3:
      content = <StepTheme key={`theme-${page.id}`} {...stepProps} />;
      break;
    case 4:
      content = <StepPhotos {...stepProps} />;
      break;
    case 5:
      content = <StepVoice {...stepProps} />;
      break;
    case 6:
      content = <StepMusic {...stepProps} />;
      break;
    case 7:
      content = <StepMessage key={`message-${page.id}`} {...stepProps} />;
      break;
    case 8:
      content = <StepPreview {...stepProps} />;
      break;
    case 9:
    default:
      content = <StepPublish {...stepProps} />;
      break;
  }

  return (
    <WizardShell
      step={step}
      canNavigate
      onNavigateStep={goToStep}
      label={page.title}
      exitTo={fromStudio ? `/dashboard/birthdays/${page.id}/edit` : '/dashboard'}
      exitLabel={fromStudio ? 'Back to studio' : 'Exit to dashboard'}
    >
      {content}
    </WizardShell>
  );
}
