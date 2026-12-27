import { AudioLines, Images } from 'lucide-react';
import { clampCandleCount } from '@/features/birthdays/model/defaults';
import type {
  BirthdayPageView,
  BirthdaySection,
  SectionConfigMap,
  SectionType,
} from '@/features/birthdays/model/types';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';
import { Textarea } from '@/shared/ui/textarea';

type ConfigPatch = Partial<SectionConfigMap[SectionType]>;

interface EditorProps<T extends SectionType> {
  config: SectionConfigMap[T];
  onChange: (patch: Partial<SectionConfigMap[T]>) => void;
}

function OpeningFields({ config, onChange }: EditorProps<'opening'>) {
  return (
    <div className="space-y-4">
      <Field
        id="section-opening-eyebrow"
        label="Small heading"
        optional
        hint="A short line above the headline, like “A little something for you”."
      >
        <Input
          id="section-opening-eyebrow"
          value={config.eyebrow}
          maxLength={80}
          autoComplete="off"
          onChange={(event) => onChange({ eyebrow: event.target.value })}
        />
      </Field>
      <Field id="section-opening-title" label="Headline">
        <Input
          id="section-opening-title"
          value={config.title}
          maxLength={120}
          autoComplete="off"
          onChange={(event) => onChange({ title: event.target.value })}
        />
      </Field>
      <Field id="section-opening-message" label="Message" hint={`${config.message.length} of 1200 characters`}>
        <Textarea
          id="section-opening-message"
          rows={4}
          maxLength={1200}
          value={config.message}
          onChange={(event) => onChange({ message: event.target.value })}
        />
      </Field>
    </div>
  );
}

function GiftFields({ config, onChange }: EditorProps<'gift'>) {
  return (
    <div className="space-y-4">
      <Field id="section-gift-title" label="Envelope heading">
        <Input
          id="section-gift-title"
          value={config.title}
          maxLength={80}
          autoComplete="off"
          onChange={(event) => onChange({ title: event.target.value })}
        />
      </Field>
      <Field id="section-gift-prompt" label="Prompt next to the envelope" optional>
        <Input
          id="section-gift-prompt"
          value={config.prompt}
          maxLength={80}
          autoComplete="off"
          placeholder="Open when you’re ready…"
          onChange={(event) => onChange({ prompt: event.target.value })}
        />
      </Field>
      <Field
        id="section-gift-reveal"
        label="Message tucked inside"
        hint="Appears once they open the envelope. A little note, a wish, or a surprise."
      >
        <Textarea
          id="section-gift-reveal"
          rows={3}
          maxLength={400}
          value={config.revealMessage}
          onChange={(event) => onChange({ revealMessage: event.target.value })}
        />
      </Field>
    </div>
  );
}

function CakeFields({ config, onChange }: EditorProps<'cake'>) {
  const candleCount = clampCandleCount(config.candleCount);
  return (
    <div className="space-y-4">
      <Field id="section-cake-title" label="Cake heading">
        <Input
          id="section-cake-title"
          value={config.title}
          maxLength={80}
          autoComplete="off"
          onChange={(event) => onChange({ title: event.target.value })}
        />
      </Field>
      <Field id="section-cake-subtitle" label="Subtitle" optional>
        <Textarea
          id="section-cake-subtitle"
          rows={2}
          maxLength={200}
          value={config.subtitle}
          onChange={(event) => onChange({ subtitle: event.target.value })}
        />
      </Field>

      <div>
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="section-cake-candles" className="text-sm font-semibold text-foreground">
            Candles on the cake
          </label>
          <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-bold text-primary-hover">
            {candleCount} {candleCount === 1 ? 'candle' : 'candles'}
          </span>
        </div>
        <input
          id="section-cake-candles"
          type="range"
          min={1}
          max={9}
          step={1}
          value={candleCount}
          onChange={(event) => onChange({ candleCount: clampCandleCount(Number(event.target.value)) })}
          className="mt-3 h-2 w-full cursor-pointer accent-[var(--primary)]"
          aria-valuetext={`${candleCount} ${candleCount === 1 ? 'candle' : 'candles'}`}
        />
        <p className="mt-1.5 text-xs leading-relaxed text-muted">
          Up to nine. Each candle can be tapped out one by one, or blown out together.
        </p>
      </div>

      <Field id="section-cake-wish" label="Wish message" hint="Shown after every candle is out.">
        <Textarea
          id="section-cake-wish"
          rows={2}
          maxLength={200}
          value={config.wishMessage}
          onChange={(event) => onChange({ wishMessage: event.target.value })}
        />
      </Field>
    </div>
  );
}

function GalleryFields({
  config,
  onChange,
  photoCount,
  onOpenMedia,
}: EditorProps<'gallery'> & { photoCount: number; onOpenMedia: () => void }) {
  return (
    <div className="space-y-4">
      <Field id="section-gallery-title" label="Gallery heading">
        <Input
          id="section-gallery-title"
          value={config.title}
          maxLength={80}
          autoComplete="off"
          onChange={(event) => onChange({ title: event.target.value })}
        />
      </Field>
      <Field id="section-gallery-subtitle" label="Subtitle" optional>
        <Textarea
          id="section-gallery-subtitle"
          rows={2}
          maxLength={200}
          value={config.subtitle}
          onChange={(event) => onChange({ subtitle: event.target.value })}
        />
      </Field>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--d-radius-md)] bg-surface-sunken px-3.5 py-3">
        <p className="flex items-center gap-2 text-xs leading-relaxed text-muted">
          <Images className="size-4 shrink-0 text-primary" aria-hidden="true" />
          {photoCount === 0
            ? 'No photos yet — the gallery shows a gentle placeholder until you add some.'
            : `${photoCount} ${photoCount === 1 ? 'photo' : 'photos'} in the scrapbook.`}
        </p>
        <Button type="button" variant="secondary" size="sm" onClick={onOpenMedia}>
          Manage photos
        </Button>
      </div>
    </div>
  );
}

