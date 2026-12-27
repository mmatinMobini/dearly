import { Check, Copy, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { buildShareUrl } from '@/features/birthdays/utils/share';
import { useClipboard } from '@/shared/hooks/use-clipboard';
import { cn } from '@/shared/lib/cn';
import { Button, buttonVariants } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';

export function ShareLink({
  shareToken,
  className,
  compact = false,
}: {
  shareToken: string;
  className?: string;
  compact?: boolean;
}) {
  const url = buildShareUrl(shareToken);
  const { copied, copy } = useClipboard();

  const onCopy = async () => {
    const ok = await copy(url);
    if (ok) toast.success('Share link copied.');
    else toast.error('Couldn’t copy automatically. Select the link and copy it manually.');
  };

  if (compact) {
    return (
      <div className={cn('flex items-center gap-1', className)}>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => void onCopy()}
          aria-label={copied ? 'Share link copied' : 'Copy share link'}
          title="Copy share link"
        >
          {copied ? <Check className="text-success" aria-hidden="true" /> : <Copy aria-hidden="true" />}
        </Button>
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          aria-label="Open public page in a new tab"
          title="Open public page"
          className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
        >
          <ExternalLink aria-hidden="true" />
        </a>
      </div>
    );
  }

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center gap-2">
        <Input
          readOnly
          value={url}
          aria-label="Share link"
          onFocus={(event) => event.currentTarget.select()}
          className="font-mono text-xs"
        />
        <Button variant="secondary" onClick={() => void onCopy()} className="shrink-0">
          {copied ? <Check className="text-success" aria-hidden="true" /> : <Copy aria-hidden="true" />}
          {copied ? 'Copied' : 'Copy'}
        </Button>
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className={buttonVariants({ variant: 'outline', size: 'icon' })}
          aria-label="Open public page in a new tab"
        >
          <ExternalLink aria-hidden="true" />
        </a>
      </div>
      <p className="text-xs leading-relaxed text-muted">
        Anyone with this link can open the celebration. It only works while the page is published.
      </p>
    </div>
  );
}
