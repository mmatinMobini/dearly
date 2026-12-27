import { LoaderCircle } from 'lucide-react';
import { Logo } from '@/shared/components/logo';

/** Suspense fallback for lazily-loaded routes. `full` fills the viewport; `page` sits inside dashboard chrome. */
export function RouteFallback({ variant = 'page', label = 'Loading…' }: { variant?: 'page' | 'full'; label?: string }) {
  if (variant === 'full') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="paper-gradient flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center"
      >
        <Logo />
        <span className="inline-flex items-center gap-2 text-sm font-medium text-muted">
          <LoaderCircle className="size-4 animate-spin text-primary" aria-hidden="true" />
          {label}
        </span>
      </div>
    );
  }
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[24rem] flex-col items-center justify-center gap-3 text-center"
    >
      <LoaderCircle className="size-5 animate-spin text-primary" aria-hidden="true" />
      <span className="text-sm font-medium text-muted">{label}</span>
    </div>
  );
}
