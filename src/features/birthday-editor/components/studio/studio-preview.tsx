import { ExternalLink, Eye } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { SECTION_META } from '@/features/birthdays/model/section-meta';
import type { BirthdayPageView, SectionType } from '@/features/birthdays/model/types';
import { PublicExperience } from '@/features/public-experience/components/public-experience';
import { cn } from '@/shared/lib/cn';
import { getServices } from '@/infrastructure';
import type { EditorDevice } from '@/features/birthday-editor/store/editor-store';

export function StudioPreview({
  page,
  device,
  selectedSection,
}: {
  page: BirthdayPageView;
  device: EditorDevice;
  selectedSection: SectionType | null;
}) {
  const experience = useMemo(() => getServices().birthdays.buildPreview(page), [page]);

  return (
    <section aria-label="Live preview" className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-surface px-4 py-2.5 sm:px-5">
        <p className="flex min-w-0 items-center gap-2 text-xs font-semibold text-muted">
          <Eye className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
          <span className="shrink-0">Live preview</span>
          {selectedSection ? (
            <span className="hidden truncate text-subtle sm:inline">· {SECTION_META[selectedSection].label}</span>
          ) : null}
        </p>
        <Link
          to={`/dashboard/birthdays/${page.id}/preview`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-[var(--d-radius-xs)] text-xs font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          Open full preview
          <ExternalLink className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden bg-surface-sunken/70 p-3 sm:p-5">
        <div
          className={cn(
            'mx-auto h-full overflow-hidden rounded-[var(--d-radius-lg)] border border-border bg-surface shadow-card transition-[max-width] duration-300 ease-soft',
            device === 'mobile' ? 'max-w-[24.5rem]' : 'max-w-full',
          )}
        >
          <PublicExperience key={page.id} experience={experience} mode="preview" />
        </div>
      </div>
    </section>
  );
}
