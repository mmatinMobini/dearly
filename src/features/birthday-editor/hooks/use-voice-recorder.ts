import { useCallback, useEffect, useRef, useState } from 'react';
import { normalizeMimeType } from '@/shared/utils/files';

export type VoiceRecorderStatus = 'idle' | 'requesting' | 'recording' | 'error';

export const MAX_RECORDING_SECONDS = 120;

function extensionForRecording(mime: string): string {
  const normalized = normalizeMimeType(mime);
  if (normalized === 'audio/mp4') return 'm4a';
  if (normalized === 'audio/ogg') return 'ogg';
  if (normalized === 'audio/mpeg') return 'mp3';
  return 'webm';
}

function pickRecorderMime(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined;
  const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type));
}

/** Browser voice recording via MediaRecorder. Always requests permission on an explicit user action. */
export function useVoiceRecorder(onComplete: (file: File) => void) {
  const [status, setStatus] = useState<VoiceRecorderStatus>('idle');
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const discardRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const secondsRef = useRef(0);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const releaseStream = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    recorderRef.current = null;
  };

  const stop = useCallback(() => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      discardRef.current = false;
      recorder.stop();
    }
  }, []);

  const cancel = useCallback(() => {
    const recorder = recorderRef.current;
    discardRef.current = true;
    clearTimer();
    if (recorder && recorder.state !== 'inactive') recorder.stop();
    else releaseStream();
    secondsRef.current = 0;
    setSeconds(0);
    setStatus('idle');
  }, []);

  const start = useCallback(async () => {
    setError(null);
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setError('Recording isn’t supported in this browser. Upload an audio file instead.');
      setStatus('error');
      return;
    }
    setStatus('requesting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = pickRecorderMime();
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];
      discardRef.current = false;
      secondsRef.current = 0;
      setSeconds(0);

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        clearTimer();
        const duration = secondsRef.current;
        const discarded = discardRef.current;
        const type = normalizeMimeType(recorder.mimeType || 'audio/webm') || 'audio/webm';
        releaseStream();
        setStatus('idle');
        setSeconds(0);
        secondsRef.current = 0;
        if (discarded) return;
        const blob = new Blob(chunksRef.current, { type });
        chunksRef.current = [];
        if (blob.size === 0 || duration < 1) {
          setError('That recording was too short. Try again and speak for a few seconds.');
          return;
        }
        const file = new File([blob], `voice-note-${new Date().toISOString().slice(0, 10)}.${extensionForRecording(type)}`, {
          type,
        });
        onCompleteRef.current(file);
      };
      recorder.onerror = () => {
        clearTimer();
        releaseStream();
        setStatus('error');
        setError('Something interrupted the recording. Please try again.');
      };

      recorder.start(250);
      setStatus('recording');
      timerRef.current = window.setInterval(() => {
        secondsRef.current += 1;
        setSeconds(secondsRef.current);
        if (secondsRef.current >= MAX_RECORDING_SECONDS) {
          if (recorder.state !== 'inactive') recorder.stop();
        }
      }, 1000);
    } catch (cause) {
      releaseStream();
      setStatus('error');
      const name = (cause as { name?: string } | null)?.name;
      if (name === 'NotAllowedError' || name === 'SecurityError') {
        setError('Microphone access was blocked. Allow the microphone in your browser, or upload an audio file instead.');
      } else if (name === 'NotFoundError') {
        setError('No microphone was found. Connect one or upload an audio file instead.');
      } else {
        setError('We couldn’t start recording. Check your microphone and try again.');
      }
    }
  }, []);

  useEffect(
    () => () => {
      clearTimer();
      const recorder = recorderRef.current;
      discardRef.current = true;
      if (recorder && recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          /* ignore */
        }
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
    },
    [],
  );

  return { status, seconds, error, start, stop, cancel, clearError: () => setError(null) };
}
