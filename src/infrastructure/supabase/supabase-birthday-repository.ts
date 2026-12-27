import type {
  ActivityEvent,
  BirthdayPage,
  BirthdayPageSummary,
  BirthdayStatus,
  CreateBirthdayPageInput,
  PublicBirthdayPage,
  UpdateBirthdayPageInput,
} from '@/features/birthdays/model/types';
import { createSummary, normalizeSettings } from '@/features/birthdays/utils/page-helpers';
import { AppError } from '@/shared/lib/errors';
import type { BirthdayRepository, NewActivityEvent } from '../contracts/repositories';
import type { DearlySupabaseClient } from './client';
import { supabaseErrorToAppError } from './errors';
import {
  mapActivityRow,
  mapMediaRow,
  mapPageRow,
  mapPublicPageRow,
  mapSectionRow,
  mapSummaryRow,
  pagePatchToRow,
  sectionToRow,
} from './mappers';

type Row = Record<string, unknown>;

const PAGE_NOT_FOUND = 'We couldn’t find that birthday page.';

export class SupabaseBirthdayRepository implements BirthdayRepository {
  constructor(private readonly client: DearlySupabaseClient) {}

  async list(ownerId: string): Promise<BirthdayPageSummary[]> {
    const { data, error } = await this.client
      .from('birthday_pages')
      .select('*, media_assets(kind)')
      .eq('owner_id', ownerId)
      .order('updated_at', { ascending: false });
    if (error) throw supabaseErrorToAppError(error, 'We couldn’t load your birthdays.');
    return ((data ?? []) as Row[]).map(mapSummaryRow);
  }

  async getById(ownerId: string, id: string): Promise<BirthdayPage | null> {
    const [pageResult, sectionResult, mediaResult] = await Promise.all([
      this.client.from('birthday_pages').select('*').eq('id', id).eq('owner_id', ownerId).maybeSingle(),
      this.client.from('birthday_sections').select('*').eq('birthday_page_id', id).order('display_order'),
      this.client.from('media_assets').select('*').eq('birthday_page_id', id).order('display_order'),
    ]);
    if (pageResult.error) throw supabaseErrorToAppError(pageResult.error, 'We couldn’t load this birthday page.');
    if (!pageResult.data) return null;
    if (sectionResult.error) throw supabaseErrorToAppError(sectionResult.error, 'We couldn’t load the page sections.');
    if (mediaResult.error) throw supabaseErrorToAppError(mediaResult.error, 'We couldn’t load the page media.');

    const sections = ((sectionResult.data ?? []) as Row[])
      .map(mapSectionRow)
      .filter((section): section is NonNullable<typeof section> => section !== null);
    const media = ((mediaResult.data ?? []) as Row[]).map(mapMediaRow);
    return mapPageRow(pageResult.data as Row, sections, media);
  }

  async create(ownerId: string, input: CreateBirthdayPageInput): Promise<BirthdayPage> {
    const pageRow = {
      id: input.id,
      owner_id: ownerId,
      title: input.title,
      recipient_name: input.recipientName,
      relationship: input.relationship,
      birthday_date: input.birthdayDate,
      share_token: input.shareToken,
      status: 'draft',
      theme: input.theme,
      settings: input.settings,
    };

    const { data: inserted, error } = await this.client
      .from('birthday_pages')
      .insert(pageRow)
      .select('*')
      .single();
    if (error || !inserted) {
      throw supabaseErrorToAppError(error, 'We couldn’t create your birthday page. Please try again.');
    }

    if (input.sections.length > 0) {
      const sectionRows = input.sections.map((section) => sectionToRow(section, input.id));
      const { error: sectionError } = await this.client.from('birthday_sections').insert(sectionRows);
      if (sectionError) {
        // Compensating delete: sections failed, so don't leave a half-created page behind.
        await this.client.from('birthday_pages').delete().eq('id', input.id).eq('owner_id', ownerId);
        throw supabaseErrorToAppError(sectionError, 'We couldn’t prepare your birthday sections. Please try again.');
      }
    }

    return mapPageRow(inserted as Row, input.sections, input.media);
  }

