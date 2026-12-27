import type { CSSProperties } from 'react';
import {
  contrastRatio,
  mixHex,
  normalizeHex,
  pickReadableInk,
  withAlpha,
} from '@/shared/utils/color';
import type { ThemeConfig } from './types';

export type ThemeCssVariables = CSSProperties & Record<`--exp-${string}`, string>;

/**
 * Resolve a stored theme into CSS custom properties. The public renderer never
 * reads preset ids directly, so custom colors and future presets work identically.
 */
export function resolveThemeVars(theme: ThemeConfig): ThemeCssVariables {
  const canvas = normalizeHex(theme.colors.canvas, '#FBEFE9');
  const surface = normalizeHex(theme.colors.surface, '#FFF9F5');
  const ink = normalizeHex(theme.colors.ink, '#3B2520');
  const accent = normalizeHex(theme.colors.accent, '#A8432E');

  return {
    '--exp-canvas': canvas,
    '--exp-surface': surface,
    '--exp-ink': ink,
    '--exp-ink-soft': mixHex(ink, canvas, 0.72),
    '--exp-ink-faint': mixHex(ink, canvas, 0.48),
    '--exp-accent': accent,
    '--exp-accent-soft': mixHex(accent, canvas, 0.14),
    '--exp-accent-wash': mixHex(accent, surface, 0.08),
    '--exp-accent-ink': pickReadableInk(accent),
    '--exp-line': mixHex(ink, canvas, 0.14),
    '--exp-line-strong': mixHex(ink, surface, 0.22),
    '--exp-shadow': withAlpha(ink, 0.14),
    '--exp-shadow-soft': withAlpha(ink, 0.07),
    '--exp-highlight': mixHex(accent, '#F4C76A', 0.35),
  };
}

export type ExperienceMotion = 'gentle' | 'playful' | 'minimal';

export interface ThemeDataset {
  background: string;
  headingFont: string;
  bodyFont: string;
  corners: string;
  motion: ExperienceMotion;
}

export function resolveThemeDataset(theme: ThemeConfig): ThemeDataset {
  return {
    background: theme.background,
    headingFont: theme.headingFont,
    bodyFont: theme.bodyFont,
    corners: theme.corners,
    motion: theme.motion === 'minimal' ? 'minimal' : theme.motion,
  };
}

export interface ContrastReport {
  inkOnCanvas: number;
  inkOnSurface: number;
  accentOnCanvas: number;
  accentInkOnAccent: number;
  warnings: string[];
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

/** WCAG contrast audit for the four user-editable theme colors. */
export function getContrastReport(theme: ThemeConfig): ContrastReport {
  const { canvas, surface, ink, accent } = theme.colors;
  const inkOnCanvas = contrastRatio(ink, canvas);
  const inkOnSurface = contrastRatio(ink, surface);
  const accentOnCanvas = contrastRatio(accent, canvas);
  const accentInkOnAccent = contrastRatio(pickReadableInk(accent), accent);
  const warnings: string[] = [];

  if (inkOnCanvas < 4.5) {
    warnings.push(`Body text on the background is ${round(inkOnCanvas)}:1 — aim for 4.5:1.`);
  }
  if (inkOnSurface < 4.5) {
    warnings.push(`Text on cards is ${round(inkOnSurface)}:1 — aim for 4.5:1.`);
  }
  if (accentOnCanvas < 3) {
    warnings.push(`The accent on the background is ${round(accentOnCanvas)}:1 — aim for 3:1.`);
  }
  if (accentInkOnAccent < 4.5) {
    warnings.push(`Button text on the accent is ${round(accentInkOnAccent)}:1 — aim for 4.5:1.`);
  }

  return {
    inkOnCanvas: round(inkOnCanvas),
    inkOnSurface: round(inkOnSurface),
    accentOnCanvas: round(accentOnCanvas),
    accentInkOnAccent: round(accentInkOnAccent),
    warnings,
  };
}

/** Merge partial color edits while marking the theme as customized. */
export function withThemeColors(theme: ThemeConfig, colors: Partial<ThemeConfig['colors']>): ThemeConfig {
  return {
    ...theme,
    presetId: 'custom',
    colors: { ...theme.colors, ...colors },
  };
}
