import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Heart, Mail } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import type { BirthdaySection } from '@/features/birthdays/model/types';
import { findSection } from '@/features/birthdays/utils/page-helpers';
import { messageStepSchema, type MessageStepValues } from '@/features/birthdays/schemas/birthday-schemas';
import { getErrorMessage } from '@/shared/lib/errors';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';
import { Spinner } from '@/shared/ui/spinner';
import { Textarea } from '@/shared/ui/textarea';
import { StepActions } from './wizard-shell';
import type { WizardStepProps } from './types';

export function StepMessage({ page, save, onContinue, onBack, canGoBack }: WizardStepProps) {
  const [error, setError] = useState<string | null>(null);
  const opening = findSection(page.sections, 'opening');
  const letter = findSection(page.sections, 'letter');

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<MessageStepValues>({
    resolver: zodResolver(messageStepSchema),
    defaultValues: {
      eyebrow: opening?.config.eyebrow ?? '',
      openingTitle: opening?.config.title ?? '',
      openingMessage: opening?.config.message ?? '',
      letterSalutation: letter?.config.salutation ?? '',
      letterBody: letter?.config.body ?? '',
      letterSignoff: letter?.config.signoff ?? '',
    },
  });

  const values = watch();

  const onSubmit = handleSubmit(async (data) => {
    setError(null);
    try {
      await save((current) => ({
        ...current,
        sections: current.sections.map((section): BirthdaySection => {
          if (section.type === 'opening') {
            return {
              ...section,
              config: {
                ...section.config,
                eyebrow: data.eyebrow,
                title: data.openingTitle,
                message: data.openingMessage,
              },
            };
          }
          if (section.type === 'letter') {
            return {
              ...section,
              config: {
                ...section.config,
                salutation: data.letterSalutation,
                body: data.letterBody,
                signoff: data.letterSignoff,
              },
            };
          }
          return section;
        }),
      }));
      toast.success('Your words are saved.');
      onContinue();
    } catch (cause) {
      setError(getErrorMessage(cause, 'We couldn’t save your message. Please try again.'));
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      {error ? <Alert tone="danger">{error}</Alert> : null}

      <section
        aria-labelledby="opening-note-heading"
        className="rounded-[var(--d-radius-xl)] border border-border bg-surface p-5 shadow-card sm:p-7"
      >
        <div className="mb-5 flex items-start gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-[var(--d-radius-md)] bg-primary-soft text-primary-hover">
            <Heart className="size-[1.1rem]" aria-hidden="true" />
          </span>
          <div>
            <h2 id="opening-note-heading" className="font-display text-xl text-foreground">
              The opening note
            </h2>
            <p className="mt-0.5 text-sm leading-relaxed text-muted">
              The first words they read after the cover opens. Keep it warm and short — two or three sentences is
              lovely.
            </p>
          </div>
        </div>

        <div className="space-y-5">
          <Field
            id="eyebrow"
            label="Small heading above the title"
            optional
            error={errors.eyebrow?.message}
            hint="A short line like “A little something for you”."
          >
            <Input id="eyebrow" maxLength={80} autoComplete="off" {...register('eyebrow')} />
          </Field>

          <Field id="openingTitle" label="Headline" error={errors.openingTitle?.message}>
            <Input id="openingTitle" maxLength={120} autoComplete="off" {...register('openingTitle')} />
          </Field>

          <Field
            id="openingMessage"
            label="Opening message"
            error={errors.openingMessage?.message}
            hint={`${values.openingMessage?.length ?? 0} of 1200 characters`}
          >
            <Textarea id="openingMessage" rows={4} maxLength={1200} {...register('openingMessage')} />
          </Field>
        </div>
      </section>

      <section
        aria-labelledby="letter-heading"
        className="rounded-[var(--d-radius-xl)] border border-border bg-surface p-5 shadow-card sm:p-7"
      >
        <div className="mb-5 flex items-start gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-[var(--d-radius-md)] bg-gold-soft text-gold-foreground">
            <Mail className="size-[1.1rem]" aria-hidden="true" />
          </span>
          <div>
            <h2 id="letter-heading" className="font-display text-xl text-foreground">
              The letter
            </h2>
            <p className="mt-0.5 text-sm leading-relaxed text-muted">
              A longer note on stationery. Blank lines start new paragraphs. Take your time — this is the part
              they’ll come back to.
            </p>
          </div>
        </div>

        <div className="space-y-5">
          <Field id="letterSalutation" label="Salutation" optional error={errors.letterSalutation?.message}>
            <Input
              id="letterSalutation"
              maxLength={100}
              autoComplete="off"
              placeholder={`Dear ${page.recipientName},`}
              {...register('letterSalutation')}
            />
          </Field>

          <Field
            id="letterBody"
            label="Your letter"
            error={errors.letterBody?.message}
            hint={`${values.letterBody?.length ?? 0} of 5000 characters`}
          >
            <Textarea id="letterBody" rows={11} maxLength={5000} className="min-h-56" {...register('letterBody')} />
          </Field>

          <Field id="letterSignoff" label="Sign-off" optional error={errors.letterSignoff?.message}>
            <Input
              id="letterSignoff"
              maxLength={100}
              autoComplete="off"
              placeholder="With all my love,"
              {...register('letterSignoff')}
            />
          </Field>
        </div>
      </section>

      <div className="rounded-[var(--d-radius-xl)] border border-border bg-surface p-5 shadow-card sm:p-7 sm:py-5">
        <StepActions
          onBack={canGoBack ? onBack : undefined}
          hint="The envelope message and closing words can be edited in the studio."
        >
          <Button type="submit" size="lg" disabled={isSubmitting}>
            {isSubmitting ? <Spinner className="size-4" /> : null}
            Save &amp; continue
            {!isSubmitting ? <ArrowRight aria-hidden="true" /> : null}
          </Button>
        </StepActions>
      </div>
    </form>
  );
}
