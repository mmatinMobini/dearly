import {
  Archive,
  ArchiveRestore,
  ArrowRight,
  Cake,
  CalendarClock,
  Copy,
  FilePenLine,
  PartyPopper,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Undo2,
} from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useCurrentUser } from '@/features/authentication/api/use-auth';
import { useActivities, useBirthdayList } from '@/features/birthdays/api/use-birthdays';
import { BirthdayCard } from '@/features/birthdays/components/birthday-card';
import { StatusBadge } from '@/features/birthdays/components/status-badge';
import type { ActivityEvent, ActivityType, BirthdayPageSummary } from '@/features/birthdays/model/types';
import { computeOverviewStats } from '@/features/birthdays/utils/page-helpers';
import { DemoModeCallout } from '@/features/authentication/components/demo-notice';
import { PageHeader } from '@/shared/components/page-header';
import { EmptyState } from '@/shared/components/empty-state';
import { ErrorState } from '@/shared/components/error-state';
import { useDocumentMeta } from '@/shared/hooks/use-document-meta';
import { cn } from '@/shared/lib/cn';
import { daysUntilBirthday, formatBirthday, formatCountdown } from '@/shared/utils/date';
import { firstNameOf, formatRelativeTime, pluralize } from '@/shared/utils/format';
import { buttonVariants } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Skeleton } from '@/shared/ui/skeleton';

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

const ACTIVITY_ICON: Record<ActivityType, typeof Sparkles> = {
  created: Sparkles,
  published: Send,
  unpublished: Undo2,
  duplicated: Copy,
  archived: Archive,
  restored: ArchiveRestore,
  deleted: Trash2,
};

function upcomingPages(pages: BirthdayPageSummary[]): Array<{ page: BirthdayPageSummary; days: number }> {
  return pages
    .filter((page) => page.status !== 'archived' && page.birthdayDate)
    .map((page) => ({ page, days: page.birthdayDate ? daysUntilBirthday(page.birthdayDate) : null }))
    .filter((item): item is { page: BirthdayPageSummary; days: number } => item.days !== null)
    .sort((a, b) => a.days - b.days);
}

function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  tone,
}: {
  label: string;
  value: number | string;
  icon: typeof Cake;
  hint: string;
  tone: 'primary' | 'sage' | 'gold' | 'neutral';
}) {
  const tones = {
    primary: 'bg-primary-soft text-primary-hover',
    sage: 'bg-sage-soft text-sage-foreground',
    gold: 'bg-gold-soft text-gold-foreground',
    neutral: 'bg-surface-sunken text-muted',
  } as const;
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">{label}</p>
          <p className="mt-1.5 font-display text-3xl leading-none text-foreground">{value}</p>
        </div>
        <span className={cn('inline-flex size-10 shrink-0 items-center justify-center rounded-[var(--d-radius-md)]', tones[tone])}>
          <Icon className="size-[1.15rem]" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-muted">{hint}</p>
    </Card>
  );
}

function OverviewSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading overview">
      <div className="space-y-3">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-[7.25rem] rounded-[var(--d-radius-lg)]" />
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="space-y-6">
          <Skeleton className="h-[17rem] rounded-[var(--d-radius-lg)]" />
          <div className="grid gap-5 sm:grid-cols-2">
            <Skeleton className="h-[21rem] rounded-[var(--d-radius-xl)]" />
            <Skeleton className="h-[21rem] rounded-[var(--d-radius-xl)]" />
          </div>
        </div>
        <Skeleton className="h-[26rem] rounded-[var(--d-radius-lg)]" />
      </div>
    </div>
  );
}

function ActivityRow({ event }: { event: ActivityEvent }) {
  const Icon = ACTIVITY_ICON[event.type] ?? Sparkles;
  return (
    <li className="flex items-start gap-3">
      <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-sunken text-muted">
        <Icon className="size-3.5" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium leading-snug text-foreground">{event.message}</p>
        <p className="mt-0.5 text-xs text-subtle">{formatRelativeTime(event.createdAt)}</p>
      </div>
    </li>
  );
}

