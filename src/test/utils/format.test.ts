import { describe, expect, it } from 'vitest';
import {
  firstNameOf,
  formatDuration,
  formatRelativeTime,
  getInitials,
  pluralize,
  stripHtmlLike,
  truncate,
} from '@/shared/utils/format';

describe('formatRelativeTime', () => {
  it('returns an em dash for missing or invalid timestamps', () => {
    expect(formatRelativeTime(null)).toBe('—');
    expect(formatRelativeTime(undefined)).toBe('—');
    expect(formatRelativeTime('not-a-date')).toBe('—');
  });

  it('formats a past timestamp with a suffix', () => {
    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
    expect(formatRelativeTime(threeDaysAgo)).toBe('3 days ago');
  });
});

describe('getInitials', () => {
  it('uses first and last name initials', () => {
    expect(getInitials('Maya Chen')).toBe('MC');
    expect(getInitials('mary jane watson')).toBe('MW');
    expect(getInitials('maya')).toBe('M');
  });

  it('falls back to a question mark for empty names', () => {
    expect(getInitials('')).toBe('?');
    expect(getInitials('   ')).toBe('?');
  });
});

describe('firstNameOf', () => {
  it('returns the first word', () => {
    expect(firstNameOf('Maya Chen')).toBe('Maya');
    expect(firstNameOf('  Theo  ')).toBe('Theo');
    expect(firstNameOf('')).toBe('');
  });
});

describe('truncate', () => {
  it('leaves short values untouched', () => {
    expect(truncate('Hello', 10)).toBe('Hello');
    expect(truncate('Hello', 5)).toBe('Hello');
  });

  it('truncates with an ellipsis within the limit', () => {
    const result = truncate('Hello world', 8);
    expect(result).toBe('Hello w…');
    expect(result.length).toBe(8);
  });

  it('handles tiny limits', () => {
    expect(truncate('Hello', 1)).toBe('…');
  });
});

describe('pluralize', () => {
  it('handles singular, default plural, and custom plural', () => {
    expect(pluralize(1, 'day')).toBe('day');
    expect(pluralize(2, 'day')).toBe('days');
    expect(pluralize(0, 'day')).toBe('days');
    expect(pluralize(2, 'entry', 'entries')).toBe('entries');
    expect(pluralize(1, 'entry', 'entries')).toBe('entry');
  });
});

describe('formatDuration', () => {
  it('formats seconds as m:ss', () => {
    expect(formatDuration(0)).toBe('0:00');
    expect(formatDuration(9)).toBe('0:09');
    expect(formatDuration(65)).toBe('1:05');
    expect(formatDuration(3599)).toBe('59:59');
  });

  it('guards against invalid values', () => {
    expect(formatDuration(-4)).toBe('0:00');
    expect(formatDuration(Number.NaN)).toBe('0:00');
    expect(formatDuration(Number.POSITIVE_INFINITY)).toBe('0:00');
  });
});

describe('stripHtmlLike', () => {
  it('removes angle-bracket tags', () => {
    expect(stripHtmlLike('<b>Hi</b> there <script>x</script>')).toBe('Hi there x');
    expect(stripHtmlLike('plain text')).toBe('plain text');
  });
});
