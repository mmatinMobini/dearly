import type { BirthdayPageSummary } from '@/features/birthdays/model/types';
import {
  daysUntilBirthday,
  nextBirthdayOccurrence,
  parseDateOnly,
} from '@/shared/utils/date';

export interface UpcomingBirthday {
  page: BirthdayPageSummary;
  days: number;
  next: Date;
}

export type UpcomingGroupId = 'today' | 'week' | 'month' | 'later';

export interface UpcomingGroup {
  id: UpcomingGroupId;
  label: string;
  description: string;
  items: UpcomingBirthday[];
}

const GROUP_META: Record<UpcomingGroupId, { label: string; description: string }> = {
  today: { label: 'Today', description: 'Light the candles — it’s happening now.' },
  week: { label: 'This week', description: 'Coming up in the next seven days.' },
  month: { label: 'This month', description: 'Within the next thirty days.' },
  later: { label: 'Further ahead', description: 'Worth planning for early.' },
};

export function groupUpcoming(pages: BirthdayPageSummary[], from: Date = new Date()): UpcomingGroup[] {
  const items: UpcomingBirthday[] = [];
  for (const page of pages) {
    if (page.status === 'archived' || !page.birthdayDate) continue;
    const days = daysUntilBirthday(page.birthdayDate, from);
    const next = nextBirthdayOccurrence(page.birthdayDate, from);
    if (days === null || !next) continue;
    items.push({ page, days, next });
  }
  items.sort((a, b) => a.days - b.days || a.page.title.localeCompare(b.page.title));

  const buckets: Record<UpcomingGroupId, UpcomingBirthday[]> = { today: [], week: [], month: [], later: [] };
  for (const item of items) {
    if (item.days === 0) buckets.today.push(item);
    else if (item.days <= 7) buckets.week.push(item);
    else if (item.days <= 30) buckets.month.push(item);
    else buckets.later.push(item);
  }

  return (['today', 'week', 'month', 'later'] as const)
    .filter((id) => buckets[id].length > 0)
    .map((id) => ({ id, ...GROUP_META[id], items: buckets[id] }));
}

export interface MonthCell {
  date: Date;
  inMonth: boolean;
  isToday: boolean;
  birthdays: UpcomingBirthday[];
}

export interface CalendarMonth {
  year: number;
  /** 0-based month index. */
  month: number;
  label: string;
  cells: MonthCell[];
}

/** Parse a `YYYY-MM` month param, falling back to the month of `fallback`. */
export function parseMonthParam(value: string | null, fallback: Date = new Date()): { year: number; month: number } {
  if (value && /^\d{4}-\d{2}$/.test(value)) {
    const year = Number(value.slice(0, 4));
    const month = Number(value.slice(5, 7)) - 1;
    if (year >= 1900 && year <= 2200 && month >= 0 && month <= 11) return { year, month };
  }
  return { year: fallback.getFullYear(), month: fallback.getMonth() };
}

export function monthParam(year: number, month: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}`;
}

export function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const shifted = new Date(year, month + delta, 1);
  return { year: shifted.getFullYear(), month: shifted.getMonth() };
}

/**
 * Build a Monday-first 6-week grid for the month. Recurring birthdays are mapped by
 * their month/day occurrence (Feb 29 clamps to Feb 28 in non-leap years).
 */
export function buildCalendarMonth(
  year: number,
  month: number,
  pages: BirthdayPageSummary[],
  today: Date = new Date(),
): CalendarMonth {
  const first = new Date(year, month, 1);
  const monthLabel = first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const byDay = new Map<number, UpcomingBirthday[]>();
  for (const page of pages) {
    if (page.status === 'archived' || !page.birthdayDate) continue;
    const birth = parseDateOnly(page.birthdayDate);
    if (!birth || birth.getMonth() !== month) continue;
    const day = Math.min(birth.getDate(), daysInMonth);
    const days = daysUntilBirthday(page.birthdayDate, today);
    const next = nextBirthdayOccurrence(page.birthdayDate, today);
    if (days === null || !next) continue;
    const list = byDay.get(day) ?? [];
    list.push({ page, days, next });
    byDay.set(day, list);
  }

  // Monday-first offset: JS getDay() is 0=Sun..6=Sat.
  const leading = (first.getDay() + 6) % 7;
  const start = new Date(year, month, 1 - leading);
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  const cells: MonthCell[] = [];
  for (let index = 0; index < 42; index += 1) {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index);
    const inMonth = date.getMonth() === month && date.getFullYear() === year;
    cells.push({
      date,
      inMonth,
      isToday: date.getTime() === todayStart.getTime(),
      birthdays: inMonth ? (byDay.get(date.getDate()) ?? []) : [],
    });
  }

  return { year, month, label: monthLabel, cells };
}
