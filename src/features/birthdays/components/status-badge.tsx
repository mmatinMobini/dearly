import type { BirthdayStatus } from '@/features/birthdays/model/types';
import { STATUS_LABEL } from '@/features/birthdays/utils/share';
import { cn } from '@/shared/lib/cn';
import { Badge, type BadgeVariant } from '@/shared/ui/badge';

const VARIANT: Record<BirthdayStatus, BadgeVariant> = {
  draft: 'neutral',
  published: 'success',
  archived: 'outline',
};

export function StatusBadge({ status, className }: { status: BirthdayStatus; className?: string }) {
  return (
    <Badge variant={VARIANT[status]} className={cn(status === 'draft' && 'bg-surface-raised/90 text-muted', className)}>
      {status === 'published' ? (
        <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
      ) : null}
      {STATUS_LABEL[status]}
    </Badge>
  );
}
