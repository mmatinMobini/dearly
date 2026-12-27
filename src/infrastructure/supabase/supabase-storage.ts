import { MEDIA_LIMITS, STORAGE_BUCKET } from '@/shared/constants/app';
import { AppError } from '@/shared/lib/errors';
import type { MediaStorage } from '../contracts/repositories';
import type { DearlySupabaseClient } from './client';

interface SignedUrlRow {
  path: string | null;
  signedUrl: string;
  error: string | null;
}

export class SupabaseMediaStorage implements MediaStorage {
  constructor(
    private readonly client: DearlySupabaseClient,
    private readonly bucket: string = STORAGE_BUCKET,
  ) {}

  async put(path: string, file: Blob, contentType?: string): Promise<void> {
    const { error } = await this.client.storage.from(this.bucket).upload(path, file, {
      contentType: contentType || file.type || 'application/octet-stream',
      cacheControl: '3600',
      upsert: false,
    });
    if (error) {
      throw new AppError('UPLOAD_FAILED', 'We couldn’t upload that file. Please try again.', {
        cause: error,
      });
    }
  }

  async copy(fromPath: string, toPath: string): Promise<void> {
    const { error } = await this.client.storage.from(this.bucket).copy(fromPath, toPath);
    if (error) {
      throw new AppError('STORAGE', 'We couldn’t copy one of the media files.', { cause: error });
    }
  }

  async remove(paths: string[]): Promise<void> {
    if (paths.length === 0) return;
    const { error } = await this.client.storage.from(this.bucket).remove(paths);
    if (error) {
      throw new AppError('STORAGE', 'We couldn’t remove one of the media files.', { cause: error });
    }
  }

  async resolveUrls(paths: string[]): Promise<Record<string, string>> {
    const unique = Array.from(new Set(paths.filter(Boolean)));
    if (unique.length === 0) return {};
    const { data, error } = await this.client.storage
      .from(this.bucket)
      .createSignedUrls(unique, MEDIA_LIMITS.signedUrlExpirySeconds);
    if (error) {
      throw new AppError('MEDIA_URL_ERROR', 'We couldn’t prepare your media for viewing.', {
        cause: error,
      });
    }
    const result: Record<string, string> = {};
    for (const item of (data ?? []) as SignedUrlRow[]) {
      if (item.path && item.signedUrl && !item.error) {
        result[item.path] = item.signedUrl;
      }
    }
    return result;
  }
}
