import {
  Heart,
  ImageOff,
  PartyPopper,
  RotateCcw,
  Sparkles,
  Wind,
} from 'lucide-react';
import { useEffect, useRef, useState, type ComponentType } from 'react';
import { Link } from 'react-router-dom';
import { clampCandleCount } from '@/features/birthdays/model/defaults';
import type {
  BirthdaySection,
  BirthdaySectionOf,
  PublicExperience,
  SectionType,
} from '@/features/birthdays/model/types';
import { VoicePlayer } from './audio-player';

export type ExperienceMode = 'live' | 'preview';

export interface ExperienceActions {
  /** Return to the intro cover and reset interactive state. */
  replay: () => void;
  /** Fire a celebration (confetti) when motion settings allow it. */
  celebrate: () => void;
  /** True when confetti is permitted (live page, motion allowed, no reduced-motion preference). */
  canCelebrate: boolean;
  /** Open the gallery lightbox at a given photo index. */
  openPhoto: (index: number) => void;
}

export interface SectionRenderProps {
  section: BirthdaySection;
  experience: PublicExperience;
  mode: ExperienceMode;
  actions: ExperienceActions;
  onVoicePlaybackChange: (playing: boolean) => void;
}

export type SectionRenderer = ComponentType<SectionRenderProps>;

/* ------------------------------------------------------------------ */
/* Opening note                                                        */
/* ------------------------------------------------------------------ */

