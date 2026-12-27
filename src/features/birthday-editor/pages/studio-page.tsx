import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Check,
  ExternalLink,
  Eye,
  Images,
  LayoutList,
  LoaderCircle,
  Monitor,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Rocket,
  Settings2,
  Smartphone,
  TriangleAlert,
  Undo2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useCurrentUser } from '@/features/authentication/api/use-auth';
import { useBirthdayDetail, useStatusAction } from '@/features/birthdays/api/use-birthdays';
import { ShareLink } from '@/features/birthdays/components/share-link';
import { StatusBadge } from '@/features/birthdays/components/status-badge';
import { useAutosave } from '@/features/birthday-editor/hooks/use-autosave';
import { validateDraftForSave, validateForPublish } from '@/features/birthday-editor/model/draft-validation';
import {
  useEditorStore,
  type EditorPanel,
  type SaveStatus,
} from '@/features/birthday-editor/store/editor-store';
import { queryKeys } from '@/shared/constants/query-keys';
import { useDocumentMeta } from '@/shared/hooks/use-document-meta';
import { cn } from '@/shared/lib/cn';
import { getErrorMessage } from '@/shared/lib/errors';
import { withBasePath } from '@/shared/lib/paths';
import { Alert } from '@/shared/ui/alert';
import { Button, buttonVariants } from '@/shared/ui/button';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog';
import { Skeleton } from '@/shared/ui/skeleton';
import { Spinner } from '@/shared/ui/spinner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs';
import { EditorMessage } from '../components/editor-message';
import { ContentPanel } from '../components/studio/content-panel';
import { DesignPanel } from '../components/studio/design-panel';
import { DetailsPanel } from '../components/studio/details-panel';
import { MediaPanel } from '../components/studio/media-panel';
import { StudioPreview } from '../components/studio/studio-preview';

function SaveIndicator({ status }: { status: SaveStatus }) {
  if (status === 'saving') {
    return (
      <span
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted"
        role="status"
        aria-live="polite"
      >
        <Spinner className="size-3.5" />
        <span className="hidden sm:inline">Saving…</span>
        <span className="sm:hidden">Saving</span>
      </span>
    );
  }
  if (status === 'error') {
    return (
      <span
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-danger"
        role="status"
        aria-live="polite"
      >
        <TriangleAlert className="size-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">Not saved</span>
        <span className="sm:hidden">Unsaved</span>
      </span>
    );
  }
  if (status === 'dirty') {
    return (
      <span
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted"
        role="status"
        aria-live="polite"
      >
        <span className="size-1.5 rounded-full bg-gold" aria-hidden="true" />
        <span className="hidden sm:inline">Unsaved changes</span>
        <span className="sm:hidden">Unsaved</span>
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted"
      role="status"
      aria-live="polite"
    >
      <Check className="size-3.5 text-sage" aria-hidden="true" />
      <span className="hidden sm:inline">All changes saved</span>
      <span className="sm:hidden">Saved</span>
    </span>
  );
}

function StudioSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Opening the studio"
      className="flex h-dvh flex-col overflow-hidden bg-background"
    >
      <div className="flex h-14 shrink-0 items-center gap-3 border-b border-border bg-surface px-4">
        <Skeleton className="size-8 rounded-[var(--d-radius-sm)]" />
        <Skeleton className="h-4 w-44" />
        <Skeleton className="ml-auto h-8 w-28" />
      </div>
      <div className="grid min-h-0 flex-1 lg:grid-cols-[26.5rem_minmax(0,1fr)]">
        <div className="space-y-4 border-b border-border p-4 lg:border-b-0 lg:border-r">
          <Skeleton className="h-9 w-full" />
          {[0, 1, 2, 3, 4].map((item) => (
            <Skeleton key={item} className="h-14 w-full" />
          ))}
        </div>
        <div className="hidden p-5 lg:block">
          <Skeleton className="h-full min-h-[20rem] w-full rounded-[var(--d-radius-lg)]" />
        </div>
      </div>
      <span className="sr-only">
        <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> Opening the studio…
      </span>
    </div>
  );
}

const TOGGLE_BUTTON =
  'inline-flex size-7 items-center justify-center rounded-[var(--d-radius-xs)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

