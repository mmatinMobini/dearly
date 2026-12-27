import {
  ArrowDown,
  ArrowUp,
  AudioLines,
  Cake,
  Heart,
  Images,
  Mail,
  PenLine,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { SECTION_META } from '@/features/birthdays/model/section-meta';
import { orderedSections } from '@/features/birthdays/utils/page-helpers';
import type { BirthdaySection, SectionType } from '@/features/birthdays/model/types';
import { useEditorStore } from '@/features/birthday-editor/store/editor-store';
import { cn } from '@/shared/lib/cn';
import { Switch } from '@/shared/ui/switch';
import { SectionEditor } from './section-editor';

const SECTION_ICONS: Record<SectionType, LucideIcon> = {
  opening: Sparkles,
  gift: Mail,
  cake: Cake,
  gallery: Images,
  voice: AudioLines,
  letter: PenLine,
  closing: Heart,
};

export function ContentPanel() {
  const page = useEditorStore((state) => state.page);
  const selectedSection = useEditorStore((state) => state.selectedSection);
  const setSelectedSection = useEditorStore((state) => state.setSelectedSection);
  const setSectionVisible = useEditorStore((state) => state.setSectionVisible);
  const setSections = useEditorStore((state) => state.setSections);
  const updateSectionConfig = useEditorStore((state) => state.updateSectionConfig);
  const setPanel = useEditorStore((state) => state.setPanel);

  if (!page) return null;

  const sections = orderedSections(page.sections);
  const visibleCount = sections.filter((section) => section.visible).length;

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    const [item] = next.splice(index, 1);
    if (!item) return;
    next.splice(target, 0, item);
    setSections(
      next.map((section, order) => ({ ...section, order }) as BirthdaySection),
    );
  };

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl text-foreground">Experience sections</h2>
          <span className="rounded-full bg-surface-sunken px-2.5 py-1 text-[11px] font-bold text-muted">
            {visibleCount} of {sections.length} visible
          </span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          Select a section to edit its words. Use the arrows to reorder the journey, and the switch to hide or
          show a section.
        </p>
      </div>

      <ol className="space-y-2.5">
        {sections.map((section, index) => {
          const meta = SECTION_META[section.type];
          const selected = selectedSection === section.type;
          const Icon = SECTION_ICONS[section.type];
          const editorId = `section-editor-${section.type}`;
          const images = page.media.filter((asset) => asset.kind === 'image').length;
          const summary =
            section.type === 'gallery'
              ? `${images} ${images === 1 ? 'photo' : 'photos'} · ${meta.description}`
              : meta.description;

          return (
            <li
              key={section.id}
              className={cn(
                'rounded-[var(--d-radius-lg)] border bg-surface transition-[border-color,box-shadow]',
                selected
                  ? 'border-primary shadow-[0_0_0_1px_var(--primary)]'
                  : 'border-border hover:border-border-strong',
              )}
            >
              <div className="flex items-center gap-1 p-2 sm:gap-1.5">
                <button
                  type="button"
                  aria-expanded={selected}
                  aria-controls={editorId}
                  onClick={() => setSelectedSection(selected ? null : section.type)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 rounded-[var(--d-radius-md)] px-1.5 py-1.5 text-left transition-colors hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span
                    className={cn(
                      'inline-flex size-8 shrink-0 items-center justify-center rounded-[var(--d-radius-sm)]',
                      section.visible ? 'bg-primary-soft text-primary-hover' : 'bg-surface-sunken text-subtle',
                    )}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span
                        className={cn(
                          'truncate text-sm font-semibold',
                          section.visible ? 'text-foreground' : 'text-muted',
                        )}
                      >
                        {meta.label}
                      </span>
                      {!section.visible ? (
                        <span className="shrink-0 rounded-full bg-surface-sunken px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-subtle">
                          Hidden
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-muted">{summary}</span>
                  </span>
                </button>

                <div className="flex shrink-0 items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => move(index, -1)}
                    disabled={index === 0}
                    aria-label={`Move ${meta.label} earlier`}
                    className="inline-flex size-7 items-center justify-center rounded-[var(--d-radius-xs)] text-muted transition-colors hover:bg-surface-sunken hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:pointer-events-none disabled:opacity-30"
                  >
                    <ArrowUp className="size-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(index, 1)}
                    disabled={index === sections.length - 1}
                    aria-label={`Move ${meta.label} later`}
                    className="inline-flex size-7 items-center justify-center rounded-[var(--d-radius-xs)] text-muted transition-colors hover:bg-surface-sunken hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:pointer-events-none disabled:opacity-30"
                  >
                    <ArrowDown className="size-3.5" aria-hidden="true" />
                  </button>
                  <Switch
                    checked={section.visible}
                    onCheckedChange={(checked) => setSectionVisible(section.type, checked)}
                    aria-label={`Show ${meta.label} section`}
                    className="ml-1 scale-90"
                  />
                </div>
              </div>

              {selected ? (
                <div id={editorId} className="border-t border-border px-3.5 pb-4 pt-4 sm:px-4">
                  {!section.visible ? (
                    <p className="mb-3.5 rounded-[var(--d-radius-md)] bg-surface-sunken px-3 py-2 text-xs leading-relaxed text-muted">
                      This section is hidden from the experience. Your edits are kept for when you turn it back
                      on.
                    </p>
                  ) : null}
                  <SectionEditor
                    section={section}
                    page={page}
                    onChange={(patch) => updateSectionConfig(section.type, patch)}
                    onOpenMedia={() => setPanel('media')}
                  />
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
