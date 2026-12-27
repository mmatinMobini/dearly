import { describe, expect, it } from 'vitest';
import { MEDIA_LIMITS } from '@/shared/constants/app';
import {
  extensionForMime,
  formatBytes,
  normalizeMimeType,
  sanitizeFileName,
  stripFileExtension,
  validateMediaFile,
} from '@/shared/utils/files';

describe('MIME helpers', () => {
  it('normalizes codec parameters and casing', () => {
    expect(normalizeMimeType('audio/webm;codecs=opus')).toBe('audio/webm');
    expect(normalizeMimeType(' Image/PNG ')).toBe('image/png');
    expect(normalizeMimeType('')).toBe('');
  });

  it('maps MIME types to file extensions', () => {
    expect(extensionForMime('image/jpeg')).toBe('jpg');
    expect(extensionForMime('image/webp')).toBe('webp');
    expect(extensionForMime('audio/mpeg')).toBe('mp3');
    expect(extensionForMime('audio/x-m4a')).toBe('m4a');
    expect(extensionForMime('audio/webm;codecs=opus')).toBe('webm');
    expect(extensionForMime('application/octet-stream')).toBe('bin');
  });
});

describe('formatBytes', () => {
  it('formats kilobytes and megabytes', () => {
    expect(formatBytes(0)).toBe('0 KB');
    expect(formatBytes(-10)).toBe('0 KB');
    expect(formatBytes(Number.NaN)).toBe('0 KB');
    expect(formatBytes(500)).toBe('1 KB');
    expect(formatBytes(2048)).toBe('2 KB');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.0 MB');
    expect(formatBytes(15 * 1024 * 1024)).toBe('15.0 MB');
  });
});

describe('validateMediaFile', () => {
  const file = (type: string, size: number, name = 'asset') => ({ type, size, name });

  it('accepts supported images within the limit', () => {
    expect(validateMediaFile(file('image/jpeg', 2 * 1024 * 1024), 'image')).toEqual({ ok: true });
    expect(validateMediaFile(file('image/webp', 500), 'image')).toEqual({ ok: true });
  });

  it('rejects unsupported image types', () => {
    const result = validateMediaFile(file('image/svg+xml', 500), 'image');
    expect(result.ok).toBe(false);
    expect(result.reason).toBe('type');
    expect(result.message).toContain('JPG, PNG, WebP, or GIF');
  });

  it('rejects oversized images', () => {
    const result = validateMediaFile(file('image/png', MEDIA_LIMITS.imageInputBytes + 1), 'image');
    expect(result.ok).toBe(false);
    expect(result.reason).toBe('size');
    expect(result.message).toContain('15.0 MB');
  });

  it('accepts supported audio, including codec-qualified MIME types', () => {
    expect(validateMediaFile(file('audio/mpeg', 1024), 'audio')).toEqual({ ok: true });
    expect(validateMediaFile(file('audio/webm;codecs=opus', 1024), 'audio')).toEqual({ ok: true });
  });

  it('rejects unsupported audio types', () => {
    const result = validateMediaFile(file('video/mp4', 1024), 'audio');
    expect(result.ok).toBe(false);
    expect(result.reason).toBe('type');
    expect(result.message).toContain('MP3');
  });

  it('rejects oversized audio', () => {
    const result = validateMediaFile(file('audio/wav', MEDIA_LIMITS.audioBytes + 1), 'audio');
    expect(result.ok).toBe(false);
    expect(result.reason).toBe('size');
    expect(result.message).toContain('25.0 MB');
  });
});

describe('sanitizeFileName', () => {
  it('replaces path separators with dashes', () => {
    expect(sanitizeFileName('my/photo\\name.jpg')).toBe('my-photo-name.jpg');
  });

  it('strips control characters', () => {
    expect(sanitizeFileName('a\u0000b\nc\u007fd.txt')).toBe('abcd.txt');
  });

  it('falls back to a placeholder for empty names', () => {
    expect(sanitizeFileName('   ')).toBe('untitled');
    expect(sanitizeFileName('')).toBe('untitled');
  });

  it('truncates long names', () => {
    const longName = `${'a'.repeat(250)}.jpg`;
    expect(sanitizeFileName(longName)).toHaveLength(120);
    expect(sanitizeFileName(longName, 20)).toHaveLength(20);
  });
});

describe('stripFileExtension', () => {
  it('removes only the last extension', () => {
    expect(stripFileExtension('photo.jpg')).toBe('photo');
    expect(stripFileExtension('archive.tar.gz')).toBe('archive.tar');
    expect(stripFileExtension('noext')).toBe('noext');
    expect(stripFileExtension('.env')).toBe('.env');
  });
});
