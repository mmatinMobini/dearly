import { Link, Outlet } from 'react-router-dom';
import { ModeToggle } from '@/features/themes/components/mode-toggle';
import { Logo } from '@/shared/components/logo';

export default function AuthLayout() {
  return (
    <div className="min-h-dvh bg-background lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)]">
      <div className="relative flex min-h-dvh flex-col px-5 py-6 sm:px-10 lg:px-14">
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/"
            aria-label="Dearly home"
            className="rounded-[var(--d-radius-sm)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Logo />
          </Link>
          <ModeToggle />
        </div>
        <main className="flex flex-1 items-center justify-center py-10 sm:py-14">
          <Outlet />
        </main>
        <p className="text-center text-xs text-subtle lg:text-left">
          © {new Date().getFullYear()} Dearly. Made for the people who make our days.
        </p>
      </div>

      <aside className="relative hidden overflow-hidden bg-[#2b1d17] text-[#fdf4ea] lg:block">
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(720px 520px at 82% 12%, rgba(226,146,104,0.55), transparent 62%), radial-gradient(640px 560px at 10% 88%, rgba(120,146,108,0.42), transparent 60%), linear-gradient(160deg, #33221a 0%, #24160f 62%, #1b100b 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.22]"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)' opacity='0.5'/%3E%3C/svg%3E\")",
          }}
        />

        <div className="relative flex h-full flex-col justify-between p-12 xl:p-16">
          <p className="font-script text-3xl text-[#f6d5ad]">for the ones who matter most</p>

          <div className="relative mx-auto w-full max-w-[25rem]">
            <div
              className="absolute -left-8 -top-10 h-40 w-40 rounded-full opacity-70 blur-2xl"
              style={{ background: 'radial-gradient(circle, rgba(244,199,106,0.55), transparent 70%)' }}
            />
            <div className="relative rotate-[-2.5deg] rounded-[1.35rem] border border-white/20 bg-[#fff7ec] p-8 text-[#33221b] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.7)]">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.2em] text-[#a34a30]">
                <span>A birthday invitation</span>
                <span>No. 029</span>
              </div>
              <div className="my-5 h-px bg-[#33221b]/15" />
              <p className="font-display text-[2rem] leading-[1.05] tracking-tight">
                Happy birthday,
                <br />
                <span className="italic text-[#a34a30]">Maya.</span>
              </p>
              <p className="mt-4 font-script text-2xl text-[#6d5646]">There’s a little world waiting inside —</p>
              <div className="mt-7 flex items-end justify-between">
                <div className="space-y-1.5">
                  <div className="h-1.5 w-24 rounded-full bg-[#33221b]/20" />
                  <div className="h-1.5 w-16 rounded-full bg-[#33221b]/12" />
                </div>
                <span className="inline-flex size-12 items-center justify-center rounded-full bg-[#a8432e] text-xl text-[#fff7ec]">
                  ♥
                </span>
              </div>
            </div>

            <div className="absolute -bottom-12 -right-6 w-56 rotate-[4deg] rounded-[1.1rem] border border-white/15 bg-[#f4e9db] p-3 text-[#33221b] shadow-[0_30px_60px_-24px_rgba(0,0,0,0.7)]">
              <div
                className="flex h-32 items-end rounded-[0.75rem] p-4"
                style={{
                  backgroundImage:
                    'radial-gradient(circle at 70% 26%, #ffe2a8 0 18%, transparent 19%), linear-gradient(180deg, #e9896a 0%, #a5503e 55%, #4a2a26 100%)',
                }}
              >
                <span className="font-script text-xl text-[#fff4e6] drop-shadow">that rooftop evening</span>
              </div>
              <p className="mt-2 px-1 pb-1 text-[11px] font-medium text-[#5f4a3d]">A favorite memory, kept close.</p>
            </div>
          </div>

          <div className="max-w-sm space-y-2">
            <p className="font-display text-[1.65rem] leading-snug text-[#fdf1e3]">
              “The best gifts are the ones that feel like they were made only for you.”
            </p>
            <p className="text-sm text-[#f6d5ad]/80">— every birthday hero, ever</p>
          </div>
        </div>
      </aside>
    </div>
  );
}
