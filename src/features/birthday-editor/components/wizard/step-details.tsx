import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, CalendarHeart } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { birthdayDetailsSchema, type BirthdayDetailsValues } from '@/features/birthdays/schemas/birthday-schemas';
import { LIMITS } from '@/shared/constants/app';
import { getErrorMessage } from '@/shared/lib/errors';
import { toDateInputValue } from '@/shared/utils/date';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';
import { Spinner } from '@/shared/ui/spinner';
import { StepActions } from './wizard-shell';
import type { WizardStepProps } from './types';

export function StepDetails({ page, save, onContinue, onBack, canGoBack }: WizardStepProps) {
  const [error, setError] = useState<string | null>(null);
  const today = toDateInputValue(new Date());
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<BirthdayDetailsValues>({
    resolver: zodResolver(birthdayDetailsSchema),
    defaultValues: {
      title: page.title,
      birthdayDate: page.birthdayDate ?? '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    try {
      await save((current) => ({
        ...current,
        title: values.title,
        birthdayDate: values.birthdayDate,
      }));
      toast.success('Details saved.');
      onContinue();
    } catch (cause) {
      setError(getErrorMessage(cause, 'We couldn’t save those details. Please try again.'));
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
          id="title"
          label="Celebration title"
          error={errors.title?.message}
          hint="Shown on your dashboard, in the browser tab, and on the invitation card."
        >
          <Input
            id="title"
            autoFocus
            autoComplete="off"
            placeholder={`${page.recipientName}’s birthday`}
            maxLength={LIMITS.titleMax}
            className="h-12 text-base"
            {...register('title')}
          />
        </Field>

        <Field
          id="birthdayDate"
          label="Their birthday"
          error={errors.birthdayDate?.message}
          hint="Used for reminders, countdowns, and the calendar. Only the month and day appear on the invitation."
        >
          <Input id="birthdayDate" type="date" max={today} min="1900-01-01" className="h-12 text-base" {...register('birthdayDate')} />
        </Field>

        <div className="flex items-start gap-3 rounded-[var(--d-radius-lg)] bg-gold-soft/60 px-4 py-3.5">
          <CalendarHeart className="mt-0.5 size-4 shrink-0 text-gold-foreground" aria-hidden="true" />
          <p className="text-sm leading-relaxed text-gold-foreground">
            Is their birthday today? You can publish and share the link right away — the experience works
            beautifully on any day, and the countdown will update on its own next year.
          </p>
        </div>
      </div>

      <StepActions onBack={canGoBack ? onBack : undefined} hint="Next: choose the look & feel.">
        <Button type="submit" size="lg" disabled={isSubmitting}>
          {isSubmitting ? <Spinner className="size-4" /> : null}
          Save &amp; continue
          {!isSubmitting ? <ArrowRight aria-hidden="true" /> : null}
        </Button>
      </StepActions>
    </form>
  );
}
