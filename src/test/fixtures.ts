import { createDefaultSections, DEFAULT_SETTINGS } from '@/features/birthdays/model/defaults';
import type {
  BirthdayPage,
  BirthdayPageView,
  BirthdaySectionOf,
  ResolvedMediaAsset,
  SectionType,
} from '@/features/birthdays/model/types';
import { createSummary } from '@/features/birthdays/utils/page-helpers';
import { cloneTheme, DEFAULT_THEME } from '@/features/themes/model/presets';
import { generateShareToken } from '@/shared/utils/share-token';

export const FIXED_NOW = '2026-06-15T10:00:00.000Z';

/** Builds a complete, publish-ready birthday page view for tests. */
export function makePageView(overrides: Partial<BirthdayPageView> = {}): BirthdayPageView {
  const id = overrides.id ?? 'page-1';
  return {
    id,
    ownerId: 'owner-1',
    title: 'Maya’s Golden Hour',
    recipientName: 'Maya',
    relationship: 'Partner',
    birthdayDate: '1994-03-12',
    shareToken: generateShareToken(),
    status: 'draft',
    theme: cloneTheme(DEFAULT_THEME),
    settings: { ...DEFAULT_SETTINGS },
    sections: createDefaultSections(id, 'Maya'),
    media: [],
    publishedAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
    ...overrides,
  };
}

/** Repo-level page (media without resolved URLs). */
export function makeStoredPage(view: BirthdayPageView): BirthdayPage {
  return {
    ...view,
    media: view.media.map(({ url: _url, ...asset }) => asset),
  };
}

export function makeSummary(overrides: Partial<BirthdayPageView> = {}) {
  return createSummary(makeStoredPage(makePageView(overrides)));
}

export function makeMediaAsset(overrides: Partial<ResolvedMediaAsset> = {}): ResolvedMediaAsset {
  return {
    id: 'media-1',
    pageId: 'page-1',
    kind: 'image',
    storagePath: 'owner-1/page-1/media-1.jpg',
    mimeType: 'image/jpeg',
    fileName: 'photo.jpg',
    sizeBytes: 2048,
    width: 1200,
    height: 800,
    durationSeconds: null,
    caption: '',
    order: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
    url: 'blob:dearly-test-media',
    ...overrides,
  };
}

export function findSectionOf<T extends SectionType>(
  page: BirthdayPageView,
  type: T,
): BirthdaySectionOf<T> {
  const section = page.sections.find((item): item is BirthdaySectionOf<T> => item.type === type);
  if (!section) throw new Error(`Missing section: ${type}`);
  return section;
}
