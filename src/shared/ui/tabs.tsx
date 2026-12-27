import * as TabsPrimitive from '@radix-ui/react-tabs';
import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';

export const Tabs = TabsPrimitive.Root;

export function TabsList({
  className,
  variant = 'pill',
  ...props
}: ComponentProps<typeof TabsPrimitive.List> & { variant?: 'pill' | 'underline' }) {
  return (
    <TabsPrimitive.List
      className={cn(
        variant === 'pill'
          ? 'inline-flex items-center gap-1 rounded-[var(--d-radius-md)] bg-surface-sunken p-1'
          : 'flex items-center gap-5 border-b border-border',
        className,
      )}
      {...props}
    />
  );
}

export function TabsTrigger({
  className,
  variant = 'pill',
  ...props
}: ComponentProps<typeof TabsPrimitive.Trigger> & { variant?: 'pill' | 'underline' }) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        'inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-semibold text-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0',
        variant === 'pill'
          ? 'h-8 rounded-[var(--d-radius-sm)] px-3 data-[state=active]:bg-surface-raised data-[state=active]:text-foreground data-[state=active]:shadow-xs'
          : '-mb-px border-b-2 border-transparent px-0.5 pb-2.5 hover:text-foreground data-[state=active]:border-primary data-[state=active]:text-foreground',
        className,
      )}
      {...props}
    />
  );
}

export function TabsContent({ className, ...props }: ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      className={cn('outline-none focus-visible:ring-2 focus-visible:ring-primary', className)}
      {...props}
    />
  );
}
