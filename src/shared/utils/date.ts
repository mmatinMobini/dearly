import {
  differenceInCalendarDays,
  format,
  isAfter,
  isValid,
  parseISO,
  startOfDay,
} from 'date-fns';

const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Parse a `YYYY-MM-DD` date as local midnight. Returns null for invalid input. */
export function parseDateOnly(value: string | null | undefined): Date | null {
  if (!value || !DATE_ONLY_RE.test(value)) return null;
  const date = parseISO(value);
  return isValid(date) ? date : null;
}

/** True when value is a valid calendar date in `YYYY-MM-DD` format. */
export function isValidDateOnly(value: string | null | undefined): value is string {
  return parseDateOnly(value) !== null;
}

/** Build an occurrence date, clamping Feb 29 to Feb 28 in non-leap years. */
function occurrenceInYear(year: number, monthIndex: number, day: number): Date {
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  return new Date(year, monthIndex, Math.min(day, lastDay));
}

/**
 * Next occurrence of a birthday on or after `from` (calendar day granularity).
 * The stored year of birth is irrelevant to the countdown.
 */
export function nextBirthdayOccurrence(dateString: string, from: Date = new Date()): Date | null {
  const parsed = parseDateOnly(dateString);
  if (!parsed) return null;
  const today = startOfDay(from);
  const month = parsed.getMonth();
  const day = parsed.getDate();

  let occurrence = occurrenceInYear(today.getFullYear(), month, day);
  if (occurrence.getTime() < today.getTime()) {
    occurrence = occurrenceInYear(today.getFullYear() + 1, month, day);
  }
  return occurrence;
}

/** Whole calendar days until the next birthday. Today returns 0. Null for invalid dates. */
export function daysUntilBirthday(dateString: string, from: Date = new Date()): number | null {
  const next = nextBirthdayOccurrence(dateString, from);
  if (!next) return null;
  return differenceInCalendarDays(next, startOfDay(from));
}

export function isBirthdayToday(dateString: string, from: Date = new Date()): boolean {
  return daysUntilBirthday(dateString, from) === 0;
}

/** Human countdown label: "Today", "Tomorrow", "In 9 days". */
export function formatCountdown(days: number | null): string {
  if (days === null) return 'No date';
  if (days <= 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
}

/** e.g. "March 12" from "1994-03-12". */
export function formatBirthday(dateString: string | null | undefined): string {
  const date = parseDateOnly(dateString);
  if (!date) return 'Date not set';
  return format(date, 'MMMM d');
}

/** e.g. "March 12, 1994" */
export function formatBirthdayWithYear(dateString: string | null | undefined): string {
  const date = parseDateOnly(dateString);
  if (!date) return 'Date not set';
  return format(date, 'MMMM d, yyyy');
}

export function formatDateMedium(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  return isValid(date) ? format(date, 'MMM d, yyyy') : '—';
}

export function formatDateLong(date: Date): string {
  return format(date, 'EEEE, MMMM d');
}

export function toDateInputValue(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

/** True if a `YYYY-MM-DD` value is not in the future relative to `now`. */
export function isNotFutureDate(value: string, now: Date = new Date()): boolean {
  const parsed = parseDateOnly(value);
  if (!parsed) return false;
  return !isAfter(startOfDay(parsed), startOfDay(now));
}

export function ageOnNextBirthday(dateString: string, from: Date = new Date()): number | null {
  const birth = parseDateOnly(dateString);
  const next = nextBirthdayOccurrence(dateString, from);
  if (!birth || !next) return null;
  const age = next.getFullYear() - birth.getFullYear();
  return age > 0 && age < 130 ? age : null;
}
