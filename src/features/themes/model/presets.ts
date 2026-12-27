import type { ThemeConfig, ThemePreset } from './types';

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'blush-letter',
    name: 'Blush Letter',
    descriptor: 'Warm, tender, timeless',
    theme: {
      presetId: 'blush-letter',
      colors: { canvas: '#FBEFE9', surface: '#FFF9F5', ink: '#3B2520', accent: '#A8432E' },
      background: 'wash',
      headingFont: 'editorial',
      bodyFont: 'sans',
      corners: 'soft',
      motion: 'gentle',
    },
  },
  {
    id: 'golden-hour',
    name: 'Golden Hour',
    descriptor: 'Amber light and long shadows',
    theme: {
      presetId: 'golden-hour',
      colors: { canvas: '#F6E7CF', surface: '#FFF8EC', ink: '#3A2A1A', accent: '#93431B' },
      background: 'burst',
      headingFont: 'romantic',
      bodyFont: 'serif',
      corners: 'editorial',
      motion: 'gentle',
    },
  },
  {
    id: 'garden-party',
    name: 'Garden Party',
    descriptor: 'Fresh sage and quiet mornings',
    theme: {
      presetId: 'garden-party',
      colors: { canvas: '#EEF1E6', surface: '#FAFBF5', ink: '#243128', accent: '#3E6B4F' },
      background: 'linen',
      headingFont: 'editorial',
      bodyFont: 'sans',
      corners: 'soft',
      motion: 'gentle',
    },
  },
  {
    id: 'midnight-toast',
    name: 'Midnight Toast',
    descriptor: 'Candlelight after dark',
    theme: {
      presetId: 'midnight-toast',
      colors: { canvas: '#171A2B', surface: '#20243A', ink: '#F7F0DF', accent: '#E9B96E' },
      background: 'starlight',
      headingFont: 'romantic',
      bodyFont: 'serif',
      corners: 'editorial',
      motion: 'playful',
    },
  },
  {
    id: 'peach-soda',
    name: 'Peach Soda',
    descriptor: 'Bright, playful, full of energy',
    theme: {
      presetId: 'peach-soda',
      colors: { canvas: '#FFF2E3', surface: '#FFFBF6', ink: '#33221B', accent: '#B0441F' },
      background: 'aurora',
      headingFont: 'modern',
      bodyFont: 'sans',
      corners: 'round',
      motion: 'playful',
    },
  },
  {
    id: 'lilac-note',
    name: 'Lilac Note',
    descriptor: 'Soft lavender and ink',
    theme: {
      presetId: 'lilac-note',
      colors: { canvas: '#F2EDF8', surface: '#FCF9FF', ink: '#2D2338', accent: '#64428F' },
      background: 'wash',
      headingFont: 'editorial',
      bodyFont: 'serif',
      corners: 'soft',
      motion: 'gentle',
    },
  },
];

export const DEFAULT_THEME: ThemeConfig = THEME_PRESETS[0]!.theme;

export function getThemePreset(id: string): ThemePreset | undefined {
  return THEME_PRESETS.find((preset) => preset.id === id);
}

/** Clone a preset theme so callers can safely modify it. */
export function cloneTheme(theme: ThemeConfig): ThemeConfig {
  return { ...theme, colors: { ...theme.colors } };
}

export function themePresetName(id: string): string {
  return getThemePreset(id)?.name ?? 'Custom palette';
}