function VoiceFields({
  config,
  onChange,
  hasVoice,
  onOpenMedia,
}: EditorProps<'voice'> & { hasVoice: boolean; onOpenMedia: () => void }) {
  return (
    <div className="space-y-4">
      <Field id="section-voice-title" label="Voice section heading">
        <Input
          id="section-voice-title"
          value={config.title}
          maxLength={80}
          autoComplete="off"
          onChange={(event) => onChange({ title: event.target.value })}
        />
      </Field>
      <Field id="section-voice-subtitle" label="Subtitle" optional>
        <Textarea
          id="section-voice-subtitle"
          rows={2}
          maxLength={200}
          value={config.subtitle}
          onChange={(event) => onChange({ subtitle: event.target.value })}
        />
      </Field>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--d-radius-md)] bg-surface-sunken px-3.5 py-3">
        <p className="flex items-center gap-2 text-xs leading-relaxed text-muted">
          <AudioLines className="size-4 shrink-0 text-primary" aria-hidden="true" />
          {hasVoice
            ? 'A voice note is attached and ready to play.'
            : 'No voice note attached yet — the section shows a gentle placeholder.'}
        </p>
        <Button type="button" variant="secondary" size="sm" onClick={onOpenMedia}>
          Manage audio
        </Button>
      </div>
    </div>
  );
}

function LetterFields({ config, onChange }: EditorProps<'letter'>) {
  return (
    <div className="space-y-4">
      <Field id="section-letter-title" label="Letter heading">
        <Input
          id="section-letter-title"
          value={config.title}
          maxLength={120}
          autoComplete="off"
          onChange={(event) => onChange({ title: event.target.value })}
        />
      </Field>
      <Field id="section-letter-salutation" label="Salutation" optional>
        <Input
          id="section-letter-salutation"
          value={config.salutation}
          maxLength={100}
          autoComplete="off"
          onChange={(event) => onChange({ salutation: event.target.value })}
        />
      </Field>
      <Field id="section-letter-body" label="Letter" hint={`${config.body.length} of 5000 characters · blank lines start new paragraphs`}>
        <Textarea
          id="section-letter-body"
          rows={10}
          maxLength={5000}
          className="min-h-48"
          value={config.body}
          onChange={(event) => onChange({ body: event.target.value })}
        />
      </Field>
      <Field id="section-letter-signoff" label="Sign-off" optional>
        <Input
          id="section-letter-signoff"
          value={config.signoff}
          maxLength={100}
          autoComplete="off"
          onChange={(event) => onChange({ signoff: event.target.value })}
        />
      </Field>
    </div>
  );
}

function ClosingFields({ config, onChange }: EditorProps<'closing'>) {
  return (
    <div className="space-y-4">
      <Field id="section-closing-title" label="Closing headline">
        <Input
          id="section-closing-title"
          value={config.title}
          maxLength={120}
          autoComplete="off"
          onChange={(event) => onChange({ title: event.target.value })}
        />
      </Field>
      <Field id="section-closing-message" label="Closing message" optional>
        <Textarea
          id="section-closing-message"
          rows={3}
          maxLength={300}
          value={config.message}
          onChange={(event) => onChange({ message: event.target.value })}
        />
      </Field>
      <Field id="section-closing-signature" label="Signature" optional hint="Shown in handwritten script.">
        <Input
          id="section-closing-signature"
          value={config.signature}
          maxLength={80}
          autoComplete="off"
          onChange={(event) => onChange({ signature: event.target.value })}
        />
      </Field>
    </div>
  );
}

/**
 * Dispatches to the per-type config editor. One switch keeps the section
 * union and each editor's config type aligned.
 */
export function SectionEditor({
  section,
  page,
  onChange,
  onOpenMedia,
}: {
  section: BirthdaySection;
  page: BirthdayPageView;
  onChange: (patch: ConfigPatch) => void;
  onOpenMedia: () => void;
}) {
  switch (section.type) {
    case 'opening':
      return <OpeningFields config={section.config} onChange={onChange} />;
    case 'gift':
      return <GiftFields config={section.config} onChange={onChange} />;
    case 'cake':
      return <CakeFields config={section.config} onChange={onChange} />;
    case 'gallery':
      return (
        <GalleryFields
          config={section.config}
          onChange={onChange}
          photoCount={page.media.filter((asset) => asset.kind === 'image').length}
          onOpenMedia={onOpenMedia}
        />
      );
    case 'voice':
      return (
        <VoiceFields
          config={section.config}
          onChange={onChange}
          hasVoice={Boolean(
            page.settings.voiceMediaId && page.media.some((asset) => asset.id === page.settings.voiceMediaId),
          )}
          onOpenMedia={onOpenMedia}
        />
      );
    case 'letter':
      return <LetterFields config={section.config} onChange={onChange} />;
    case 'closing':
      return <ClosingFields config={section.config} onChange={onChange} />;
  }
}
