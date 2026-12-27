import type { HTMLAttributes } from 'react';
import { cn } from '@/shared/lib/cn';

export type BadgeVariant =
  | 'neutral'
  | 'primary'
  | 'success'
  | 'warning'
  | 'gold'
  | 'sage'
  | 'outline'
  | 'danger';

const VARIANTS: Record<BadgeVariant, string> = {
  neutral: 'bg-surface-sunken text-muted',
  primary: 'bg-primary-soft text-primary-hover',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  gold: 'bg-gold-soft text-gold-foreground',
  sage: 'bg-sage-soft text-sage-foreground',
  outline: 'border border-border bg-transparent text-muted',
  danger: 'bg-danger-soft text-danger',
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({ variant = 'neutral', className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold uppercase leading-none tracking-[0.08em]',
        VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
}
