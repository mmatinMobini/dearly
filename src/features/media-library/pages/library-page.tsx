import {
  ExternalLink,
  FileAudio,
  ImageOff,
  Images,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useCurrentUser } from '@/features/authentication/api/use-auth';
import { useDeleteLibraryMedia, useLibrary } from '@/features/media-library/api/use-library';
import type { LibraryItem } from '@/infrastructure/services/birthday-service';
import { ConfirmDialog } from '@/shared/components/confirm-dialog';
import { EmptyState } from '@/shared/components/empty-state';
import { ErrorState } from '@/shared/components/error-state';
import { PageHeader } from '@/shared/components/page-header';
import { useDocumentMeta } from '@/shared/hooks/use-document-meta';
import { cn } from '@/shared/lib/cn';
import { getErrorMessage } from '@/shared/lib/errors';
import { formatDateMedium } from '@/shared/utils/date';
import { formatBytes } from '@/shared/utils/files';
import { formatDuration, pluralize, truncate } from '@/shared/utils/format';
import { Badge } from '@/shared/ui/badge';
import { Button, buttonVariants } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Skeleton } from '@/shared/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/shared/ui/tabs';

type KindFilter = 'all' | 'image' | 'audio';

const WAVE_BARS = [10, 18, 26, 14, 30, 22, 12, 28, 34, 16, 24, 12, 20, 32, 18, 10, 26, 14, 22, 30, 12, 18, 24, 10];

function AudioPreview({ item }: { item: LibraryItem }) {
  if (!item.url) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-[#f2dcc6]">
        <FileAudio className="size-7 opacity-80" aria-hidden="true" />
        <p className="text-xs">Audio preview isn’t available right now.</p>
      </div>
    );
  }
  return (
    <div className="flex h-full flex-col justify-between gap-3">
      <div className="flex h-12 items-end gap-[3px]" aria-hidden="true">
        {WAVE_BARS.map((height, index) => (
          <span
            key={index}
            className="w-full flex-1 rounded-full bg-[#f4c76a]/80"
            style={{ height: `${height + 8}%`, opacity: 0.45 + ((index * 7) % 5) * 0.11 }}
          />
        ))}
      </div>
      <audio
        controls
        preload="metadata"
        src={item.url}
        className="h-9 w-full [color-scheme:dark]"
        aria-label={`Play ${item.fileName}`}
      />
      {item.durationSeconds ? (
        <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#f2dcc6]/80">
          {formatDuration(item.durationSeconds)} · {formatBytes(item.sizeBytes)}
        </p>
      ) : null}
    </div>
  );
}

