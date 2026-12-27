import { createId } from '@/shared/lib/id';
import { SECTION_ORDER } from './section-meta';
import {
  type BirthdaySection,
  type BirthdaySectionOf,
  type BirthdaySettings,
  type SectionConfigMap,
  type SectionType,
} from './types';

export const DEFAULT_SETTINGS: BirthdaySettings = {
  voiceMediaId: null,
  musicMediaId: null,
  musicTitle: null,
  musicVolume: 0.55,
};

export function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_SETTINGS.musicVolume;
  return Math.min(1, Math.max(0, value));
}

export function clampCandleCount(value: number): number {
  if (!Number.isFinite(value)) return 5;
  return Math.min(9, Math.max(1, Math.round(value)));
}

export function defaultSectionConfig<T extends SectionType>(
  type: T,
  recipientName: string,
): SectionConfigMap[T] {
  const name = recipientName.trim() || 'you';
  switch (type) {
    case 'opening':
      return {
        eyebrow: 'A little something for you',
        title: `Happy birthday, ${name}.`,
        message: `Today is all about you — your laugh, the little things, and how much brighter life is with you in it. I couldn't let the day pass without making something just for you.`,
      } as SectionConfigMap[T];
    case 'gift':
      return {
        title: 'A little surprise',
        prompt: 'Open when you’re ready…',
        revealMessage: `A whole day made for celebrating you. Here’s to more memories, more laughter, and everything good ahead. Happy birthday, ${name}!`,
      } as SectionConfigMap[T];
    case 'cake':
      return {
        title: 'Make a wish',
        subtitle: 'Close your eyes, think of something wonderful, and blow out the candles.',
        candleCount: 5,
        wishMessage: 'Wish made. Now let’s make it come true.',
      } as SectionConfigMap[T];
    case 'gallery':
      return {
        title: 'Moments I keep',
        subtitle: 'A few snapshots that always make me smile.',
      } as SectionConfigMap[T];
    case 'voice':
      return {
        title: 'A note in my voice',
        subtitle: 'Press play — I wanted you to hear it from me.',
      } as SectionConfigMap[T];
    case 'letter':
      return {
        title: 'A letter for you',
        salutation: `Dear ${name},`,
        body: `I’ve been thinking about what to write, and every time I try, it comes back to the same thing: I’m so glad you’re in my life.\n\nThank you for the ordinary days that somehow became my favorite memories. For the way you listen, the way you laugh, and the way you make everything feel a little lighter.\n\nI hope this year brings you everything you’ve been quietly hoping for. You deserve all of it, and more.`,
        signoff: 'With all my love,',
      } as SectionConfigMap[T];
    case 'closing':
      return {
        title: `Happy birthday, ${name}.`,
        message: 'Here’s to a year as wonderful as you are.',
        signature: 'With love, always',
      } as SectionConfigMap[T];
  }
}

export function createSection<T extends SectionType>(
  pageId: string,
  type: T,
  recipientName: string,
  order: number,
  overrides?: Partial<SectionConfigMap[T]>,
): BirthdaySectionOf<T> {
  const config = { ...defaultSectionConfig(type, recipientName), ...overrides } as SectionConfigMap[T];
  return {
    id: createId(),
    pageId,
    type,
    visible: true,
    order,
    config,
  } as BirthdaySectionOf<T>;
}

/** Build the seven default sections in their canonical order. */
export function createDefaultSections(pageId: string, recipientName: string): BirthdaySection[] {
  return SECTION_ORDER.map((type, index) => createSection(pageId, type, recipientName, index));
}

export function sortSections(sections: BirthdaySection[]): BirthdaySection[] {
  return [...sections].sort((a, b) => a.order - b.order);
}
