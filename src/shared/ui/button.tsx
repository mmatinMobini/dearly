import { Slot } from '@radix-ui/react-slot';
import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/shared/lib/cn';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'soft'
  | 'danger'
  | 'danger-ghost'
  | 'link';

export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon' | 'icon-sm';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-primary-foreground shadow-xs hover:bg-primary-hover',
  secondary: 'border border-border-strong bg-surface text-foreground shadow-xs hover:bg-surface-sunken',
  outline: 'border border-border-strong bg-transparent text-foreground hover:bg-surface-sunken',
  ghost: 'bg-transparent text-foreground hover:bg-surface-sunken',
  soft: 'bg-primary-soft text-primary-hover hover:bg-primary-soft/75',
  danger: 'bg-danger text-danger-foreground shadow-xs hover:bg-danger-hover',
  'danger-ghost': 'bg-transparent text-danger hover:bg-danger-soft',
  link: 'h-auto bg-transparent px-0 text-primary underline-offset-4 hover:underline',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 gap-1.5 rounded-[var(--d-radius-xs)] px-3 text-xs',
  md: 'h-10 gap-2 rounded-[var(--d-radius-sm)] px-4 text-sm',
  lg: 'h-12 gap-2 rounded-[var(--d-radius-md)] px-6 text-sm',
  icon: 'h-10 w-10 rounded-[var(--d-radius-sm)] p-0',
  'icon-sm': 'h-8 w-8 rounded-[var(--d-radius-xs)] p-0',
};

export interface ButtonStyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

export function buttonVariants({ variant = 'primary', size = 'md', className }: ButtonStyleOptions = {}): string {
  return cn(
    'inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap font-sans font-semibold leading-none transition-[background-color,color,border-color,box-shadow,transform,opacity] duration-150 ease-soft active:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background [&_svg]:size-4 [&_svg]:shrink-0',
    VARIANTS[variant],
    SIZES[size],
    className,
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, ButtonStyleOptions {
  asChild?: boolean;
}

export function Button({ variant, size, className, asChild = false, type = 'button', ...props }: ButtonProps) {
  const classes = buttonVariants({ variant, size, className });
  if (asChild) {
    return <Slot className={classes} {...props} />;
  }
  return <button type={type} className={classes} {...props} />;
}
