import type { ThemeConfig } from '@/features/themes/model/types';
import { cn } from '@/shared/lib/cn';

/**
 * Small paper-like preview tile rendered purely from theme colors.
 * Used on project cards and theme pickers so every preset reads at a glance.
 */
export function ThemeThumb({
  theme,
  label,
  className,
  size = 'md',
}: {
  theme: ThemeConfig;
  label?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const { canvas, surface, ink, accent } = theme.colors;
  return (
    <div
      aria-hidden="true"
      className={cn(
        'relative isolate overflow-hidden',
        size === 'sm' ? 'rounded-[0.6rem]' : 'rounded-[0.9rem]',
        className,
      )}
      style={{ background: canvas, color: ink }}
    >
      <div
        className="absolute inset-0 -z-10 opacity-90"
        style={{
          backgroundImage: `radial-gradient(120% 90% at 85% 0%, ${accent}33, transparent 60%), radial-gradient(90% 80% at 0% 100%, ${accent}1f, transparent 55%)`,
        }}
      />
      <div className={cn('flex h-full flex-col justify-between', size === 'sm' ? 'p-2.5' : 'p-3.5')}>
        <div className="flex items-center justify-between">
          <span
            className={cn('rounded-full', size === 'sm' ? 'h-1.5 w-6' : 'h-2 w-8')}
            style={{ background: accent, opacity: 0.9 }}
          />
          <span
            className={cn('rounded-full', size === 'sm' ? 'size-2' : 'size-2.5')}
            style={{ background: accent, opacity: 0.35 }}
          />
        </div>
        <div>
          <p
            className={cn(
              'font-display leading-[1.05] tracking-tight',
              size === 'sm' ? 'text-[0.95rem]' : size === 'lg' ? 'text-2xl' : 'text-lg',
            )}
            style={{ color: ink }}
          >
            {label ?? 'Happy birthday'}
          </p>
          <div
            className={cn('mt-2 rounded-[0.45rem] border', size === 'sm' ? 'h-4 w-14' : 'h-6 w-20')}
            style={{ background: surface, borderColor: `${ink}1f` }}
          />
        </div>
      </div>
    </div>
  );
}
