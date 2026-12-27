import { describe, expect, it } from 'vitest';
import {
  cloneTheme,
  DEFAULT_THEME,
  getThemePreset,
  THEME_PRESETS,
  themePresetName,
} from '@/features/themes/model/presets';
import {
  getContrastReport,
  resolveThemeDataset,
  resolveThemeVars,
  withThemeColors,
} from '@/features/themes/model/resolve';
import { normalizeTheme, themeConfigSchema } from '@/features/themes/model/schema';
import type { ThemeConfig } from '@/features/themes/model/types';
import { makePageView } from '../fixtures';

function themeWith(colors: Partial<ThemeConfig['colors']>): ThemeConfig {
  return { ...cloneTheme(DEFAULT_THEME), colors: { ...DEFAULT_THEME.colors, ...colors } };
}

describe('theme presets', () => {
  it('ships six distinct, valid presets', () => {
    expect(THEME_PRESETS).toHaveLength(6);
    const ids = THEME_PRESETS.map((preset) => preset.id);
    expect(new Set(ids).size).toBe(6);
    for (const preset of THEME_PRESETS) {
      expect(preset.theme.presetId).toBe(preset.id);
      expect(themeConfigSchema.safeParse(preset.theme).success).toBe(true);
      expect(getThemePreset(preset.id)?.name).toBe(preset.name);
      expect(themePresetName(preset.id)).toBe(preset.name);
    }
  });

  it('keeps every preset readable against WCAG contrast targets', () => {
    for (const preset of THEME_PRESETS) {
      const report = getContrastReport(preset.theme);
      expect(report.warnings, `${preset.name} contrast warnings`).toEqual([]);
      expect(report.inkOnCanvas).toBeGreaterThanOrEqual(4.5);
      expect(report.inkOnSurface).toBeGreaterThanOrEqual(4.5);
      expect(report.accentOnCanvas).toBeGreaterThanOrEqual(3);
      expect(report.accentInkOnAccent).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('falls back to a custom label for unknown preset ids', () => {
    expect(getThemePreset('missing')).toBeUndefined();
    expect(themePresetName('missing')).toBe('Custom palette');
  });

  it('clones themes without sharing the colors object', () => {
    const clone = cloneTheme(DEFAULT_THEME);
    clone.colors.accent = '#000000';
    expect(DEFAULT_THEME.colors.accent).not.toBe('#000000');
  });
});

describe('resolveThemeVars', () => {
  it('emits the full --exp-* variable set', () => {
    const vars = resolveThemeVars(DEFAULT_THEME) as Record<string, string>;
    expect(vars['--exp-canvas']).toBe(DEFAULT_THEME.colors.canvas.toUpperCase());
    expect(vars['--exp-surface']).toBe(DEFAULT_THEME.colors.surface.toUpperCase());
    expect(vars['--exp-ink']).toBe(DEFAULT_THEME.colors.ink.toUpperCase());
    expect(vars['--exp-accent']).toBe(DEFAULT_THEME.colors.accent.toUpperCase());
    expect(vars['--exp-accent-ink']).toMatch(/^#(FFFFFF|1C1512)$/);
    expect(vars['--exp-shadow']).toMatch(/^rgba\(/);
    for (const [key, value] of Object.entries(vars)) {
      expect(key.startsWith('--exp-')).toBe(true);
      expect(typeof value).toBe('string');
      expect(value.length).toBeGreaterThan(0);
    }
  });

  it('normalizes lowercase and invalid color values', () => {
    const vars = resolveThemeVars(themeWith({ canvas: '#abcdef', accent: 'not-a-color' })) as Record<
      string,
      string
    >;
    expect(vars['--exp-canvas']).toBe('#ABCDEF');
    expect(vars['--exp-accent']).toBe('#A8432E');
  });

  it('picks dark button text for light accents and white for dark accents', () => {
    const light = resolveThemeVars(themeWith({ accent: '#F4C76A' })) as Record<string, string>;
    const dark = resolveThemeVars(themeWith({ accent: '#3B2520' })) as Record<string, string>;
    expect(light['--exp-accent-ink']).toBe('#1C1512');
    expect(dark['--exp-accent-ink']).toBe('#FFFFFF');
  });
});

describe('resolveThemeDataset', () => {
  it('passes through layout attributes', () => {
    expect(resolveThemeDataset(DEFAULT_THEME)).toEqual({
      background: DEFAULT_THEME.background,
      headingFont: DEFAULT_THEME.headingFont,
      bodyFont: DEFAULT_THEME.bodyFont,
      corners: DEFAULT_THEME.corners,
      motion: DEFAULT_THEME.motion,
    });
  });
});

describe('getContrastReport', () => {
  it('reports no warnings for the default theme', () => {
    const report = getContrastReport(DEFAULT_THEME);
    expect(report.warnings).toEqual([]);
    expect(report.inkOnCanvas).toBeGreaterThan(7);
    expect(report.accentInkOnAccent).toBeGreaterThanOrEqual(4.5);
  });

  it('warns about low-contrast ink and accent choices', () => {
    const report = getContrastReport(
      themeWith({ canvas: '#FFFFFF', surface: '#FFFFFF', ink: '#DDDDDD', accent: '#777777' }),
    );
    expect(report.inkOnCanvas).toBeLessThan(2);
    expect(report.warnings.some((warning) => warning.includes('Body text on the background'))).toBe(true);
    expect(report.warnings.some((warning) => warning.includes('Text on cards'))).toBe(true);
    expect(report.warnings.some((warning) => warning.includes('Button text on the accent'))).toBe(true);
  });

  it('warns when the accent disappears into the background', () => {
    const report = getContrastReport(themeWith({ accent: '#F8F0E8', canvas: '#FFFFFF' }));
    expect(report.accentOnCanvas).toBeLessThan(3);
    expect(report.warnings.some((warning) => warning.includes('accent on the background'))).toBe(true);
  });
});

describe('withThemeColors', () => {
  it('merges color edits and marks the theme as custom', () => {
    const updated = withThemeColors(DEFAULT_THEME, { accent: '#123456' });
    expect(updated.presetId).toBe('custom');
    expect(updated.colors.accent).toBe('#123456');
    expect(updated.colors.canvas).toBe(DEFAULT_THEME.colors.canvas);
    expect(DEFAULT_THEME.colors.accent).not.toBe('#123456');
  });
});

describe('normalizeTheme', () => {
  it('returns the default theme for missing or malformed input', () => {
    expect(normalizeTheme(null)).toEqual(DEFAULT_THEME);
    expect(normalizeTheme('nope')).toEqual(DEFAULT_THEME);
    expect(normalizeTheme({ background: 'neon' })).toEqual(DEFAULT_THEME);
  });

  it('merges stored overrides over defaults', () => {
    const theme = normalizeTheme({
      presetId: 'golden-hour',
      background: 'starlight',
      colors: { accent: '#112233' },
    });
    expect(theme.presetId).toBe('golden-hour');
    expect(theme.background).toBe('starlight');
    expect(theme.colors.accent).toBe('#112233');
    expect(theme.colors.canvas).toBe(DEFAULT_THEME.colors.canvas);
    expect(theme.motion).toBe(DEFAULT_THEME.motion);
  });

  it('falls back to default colors when a stored color is invalid', () => {
    const theme = normalizeTheme({ colors: { accent: 'red' } });
    expect(theme.colors).toEqual(DEFAULT_THEME.colors);
  });
});

describe('page fixture theme', () => {
  it('is independent from the shared preset object', () => {
    const a = makePageView();
    const b = makePageView();
    a.theme.colors.canvas = '#000000';
    expect(b.theme.colors.canvas).toBe(DEFAULT_THEME.colors.canvas);
  });
});
