import { CalendarDays, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useCurrentUser } from '@/features/authentication/api/use-auth';
import {
  buildCalendarMonth,
  groupUpcoming,
  monthParam,
  parseMonthParam,
  shiftMonth,
} from '@/features/birthday-calendar/model/calendar';
import { useBirthdayList } from '@/features/birthdays/api/use-birthdays';
import { StatusBadge } from '@/features/birthdays/components/status-badge';
import { EmptyState } from '@/shared/components/empty-state';
import { ErrorState } from '@/shared/components/error-state';
import { PageHeader } from '@/shared/components/page-header';
import { useDocumentMeta } from '@/shared/hooks/use-document-meta';
import { cn } from '@/shared/lib/cn';
import { formatCountdown, formatDateLong } from '@/shared/utils/date';
import { pluralize } from '@/shared/utils/format';
import { buttonVariants } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Skeleton } from '@/shared/ui/skeleton';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function CalendarPage() {
  useDocumentMeta({ title: 'Calendar — Dearly' });
  const user = useCurrentUser();
  const query = useBirthdayList(user.id);
  const [searchParams, setSearchParams] = useSearchParams();

  const today = useMemo(() => new Date(), []);
  const { year, month } = parseMonthParam(searchParams.get('m'), today);
  const pages = query.data ?? [];

  const upcoming = useMemo(() => groupUpcoming(pages, today), [pages, today]);
  const calendar = useMemo(() => buildCalendarMonth(year, month, pages, today), [year, month, pages, today]);
  const isCurrentMonth = year === today.getFullYear() && month === today.getMonth();
  const activeCount = pages.filter((page) => page.status !== 'archived' && page.birthdayDate).length;

  const goToMonth = (nextYear: number, nextMonth: number) => {
    const params = new URLSearchParams(searchParams);
    params.set('m', monthParam(nextYear, nextMonth));
    setSearchParams(params, { replace: true });
  };

  const onToday = () => {
    const params = new URLSearchParams(searchParams);
    params.delete('m');
    setSearchParams(params, { replace: true });
  };

  const monthBirthdays = useMemo(() => {
    const items = calendar.cells
      .filter((cell) => cell.inMonth)
      .flatMap((cell) =>
        cell.birthdays.map((item) => ({ ...item, day: cell.date.getDate() })),
      );
    return items.sort((a, b) => a.day - b.day);
  }, [calendar]);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Calendar"
        title="Birthdays on the horizon"
        description="See what’s coming up, spot busy weeks early, and never let a date sneak past."
        actions={
          <Link to="/dashboard/birthdays/new" className={buttonVariants({ size: 'lg' })}>
            <Plus aria-hidden="true" />
            New birthday
          </Link>
        }
      />

      {query.isPending ? (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)]" aria-busy="true" aria-label="Loading calendar">
          <Skeleton className="h-[34rem] rounded-[var(--d-radius-lg)]" />
          <Skeleton className="h-[34rem] rounded-[var(--d-radius-lg)]" />
        </div>
      ) : query.isError ? (
        <ErrorState
          title="We couldn’t load your calendar"
          error={query.error}
          onRetry={() => void query.refetch()}
        />
      ) : activeCount === 0 ? (
        <EmptyState
          tone="paper"
          icon={CalendarDays}
          title="No dated birthdays yet"
          description="Add a birthday date to a page and it will show up here with a countdown, month view, and gentle reminders."
          action={
            <Link to="/dashboard/birthdays/new" className={buttonVariants()}>
              <Plus aria-hidden="true" />
              Create a birthday
            </Link>
          }
          className="py-20"
        />
      ) : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)]">
          <Card className="overflow-hidden">
            <CardHeader className="flex-row items-center justify-between gap-3 pb-4 sm:pb-4">
              <div>
                <CardTitle className="text-2xl">{calendar.label}</CardTitle>
                <p className="mt-1 text-sm text-muted">
                  {monthBirthdays.length === 0
                    ? 'No birthdays this month'
                    : `${monthBirthdays.length} ${pluralize(monthBirthdays.length, 'birthday')} this month`}
                </p>
              </div>
              <div className="flex items-center gap-1">
                {!isCurrentMonth ? (
                  <button
                    type="button"
                    onClick={onToday}
                    className={buttonVariants({ variant: 'ghost', size: 'sm' })}
                  >
                    Today
                  </button>
                ) : null}
                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={() => {
                    const next = shiftMonth(year, month, -1);
                    goToMonth(next.year, next.month);
                  }}
                  className={buttonVariants({ variant: 'secondary', size: 'icon-sm' })}
                >
                  <ChevronLeft aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Next month"
                  onClick={() => {
                    const next = shiftMonth(year, month, 1);
                    goToMonth(next.year, next.month);
                  }}
                  className={buttonVariants({ variant: 'secondary', size: 'icon-sm' })}
                >
                  <ChevronRight aria-hidden="true" />
                </button>
              </div>
            </CardHeader>
            <CardContent className="px-3 pb-4 pt-0 sm:px-5 sm:pb-5">
              <div className="grid grid-cols-7 gap-1" role="grid" aria-label={`${calendar.label} calendar`}>
                {WEEKDAYS.map((day) => (
                  <div
                    key={day}
                    role="columnheader"
                    className="px-1 pb-2 text-center text-[11px] font-bold uppercase tracking-[0.08em] text-subtle"
                  >
                    <span className="hidden sm:inline">{day}</span>
                    <span aria-hidden="true" className="sm:hidden">{day.slice(0, 1)}</span>
                  </div>
                ))}
                {calendar.cells.map((cell) => {
                  const key = cell.date.toISOString();
                  const hasBirthday = cell.birthdays.length > 0;
                  const first = cell.birthdays[0];
                  return (
                    <div
                      key={key}
                      role="gridcell"
                      aria-current={cell.isToday ? 'date' : undefined}
                      className={cn(
                        'relative flex min-h-[4.4rem] flex-col rounded-[var(--d-radius-sm)] border p-1.5 sm:min-h-[5.4rem] sm:p-2',
                        cell.inMonth
                          ? 'border-border/70 bg-surface-raised/60'
                          : 'border-transparent bg-transparent opacity-45',
                        cell.isToday && 'border-primary bg-primary-soft/60',
                      )}
                    >
                      <span
                        className={cn(
                          'inline-flex size-6 items-center justify-center rounded-full text-xs font-bold',
                          cell.isToday ? 'bg-primary text-primary-foreground' : 'text-muted',
                        )}
                      >
                        {cell.date.getDate()}
                      </span>
                      {hasBirthday ? (
                        <div className="mt-auto space-y-1">
                          <div className="flex flex-wrap gap-1">
                            {cell.birthdays.slice(0, 4).map((item) => (
                              <span
                                key={item.page.id}
                                className="size-1.5 rounded-full"
                                style={{ backgroundColor: item.page.theme.colors.accent }}
                                aria-hidden="true"
                              />
                            ))}
                          </div>
                          {first ? (
                            <p className="line-clamp-2 hidden text-[11px] font-semibold leading-tight text-foreground sm:block">
                              {first.page.recipientName}
                              {cell.birthdays.length > 1 ? ` +${cell.birthdays.length - 1}` : ''}
                            </p>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>

              {monthBirthdays.length > 0 ? (
                <div className="mt-5 space-y-2 border-t border-border pt-4">
                  <p className="text-xs font-bold uppercase tracking-[0.1em] text-subtle">In {calendar.label}</p>
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {monthBirthdays.map(({ page, day, days }) => (
                      <li key={page.id}>
                        <Link
                          to={`/dashboard/birthdays/${page.id}/edit`}
                          className="flex items-center gap-3 rounded-[var(--d-radius-md)] border border-border bg-surface px-3 py-2.5 transition-colors hover:border-border-strong hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          <span
                            className="inline-flex size-9 shrink-0 flex-col items-center justify-center rounded-[var(--d-radius-sm)] text-xs font-bold leading-none"
                            style={{
                              backgroundColor: page.theme.colors.canvas,
                              color: page.theme.colors.ink,
                            }}
                          >
                            <span className="text-[9px] uppercase opacity-70">
                              {new Date(year, month, 1).toLocaleDateString('en-US', { month: 'short' })}
                            </span>
                            {day}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-foreground">{page.title}</span>
                            <span className="block truncate text-xs text-muted">
                              {formatCountdown(days)} · {page.recipientName}
                            </span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </CardContent>
          </Card>

          <div className="space-y-5">
            <Card>
              <CardHeader className="pb-2 sm:pb-2">
                <CardTitle className="text-xl">Coming up</CardTitle>
                <p className="text-sm text-muted">Counted from today, {formatDateLong(today)}.</p>
              </CardHeader>
              <CardContent className="space-y-6 pt-3">
                {upcoming.map((group) => (
                  <section key={group.id} aria-labelledby={`group-${group.id}`}>
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 id={`group-${group.id}`} className="font-display text-lg text-foreground">
                        {group.label}
                      </h3>
                      <span className="text-xs font-semibold text-subtle">{group.items.length}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-muted">{group.description}</p>
                    <ul className="mt-3 space-y-2">
                      {group.items.map(({ page, days, next }) => (
                        <li key={page.id}>
                          <Link
                            to={`/dashboard/birthdays/${page.id}/edit`}
                            className="flex items-center gap-3 rounded-[var(--d-radius-md)] border border-border bg-surface px-3 py-2.5 transition-colors hover:border-border-strong hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            <span className="flex w-11 shrink-0 flex-col items-center rounded-[var(--d-radius-sm)] bg-surface-sunken py-1.5 text-center leading-none">
                              <span className="text-[10px] font-bold uppercase tracking-wide text-primary">
                                {next.toLocaleDateString('en-US', { month: 'short' })}
                              </span>
                              <span className="mt-0.5 font-display text-lg text-foreground">{next.getDate()}</span>
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex items-center gap-2">
                                <span className="truncate text-sm font-semibold text-foreground">{page.title}</span>
                              </span>
                              <span className="mt-0.5 block truncate text-xs text-muted">
                                For {page.recipientName}
                                {page.relationship ? ` · ${page.relationship}` : ''}
                              </span>
                            </span>
                            <span className="flex shrink-0 flex-col items-end gap-1.5">
                              <span
                                className={cn(
                                  'rounded-full px-2.5 py-1 text-[11px] font-bold',
                                  days === 0
                                    ? 'bg-primary text-primary-foreground'
                                    : days <= 7
                                      ? 'bg-primary-soft text-primary-hover'
                                      : 'bg-surface-sunken text-muted',
                                )}
                              >
                                {formatCountdown(days)}
                              </span>
                              <StatusBadge status={page.status} />
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