export default function StudioPage() {
  const { id } = useParams<{ id: string }>();
  const user = useCurrentUser();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const detailQuery = useBirthdayDetail(user.id, id);
  const statusAction = useStatusAction(user.id);
  const { flush, retry } = useAutosave(user.id);

  const storePage = useEditorStore((state) => state.page);
  const hydratedFor = useEditorStore((state) => state.hydratedFor);
  const saveStatus = useEditorStore((state) => state.saveStatus);
  const saveError = useEditorStore((state) => state.saveError);
  const panel = useEditorStore((state) => state.panel);
  const selectedSection = useEditorStore((state) => state.selectedSection);
  const device = useEditorStore((state) => state.device);
  const setPanel = useEditorStore((state) => state.setPanel);
  const setDevice = useEditorStore((state) => state.setDevice);

  const [panelOpen, setPanelOpen] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [unpublishing, setUnpublishing] = useState(false);
  const [publishIssues, setPublishIssues] = useState<string[] | null>(null);
  const [publishedOpen, setPublishedOpen] = useState(false);

  const page = storePage && hydratedFor === id ? storePage : null;

  useDocumentMeta({ title: page ? `${page.title} — Studio · Dearly` : 'Studio — Dearly', noindex: true });

  // Hydrate the working copy the first time this page is opened in the session.
  // Returning from preview keeps the store's newer (possibly unsaved) edits.
  useEffect(() => {
    const data = detailQuery.data;
    if (!data) return;
    const state = useEditorStore.getState();
    if (state.hydratedFor === data.id && state.page) return;
    state.hydrate(data);
  }, [detailQuery.data]);

  // Keep the detail cache in step with the working copy so other screens in this
  // session (and same-tab navigation) immediately see the latest edits.
  useEffect(() => {
    if (!page || !id) return;
    queryClient.setQueryData(queryKeys.birthdays.detail(user.id, id), page);
  }, [page, id, queryClient, user.id]);

  // Refresh dashboard lists and activity when leaving the studio.
  useEffect(
    () => () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.birthdays.list(user.id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.birthdays.activities(user.id) });
    },
    [queryClient, user.id],
  );

  const goToPreview = useCallback(async () => {
    if (!id) return;
    await flush();
    navigate(`/dashboard/birthdays/${id}/preview`);
  }, [flush, id, navigate]);

  const handlePublish = useCallback(async () => {
    if (!page || publishing) return;
    setPublishing(true);
    try {
      const flushed = await flush();
      const current = useEditorStore.getState().page;
      if (!flushed || !current) {
        const state = useEditorStore.getState();
        if (state.saveError) toast.error(state.saveError);
        return;
      }
      const issues = validateForPublish(current);
      if (issues.length > 0) {
        setPublishIssues(issues);
        return;
      }
      const saved = await statusAction.mutateAsync({ id: current.id, action: 'publish' });
      useEditorStore.getState().applyServerPage(saved);
      setPublishedOpen(true);
      toast.success('Published! Your private share link is ready.');
    } catch (error) {
      toast.error(getErrorMessage(error, 'We couldn’t publish this birthday. Please try again.'));
    } finally {
      setPublishing(false);
    }
  }, [flush, page, publishing, statusAction]);

  const handleUnpublish = useCallback(async () => {
    const current = useEditorStore.getState().page;
    if (!current || unpublishing) return;
    setUnpublishing(true);
    try {
      // Save any pending edits first so the draft keeps everything written so far.
      await flush();
      const saved = await statusAction.mutateAsync({ id: current.id, action: 'unpublish' });
      useEditorStore.getState().applyServerPage(saved);
      toast.success('Moved back to drafts. The public link is paused.');
    } catch (error) {
      toast.error(getErrorMessage(error, 'We couldn’t unpublish this birthday. Please try again.'));
    } finally {
      setUnpublishing(false);
    }
  }, [flush, statusAction, unpublishing]);

  if (detailQuery.isPending) {
    return <StudioSkeleton />;
  }

  if (detailQuery.isError) {
    return (
      <EditorMessage
        tone="error"
        title="We couldn’t open the studio."
        onRetry={() => void detailQuery.refetch()}
        retrying={detailQuery.isFetching}
      >
        <p>
          Something got in the way while loading this birthday. Your work is safe — check your connection and
          try again.
        </p>
      </EditorMessage>
    );
  }

  if (detailQuery.data === null) {
    return (
      <EditorMessage tone="not-found" title="We couldn’t find that birthday.">
        <p>The link may be out of date, or the birthday may have been deleted from your workspace.</p>
      </EditorMessage>
    );
  }

  if (!page) {
    return <StudioSkeleton />;
  }

  const archived = page.status === 'archived';
  const published = page.status === 'published';
  const canRetry = saveStatus === 'error' && validateDraftForSave(page).length === 0;
  const statusBusy = statusAction.isPending || publishing || unpublishing;

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      <header className="flex shrink-0 flex-wrap items-center gap-x-2.5 gap-y-2 border-b border-border bg-surface px-3 py-2 sm:px-4 lg:h-14 lg:flex-nowrap lg:py-0">
        <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2">
          <Link
            to="/dashboard/birthdays"
            aria-label="Back to birthdays"
            title="Back to birthdays"
            className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
          >
            <ArrowLeft aria-hidden="true" />
          </Link>
          <h1 className="truncate text-sm font-semibold text-foreground">{page.title}</h1>
          <StatusBadge status={page.status} className="shrink-0" />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
          <SaveIndicator status={saveStatus} />

          <div className="hidden items-center gap-1 lg:flex">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setPanelOpen((open) => !open)}
              aria-pressed={panelOpen}
              aria-label={panelOpen ? 'Hide editor panel' : 'Show editor panel'}
              title={panelOpen ? 'Hide editor panel' : 'Show editor panel'}
            >
              {panelOpen ? <PanelLeftClose aria-hidden="true" /> : <PanelLeftOpen aria-hidden="true" />}
            </Button>
            <div
              role="group"
              aria-label="Preview size"
              className="inline-flex items-center gap-0.5 rounded-[var(--d-radius-md)] bg-surface-sunken p-0.5"
            >
              <button
                type="button"
                onClick={() => setDevice('desktop')}
                aria-pressed={device === 'desktop'}
                aria-label="Desktop preview"
                title="Desktop preview"
                className={cn(
                  TOGGLE_BUTTON,
                  device === 'desktop'
                    ? 'bg-surface-raised text-foreground shadow-xs'
                    : 'text-muted hover:text-foreground',
                )}
              >
                <Monitor className="size-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setDevice('mobile')}
                aria-pressed={device === 'mobile'}
                aria-label="Phone preview"
                title="Phone preview"
                className={cn(
                  TOGGLE_BUTTON,
                  device === 'mobile'
                    ? 'bg-surface-raised text-foreground shadow-xs'
                    : 'text-muted hover:text-foreground',
                )}
              >
                <Smartphone className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => void goToPreview()}
            aria-label="Preview experience"
            title="Preview experience"
            className="px-2 sm:px-3"
          >
            <Eye aria-hidden="true" />
            <span className="hidden sm:inline">Preview</span>
          </Button>

          {published ? (
            <>
              <ShareLink shareToken={page.shareToken} compact />
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void handleUnpublish()}
                disabled={statusBusy}
                aria-label="Unpublish birthday"
              >
                {unpublishing ? <Spinner className="size-3.5" /> : <Undo2 aria-hidden="true" />}
                <span className="hidden md:inline">Unpublish</span>
              </Button>
            </>
          ) : (
            <Button
              size="sm"
              onClick={() => void handlePublish()}
              disabled={publishing || archived}
              title={archived ? 'Restore this birthday from Birthdays before publishing.' : undefined}
            >
              {publishing ? <Spinner className="size-3.5" /> : <Rocket aria-hidden="true" />}
              {publishing ? 'Publishing…' : 'Publish'}
            </Button>
          )}
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {panelOpen ? (
          <aside
            aria-label="Editor panel"
            className="flex min-h-0 min-w-0 flex-1 flex-col border-r border-border bg-surface lg:w-[26.5rem] lg:flex-none"
          >
            {saveStatus === 'error' && saveError ? (
              <div className="shrink-0 border-b border-border p-3 sm:px-4">
                <Alert tone="danger" title="Changes aren’t saved yet">
                  <p>{saveError}</p>
                  {canRetry ? (
                    <button
                      type="button"
                      onClick={retry}
                      className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold underline underline-offset-2 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <RefreshCw className="size-3" aria-hidden="true" />
                      Try saving again
                    </button>
                  ) : null}
                </Alert>
              </div>
            ) : null}

            {archived ? (
              <div className="shrink-0 border-b border-border p-3 sm:px-4">
                <Alert tone="warning" title="This birthday is archived">
                  Restore it from your{' '}
                  <Link to="/dashboard/birthdays" className="font-semibold underline underline-offset-2">
                    birthdays list
                  </Link>{' '}
                  to publish it again. Your edits here are kept.
                </Alert>
              </div>
            ) : null}

            <Tabs
              value={panel}
              onValueChange={(value) => setPanel(value as EditorPanel)}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="shrink-0 border-b border-border px-3 py-3 sm:px-4">
                <TabsList className="grid w-full grid-cols-4 gap-1">
                  <TabsTrigger value="content" className="px-2 text-xs">
                    <LayoutList aria-hidden="true" />
                    Content
                  </TabsTrigger>
                  <TabsTrigger value="design" className="px-2 text-xs">
                    <Palette aria-hidden="true" />
                    Design
                  </TabsTrigger>
                  <TabsTrigger value="media" className="px-2 text-xs">
                    <Images aria-hidden="true" />
                    Media
                  </TabsTrigger>
                  <TabsTrigger value="details" className="px-2 text-xs">
                    <Settings2 aria-hidden="true" />
                    Details
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 sm:px-4">
                <TabsContent value="content">
                  <ContentPanel />
                </TabsContent>
                <TabsContent value="design">
                  <DesignPanel />
                </TabsContent>
                <TabsContent value="media">
                  <MediaPanel />
                </TabsContent>
                <TabsContent value="details">
                  <DetailsPanel
                    onOpenWizard={() =>
                      navigate(`/dashboard/birthdays/${page.id}/wizard?step=1&from=studio`)
                    }
                  />
                </TabsContent>
              </div>
            </Tabs>
          </aside>
        ) : null}

        <div className="hidden min-h-0 min-w-0 flex-1 lg:flex lg:flex-col">
          <StudioPreview page={page} device={device} selectedSection={selectedSection} />
        </div>
      </div>

      <Dialog
        open={publishIssues !== null}
        onOpenChange={(open) => {
          if (!open) setPublishIssues(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Almost ready to publish</DialogTitle>
            <DialogDescription>
              A few details still need your attention before {page.recipientName}’s experience can go live.
              You can fix them right here in the studio.
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <Alert tone="warning" title="Before you publish">
              <ul className="mt-1 list-disc space-y-1 pl-4">
                {(publishIssues ?? []).map((issue) => (
                  <li key={issue}>{issue}</li>
                ))}
              </ul>
            </Alert>
            <p className="mt-3 text-xs leading-relaxed text-muted">
              Opening note, envelope, and letter copy live in the Content tab; the date and names are in
              Details. Any section you don’t need can be hidden with its switch.
            </p>
          </DialogBody>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setPublishIssues(null)}>
              Keep editing
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={publishedOpen} onOpenChange={setPublishedOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>It’s live.</DialogTitle>
            <DialogDescription>
              {page.recipientName}’s birthday experience is published. Share this private link — anyone who
              has it can open the celebration.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-4">
            <ShareLink shareToken={page.shareToken} />
            <p className="flex items-start gap-2 rounded-[var(--d-radius-lg)] bg-sage-soft/60 px-3.5 py-3 text-xs leading-relaxed text-sage-foreground">
              <Check className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              You can keep editing and everything saves automatically. Unpublish any time to pause the link.
            </p>
          </DialogBody>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setPublishedOpen(false)}>
              Keep editing
            </Button>
            <a
              href={withBasePath(`/b/${page.shareToken}`)}
              target="_blank"
              rel="noreferrer"
              className={buttonVariants()}
            >
              <ExternalLink aria-hidden="true" />
              Open the celebration
            </a>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
