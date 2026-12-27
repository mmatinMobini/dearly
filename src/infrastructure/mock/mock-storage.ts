import { AppError } from '@/shared/lib/errors';
import type { MediaStorage } from '../contracts/repositories';
import { deleteBlob, deleteBlobs, getBlob, putBlob } from './media-db';

/**
 * Local object storage backed by IndexedDB. `resolveUrls` returns cached object URLs.
 * These URLs are valid only in this browser tab, which is exactly the demo-mode contract.
 */
export class MockMediaStorage implements MediaStorage {
  private readonly urlCache = new Map<string, string>();

  async put(path: string, file: Blob, contentType?: string): Promise<void> {
    const blob =
      contentType && file.type !== contentType
        ? new Blob([file], { type: contentType })
        : file;
    try {
      await putBlob(path, blob);
    } catch (error) {
      throw new AppError('UPLOAD_FAILED', 'We couldn’t save that file locally. Please try again.', {
        cause: error,
      });
    }
    this.revoke(path);
  }

  async copy(fromPath: string, toPath: string): Promise<void> {
    const blob = await getBlob(fromPath);
    if (!blob) {
      throw new AppError('STORAGE', 'A media file was missing while duplicating this page.');
    }
    await putBlob(toPath, blob.slice(0, blob.size, blob.type));
    this.revoke(toPath);
  }

  async remove(paths: string[]): Promise<void> {
    for (const path of paths) this.revoke(path);
    await deleteBlobs(paths);
  }

  async resolveUrls(paths: string[]): Promise<Record<string, string>> {
    const result: Record<string, string> = {};
    await Promise.all(
      paths.map(async (path) => {
        try {
          const blob = await getBlob(path);
          if (!blob) return;
          let url = this.urlCache.get(path);
          if (!url) {
            url = URL.createObjectURL(blob);
            this.urlCache.set(path, url);
          }
          result[path] = url;
        } catch {
          // A single unresolved object should not fail the whole page.
        }
      }),
    );
    return result;
  }

  private revoke(path: string): void {
    const existing = this.urlCache.get(path);
    if (existing) {
      try {
        URL.revokeObjectURL(existing);
      } catch {
        // ignore environments without object URL support
      }
      this.urlCache.delete(path);
    }
  }
}

export { deleteBlob };
