import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  LoaderCircle,
  Trash2,
  TriangleAlert,
  UploadCloud,
} from 'lucide-react';
import { useRef, useState, type DragEvent } from 'react';
import { toast } from 'sonner';
import type { ResolvedMediaAsset } from '@/features/birthdays/model/types';
import { getServices } from '@/infrastructure';
import { MEDIA_LIMITS } from '@/shared/constants/app';
import { cn } from '@/shared/lib/cn';
import { getErrorMessage } from '@/shared/lib/errors';
import { validateMediaFile } from '@/shared/utils/files';
import { formatBytes } from '@/shared/utils/files';
import { pluralize } from '@/shared/utils/format';
import { ConfirmDialog } from '@/shared/components/confirm-dialog';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { LIMITS } from '@/shared/constants/app';

interface UploadTask {
  key: string;
  name: string;
  status: 'uploading' | 'error';
  error?: string;
}

export interface GalleryEditorProps {
  ownerId: string;
  pageId: string;
  images: ResolvedMediaAsset[];
  onAdded: (asset: ResolvedMediaAsset) => void;
  onRemoved: (mediaId: string) => void;
  onUpdated: (asset: ResolvedMediaAsset) => void;
  onReordered: (images: ResolvedMediaAsset[]) => void;
  /** Hide captions and use a tighter layout (wizard step). */
  simple?: boolean;
}

