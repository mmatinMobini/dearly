import { describe, expect, it } from 'vitest';
import { DEFAULT_THEME } from '@/features/themes/model/presets';
import {
  mapActivityRow,
  mapMediaRow,
  mapPageRow,
  mapPublicPageRow,
  mapSectionRow,
  mapSummaryRow,
  mediaToRow,
  pagePatchToRow,
  sectionToRow,
} from '@/infrastructure/supabase/mappers';

const pageRow = {
  id: '11111111-1111-4111-8111-111111111111',
  owner_id: '22222222-2222-4222-8222-222222222222',
  title: 'Maya’s Golden Hour',
  recipient_name: 'Maya',
  relationship: 'Partner',
  birthday_date: '1994-03-12',
  share_token: 'abcdefghijklmnopqrstuvwx',
  status: 'published',
  theme: {
    presetId: 'golden-hour',
    colors: { canvas: '#F6E7CF', surface: '#FFF8EC', ink: '#3A2A1A', accent: '#93431B' },
    background: 'burst',
    headingFont: 'romantic',
    bodyFont: 'serif',
    corners: 'editorial',
    motion: 'gentle',
  },
  settings: { voiceMediaId: 'voice-1', musicMediaId: null, musicTitle: '  Our song  ', musicVolume: 0.4 },
  published_at: '2026-05-01T10:00:00.000Z',
  created_at: '2026-04-01T10:00:00.000Z',
  updated_at: '2026-05-01T10:00:00.000Z',
};

const openingRow = {
  id: 'sec-opening',
  birthday_page_id: pageRow.id,
  section_type: 'opening',
  config: { eyebrow: 'Hello', title: 'Happy birthday, Maya.', message: 'So glad you’re here.' },
  visible: true,
  display_order: 2,
  created_at: '2026-04-01T10:00:00.000Z',
  updated_at: '2026-04-01T10:00:00.000Z',
};

const closingRow = {
  id: 'sec-closing',
  birthday_page_id: pageRow.id,
  section_type: 'closing',
  config: { title: 'Happy birthday, Maya.', message: 'Cheers!', signature: 'With love' },
  visible: true,
  display_order: 0,
};

const imageRow = {
  id: 'img-1',
  birthday_page_id: pageRow.id,
  kind: 'image',
  storage_path: `${pageRow.owner_id}/${pageRow.id}/img-1.jpg`,
  mime_type: 'image/jpeg',
  file_name: 'sunset.jpg',
  size_bytes: 4096,
  width: 1200,
  height: 800,
  duration_seconds: null,
  caption: 'Golden hour',
  display_order: 1,
  created_at: '2026-04-02T10:00:00.000Z',
  updated_at: '2026-04-02T10:00:00.000Z',
};

describe('mapSectionRow', () => {
  it('maps a section row and merges stored config over defaults', () => {
    const section = mapSectionRow(openingRow);
    expect(section).not.toBeNull();
    expect(section?.type).toBe('opening');
    expect(section?.pageId).toBe(pageRow.id);
    expect(section?.order).toBe(2);
    expect(section?.visible).toBe(true);
    if (section?.type === 'opening') {
      expect(section.config).toEqual({ eyebrow: 'Hello', title: 'Happy birthday, Maya.', message: 'So glad you’re here.' });
    }
  });

  it('fills missing config fields from defaults', () => {
    const section = mapSectionRow({ ...openingRow, config: { title: 'Only a title' } });
    expect(section?.type).toBe('opening');
    if (section?.type === 'opening') {
      expect(section.config.title).toBe('Only a title');
      expect(section.config.eyebrow).toBe('A little something for you');
      expect(section.config.message.length).toBeGreaterThan(10);
    }
  });

  it('clamps cake candle counts and tolerates bad config shapes', () => {
    const cake = mapSectionRow({
      ...openingRow,
      section_type: 'cake',
      config: { title: 'Wish', candleCount: 99 },
    });
    expect(cake?.type).toBe('cake');
    if (cake?.type === 'cake') {
      expect(cake.config.candleCount).toBe(9);
      expect(cake.config.subtitle.length).toBeGreaterThan(5);
    }

    const malformed = mapSectionRow({ ...openingRow, config: 'not-an-object' });
    expect(malformed?.type).toBe('opening');
  });

  it('preserves visibility flags and drops unknown section types', () => {
    const hidden = mapSectionRow({ ...closingRow, visible: false });
    expect(hidden?.visible).toBe(false);
    expect(mapSectionRow({ ...openingRow, section_type: 'fireworks' })).toBeNull();
  });
});

describe('mapMediaRow', () => {
  it('maps all columns', () => {
    const asset = mapMediaRow(imageRow);
    expect(asset).toEqual({
      id: 'img-1',
      pageId: pageRow.id,
      kind: 'image',
      storagePath: imageRow.storage_path,
      mimeType: 'image/jpeg',
      fileName: 'sunset.jpg',
      sizeBytes: 4096,
      width: 1200,
      height: 800,
      durationSeconds: null,
      caption: 'Golden hour',
      order: 1,
      createdAt: '2026-04-02T10:00:00.000Z',
    });
  });

  it('maps audio fields and applies safe defaults for missing values', () => {
    const audio = mapMediaRow({
      id: 'aud-1',
      birthday_page_id: pageRow.id,
      kind: 'audio',
      storage_path: 'path.webm',
      size_bytes: 1024,
      duration_seconds: 12.5,
      display_order: 0,
    });
    expect(audio.kind).toBe('audio');
    expect(audio.durationSeconds).toBe(12.5);
    expect(audio.mimeType).toBe('application/octet-stream');
    expect(audio.fileName).toBe('file');
    expect(audio.caption).toBe('');
    expect(audio.width).toBeNull();

    const weirdKind = mapMediaRow({ ...imageRow, kind: 'video' });
    expect(weirdKind.kind).toBe('image');
  });
});

