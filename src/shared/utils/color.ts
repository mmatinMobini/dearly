export type HexColor = string;

const HEX_RE = /^#([0-9a-fA-F]{6})$/;
const WHITE = '#FFFFFF';
const INK = '#1C1512';

export function isHexColor(value: string): boolean {
  return HEX_RE.test(value);
}

export function normalizeHex(value: string, fallback: string): string {
  const trimmed = value.trim();
  if (HEX_RE.test(trimmed)) return trimmed.toUpperCase();
  if (/^#([0-9a-fA-F]{3})$/.test(trimmed)) {
    const short = trimmed.slice(1);
    return `#${short[0]}${short[0]}${short[1]}${short[1]}${short[2]}${short[2]}`.toUpperCase();
  }
  return fallback.toUpperCase();
}

function hexToRgb(hex: string): [number, number, number] {
  const normalized = normalizeHex(hex, '#000000');
  return [
    parseInt(normalized.slice(1, 3), 16),
    parseInt(normalized.slice(3, 5), 16),
    parseInt(normalized.slice(5, 7), 16),
  ];
}

function channelToHex(channel: number): string {
  return Math.round(Math.min(255, Math.max(0, channel)))
    .toString(16)
    .padStart(2, '0');
}

export function rgbToHex(r: number, g: number, b: number): string {
  return `#${channelToHex(r)}${channelToHex(g)}${channelToHex(b)}`.toUpperCase();
}

/** WCAG 2.x relative luminance. */
export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((channel) => {
    const srgb = channel / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two hex colors (1–21). */
export function contrastRatio(foreground: string, background: string): number {
  const a = relativeLuminance(foreground);
  const b = relativeLuminance(background);
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Pick the text color (warm white or espresso ink) with the higher contrast on `background`. */
export function pickReadableInk(background: string): string {
  return contrastRatio(WHITE, background) >= contrastRatio(INK, background) ? WHITE : INK;
}

/**
 * Mix `color` into `background`. `weight` is the share of `color` (0–1).
 * Used to derive soft tints/shadows deterministically in JS so CSS variables stay stable.
 */
export function mixHex(color: string, background: string, weight: number): string {
  const clamped = Math.min(1, Math.max(0, weight));
  const fg = hexToRgb(color);
  const bg = hexToRgb(background);
  return rgbToHex(
    bg[0] + (fg[0] - bg[0]) * clamped,
    bg[1] + (fg[1] - bg[1]) * clamped,
    bg[2] + (fg[2] - bg[2]) * clamped,
  );
}

export function withAlpha(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${Math.min(1, Math.max(0, alpha))})`;
}
