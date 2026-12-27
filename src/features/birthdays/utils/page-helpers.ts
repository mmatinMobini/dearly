import { truncate } from '@/shared/utils/format';
import { LIMITS } from '@/shared/constants/app';
import type {
  ActivityEvent,
  BirthdayPage,
  BirthdayPageSummary,
  BirthdayPageView,
  BirthdaySection,
  BirthdaySectionOf,
  BirthdaySettings,
  MediaAsset,
  ResolvedMediaAsset,
  SectionConfigMap,
  SectionType,
} from '../model/types';
import { sortSections } from '../model/defaults';

export interface OverviewStats {
  total: number;
  active: number;
  published: number;
  drafts: number;
  archived: number;
  upcomingIn30Days: number;
  mediaCount: number;
}

export function createSummary(page: BirthdayPage): BirthdayPageSummary {
  return {
    id: page.id,
    title: page.title,
    recipientName: page.recipientName,
    relationship: page.relationship,
    birthdayDate: page.birthdayDate,
    status: page.status,
    shareToken: page.shareToken,
    theme: page.theme,
    imageCount: page.media.filter((asset) => asset.kind === 'image').length,
    audioCount: page.media.filter((asset) => asset.kind === 'audio').length,
    publishedAt: page.publishedAt,
    createdAt: page.createdAt,
    updatedAt: page.updatedAt,
  };
}

export function computeOverviewStats(
  summaries: BirthdayPageSummary[],
  upcomingIn30Days: number,
): OverviewStats {
  const active = summaries.filter((page) => page.status !== 'archived');
  return {
    total: active.length,
    active: active.length,
    published: active.filter((page) => page.status === 'published').length,
    drafts: active.filter((page) => page.status === 'draft').length,
    archived: summaries.filter((page) => page.status === 'archived').length,
    upcomingIn30Days,
    mediaCount: active.reduce((sum, page) => sum + page.imageCount + page.audioCount, 0),
  };
}

export function findSection<T extends SectionType>(
  sections: BirthdaySection[],
  type: T,
): BirthdaySectionOf<T> | undefined {
  return sections.find((section): section is BirthdaySectionOf<T> => section.type === type);
}

export function getSectionConfig<T extends SectionType>(
  sections: BirthdaySection[],
  type: T,
  fallback: SectionConfigMap[T],
): SectionConfigMap[T] {
  return (findSection(sections, type)?.config as SectionConfigMap[T] | undefined) ?? fallback;
}

export function orderedSections(sections: BirthdaySection[]): BirthdaySection[] {
  return sortSections(sections);
}

export function visibleSections(sections: BirthdaySection[]): BirthdaySection[] {
  return sortSections(sections).filter((section) => section.visible);
}

/** Merge settings with defaults/normalization. */
export function normalizeSettings(input: Partial<BirthdaySettings> | null | undefined): BirthdaySettings {
  const volume = typeof input?.musicVolume === 'number' && Number.isFinite(input.musicVolume)
    ? Math.min(1, Math.max(0, input.musicVolume))
    : 0.55;
  const trimmedTitle = typeof input?.musicTitle === 'string' ? input.musicTitle.trim() : '';
  return {
    voiceMediaId: typeof input?.voiceMediaId === 'string' ? input.voiceMediaId : null,
    musicMediaId: typeof input?.musicMediaId === 'string' ? input.musicMediaId : null,
    musicTitle: trimmedTitle ? trimmedTitle.slice(0, LIMITS.musicTitleMax) : null,
    musicVolume: volume,
  };
}

/** Strip resolved URLs so the aggregate is persistence-ready. */
export function stripResolvedMedia(page: BirthdayPageView): BirthdayPage {
  return {
    ...page,
    media: page.media.map(({ url: _url, ...asset }) => asset),
  };
}

export function buildPublicExperienceFromView(page: BirthdayPageView) {
  const sections = sortSections(page.sections);
  const images = page.media
    .filter((asset) => asset.kind === 'image')
    .sort((a, b) => a.order - b.order);
  const audio = page.media.filter((asset) => asset.kind === 'audio');

  const voice = page.settings.voiceMediaId
    ? (audio.find((asset) => asset.id === page.settings.voiceMediaId) ?? null)
    : null;
  const music = page.settings.musicMediaId
    ? (audio.find((asset) => asset.id === page.settings.musicMediaId) ?? null)
    : null;

  return {
    page: {
      id: page.id,
      title: page.title,
      recipientName: page.recipientName,
      birthdayDate: page.birthdayDate,
      theme: page.theme,
      settings: page.settings,
      publishedAt: page.publishedAt,
    },
    sections: sections.filter((section) => section.visible),
    allSections: sections,
    gallery: images,
    voice,
    music,
  };
}

export function duplicateTitle(title: string): string {
  return truncate(`Copy of ${title}`, LIMITS.titleMax);
}

/** Attach resolved media URLs to any page-shaped aggregate, keyed by storage path. */
export function attachMediaUrls<T extends { media: MediaAsset[] }>(
  page: T,
  urls: Record<string, string>,
): Omit<T, 'media'> & { media: ResolvedMediaAsset[] } {
  const media: ResolvedMediaAsset[] = page.media.map((asset) => ({
    ...asset,
    url: urls[asset.storagePath] ?? null,
  }));
  return { ...page, media } as Omit<T, 'media'> & { media: ResolvedMediaAsset[] };
}

export function sortActivities(events: ActivityEvent[]): ActivityEvent[] {
  return [...events].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getAudioAssets(page: BirthdayPageView): ResolvedMediaAsset[] {
  return page.media.filter((asset) => asset.kind === 'audio').sort((a, b) => a.order - b.order);
}

export function getImageAssets(page: BirthdayPageView): ResolvedMediaAsset[] {
  return page.media.filter((asset) => asset.kind === 'image').sort((a, b) => a.order - b.order);
}
