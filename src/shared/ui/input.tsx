import type { InputHTMLAttributes } from 'react';
import { cn } from '@/shared/lib/cn';

export const fieldControlClasses =
  'w-full rounded-[var(--d-radius-sm)] border border-border-strong bg-surface text-sm text-foreground shadow-xs transition-[border-color,box-shadow,background-color] duration-150 placeholder:text-subtle hover:border-[color:var(--muted-foreground)] focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-danger aria-[invalid=true]:ring-danger/20';

export function Input({ className, type = 'text', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input type={type} className={cn(fieldControlClasses, 'h-10 px-3', className)} {...props} />;
}
