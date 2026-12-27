import { z } from 'zod';
import { DEFAULT_THEME } from './presets';
import {
  BODY_FONTS,
  CORNER_STYLES,
  HEADING_FONTS,
  MOTION_LEVELS,
  THEME_BACKGROUNDS,
  type ThemeConfig,
} from './types';

const hexColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a 6-digit hex color');

export const themeColorsSchema = z.object({
  canvas: hexColorSchema,
  surface: hexColorSchema,
  ink: hexColorSchema,
  accent: hexColorSchema,
});

export const themeConfigSchema = z.object({
  presetId: z.string().min(1).max(40),
  colors: themeColorsSchema,
  background: z.enum(THEME_BACKGROUNDS),
  headingFont: z.enum(HEADING_FONTS),
  bodyFont: z.enum(BODY_FONTS),
  corners: z.enum(CORNER_STYLES),
  motion: z.enum(MOTION_LEVELS),
});

/** Tolerant reader for JSON stored in the database or localStorage. */
export function normalizeTheme(input: unknown): ThemeConfig {
  const candidate = typeof input === 'object' && input !== null ? input : {};
  const merged = {
    ...DEFAULT_THEME,
    ...candidate,
    colors: {
      ...DEFAULT_THEME.colors,
      ...((candidate as { colors?: Record<string, unknown> }).colors ?? {}),
    },
  };
  const parsed = themeConfigSchema.safeParse(merged);
  if (parsed.success) return parsed.data;
  const colorParsed = themeColorsSchema.safeParse(merged.colors);
  return {
    ...DEFAULT_THEME,
    colors: colorParsed.success ? colorParsed.data : { ...DEFAULT_THEME.colors },
  };
}
