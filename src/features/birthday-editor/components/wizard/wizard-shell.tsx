import { Check, ChevronLeft, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '@/shared/components/logo';
import { cn } from '@/shared/lib/cn';
import { getWizardStep, WIZARD_STEPS, WIZARD_STEP_COUNT } from '@/features/birthday-editor/model/wizard-steps';

export interface WizardShellProps {
  step: number;
  children: ReactNode;
  /** When true, the step rail allows jumping between steps. */
  canNavigate: boolean;
  onNavigateStep: (step: number) => void;
  /** Context shown in the header, e.g. "New birthday" or the page title. */
  label?: string;
  /** Where the exit control leads. */
  exitTo?: string;
  exitLabel?: string;
}

export function WizardShell({
  step,
  children,
  canNavigate,
  onNavigateStep,
  label = 'New birthday',
  exitTo = '/dashboard',
  exitLabel = 'Exit to dashboard',
}: WizardShellProps) {
  const meta = getWizardStep(step);

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-[var(--z-sticky)] border-b border-border bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-[76rem] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            to="/dashboard"
            aria-label="Dearly dashboard"
            className="rounded-[var(--d-radius-sm)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Logo />
          </Link>
          <p className="hidden min-w-0 items-center gap-1.5 text-sm font-medium text-muted sm:flex" aria-live="polite">
            <span className="max-w-[16rem] truncate text-foreground">{label}</span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap">
              Step {step} of {WIZARD_STEP_COUNT}
            </span>
          </p>
          <Link
            to={exitTo}
            className="inline-flex items-center gap-1.5 rounded-[var(--d-radius-sm)] px-2.5 py-1.5 text-sm font-semibold text-muted transition-colors hover:bg-surface-sunken hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <X className="size-4" aria-hidden="true" />
            {exitLabel}
          </Link>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-[76rem] gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[14.5rem_minmax(0,1fr)] lg:px-8 lg:py-12">
        {/* Step rail */}
        <aside className="hidden lg:block">
          <nav aria-label="Wizard steps" className="sticky top-28">
            <ol className="space-y-1">
              {WIZARD_STEPS.map((item) => {
                const isCurrent = item.number === step;
                const isDone = item.number < step;
                const clickable = canNavigate && !isCurrent;
                const common = cn(
                  'flex w-full items-center gap-3 rounded-[var(--d-radius-md)] px-3 py-2.5 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                  isCurrent && 'bg-primary-soft font-semibold text-primary-hover',
                  !isCurrent && isDone && 'font-medium text-foreground hover:bg-surface-sunken',
                  !isCurrent && !isDone && 'text-subtle',
                  clickable && !isDone && 'hover:bg-surface-sunken hover:text-muted',
                );
                return (
                  <li key={item.number}>
                    {clickable ? (
                      <button type="button" className={common} onClick={() => onNavigateStep(item.number)}>
                        <span
                          className={cn(
                            'inline-flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold',
                            isCurrent
                              ? 'bg-primary text-primary-foreground'
                              : isDone
                                ? 'bg-sage-soft text-sage-foreground'
                                : 'bg-surface-sunken text-subtle',
                          )}
                        >
                          {isDone ? <Check className="size-3.5" aria-hidden="true" /> : item.number}
                        </span>
                        {item.short}
                      </button>
                    ) : (
                      <div className={common} aria-current={isCurrent ? 'step' : undefined}>
                        <span
                          className={cn(
                            'inline-flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold',
                            isCurrent
                              ? 'bg-primary text-primary-foreground'
                              : isDone
                                ? 'bg-sage-soft text-sage-foreground'
                                : 'bg-surface-sunken text-subtle',
                          )}
                        >
                          {isDone ? <Check className="size-3.5" aria-hidden="true" /> : item.number}
                        </span>
                        {item.short}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
            <p className="mt-6 rounded-[var(--d-radius-md)] border border-border bg-surface/70 px-3.5 py-3 text-xs leading-relaxed text-muted">
              Everything saves as you go. You can pause and finish in the studio whenever you like.
            </p>
          </nav>
        </aside>

        {/* Content */}
        <main className="min-w-0">
          <div className="mb-6 lg:hidden">
            <div className="flex items-center justify-between text-xs font-semibold text-muted">
              <span>
                Step {step} of {WIZARD_STEP_COUNT} · {meta.short}
              </span>
              <span>{Math.round((step / WIZARD_STEP_COUNT) * 100)}%</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-sunken" aria-hidden="true">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-500 ease-soft"
                style={{ width: `${(step / WIZARD_STEP_COUNT) * 100}%` }}
              />
            </div>
          </div>

          <div className="animate-fade-up">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
              Step {step} · {meta.short}
            </p>
            <h1 className="mt-2 font-display text-[2rem] leading-[1.08] text-foreground sm:text-4xl">
              {meta.title}
            </h1>
            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-muted sm:text-[15px]">{meta.blurb}</p>
          </div>

          <div className="mt-7">{children}</div>
        </main>
      </div>
    </div>
  );
}

export function StepActions({
  onBack,
  backLabel = 'Back',
  children,
  hint,
}: {
  onBack?: () => void;
  backLabel?: string;
  children: ReactNode;
  hint?: ReactNode;
}) {
  return (
    <div className="mt-7 flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-10 items-center gap-1.5 rounded-[var(--d-radius-sm)] px-3 text-sm font-semibold text-muted transition-colors hover:bg-surface-sunken hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            {backLabel}
          </button>
        ) : null}
        {hint ? <p className="text-xs leading-relaxed text-muted">{hint}</p> : null}
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}
