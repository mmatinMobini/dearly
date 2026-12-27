export const THEME_BACKGROUNDS = ['linen', 'wash', 'aurora', 'burst', 'starlight'] as const;
export type ThemeBackground = (typeof THEME_BACKGROUNDS)[number];

export const HEADING_FONTS = ['editorial', 'romantic', 'modern'] as const;
export type HeadingFontId = (typeof HEADING_FONTS)[number];

export const BODY_FONTS = ['sans', 'serif'] as const;
export type BodyFontId = (typeof BODY_FONTS)[number];

export const CORNER_STYLES = ['soft', 'editorial', 'round'] as const;
export type CornerStyle = (typeof CORNER_STYLES)[number];

export const MOTION_LEVELS = ['gentle', 'playful', 'minimal'] as const;
export type MotionLevel = (typeof MOTION_LEVELS)[number];

export interface ThemeColors {
  canvas: string;
  surface: string;
  ink: string;
  accent: string;
}

export interface ThemeConfig {
  presetId: string;
  colors: ThemeColors;
  background: ThemeBackground;
  headingFont: HeadingFontId;
  bodyFont: BodyFontId;
  corners: CornerStyle;
  motion: MotionLevel;
}

export interface ThemePreset {
  id: string;
  name: string;
  descriptor: string;
  theme: ThemeConfig;
}
