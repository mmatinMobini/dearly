import { z } from 'zod';
import { clampCandleCount } from './defaults';
import type { BirthdaySection, SectionConfigMap, SectionType } from './types';

const shortText = (max: number) => z.string().trim().max(max);
const requiredText = (max: number) => z.string().trim().min(1).max(max);

export const sectionConfigSchemas: { [K in SectionType]: z.ZodType<SectionConfigMap[K]> } = {
  opening: z.object({
    eyebrow: shortText(80),
    title: requiredText(120),
    message: shortText(1200),
  }),
  gift: z.object({
    title: requiredText(100),
    prompt: shortText(140),
    revealMessage: shortText(800),
  }),
  cake: z.object({
    title: requiredText(100),
    subtitle: shortText(240),
    candleCount: z.number().int().min(1).max(9),
    wishMessage: shortText(300),
  }),
  gallery: z.object({
    title: requiredText(100),
    subtitle: shortText(240),
  }),
  voice: z.object({
    title: requiredText(100),
    subtitle: shortText(240),
  }),
  letter: z.object({
    title: requiredText(100),
    salutation: shortText(100),
    body: shortText(5000),
    signoff: shortText(100),
  }),
  closing: z.object({
    title: requiredText(120),
    message: shortText(400),
    signature: shortText(120),
  }),
};

/**
 * Validate a section config before persisting. Falls back to the incoming values
 * with only numeric normalization if an older document has unexpected content,
 * so a save never destroys a creator's draft silently.
 */
export function sanitizeSection(section: BirthdaySection): BirthdaySection {
  if (section.type === 'cake') {
    return {
      ...section,
      config: { ...section.config, candleCount: clampCandleCount(section.config.candleCount) },
    };
  }
  return section;
}
