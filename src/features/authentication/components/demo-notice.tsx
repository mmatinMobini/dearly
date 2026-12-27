import { FlaskConical } from 'lucide-react';
import { isDemoMode } from '@/infrastructure';
import { cn } from '@/shared/lib/cn';

/** Visible label so local-demo persistence is never mistaken for a production backend. */
export function DemoModeBadge({ className }: { className?: string }) {
  if (!isDemoMode) return null;
  return (
    <span
      title="Local demo mode: data is stored only in this browser and never leaves this device."
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-[color:color-mix(in_srgb,var(--gold)_35%,transparent)] bg-gold-soft px-2.5 py-1 text-[11px] font-bold uppercase leading-none tracking-[0.08em] text-gold-foreground',
        className,
      )}
    >
      <FlaskConical className="size-3" aria-hidden="true" />
      Local demo
    </span>
  );
}

export function DemoModeCallout({ className }: { className?: string }) {
  if (!isDemoMode) return null;
  return (
    <div
      className={cn(
        'flex items-start gap-2.5 rounded-[var(--d-radius-md)] border border-[color:color-mix(in_srgb,var(--gold)_30%,transparent)] bg-gold-soft/70 px-3.5 py-3 text-[13px] leading-relaxed text-gold-foreground',
        className,
      )}
    >
      <FlaskConical className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <p>
        <strong className="font-semibold">Local demo mode.</strong> Accounts, pages, and media live only in
        this browser (localStorage + IndexedDB) and do not sync across devices. Add Supabase keys in{' '}
        <code className="rounded bg-black/5 px-1 py-0.5 text-xs">.env</code> for production persistence.
      </p>
    </div>
  );
}
