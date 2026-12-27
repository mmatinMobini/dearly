import type { ThemeConfig } from '@/features/themes/model/types';

export const BIRTHDAY_STATUSES = ['draft', 'published', 'archived'] as const;
export type BirthdayStatus = (typeof BIRTHDAY_STATUSES)[number];

export const SECTION_TYPES = ['opening', 'gift', 'cake', 'gallery', 'voice', 'letter', 'closing'] as const;
export type SectionType = (typeof SECTION_TYPES)[number];

export interface SectionConfigMap {
  opening: { eyebrow: string; title: string; message: string };
  gift: { title: string; prompt: string; revealMessage: string };
  cake: { title: string; subtitle: string; candleCount: number; wishMessage: string };
  gallery: { title: string; subtitle: string };
  voice: { title: string; subtitle: string };
  letter: { title: string; salutation: string; body: string; signoff: string };
  closing: { title: string; message: string; signature: string };
}

export type SectionConfig = SectionConfigMap[SectionType];

export interface SectionMeta {
  label: string;
  description: string;
}

export type BirthdaySection = {
  [K in SectionType]: {
    id: string;
    pageId: string;
    type: K;
    visible: boolean;
    order: number;
    config: SectionConfigMap[K];
  };
}[SectionType];

export type BirthdaySectionOf<T extends SectionType> = Extract<BirthdaySection, { type: T }>;

export interface BirthdaySettings {
  voiceMediaId: string | null;
  musicMediaId: string | null;
  musicTitle: string | null;
  /** Playback volume from 0 to 1. Applied once the visitor starts audio. */
  musicVolume: number;
}

export const MEDIA_KINDS = ['image', 'audio'] as const;
export type MediaKind = (typeof MEDIA_KINDS)[number];

export interface MediaAsset {
  id: string;
  pageId: string;
  kind: MediaKind;
  storagePath: string;
  mimeType: string;
  fileName: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  durationSeconds: number | null;
  caption: string;
  order: number;
  createdAt: string;
}

export interface ResolvedMediaAsset extends MediaAsset {
  /** Time-limited signed URL (Supabase) or object URL (local demo). Null when resolution failed. */
  url: string | null;
}

export interface BirthdayPage {
  id: string;
  ownerId: string;
  title: string;
  recipientName: string;
  relationship: string | null;
  birthdayDate: string | null;
  shareToken: string;
  status: BirthdayStatus;
  theme: ThemeConfig;
  settings: BirthdaySettings;
  sections: BirthdaySection[];
  media: MediaAsset[];
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Aggregate with resolved media URLs, used by studio, wizard and previews. */
export interface BirthdayPageView extends Omit<BirthdayPage, 'media'> {
  media: ResolvedMediaAsset[];
}

export interface BirthdayPageSummary {
  id: string;
  title: string;
  recipientName: string;
  relationship: string | null;
  birthdayDate: string | null;
  status: BirthdayStatus;
  shareToken: string;
  theme: ThemeConfig;
  imageCount: number;
  audioCount: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type ActivityType =
  | 'created'
  | 'published'
  | 'unpublished'
  | 'duplicated'
  | 'archived'
  | 'restored'
  | 'deleted';

export interface ActivityEvent {
  id: string;
  ownerId: string;
  birthdayPageId: string | null;
  type: ActivityType;
  message: string;
  createdAt: string;
}

export interface CreateBirthdayPageInput {
  id: string;
  title: string;
  recipientName: string;
  relationship: string | null;
  birthdayDate: string | null;
  shareToken: string;
  theme: ThemeConfig;
  settings: BirthdaySettings;
  sections: BirthdaySection[];
  media: MediaAsset[];
}

export interface UpdateBirthdayPageInput {
  title?: string;
  recipientName?: string;
  relationship?: string | null;
  birthdayDate?: string | null;
  theme?: ThemeConfig;
  settings?: BirthdaySettings;
  sections?: BirthdaySection[];
}

/** Privacy-filtered page returned by the public data path (no owner id). */
export type PublicBirthdayPage = Omit<BirthdayPage, 'ownerId'>;

export interface PublicExperience {
  page: {
    id: string;
    title: string;
    recipientName: string;
    birthdayDate: string | null;
    theme: ThemeConfig;
    settings: BirthdaySettings;
    publishedAt: string | null;
  };
  sections: BirthdaySection[];
  allSections: BirthdaySection[];
  gallery: ResolvedMediaAsset[];
  voice: ResolvedMediaAsset | null;
  music: ResolvedMediaAsset | null;
}

export interface CreateMediaInput {
  id: string;
  pageId: string;
  kind: MediaKind;
  storagePath: string;
  mimeType: string;
  fileName: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  durationSeconds: number | null;
  caption: string;
  order: number;
}

export interface UpdateMediaInput {
  caption?: string;
  displayOrder?: number;
}
