import { Monitor, Moon, Sun } from 'lucide-react';
import { useEffect } from 'react';
import {
  applyUiMode,
  useUiThemeStore,
  type UiMode,
} from '@/features/themes/store/ui-theme-store';
import { cn } from '@/shared/lib/cn';

const OPTIONS: Array<{ value: UiMode; label: string; icon: typeof Sun }> = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

/** Keeps the <html> class in sync with the persisted UI mode. Mount once in AppProviders. */
export function ThemeSync() {
  const mode = useUiThemeStore((state) => state.mode);

  useEffect(() => {
    applyUiMode(mode);
    if (mode !== 'system' || typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyUiMode('system');
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, [mode]);

  return null;
}

export function ModeToggle({ className }: { className?: string }) {
  const mode = useUiThemeStore((state) => state.mode);
  const setMode = useUiThemeStore((state) => state.setMode);

  return (
    <div
      role="group"
      aria-label="Interface appearance"
      className={cn(
        'inline-flex items-center gap-0.5 rounded-full border border-border bg-surface p-1 shadow-xs',
        className,
      )}
    >
      {OPTIONS.map(({ value, label, icon: Icon }) => {
        const active = mode === value;
        return (
          <button
            key={value}
            type="button"
            onClick={() => setMode(value)}
            aria-pressed={active}
            aria-label={`${label} appearance`}
            title={label}
            className={cn(
              'inline-flex size-7 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
              active ? 'bg-primary text-primary-foreground shadow-xs' : 'text-muted hover:bg-surface-sunken hover:text-foreground',
            )}
          >
            <Icon className="size-3.5" aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}
