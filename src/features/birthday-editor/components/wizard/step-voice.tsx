import { ArrowRight, HeartHandshake, Mic } from 'lucide-react';
import { useState } from 'react';
import { getErrorMessage } from '@/shared/lib/errors';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Spinner } from '@/shared/ui/spinner';
import type { ResolvedMediaAsset } from '@/features/birthdays/model/types';
import { attachAudioToPage } from '@/features/birthdays/utils/page-media';
import { getServices } from '@/infrastructure';
import { AudioUploader } from '../shared/audio-uploader';
import { StepActions } from './wizard-shell';
import type { WizardStepProps } from './types';

export function StepVoice({ ownerId, page, save, onContinue, onBack, canGoBack }: WizardStepProps) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const previousId = page.settings.voiceMediaId;
  const voice = previousId ? (page.media.find((asset) => asset.id === previousId && asset.kind === 'audio') ?? null) : null;

  const handleChange = async (next: ResolvedMediaAsset | null) => {
    setError(null);
    setBusy(true);
    try {
      if (!next) {
        if (previousId) {
          try {
            await getServices().media.remove(ownerId, previousId);
          } catch (cause) {
            setError(getErrorMessage(cause, 'We couldn’t remove the voice note. Please try again.'));
            return;
          }
        }
        await save((current) => attachAudioToPage(current, 'voice', null, previousId));
      } else {
        await save((current) => attachAudioToPage(current, 'voice', next, previousId));
      }
    } catch (cause) {
      setError(getErrorMessage(cause, 'We couldn’t save your voice note. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-[var(--d-radius-xl)] border border-border bg-surface p-5 shadow-card sm:p-7">
      {error ? (
        <Alert tone="danger" className="mb-5">
          {error}
        </Alert>
      ) : null}

      <AudioUploader
        ownerId={ownerId}
        pageId={page.id}
        kind="voice"
        asset={voice}
        allowRecording
        onChange={(next) => void handleChange(next)}
        idleTitle="Record or upload a voice note"
        idleHint="Record right here in your browser, or upload a voice memo from your phone. Up to 10 MB is plenty — a minute or two is perfect."
      />

      <div className="mt-5 flex items-start gap-3 rounded-[var(--d-radius-lg)] bg-primary-soft/60 px-4 py-3.5">
        <HeartHandshake className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        <div className="text-sm leading-relaxed text-muted">
          <p className="font-semibold text-foreground">A few ideas for what to say</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            <li>Start with their name — it’s the best opening line.</li>
            <li>Mention a small memory only the two of you share.</li>
            <li>Tell them one thing you hope this year brings.</li>
          </ul>
          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-subtle">
            <Mic className="size-3.5" aria-hidden="true" />
            Voice notes are optional. If recording isn’t available on this device, upload an audio file instead.
          </p>
        </div>
      </div>

      <StepActions onBack={canGoBack ? onBack : undefined} hint="Next: choose a background soundtrack.">
        <Button type="button" size="lg" onClick={onContinue} disabled={busy}>
          {busy ? <Spinner className="size-4" /> : null}
          {voice ? 'Save & continue' : 'Skip for now'}
          {!busy ? <ArrowRight aria-hidden="true" /> : null}
        </Button>
      </StepActions>
    </div>
  );
}
