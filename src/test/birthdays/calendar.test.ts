import { describe, expect, it } from 'vitest';
import {
  buildCalendarMonth,
  groupUpcoming,
  monthParam,
  parseMonthParam,
  shiftMonth,
} from '@/features/birthday-calendar/model/calendar';
import type { BirthdayPageSummary } from '@/features/birthdays/model/types';
import { makeSummary } from '../fixtures';

const FROM = new Date(2026, 11, 27, 9, 0); // Sunday, Dec 27, 2026

function summary(id: string, birthdayDate: string | null, overrides: Partial<BirthdayPageSummary> = {}) {
  return makeSummary({ id, title: `Page ${id}`, birthdayDate, ...overrides });
}

describe('groupUpcoming', () => {
  it('buckets upcoming birthdays into today, week, month, and later', () => {
    const pages = [
      summary('today', '1990-12-27'),
      summary('tomorrow', '1995-12-28'),
      summary('week-edge', '2000-01-03'), // 7 days
      summary('month-start', '1988-12-30'), // 3 days -> week
      summary('month-edge', '1999-01-26'), // 30 days
      summary('later', '1992-03-01'),
    ];
    const groups = groupUpcoming(pages, FROM);
    expect(groups.map((group) => group.id)).toEqual(['today', 'week', 'month', 'later']);

    const byId = Object.fromEntries(groups.map((group) => [group.id, group.items.map((item) => item.page.id)]));
    expect(byId['today']).toEqual(['today']);
    expect(byId['week']).toEqual(['tomorrow', 'month-start', 'week-edge']);
    expect(byId['month']).toEqual(['month-edge']);
    expect(byId['later']).toEqual(['later']);
    expect(groups[0]?.items[0]?.days).toBe(0);
    expect(groups[1]?.items.map((item) => item.days)).toEqual([1, 3, 7]);
    expect(groups[2]?.items[0]?.days).toBe(30);
    expect(groups[2]?.label).toBe('This month');
  });

  it('omits empty groups', () => {
    const groups = groupUpcoming([summary('later', '1990-06-01')], FROM);
    expect(groups.map((group) => group.id)).toEqual(['later']);
  });

  it('skips archived pages, missing dates, and invalid dates', () => {
    const pages = [
      summary('archived', '1990-12-27', { status: 'archived' }),
      summary('missing', null),
      summary('invalid', 'not-a-date'),
      summary('ok', '1990-12-27'),
    ];
    const groups = groupUpcoming(pages, FROM);
    expect(groups.flatMap((group) => group.items.map((item) => item.page.id))).toEqual(['ok']);
  });

  it('sorts same-day birthdays by title', () => {
    const pages = [
      summary('b', '1990-12-27', { title: 'Zara’s day' }),
      summary('a', '1991-12-27', { title: 'Amir’s day' }),
    ];
    const items = groupUpcoming(pages, FROM)[0]?.items ?? [];
    expect(items.map((item) => item.page.title)).toEqual(['Amir’s day', 'Zara’s day']);
  });

  it('computes the next occurrence date for each item', () => {
    const [group] = groupUpcoming([summary('x', '1990-01-02')], FROM);
    const next = group?.items[0]?.next;
    expect(next?.getFullYear()).toBe(2027);
    expect(next?.getMonth()).toBe(0);
    expect(next?.getDate()).toBe(2);
  });
});