  async update(ownerId: string, id: string, patch: UpdateBirthdayPageInput): Promise<BirthdayPage> {
    const pagePatch = pagePatchToRow(patch);
    if (Object.keys(pagePatch).length > 0) {
      const { data: updatedRows, error } = await this.client
        .from('birthday_pages')
        .update(pagePatch)
        .eq('id', id)
        .eq('owner_id', ownerId)
        .select('id');
      if (error) throw supabaseErrorToAppError(error, 'We couldn’t save your changes.');
      if (!updatedRows || updatedRows.length === 0) throw new AppError('NOT_FOUND', PAGE_NOT_FOUND);
    }

    if (patch.sections) {
      const ids = patch.sections.map((section) => section.id);
      if (patch.sections.length > 0) {
        const rows = patch.sections.map((section) => sectionToRow(section, id));
        const { error: upsertError } = await this.client
          .from('birthday_sections')
          .upsert(rows, { onConflict: 'id' });
        if (upsertError) throw supabaseErrorToAppError(upsertError, 'We couldn’t save the page sections.');
      }
      let deleteQuery = this.client.from('birthday_sections').delete().eq('birthday_page_id', id);
      if (ids.length > 0) deleteQuery = deleteQuery.not('id', 'in', `(${ids.join(',')})`);
      const { error: deleteError } = await deleteQuery;
      if (deleteError) throw supabaseErrorToAppError(deleteError, 'We couldn’t update the page sections.');
    }

    const fresh = await this.getById(ownerId, id);
    if (!fresh) throw new AppError('NOT_FOUND', PAGE_NOT_FOUND);
    return fresh;
  }

  async delete(ownerId: string, id: string): Promise<void> {
    const { data, error } = await this.client
      .from('birthday_pages')
      .delete()
      .eq('id', id)
      .eq('owner_id', ownerId)
      .select('id');
    if (error) throw supabaseErrorToAppError(error, 'We couldn’t delete that birthday page.');
    if (!data || data.length === 0) throw new AppError('NOT_FOUND', PAGE_NOT_FOUND);
  }

  async setStatus(ownerId: string, id: string, status: BirthdayStatus): Promise<BirthdayPage> {
    const { data, error } = await this.client
      .from('birthday_pages')
      .update({
        status,
        published_at: status === 'published' ? new Date().toISOString() : null,
      })
      .eq('id', id)
      .eq('owner_id', ownerId)
      .select('id');
    if (error) throw supabaseErrorToAppError(error, 'We couldn’t update the page status.');
    if (!data || data.length === 0) throw new AppError('NOT_FOUND', PAGE_NOT_FOUND);
    const fresh = await this.getById(ownerId, id);
    if (!fresh) throw new AppError('NOT_FOUND', PAGE_NOT_FOUND);
    return fresh;
  }

  async getPublicByShareToken(token: string): Promise<PublicBirthdayPage | null> {
    const { data, error } = await this.client.rpc('get_public_birthday', { p_token: token });
    if (error) throw supabaseErrorToAppError(error, 'We couldn’t open this celebration right now.');
    if (!data || typeof data !== 'object') return null;

    const payload = data as { page?: Row; sections?: Row[]; media?: Row[] };
    if (!payload.page) return null;

    const sections = (payload.sections ?? [])
      .map(mapSectionRow)
      .filter((section): section is NonNullable<typeof section> => section !== null)
      .sort((a, b) => a.order - b.order);
    const media = (payload.media ?? []).map(mapMediaRow);
    return mapPublicPageRow(payload.page, sections, media);
  }

  async clearMediaReferences(ownerId: string, pageId: string, mediaId: string): Promise<void> {
    const { data, error } = await this.client
      .from('birthday_pages')
      .select('settings')
      .eq('id', pageId)
      .eq('owner_id', ownerId)
      .maybeSingle();
    if (error) throw supabaseErrorToAppError(error, 'We couldn’t update the page audio settings.');
    if (!data) return;

    const settings = normalizeSettings((data.settings ?? {}) as Partial<Parameters<typeof normalizeSettings>[0]>);
    let changed = false;
    if (settings.voiceMediaId === mediaId) {
      settings.voiceMediaId = null;
      changed = true;
    }
    if (settings.musicMediaId === mediaId) {
      settings.musicMediaId = null;
      settings.musicTitle = null;
      changed = true;
    }
    if (!changed) return;

    const { error: updateError } = await this.client
      .from('birthday_pages')
      .update({ settings })
      .eq('id', pageId)
      .eq('owner_id', ownerId);
    if (updateError) throw supabaseErrorToAppError(updateError, 'We couldn’t update the page audio settings.');
  }

  async listActivities(ownerId: string): Promise<ActivityEvent[]> {
    const { data, error } = await this.client
      .from('activity_events')
      .select('*')
      .eq('owner_id', ownerId)
      .order('created_at', { ascending: false })
      .limit(30);
    if (error) throw supabaseErrorToAppError(error, 'We couldn’t load recent activity.');
    return ((data ?? []) as Row[]).map(mapActivityRow);
  }

  async recordActivity(event: NewActivityEvent): Promise<void> {
    const { error } = await this.client.from('activity_events').insert({
      owner_id: event.ownerId,
      birthday_page_id: event.birthdayPageId,
      event_type: event.type,
      message: event.message.slice(0, 240),
    });
    if (error) {
      // Activity is non-critical; never fail the primary action because logging failed.
      console.warn('[dearly] Unable to record activity:', error.message);
    }
  }
}

/** Exposed for tests and services that only need summary construction. */
export function summaryFromPage(page: BirthdayPage): BirthdayPageSummary {
  return createSummary(page);
}
