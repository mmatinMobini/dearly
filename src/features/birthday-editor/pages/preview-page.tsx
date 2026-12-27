import { ArrowLeft, ExternalLink, Eye, Lock } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { RouteFallback } from '@/app/router/fallback';
import { useCurrentUser } from '@/features/authentication/api/use-auth';
import { useBirthdayDetail } from '@/features/birthdays/api/use-birthdays';
import { StatusBadge } from '@/features/birthdays/components/status-badge';
import { useEditorStore } from '@/features/birthday-editor/store/editor-store';
import { PublicExperience } from '@/features/public-experience/components/public-experience';
import { getServices } from '@/infrastructure';
import { useDocumentMeta } from '@/shared/hooks/use-document-meta';
import { withBasePath } from '@/shared/lib/paths';
import { buttonVariants } from '@/shared/ui/button';
import { EditorMessage } from '../components/editor-message';

/**
 * Full-screen preview of the recipient experience. Reads the studio working copy
 * when it is open for the same page (so unsaved edits show up), otherwise loads
 * the saved page from the backend.
 */
export default function PreviewPage() {
  const { id } = useParams<{ id: string }>();
  const user = useCurrentUser();
  const detailQuery = useBirthdayDetail(user.id, id);
  const storePage = useEditorStore((state) => state.page);
  const hydratedFor = useEditorStore((state) => state.hydratedFor);

  const page = useMemo(() => {
    if (storePage && hydratedFor === id) return storePage;
    return detailQuery.data ?? null;
  }, [storePage, hydratedFor, id, detailQuery.data]);

  const experience = useMemo(
    () => (page ? getServices().birthdays.buildPreview(page) : null),
    [page],
  );

  useDocumentMeta({
    title: page ? `Preview · ${page.title} — Dearly` : 'Preview — Dearly',
    noindex: true,
  });

  if (!page) {
    if (detailQuery.isPending) {
      return <RouteFallback variant="full" label="Preparing your preview…" />;
    }
    if (detailQuery.isError) {
      return (
        <EditorMessage
          tone="error"
          title="We couldn’t open this preview."
          onRetry={() => void detailQuery.refetch()}
          retrying={detailQuery.isFetching}
        >
          <p>Something got in the way while loading this birthday. Check your connection and try again.</p>
        </EditorMessage>
      );
    }
    return (
      <EditorMessage tone="not-found" title="We couldn’t find that birthday.">
        <p>The link may be out of date, or the birthday may have been deleted from your workspace.</p>
      </EditorMessage>
    );
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-surface px-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Link
            to={`/dashboard/birthdays/${page.id}/edit`}
            className={buttonVariants({ variant: 'secondary', size: 'sm' })}
          >
            <ArrowLeft aria-hidden="true" />
            <span className="hidden sm:inline">Back to studio</span>
            <span className="sm:hidden">Studio</span>
          </Link>
          <span className="hidden h-5 w-px bg-border sm:block" aria-hidden="true" />
          <span className="hidden min-w-0 items-center gap-1.5 text-sm font-semibold text-foreground md:flex">
            <Eye className="size-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="max-w-[18rem] truncate">{page.title}</span>
          </span>
          <StatusBadge status={page.status} className="hidden shrink-0 sm:inline-flex" />
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden items-center gap-1.5 text-xs font-medium text-muted lg:inline-flex">
            <Lock className="size-3.5" aria-hidden="true" />
            Only you can see this preview
          </span>
          {page.status === 'published' ? (
            <a
              href={withBasePath(`/b/${page.shareToken}`)}
              target="_blank"
              rel="noreferrer"
              className={buttonVariants({ variant: 'ghost', size: 'sm' })}
            >
              <ExternalLink aria-hidden="true" />
              Live page
            </a>
          ) : null}
        </div>
      </header>

      <main className="relative min-h-0 flex-1 bg-surface-sunken/70 p-2 sm:p-4">
        <div className="mx-auto h-full overflow-hidden rounded-[var(--d-radius-lg)] border border-border bg-surface shadow-card">
          {experience ? <PublicExperience experience={experience} mode="preview" /> : null}
        </div>
      </main>
    </div>
  );
}