describe('month parameter helpers', () => {
  it('parses valid YYYY-MM values', () => {
    expect(parseMonthParam('2026-12', FROM)).toEqual({ year: 2026, month: 11 });
    expect(parseMonthParam('2026-01', FROM)).toEqual({ year: 2026, month: 0 });
  });

  it('falls back for malformed or out-of-range values', () => {
    expect(parseMonthParam(null, FROM)).toEqual({ year: 2026, month: 11 });
    expect(parseMonthParam('2026-13', FROM)).toEqual({ year: 2026, month: 11 });
    expect(parseMonthParam('2026-00', FROM)).toEqual({ year: 2026, month: 11 });
    expect(parseMonthParam('1899-05', FROM)).toEqual({ year: 2026, month: 11 });
    expect(parseMonthParam('nonsense', FROM)).toEqual({ year: 2026, month: 11 });
  });

  it('formats month params', () => {
    expect(monthParam(2026, 11)).toBe('2026-12');
    expect(monthParam(2026, 0)).toBe('2026-01');
  });

  it('shifts months across year boundaries', () => {
    expect(shiftMonth(2026, 11, 1)).toEqual({ year: 2027, month: 0 });
    expect(shiftMonth(2026, 0, -1)).toEqual({ year: 2025, month: 11 });
    expect(shiftMonth(2026, 0, 14)).toEqual({ year: 2027, month: 2 });
    expect(shiftMonth(2026, 5, 0)).toEqual({ year: 2026, month: 5 });
  });
});

describe('buildCalendarMonth', () => {
  it('builds a Monday-first six-week grid for December 2026', () => {
    const month = buildCalendarMonth(2026, 11, [], FROM);
    expect(month.label).toBe('December 2026');
    expect(month.cells).toHaveLength(42);
    // Dec 1, 2026 is a Tuesday, so the grid starts on Monday Nov 30.
    expect(month.cells[0]?.date.getDay()).toBe(1);
    expect(month.cells[0]?.date.getMonth()).toBe(10);
    expect(month.cells[0]?.date.getDate()).toBe(30);
    expect(month.cells[0]?.inMonth).toBe(false);
    expect(month.cells[1]?.inMonth).toBe(true);
    expect(month.cells[1]?.date.getDate()).toBe(1);
    expect(month.cells.filter((cell) => cell.inMonth)).toHaveLength(31);
  });

  it('marks today and maps recurring birthdays onto the month grid', () => {
    const pages = [
      summary('maya', '1994-12-27'),
      summary('hidden', '1990-12-31', { status: 'archived' }),
      summary('other-month', '1990-11-15'),
      summary('no-date', null),
    ];
    const month = buildCalendarMonth(2026, 11, pages, FROM);
    const todayCells = month.cells.filter((cell) => cell.isToday);
    expect(todayCells).toHaveLength(1);
    expect(todayCells[0]?.date.getDate()).toBe(27);

    const birthdayCell = month.cells.find((cell) => cell.date.getDate() === 27 && cell.inMonth);
    expect(birthdayCell?.birthdays.map((item) => item.page.id)).toEqual(['maya']);
    expect(birthdayCell?.birthdays[0]?.days).toBe(0);

    const cell31 = month.cells.find((cell) => cell.date.getDate() === 31 && cell.inMonth);
    expect(cell31?.birthdays).toEqual([]);

    const outOfMonthCells = month.cells.filter((cell) => !cell.inMonth);
    expect(outOfMonthCells.every((cell) => cell.birthdays.length === 0)).toBe(true);
  });

  it('clamps Feb 29 birthdays to Feb 28 in non-leap years', () => {
    const pages = [summary('leap', '2000-02-29')];
    const feb2026 = buildCalendarMonth(2026, 1, pages, new Date(2026, 1, 10));
    const feb28 = feb2026.cells.find((cell) => cell.inMonth && cell.date.getDate() === 28);
    expect(feb28?.birthdays.map((item) => item.page.id)).toEqual(['leap']);

    const feb2028 = buildCalendarMonth(2028, 1, pages, new Date(2028, 1, 10));
    const feb29 = feb2028.cells.find((cell) => cell.inMonth && cell.date.getDate() === 29);
    expect(feb29?.birthdays.map((item) => item.page.id)).toEqual(['leap']);
    const feb28Leap = feb2028.cells.find((cell) => cell.inMonth && cell.date.getDate() === 28);
    expect(feb28Leap?.birthdays).toEqual([]);
  });

  it('marks no cell as today when viewing another month', () => {
    const month = buildCalendarMonth(2026, 4, [], FROM);
    expect(month.cells.some((cell) => cell.isToday)).toBe(false);
  });
});
