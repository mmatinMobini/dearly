import { ArrowRight, Music2, Pause, RotateCcw, Sparkles } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import type { CSSProperties, ReactNode } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { clampVolume } from '@/features/birthdays/model/defaults';
import type { PublicExperience as PublicExperienceData } from '@/features/birthdays/model/types';
import { resolveThemeDataset, resolveThemeVars } from '@/features/themes/model/resolve';
import { cn } from '@/shared/lib/cn';
import { isPlayAbortError } from '@/shared/lib/errors';
import { formatBirthday, parseDateOnly } from '@/shared/utils/date';
import { GalleryLightbox } from './gallery-lightbox';
import {
  SECTION_RENDERERS,
  type ExperienceActions,
  type ExperienceMode,
} from './section-renderers';

export interface PublicExperienceProps {
  experience: PublicExperienceData;
  /** `live` fills the viewport and enables confetti; `preview` renders inside a bounded frame. */
  mode?: ExperienceMode;
  className?: string;
}

/* ------------------------------------------------------------------ */
/* Intro cover                                                         */
/* ------------------------------------------------------------------ */

function ExperienceIntro({
  experience,
  onBegin,
}: {
  experience: PublicExperienceData;
  onBegin: () => void;
}) {
  const { page } = experience;
  const hasDate = Boolean(parseDateOnly(page.birthdayDate));
  const hasMusic = Boolean(experience.music?.url);

  return (
    <section className="exp-intro" aria-labelledby="exp-intro-title">
      <div className="exp-intro__frame">
        <span className="exp-intro__ornament exp-eyebrow">A birthday surprise</span>

        <h1 id="exp-intro-title" className="exp-intro__title">
          Happy birthday,
          <br />
          <span className="italic" style={{ color: 'var(--exp-accent)' }}>
            {page.recipientName}.
          </span>
        </h1>

        {page.title.trim() ? <p className="exp-intro__script exp-script">{page.title}</p> : null}

        <div className="exp-intro__meta">
          <span className="exp-intro__recipient">Made just for {page.recipientName}</span>
          <span className="exp-intro__rule" aria-hidden="true" />
          <span className="exp-intro__date">{hasDate ? formatBirthday(page.birthdayDate) : 'A day all about you'}</span>
        </div>

        <div className="exp-intro__cta-wrap">
          <span className="exp-intro__ring" aria-hidden="true" />
          <button type="button" className="exp-btn exp-intro__cta" data-exp-begin onClick={onBegin}>
            Open your surprise
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        </div>

        <p className="exp-intro__hint">
          {hasMusic
            ? 'A few quiet minutes, made just for you. Sound stays off until you turn it on.'
            : 'A few quiet minutes, made just for you. Take your time.'}
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Empty stage fallback                                                */
/* ------------------------------------------------------------------ */

function EmptyStage({
  experience,
  onReplay,
  mode,
}: {
  experience: PublicExperienceData;
  onReplay: () => void;
  mode: ExperienceMode;
}) {
  return (
    <section className="exp-section exp-section--narrow exp-closing">
      <Sparkles className="mx-auto size-5" style={{ color: 'var(--exp-accent)' }} aria-hidden="true" />
      <h2 className="exp-closing__title">Happy birthday, {experience.page.recipientName}.</h2>
      <p className="exp-closing__message">This celebration is still being put together — check back soon.</p>
      <div className="exp-closing__actions">
        <button type="button" className="exp-btn exp-btn--ghost" onClick={onReplay}>
          <RotateCcw className="size-4" aria-hidden="true" />
          Back to the cover
        </button>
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
/* Scroll reveal                                                       */
/* ------------------------------------------------------------------ */

function Reveal({ children, disabled }: { children: ReactNode; disabled: boolean }) {
  if (disabled) return <div className="exp-section-wrap">{children}</div>;
  return (
    <motion.div
      className="exp-section-wrap"
      initial={{ opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.65, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Experience orchestrator                                             */
/* ------------------------------------------------------------------ */

/**
 * The real, data-driven birthday experience. Used both for the public
 * `/b/:shareToken` page and for the studio live preview so creators always
 * see exactly what their recipient will see.
 */
export function PublicExperience({ experience, mode = 'live', className }: PublicExperienceProps) {
  const theme = experience.page.theme;
  const themeVars = useMemo(() => resolveThemeVars(theme), [theme]);
  const dataset = useMemo(() => resolveThemeDataset(theme), [theme]);
  const prefersReduced = useReducedMotion();
  const reduceMotion = Boolean(prefersReduced) || dataset.motion === 'minimal';

  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLElement>(null);
  const musicAudioRef = useRef<HTMLAudioElement>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const focusIntroRef = useRef(false);

  const [started, setStarted] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [musicError, setMusicError] = useState(false);
  const [voicePlaying, setVoicePlaying] = useState(false);

  const music = experience.music;
  const musicUrl = music?.url ?? null;
  const baseVolume = clampVolume(experience.page.settings.musicVolume);
  const canCelebrate = mode === 'live' && !prefersReduced && dataset.motion !== 'minimal';

  // A new or removed track must never inherit a "playing" state.
  useEffect(() => {
    setMusicPlaying(false);
    setMusicError(false);
  }, [musicUrl]);

  // Apply configured volume and duck the music while the voice note plays.
  useEffect(() => {
    const audio = musicAudioRef.current;
    if (!audio) return;
    audio.volume = baseVolume * (voicePlaying ? 0.22 : 1);
  }, [baseVolume, voicePlaying, musicUrl, started]);

  // When replaying, move focus back to the intro button and reset scroll.
  useEffect(() => {
    if (started || !focusIntroRef.current) return;
    focusIntroRef.current = false;
    scrollRef.current?.scrollTo({ top: 0 });
    const button = rootRef.current?.querySelector<HTMLButtonElement>('[data-exp-begin]');
    button?.focus({ preventScroll: true });
  }, [started]);

  const celebrate = useCallback(() => {
    if (!canCelebrate) return;
    const colors = [theme.colors.accent, theme.colors.ink, '#F4C76A', '#E8A87C', '#B4503A'];
    void import('canvas-confetti')
      .then(({ default: confetti }) => {
        confetti({
          particleCount: 70,
          spread: 68,
          startVelocity: 44,
          origin: { x: 0.28, y: 0.66 },
          angle: 62,
          colors,
          disableForReducedMotion: true,
        });
        confetti({
          particleCount: 70,
          spread: 68,
          startVelocity: 44,
          origin: { x: 0.72, y: 0.66 },
          angle: 118,
          colors,
          disableForReducedMotion: true,
        });
      })
      .catch(() => undefined);
  }, [canCelebrate, theme.colors.accent, theme.colors.ink]);

  const openPhoto = useCallback((index: number) => {
    lastTriggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setLightboxIndex(index);
  }, []);

  const closeLightbox = useCallback(() => {
    setLightboxIndex(null);
    const trigger = lastTriggerRef.current;
    lastTriggerRef.current = null;
    if (trigger) {
      window.requestAnimationFrame(() => trigger.focus({ preventScroll: true }));
    }
  }, []);

  const navigateLightbox = useCallback(
    (next: number) => {
      setLightboxIndex((current) => {
        if (current === null) return current;
        return Math.min(experience.gallery.length - 1, Math.max(0, next));
      });
    },
    [experience.gallery.length],
  );

  const handleVoicePlayback = useCallback((playing: boolean) => setVoicePlaying(playing), []);

  const handleBegin = useCallback(() => {
    setStarted(true);
    window.requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ top: 0 });
      contentRef.current?.focus({ preventScroll: true });
    });
  }, []);

  const handleReplay = useCallback(() => {
    const audio = musicAudioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setMusicPlaying(false);
    setVoicePlaying(false);
    setLightboxIndex(null);
    focusIntroRef.current = true;
    setStarted(false);
  }, []);

  const actions = useMemo<ExperienceActions>(
    () => ({ replay: handleReplay, celebrate, canCelebrate, openPhoto }),
    [handleReplay, celebrate, canCelebrate, openPhoto],
  );

  const toggleMusic = () => {
    const audio = musicAudioRef.current;
    if (!audio) return;
    if (!audio.paused) {
      audio.pause();
      return;
    }
    try {
      if (musicError) audio.load();
      audio.volume = baseVolume * (voicePlaying ? 0.22 : 1);
      const playRequest = audio.play();
      if (playRequest) {
        void playRequest
          .then(() => setMusicError(false))
          .catch((error: unknown) => {
            // Pausing before playback begins rejects with AbortError — not a failure.
            if (isPlayAbortError(error)) return;
            setMusicPlaying(false);
            setMusicError(true);
          });
      }
    } catch {
      setMusicPlaying(false);
      setMusicError(true);
    }
  };

  const musicTitle =
    experience.page.settings.musicTitle?.trim() ||
    music?.fileName.replace(/\.[a-z0-9]{2,5}$/i, '') ||
    'Background music';

  return (
    <div
      ref={rootRef}
      className={cn('dearly-experience', mode === 'live' && 'exp-live-root', className)}
      style={themeVars as CSSProperties}
      data-background={dataset.background}
      data-heading-font={dataset.headingFont}
      data-body-font={dataset.bodyFont}
      data-corners={dataset.corners}
      data-motion={dataset.motion}
    >
      <div className="exp-backdrop" aria-hidden="true">
        <div className="exp-backdrop__glow" />
      </div>

      <div ref={scrollRef} className="exp-scroll">
        {!started ? (
          <ExperienceIntro experience={experience} onBegin={handleBegin} />
        ) : (
          <main
            ref={contentRef}
            tabIndex={-1}
            className="exp-stage outline-none"
            aria-label={`Birthday experience for ${experience.page.recipientName}`}
          >
            {experience.sections.length === 0 ? (
              <EmptyStage experience={experience} onReplay={handleReplay} mode={mode} />
            ) : (
              experience.sections.map((section) => {
                const Renderer = SECTION_RENDERERS[section.type];
                if (!Renderer) return null;
                return (
                  <Reveal key={section.id} disabled={reduceMotion}>
                    <Renderer
                      section={section}
                      experience={experience}
                      mode={mode}
                      actions={actions}
                      onVoicePlaybackChange={handleVoicePlayback}
                    />
                  </Reveal>
                );
              })
            )}
          </main>
        )}
      </div>

      {started && music?.url ? (
        <div className="exp-music" data-playing={musicPlaying ? 'true' : 'false'}>
          <button
            type="button"
            className="exp-music__toggle"
            onClick={toggleMusic}
            aria-pressed={musicPlaying}
            aria-label={
              musicError
                ? 'Retry background music'
                : musicPlaying
                  ? 'Pause background music'
                  : 'Play background music'
            }
          >
            {musicPlaying ? (
              <Pause className="size-4" fill="currentColor" aria-hidden="true" />
            ) : (
              <Music2 className="size-4" aria-hidden="true" />
            )}
          </button>
          <span className="exp-music__meta">
            <span className="exp-music__label" aria-live="polite">
              {musicError ? 'Couldn’t play — tap to retry' : musicPlaying ? 'Now playing' : 'Music · tap to play'}
            </span>
            <span className="exp-music__title">{musicTitle}</span>
          </span>
          {musicPlaying ? (
            <span className="exp-music__eq" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          ) : null}
          <audio
            ref={musicAudioRef}
            src={music.url}
            loop
            preload="none"
            aria-label={`Background music: ${musicTitle}`}
            onPlay={() => {
              setMusicPlaying(true);
              setMusicError(false);
            }}
            onPause={() => setMusicPlaying(false)}
            onError={() => {
              setMusicPlaying(false);
              setMusicError(true);
            }}
          />
        </div>
      ) : null}

      {lightboxIndex !== null ? (
        <GalleryLightbox
          photos={experience.gallery}
          index={lightboxIndex}
          onClose={closeLightbox}
          onNavigate={navigateLightbox}
        />
      ) : null}
    </div>
  );
}
