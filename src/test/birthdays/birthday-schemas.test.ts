import { describe, expect, it } from 'vitest';
import {
  birthdayDetailsSchema,
  captionSchema,
  makeDefaultTitle,
  messageStepSchema,
  recipientStepSchema,
} from '@/features/birthdays/schemas/birthday-schemas';

describe('recipientStepSchema', () => {
  it('accepts and trims a recipient', () => {
    const result = recipientStepSchema.safeParse({ recipientName: '  Maya  ', relationship: ' Partner ' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.recipientName).toBe('Maya');
      expect(result.data.relationship).toBe('Partner');
    }
  });

  it('requires a recipient name within limits', () => {
    expect(recipientStepSchema.safeParse({ recipientName: '  ', relationship: '' }).success).toBe(false);
    expect(recipientStepSchema.safeParse({ recipientName: 'x'.repeat(81), relationship: '' }).success).toBe(false);
    expect(recipientStepSchema.safeParse({ recipientName: 'Maya', relationship: 'x'.repeat(41) }).success).toBe(false);
  });
});

describe('birthdayDetailsSchema', () => {
  const valid = { title: 'Maya’s Golden Hour', birthdayDate: '1994-03-12' };

  it('accepts a valid title and past date', () => {
    expect(birthdayDetailsSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects short titles', () => {
    const result = birthdayDetailsSchema.safeParse({ ...valid, title: ' A ' });
    expect(result.success).toBe(false);
  });

  it('rejects invalid, future, and pre-1900 dates', () => {
    expect(birthdayDetailsSchema.safeParse({ ...valid, birthdayDate: '' }).success).toBe(false);
    expect(birthdayDetailsSchema.safeParse({ ...valid, birthdayDate: '2026-02-30' }).success).toBe(false);
    expect(birthdayDetailsSchema.safeParse({ ...valid, birthdayDate: '1899-12-31' }).success).toBe(false);
    const future = new Date();
    future.setDate(future.getDate() + 2);
    const futureValue = `${future.getFullYear()}-${String(future.getMonth() + 1).padStart(2, '0')}-${String(
      future.getDate(),
    ).padStart(2, '0')}`;
    const result = birthdayDetailsSchema.safeParse({ ...valid, birthdayDate: futureValue });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toContain('can’t be in the future');
    }
  });
});

describe('messageStepSchema', () => {
  const valid = {
    eyebrow: 'A note',
    openingTitle: 'Happy birthday',
    openingMessage: 'So glad you’re here.',
    letterSalutation: 'Dear Maya,',
    letterBody: 'A letter body.',
    letterSignoff: 'With love,',
  };

  it('accepts complete copy and trims it', () => {
    const result = messageStepSchema.safeParse({ ...valid, eyebrow: '  A note  ' });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.eyebrow).toBe('A note');
  });

  it('requires opening copy and letter body', () => {
    expect(messageStepSchema.safeParse({ ...valid, openingTitle: '' }).success).toBe(false);
    expect(messageStepSchema.safeParse({ ...valid, openingMessage: ' ' }).success).toBe(false);
    expect(messageStepSchema.safeParse({ ...valid, letterBody: '' }).success).toBe(false);
  });
});

describe('captionSchema and makeDefaultTitle', () => {
  it('limits captions to 240 characters after trimming', () => {
    expect(captionSchema.safeParse('  Golden hour  ').success).toBe(true);
    expect(captionSchema.safeParse('x'.repeat(241)).success).toBe(false);
  });

  it('derives a friendly default title', () => {
    expect(makeDefaultTitle('Maya')).toBe('Maya’s birthday');
    expect(makeDefaultTitle('  ')).toBe('Someone special’s birthday');
    expect(makeDefaultTitle('x'.repeat(200)).length).toBeLessThanOrEqual(120);
  });
});
