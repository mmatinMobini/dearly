import { AudioLines, Images, Music2, Volume2 } from 'lucide-react';
import { toast } from 'sonner';
import { useCurrentUser } from '@/features/authentication/api/use-auth';
import type { ResolvedMediaAsset } from '@/features/birthdays/model/types';
import { getImageAssets } from '@/features/birthdays/utils/page-helpers';
import { useEditorStore } from '@/features/birthday-editor/store/editor-store';
import { getServices } from '@/infrastructure';
import { LIMITS } from '@/shared/constants/app';
import { getErrorMessage } from '@/shared/lib/errors';
import { Field } from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';
import { AudioUploader } from '../shared/audio-uploader';
import { GalleryEditor } from '../shared/gallery-editor';

function PanelSection({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: typeof Images;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-[var(--d-radius-sm)] bg-primary-soft text-primary-hover">
          <Icon className="size-3.5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-display text-lg leading-snug text-foreground">{title}</h2>
          <p className="mt-0.5 text-xs leading-relaxed text-muted">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

export function MediaPanel() {
  const user = useCurrentUser();
  const page = useEditorStore((state) => state.page);
  const addMedia = useEditorStore((state) => state.addMedia);
  const updateMediaAsset = useEditorStore((state) => state.updateMediaAsset);
  const removeMediaAssets = useEditorStore((state) => state.removeMediaAssets);
  const setMediaOrder = useEditorStore((state) => state.setMediaOrder);
  const patchSettings = useEditorStore((state) => state.patchSettings);

  if (!page) return null;

  const ownerId = user.id;
  const images = getImageAssets(page);
  const voice = page.settings.voiceMediaId
    ? (page.media.find((asset) => asset.id === page.settings.voiceMediaId && asset.kind === 'audio') ?? null)
    : null;
  const music = page.settings.musicMediaId
    ? (page.media.find((asset) => asset.id === page.settings.musicMediaId && asset.kind === 'audio') ?? null)
    : null;

  const currentPage = () => {
    const latest = useEditorStore.getState().page;
    if (!latest) throw new Error('The page is no longer open.');
    return latest;
  };

  /**
   * Audio assets are persisted by the media service the moment an upload or
   * recording finishes. The page record only needs its slot reference updated
   * (which autosave persists) and removed assets dropped from the local copy.
   */
  const handleAudioChange = async (slot: 'voice' | 'music', next: ResolvedMediaAsset | null) => {
    const store = useEditorStore.getState();
    const current = currentPage();
    const previousId = slot === 'voice' ? current.settings.voiceMediaId : current.settings.musicMediaId;
    const previousTitle = current.settings.musicTitle;

    if (!next) {
      if (!previousId) return;
      try {
        await getServices().media.remove(ownerId, previousId);
      } catch (error) {
        toast.error(
          getErrorMessage(
            error,
            slot === 'voice'
              ? 'We couldn’t remove the voice note. Please try again.'
              : 'We couldn’t remove the soundtrack. Please try again.',
          ),
        );
        return;
      }
      // Clears the slot reference (and music title for music) and marks the page dirty.
      store.removeMediaAssets([previousId]);
      return;
    }

    // Drop the previous asset from the local copy (the uploader already deleted it in storage).
    if (previousId && previousId !== next.id) {
      store.removeMediaAssets([previousId]);
    }
    store.addMedia(next);
    if (slot === 'voice') {
      store.patchSettings({ voiceMediaId: next.id });
    } else {
      store.patchSettings({ musicMediaId: next.id, musicTitle: previousTitle });
    }
  };

  const volumePercent = Math.round(page.settings.musicVolume * 100);

  return (
    <div className="space-y-7">
      <PanelSection
        icon={Images}
        title="Photo gallery"
        description="Photos save as they upload. Add captions, reorder with the arrows, or remove with the bin."
      >
        <GalleryEditor
          ownerId={ownerId}
          pageId={page.id}
          images={images}
          onAdded={(asset) => addMedia(asset)}
          onRemoved={(mediaId) => removeMediaAssets([mediaId])}
          onUpdated={(asset) => updateMediaAsset(asset.id, { caption: asset.caption })}
          onReordered={(ordered) => setMediaOrder('image', ordered)}
        />
      </PanelSection>

      <div className="border-t border-border pt-6">
        <PanelSection
          icon={AudioLines}
          title="Voice message"
          description="Record in your browser or upload a voice memo. It plays only when your recipient presses play."
        >
          <AudioUploader
            ownerId={ownerId}
            pageId={page.id}
            kind="voice"
            asset={voice}
            allowRecording
            onChange={(next) => void handleAudioChange('voice', next)}
            idleTitle="Add a voice note"
            idleHint="Record right here or upload an audio file. A minute or two is perfect."
          />
        </PanelSection>
      </div>

      <div className="border-t border-border pt-6">
        <PanelSection
          icon={Music2}
          title="Background music"
          description="A soft soundtrack for the experience. It never autoplays — it waits for your recipient to press play."
        >
          <AudioUploader
            ownerId={ownerId}
            pageId={page.id}
            kind="music"
            asset={music}
            onChange={(next) => void handleAudioChange('music', next)}
            idleTitle="Add background music"
            idleHint="Upload an MP3, M4A, WAV, OGG or WebM file up to 25 MB."
          />

          {music ? (
            <div className="mt-4 space-y-4 rounded-[var(--d-radius-lg)] border border-border bg-surface p-4">
              <Field
                id="studio-music-title"
                label="Track title"
                optional
                hint="Shown on the music control. Leave blank to use the file name."
              >
                <Input
                  id="studio-music-title"
                  value={page.settings.musicTitle ?? ''}
                  maxLength={LIMITS.musicTitleMax}
                  autoComplete="off"
                  placeholder={music.fileName.replace(/\.[a-z0-9]{2,5}$/i, '')}
                  onChange={(event) => patchSettings({ musicTitle: event.target.value })}
                />
              </Field>

              <div>
                <div className="flex items-baseline justify-between gap-3">
                  <label
                    htmlFor="studio-music-volume"
                    className="flex items-center gap-2 text-sm font-semibold text-foreground"
                  >
                    <Volume2 className="size-4 text-muted" aria-hidden="true" />
                    Starting volume
                  </label>
                  <span className="font-mono text-xs font-semibold text-muted">{volumePercent}%</span>
                </div>
                <input
                  id="studio-music-volume"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={volumePercent}
                  onChange={(event) => patchSettings({ musicVolume: Number(event.target.value) / 100 })}
                  className="mt-2.5 h-2 w-full cursor-pointer accent-[var(--primary)]"
                  aria-valuetext={`${volumePercent} percent`}
                />
                <p className="mt-1.5 text-xs leading-relaxed text-muted">
                  Fades down automatically while the voice message plays.
                </p>
              </div>
            </div>
          ) : null}
        </PanelSection>
      </div>

      <p className="rounded-[var(--d-radius-md)] bg-surface-sunken px-3.5 py-3 text-xs leading-relaxed text-muted">
        Photo ordering, captions, uploads, and removals are saved to your media library right away. Changes to
        voice, music, and volume save automatically with the rest of the page.
      </p>
    </div>
  );
}
