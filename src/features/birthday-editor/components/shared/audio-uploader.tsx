import {
  AudioLines,
  CircleStop,
  Mic,
  Music2,
  Play,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { MAX_RECORDING_SECONDS, useVoiceRecorder } from '@/features/birthday-editor/hooks/use-voice-recorder';
import type { ResolvedMediaAsset } from '@/features/birthdays/model/types';
import { getServices } from '@/infrastructure';
import { MEDIA_LIMITS } from '@/shared/constants/app';
import { cn } from '@/shared/lib/cn';
import { getErrorMessage } from '@/shared/lib/errors';
import { formatBytes, validateMediaFile } from '@/shared/utils/files';
import { formatDuration } from '@/shared/utils/format';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Spinner } from '@/shared/ui/spinner';

export interface AudioUploaderProps {
  ownerId: string;
  pageId: string;
  kind: 'voice' | 'music';
  asset: ResolvedMediaAsset | null;
  onChange: (next: ResolvedMediaAsset | null) => void;
  allowRecording?: boolean;
  idleTitle?: string;
  idleHint?: string;
}

const ACCEPT = 'audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,audio/wav,audio/x-wav,audio/ogg,audio/webm';

export function AudioUploader({
  ownerId,
  pageId,
  kind,
  asset,
  onChange,
  allowRecording = false,
  idleTitle,
  idleHint,
}: AudioUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [replacing, setReplacing] = useState(false);

  const handleFile = async (file: File, replaceExisting: boolean) => {
    setError(null);
    const validation = validateMediaFile(file, 'audio');
    if (!validation.ok) {
      setError(validation.message ?? 'That audio file isn’t supported.');
      return;
    }
    setUploading(true);
    try {
      const uploaded = await getServices().media.upload(ownerId, pageId, file, 'audio');
      const previous = asset;
      if (previous && replaceExisting) {
        try {
          await getServices().media.remove(ownerId, previous.id);
        } catch {
          // The new file is safely attached; an orphaned old asset can be removed from the library.
        }
      }
      onChange(uploaded);
      toast.success(kind === 'voice' ? 'Voice note saved.' : 'Music added.');
    } catch (cause) {
      setError(getErrorMessage(cause, 'We couldn’t upload that audio file. Please try again.'));
    } finally {
      setUploading(false);
      setReplacing(false);
    }
  };

  const recorder = useVoiceRecorder((file) => {
    void handleFile(file, Boolean(asset));
  });

  const openPicker = (action: 'replace' | 'attach') => {
    setReplacing(action === 'replace');
    inputRef.current?.setAttribute('data-action', action);
    inputRef.current?.click();
  };

  const recording = recorder.status === 'recording';
  const requesting = recorder.status === 'requesting';
  const busy = uploading || requesting;

  const onRemove = () => {
    setError(null);
    onChange(null);
  };

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        aria-label={kind === 'voice' ? 'Upload a voice note audio file' : 'Upload a music audio file'}
        onChange={(event) => {
          const file = event.target.files?.[0];
          const shouldReplace = inputRef.current?.getAttribute('data-action') === 'replace';
          if (inputRef.current) {
            inputRef.current.value = '';
            inputRef.current.removeAttribute('data-action');
          }
          if (file) void handleFile(file, shouldReplace);
          else setReplacing(false);
        }}
      />

      {error ? <Alert tone="danger">{error}</Alert> : null}
      {recorder.error && !recording ? <Alert tone="danger">{recorder.error}</Alert> : null}

      {recording ? (
        <div className="rounded-[var(--d-radius-lg)] border border-[color:color-mix(in_srgb,var(--danger)_35%,transparent)] bg-danger-soft/70 p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="relative inline-flex size-10 items-center justify-center rounded-full bg-danger text-danger-foreground">
                <Mic className="size-4" aria-hidden="true" />
                <span className="absolute inset-0 animate-ping rounded-full bg-danger/40" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-foreground" role="status" aria-live="polite">
                  Recording… {formatDuration(recorder.seconds)}
                </p>
                <p className="text-xs text-muted">
                  Up to {formatDuration(MAX_RECORDING_SECONDS)}. Speak naturally — you can re-record any time.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={recorder.cancel}>
                Cancel
              </Button>
              <Button variant="danger" size="sm" onClick={recorder.stop} disabled={uploading}>
                <CircleStop aria-hidden="true" />
                Stop &amp; keep
              </Button>
            </div>
          </div>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-black/10">
            <div
              className="h-full rounded-full bg-danger transition-[width] duration-1000 ease-linear"
              style={{ width: `${Math.min(100, (recorder.seconds / MAX_RECORDING_SECONDS) * 100)}%` }}
            />
          </div>
        </div>
      ) : asset ? (
        <div className="rounded-[var(--d-radius-lg)] border border-border bg-surface p-4 shadow-xs">
          <div className="flex flex-wrap items-start gap-3">
            <span
              className={cn(
                'inline-flex size-11 shrink-0 items-center justify-center rounded-[var(--d-radius-md)]',
                kind === 'voice' ? 'bg-primary-soft text-primary-hover' : 'bg-gold-soft text-gold-foreground',
              )}
            >
              {kind === 'voice' ? <AudioLines className="size-5" aria-hidden="true" /> : <Music2 className="size-5" aria-hidden="true" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">{asset.fileName}</p>
              <p className="mt-0.5 text-xs text-muted">
                {asset.durationSeconds ? `${formatDuration(asset.durationSeconds)} · ` : ''}
                {formatBytes(asset.sizeBytes)} · {asset.mimeType.replace('audio/', '').toUpperCase()}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {allowRecording ? (
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={busy}
                  onClick={() => {
                    setError(null);
                    void recorder.start();
                  }}
                >
                  <Mic aria-hidden="true" />
                  Re-record
                </Button>
              ) : null}
              <Button variant="secondary" size="sm" disabled={busy} onClick={() => openPicker('replace')}>
                {uploading && replacing ? <Spinner className="size-4" /> : <RefreshCw aria-hidden="true" />}
                Replace
              </Button>
              <Button variant="danger-ghost" size="sm" disabled={busy} onClick={onRemove}>
                <Trash2 aria-hidden="true" />
                Remove
              </Button>
            </div>
          </div>

          {asset.url ? (
            <audio
              controls
              preload="metadata"
              src={asset.url}
              className="mt-4 h-10 w-full"
              aria-label={kind === 'voice' ? 'Voice note preview' : 'Music preview'}
            />
          ) : (
            <p className="mt-3 rounded-[var(--d-radius-sm)] bg-surface-sunken px-3 py-2 text-xs text-muted">
              The preview couldn’t be loaded right now. The file is still saved — try refreshing the page.
            </p>
          )}
          {kind === 'music' ? (
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Music never autoplays on the public page. Visitors choose when to start it.
            </p>
          ) : null}
        </div>
      ) : (
        <div className="rounded-[var(--d-radius-lg)] border border-dashed border-border-strong bg-surface-sunken/40 p-5">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span
                className={cn(
                  'inline-flex size-11 shrink-0 items-center justify-center rounded-[var(--d-radius-md)]',
                  kind === 'voice' ? 'bg-primary-soft text-primary-hover' : 'bg-gold-soft text-gold-foreground',
                )}
              >
                {kind === 'voice' ? <Mic className="size-5" aria-hidden="true" /> : <Play className="size-5" aria-hidden="true" />}
              </span>
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {idleTitle ?? (kind === 'voice' ? 'Add a voice note' : 'Add background music')}
                </p>
                <p className="mt-0.5 max-w-md text-xs leading-relaxed text-muted">
                  {idleHint ??
                    (kind === 'voice'
                      ? 'Record right here or upload an audio file. Hearing your voice is often the part people replay most.'
                      : `Upload an MP3, M4A, WAV, OGG or WebM file up to ${formatBytes(MEDIA_LIMITS.audioBytes)}.`)}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              {allowRecording ? (
                <Button
                  size="sm"
                  disabled={busy}
                  onClick={() => {
                    setError(null);
                    void recorder.start();
                  }}
                >
                  {requesting ? <Spinner className="size-4" /> : <Mic aria-hidden="true" />}
                  {requesting ? 'Waiting for mic…' : 'Record'}
                </Button>
              ) : null}
              <Button variant="secondary" size="sm" disabled={busy} onClick={() => openPicker('attach')}>
                {uploading && !allowRecording ? <Spinner className="size-4" /> : <Upload aria-hidden="true" />}
                {uploading ? 'Uploading…' : 'Upload audio'}
              </Button>
            </div>
          </div>
          {uploading && allowRecording ? (
            <p className="mt-3 flex items-center gap-2 text-xs font-medium text-muted" role="status">
              <Spinner className="size-3.5" /> Processing your recording…
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}
