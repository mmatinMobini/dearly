import { defaultSectionConfig } from '@/features/birthdays/model/defaults';
import { sanitizeSection } from '@/features/birthdays/model/section-schemas';
import {
  SECTION_TYPES,
  type ActivityEvent,
  type BirthdayPage,
  type BirthdayPageSummary,
  type BirthdaySection,
  type BirthdayStatus,
  type MediaAsset,
  type PublicBirthdayPage,
  type SectionType,
  type UpdateBirthdayPageInput,
} from '@/features/birthdays/model/types';
import { createSummary, normalizeSettings } from '@/features/birthdays/utils/page-helpers';
import { normalizeTheme } from '@/features/themes/model/schema';

type Row = Record<string, unknown>;

function isRecord(value: unknown): value is Row {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asNullableString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function asNullableNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function asStatus(value: unknown): BirthdayStatus {
  return value === 'published' || value === 'archived' ? value : 'draft';
}

export function mapSectionRow(row: Row): BirthdaySection | null {
  const type = asString(row['section_type']) as SectionType;
  if (!(SECTION_TYPES as readonly string[]).includes(type)) return null;
  const base = defaultSectionConfig(type, 'friend') as Record<string, unknown>;
  const stored = isRecord(row['config']) ? row['config'] : {};
  const merged = { ...base, ...stored };
  const section = {
    id: asString(row['id']),
    pageId: asString(row['birthday_page_id']),
    type,
    visible: row['visible'] !== false,
    order: asNumber(row['display_order']),
    config: merged,
  } as BirthdaySection;
  return sanitizeSection(section);
}

export function mapMediaRow(row: Row): MediaAsset {
  return {
    id: asString(row['id']),
    pageId: asString(row['birthday_page_id']),
    kind: row['kind'] === 'audio' ? 'audio' : 'image',
    storagePath: asString(row['storage_path']),
    mimeType: asString(row['mime_type'], 'application/octet-stream'),
    fileName: asString(row['file_name'], 'file'),
    sizeBytes: asNumber(row['size_bytes']),
    width: asNullableNumber(row['width']),
    height: asNullableNumber(row['height']),
    durationSeconds: asNullableNumber(row['duration_seconds']),
    caption: asString(row['caption']),
    order: asNumber(row['display_order']),
    createdAt: asString(row['created_at'], new Date().toISOString()),
  };
}

export function mapPageRow(row: Row, sections: BirthdaySection[], media: MediaAsset[]): BirthdayPage {
  return {
    id: asString(row['id']),
    ownerId: asString(row['owner_id']),
    title: asString(row['title'], 'Untitled birthday'),
    recipientName: asString(row['recipient_name'], 'Someone special'),
    relationship: asNullableString(row['relationship']),
    birthdayDate: asNullableString(row['birthday_date']),
    shareToken: asString(row['share_token']),
    status: asStatus(row['status']),
    theme: normalizeTheme(row['theme']),
    settings: normalizeSettings(isRecord(row['settings']) ? row['settings'] : undefined),
    sections: [...sections].sort((a, b) => a.order - b.order),
    media: [...media].sort((a, b) => a.order - b.order),
    publishedAt: asNullableString(row['published_at']),
    createdAt: asString(row['created_at'], new Date().toISOString()),
    updatedAt: asString(row['updated_at'], new Date().toISOString()),
  };
}

export function mapPublicPageRow(row: Row, sections: BirthdaySection[], media: MediaAsset[]): PublicBirthdayPage {
  const page = mapPageRow({ ...row, owner_id: undefined }, sections, media);
  const { ownerId: _ownerId, ...publicPage } = page;
  return publicPage;
}

export function mapSummaryRow(row: Row): BirthdayPageSummary {
  const embedded = Array.isArray(row['media_assets']) ? (row['media_assets'] as Row[]) : [];
  const imageCount = embedded.filter((item) => item['kind'] === 'image').length;
  const audioCount = embedded.filter((item) => item['kind'] === 'audio').length;
  const page = mapPageRow(row, [], []);
  const summary = createSummary(page);
  return { ...summary, imageCount, audioCount };
}

export function mapActivityRow(row: Row): ActivityEvent {
  const known = [
    'created',
    'published',
    'unpublished',
    'duplicated',
    'archived',
    'restored',
    'deleted',
  ] as const;
  const rawType = asString(row['event_type']);
  const type = (known as readonly string[]).includes(rawType) ? (rawType as ActivityEvent['type']) : 'created';
  return {
    id: asString(row['id']),
    ownerId: asString(row['owner_id']),
    birthdayPageId: asNullableString(row['birthday_page_id']),
    type,
    message: asString(row['message']),
    createdAt: asString(row['created_at'], new Date().toISOString()),
  };
}

export function sectionToRow(section: BirthdaySection, pageId: string): Row {
  return {
    id: section.id,
    birthday_page_id: pageId,
    section_type: section.type,
    config: section.config,
    visible: section.visible,
    display_order: section.order,
  };
}

export function mediaToRow(asset: MediaAsset): Row {
  return {
    id: asset.id,
    birthday_page_id: asset.pageId,
    kind: asset.kind,
    storage_path: asset.storagePath,
    mime_type: asset.mimeType,
    file_name: asset.fileName,
    size_bytes: asset.sizeBytes,
    width: asset.width,
    height: asset.height,
    duration_seconds: asset.durationSeconds,
    caption: asset.caption,
    display_order: asset.order,
  };
}

/** Convert an aggregate update patch into a `birthday_pages` update object. */
export function pagePatchToRow(patch: UpdateBirthdayPageInput): Row {
  const row: Row = {};
  if (patch.title !== undefined) row['title'] = patch.title;
  if (patch.recipientName !== undefined) row['recipient_name'] = patch.recipientName;
  if (patch.relationship !== undefined) row['relationship'] = patch.relationship;
  if (patch.birthdayDate !== undefined) row['birthday_date'] = patch.birthdayDate;
  if (patch.theme !== undefined) row['theme'] = patch.theme;
  if (patch.settings !== undefined) row['settings'] = patch.settings;
  return row;
}