function OpeningSection({ section, experience }: SectionRenderProps) {
  if (section.type !== 'opening') return null;
  const { config } = section;
  const title = config.title.trim() || `Happy birthday, ${experience.page.recipientName}.`;
  const headingId = `exp-opening-${section.id}`;

  return (
    <section className="exp-section exp-section--narrow exp-opening" aria-labelledby={headingId}>
      {config.eyebrow.trim() ? <p className="exp-eyebrow">{config.eyebrow}</p> : null}
      <h2 id={headingId} className="exp-opening__title">
        {title}
      </h2>
      {config.message.trim() ? <p className="exp-opening__message">{config.message}</p> : null}
      <Heart className="exp-opening__flourish size-5" strokeWidth={1.6} aria-hidden="true" />
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Envelope surprise                                                   */
/* ------------------------------------------------------------------ */

function GiftSection(props: SectionRenderProps) {
  if (props.section.type !== 'gift') return null;
  return <GiftContent section={props.section} experience={props.experience} />;
}

function GiftContent({
  section,
  experience,
}: {
  section: BirthdaySectionOf<'gift'>;
  experience: PublicExperience;
}) {
  const { config } = section;
  const [open, setOpen] = useState(false);
  const headingId = `exp-gift-${section.id}`;
  const revealText =
    config.revealMessage.trim() || `A whole day made for celebrating you. Happy birthday, ${experience.page.recipientName}!`;

  return (
    <section className="exp-section exp-section--narrow exp-gift" aria-labelledby={headingId}>
      <p className="exp-eyebrow">Sealed with care</p>
      <h2 id={headingId} className="exp-section-title">
        {config.title.trim() || 'A little surprise'}
      </h2>

      <div className="exp-gift__stage">
        <button
          type="button"
          className="exp-envelope"
          data-open={open ? 'true' : 'false'}
          aria-expanded={open}
          aria-label={open ? 'Close the envelope' : 'Open the envelope'}
          onClick={() => setOpen((value) => !value)}
        >
          <span className="exp-envelope__flap" aria-hidden="true" />
          <span className="exp-envelope__pocket" aria-hidden="true">
            <Sparkles
              className="absolute left-[12%] top-[42%] size-5 opacity-70"
              style={{ color: 'var(--exp-accent)' }}
            />
            <Sparkles
              className="absolute right-[12%] top-[52%] size-4 opacity-70"
              style={{ color: 'var(--exp-highlight)' }}
            />
          </span>
          <span className="exp-envelope__seal" aria-hidden="true">
            <Heart className="size-5" fill="currentColor" />
          </span>
        </button>

        <span className="sr-only" role="status" aria-live="polite">
          {open ? 'Envelope opened. A message is waiting inside.' : ''}
        </span>

        {open ? (
          <div className="exp-gift__reveal animate-fade-up">
            <div className="exp-paper-card exp-gift__card">
              <span
                className="exp-script block"
                style={{ fontSize: '1.9rem', lineHeight: 1.1, color: 'var(--exp-accent)' }}
              >
                For you
              </span>
              <p className="exp-gift__reveal-text mt-3">{revealText}</p>
            </div>
          </div>
        ) : (
          <p className="exp-gift__prompt exp-script">{config.prompt.trim() || 'Open when you’re ready…'}</p>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Cake & candles                                                      */
/* ------------------------------------------------------------------ */

function CakeSection(props: SectionRenderProps) {
  if (props.section.type !== 'cake') return null;
  return <CakeContent section={props.section} actions={props.actions} />;
}

function CakeContent({
  section,
  actions,
}: {
  section: BirthdaySectionOf<'cake'>;
  actions: ExperienceActions;
}) {
  const { config } = section;
  const candleCount = clampCandleCount(config.candleCount);
  const [lit, setLit] = useState<boolean[]>(() => Array.from({ length: candleCount }, () => true));
  const allOutRef = useRef(false);
  const headingId = `exp-cake-${section.id}`;

  useEffect(() => {
    setLit((current) => {
      if (current.length === candleCount) return current;
      return Array.from({ length: candleCount }, () => true);
    });
  }, [candleCount]);

  const remaining = lit.filter(Boolean).length;
  const allOut = remaining === 0;

  useEffect(() => {
    if (allOut && !allOutRef.current) actions.celebrate();
    allOutRef.current = allOut;
  }, [allOut, actions]);

  const blow = (index: number) => {
    setLit((current) => {
      if (!current[index]) return current;
      return current.map((value, i) => (i === index ? false : value));
    });
  };

  const relight = () => {
    allOutRef.current = false;
    setLit((current) => current.map(() => true));
  };

  const wishText = config.wishMessage.trim() || 'Wish made. Now let’s make it come true.';

  return (
    <section className="exp-section exp-section--narrow exp-cake" aria-labelledby={headingId}>
      <p className="exp-eyebrow">Make a wish</p>
      <h2 id={headingId} className="exp-section-title">
        {config.title.trim() || 'Make a wish'}
      </h2>
      {config.subtitle.trim() ? <p className="exp-lede">{config.subtitle}</p> : null}

      <div className="exp-cake__scene">
        <div
          className="exp-cake__bake"
          role="group"
          aria-label={`Birthday cake with ${remaining} of ${candleCount} ${candleCount === 1 ? 'candle' : 'candles'} lit`}
        >
          <div className="exp-cake__candles">
            {lit.map((isLit, index) => (
              <button
                key={index}
                type="button"
                className="exp-candle"
                data-lit={isLit ? 'true' : 'false'}
                aria-pressed={!isLit}
                aria-label={`Candle ${index + 1} of ${candleCount}: ${isLit ? 'lit — press to blow out' : 'blown out'}`}
                onClick={() => blow(index)}
              >
                <span className="exp-candle__flame" aria-hidden="true" />
                <span className="exp-candle__wick" aria-hidden="true" />
                <span className="exp-candle__body" aria-hidden="true" />
              </button>
            ))}
          </div>
          <div className="exp-cake__tier exp-cake__tier--top" aria-hidden="true" />
          <div className="exp-cake__tier exp-cake__tier--bottom" aria-hidden="true" />
          <div className="exp-cake__plate" aria-hidden="true" />
        </div>

        <div className="exp-cake__status" role="status" aria-live="polite">
          {allOut ? (
            <div className="exp-cake__wish">
              <span
                className="exp-script inline-flex items-center gap-1.5"
                style={{ fontSize: '1.9rem', lineHeight: 1.1, color: 'var(--exp-accent)' }}
              >
                <Sparkles className="size-4" aria-hidden="true" />
                Wish made
                <Sparkles className="size-4" aria-hidden="true" />
              </span>
              <p className="exp-cake__wish-text">{wishText}</p>
            </div>
          ) : (
            <p className="text-sm" style={{ color: 'var(--exp-ink-soft)' }}>
              {remaining === candleCount
                ? 'Tap each candle to blow it out — or blow them all out at once.'
                : `${remaining} ${remaining === 1 ? 'candle' : 'candles'} to go…`}
            </p>
          )}
        </div>

        {allOut ? (
          <div className="exp-cake__actions">
            <button type="button" className="exp-btn exp-btn--ghost exp-btn--small" onClick={relight}>
              <RotateCcw className="size-4" aria-hidden="true" />
              Light them again
            </button>
          </div>
        ) : (
          <div className="exp-cake__actions">
            <button
              type="button"
              className="exp-btn"
              onClick={() => setLit((current) => current.map(() => false))}
            >
              <Wind className="size-4" aria-hidden="true" />
              Blow out {candleCount === 1 ? 'the candle' : 'all candles'}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Photo gallery                                                       */
/* ------------------------------------------------------------------ */

function GallerySection({ section, experience, actions }: SectionRenderProps) {
  if (section.type !== 'gallery') return null;
  const { config } = section;
  const photos = experience.gallery;
  const headingId = `exp-gallery-${section.id}`;

  return (
    <section className="exp-section exp-gallery" aria-labelledby={headingId}>
      <header className="text-center">
        <p className="exp-eyebrow">Scrapbook</p>
        <h2 id={headingId} className="exp-section-title">
          {config.title.trim() || 'Moments I keep'}
        </h2>
        {config.subtitle.trim() ? <p className="exp-lede">{config.subtitle}</p> : null}
      </header>

      {photos.length === 0 ? (
        <div className="exp-gallery__empty">
          <p className="exp-script" style={{ fontSize: '1.6rem', color: 'var(--exp-accent)' }}>
            Photos are being picked
          </p>
          <p className="mt-1.5">The scrapbook is still being put together — check back soon.</p>
        </div>
      ) : (
        <div className="exp-gallery__grid">
          {photos.map((photo, index) => (
            <button
              key={photo.id}
              type="button"
              className="exp-photo"
              onClick={() => actions.openPhoto(index)}
              aria-label={`View photo ${index + 1} of ${photos.length}${photo.caption ? `: ${photo.caption}` : ''}`}
            >
              <span className="exp-photo__frame">
                {photo.url ? (
                  <img
                    src={photo.url}
                    alt={photo.caption || `A favorite memory, photo ${index + 1}`}
                    className="exp-photo__img"
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <span className="exp-photo__fallback">
                    <ImageOff className="size-5" aria-hidden="true" />
                    Photo unavailable right now
                  </span>
                )}
              </span>
              {photo.caption.trim() ? <span className="exp-photo__caption">{photo.caption}</span> : null}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Voice message                                                       */
/* ------------------------------------------------------------------ */

function VoiceSection({ section, experience, onVoicePlaybackChange }: SectionRenderProps) {
  if (section.type !== 'voice') return null;
  const { config } = section;
  const voice = experience.voice;
  const headingId = `exp-voice-${section.id}`;

  return (
    <section className="exp-section exp-section--narrow exp-voice" aria-labelledby={headingId}>
      <header className="text-center">
        <p className="exp-eyebrow">In my own voice</p>
        <h2 id={headingId} className="exp-section-title">
          {config.title.trim() || 'A note in my voice'}
        </h2>
        {config.subtitle.trim() ? <p className="exp-lede">{config.subtitle}</p> : null}
      </header>

      {voice?.url ? (
        <div className="exp-paper-card exp-voice__card">
          <VoicePlayer src={voice.url} fileName={voice.fileName} onPlaybackChange={onVoicePlaybackChange} />
        </div>
      ) : (
        <div className="exp-placeholder">
          <p className="exp-placeholder__title">The voice note isn’t here yet</p>
          <p className="exp-placeholder__text">
            Everything else is ready for you — enjoy the rest of the celebration.
          </p>
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Letter                                                              */
/* ------------------------------------------------------------------ */

function LetterSection({ section }: SectionRenderProps) {
  if (section.type !== 'letter') return null;
  const { config } = section;
  const headingId = `exp-letter-${section.id}`;

  return (
    <section className="exp-section exp-section--narrow exp-letter" aria-labelledby={headingId}>
      <div className="text-center">
        <p className="exp-eyebrow">A letter for you</p>
        <h2 id={headingId} className="exp-section-title">
          {config.title.trim() || 'A letter for you'}
        </h2>
      </div>

      <article className="exp-letter__paper">
        {config.salutation.trim() ? <p className="exp-letter__salutation">{config.salutation}</p> : null}
        {config.body.trim() ? (
          <p className="exp-letter__body">{config.body}</p>
        ) : (
          <p className="exp-letter__body italic" style={{ color: 'var(--exp-ink-soft)' }}>
            The words are still being written…
          </p>
        )}
        {config.signoff.trim() ? (
          <div className="exp-letter__signoff">
            <span className="exp-letter__signoff-text">{config.signoff}</span>
            <Heart className="exp-letter__heart size-5" fill="currentColor" aria-hidden="true" />
          </div>
        ) : null}
      </article>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Closing moment                                                      */
/* ------------------------------------------------------------------ */

function ClosingSection({ section, experience, actions, mode }: SectionRenderProps) {
  if (section.type !== 'closing') return null;
  const { config } = section;
  const headingId = `exp-closing-${section.id}`;

  return (
    <section className="exp-section exp-section--narrow exp-closing" aria-labelledby={headingId}>
      <Sparkles className="mx-auto size-5" style={{ color: 'var(--exp-accent)' }} aria-hidden="true" />
      <h2 id={headingId} className="exp-closing__title">
        {config.title.trim() || `Happy birthday, ${experience.page.recipientName}.`}
      </h2>
      {config.message.trim() ? <p className="exp-closing__message">{config.message}</p> : null}
      {config.signature.trim() ? <p className="exp-closing__signature exp-script">{config.signature}</p> : null}

      <div className="exp-closing__actions">
        <button type="button" className="exp-btn exp-btn--ghost" onClick={actions.replay}>
          <RotateCcw className="size-4" aria-hidden="true" />
          Replay from the beginning
        </button>
        {actions.canCelebrate ? (
          <button type="button" className="exp-btn exp-btn--ghost" onClick={actions.celebrate}>
            <PartyPopper className="size-4" aria-hidden="true" />
            One more burst of confetti
          </button>
        ) : null}
      </div>

      {mode === 'live' ? (
        <Link
          to="/"
          className="exp-closing__made inline-block underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
          style={{ outlineColor: 'var(--exp-ink)' }}
        >
          Made with Dearly
        </Link>
      ) : (
        <span className="exp-closing__made inline-block" style={{ opacity: 0.75 }}>
          Made with Dearly
        </span>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Registry                                                            */
/* ------------------------------------------------------------------ */

/**
 * Section renderer registry. Adding a section type means adding an entry here
 * (plus the union, defaults, editor, and icon map) — no other renderer changes.
 */
export const SECTION_RENDERERS: Record<SectionType, SectionRenderer> = {
  opening: OpeningSection,
  gift: GiftSection,
  cake: CakeSection,
  gallery: GallerySection,
  voice: VoiceSection,
  letter: LetterSection,
  closing: ClosingSection,
};
