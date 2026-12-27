import { AppError, type AppErrorCode } from '@/shared/lib/errors';

interface PostgrestLikeError {
  message?: string;
  code?: string;
  details?: string;
  hint?: string;
}

const CODE_MAP: Record<string, AppErrorCode> = {
  '42501': 'FORBIDDEN',
  PGRST116: 'NOT_FOUND',
  PGRST301: 'UNAUTHENTICATED',
  '23505': 'CONFLICT',
  '23503': 'VALIDATION',
  '23514': 'VALIDATION',
  '22P02': 'VALIDATION',
  '08000': 'NETWORK',
  '08003': 'NETWORK',
  '08006': 'NETWORK',
};

export function supabaseErrorToAppError(
  error: PostgrestLikeError | null | undefined,
  fallbackMessage = 'Something went wrong while talking to the server. Please try again.',
): AppError {
  if (!error) return new AppError('UNKNOWN', fallbackMessage);
  const mapped: AppErrorCode = (error.code && CODE_MAP[error.code]) || 'UNKNOWN';
  let message = fallbackMessage;
  if (mapped === 'FORBIDDEN') {
    message = 'You don’t have permission to do that.';
  } else if (mapped === 'NOT_FOUND') {
    message = 'We couldn’t find what you were looking for.';
  } else if (mapped === 'CONFLICT') {
    message = 'That already exists. Please refresh and try again.';
  } else if (mapped === 'UNAUTHENTICATED') {
    message = 'Your session has expired. Please sign in again.';
  } else if (mapped === 'VALIDATION') {
    message = 'Some of the information provided isn’t valid. Please check it and try again.';
  } else if (mapped === 'NETWORK') {
    message = 'We couldn’t reach the server. Check your connection and try again.';
  }
  return new AppError(mapped, message, { cause: error });
}

/** Map Supabase Auth errors to user-safe application errors. */
export function authErrorToAppError(error: PostgrestLikeError | null | undefined): AppError {
  if (!error) return new AppError('UNKNOWN', 'Something went wrong. Please try again.');
  const code = error.code ?? '';
  const message = error.message ?? '';

  if (code === 'invalid_credentials' || /invalid login credentials/i.test(message)) {
    return new AppError('INVALID_CREDENTIALS', 'That email and password don’t match our records.', { cause: error });
  }
  if (code === 'user_already_exists' || code === 'email_exists' || /already registered/i.test(message)) {
    return new AppError('EMAIL_IN_USE', 'An account with this email already exists. Try signing in.', { cause: error });
  }
  if (code === 'weak_password' || /password should be/i.test(message)) {
    return new AppError('WEAK_PASSWORD', 'Choose a stronger password with at least 8 characters, including a letter and a number.', { cause: error });
  }
  if (code === 'email_not_confirmed' || /email not confirmed/i.test(message)) {
    return new AppError('EMAIL_NOT_CONFIRMED', 'Please confirm your email address first. Check your inbox for the link.', { cause: error });
  }
  if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit' || /rate limit/i.test(message)) {
    return new AppError('RATE_LIMITED', 'Too many attempts. Please wait a moment and try again.', { cause: error });
  }
  if (code === 'same_password' || /should be different from the old password/i.test(message)) {
    return new AppError('VALIDATION', 'Choose a password that’s different from your current one.', { cause: error });
  }
  if (/fetch|network|failed to fetch/i.test(message)) {
    return new AppError('NETWORK', 'We couldn’t reach the server. Check your connection and try again.', { cause: error });
  }
  return new AppError('UNKNOWN', 'We couldn’t complete that request. Please try again.', { cause: error });
}
