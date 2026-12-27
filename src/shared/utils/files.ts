import { MEDIA_LIMITS } from '@/shared/constants/app';
import type { MediaKind } from '@/features/birthdays/model/types';

export const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const;
export const AUDIO_MIME_TYPES = [
  'audio/mpeg',
  'audio/mp4',
  'audio/x-m4a',
  'audio/aac',
  'audio/wav',
  'audio/x-wav',
  'audio/ogg',
  'audio/webm',
] as const;

const MIME_EXTENSION: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'audio/mpeg': 'mp3',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/aac': 'aac',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/ogg': 'ogg',
  'audio/webm': 'webm',
};

export interface FileValidationResult {
  ok: boolean;
  message?: string;
  reason?: 'type' | 'size';
}

/** Strip codec parameters from a MIME type (MediaRecorder may report `audio/webm;codecs=opus`). */
export function normalizeMimeType(mime: string): string {
  return (mime || '').split(';')[0]?.trim().toLowerCase() ?? '';
}

export function extensionForMime(mime: string): string {
  return MIME_EXTENSION[normalizeMimeType(mime)] ?? 'bin';
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Validate a file for the intended media kind. Shared by UI and upload service. */
export function validateMediaFile(file: Pick<File, 'type' | 'size' | 'name'>, kind: MediaKind): FileValidationResult {
  const mime = normalizeMimeType(file.type);
  if (kind === 'image') {
    if (!(IMAGE_MIME_TYPES as readonly string[]).includes(mime)) {
      return { ok: false, reason: 'type', message: 'Use a JPG, PNG, WebP, or GIF image.' };
    }
    if (file.size > MEDIA_LIMITS.imageInputBytes) {
      return {
        ok: false,
        reason: 'size',
        message: `Images must be smaller than ${formatBytes(MEDIA_LIMITS.imageInputBytes)}.`,
      };
    }
    return { ok: true };
  }
  if (!(AUDIO_MIME_TYPES as readonly string[]).includes(mime)) {
    return {
      ok: false,
      reason: 'type',
      message: 'Use an MP3, M4A, WAV, OGG, WebM, or AAC audio file.',
    };
  }
  if (file.size > MEDIA_LIMITS.audioBytes) {
    return {
      ok: false,
      reason: 'size',
      message: `Audio files must be smaller than ${formatBytes(MEDIA_LIMITS.audioBytes)}.`,
    };
  }
  return { ok: true };
}

export function sanitizeFileName(name: string, maxLength = 120): string {
  const cleaned = Array.from(name.replace(/[\\/]/g, '-'))
    .filter((char) => {
      const code = char.charCodeAt(0);
      return code >= 32 && code !== 127;
    })
    .join('')
    .trim();
  return (cleaned || 'untitled').slice(0, maxLength);
}

export function stripFileExtension(name: string): string {
  const index = name.lastIndexOf('.');
  return index > 0 ? name.slice(0, index) : name;
}
