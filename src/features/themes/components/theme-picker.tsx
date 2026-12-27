import { Check } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { THEME_PRESETS, cloneTheme } from '../model/presets';
import type { ThemeConfig } from '../model/types';
import { ThemeThumb } from '@/features/birthdays/components/theme-thumb';
import { withNormalizedPreset } from './theme-controls';

/** Preset gallery. Editing any preset property marks the theme as custom via `withNormalizedPreset`. */
export function ThemePicker({
  value,
  onChange,
  className,
}: {
  value: ThemeConfig;
  onChange: (theme: ThemeConfig) => void;
  className?: string;
}) {
  const normalized = withNormalizedPreset(value);
  return (
    <div className={cn('grid gap-3 sm:grid-cols-2', className)} role="group" aria-label="Theme presets">
      {THEME_PRESETS.map((preset) => {
        const selected = normalized.presetId === preset.id;
        return (
          <button
            key={preset.id}
            type="button"
            onClick={() => onChange(cloneTheme(preset.theme))}
            aria-pressed={selected}
            className={cn(
              'group relative flex items-center gap-3 rounded-[var(--d-radius-lg)] border bg-surface p-2.5 text-left transition-[border-color,box-shadow,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
              selected
                ? 'border-primary shadow-[0_0_0_1px_var(--primary)]'
                : 'border-border hover:-translate-y-0.5 hover:border-border-strong hover:shadow-card',
            )}
          >
            <ThemeThumb theme={preset.theme} label={preset.name} size="sm" className="aspect-[4/3] w-[5.5rem] shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5">
                <span className="truncate text-sm font-semibold text-foreground">{preset.name}</span>
                {selected ? (
                  <span className="inline-flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Check className="size-2.5" aria-hidden="true" />
                  </span>
                ) : null}
              </span>
              <span className="mt-0.5 block text-xs leading-snug text-muted">{preset.descriptor}</span>
            </span>
          </button>
        );
      })}
      {normalized.presetId === 'custom' ? (
        <p className="sm:col-span-2 rounded-[var(--d-radius-md)] bg-surface-sunken px-3.5 py-2.5 text-xs leading-relaxed text-muted">
          You’ve customized a preset. Pick any preset above to start fresh, or keep refining the colors and style
          below.
        </p>
      ) : null}
    </div>
  );
}
