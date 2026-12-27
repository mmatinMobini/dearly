import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

export function AuthCard({
  title,
  description,
  children,
  footer,
  className,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('w-full max-w-[26.5rem]', className)}>
      <div className="space-y-2">
        <h1 className="font-display text-[2rem] leading-[1.1] text-foreground sm:text-[2.35rem]">{title}</h1>
        {description ? <p className="text-sm leading-relaxed text-muted">{description}</p> : null}
      </div>
      <div className="mt-7">{children}</div>
      {footer ? <div className="mt-6 border-t border-border pt-5 text-sm text-muted">{footer}</div> : null}
    </div>
  );
}
