import { ArrowRight, Music2, Save, Volume2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import type { ResolvedMediaAsset } from '@/features/birthdays/model/types';
import { attachAudioToPage } from '@/features/birthdays/utils/page-media';
import { getServices } from '@/infrastructure';
import { LIMITS } from '@/shared/constants/app';
import { getErrorMessage } from '@/shared/lib/errors';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';
import { Spinner } from '@/shared/ui/spinner';
import { AudioUploader } from '../shared/audio-uploader';
import { StepActions } from './wizard-shell';
import type { WizardStepProps } from './types';

export function StepMusic({ ownerId, page, save, onContinue, onBack, canGoBack }: WizardStepProps) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [musicTitle, setMusicTitle] = useState(page.settings.musicTitle ?? '');
  const [volume, setVolume] = useState(page.settings.musicVolume);

  const previousId = page.settings.musicMediaId;
  const music = previousId ? (page.media.find((asset) => asset.id === previousId && asset.kind === 'audio') ?? null) : null;

  const handleChange = async (next: ResolvedMediaAsset | null) => {
    setError(null);
    setBusy(true);
    try {
      if (!next) {
        if (previousId) {
          try {
            await getServices().media.remove(ownerId, previousId);
          } catch (cause) {
            setError(getErrorMessage(cause, 'We couldn’t remove the soundtrack. Please try again.'));
            return;
          }
        }
        await save((current) => attachAudioToPage(current, 'music', null, previousId));
        setMusicTitle('');
      } else {
        await save((current) => attachAudioToPage(current, 'music', next, previousId));
        setMusicTitle((current) => current.trim() || next.fileName.replace(/\.[a-z0-9]{2,5}$/i, ''));
      }
    } catch (cause) {
      setError(getErrorMessage(cause, 'We couldn’t save that soundtrack. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const title = musicTitle.trim().slice(0, LIMITS.musicTitleMax);
      await save((current) => ({
        ...current,
        settings: {
          ...current.settings,
          musicTitle: current.settings.musicMediaId ? title || null : null,
          musicVolume: Math.min(1, Math.max(0, volume)),
        },
      }));
      toast.success(music ? 'Soundtrack saved.' : 'Music settings saved.');
      onContinue();
    } catch (cause) {
      setError(getErrorMessage(cause, 'We couldn’t save those music settings. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  const percent = Math.round(volume * 100);

  return (
    <form
      onSubmit={(event) => void onSubmit(event)}
      noValidate
      className="rounded-[var(--d-radius-xl)] border border-border bg-surface p-5 shadow-card sm:p-7"
    >
      {error ? (
        <Alert tone="danger" className="mb-5">
          {error}
        </Alert>
      ) : null}

      <AudioUploader
        ownerId={ownerId}
        pageId={page.id}
        kind="music"
        asset={music}
        onChange={(next) => void handleChange(next)}
        idleTitle="Add a song or melody"
        idleHint="Upload an MP3, M4A, WAV, OGG or WebM file. It plays softly behind the experience once your recipient presses play — never automatically."
      />

      <div className="mt-6 space-y-5 border-t border-border pt-6">
        <Field
          id="musicTitle"
          label="Track title"
          optional
          hint={
            music
              ? 'Shown in the music control on the public page. Leave blank to use the file name.'
              : 'Add a soundtrack above to set its title.'
          }
        >
          <Input
            id="musicTitle"
            value={musicTitle}
            onChange={(event) => setMusicTitle(event.target.value)}
            maxLength={LIMITS.musicTitleMax}
            placeholder={music ? music.fileName.replace(/\.[a-z0-9]{2,5}$/i, '') : 'e.g. Golden Hour'}
            disabled={!music}
            autoComplete="off"
          />
        </Field>

        <div>
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="musicVolume" className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Volume2 className="size-4 text-muted" aria-hidden="true" />
              Starting volume
            </label>
            <span className="font-mono text-xs font-semibold text-muted">{percent}%</span>
          </div>
          <input
            id="musicVolume"
            type="range"
            min={0}
            max={100}
            step={5}
            value={percent}
            disabled={!music}
            onChange={(event) => setVolume(Number(event.target.value) / 100)}
            className="mt-3 h-2 w-full cursor-pointer accent-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-50"
            aria-valuetext={`${percent} percent`}
          />
          <div className="mt-1.5 flex justify-between text-[11px] font-medium text-subtle" aria-hidden="true">
            <span>Quiet</span>
            <span>Soft</span>
            <span>Full</span>
          </div>
          <p className="mt-2 flex items-start gap-2 text-xs leading-relaxed text-muted">
            <Music2 className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            Music always waits for your recipient to press play. While the voice note plays, the music dips so
            every word stays clear.
          </p>
        </div>
      </div>

      <StepActions onBack={canGoBack ? onBack : undefined} hint="Next: write the opening note and letter.">
        <Button type="submit" size="lg" disabled={saving || busy}>
          {saving ? <Spinner className="size-4" /> : <Save aria-hidden="true" />}
          Save &amp; continue
          {!saving && !busy ? <ArrowRight aria-hidden="true" /> : null}
        </Button>
      </StepActions>
    </form>
  );
}