export default function OverviewPage() {
  useDocumentMeta({ title: 'Overview — Dearly' });
  const user = useCurrentUser();
  const pagesQuery = useBirthdayList(user.id);
  const activitiesQuery = useActivities(user.id);

  const pages = pagesQuery.data ?? [];
  const derived = useMemo(() => {
    const upcoming = upcomingPages(pages);
    const upcomingIn30 = upcoming.filter((item) => item.days <= 30).length;
    const stats = computeOverviewStats(pages, upcomingIn30);
    const recent = [...pages]
      .filter((page) => page.status !== 'archived')
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, 2);
    const nextUp = upcoming.filter((item) => item.days <= 45).slice(0, 4);
    return { upcoming, stats, recent, nextUp };
  }, [pages]);

  if (pagesQuery.isPending) return <OverviewSkeleton />;

  if (pagesQuery.isError) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Overview" title={`${greeting()}, ${firstNameOf(user.displayName)}.`} />
        <ErrorState
          title="We couldn’t load your workspace"
          error={pagesQuery.error}
          onRetry={() => void pagesQuery.refetch()}
        />
      </div>
    );
  }

  const activePages = pages.filter((page) => page.status !== 'archived');

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Overview"
        title={`${greeting()}, ${firstNameOf(user.displayName)}.`}
        description={
          activePages.length > 0
            ? `You have ${activePages.length} ${pluralize(activePages.length, 'birthday')} in the works. Here’s what’s coming up next.`
            : 'A quiet workspace, for now. Start a birthday and make someone’s day feel unforgettable.'
        }
        actions={
          <Link to="/dashboard/birthdays/new" className={buttonVariants({ size: 'lg' })}>
            <Plus aria-hidden="true" />
            New birthday
          </Link>
        }
      />

      <DemoModeCallout />

      {pages.length === 0 ? (
        <EmptyState
          tone="paper"
          icon={PartyPopper}
          title="Your first birthday is waiting to be made"
          description="Answer a few friendly questions, pick a theme, add photos and a voice note — Dearly brings it together into one shareable experience."
          action={
            <Link to="/dashboard/birthdays/new" className={buttonVariants({ size: 'lg' })}>
              <Sparkles aria-hidden="true" />
              Start a birthday
            </Link>
          }
          className="py-20"
        />
      ) : (
        <>
          <section aria-label="Workspace at a glance" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Published"
              value={derived.stats.published}
              icon={Send}
              tone="sage"
              hint="Live pages with a private share link."
            />
            <StatCard
              label="Drafts"
              value={derived.stats.drafts}
              icon={FilePenLine}
              tone="primary"
              hint="Still being written, polished, or dressed up."
            />
            <StatCard
              label="Next 30 days"
              value={derived.stats.upcomingIn30Days}
              icon={CalendarClock}
              tone="gold"
              hint="Birthdays landing in the next month."
            />
            <StatCard
              label="Archived"
              value={derived.stats.archived}
              icon={Archive}
              tone="neutral"
              hint="Past celebrations tucked away safely."
            />
          </section>

          {derived.upcoming.length > 0 ? (
            <section aria-labelledby="upcoming-heading">
              <Card>
                <CardHeader className="flex-row items-center justify-between gap-3 pb-3 sm:pb-3">
                  <div>
                    <CardTitle id="upcoming-heading" className="text-xl">
                      Coming up
                    </CardTitle>
                    <p className="mt-1 text-sm text-muted">The birthdays closest on the calendar.</p>
                  </div>
                  <Link
                    to="/dashboard/calendar"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
                  >
                    Calendar
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </CardHeader>
                <CardContent className="pt-3">
                  <ul className="divide-y divide-border">
                    {derived.upcoming.slice(0, 4).map(({ page, days }) => (
                      <li key={page.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                        <span
                          aria-hidden="true"
                          className="inline-flex size-11 shrink-0 items-center justify-center rounded-full font-display text-lg"
                          style={{
                            backgroundColor: page.theme.colors.canvas,
                            color: page.theme.colors.ink,
                            boxShadow: `inset 0 0 0 1px ${page.theme.colors.ink}1f`,
                          }}
                        >
                          {days === 0 ? '🎂' : (page.birthdayDate?.slice(8, 10) ?? '')}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-sm font-semibold text-foreground">{page.title}</p>
                            <StatusBadge status={page.status} />
                          </div>
                          <p className="mt-0.5 text-xs text-muted">
                            {formatBirthday(page.birthdayDate)} · For {page.recipientName}
                          </p>
                        </div>
                        <span
                          className={cn(
                            'rounded-full px-3 py-1 text-xs font-bold',
                            days === 0
                              ? 'bg-primary text-primary-foreground'
                              : days <= 7
                                ? 'bg-primary-soft text-primary-hover'
                                : 'bg-surface-sunken text-muted',
                          )}
                        >
                          {formatCountdown(days)}
                        </span>
                        <Link
                          to={`/dashboard/birthdays/${page.id}/edit`}
                          className={buttonVariants({ variant: 'ghost', size: 'sm' })}
                        >
                          Open studio
                        </Link>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </section>
          ) : null}

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
            <div className="min-w-0 space-y-8">
              {derived.recent.length > 0 ? (
                <section aria-labelledby="recent-heading" className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <h2 id="recent-heading" className="font-display text-2xl text-foreground">
                      Recently worked on
                    </h2>
                    <Link
                      to="/dashboard/birthdays"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
                    >
                      All birthdays
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2">
                    {derived.recent.map((page) => (
                      <BirthdayCard key={page.id} page={page} ownerId={user.id} />
                    ))}
                  </div>
                </section>
              ) : null}

              {derived.recent.length === 0 && derived.stats.archived > 0 ? (
                <EmptyState
                  icon={Archive}
                  title="Everything is archived"
                  description="Restore an archived birthday from the Birthdays page to keep editing it, or start a new one."
                  action={
                    <Link to="/dashboard/birthdays" className={buttonVariants({ variant: 'secondary' })}>
                      View archived birthdays
                    </Link>
                  }
                />
              ) : null}
            </div>

            <aside className="min-w-0 space-y-6">
              <Card>
                <CardHeader className="pb-3 sm:pb-3">
                  <CardTitle className="text-xl">Recent activity</CardTitle>
                </CardHeader>
                <CardContent className="pt-2">
                  {activitiesQuery.isPending ? (
                    <div className="space-y-4" aria-label="Loading activity">
                      {Array.from({ length: 4 }).map((_, index) => (
                        <div key={index} className="flex gap-3">
                          <Skeleton className="size-8 rounded-full" />
                          <div className="flex-1 space-y-1.5">
                            <Skeleton className="h-3.5 w-full" />
                            <Skeleton className="h-3 w-16" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : activitiesQuery.isError ? (
                    <ErrorState
                      compact
                      title="Activity unavailable"
                      error={activitiesQuery.error}
                      onRetry={() => void activitiesQuery.refetch()}
                    />
                  ) : (activitiesQuery.data ?? []).length === 0 ? (
                    <p className="py-4 text-sm leading-relaxed text-muted">
                      Nothing here yet. Creating, publishing, or editing a birthday will show up in this feed.
                    </p>
                  ) : (
                    <ul className="space-y-4">
                      {(activitiesQuery.data ?? []).slice(0, 8).map((event) => (
                        <ActivityRow key={event.id} event={event} />
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>

              <div className="rounded-[var(--d-radius-lg)] border border-border bg-gradient-to-br from-[#2f211a] to-[#1f1410] p-5 text-[#fbf1e4] shadow-card">
                <p className="font-script text-2xl text-[#f4c76a]">A small nudge</p>
                <h3 className="mt-2 font-display text-xl leading-snug text-[#fff7ec]">
                  The details people remember are the tiny ones.
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-[#ecd9c6]">
                  An inside joke in the envelope. A song that was playing that night. A sentence only you
                  could write. Start there.
                </p>
                <Link
                  to="/dashboard/library"
                  className={buttonVariants({
                    variant: 'secondary',
                    size: 'sm',
                    className: 'mt-4 border-transparent bg-[#fff7ec] text-[#2b1d17] hover:bg-[#f6e3cf]',
                  })}
                >
                  Browse your media library
                </Link>
              </div>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
