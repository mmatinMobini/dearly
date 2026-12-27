import { describe, expect, it } from 'vitest';
import {
  generateShareToken,
  isValidShareToken,
  SHARE_TOKEN_BYTES,
  SHARE_TOKEN_LENGTH,
} from '@/shared/utils/share-token';

describe('generateShareToken', () => {
  it('creates a 24-character URL-safe token with no padding', () => {
    const token = generateShareToken();
    expect(token).toHaveLength(SHARE_TOKEN_LENGTH);
    expect(token).toMatch(/^[A-Za-z0-9_-]{24}$/);
    expect(token).not.toMatch(/[+/=]/);
  });

  it('is unique across many calls', () => {
    const tokens = new Set(Array.from({ length: 200 }, () => generateShareToken()));
    expect(tokens.size).toBe(200);
  });

  it('refuses to generate weak tokens', () => {
    expect(() => generateShareToken(8)).toThrow(/at least 128 bits/i);
    expect(() => generateShareToken(15)).toThrow();
    expect(SHARE_TOKEN_BYTES).toBe(18);
  });
});

describe('isValidShareToken', () => {
  it('accepts generated tokens', () => {
    expect(isValidShareToken(generateShareToken())).toBe(true);
  });

  it('rejects wrong lengths, bad characters, and empty values', () => {
    expect(isValidShareToken('a'.repeat(23))).toBe(false);
    expect(isValidShareToken('a'.repeat(25))).toBe(false);
    expect(isValidShareToken('a'.repeat(20) + '++--')).toBe(false);
    expect(isValidShareToken('a'.repeat(20) + '====')).toBe(false);
    expect(isValidShareToken('')).toBe(false);
    expect(isValidShareToken(null)).toBe(false);
    expect(isValidShareToken(undefined)).toBe(false);
  });
});
