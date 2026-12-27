import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Heart } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import type { BirthdayPageView } from '@/features/birthdays/model/types';
import { recipientStepSchema, type RecipientStepValues } from '@/features/birthdays/schemas/birthday-schemas';
import { getServices } from '@/infrastructure';
import { LIMITS, RELATIONSHIP_SUGGESTIONS } from '@/shared/constants/app';
import { getErrorMessage } from '@/shared/lib/errors';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';
import { Spinner } from '@/shared/ui/spinner';
import { StepActions } from './wizard-shell';

export interface StepRecipientProps {
  mode: 'create' | 'edit';
  ownerId: string;
  page?: BirthdayPageView | null;
  onCreate: (page: BirthdayPageView) => void;
  onSave?: (updater: (page: BirthdayPageView) => BirthdayPageView) => Promise<BirthdayPageView>;
  onContinue?: () => void;
}

export function StepRecipient({ mode, ownerId, page, onCreate, onSave, onContinue }: StepRecipientProps) {
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RecipientStepValues>({
    resolver: zodResolver(recipientStepSchema),
    defaultValues: {
      recipientName: page?.recipientName ?? '',
      relationship: page?.relationship ?? '',
    },
  });

  const name = watch('recipientName').trim();
  const relationship = watch('relationship').trim();

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    try {
      if (mode === 'create') {
        const created = await getServices().birthdays.createDraft(ownerId, {
          recipientName: values.recipientName,
          relationship: values.relationship || undefined,
        });
        toast.success(`Started a birthday for ${created.recipientName}.`);
        onCreate(created);
      } else if (onSave) {
        await onSave((current) => ({
          ...current,
          recipientName: values.recipientName,
          relationship: values.relationship || null,
        }));
        onContinue?.();
      }
    } catch (cause) {
      setError(getErrorMessage(cause, 'We couldn’t save that just now. Please try again.'));
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="rounded-[var(--d-radius-xl)] border border-border bg-surface p-5 shadow-card sm:p-7">
      {error ? (
        <Alert tone="danger" className="mb-5">
          {error}
        </Alert>
      ) : null}

      <div className="space-y-5">
        <Field
          id="recipientName"
          label="Their name or nickname"
          error={errors.recipientName?.message}
          hint="This shows up on the invitation cover and in the messages you write."
        >
          <Input
            id="recipientName"
            autoFocus
            autoComplete="off"
            placeholder="e.g. Maya, Mom, Captain"
            maxLength={LIMITS.recipientNameMax}
            className="h-12 text-base"
            {...register('recipientName')}
          />
        </Field>

        <Field
          id="relationship"
          label="Who are they to you?"
          optional
          error={errors.relationship?.message}
          hint="A word or two is plenty — it helps us suggest the right tone."
        >
          <Input
            id="relationship"
            autoComplete="off"
            list="relationship-suggestions"
            placeholder="Partner, best friend, Mom…"
            maxLength={LIMITS.relationshipMax}
            {...register('relationship')}
          />
          <datalist id="relationship-suggestions">
            {RELATIONSHIP_SUGGESTIONS.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
        </Field>

        {name ? (
          <div className="flex items-start gap-3 rounded-[var(--d-radius-lg)] bg-surface-sunken px-4 py-3.5">
            <Heart className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <p className="text-sm leading-relaxed text-muted">
              A birthday for <strong className="font-semibold text-foreground">{name}</strong>
              {relationship ? (
                <>
                  , your <strong className="font-semibold text-foreground">{relationship.toLowerCase()}</strong>
                </>
              ) : null}
              . We’ll weave their name into the opening note, letter, and a few other places — you can edit
              every word later.
            </p>
          </div>
        ) : null}
      </div>

      <StepActions
        hint={mode === 'create' ? 'Next: name the birthday and add their date.' : 'Next: details & date.'}
      >
        <Button type="submit" size="lg" disabled={isSubmitting}>
          {isSubmitting ? <Spinner className="size-4" /> : null}
          {mode === 'create' ? 'Start creating' : 'Save & continue'}
          {!isSubmitting ? <ArrowRight aria-hidden="true" /> : null}
        </Button>
      </StepActions>
    </form>
  );
}
