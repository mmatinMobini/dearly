import { describe, expect, it } from 'vitest';
import {
  ageOnNextBirthday,
  daysUntilBirthday,
  formatBirthday,
  formatBirthdayWithYear,
  formatCountdown,
  formatDateLong,
  formatDateMedium,
  isBirthdayToday,
  isNotFutureDate,
  isValidDateOnly,
  nextBirthdayOccurrence,
  parseDateOnly,
  toDateInputValue,
} from '@/shared/utils/date';

const TODAY = new Date(2026, 11, 27, 15, 30); // Dec 27, 2026 (local)

describe('parseDateOnly / isValidDateOnly', () => {
  it('parses YYYY-MM-DD as local midnight', () => {
    const date = parseDateOnly('2026-12-27');
    expect(date).not.toBeNull();
    expect(date?.getFullYear()).toBe(2026);
    expect(date?.getMonth()).toBe(11);
    expect(date?.getDate()).toBe(27);
    expect(date?.getHours()).toBe(0);
  });

  it('rejects malformed and impossible dates', () => {
    expect(parseDateOnly('2026-2-5')).toBeNull();
    expect(parseDateOnly('2026-02-30')).toBeNull();
    expect(parseDateOnly('2026-13-01')).toBeNull();
    expect(parseDateOnly('12/27/2026')).toBeNull();
    expect(parseDateOnly('')).toBeNull();
    expect(parseDateOnly(null)).toBeNull();
    expect(parseDateOnly(undefined)).toBeNull();
  });

  it('narrows with isValidDateOnly', () => {
    expect(isValidDateOnly('1994-03-12')).toBe(true);
    expect(isValidDateOnly('1994-02-30')).toBe(false);
    expect(isValidDateOnly('')).toBe(false);
  });
});

describe('nextBirthdayOccurrence', () => {
  it('returns today when the birthday is today', () => {
    const next = nextBirthdayOccurrence('1990-12-27', TODAY);
    expect(next?.getFullYear()).toBe(2026);
    expect(next?.getMonth()).toBe(11);
    expect(next?.getDate()).toBe(27);
  });

  it('returns this year when the birthday is still ahead', () => {
    const next = nextBirthdayOccurrence('1990-12-31', TODAY);
    expect(next?.getFullYear()).toBe(2026);
    expect(next?.getDate()).toBe(31);
  });

  it('rolls over to next year once the date has passed', () => {
    const next = nextBirthdayOccurrence('1990-12-26', TODAY);
    expect(next?.getFullYear()).toBe(2027);
    expect(next?.getMonth()).toBe(11);
    expect(next?.getDate()).toBe(26);
  });

  it('ignores the stored birth year', () => {
    const a = nextBirthdayOccurrence('1950-06-01', TODAY);
    const b = nextBirthdayOccurrence('2015-06-01', TODAY);
    expect(a?.getTime()).toBe(b?.getTime());
    expect(a?.getFullYear()).toBe(2027);
  });

  it('clamps Feb 29 to Feb 28 in non-leap years and keeps it in leap years', () => {
    const nonLeap = nextBirthdayOccurrence('2000-02-29', new Date(2026, 0, 10));
    expect(nonLeap?.getMonth()).toBe(1);
    expect(nonLeap?.getDate()).toBe(28);
    expect(nonLeap?.getFullYear()).toBe(2026);

    const leap = nextBirthdayOccurrence('2000-02-29', new Date(2028, 0, 10));
    expect(leap?.getMonth()).toBe(1);
    expect(leap?.getDate()).toBe(29);
    expect(leap?.getFullYear()).toBe(2028);
  });

  it('returns null for invalid input', () => {
    expect(nextBirthdayOccurrence('not-a-date', TODAY)).toBeNull();
    expect(nextBirthdayOccurrence('', TODAY)).toBeNull();
  });
});

describe('daysUntilBirthday / isBirthdayToday', () => {
  it('returns 0 on the birthday itself regardless of time of day', () => {
    expect(daysUntilBirthday('1990-12-27', TODAY)).toBe(0);
    expect(isBirthdayToday('1990-12-27', TODAY)).toBe(true);
  });

  it('counts calendar days ahead', () => {
    expect(daysUntilBirthday('1990-12-28', TODAY)).toBe(1);
    expect(daysUntilBirthday('1991-01-01', TODAY)).toBe(5);
    expect(daysUntilBirthday('1990-12-26', TODAY)).toBe(364);
  });

  it('is false for other days and invalid dates', () => {
    expect(isBirthdayToday('1990-12-28', TODAY)).toBe(false);
    expect(isBirthdayToday('bad', TODAY)).toBe(false);
    expect(daysUntilBirthday('bad', TODAY)).toBeNull();
  });
});

describe('formatCountdown', () => {
  it('formats countdown labels', () => {
    expect(formatCountdown(null)).toBe('No date');
    expect(formatCountdown(0)).toBe('Today');
    expect(formatCountdown(-2)).toBe('Today');
    expect(formatCountdown(1)).toBe('Tomorrow');
    expect(formatCountdown(9)).toBe('In 9 days');
  });
});

describe('birthday formatting', () => {
  it('formats month and day without timezone drift', () => {
    expect(formatBirthday('1994-03-12')).toBe('March 12');
    expect(formatBirthdayWithYear('1994-03-12')).toBe('March 12, 1994');
    expect(formatBirthday('nope')).toBe('Date not set');
    expect(formatBirthday(null)).toBe('Date not set');
    expect(formatBirthdayWithYear(undefined)).toBe('Date not set');
  });

  it('formats ISO timestamps and Date objects', () => {
    const iso = new Date(2026, 11, 27, 12, 0, 0).toISOString();
    expect(formatDateMedium(iso)).toBe('Dec 27, 2026');
    expect(formatDateMedium(null)).toBe('—');
    expect(formatDateMedium('garbage')).toBe('—');
    expect(formatDateLong(new Date(2026, 11, 27))).toBe('Sunday, December 27');
    expect(toDateInputValue(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('isNotFutureDate', () => {
  it('allows today and the past, rejects the future and invalid input', () => {
    expect(isNotFutureDate('2026-12-27', TODAY)).toBe(true);
    expect(isNotFutureDate('1990-01-01', TODAY)).toBe(true);
    expect(isNotFutureDate('2026-12-28', TODAY)).toBe(false);
    expect(isNotFutureDate('2026-02-30', TODAY)).toBe(false);
  });
});

describe('ageOnNextBirthday', () => {
  it('computes the age being celebrated next', () => {
    expect(ageOnNextBirthday('1994-03-12', TODAY)).toBe(33);
    expect(ageOnNextBirthday('1994-12-27', TODAY)).toBe(32);
  });

  it('returns null when the age cannot be meaningful', () => {
    expect(ageOnNextBirthday('bad', TODAY)).toBeNull();
    expect(ageOnNextBirthday('2026-12-27', TODAY)).toBeNull();
    expect(ageOnNextBirthday('1850-01-01', TODAY)).toBeNull();
  });
});
