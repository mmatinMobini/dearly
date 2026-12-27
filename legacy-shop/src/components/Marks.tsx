import { cx } from '../lib/format';

/** MORPH° wordmark. Decorative; interactive parents must carry their own accessible name. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cx('wordmark', className)} aria-hidden="true">
      MORPH
      <span className="wordmark-deg">°</span>
    </span>
  );
}

/** Authored orbit glyph for the "drag to rotate" badge. */
export function OrbitGlyph({ className }: { className?: string }) {
  return (
    <svg
      className={cx('orbit-glyph', className)}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M25.6 13.1A10.3 10.3 0 1 0 26.3 18"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M26.6 5.9v7.4h-7.4"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="16" r="3" fill="currentColor" />
    </svg>
  );
}
