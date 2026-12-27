import { ArrowRight, ExternalLink, Monitor, Smartphone } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PublicExperience } from '@/features/public-experience/components/public-experience';
import { cn } from '@/shared/lib/cn';
import { buttonVariants } from '@/shared/ui/button';
import { Button } from '@/shared/ui/button';
import { StepActions } from './wizard-shell';
import type { WizardStepProps } from './types';
import { getServices } from '@/infrastructure';

type PreviewDevice = 'desktop' | 'mobile';

export function StepPreview({ page, onContinue, onBack, canGoBack }: WizardStepProps) {
  const [device, setDevice] = useState<PreviewDevice>('desktop');
  const preview = useMemo(() => getServices().birthdays.buildPreview(page), [page]);
  const fullPreviewUrl = `/dashboard/birthdays/${page.id}/preview`;

  return (
    <div className="space-y-5">
      <div className="overflow-hidden rounded-[var(--d-radius-xl)] border border-border bg-surface shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span className="relative flex size-2" aria-hidden="true">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-sage opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-sage" />
            </span>
            <p className="text-sm font-semibold text-foreground">
              Live preview <span className="font-normal text-muted">· exactly what they’ll see</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Preview size"
              className="inline-flex items-center gap-1 rounded-[var(--d-radius-md)] bg-surface-sunken p-1"
            >
              <button
                type="button"
                onClick={() => setDevice('desktop')}
                aria-pressed={device === 'desktop'}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-[var(--d-radius-sm)] px-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                  device === 'desktop'
                    ? 'bg-surface-raised text-foreground shadow-xs'
                    : 'text-muted hover:text-foreground',
                )}
              >
                <Monitor className="size-3.5" aria-hidden="true" />
                Desktop
              </button>
              <button
                type="button"
                onClick={() => setDevice('mobile')}
                aria-pressed={device === 'mobile'}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-[var(--d-radius-sm)] px-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                  device === 'mobile'
                    ? 'bg-surface-raised text-foreground shadow-xs'
                    : 'text-muted hover:text-foreground',
                )}
              >
                <Smartphone className="size-3.5" aria-hidden="true" />
                Phone
              </button>
            </div>

            <Link
              to={fullPreviewUrl}
              target="_blank"
              rel="noreferrer"
              className={buttonVariants({ variant: 'ghost', size: 'sm' })}
            >
              <ExternalLink aria-hidden="true" />
              Full preview
            </Link>
          </div>
        </div>

        <div className="bg-surface-sunken/70 px-3 py-4 sm:px-6 sm:py-6">
          <div
            className={cn(
              'mx-auto overflow-hidden rounded-[var(--d-radius-lg)] border border-border bg-surface shadow-card transition-[max-width] duration-300 ease-soft',
              device === 'mobile' ? 'max-w-[24.5rem]' : 'max-w-full',
            )}
          >
            <div className="h-[36rem] sm:h-[44rem]">
              <PublicExperience experience={preview} mode="preview" />
            </div>
          </div>
          <p className="mt-3 text-center text-xs leading-relaxed text-muted">
            {device === 'mobile'
              ? 'Most recipients open their surprise on a phone — try the envelope, candles, and music.'
              : 'Click “Open your surprise” to walk through the whole experience.'}
          </p>
        </div>
      </div>

      <div className="rounded-[var(--d-radius-xl)] border border-border bg-surface px-5 shadow-card sm:px-7">
        <StepActions
          onBack={canGoBack ? onBack : undefined}
          hint="Nothing is public until you publish on the next step."
        >
          <Button type="button" size="lg" onClick={onContinue}>
            Continue to publishing
            <ArrowRight aria-hidden="true" />
          </Button>
        </StepActions>
      </div>
    </div>
  );
}
