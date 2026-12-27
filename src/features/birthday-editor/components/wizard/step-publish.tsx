import {
  ArrowRight,
  CheckCircle2,
  CircleDashed,
  CircleX,
  ExternalLink,
  PartyPopper,
  Rocket,
  Undo2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { useStatusAction } from '@/features/birthdays/api/use-birthdays';
import { ShareLink } from '@/features/birthdays/components/share-link';
import { clampCandleCount } from '@/features/birthdays/model/defaults';
import { findSection, getImageAssets } from '@/features/birthdays/utils/page-helpers';
import { validateForPublish } from '@/features/birthday-editor/model/draft-validation';
import { cn } from '@/shared/lib/cn';
import { getErrorMessage } from '@/shared/lib/errors';
import { withBasePath } from '@/shared/lib/paths';
import { formatBirthdayWithYear } from '@/shared/utils/date';
import { pluralize } from '@/shared/utils/format';
import { Alert } from '@/shared/ui/alert';
import { Button, buttonVariants } from '@/shared/ui/button';
import { Spinner } from '@/shared/ui/spinner';
import { StepActions } from './wizard-shell';
import type { WizardStepProps } from './types';

type CheckState = 'done' | 'missing' | 'optional';

interface CheckItem {
  label: string;
  detail: string;
  state: CheckState;
}

function buildChecklist(page: WizardStepProps['page']): CheckItem[] {
  const visible = new Set(page.sections.filter((section) => section.visible).map((section) => section.type));
  const opening = findSection(page.sections, 'opening');
  const gift = findSection(page.sections, 'gift');
  const cake = findSection(page.sections, 'cake');
  const letter = findSection(page.sections, 'letter');
  const closing = findSection(page.sections, 'closing');
  const images = getImageAssets(page);
  const voice = page.settings.voiceMediaId
    ? page.media.find((asset) => asset.id === page.settings.voiceMediaId && asset.kind === 'audio')
    : undefined;
  const music = page.settings.musicMediaId
    ? page.media.find((asset) => asset.id === page.settings.musicMediaId && asset.kind === 'audio')
    : undefined;

  const openingReady = Boolean(opening?.config.title.trim() && opening?.config.message.trim());
  const giftReady = Boolean(gift?.config.revealMessage.trim());
  const letterReady = Boolean(letter?.config.body.trim());
  const closingReady = Boolean(closing?.config.title.trim());

  return [
    {
      label: 'Names & title',
      detail:
        page.title.trim().length >= 2 && page.recipientName.trim()
          ? `${page.title} · for ${page.recipientName}`
          : 'Add a title and who this is for',
      state: page.title.trim().length >= 2 && page.recipientName.trim() ? 'done' : 'missing',
    },
    {
      label: 'Birthday date',
      detail: page.birthdayDate ? formatBirthdayWithYear(page.birthdayDate) : 'Not set yet',
      state: page.birthdayDate ? 'done' : 'missing',
    },
    {
      label: 'Opening note',
      detail: !visible.has('opening')
        ? 'Hidden — the opening note needs to stay visible'
        : openingReady
          ? 'Headline and message ready'
          : 'Add a headline and a short message',
      state: visible.has('opening') && openingReady ? 'done' : 'missing',
    },
    {
      label: 'Envelope surprise',
      detail: !visible.has('gift') ? 'Hidden for now' : giftReady ? 'Message tucked inside' : 'Needs a message inside, or hide it',
      state: !visible.has('gift') ? 'optional' : giftReady ? 'done' : 'missing',
    },
    {
      label: 'Cake & candles',
      detail: visible.has('cake')
        ? `${clampCandleCount(cake?.config.candleCount ?? 5)} ${pluralize(clampCandleCount(cake?.config.candleCount ?? 5), 'candle')} ready to blow out`
        : 'Hidden for now',
      state: visible.has('cake') ? 'done' : 'optional',
    },
    {
      label: 'Photo gallery',
      detail:
        images.length > 0
          ? `${images.length} ${pluralize(images.length, 'photo')} in the scrapbook`
          : 'No photos yet — optional, but they make it personal',
      state: images.length > 0 ? 'done' : 'optional',
    },
    {
      label: 'Voice message',
      detail: voice ? `Attached · ${voice.fileName}` : 'Not added — optional',
      state: voice ? 'done' : 'optional',
    },
    {
      label: 'Background music',
      detail: music
        ? `Attached · ${page.settings.musicTitle?.trim() || music.fileName}`
        : 'Not added — optional',
      state: music ? 'done' : 'optional',
    },
    {
      label: 'Birthday letter',
      detail: !visible.has('letter') ? 'Hidden for now' : letterReady ? 'Written and ready' : 'Write your letter, or hide the section',
      state: !visible.has('letter') ? 'optional' : letterReady ? 'done' : 'missing',
    },
    {
      label: 'Closing moment',
      detail: !visible.has('closing')
        ? 'Hidden for now'
        : closingReady
          ? 'Closing words and replay button ready'
          : 'Add a headline, or hide the section',
      state: !visible.has('closing') ? 'optional' : closingReady ? 'done' : 'missing',
    },
  ];
}

const CHECK_ICON: Record<CheckState, typeof CheckCircle2> = {
  done: CheckCircle2,
  missing: CircleX,
  optional: CircleDashed,
};

const CHECK_TONE: Record<CheckState, string> = {
  done: 'text-sage',
  missing: 'text-danger',
  optional: 'text-subtle',
};

export function StepPublish({ ownerId, page, patchCached, onBack, canGoBack }: WizardStepProps) {
  const statusAction = useStatusAction(ownerId);
  const issues = validateForPublish(page);
  const ready = issues.length === 0;
  const published = page.status === 'published';
  const checklist = buildChecklist(page);

  const publish = async () => {
    try {
      const updated = await statusAction.mutateAsync({ id: page.id, action: 'publish' });
      patchCached(() => updated);
      toast.success('Published! Your private share link is ready.');
    } catch (error) {
      toast.error(getErrorMessage(error, 'We couldn’t publish this birthday. Please try again.'));
    }
  };

  const unpublish = async () => {
    try {
      const updated = await statusAction.mutateAsync({ id: page.id, action: 'unpublish' });
      patchCached(() => updated);
      toast.success('Moved back to drafts. The public link is paused.');
    } catch (error) {
      toast.error(getErrorMessage(error, 'We couldn’t unpublish this birthday. Please try again.'));
    }
  };

  if (published) {
    return (
      <div className="space-y-5">
        <section
          aria-labelledby="publish-live-heading"
          className="overflow-hidden rounded-[var(--d-radius-xl)] border border-border bg-surface shadow-card"
        >
          <div className="border-b border-border bg-sage-soft/50 px-5 py-8 text-center sm:px-8">
            <span className="inline-flex size-14 items-center justify-center rounded-full bg-surface text-sage shadow-xs">
              <PartyPopper className="size-6" aria-hidden="true" />
            </span>
            <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.18em] text-sage-foreground">Published</p>
            <h2 id="publish-live-heading" className="mt-1.5 font-display text-3xl leading-tight text-foreground">
              {page.recipientName}’s birthday is live.
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
              Copy the private link below and send it however feels right — a text, a DM, or tucked inside a
              card. Anyone with the link can open the experience.
            </p>
          </div>

          <div className="space-y-5 px-5 py-6 sm:px-8">
            <ShareLink shareToken={page.shareToken} />

            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
              <Link to={`/dashboard/birthdays/${page.id}/edit`} className={buttonVariants({ size: 'lg' })}>
                Continue in the studio
                <ArrowRight aria-hidden="true" />
              </Link>
              <a
                href={withBasePath(`/b/${page.shareToken}`)}
                target="_blank"
                rel="noreferrer"
                className={buttonVariants({ variant: 'secondary', size: 'lg' })}
              >
                <ExternalLink aria-hidden="true" />
                Open the live page
              </a>
              <Link to="/dashboard" className={buttonVariants({ variant: 'ghost', size: 'lg' })}>
                Back to dashboard
              </Link>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--d-radius-lg)] bg-surface-sunken px-4 py-3">
              <p className="text-xs leading-relaxed text-muted">
                Need to change something? Edit in the studio, or unpublish to pause the link immediately.
              </p>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void unpublish()}
                disabled={statusAction.isPending}
              >
                {statusAction.isPending ? <Spinner className="size-3.5" /> : <Undo2 aria-hidden="true" />}
                Unpublish
              </Button>
            </div>
          </div>
        </section>

        {canGoBack ? (
          <div className="rounded-[var(--d-radius-xl)] border border-border bg-surface px-5 shadow-card sm:px-7">
            <StepActions onBack={onBack} backLabel="Back to preview" hint="You can revisit this page any time.">
              <Link to="/dashboard/birthdays" className={buttonVariants({ variant: 'secondary', size: 'lg' })}>
                All birthdays
              </Link>
            </StepActions>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start">
        <section
          aria-labelledby="publish-checklist-heading"
          className="rounded-[var(--d-radius-xl)] border border-border bg-surface p-5 shadow-card sm:p-7"
        >
          <h2 id="publish-checklist-heading" className="font-display text-xl text-foreground">
            Readiness checklist
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            A quick look at what your recipient will find. Only the essentials are required — everything else is
            yours to shape.
          </p>

          <ul className="mt-5 divide-y divide-border">
            {checklist.map((item) => {
              const Icon = CHECK_ICON[item.state];
              return (
                <li key={item.label} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                  <Icon className={cn('mt-0.5 size-[1.1rem] shrink-0', CHECK_TONE[item.state])} aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground">{item.label}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted">{item.detail}</p>
                  </div>
                  <span className="sr-only">
                    {item.state === 'done' ? 'Ready' : item.state === 'missing' ? 'Needs attention' : 'Optional'}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        <aside className="space-y-4">
          {ready ? (
            <div className="rounded-[var(--d-radius-xl)] border border-border bg-surface p-5 shadow-card">
              <span className="inline-flex size-11 items-center justify-center rounded-full bg-primary-soft text-primary-hover">
                <Rocket className="size-5" aria-hidden="true" />
              </span>
              <h2 className="mt-3 font-display text-2xl leading-tight text-foreground">Ready when you are.</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Publishing creates a private link just for {page.recipientName}. You can keep editing and
                unpublish whenever you like.
              </p>
              <Button
                size="lg"
                className="mt-4 w-full"
                onClick={() => void publish()}
                disabled={statusAction.isPending}
              >
                {statusAction.isPending ? <Spinner className="size-4" /> : <Rocket aria-hidden="true" />}
                {statusAction.isPending ? 'Publishing…' : 'Publish birthday'}
              </Button>
              <p className="mt-2.5 text-center text-xs leading-relaxed text-muted">
                Only people with the link can open it.
              </p>
            </div>
          ) : (
            <div className="rounded-[var(--d-radius-xl)] border border-border bg-surface p-5 shadow-card">
              <h2 className="font-display text-2xl leading-tight text-foreground">Almost there</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Finish the few things below and the publish button will unlock. You can also hide sections you
                don’t want to use in the studio.
              </p>
              <Button size="lg" className="mt-4 w-full" disabled>
                <Rocket aria-hidden="true" />
                Publish birthday
              </Button>
            </div>
          )}

          {!ready ? (
            <Alert tone="warning" title="Before you publish">
              <ul className="list-disc space-y-1 pl-4">
                {issues.map((issue) => (
                  <li key={issue}>{issue}</li>
                ))}
              </ul>
            </Alert>
          ) : (
            <div className="rounded-[var(--d-radius-lg)] bg-surface-sunken px-4 py-3.5 text-xs leading-relaxed text-muted">
              <p className="font-semibold text-foreground">What publishing does</p>
              <p className="mt-1">
                The page becomes available at its private link. Drafts and unpublished pages stay locked to your
                account.
              </p>
            </div>
          )}
        </aside>
      </div>

      <div className="rounded-[var(--d-radius-xl)] border border-border bg-surface px-5 shadow-card sm:px-7">
        <StepActions
          onBack={canGoBack ? onBack : undefined}
          backLabel="Back to preview"
          hint="Need to tweak something? Go back — every step stays editable."
        >
          {ready ? (
            <Button size="lg" onClick={() => void publish()} disabled={statusAction.isPending}>
              {statusAction.isPending ? <Spinner className="size-4" /> : <Rocket aria-hidden="true" />}
              {statusAction.isPending ? 'Publishing…' : 'Publish birthday'}
            </Button>
          ) : (
            <Button size="lg" disabled>
              <Rocket aria-hidden="true" />
              Publish birthday
            </Button>
          )}
        </StepActions>
      </div>
    </div>
  );
}
