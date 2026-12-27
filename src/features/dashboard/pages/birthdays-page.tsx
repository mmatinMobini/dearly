import { Cake, Plus } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useCurrentUser } from '@/features/authentication/api/use-auth';
import { useBirthdayList } from '@/features/birthdays/api/use-birthdays';
import { BirthdayCard } from '@/features/birthdays/components/birthday-card';
import type { BirthdayPageSummary } from '@/features/birthdays/model/types';
import { EmptyState } from '@/shared/components/empty-state';
import { ErrorState } from '@/shared/components/error-state';
import { PageHeader } from '@/shared/components/page-header';
import { useDocumentMeta } from '@/shared/hooks/use-document-meta';
import { buttonVariants } from '@/shared/ui/button';
import { Skeleton } from '@/shared/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/shared/ui/tabs';

type Filter = 'all' | 'draft' | 'published' | 'archived';
const FILTERS: Filter[] = ['all', 'draft', 'published', 'archived'];
const LABELS: Record<Filter, string> = {
  all: 'All',
  draft: 'Drafts',
  published: 'Published',
  archived: 'Archived',
};

function matches(page: BirthdayPageSummary, filter: Filter): boolean {
  return filter === 'all' ? true : page.status === filter;
}

export default function BirthdaysPage() {
  useDocumentMeta({ title: 'Birthdays — Dearly' });
  const user = useCurrentUser();
  const query = useBirthdayList(user.id);
  const [searchParams, setSearchParams] = useSearchParams();

  const raw = searchParams.get('status');
  const filter: Filter = (FILTERS as string[]).includes(raw ?? '') ? (raw as Filter) : 'all';

  const pages = query.data ?? [];
  const counts = useMemo(
    () => ({
      all: pages.length,
      draft: pages.filter((page) => page.status === 'draft').length,
      published: pages.filter((page) => page.status === 'published').length,
      archived: pages.filter((page) => page.status === 'archived').length,
    }),
    [pages],
  );

  const visible = useMemo(
    () =>
      pages
        .filter((page) => matches(page, filter))
        .sort((a, b) => {
          // Drafts & published first by nearest birthday, archived by most recently updated.
          if (filter === 'archived') return b.updatedAt.localeCompare(a.updatedAt);
          return b.updatedAt.localeCompare(a.updatedAt);
        }),
    [pages, filter],
  );

  const setFilter = (next: Filter) => {
    const params = new URLSearchParams(searchParams);
    if (next === 'all') params.delete('status');
    else params.set('status', next);
    setSearchParams(params, { replace: true });
  };

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Birthdays"
        title="Every celebration you’re making"
        description="Drafts in progress, pages out in the world, and past celebrations tucked away for later."
        actions={
          <Link to="/dashboard/birthdays/new" className={buttonVariants({ size: 'lg' })}>
            <Plus aria-hidden="true" />
            New birthday
          </Link>
        }
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={filter} onValueChange={(value) => setFilter(value as Filter)}>
          <TabsList aria-label="Filter birthdays by status" className="max-w-full overflow-x-auto">
            {FILTERS.map((item) => (
              <TabsTrigger key={item} value={item}>
                {LABELS[item]}
                <span className="rounded-full bg-black/5 px-1.5 py-0.5 text-[11px] font-bold leading-none text-muted">
                  {counts[item]}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        {query.isFetching && !query.isPending ? (
          <span className="text-xs font-medium text-subtle" role="status">
            Refreshing…
          </span>
        ) : null}
      </div>

      {query.isPending ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Loading birthdays">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="overflow-hidden rounded-[var(--d-radius-xl)] border border-border bg-surface">
              <Skeleton className="h-40 rounded-none" />
              <div className="space-y-3 p-4">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-9 w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : query.isError ? (
        <ErrorState
          title="We couldn’t load your birthdays"
          error={query.error}
          onRetry={() => void query.refetch()}
        />
      ) : visible.length === 0 ? (
        counts.all === 0 ? (
          <EmptyState
            tone="paper"
            icon={Cake}
            title="No birthdays yet"
            description="Create your first birthday experience — it only takes a few minutes to make something they’ll keep coming back to."
            action={
              <Link to="/dashboard/birthdays/new" className={buttonVariants({ size: 'lg' })}>
                <Plus aria-hidden="true" />
                Start your first birthday
              </Link>
            }
            className="py-20"
          />
        ) : (
          <EmptyState
            icon={Cake}
            title={`No ${LABELS[filter].toLowerCase()} right now`}
            description={
              filter === 'published'
                ? 'Publish a draft when you’re ready to share a private link.'
                : filter === 'archived'
                  ? 'Archived birthdays will appear here when you tuck them away.'
                  : 'Start something new, or switch filters to see your other birthdays.'
            }
            action={
              filter === 'archived' ? (
                <button type="button" onClick={() => setFilter('all')} className={buttonVariants({ variant: 'secondary' })}>
                  Show all birthdays
                </button>
              ) : (
                <Link to="/dashboard/birthdays/new" className={buttonVariants()}>
                  <Plus aria-hidden="true" />
                  New birthday
                </Link>
              )
            }
          />
        )
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((page) => (
            <BirthdayCard key={page.id} page={page} ownerId={user.id} />
          ))}
        </div>
      )}
    </div>
  );
}