export function GalleryEditor({
  ownerId,
  pageId,
  images,
  onAdded,
  onRemoved,
  onUpdated,
  onReordered,
  simple = false,
}: GalleryEditorProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [tasks, setTasks] = useState<UploadTask[]>([]);
  const [dragging, setDragging] = useState(false);
  const [pendingRemove, setPendingRemove] = useState<ResolvedMediaAsset | null>(null);
  const [removing, setRemoving] = useState(false);
  const [captionDrafts, setCaptionDrafts] = useState<Record<string, string>>({});
  const [reordering, setReordering] = useState(false);
  const dragDepth = useRef(0);

  const remaining = Math.max(0, MEDIA_LIMITS.maxGalleryImages - images.length);

  const uploadFiles = async (files: File[]) => {
    if (files.length === 0) return;
    let accepted = 0;
    let skippedForLimit = 0;
    for (const file of files) {
      const key = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const validation = validateMediaFile(file, 'image');
      if (!validation.ok) {
        setTasks((current) => [
          ...current,
          { key, name: file.name, status: 'error', error: validation.message },
        ]);
        continue;
      }
      if (images.length + accepted >= MEDIA_LIMITS.maxGalleryImages) {
        skippedForLimit += 1;
        continue;
      }
      accepted += 1;
      setTasks((current) => [...current, { key, name: file.name, status: 'uploading' }]);
      try {
        const asset = await getServices().media.upload(ownerId, pageId, file, 'image');
        onAdded(asset);
        setTasks((current) => current.filter((task) => task.key !== key));
      } catch (error) {
        setTasks((current) =>
          current.map((task) =>
            task.key === key
              ? { ...task, status: 'error', error: getErrorMessage(error, 'Upload failed.') }
              : task,
          ),
        );
      }
    }
    if (skippedForLimit > 0) {
      toast.warning(
        `A gallery holds up to ${MEDIA_LIMITS.maxGalleryImages} photos. ${skippedForLimit} ${pluralize(skippedForLimit, 'photo was', 'photos were')} skipped.`,
      );
    }
  };

  const handleInput = (fileList: FileList | null) => {
    if (!fileList) return;
    const files = Array.from(fileList);
    if (inputRef.current) inputRef.current.value = '';
    void uploadFiles(files);
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    const files = Array.from(event.dataTransfer.files ?? []);
    if (files.length > 0) void uploadFiles(files);
  };

  const persistOrder = async (next: ResolvedMediaAsset[], previous: ResolvedMediaAsset[]) => {
    onReordered(next);
    setReordering(true);
    try {
      await getServices().media.reorder(ownerId, pageId, next.map((asset) => asset.id));
    } catch (error) {
      onReordered(previous);
      toast.error(getErrorMessage(error, 'We couldn’t reorder the photos. Please try again.'));
    } finally {
      setReordering(false);
    }
  };

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= images.length) return;
    const next = [...images];
    const [item] = next.splice(index, 1);
    if (!item) return;
    next.splice(target, 0, item);
    void persistOrder(next, images);
  };

  const saveCaption = async (asset: ResolvedMediaAsset) => {
    const draft = captionDrafts[asset.id];
    if (draft === undefined) return;
    const caption = draft.trim();
    if (caption === asset.caption) return;
    try {
      const updated = await getServices().media.updateCaption(ownerId, asset.id, caption);
      onUpdated({ ...asset, caption: updated.caption });
      setCaptionDrafts((current) => {
        const next = { ...current };
        delete next[asset.id];
        return next;
      });
    } catch (error) {
      toast.error(getErrorMessage(error, 'We couldn’t save that caption.'));
    }
  };

  const confirmRemove = async () => {
    if (!pendingRemove) return;
    setRemoving(true);
    try {
      await getServices().media.remove(ownerId, pendingRemove.id);
      onRemoved(pendingRemove.id);
      setPendingRemove(null);
      toast.success('Photo removed.');
    } catch (error) {
      toast.error(getErrorMessage(error, 'We couldn’t remove that photo. Please try again.'));
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div
        onDragEnter={(event) => {
          event.preventDefault();
          dragDepth.current += 1;
          setDragging(true);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={(event) => {
          event.preventDefault();
          dragDepth.current = Math.max(0, dragDepth.current - 1);
          if (dragDepth.current === 0) setDragging(false);
        }}
        onDrop={onDrop}
        className={cn(
          'flex flex-col items-center justify-center gap-2 rounded-[var(--d-radius-lg)] border border-dashed px-5 py-6 text-center transition-colors',
          dragging ? 'border-primary bg-primary-soft/60' : 'border-border-strong bg-surface-sunken/50',
        )}
      >
        <span className="inline-flex size-10 items-center justify-center rounded-full bg-primary-soft text-primary-hover">
          <UploadCloud className="size-5" aria-hidden="true" />
        </span>
        <div>
          <p className="text-sm font-semibold text-foreground">
            {remaining === 0 ? 'Your gallery is full' : 'Drag photos here, or choose them from your device'}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            JPG, PNG, WebP or GIF · up to {formatBytes(MEDIA_LIMITS.imageInputBytes)} each · {images.length} of{' '}
            {MEDIA_LIMITS.maxGalleryImages} used. Large images are gently resized for fast loading.
          </p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          multiple
          className="sr-only"
          onChange={(event) => handleInput(event.target.files)}
          aria-label="Choose photos to upload"
        />
        <Button
          variant="secondary"
          size="sm"
          className="mt-1"
          disabled={remaining === 0}
          onClick={() => inputRef.current?.click()}
        >
          <ImagePlus aria-hidden="true" />
          {remaining === 0 ? 'Gallery full' : 'Add photos'}
        </Button>
      </div>

      {tasks.length > 0 ? (
        <ul className="space-y-2" aria-live="polite" aria-label="Upload status">
          {tasks.map((task) => (
            <li
              key={task.key}
              className={cn(
                'flex items-center gap-3 rounded-[var(--d-radius-md)] border px-3 py-2.5 text-sm',
                task.status === 'error'
                  ? 'border-[color:color-mix(in_srgb,var(--danger)_25%,transparent)] bg-danger-soft text-danger'
                  : 'border-border bg-surface text-foreground',
              )}
            >
              {task.status === 'uploading' ? (
                <LoaderCircle className="size-4 shrink-0 animate-spin text-primary" aria-hidden="true" />
              ) : (
                <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
              )}
              <span className="min-w-0 flex-1 truncate font-medium">{task.name}</span>
              <span className="shrink-0 text-xs">
                {task.status === 'uploading' ? 'Uploading…' : (task.error ?? 'Couldn’t upload')}
              </span>
              {task.status === 'error' ? (
                <button
                  type="button"
                  className="shrink-0 text-xs font-semibold underline underline-offset-2"
                  onClick={() => setTasks((current) => current.filter((item) => item.key !== task.key))}
                >
                  Dismiss
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}

      {images.length === 0 ? (
        <div className="rounded-[var(--d-radius-lg)] border border-border bg-surface px-5 py-8 text-center">
          <p className="text-sm font-semibold text-foreground">No photos yet</p>
          <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted">
            Photos are optional — but a few favorite moments make the gallery feel like a scrapbook. You can
            always add more later.
          </p>
        </div>
      ) : (
        <ul
          className={cn(
            'grid gap-3',
            simple ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2',
          )}
          aria-label="Gallery photos"
        >
          {images.map((asset, index) => {
            const draft = captionDrafts[asset.id] ?? asset.caption;
            return (
              <li
                key={asset.id}
                className={cn(
                  'group overflow-hidden rounded-[var(--d-radius-md)] border border-border bg-surface shadow-xs',
                  !simple && 'flex flex-col',
                )}
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-surface-sunken">
                  {asset.url ? (
                    <img
                      src={asset.url}
                      alt={asset.caption || `Gallery photo ${index + 1}`}
                      className="size-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center text-xs text-muted">
                      Preview unavailable
                    </div>
                  )}
                  {!simple ? (
                    <div className="absolute right-2 top-2 flex gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
                      <Button
                        variant="secondary"
                        size="icon-sm"
                        className="bg-surface-raised/95 backdrop-blur-sm"
                        aria-label={`Move photo ${index + 1} earlier`}
                        disabled={index === 0 || reordering}
                        onClick={() => move(index, -1)}
                      >
                        <ArrowLeft aria-hidden="true" />
                      </Button>
                      <Button
                        variant="secondary"
                        size="icon-sm"
                        className="bg-surface-raised/95 backdrop-blur-sm"
                        aria-label={`Move photo ${index + 1} later`}
                        disabled={index === images.length - 1 || reordering}
                        onClick={() => move(index, 1)}
                      >
                        <ArrowRight aria-hidden="true" />
                      </Button>
                      <Button
                        variant="secondary"
                        size="icon-sm"
                        className="bg-surface-raised/95 text-danger backdrop-blur-sm hover:bg-danger-soft"
                        aria-label={`Remove photo ${index + 1}`}
                        onClick={() => setPendingRemove(asset)}
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="secondary"
                      size="icon-sm"
                      className="absolute right-2 top-2 bg-surface-raised/95 text-danger backdrop-blur-sm hover:bg-danger-soft"
                      aria-label={`Remove photo ${index + 1}`}
                      onClick={() => setPendingRemove(asset)}
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  )}
                </div>
                {simple ? (
                  <div className="flex items-center justify-between gap-2 px-2.5 py-2">
                    <span className="text-[11px] font-semibold text-muted">Photo {index + 1}</span>
                    {images.length > 1 ? (
                      <span className="flex gap-0.5">
                        <button
                          type="button"
                          aria-label={`Move photo ${index + 1} earlier`}
                          disabled={index === 0 || reordering}
                          onClick={() => move(index, -1)}
                          className="inline-flex size-6 items-center justify-center rounded text-muted hover:bg-surface-sunken disabled:opacity-30"
                        >
                          <ArrowLeft className="size-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Move photo ${index + 1} later`}
                          disabled={index === images.length - 1 || reordering}
                          onClick={() => move(index, 1)}
                          className="inline-flex size-6 items-center justify-center rounded text-muted hover:bg-surface-sunken disabled:opacity-30"
                        >
                          <ArrowRight className="size-3.5" aria-hidden="true" />
                        </button>
                      </span>
                    ) : null}
                  </div>
                ) : (
                  <div className="space-y-1 border-t border-border p-2.5">
                    <label htmlFor={`caption-${asset.id}`} className="sr-only">
                      Caption for photo {index + 1}
                    </label>
                    <Input
                      id={`caption-${asset.id}`}
                      value={draft}
                      maxLength={LIMITS.captionMax}
                      placeholder="Add a caption — an inside joke, a date, a memory…"
                      className="h-9 text-[13px]"
                      onChange={(event) =>
                        setCaptionDrafts((current) => ({ ...current, [asset.id]: event.target.value }))
                      }
                      onBlur={() => void saveCaption(asset)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault();
                          event.currentTarget.blur();
                        }
                      }}
                    />
                    <p className="px-0.5 text-[11px] text-subtle">Saved automatically when you leave the field.</p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={pendingRemove !== null}
        onOpenChange={(open) => (open ? undefined : setPendingRemove(null))}
        title="Remove this photo?"
        description="It will be deleted from the page and your media library. This can’t be undone."
        confirmLabel="Remove photo"
        tone="danger"
        busy={removing}
        onConfirm={() => void confirmRemove()}
      >
        {pendingRemove?.url ? (
          <img
            src={pendingRemove.url}
            alt=""
            className="max-h-44 w-full rounded-[var(--d-radius-md)] object-cover"
          />
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
