import { ArrowRight, Eye, Save } from 'lucide-react';
import { useMemo, useState, type CSSProperties, type FormEvent } from 'react';
import { toast } from 'sonner';
import { ThemeControls } from '@/features/themes/components/theme-controls';
import { ThemePicker } from '@/features/themes/components/theme-picker';
import { resolveThemeDataset, resolveThemeVars } from '@/features/themes/model/resolve';
import type { ThemeConfig } from '@/features/themes/model/types';
import { getErrorMessage } from '@/shared/lib/errors';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Spinner } from '@/shared/ui/spinner';
import { StepActions } from './wizard-shell';
import type { WizardStepProps } from './types';

/** A miniature of the experience cover that reacts to the selected theme tokens. */
function ThemeCoverPreview({ theme, recipientName, title }: { theme: ThemeConfig; recipientName: string; title: string }) {
  const vars = useMemo(() => resolveThemeVars(theme), [theme]);
  const dataset = useMemo(() => resolveThemeDataset(theme), [theme]);

  return (
    <div className="overflow-hidden rounded-[var(--d-radius-xl)] border border-border shadow-card">
      <div
        className="dearly-experience"
        style={{ ...vars, height: '19rem' } as CSSProperties}
        data-background={dataset.background}
        data-heading-font={dataset.headingFont}
        data-body-font={dataset.bodyFont}
        data-corners={dataset.corners}
        data-motion={dataset.motion}
        aria-hidden="true"
      >
        <div className="exp-backdrop" />
        <div className="relative z-[1] flex h-full flex-col items-center justify-center px-5 text-center">
          <span className="exp-eyebrow">A birthday surprise</span>
          <p
            className="mt-3 text-[2rem] leading-[1.05]"
            style={{
              fontFamily: 'var(--exp-font-heading)',
              fontWeight: 'var(--exp-heading-weight)' as CSSProperties['fontWeight'],
              letterSpacing: 'var(--exp-heading-tracking)',
              color: 'var(--exp-ink)',
            }}
          >
            Happy birthday,
            <br />
            <span className="italic" style={{ color: 'var(--exp-accent)' }}>
              {recipientName}.
            </span>
          </p>
          <p
            className="mt-2 text-2xl leading-tight"
            style={{ fontFamily: "'Caveat Variable', 'Caveat', cursive", color: 'var(--exp-ink-soft)' }}
          >
            {title}
          </p>
          <span
            className="mt-5 inline-flex h-10 items-center rounded-full px-5 text-sm font-semibold"
            style={{
              backgroundColor: 'var(--exp-accent)',
              color: 'var(--exp-accent-ink)',
              borderRadius: dataset.corners === 'editorial' ? '0.35rem' : '999px',
            }}
          >
            Open your surprise
          </span>
        </div>
      </div>
    </div>
  );
}

export function StepTheme({ page, save, onContinue, onBack, canGoBack }: WizardStepProps) {
  const [theme, setTheme] = useState<ThemeConfig>(page.theme);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await save((current) => ({ ...current, theme }));
      toast.success('Theme saved.');
      onContinue();
    } catch (cause) {
      setError(getErrorMessage(cause, 'We couldn’t save that theme. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={(event) => void onSubmit(event)}
      noValidate
      className="rounded-[var(--d-radius-xl)] border border-border bg-surface p-5 shadow-card sm:p-7"
    >
      {error ? (
        <Alert tone="danger" className="mb-5">
          {error}
        </Alert>
      ) : null}

      <div className="grid gap-7 xl:grid-cols-[minmax(0,1fr)_19rem] xl:items-start">
        <div className="min-w-0 space-y-6">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Eye className="size-4 text-muted" aria-hidden="true" />
              Presets
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Start with a curated mood, then fine-tune anything below. The preview updates as you go.
            </p>
            <ThemePicker value={theme} onChange={setTheme} className="mt-3.5" />
          </div>

          <div className="border-t border-border pt-6">
            <ThemeControls value={theme} onChange={setTheme} compact />
          </div>
        </div>

        <aside className="order-first xl:sticky xl:top-24 xl:order-last" aria-label="Theme preview">
          <ThemeCoverPreview theme={theme} recipientName={page.recipientName} title={page.title} />
          <p className="mt-2.5 text-center text-xs leading-relaxed text-muted">
            A peek at their invitation cover. You can refine every detail later in the studio.
          </p>
        </aside>
      </div>

      <StepActions
        onBack={canGoBack ? onBack : undefined}
        hint="Next: add a few favorite photos."
      >
        <Button type="submit" size="lg" disabled={saving}>
          {saving ? <Spinner className="size-4" /> : <Save aria-hidden="true" />}
          Save &amp; continue
          {!saving ? <ArrowRight aria-hidden="true" /> : null}
        </Button>
      </StepActions>
    </form>
  );
}
