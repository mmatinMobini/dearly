import { cn } from '@/shared/lib/cn';

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      role="img"
      aria-label="Dearly"
      className={cn('size-8 shrink-0', className)}
    >
      <rect width="40" height="40" rx="12" fill="var(--primary)" />
      <path
        d="M20 30.2c-6.9-4.2-10.4-7.7-10.4-12.1 0-3.1 2.3-5.1 5-5.1 2.2 0 4.1 1.2 5.4 3.2 1.3-2 3.2-3.2 5.4-3.2 2.7 0 5 2 5 5.1 0 4.4-3.5 7.9-10.4 12.1Z"
        fill="var(--primary-foreground)"
      />
      <path
        d="M20 7.5c.9 2.2 1.2 4.1.6 6.2"
        fill="none"
        stroke="var(--primary-foreground)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="21" cy="7.4" r="1.9" fill="var(--gold)" />
    </svg>
  );
}

export function Logo({ className, markClassName, compact = false }: { className?: string; markClassName?: string; compact?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark className={markClassName} />
      {compact ? null : (
        <span className="font-display text-[1.45rem] font-semibold leading-none tracking-[-0.02em] text-foreground">
          Dearly
        </span>
      )}
    </span>
  );
}