function MediaTile({
  item,
  onDelete,
}: {
  item: LibraryItem;
  onDelete: (item: LibraryItem) => void;
}) {
  return (
    <article className="flex flex-col overflow-hidden rounded-[var(--d-radius-xl)] border border-border bg-surface shadow-card">
      <div className="relative aspect-[4/3] overflow-hidden bg-surface-sunken">
        {item.kind === 'image' ? (
          item.url ? (
            <img
              src={item.url}
              alt={item.caption || `Photo from ${item.pageTitle}`}
              loading="lazy"
              className="size-full object-cover"
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-muted">
              <ImageOff className="size-6" aria-hidden="true" />
              <p className="text-xs">Preview unavailable</p>
            </div>
          )
        ) : (
          <div
            className="size-full p-4"
            style={{
              backgroundImage:
                'radial-gradient(120% 100% at 85% 0%, rgba(244,199,106,0.28), transparent 55%), linear-gradient(150deg, #33231b 0%, #1f1410 100%)',
            }}
          >
            <AudioPreview item={item} />
          </div>
        )}
        <span className="absolute left-3 top-3">
          <Badge variant={item.kind === 'image' ? 'primary' : 'gold'} className="bg-surface-raised/90 backdrop-blur-sm">
            {item.kind === 'image' ? 'Photo' : 'Audio'}
          </Badge>
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-sm font-medium leading-snug text-foreground">
            {item.caption ? item.caption : <span className="italic text-muted">No caption yet</span>}
          </p>
          <p className="mt-1.5 truncate text-xs text-muted">
            {item.fileName} · {formatBytes(item.sizeBytes)} · Added {formatDateMedium(item.createdAt)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to={`/dashboard/birthdays/${item.pageId}/edit`}
            className={buttonVariants({ variant: 'secondary', size: 'sm', className: 'min-w-0 flex-1 justify-start' })}
            title={`Open ${item.pageTitle} in the studio`}
          >
            <ExternalLink aria-hidden="true" />
            <span className="truncate">In “{truncate(item.pageTitle, 26)}”</span>
          </Link>
          <Button
            variant="danger-ghost"
            size="icon-sm"
            aria-label={`Remove media from ${item.pageTitle}`}
            title="Remove from its page"
            onClick={() => onDelete(item)}
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      </div>
    </article>
  );
}

export default function LibraryPage() {
  useDocumentMeta({ title: 'Media library — Dearly' });
  const user = useCurrentUser();
  const query = useLibrary(user.id);
  const [searchParams, setSearchParams] = useSearchParams();
  const [pendingDelete, setPendingDelete] = useState<LibraryItem | null>(null);

  const rawKind = searchParams.get('kind');
  const kind: KindFilter = rawKind === 'image' || rawKind === 'audio' ? rawKind : 'all';
  const search = searchParams.get('q') ?? '';

  const deleteMedia = useDeleteLibraryMedia(user.id);

  const items = query.data ?? [];
  const counts = useMemo(
    () => ({
      all: items.length,
      image: items.filter((item) => item.kind === 'image').length,
      audio: items.filter((item) => item.kind === 'audio').length,
    }),
    [items],
  );

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return items.filter((item) => {
      if (kind !== 'all' && item.kind !== kind) return false;
      if (!needle) return true;
      return (
        item.caption.toLowerCase().includes(needle) ||
        item.fileName.toLowerCase().includes(needle) ||
        item.pageTitle.toLowerCase().includes(needle) ||
        item.recipientName.toLowerCase().includes(needle)
      );
    });
  }, [items, kind, search]);

  const updateParams = (patch: { kind?: KindFilter; q?: string }) => {
    const params = new URLSearchParams(searchParams);
    if (patch.kind !== undefined) {
      if (patch.kind === 'all') params.delete('kind');
      else params.set('kind', patch.kind);
    }
    if (patch.q !== undefined) {
      if (patch.q.trim()) params.set('q', patch.q);
      else params.delete('q');
    }
    setSearchParams(params, { replace: true });
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    try {
      await deleteMedia.mutateAsync(pendingDelete.id);
      toast.success('Removed from the page and library.');
      setPendingDelete(null);
    } catch (error) {
      toast.error(getErrorMessage(error, 'We couldn’t remove that media item. Please try again.'));
    }
  };

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Media library"
        title="Every photo and note you’ve added"
        description="A single shelf for all the media across your birthdays. Remove items you no longer need, or jump straight into the page they belong to."
        actions={
          <Link to="/dashboard/birthdays" className={buttonVariants({ variant: 'secondary' })}>
            <Images aria-hidden="true" />
            Go to birthdays
          </Link>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={kind} onValueChange={(value) => updateParams({ kind: value as KindFilter })}>
          <TabsList aria-label="Filter media by kind">
            {(['all', 'image', 'audio'] as const).map((value) => (
              <TabsTrigger key={value} value={value}>
                {value === 'all' ? 'All' : value === 'image' ? 'Photos' : 'Audio'}
                <span className="rounded-full bg-black/5 px-1.5 py-0.5 text-[11px] font-bold leading-none text-muted">
                  {counts[value]}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" aria-hidden="true" />
          <Input
            type="search"
            value={search}
            onChange={(event) => updateParams({ q: event.target.value })}
            placeholder="Search captions, files, pages…"
            aria-label="Search media"
            className="pl-9 pr-9"
          />
          {search ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => updateParams({ q: '' })}
              className="absolute right-2 top-1/2 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-surface-sunken hover:text-foreground"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      {query.isPending ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Loading media library">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="overflow-hidden rounded-[var(--d-radius-xl)] border border-border bg-surface">
              <Skeleton className="aspect-[4/3] rounded-none" />
              <div className="space-y-3 p-4">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="h-8 w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : query.isError ? (
        <ErrorState
          title="We couldn’t load your media library"
          error={query.error}
          onRetry={() => void query.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          tone="paper"
          icon={Images}
          title="Nothing on the shelf yet"
          description="Photos and audio you add in the birthday wizard or studio will collect here automatically."
          action={
            <Link to="/dashboard/birthdays/new" className={buttonVariants()}>
              Add photos to a new birthday
            </Link>
          }
          className="py-20"
        />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No media matches those filters"
          description="Try a different search or clear the filters to see everything again."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                const params = new URLSearchParams(searchParams);
                params.delete('q');
                params.delete('kind');
                setSearchParams(params, { replace: true });
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <>
          <p className="text-sm text-muted" role="status">
            Showing {visible.length} {pluralize(visible.length, 'item')}
            {kind !== 'all' ? ` · ${kind === 'image' ? 'photos only' : 'audio only'}` : ''}
            {search.trim() ? ` matching “${truncate(search.trim(), 40)}”` : ''}
          </p>
          <div className={cn('grid gap-5 sm:grid-cols-2 xl:grid-cols-3')}>
            {visible.map((item) => (
              <MediaTile key={item.id} item={item} onDelete={setPendingDelete} />
            ))}
          </div>
        </>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => (open ? undefined : setPendingDelete(null))}
        title="Remove this media item?"
        description={
          pendingDelete
            ? `It will be deleted from the storage and removed from “${pendingDelete.pageTitle}”. If it was used as the voice note or music, that slot will be cleared.`
            : ''
        }
        confirmLabel="Remove media"
        tone="danger"
        busy={deleteMedia.isPending}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
