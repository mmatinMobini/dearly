import { describe, expect, it } from 'vitest';
import {
  attachMediaUrls,
  buildPublicExperienceFromView,
  computeOverviewStats,
  createSummary,
  duplicateTitle,
  findSection,
  getAudioAssets,
  getImageAssets,
  getSectionConfig,
  normalizeSettings,
  orderedSections,
  sortActivities,
  stripResolvedMedia,
  visibleSections,
} from '@/features/birthdays/utils/page-helpers';
import { clampCandleCount, clampVolume, DEFAULT_SETTINGS } from '@/features/birthdays/model/defaults';
import type { ActivityEvent, BirthdayPageSummary } from '@/features/birthdays/model/types';
import { findSectionOf, makeMediaAsset, makePageView, makeStoredPage, makeSummary } from '../fixtures';

describe('createSummary / computeOverviewStats', () => {
  it('counts media by kind and drops resolved URLs', () => {
    const page = makePageView({
      media: [
        makeMediaAsset({ id: 'img-1', order: 0 }),
        makeMediaAsset({ id: 'img-2', order: 1 }),
        makeMediaAsset({ id: 'aud-1', kind: 'audio', order: 0, url: 'blob:audio' }),
      ],
    });
    const summary = createSummary(makeStoredPage(page));
    expect(summary.imageCount).toBe(2);
    expect(summary.audioCount).toBe(1);
    expect(summary).not.toHaveProperty('media');
    expect(summary).not.toHaveProperty('ownerId');
  });

  it('computes overview stats for active and archived pages', () => {
    const summaries: BirthdayPageSummary[] = [
      makeSummary({ id: 'a', status: 'published', media: [makeMediaAsset()] }),
      makeSummary({ id: 'b', status: 'draft', media: [makeMediaAsset({ kind: 'audio' })] }),
      makeSummary({ id: 'c', status: 'archived', media: [makeMediaAsset(), makeMediaAsset()] }),
    ];
    const stats = computeOverviewStats(summaries, 2);
    expect(stats).toEqual({
      total: 2,
      active: 2,
      published: 1,
      drafts: 1,
      archived: 1,
      upcomingIn30Days: 2,
      mediaCount: 2,
    });
  });
});

describe('section helpers', () => {
  it('finds sections and typed configs with fallbacks', () => {
    const page = makePageView();
    const opening = findSection(page.sections, 'opening');
    expect(opening?.type).toBe('opening');
    expect(findSection(page.sections, 'opening')).toBe(opening);

    const config = getSectionConfig(page.sections, 'letter', {
      title: 'fallback',
      salutation: '',
      body: '',
      signoff: '',
    });
    expect(config.title).toBe('A letter for you');

    const missing = getSectionConfig([], 'cake', {
      title: 'Fallback cake',
      subtitle: '',
      candleCount: 3,
      wishMessage: '',
    });
    expect(missing.title).toBe('Fallback cake');
  });

  it('orders and filters sections by order and visibility', () => {
    const page = makePageView();
    const shuffled = [...page.sections].reverse().map((section, index) => ({ ...section, order: index }));
    const ordered = orderedSections(shuffled as typeof page.sections);
    expect(ordered.map((section) => section.order)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(ordered[0]?.type).toBe('closing');

    const hidden = page.sections.map((section) =>
      section.type === 'letter' ? ({ ...section, visible: false } as typeof section) : section,
    );
    const visible = visibleSections(hidden);
    expect(visible.map((section) => section.type)).not.toContain('letter');
    expect(visible).toHaveLength(6);
  });
});

describe('normalizeSettings / clamp helpers', () => {
  it('fills defaults and clamps the music volume', () => {
    expect(normalizeSettings(undefined)).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings({ musicVolume: 2, voiceMediaId: 'v1' })).toEqual({
      voiceMediaId: 'v1',
      musicMediaId: null,
      musicTitle: null,
      musicVolume: 1,
    });
    expect(normalizeSettings({ musicVolume: -1 }).musicVolume).toBe(0);
    expect(normalizeSettings({ musicVolume: Number.NaN }).musicVolume).toBe(0.55);
    expect(normalizeSettings({ musicTitle: '   ' }).musicTitle).toBeNull();
    expect(normalizeSettings({ musicTitle: '  Our song  ' }).musicTitle).toBe('Our song');
  });

  it('clamps candle counts and volumes', () => {
    expect(clampCandleCount(0)).toBe(1);
    expect(clampCandleCount(20)).toBe(9);
    expect(clampCandleCount(4.6)).toBe(5);
    expect(clampCandleCount(Number.NaN)).toBe(5);
    expect(clampVolume(0.3)).toBe(0.3);
    expect(clampVolume(5)).toBe(1);
    expect(clampVolume(Number.NaN)).toBe(0.55);
  });
});

