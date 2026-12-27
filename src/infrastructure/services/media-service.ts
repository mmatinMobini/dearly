import type { MediaAsset, MediaKind, ResolvedMediaAsset } from '@/features/birthdays/model/types';
import { LIMITS, MEDIA_LIMITS } from '@/shared/constants/app';
import { AppError, toAppError } from '@/shared/lib/errors';
import { createId } from '@/shared/lib/id';
import {
  extensionForMime,
  formatBytes,
  normalizeMimeType,
  sanitizeFileName,
  validateMediaFile,
} from '@/shared/utils/files';
import type { Backend } from '../contracts/backend';
import { prepareImage, probeAudioDuration } from './image-optimizer';

export interface UploadMediaOptions {
  caption?: string;
}

export interface UpdateCaptionResult {
  id: string;
  caption: string;
}

/**
 * Coordinates media validation, optimization, object storage, and metadata rows.
 * All uploads are validated here even if the UI already checked the file.
 */
export class MediaService {
  constructor(private readonly backend: Backend) {}

  private get mediaRepo() {
    return this.backend.mediaRepository;
  }

  private get birthdayRepo() {
    return this.backend.birthdayRepository;
  }

  private get storage() {
    return this.backend.storage;
  }

  private async resolveAsset(asset: MediaAsset): Promise<ResolvedMediaAsset> {
    try {
      const urls = await this.storage.resolveUrls([asset.storagePath]);
      return { ...asset, url: urls[asset.storagePath] ?? null };
    } catch {
      return { ...asset, url: null };
    }
  }

  async upload(
    ownerId: string,
    pageId: string,
    file: File,
    kind: MediaKind,
    options: UploadMediaOptions = {},
  ): Promise<ResolvedMediaAsset> {
    const validation = validateMediaFile(file, kind);
    if (!validation.ok) {
      throw new AppError(
        validation.reason === 'size' ? 'FILE_TOO_LARGE' : 'UNSUPPORTED_FILE',
        validation.message ?? 'That file isn’t supported.',
      );
    }

    const page = await this.birthdayRepo.getById(ownerId, pageId);
    if (!page) throw new AppError('NOT_FOUND', 'We couldn’t find that birthday page.');

    const sameKind = page.media.filter((asset) => asset.kind === kind);
    if (kind === 'image' && sameKind.length >= MEDIA_LIMITS.maxGalleryImages) {
      throw new AppError(
        'VALIDATION',
        `A gallery can hold up to ${MEDIA_LIMITS.maxGalleryImages} photos. Remove one before adding another.`,
      );
    }
    const nextOrder = sameKind.reduce((max, asset) => Math.max(max, asset.order), -1) + 1;

    let preparedBlob: Blob;
    let mimeType: string;
    let fileName: string;
    let width: number | null = null;
    let height: number | null = null;
    let durationSeconds: number | null = null;

    if (kind === 'image') {
      try {
        const prepared = await prepareImage(file);
        preparedBlob = prepared.blob;
        mimeType = prepared.mimeType;
        fileName = sanitizeFileName(prepared.fileName);
        width = prepared.width;
        height = prepared.height;
      } catch (error) {
        if (error instanceof AppError) throw error;
        throw new AppError(
          'UPLOAD_FAILED',
          'We couldn’t process that image. Try a different JPG, PNG, WebP, or GIF file.',
          { cause: error },
        );
      }
    } else {
      preparedBlob = file;
      mimeType = normalizeMimeType(file.type) || 'application/octet-stream';
      fileName = sanitizeFileName(file.name || `audio.${extensionForMime(mimeType)}`);
      durationSeconds = await probeAudioDuration(file);
    }

    if (preparedBlob.size > 1024 * 1024 * 1024) {
      throw new AppError('FILE_TOO_LARGE', 'That file is too large to upload.');
    }

    const assetId = createId();
    const storagePath = `${ownerId}/${pageId}/${assetId}.${extensionForMime(mimeType)}`;
    const caption = (options.caption ?? '').trim().slice(0, LIMITS.captionMax);

    try {
      await this.storage.put(storagePath, preparedBlob, mimeType);
    } catch (error) {
      throw toAppError(error, 'We couldn’t upload that file. Please try again.');
    }

    let asset: MediaAsset;
    try {
      asset = await this.mediaRepo.create(ownerId, {
        id: assetId,
        pageId,
        kind,
        storagePath,
        mimeType,
        fileName,
        sizeBytes: preparedBlob.size,
        width,
        height,
        durationSeconds,
        caption,
        order: nextOrder,
      });
    } catch (error) {
      // Do not leave an orphaned object if the metadata insert fails.
      await this.storage.remove([storagePath]).catch(() => undefined);
      throw toAppError(error, 'We couldn’t save that media item. Please try again.');
    }

    return this.resolveAsset(asset);
  }

