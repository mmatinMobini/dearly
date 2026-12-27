import { describe, expect, it } from 'vitest';
import {
  contrastRatio,
  isHexColor,
  mixHex,
  normalizeHex,
  pickReadableInk,
  relativeLuminance,
  rgbToHex,
  withAlpha,
} from '@/shared/utils/color';

describe('hex validation and normalization', () => {
  it('recognizes 6-digit hex colors only', () => {
    expect(isHexColor('#AABBCC')).toBe(true);
    expect(isHexColor('#aabbcc')).toBe(true);
    expect(isHexColor('#abc')).toBe(false);
    expect(isHexColor('AABBCC')).toBe(false);
    expect(isHexColor('#AABBCCDD')).toBe(false);
  });

  it('normalizes 3- and 6-digit values to uppercase', () => {
    expect(normalizeHex(' #abc ', '#000000')).toBe('#AABBCC');
    expect(normalizeHex('#a1b2c3', '#000000')).toBe('#A1B2C3');
  });

  it('falls back to the uppercased fallback for invalid input', () => {
    expect(normalizeHex('not-a-color', '#fbefe9')).toBe('#FBEFE9');
    expect(normalizeHex('', '#123456')).toBe('#123456');
    expect(normalizeHex('#abcd', '#123456')).toBe('#123456');
  });
});

describe('rgbToHex', () => {
  it('converts and clamps channels', () => {
    expect(rgbToHex(255, 128, 0)).toBe('#FF8000');
    expect(rgbToHex(-10, 300, 127.6)).toBe('#00FF80');
    expect(rgbToHex(0, 0, 0)).toBe('#000000');
  });
});

describe('contrast', () => {
  it('computes WCAG relative luminance', () => {
    expect(relativeLuminance('#FFFFFF')).toBeCloseTo(1, 5);
    expect(relativeLuminance('#000000')).toBeCloseTo(0, 5);
  });

  it('computes contrast ratios', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5);
    expect(contrastRatio('#777777', '#FFFFFF')).toBeCloseTo(contrastRatio('#FFFFFF', '#777777'), 5);
  });

  it('picks the more readable ink for a background', () => {
    expect(pickReadableInk('#000000')).toBe('#FFFFFF');
    expect(pickReadableInk('#FFFFFF')).toBe('#1C1512');
    expect(pickReadableInk('#F4C76A')).toBe('#1C1512');
    expect(pickReadableInk('#3B2520')).toBe('#FFFFFF');
  });
});

describe('mixHex', () => {
  it('mixes colors by weight and clamps out-of-range weights', () => {
    expect(mixHex('#000000', '#FFFFFF', 0.5)).toBe('#808080');
    expect(mixHex('#000000', '#FFFFFF', 0)).toBe('#FFFFFF');
    expect(mixHex('#000000', '#FFFFFF', 1)).toBe('#000000');
    expect(mixHex('#FF0000', '#0000FF', 2)).toBe('#FF0000');
    expect(mixHex('#FF0000', '#0000FF', -1)).toBe('#0000FF');
  });
});

describe('withAlpha', () => {
  it('builds rgba strings and clamps alpha', () => {
    expect(withAlpha('#FF0000', 0.5)).toBe('rgba(255, 0, 0, 0.5)');
    expect(withAlpha('#3B2520', 2)).toBe('rgba(59, 37, 32, 1)');
    expect(withAlpha('#3B2520', -1)).toBe('rgba(59, 37, 32, 0)');
  });
});
