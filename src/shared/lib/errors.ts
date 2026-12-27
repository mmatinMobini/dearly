export type AppErrorCode =
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION'
  | 'CONFLICT'
  | 'NETWORK'
  | 'STORAGE'
  | 'INVALID_CREDENTIALS'
  | 'EMAIL_IN_USE'
  | 'WEAK_PASSWORD'
  | 'EMAIL_NOT_CONFIRMED'
  | 'RATE_LIMITED'
  | 'UNSUPPORTED_FILE'
  | 'FILE_TOO_LARGE'
  | 'UPLOAD_FAILED'
  | 'MEDIA_URL_ERROR'
  | 'UNKNOWN';

/**
 * Normalized application error. `message` is always safe to show to a user.
 * Provider errors are attached as `cause` for debugging, never rendered raw.
 */
export class AppError extends Error {
  readonly code: AppErrorCode;

  constructor(code: AppErrorCode, message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'AppError';
    this.code = code;
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

export function toAppError(error: unknown, fallbackMessage = 'Something went wrong. Please try again.'): AppError {
  if (error instanceof AppError) return error;
  return new AppError('UNKNOWN', fallbackMessage, { cause: error });
}

export function getErrorMessage(error: unknown, fallbackMessage?: string): string {
  if (error instanceof AppError) return error.message;
  return fallbackMessage ?? 'Something went wrong. Please try again.';
}

/**
 * `HTMLMediaElement.play()` rejects with an `AbortError` when playback is paused
 * before it has started (for example, the listener taps play and then pause
 * quickly, or the player unmounts). That is an intentional interruption, not a
 * playback failure, so callers should ignore it instead of showing a retry state.
 */
export function isPlayAbortError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name?: unknown }).name === 'AbortError'
  );
}
