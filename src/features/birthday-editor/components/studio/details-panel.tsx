import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarHeart, Save, Sparkles } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { ShareLink } from '@/features/birthdays/components/share-link';
import { StatusBadge } from '@/features/birthdays/components/status-badge';
import { birthdayDetailsSchema, recipientStepSchema } from '@/features/birthdays/schemas/birthday-schemas';
import { useEditorStore } from '@/features/birthday-editor/store/editor-store';
import { LIMITS, RELATIONSHIP_SUGGESTIONS } from '@/shared/constants/app';
import { formatDateMedium, toDateInputValue } from '@/shared/utils/date';
import { formatRelativeTime } from '@/shared/utils/format';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';

const pageDetailsSchema = recipientStepSchema.merge(birthdayDetailsSchema);
type PageDetailsValues = z.infer<typeof pageDetailsSchema>;

export function DetailsPanel({ onOpenWizard }: { onOpenWizard: () => void }) {
  const page = useEditorStore((state) => state.page);
  const patchMetadata = useEditorStore((state) => state.patchMetadata);
  const today = toDateInputValue(new Date());

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<PageDetailsValues>({
    resolver: zodResolver(pageDetailsSchema),
    defaultValues: {
      recipientName: page?.recipientName ?? '',
      relationship: page?.relationship ?? '',
      title: page?.title ?? '',
      birthdayDate: page?.birthdayDate ?? '',
    },
  });

  if (!page) return null;

  const onSubmit = handleSubmit((values) => {
    patchMetadata({
      title: values.title,
      recipientName: values.recipientName,
      relationship: values.relationship.trim() || null,
      birthdayDate: values.birthdayDate,
    });
    reset(values);
    toast.success('Details updated — saving automatically.');
  });

  return (
    <div className="space-y-6">
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <div>
          <h2 className="font-display text-xl text-foreground">Names &amp; date</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            These details appear on the cover, in the browser tab, and on your calendar.
          </p>
        </div>

        <Field
          id="studio-recipientName"
          label="Their name or nickname"
          error={errors.recipientName?.message}
          hint="Shown on the cover and used in the default messages."
        >
          <Input
            id="studio-recipientName"
            autoComplete="off"
            maxLength={LIMITS.recipientNameMax}
            {...register('recipientName')}
          />
        </Field>

        <Field id="studio-relationship" label="Who are they to you?" optional error={errors.relationship?.message}>
          <Input
            id="studio-relationship"
            autoComplete="off"
            list="studio-relationship-suggestions"
            maxLength={LIMITS.relationshipMax}
            placeholder="Partner, best friend, Mom…"
            {...register('relationship')}
          />
          <datalist id="studio-relationship-suggestions">
            {RELATIONSHIP_SUGGESTIONS.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
        </Field>

        <Field
          id="studio-title"
          label="Celebration title"
          error={errors.title?.message}
          hint="Shown on your dashboard and in the browser tab."
        >
          <Input id="studio-title" autoComplete="off" maxLength={LIMITS.titleMax} {...register('title')} />
        </Field>

        <Field
          id="studio-birthdayDate"
          label="Their birthday"
          error={errors.birthdayDate?.message}
          hint="Only the month and day appear on the invitation."
        >
          <Input
            id="studio-birthdayDate"
            type="date"
            min="1900-01-01"
            max={today}
            {...register('birthdayDate')}
          />
        </Field>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="flex items-center gap-1.5 text-xs text-muted">
            <CalendarHeart className="size-3.5 text-primary" aria-hidden="true" />
            Changes save automatically after you apply them.
          </p>
          <Button type="submit" size="sm" disabled={!isDirty || isSubmitting}>
            <Save aria-hidden="true" />
            {isDirty ? 'Apply changes' : 'Up to date'}
          </Button>
        </div>
      </form>

      <div className="space-y-3 border-t border-border pt-5">
        <h3 className="text-sm font-semibold text-foreground">Page overview</h3>
        <dl className="grid grid-cols-2 gap-x-3 gap-y-3 rounded-[var(--d-radius-lg)] bg-surface-sunken px-4 py-3.5 text-xs">
          <div>
            <dt className="font-semibold uppercase tracking-[0.08em] text-subtle">Status</dt>
            <dd className="mt-1">
              <StatusBadge status={page.status} />
            </dd>
          </div>
          <div>
            <dt className="font-semibold uppercase tracking-[0.08em] text-subtle">Last edited</dt>
            <dd className="mt-1.5 font-medium text-foreground">{formatRelativeTime(page.updatedAt)}</dd>
          </div>
          <div>
            <dt className="font-semibold uppercase tracking-[0.08em] text-subtle">Created</dt>
            <dd className="mt-1.5 font-medium text-foreground">{formatDateMedium(page.createdAt)}</dd>
          </div>
          <div>
            <dt className="font-semibold uppercase tracking-[0.08em] text-subtle">Published</dt>
            <dd className="mt-1.5 font-medium text-foreground">
              {page.publishedAt ? formatDateMedium(page.publishedAt) : 'Not yet'}
            </dd>
          </div>
        </dl>

        {page.status === 'published' ? (
          <div className="rounded-[var(--d-radius-lg)] border border-border bg-surface p-4">
            <p className="text-sm font-semibold text-foreground">Public share link</p>
            <p className="mb-2.5 mt-0.5 text-xs leading-relaxed text-muted">
              Anyone with this private link can open {page.recipientName}’s experience.
            </p>
            <ShareLink shareToken={page.shareToken} />
          </div>
        ) : null}

        <Button type="button" variant="secondary" size="sm" onClick={onOpenWizard} className="w-full">
          <Sparkles aria-hidden="true" />
          Walk through the guided wizard
        </Button>
      </div>
    </div>
  );
}
