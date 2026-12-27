import type {
  CreateMediaInput,
  MediaAsset,
  UpdateMediaInput,
} from '@/features/birthdays/model/types';
import { AppError } from '@/shared/lib/errors';
import type { MediaRepository } from '../contracts/repositories';
import type { DearlySupabaseClient } from './client';
import { supabaseErrorToAppError } from './errors';
import { mapMediaRow } from './mappers';

type Row = Record<string, unknown>;

const MEDIA_NOT_FOUND = 'We couldn’t find that media item.';

export class SupabaseMediaRepository implements MediaRepository {
  constructor(private readonly client: DearlySupabaseClient) {}

  async listByOwner(ownerId: string): Promise<MediaAsset[]> {
    const { data, error } = await this.client
      .from('media_assets')
      .select('*, birthday_pages!inner(owner_id)')
      .eq('birthday_pages.owner_id', ownerId)
      .order('created_at', { ascending: false });
    if (error) throw supabaseErrorToAppError(error, 'We couldn’t load your media library.');
    return ((data ?? []) as Row[]).map(mapMediaRow);
  }

  async getById(ownerId: string, id: string): Promise<MediaAsset | null> {
    const { data, error } = await this.client
      .from('media_assets')
      .select('*, birthday_pages!inner(owner_id)')
      .eq('id', id)
      .eq('birthday_pages.owner_id', ownerId)
      .maybeSingle();
    if (error) throw supabaseErrorToAppError(error, 'We couldn’t load that media item.');
    return data ? mapMediaRow(data as Row) : null;
  }

  async create(ownerId: string, input: CreateMediaInput): Promise<MediaAsset> {
    // Ownership is enforced by RLS; the explicit owner filter on the parent page
    // catches mismatched ids early with a clear error.
    const { data: parent, error: parentError } = await this.client
      .from('birthday_pages')
      .select('id')
      .eq('id', input.pageId)
      .eq('owner_id', ownerId)
      .maybeSingle();
    if (parentError) throw supabaseErrorToAppError(parentError, 'We couldn’t add that media item.');
    if (!parent) throw new AppError('NOT_FOUND', 'We couldn’t find that birthday page.');

    const { data, error } = await this.client
      .from('media_assets')
      .insert({
        id: input.id,
        birthday_page_id: input.pageId,
        kind: input.kind,
        storage_path: input.storagePath,
        mime_type: input.mimeType,
        file_name: input.fileName,
        size_bytes: input.sizeBytes,
        width: input.width,
        height: input.height,
        duration_seconds: input.durationSeconds,
        caption: input.caption,
        display_order: input.order,
      })
      .select('*')
      .single();
    if (error || !data) {
      throw supabaseErrorToAppError(error, 'We couldn’t save that media item.');
    }
    return mapMediaRow(data as Row);
  }

  async update(ownerId: string, id: string, patch: UpdateMediaInput): Promise<MediaAsset> {
    const row: Row = {};
    if (patch.caption !== undefined) row['caption'] = patch.caption;
    if (patch.displayOrder !== undefined) row['display_order'] = patch.displayOrder;
    if (Object.keys(row).length === 0) {
      const current = await this.getById(ownerId, id);
      if (!current) throw new AppError('NOT_FOUND', MEDIA_NOT_FOUND);
      return current;
    }

    const { data: owned, error: ownError } = await this.client
      .from('media_assets')
      .select('id, birthday_pages!inner(owner_id)')
      .eq('id', id)
      .eq('birthday_pages.owner_id', ownerId)
      .maybeSingle();
    if (ownError) throw supabaseErrorToAppError(ownError, 'We couldn’t update that media item.');
    if (!owned) throw new AppError('NOT_FOUND', MEDIA_NOT_FOUND);

    const { data, error } = await this.client
      .from('media_assets')
      .update(row)
      .eq('id', id)
      .select('*')
      .single();
    if (error || !data) throw supabaseErrorToAppError(error, 'We couldn’t update that media item.');
    return mapMediaRow(data as Row);
  }

  async delete(ownerId: string, id: string): Promise<MediaAsset> {
    const current = await this.getById(ownerId, id);
    if (!current) throw new AppError('NOT_FOUND', MEDIA_NOT_FOUND);
    const { data, error } = await this.client
      .from('media_assets')
      .delete()
      .eq('id', id)
      .select('*')
      .single();
    if (error || !data) throw supabaseErrorToAppError(error, 'We couldn’t remove that media item.');
    return mapMediaRow(data as Row);
  }

  async reorder(ownerId: string, pageId: string, orderedIds: string[]): Promise<void> {
    if (orderedIds.length === 0) return;
    const { data: page, error: pageError } = await this.client
      .from('birthday_pages')
      .select('id')
      .eq('id', pageId)
      .eq('owner_id', ownerId)
      .maybeSingle();
    if (pageError) throw supabaseErrorToAppError(pageError, 'We couldn’t reorder the gallery.');
    if (!page) throw new AppError('NOT_FOUND', 'We couldn’t find that birthday page.');

    const results = await Promise.all(
      orderedIds.map((assetId, index) =>
        this.client
          .from('media_assets')
          .update({ display_order: index })
          .eq('id', assetId)
          .eq('birthday_page_id', pageId),
      ),
    );
    const failed = results.find((result) => result.error);
    if (failed?.error) throw supabaseErrorToAppError(failed.error, 'We couldn’t reorder the gallery.');
  }
}
