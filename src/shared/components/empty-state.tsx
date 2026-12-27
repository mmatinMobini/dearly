import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
  tone?: 'default' | 'paper';
}

export function EmptyState({ icon: Icon, title, description, action, className, tone = 'default' }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center px-6 py-14 text-center',
        tone === 'paper'
          ? 'rounded-[var(--d-radius-xl)] border border-dashed border-border-strong bg-surface/70'
          : 'rounded-[var(--d-radius-lg)] border border-dashed border-border bg-surface/60',
        className,
      )}
    >
      <span className="mb-4 inline-flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary-hover">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <h3 className="font-display text-xl text-foreground">{title}</h3>
      {description ? <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">{description}</p> : null}
      {action ? <div className="mt-5 flex flex-wrap items-center justify-center gap-2">{action}</div> : null}
    </div>
  );
}
