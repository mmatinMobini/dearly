import { AudioLines, Pause, Play } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { isPlayAbortError } from '@/shared/lib/errors';
import { formatDuration } from '@/shared/utils/format';

/** Deterministic decorative waveform heights (percent of the track height). */
const WAVE_HEIGHTS = [
  34, 58, 42, 76, 52, 88, 64, 38, 72, 96, 56, 44, 80, 62, 90, 48, 68, 36, 74, 54, 86, 60, 98, 46,
  70, 40, 82, 58, 92, 50, 66, 78, 44, 84, 56, 94, 62, 48, 76, 38, 68, 52, 88, 60, 42, 72, 54, 80,
];

export interface VoicePlayerProps {
  src: string;
  fileName: string;
  /** Notifies the experience when playback starts/stops (used to duck music). */
  onPlaybackChange?: (playing: boolean) => void;
}

/**
 * Custom audio player used for the recipient's voice note. Playback only ever
 * starts from an explicit click or keyboard activation — nothing autoplays.
 */
export function VoicePlayer({ src, fileName, onPlaybackChange }: VoicePlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const sliderId = useId();
  const callbackRef = useRef(onPlaybackChange);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    callbackRef.current = onPlaybackChange;
  }, [onPlaybackChange]);

  const report = useCallback((value: boolean) => {
    callbackRef.current?.(value);
  }, []);

  // Ensure any playing audio stops reporting when the player unmounts.
  useEffect(
    () => () => {
      callbackRef.current?.(false);
    },
    [],
  );

  // Reset UI state whenever the source changes (e.g. replaced in the studio).
  useEffect(() => {
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setFailed(false);
    callbackRef.current?.(false);
  }, [src]);

  const toggle = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) {
      audio.pause();
      return;
    }
    try {
      setFailed(false);
      if (audio.ended || (Number.isFinite(audio.duration) && audio.currentTime >= audio.duration - 0.05)) {
        audio.currentTime = 0;
      }
      await audio.play();
    } catch (error) {
      if (isPlayAbortError(error)) return;
      setFailed(true);
      setPlaying(false);
      report(false);
    }
  }, [report]);

  const retry = () => {
    const audio = audioRef.current;
    if (!audio) return;
    setFailed(false);
    audio.load();
    void audio.play().catch((error: unknown) => {
      if (isPlayAbortError(error)) return;
      setFailed(true);
      setPlaying(false);
      report(false);
    });
  };

  const safeDuration = duration > 0 ? duration : 0;
  const clampedTime = safeDuration > 0 ? Math.min(currentTime, safeDuration) : 0;
  const progress = safeDuration > 0 ? Math.min(100, (clampedTime / safeDuration) * 100) : 0;
  const activeBars = Math.round((progress / 100) * WAVE_HEIGHTS.length);

  const seek = (value: number) => {
    const audio = audioRef.current;
    if (!audio || safeDuration <= 0) return;
    const next = Math.min(safeDuration, Math.max(0, value));
    audio.currentTime = next;
    setCurrentTime(next);
  };

  return (
    <>
      <div className="exp-audio" data-playing={playing ? 'true' : 'false'}>
        <button
          type="button"
          className="exp-audio__toggle"
          onClick={() => void toggle()}
          aria-label={failed ? 'Try playing the voice note again' : playing ? 'Pause voice message' : 'Play voice message'}
        >
          {playing ? (
            <Pause className="size-5" fill="currentColor" aria-hidden="true" />
          ) : (
            <Play className="size-5 translate-x-px" fill="currentColor" aria-hidden="true" />
          )}
        </button>

        <div className="exp-audio__main">
          <div className="exp-audio__wave" aria-hidden="true">
            {WAVE_HEIGHTS.map((height, index) => (
              <span
                key={index}
                className="exp-audio__bar"
                data-on={index < activeBars ? 'true' : 'false'}
                style={{ height: `${height}%`, '--bar-index': index } as CSSProperties}
              />
            ))}
          </div>

          <div className="exp-audio__track">
            <input
              id={sliderId}
              type="range"
              className="exp-audio__range"
              min={0}
              max={safeDuration > 0 ? safeDuration : 1}
              step={0.1}
              value={clampedTime}
              disabled={safeDuration <= 0 || failed}
              onChange={(event) => seek(Number(event.target.value))}
              aria-label="Voice message position"
              aria-valuetext={`${formatDuration(clampedTime)} of ${
                safeDuration > 0 ? formatDuration(safeDuration) : 'unknown length'
              }`}
              style={{ '--progress': `${progress}%` } as CSSProperties}
            />
          </div>

          <div className="exp-audio__times" aria-hidden="true">
            <span>{formatDuration(clampedTime)}</span>
            <span>{safeDuration > 0 ? formatDuration(safeDuration) : '--:--'}</span>
          </div>
        </div>

        <audio
          ref={audioRef}
          src={src}
          preload="metadata"
          aria-label={`Voice message: ${fileName}`}
          onLoadedMetadata={(event) => {
            const value = event.currentTarget.duration;
            if (Number.isFinite(value) && value > 0) setDuration(value);
          }}
          onDurationChange={(event) => {
            const value = event.currentTarget.duration;
            if (Number.isFinite(value) && value > 0) setDuration(value);
          }}
          onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
          onPlay={() => {
            setPlaying(true);
            setFailed(false);
            report(true);
          }}
          onPause={() => {
            setPlaying(false);
            report(false);
          }}
          onEnded={(event) => {
            event.currentTarget.currentTime = 0;
            setPlaying(false);
            setCurrentTime(0);
            report(false);
          }}
          onError={() => {
            setFailed(true);
            setPlaying(false);
            report(false);
          }}
        />
      </div>

      {failed ? (
        <div className="exp-audio__error" role="status">
          <span>The voice note couldn’t play just now.</span>
          <button type="button" className="exp-audio__error-btn" onClick={retry}>
            Try again
          </button>
        </div>
      ) : null}

      <p className="exp-audio__label">
        <AudioLines className="size-4" aria-hidden="true" />
        A voice note, just for you
      </p>
    </>
  );
}
