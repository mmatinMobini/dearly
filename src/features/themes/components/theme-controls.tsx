import { Check, Palette, RotateCcw, Sparkles } from 'lucide-react';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Select } from '@/shared/ui/select';
import { normalizeHex } from '@/shared/utils/color';
import { THEME_PRESETS, getThemePreset } from '../model/presets';
import { getContrastReport, withThemeColors } from '../model/resolve';
import {
  BODY_FONTS,
  CORNER_STYLES,
  HEADING_FONTS,
  MOTION_LEVELS,
  THEME_BACKGROUNDS,
  type BodyFontId,
  type CornerStyle,
  type HeadingFontId,
  type MotionLevel,
  type ThemeBackground,
  type ThemeConfig,
} from '../model/types';
import { cn } from '@/shared/lib/cn';

/** Re-derive the preset id after an edit so the preset picker highlights accurately. */
export function withNormalizedPreset(theme: ThemeConfig): ThemeConfig {
  const match = THEME_PRESETS.find(
    (preset) =>
      preset.theme.colors.canvas === theme.colors.canvas &&
      preset.theme.colors.surface === theme.colors.surface &&
      preset.theme.colors.ink === theme.colors.ink &&
      preset.theme.colors.accent === theme.colors.accent &&
      preset.theme.background === theme.background &&
      preset.theme.headingFont === theme.headingFont &&
      preset.theme.bodyFont === theme.bodyFont &&
      preset.theme.corners === theme.corners &&
      preset.theme.motion === theme.motion,
  );
  return { ...theme, presetId: match ? match.id : 'custom' };
}

export function normalizeThemeColors(theme: ThemeConfig): ThemeConfig {
  return {
    ...theme,
    colors: {
      canvas: normalizeHex(theme.colors.canvas, '#FBEFE9'),
      surface: normalizeHex(theme.colors.surface, '#FFF9F5'),
      ink: normalizeHex(theme.colors.ink, '#3B2520'),
      accent: normalizeHex(theme.colors.accent, '#A8432E'),
    },
  };
}

const BACKGROUND_LABELS: Record<ThemeBackground, string> = {
  linen: 'Linen — soft woven paper',
  wash: 'Wash — gentle watercolor',
  aurora: 'Aurora — warm glowing blobs',
  burst: 'Burst — sunlit rays',
  starlight: 'Starlight — floating specks',
};

const HEADING_LABELS: Record<HeadingFontId, string> = {
  editorial: 'Editorial — refined serif',
  romantic: 'Romantic — expressive serif',
  modern: 'Modern — clean and friendly',
};

const BODY_LABELS: Record<BodyFontId, string> = {
  sans: 'Sans — clear and modern',
  serif: 'Serif — classic bookish',
};

const CORNER_LABELS: Record<CornerStyle, string> = {
  soft: 'Soft',
  editorial: 'Editorial',
  round: 'Rounded',
};

const MOTION_LABELS: Record<MotionLevel, string> = {
  gentle: 'Gentle',
  playful: 'Playful',
  minimal: 'Minimal',
};

const COLOR_FIELDS: Array<{ key: keyof ThemeConfig['colors']; label: string }> = [
  { key: 'canvas', label: 'Background' },
  { key: 'surface', label: 'Cards' },
  { key: 'ink', label: 'Ink' },
  { key: 'accent', label: 'Accent' },
];

