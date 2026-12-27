import {
  Archive,
  ArchiveRestore,
  CalendarDays,
  Copy,
  Eye,
  Image as ImageIcon,
  Mic2,
  MoreHorizontal,
  PencilLine,
  Send,
  Trash2,
  Undo2,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  useDeleteBirthday,
  useDuplicateBirthday,
  useStatusAction,
} from '@/features/birthdays/api/use-birthdays';
import { ShareLink } from '@/features/birthdays/components/share-link';
import { StatusBadge } from '@/features/birthdays/components/status-badge';
import type { BirthdayPageSummary } from '@/features/birthdays/model/types';
import { daysUntilBirthday, formatBirthday, formatCountdown } from '@/shared/utils/date';
import { formatRelativeTime, pluralize } from '@/shared/utils/format';
import { ConfirmDialog } from '@/shared/components/confirm-dialog';
import { cn } from '@/shared/lib/cn';
import { getErrorMessage } from '@/shared/lib/errors';
import { Badge } from '@/shared/ui/badge';
import { Button, buttonVariants } from '@/shared/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';

export function BirthdayCard({
  page,
  ownerId,
  className,
}: {
  page: BirthdayPageSummary;
  ownerId: string;
  className?: string;
}) {
  const navigate = useNavigate();
  const statusAction = useStatusAction(ownerId);
  const duplicate = useDuplicateBirthday(ownerId);
  const remove = useDeleteBirthday(ownerId);
  const [dialog, setDialog] = useState<'publish' | 'delete' | null>(null);

  const { colors } = page.theme;
  const days = page.birthdayDate ? daysUntilBirthday(page.birthdayDate) : null;
  const busy = statusAction.isPending || duplicate.isPending || remove.isPending;

  const runStatus = async (action: 'publish' | 'unpublish' | 'archive' | 'restore') => {
    try {
      const updated = await statusAction.mutateAsync({ id: page.id, action });
      if (action === 'publish') toast.success(`“${updated.title}” is live. Copy the link to share it.`);
      else if (action === 'unpublish') toast.success('Moved back to drafts. The public link is paused.');
      else if (action === 'archive') toast.success('Birthday archived. You can restore it any time.');
      else toast.success('Restored to drafts.');
      setDialog(null);
    } catch (error) {
      toast.error(getErrorMessage(error, 'We couldn’t update that birthday. Please try again.'));
    }
  };

  const onDuplicate = async () => {
    try {
      const created = await duplicate.mutateAsync(page.id);
      toast.success('Duplicated as a fresh draft.');
      navigate(`/dashboard/birthdays/${created.id}/edit`);
    } catch (error) {
      toast.error(getErrorMessage(error, 'We couldn’t duplicate that birthday. Please try again.'));
    }
  };

  const onDelete = async () => {
    try {
      await remove.mutateAsync(page.id);
      toast.success(`“${page.title}” was deleted.`);
      setDialog(null);
    } catch (error) {
      toast.error(getErrorMessage(error, 'We couldn’t delete that birthday. Please try again.'));
    }
  };

  const dateLine = page.birthdayDate
    ? `${formatBirthday(page.birthdayDate)} · ${formatCountdown(days)}`
    : 'Birthday date not set';

  return (
    <article
      className={cn(
        'group flex flex-col overflow-hidden rounded-[var(--d-radius-xl)] border border-border bg-surface shadow-card transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-float',
        page.status === 'archived' && 'opacity-[0.88]',
        className,
      )}
    >
      <Link
        to={`/dashboard/birthdays/${page.id}/edit`}
        className="relative block h-40 overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
        aria-label={`Open studio for ${page.title}`}
      >
        <div
          className="absolute inset-0 transition-transform duration-500 ease-soft group-hover:scale-[1.03]"
          style={{
            backgroundColor: colors.canvas,
            backgroundImage: `radial-gradient(90% 120% at 88% -10%, ${colors.accent}59, transparent 58%), radial-gradient(80% 100% at 0% 110%, ${colors.accent}24, transparent 55%)`,
          }}
        />
        <div
          aria-hidden="true"
          className="absolute -right-8 -top-10 size-44 rounded-full border opacity-25"
          style={{ borderColor: colors.ink, boxShadow: `0 0 0 22px ${colors.ink}0f` }}
        />
        <div className="relative flex h-full flex-col justify-between p-4">
          <div className="flex items-start justify-between gap-2">
            <StatusBadge status={page.status} />
            {page.status === 'published' ? (
              <span className="rounded-full bg-surface-raised/85 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-success backdrop-blur-sm">
                Live link
              </span>
            ) : null}
          </div>
          <div className="min-w-0">
            <p
              className="text-[10px] font-bold uppercase tracking-[0.16em] opacity-70"
              style={{ color: colors.ink }}
            >
              For {page.recipientName}
            </p>
            <p
              className="mt-1 line-clamp-2 font-display text-[1.55rem] leading-[1.08] tracking-tight"
              style={{ color: colors.ink }}
            >
              {page.title}
            </p>
          </div>
        </div>
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-medium text-muted">
            <CalendarDays className="size-3.5 shrink-0 text-subtle" aria-hidden="true" />
            <span>{dateLine}</span>
            {days === 0 ? (
              <Badge variant="primary" className="ml-auto">
                Today
              </Badge>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <ImageIcon className="size-3.5 text-subtle" aria-hidden="true" />
              {page.imageCount} {pluralize(page.imageCount, 'photo')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Mic2 className="size-3.5 text-subtle" aria-hidden="true" />
              {page.audioCount} {pluralize(page.audioCount, 'audio clip')}
            </span>
            <span className="text-subtle">Edited {formatRelativeTime(page.updatedAt)}</span>
          </div>
        </div>

        {page.status === 'published' ? <ShareLink shareToken={page.shareToken} compact /> : null}

        <div className="mt-auto flex items-center gap-2 pt-1">
          <Link
            to={`/dashboard/birthdays/${page.id}/edit`}
            className={buttonVariants({ variant: 'secondary', size: 'sm', className: 'flex-1' })}
          >
            <PencilLine aria-hidden="true" />
            Open studio
          </Link>
          <Link
            to={`/dashboard/birthdays/${page.id}/preview`}
            className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
            aria-label={`Preview ${page.title}`}
            title="Preview"
          >
            <Eye aria-hidden="true" />
          </Link>
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={`More actions for ${page.title}`} disabled={busy}>
                <MoreHorizontal aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem onSelect={() => navigate(`/dashboard/birthdays/${page.id}/preview`)}>
                <Eye aria-hidden="true" />
                Preview experience
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => navigate(`/dashboard/birthdays/${page.id}/edit`)}>
                <PencilLine aria-hidden="true" />
                Edit in studio
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {page.status === 'draft' ? (
                <DropdownMenuItem onSelect={() => setDialog('publish')}>
                  <Send aria-hidden="true" />
                  Publish…
                </DropdownMenuItem>
              ) : null}
              {page.status === 'published' ? (
                <DropdownMenuItem onSelect={() => void runStatus('unpublish')}>
                  <Undo2 aria-hidden="true" />
                  Unpublish
                </DropdownMenuItem>
              ) : null}
              {page.status !== 'archived' ? (
                <DropdownMenuItem onSelect={() => void runStatus('archive')}>
                  <Archive aria-hidden="true" />
                  Archive
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem onSelect={() => void runStatus('restore')}>
                  <ArchiveRestore aria-hidden="true" />
                  Restore to drafts
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onSelect={() => void onDuplicate()}>
                <Copy aria-hidden="true" />
                Duplicate
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem tone="danger" onSelect={() => setDialog('delete')}>
                <Trash2 aria-hidden="true" />
                Delete…
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <ConfirmDialog
        open={dialog === 'publish'}
        onOpenChange={(open) => setDialog(open ? 'publish' : null)}
        title={`Publish “${page.title}”?`}
        description="Publishing creates a private link that anyone who has it can open. You can unpublish at any time to pause the link."
        confirmLabel="Publish & get link"
        busy={statusAction.isPending}
        onConfirm={() => void runStatus('publish')}
        note={{
          tone: 'info',
          text:
            page.imageCount + page.audioCount > 0
              ? 'Photos and audio on the page become viewable to anyone with the link.'
              : 'This page has no photos or audio yet — you can still share it, or add media first.',
        }}
      />

      <ConfirmDialog
        open={dialog === 'delete'}
        onOpenChange={(open) => setDialog(open ? 'delete' : null)}
        title={`Delete “${page.title}”?`}
        description="This permanently removes the page, its notes, and its uploaded photos and audio. It can’t be undone."
        confirmLabel="Delete permanently"
        tone="danger"
        busy={remove.isPending}
        onConfirm={() => void onDelete()}
      />
    </article>
  );
}