  async updateCaption(ownerId: string, mediaId: string, caption: string): Promise<MediaAsset> {
    const trimmed = caption.trim();
    if (trimmed.length > LIMITS.captionMax) {
      throw new AppError('VALIDATION', `Captions can be up to ${LIMITS.captionMax} characters.`);
    }
    return this.mediaRepo.update(ownerId, mediaId, { caption: trimmed });
  }

  async remove(ownerId: string, mediaId: string): Promise<MediaAsset> {
    const removed = await this.mediaRepo.delete(ownerId, mediaId);
    await this.birthdayRepo.clearMediaReferences(ownerId, removed.pageId, removed.id);
    try {
      await this.storage.remove([removed.storagePath]);
    } catch {
      // Metadata is already gone; orphan cleanup is best-effort.
    }
    return removed;
  }

  async replace(ownerId: string, mediaId: string, file: File): Promise<ResolvedMediaAsset> {
    const old = await this.mediaRepo.getById(ownerId, mediaId);
    if (!old) throw new AppError('NOT_FOUND', 'We couldn’t find that media item.');

    const page = await this.birthdayRepo.getById(ownerId, old.pageId);
    const replacement = await this.upload(ownerId, old.pageId, file, old.kind, {
      caption: old.caption,
    });

    let settingsChanged = false;
    try {
      if (page) {
        const nextSettings = { ...page.settings };
        if (nextSettings.voiceMediaId === old.id) {
          nextSettings.voiceMediaId = replacement.id;
          settingsChanged = true;
        }
        if (nextSettings.musicMediaId === old.id) {
          nextSettings.musicMediaId = replacement.id;
          settingsChanged = true;
        }
        if (settingsChanged) {
          await this.birthdayRepo.update(ownerId, old.pageId, { settings: nextSettings });
        }
      }
      await this.mediaRepo.update(ownerId, replacement.id, { displayOrder: old.order });
      await this.mediaRepo.delete(ownerId, old.id);
      await this.birthdayRepo.clearMediaReferences(ownerId, old.pageId, old.id);
      try {
        await this.storage.remove([old.storagePath]);
      } catch {
        // best-effort cleanup
      }
      return { ...replacement, order: old.order };
    } catch (error) {
      // Roll back the replacement as far as possible so the original remains intact.
      if (settingsChanged && page) {
        await this.birthdayRepo.update(ownerId, old.pageId, { settings: page.settings }).catch(() => undefined);
      }
      await this.mediaRepo.delete(ownerId, replacement.id).catch(() => undefined);
      await this.storage.remove([replacement.storagePath]).catch(() => undefined);
      throw toAppError(error, 'We couldn’t replace that file. Your original is still safe.');
    }
  }

  async reorder(ownerId: string, pageId: string, orderedIds: string[]): Promise<void> {
    await this.mediaRepo.reorder(ownerId, pageId, orderedIds);
  }

  async resolveMany(assets: MediaAsset[]): Promise<ResolvedMediaAsset[]> {
    if (assets.length === 0) return [];
    const urls = await this.storage.resolveUrls(assets.map((asset) => asset.storagePath));
    return assets.map((asset) => ({ ...asset, url: urls[asset.storagePath] ?? null }));
  }
}

export function describeUploadError(error: unknown): string {
  if (error instanceof AppError) return error.message;
  return 'We couldn’t upload that file. Please try again.';
}

export { formatBytes };