describe('mapPageRow', () => {
  it('rehydrates the aggregate and sorts sections and media by order', () => {
    const imageLate = { ...imageRow, id: 'img-2', display_order: 5 };
    const page = mapPageRow(pageRow, [mapSectionRow(openingRow)!, mapSectionRow(closingRow)!], [mapMediaRow(imageLate), mapMediaRow(imageRow)]);
    expect(page.id).toBe(pageRow.id);
    expect(page.ownerId).toBe(pageRow.owner_id);
    expect(page.status).toBe('published');
    expect(page.publishedAt).toBe('2026-05-01T10:00:00.000Z');
    expect(page.sections.map((section) => section.id)).toEqual(['sec-closing', 'sec-opening']);
    expect(page.media.map((asset) => asset.id)).toEqual(['img-1', 'img-2']);
    expect(page.theme.presetId).toBe('golden-hour');
    expect(page.settings).toEqual({
      voiceMediaId: 'voice-1',
      musicMediaId: null,
      musicTitle: 'Our song',
      musicVolume: 0.4,
    });
  });

  it('normalizes unknown status, theme, and settings', () => {
    const page = mapPageRow(
      {
        ...pageRow,
        status: 'deleted',
        theme: { presetId: 'x', colors: { canvas: 'red' } },
        settings: null,
        relationship: '',
        birthday_date: null,
        published_at: null,
      },
      [],
      [],
    );
    expect(page.status).toBe('draft');
    expect(page.theme).toEqual(DEFAULT_THEME);
    expect(page.settings.musicVolume).toBe(0.55);
    expect(page.relationship).toBeNull();
    expect(page.birthdayDate).toBeNull();
    expect(page.publishedAt).toBeNull();
  });
});

describe('mapPublicPageRow', () => {
  it('never exposes the owner id', () => {
    const page = mapPublicPageRow(pageRow, [], []);
    expect(page).not.toHaveProperty('ownerId');
    expect(page.title).toBe('Maya’s Golden Hour');
    expect(page.shareToken).toBe(pageRow.share_token);
  });

  it('tolerates payloads without owner_id', () => {
    const { owner_id: _ownerId, ...rest } = pageRow;
    const page = mapPublicPageRow(rest, [], []);
    expect(page).not.toHaveProperty('ownerId');
    expect(page.id).toBe(pageRow.id);
  });
});

describe('mapSummaryRow', () => {
  it('counts embedded media by kind', () => {
    const summary = mapSummaryRow({
      ...pageRow,
      media_assets: [{ kind: 'image' }, { kind: 'image' }, { kind: 'audio' }, { kind: 'other' }],
    });
    expect(summary.id).toBe(pageRow.id);
    expect(summary.imageCount).toBe(2);
    expect(summary.audioCount).toBe(1);
    expect(summary.status).toBe('published');
  });

  it('handles rows without embedded media', () => {
    const summary = mapSummaryRow(pageRow);
    expect(summary.imageCount).toBe(0);
    expect(summary.audioCount).toBe(0);
  });
});

describe('mapActivityRow', () => {
  it('maps known event types', () => {
    const event = mapActivityRow({
      id: 'evt-1',
      owner_id: 'owner-1',
      birthday_page_id: pageRow.id,
      event_type: 'published',
      message: 'Published “Maya’s Golden Hour”',
      created_at: '2026-05-01T10:00:00.000Z',
    });
    expect(event).toEqual({
      id: 'evt-1',
      ownerId: 'owner-1',
      birthdayPageId: pageRow.id,
      type: 'published',
      message: 'Published “Maya’s Golden Hour”',
      createdAt: '2026-05-01T10:00:00.000Z',
    });
  });

  it('falls back safely for unknown types and empty references', () => {
    const event = mapActivityRow({
      id: 'evt-2',
      owner_id: 'owner-1',
      birthday_page_id: '',
      event_type: 'exploded',
      message: 'Something happened',
    });
    expect(event.type).toBe('created');
    expect(event.birthdayPageId).toBeNull();
    expect(typeof event.createdAt).toBe('string');
  });
});

describe('row writers', () => {
  it('serializes sections and media to snake_case rows', () => {
    const section = mapSectionRow(openingRow)!;
    expect(sectionToRow(section, pageRow.id)).toEqual({
      id: 'sec-opening',
      birthday_page_id: pageRow.id,
      section_type: 'opening',
      config: openingRow.config,
      visible: true,
      display_order: 2,
    });

    const asset = mapMediaRow(imageRow);
    expect(mediaToRow(asset)).toEqual({
      id: 'img-1',
      birthday_page_id: pageRow.id,
      kind: 'image',
      storage_path: imageRow.storage_path,
      mime_type: 'image/jpeg',
      file_name: 'sunset.jpg',
      size_bytes: 4096,
      width: 1200,
      height: 800,
      duration_seconds: null,
      caption: 'Golden hour',
      display_order: 1,
    });
  });

  it('maps only defined aggregate patches', () => {
    expect(pagePatchToRow({})).toEqual({});
    expect(
      pagePatchToRow({
        title: 'New title',
        relationship: null,
        birthdayDate: '1994-03-12',
        theme: DEFAULT_THEME,
      }),
    ).toEqual({
      title: 'New title',
      relationship: null,
      birthday_date: '1994-03-12',
      theme: DEFAULT_THEME,
    });
  });
});
