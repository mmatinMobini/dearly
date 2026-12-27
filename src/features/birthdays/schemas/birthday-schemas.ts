import { z } from 'zod';
import { LIMITS } from '@/shared/constants/app';
import { isValidDateOnly, isNotFutureDate } from '@/shared/utils/date';

export const recipientStepSchema = z.object({
  recipientName: z
    .string()
    .trim()
    .min(1, 'Tell us who this birthday is for.')
    .max(LIMITS.recipientNameMax, `Keep the name under ${LIMITS.recipientNameMax} characters.`),
  relationship: z
    .string()
    .trim()
    .max(LIMITS.relationshipMax, `Keep this under ${LIMITS.relationshipMax} characters.`),
});

export type RecipientStepValues = z.infer<typeof recipientStepSchema>;

export const birthdayDetailsSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Give this birthday a title.')
    .max(LIMITS.titleMax, `Keep the title under ${LIMITS.titleMax} characters.`),
  birthdayDate: z
    .string()
    .min(1, 'Choose the birthday date.')
    .refine((value) => isValidDateOnly(value), 'Enter a valid date.')
    .refine((value) => {
      const year = Number(value.slice(0, 4));
      return year >= 1900;
    }, 'Enter a year from 1900 onward.')
    .refine((value) => isNotFutureDate(value), 'The birthday date can’t be in the future.'),
});

export type BirthdayDetailsValues = z.infer<typeof birthdayDetailsSchema>;

export const messageStepSchema = z.object({
  eyebrow: z.string().trim().max(80, 'Keep this under 80 characters.'),
  openingTitle: z.string().trim().min(1, 'Add a title for the opening note.').max(120, 'Keep this under 120 characters.'),
  openingMessage: z
    .string()
    .trim()
    .min(1, 'Write a short opening message.')
    .max(1200, 'Keep the opening note under 1200 characters.'),
  letterSalutation: z.string().trim().max(100, 'Keep this under 100 characters.'),
  letterBody: z
    .string()
    .trim()
    .min(1, 'Write your letter.')
    .max(5000, 'Keep the letter under 5000 characters.'),
  letterSignoff: z.string().trim().max(100, 'Keep this under 100 characters.'),
});

export type MessageStepValues = z.infer<typeof messageStepSchema>;

export const captionSchema = z
  .string()
  .trim()
  .max(LIMITS.captionMax, `Captions can be up to ${LIMITS.captionMax} characters.`);

export function makeDefaultTitle(recipientName: string): string {
  const name = recipientName.trim() || 'Someone special';
  return `${name}’s birthday`.slice(0, LIMITS.titleMax);
}
