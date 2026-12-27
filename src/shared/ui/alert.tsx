import { AlertCircle, CheckCircle2, Info, TriangleAlert } from 'lucide-react';
import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

export type AlertTone = 'info' | 'success' | 'warning' | 'danger';

const TONES: Record<AlertTone, { wrap: string; icon: ReactNode }> = {
  info: {
    wrap: 'border-border bg-surface-sunken text-foreground',
    icon: <Info className="size-4 text-muted" aria-hidden="true" />,
  },
  success: {
    wrap: 'border-[color:color-mix(in_srgb,var(--success)_28%,transparent)] bg-success-soft text-success',
    icon: <CheckCircle2 className="size-4" aria-hidden="true" />,
  },
  warning: {
    wrap: 'border-[color:color-mix(in_srgb,var(--warning)_28%,transparent)] bg-warning-soft text-warning',
    icon: <TriangleAlert className="size-4" aria-hidden="true" />,
  },
  danger: {
    wrap: 'border-[color:color-mix(in_srgb,var(--danger)_28%,transparent)] bg-danger-soft text-danger',
    icon: <AlertCircle className="size-4" aria-hidden="true" />,
  },
};

export interface AlertProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  tone?: AlertTone;
  title?: ReactNode;
}

export function Alert({ tone = 'info', title, className, children, ...props }: AlertProps) {
  const config = TONES[tone];
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn('flex items-start gap-2.5 rounded-[var(--d-radius-md)] border px-3.5 py-3 text-sm', config.wrap, className)}
      {...props}
    >
      <span className="mt-0.5 shrink-0">{config.icon}</span>
      <div className="min-w-0 space-y-0.5 leading-relaxed">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div className="text-[13px] opacity-95">{children}</div> : null}
      </div>
    </div>
  );
}