describe('stripResolvedMedia / attachMediaUrls', () => {
  it('removes URLs when persisting', () => {
    const page = makePageView({ media: [makeMediaAsset({ id: 'img-1' })] });
    const stripped = stripResolvedMedia(page);
    expect(stripped.media[0]).not.toHaveProperty('url');
    expect(page.media[0]?.url).toBe('blob:dearly-test-media');
  });

  it('attaches resolved URLs by storage path', () => {
    const stored = makeStoredPage(
      makePageView({
        media: [
          makeMediaAsset({ id: 'a', storagePath: 'owner-1/page-1/a.jpg' }),
          makeMediaAsset({ id: 'b', storagePath: 'owner-1/page-1/b.jpg' }),
        ],
      }),
    );
    const attached = attachMediaUrls(stored, { 'owner-1/page-1/a.jpg': 'https://signed/a' });
    expect(attached.media[0]?.url).toBe('https://signed/a');
    expect(attached.media[1]?.url).toBeNull();
  });
});

describe('buildPublicExperienceFromView', () => {
  it('resolves gallery order, voice, music, and visible sections', () => {
    const media = [
      makeMediaAsset({ id: 'img-b', storagePath: 'b.jpg', order: 2 }),
      makeMediaAsset({ id: 'img-a', storagePath: 'a.jpg', order: 0 }),
      makeMediaAsset({ id: 'voice-1', kind: 'audio', storagePath: 'v.webm', order: 0 }),
      makeMediaAsset({ id: 'music-1', kind: 'audio', storagePath: 'm.mp3', order: 1 }),
    ];
    const page = makePageView({
      media,
      settings: {
        voiceMediaId: 'voice-1',
        musicMediaId: 'music-1',
        musicTitle: 'Our song',
        musicVolume: 0.4,
      },
    });
    page.sections = page.sections.map((section) =>
      section.type === 'gift' ? ({ ...section, visible: false } as typeof section) : section,
    );

    const experience = buildPublicExperienceFromView(page);
    expect(experience.gallery.map((asset) => asset.id)).toEqual(['img-a', 'img-b']);
    expect(experience.voice?.id).toBe('voice-1');
    expect(experience.music?.id).toBe('music-1');
    expect(experience.sections.map((section) => section.type)).not.toContain('gift');
    expect(experience.allSections).toHaveLength(7);
    expect(experience.page).not.toHaveProperty('ownerId');
    expect(experience.page.title).toBe('Maya’s Golden Hour');
  });

  it('returns null audio when settings point at missing or other-kind assets', () => {
    const page = makePageView({
      media: [makeMediaAsset({ id: 'img-a', kind: 'image' })],
      settings: {
        voiceMediaId: 'img-a',
        musicMediaId: 'missing',
        musicTitle: null,
        musicVolume: 0.55,
      },
    });
    const experience = buildPublicExperienceFromView(page);
    expect(experience.voice).toBeNull();
    expect(experience.music).toBeNull();
  });
});

describe('misc helpers', () => {
  it('builds duplicate titles within the limit', () => {
    expect(duplicateTitle('Maya’s Golden Hour')).toBe('Copy of Maya’s Golden Hour');
    expect(duplicateTitle('x'.repeat(200)).length).toBeLessThanOrEqual(120);
  });

  it('sorts activities newest first', () => {
    const events: ActivityEvent[] = [
      { id: '1', ownerId: 'o', birthdayPageId: null, type: 'created', message: 'old', createdAt: '2026-01-01T00:00:00.000Z' },
      { id: '2', ownerId: 'o', birthdayPageId: null, type: 'published', message: 'new', createdAt: '2026-03-01T00:00:00.000Z' },
    ];
    expect(sortActivities(events).map((event) => event.id)).toEqual(['2', '1']);
  });

  it('splits audio and image assets sorted by order', () => {
    const page = makePageView({
      media: [
        makeMediaAsset({ id: 'img-2', order: 1 }),
        makeMediaAsset({ id: 'img-1', order: 0 }),
        makeMediaAsset({ id: 'aud-2', kind: 'audio', order: 1 }),
        makeMediaAsset({ id: 'aud-1', kind: 'audio', order: 0 }),
      ],
    });
    expect(getImageAssets(page).map((asset) => asset.id)).toEqual(['img-1', 'img-2']);
    expect(getAudioAssets(page).map((asset) => asset.id)).toEqual(['aud-1', 'aud-2']);
    expect(findSectionOf(page, 'cake').config.candleCount).toBe(5);
  });
});
