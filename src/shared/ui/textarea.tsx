import type { TextareaHTMLAttributes } from 'react';
import { cn } from '@/shared/lib/cn';
import { fieldControlClasses } from './input';

export function Textarea({ className, rows = 4, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      rows={rows}
      className={cn(fieldControlClasses, 'min-h-20 resize-y px-3 py-2.5 leading-relaxed', className)}
      {...props}
    />
  );
}