/** Fine-grained controls for colors, typography, background, corners, and motion. */
export function ThemeControls({
  value,
  onChange,
  compact = false,
}: {
  value: ThemeConfig;
  onChange: (theme: ThemeConfig) => void;
  compact?: boolean;
}) {
  const theme = normalizeThemeColors(value);
  const report = getContrastReport(theme);
  const update = (patch: Partial<ThemeConfig>) => onChange(withNormalizedPreset({ ...theme, ...patch }));

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Palette className="size-4 text-muted" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-foreground">Colors</h3>
        </div>
        <div className={cn('grid gap-3', compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4')}>
          {COLOR_FIELDS.map(({ key, label }) => (
            <label
              key={key}
              className="group flex cursor-pointer items-center gap-2.5 rounded-[var(--d-radius-md)] border border-border bg-surface p-2 transition-colors focus-within:ring-2 focus-within:ring-primary hover:border-border-strong"
            >
              <input
                type="color"
                value={theme.colors[key]}
                onChange={(event) =>
                  onChange(
                    withNormalizedPreset(
                      withThemeColors(theme, { [key]: normalizeHex(event.target.value, theme.colors[key]) }),
                    ),
                  )
                }
                className="size-8 shrink-0 cursor-pointer rounded-[var(--d-radius-xs)] border border-border bg-transparent p-0"
                aria-label={`${label} color`}
              />
              <span className="min-w-0">
                <span className="block text-xs font-semibold text-foreground">{label}</span>
                <span className="block truncate font-mono text-[10px] uppercase text-subtle">
                  {theme.colors[key]}
                </span>
              </span>
            </label>
          ))}
        </div>
        {report.warnings.length > 0 ? (
          <Alert tone="warning" title="A quick readability check">
            <ul className="list-disc space-y-0.5 pl-4">
              {report.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          </Alert>
        ) : (
          <p className="flex items-center gap-1.5 text-xs text-muted" role="status">
            <Check className="size-3.5 text-success" aria-hidden="true" />
            Colors pass WCAG AA contrast ({report.inkOnCanvas}:1 body text, {report.accentInkOnAccent}:1 button
            text).
          </p>
        )}
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-muted" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-foreground">Style &amp; motion</h3>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-muted">Backdrop</span>
            <Select
              value={theme.background}
              onChange={(event) => update({ background: event.target.value as ThemeBackground })}
            >
              {THEME_BACKGROUNDS.map((option) => (
                <option key={option} value={option}>
                  {BACKGROUND_LABELS[option]}
                </option>
              ))}
            </Select>
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-muted">Headings</span>
            <Select
              value={theme.headingFont}
              onChange={(event) => update({ headingFont: event.target.value as HeadingFontId })}
            >
              {HEADING_FONTS.map((option) => (
                <option key={option} value={option}>
                  {HEADING_LABELS[option]}
                </option>
              ))}
            </Select>
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-muted">Body text</span>
            <Select
              value={theme.bodyFont}
              onChange={(event) => update({ bodyFont: event.target.value as BodyFontId })}
            >
              {BODY_FONTS.map((option) => (
                <option key={option} value={option}>
                  {BODY_LABELS[option]}
                </option>
              ))}
            </Select>
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-muted">Corners</span>
            <Select
              value={theme.corners}
              onChange={(event) => update({ corners: event.target.value as CornerStyle })}
            >
              {CORNER_STYLES.map((option) => (
                <option key={option} value={option}>
                  {CORNER_LABELS[option]}
                </option>
              ))}
            </Select>
          </label>
          <label className="block space-y-1.5 sm:col-span-2">
            <span className="text-xs font-semibold text-muted">Motion</span>
            <Select
              value={theme.motion}
              onChange={(event) => update({ motion: event.target.value as MotionLevel })}
            >
              {MOTION_LEVELS.map((option) => (
                <option key={option} value={option}>
                  {MOTION_LABELS[option]}
                </option>
              ))}
            </Select>
          </label>
        </div>
        <p className="text-xs leading-relaxed text-subtle">
          Motion is always softened for visitors who prefer reduced motion, whatever you choose here.
        </p>
      </div>

      {theme.presetId === 'custom' ? (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            const preset = getThemePreset('blush-letter');
            if (preset) onChange({ ...preset.theme, colors: { ...preset.theme.colors } });
          }}
        >
          <RotateCcw aria-hidden="true" />
          Reset to Blush Letter
        </Button>
      ) : null}
    </div>
  );
}
