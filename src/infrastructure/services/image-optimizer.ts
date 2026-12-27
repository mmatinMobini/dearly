import { MEDIA_LIMITS } from '@/shared/constants/app';
import { extensionForMime, normalizeMimeType, stripFileExtension } from '@/shared/utils/files';

export interface PreparedImage {
  blob: Blob;
  mimeType: string;
  fileName: string;
  width: number;
  height: number;
}

type DrawableBitmap = ImageBitmap | HTMLImageElement;

async function loadBitmap(blob: Blob): Promise<DrawableBitmap> {
  if (typeof createImageBitmap === 'function') {
    return createImageBitmap(blob);
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Unable to decode image.'));
    };
    image.src = url;
  });
}

function disposeBitmap(bitmap: DrawableBitmap): void {
  if (typeof ImageBitmap !== 'undefined' && bitmap instanceof ImageBitmap) bitmap.close();
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

export async function readImageDimensions(
  blob: Blob,
): Promise<{ width: number; height: number }> {
  const bitmap = await loadBitmap(blob);
  try {
    return { width: bitmap.width, height: bitmap.height };
  } finally {
    disposeBitmap(bitmap);
  }
}

/**
 * Prepare an uploaded image for storage:
 * - GIFs are passed through untouched (preserve animation).
 * - Small JPEG/PNG/WebP files within dimension limits are passed through.
 * - Large or oversized images are scaled to `imageMaxDimension` and encoded as WebP
 *   (falling back to JPEG) with a final size cap.
 */
export async function prepareImage(file: File): Promise<PreparedImage> {
  const mime = normalizeMimeType(file.type);
  const fallbackName = stripFileExtension(file.name) || 'image';
  const original = await readImageDimensions(file);

  const isGif = mime === 'image/gif';
  const needsOptimization =
    original.width > MEDIA_LIMITS.optimizeTriggerDimension ||
    original.height > MEDIA_LIMITS.optimizeTriggerDimension ||
    file.size > MEDIA_LIMITS.optimizeTriggerBytes;

  if (isGif || !needsOptimization) {
    return {
      blob: file,
      mimeType: mime,
      fileName: file.name,
      width: original.width,
      height: original.height,
    };
  }

  const bitmap = await loadBitmap(file);
  try {
    const longest = Math.max(bitmap.width, bitmap.height);
    const scale = Math.min(1, MEDIA_LIMITS.imageMaxDimension / longest);
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas is unavailable.');
    context.imageSmoothingQuality = 'high';
    context.drawImage(bitmap, 0, 0, width, height);

    let output = await canvasToBlob(canvas, 'image/webp', MEDIA_LIMITS.imageQuality);
    if (!output) output = await canvasToBlob(canvas, 'image/jpeg', MEDIA_LIMITS.imageQuality);
    if (!output) throw new Error('Unable to encode image.');

    // If the result is still over the output cap, retry with JPEG at 0.74 quality.
    if (output.size > MEDIA_LIMITS.imageOutputBytes) {
      const retry = await canvasToBlob(canvas, 'image/jpeg', 0.74);
      if (retry) output = retry;
    }
    if (output.size > MEDIA_LIMITS.imageOutputBytes) {
      throw new Error('Optimized image is still too large.');
    }

    const outputMime = normalizeMimeType(output.type) || 'image/webp';
    return {
      blob: output,
      mimeType: outputMime,
      fileName: `${fallbackName}.${extensionForMime(outputMime)}`,
      width,
      height,
    };
  } finally {
    disposeBitmap(bitmap);
  }
}

/** Best-effort audio duration probe using metadata loading. Resolves null when unavailable. */
export function probeAudioDuration(blob: Blob): Promise<number | null> {
  return new Promise((resolve) => {
    let settled = false;
    let url = '';
    const audio = new Audio();
    const finish = (value: number | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      audio.removeAttribute('src');
      audio.load();
      if (url) URL.revokeObjectURL(url);
      resolve(value);
    };
    const timer = window.setTimeout(() => finish(null), 3500);
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : null;
      finish(duration);
    };
    audio.onerror = () => finish(null);
    try {
      url = URL.createObjectURL(blob);
      audio.src = url;
    } catch {
      finish(null);
    }
  });
}
