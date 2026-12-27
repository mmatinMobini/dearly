import type {
  CreateMediaInput,
  MediaAsset,
  UpdateMediaInput,
} from '@/features/birthdays/model/types';
import { AppError } from '@/shared/lib/errors';
import type { MediaRepository } from '../contracts/repositories';
import { mutateDb, readDb, requireOwnedPage } from './db';

function findOwnedAsset(db: ReturnType<typeof readDb>, ownerId: string, assetId: string) {
  for (const page of db.pages) {
    if (page.ownerId !== ownerId) continue;
    const asset = page.media.find((item) => item.id === assetId);
    if (asset) return asset;
  }
  return null;
}

export class MockMediaRepository implements MediaRepository {
  async listByOwner(ownerId: string): Promise<MediaAsset[]> {
    const db = readDb();
    return db.pages
      .filter((page) => page.ownerId === ownerId)
      .flatMap((page) => page.media)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async getById(ownerId: string, id: string): Promise<MediaAsset | null> {
    return findOwnedAsset(readDb(), ownerId, id);
  }

  async create(ownerId: string, input: CreateMediaInput): Promise<MediaAsset> {
    return mutateDb((db) => {
      const page = requireOwnedPage(db, ownerId, input.pageId);
      if (page.media.some((asset) => asset.id === input.id)) {
        throw new AppError('CONFLICT', 'That media item already exists.');
      }
      const asset: MediaAsset = {
        id: input.id,
        pageId: input.pageId,
        kind: input.kind,
        storagePath: input.storagePath,
        mimeType: input.mimeType,
        fileName: input.fileName,
        sizeBytes: input.sizeBytes,
        width: input.width,
        height: input.height,
        durationSeconds: input.durationSeconds,
        caption: input.caption,
        order: input.order,
        createdAt: new Date().toISOString(),
      };
      page.media.push(asset);
      page.updatedAt = asset.createdAt;
      return asset;
    });
  }

  async update(ownerId: string, id: string, patch: UpdateMediaInput): Promise<MediaAsset> {
    return mutateDb((db) => {
      const asset = findOwnedAsset(db, ownerId, id);
      if (!asset) throw new AppError('NOT_FOUND', 'We couldn’t find that media item.');
      if (patch.caption !== undefined) asset.caption = patch.caption;
      if (patch.displayOrder !== undefined) asset.order = patch.displayOrder;
      const page = requireOwnedPage(db, ownerId, asset.pageId);
      page.updatedAt = new Date().toISOString();
      return asset;
    });
  }

  async delete(ownerId: string, id: string): Promise<MediaAsset> {
    return mutateDb((db) => {
      const page = db.pages.find(
        (candidate) =>
          candidate.ownerId === ownerId && candidate.media.some((asset) => asset.id === id),
      );
      if (!page) throw new AppError('NOT_FOUND', 'We couldn’t find that media item.');
      const index = page.media.findIndex((asset) => asset.id === id);
      const [removed] = page.media.splice(index, 1);
      if (!removed) throw new AppError('NOT_FOUND', 'We couldn’t find that media item.');
      page.updatedAt = new Date().toISOString();
      return removed;
    });
  }

  async reorder(ownerId: string, pageId: string, orderedIds: string[]): Promise<void> {
    mutateDb((db) => {
      const page = requireOwnedPage(db, ownerId, pageId);
      const positions = new Map(orderedIds.map((id, index) => [id, index]));
      for (const asset of page.media) {
        const nextOrder = positions.get(asset.id);
        if (nextOrder !== undefined) asset.order = nextOrder;
      }
      page.updatedAt = new Date().toISOString();
    });
  }
}
