import {
  ArrowRight,
  Cake,
  Check,
  CreditCard,
  Gift,
  HeartHandshake,
  Image as ImageIcon,
  Link2,
  Lock,
  MailOpen,
  Mic2,
  Music2,
  PartyPopper,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import { useAuthStore } from '@/features/authentication/store/auth-store';
import { ThemeThumb } from '@/features/birthdays/components/theme-thumb';
import { THEME_PRESETS } from '@/features/themes/model/presets';
import { isDemoMode } from '@/infrastructure';
import { Logo } from '@/shared/components/logo';
import { useDocumentMeta } from '@/shared/hooks/use-document-meta';
import { buttonVariants } from '@/shared/ui/button';

const MOMENTS = [
  {
    icon: MailOpen,
    title: 'A note that opens first',
    copy: 'Your first words set the tone — warm, funny, or both.',
  },
  {
    icon: Gift,
    title: 'An envelope with a secret',
    copy: 'They tap to lift the flap and find a message tucked inside.',
  },
  {
    icon: Cake,
    title: 'Candles they get to blow out',
    copy: 'A little cake, a few wishes, and a puff of confetti.',
  },
  {
    icon: ImageIcon,
    title: 'A scrapbook of favorites',
    copy: 'The photos that always make you think of them.',
  },
  {
    icon: Mic2,
    title: 'Your actual voice',
    copy: 'Record a note right in the browser or upload one.',
  },
  {
    icon: Music2,
    title: 'A song for the moment',
    copy: 'Background music that waits for them to press play.',
  },
];

const STEPS = [
  {
    number: '01',
    title: 'Tell us about them',
    copy: 'Their name, their birthday, how you know them. That’s all it takes to begin.',
  },
  {
    number: '02',
    title: 'Make it yours',
    copy: 'Pick a theme, add photos, record a voice note, choose a song, and write the words only you could write.',
  },
  {
    number: '03',
    title: 'Send one private link',
    copy: 'Publish and share the link however you like. They don’t need an account — just a few quiet minutes.',
  },
];

function NavAnchor({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      className="rounded-[var(--d-radius-sm)] px-3 py-2 text-sm font-semibold text-muted transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      {children}
    </a>
  );
}

function HeroArt() {
  return (
    <div className="relative mx-auto aspect-[5/5.6] w-full max-w-[33rem]" aria-hidden="true">
      {/* Glow */}
      <div className="absolute inset-8 rounded-full bg-[radial-gradient(circle_at_50%_45%,rgba(244,199,106,0.55),transparent_65%)] blur-2xl" />

      {/* Back card — midnight */}
      <div className="absolute left-0 top-6 w-[56%] rotate-[-7deg] overflow-hidden rounded-[1.4rem] border border-white/10 bg-[#1b1d2e] p-5 text-[#f6eedb] shadow-[0_36px_70px_-34px_rgba(40,25,15,0.6)] sm:p-6">
        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.2em] text-[#e9b96e]">
          <span>Just for you</span>
          <span>✦</span>
        </div>
        <div className="mt-10">
          <p className="font-display text-[1.75rem] leading-[1.05] sm:text-[2.05rem]">
            Happy birthday,
            <br />
            <span className="italic text-[#e9b96e]">Maya.</span>
          </p>
        </div>
        <div className="mt-8 flex items-center gap-2">
          {['•', '•', '•'].map((dot, index) => (
            <span
              key={index}
              className="inline-flex size-8 items-center justify-center rounded-full border border-white/15 text-[10px]"
              style={{ background: index === 1 ? '#e9b96e' : 'transparent', color: index === 1 ? '#1b1d2e' : '#f6eedb', opacity: 0.95 - index * 0.18 }}
            >
              {dot}
            </span>
          ))}
        </div>
        <div className="mt-6 space-y-1.5">
          <div className="h-1.5 w-3/4 rounded-full bg-white/15" />
          <div className="h-1.5 w-1/2 rounded-full bg-white/10" />
        </div>
      </div>

      {/* Polaroid */}
      <div className="absolute right-0 top-0 w-[43%] rotate-[5deg] rounded-[1.1rem] border border-black/5 bg-[#fffaf2] p-2.5 pb-4 text-[#3b2520] shadow-[0_30px_60px_-28px_rgba(40,25,15,0.55)]">
        <div
          className="aspect-[4/3.4] rounded-[0.7rem]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 70% 28%, #ffe2a8 0 15%, transparent 16%), radial-gradient(120% 80% at 20% 100%, #3a1e1f 0%, transparent 60%), linear-gradient(180deg, #f2a37d 0%, #cf6a53 50%, #6b342f 100%)',
          }}
        />
        <p className="mt-2.5 px-1 font-script text-xl leading-none text-[#5e4638]">that rooftop evening</p>
        <p className="mt-1 px-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#a08572]">A favorite memory</p>
      </div>

      {/* Envelope card */}
      <div className="absolute bottom-[9%] left-[6%] w-[60%] rotate-[2.5deg] rounded-[1.35rem] border border-black/5 bg-[#fbf1e4] p-5 text-[#3b2520] shadow-[0_40px_80px_-34px_rgba(40,25,15,0.6)] sm:p-6">
        <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#a8432e]">
          <Sparkles className="size-3.5" />
          Sealed with care
        </div>
        <p className="mt-3 font-display text-[1.45rem] leading-[1.08] sm:text-[1.7rem]">
          I made you a little world.
        </p>
        <p className="mt-2 font-script text-2xl leading-none text-[#8d6a56]">open when you’re ready…</p>
        <div className="relative mt-5 h-16">
          <div className="absolute inset-x-0 bottom-0 h-14 rounded-[0.8rem] border border-[#3b2520]/15 bg-[#f4dfc8]" />
          <div
            className="absolute inset-x-0 bottom-2 mx-auto h-14 w-[62%]"
            style={{
              clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
              background: 'linear-gradient(180deg, #fbead6, #efd3b4)',
              boxShadow: '0 8px 16px -10px rgba(59,37,32,0.4)',
            }}
          />
          <span className="absolute bottom-[1.15rem] left-1/2 inline-flex size-9 -translate-x-1/2 items-center justify-center rounded-full bg-[#a8432e] text-[#fff6ec] shadow-md">
            <HeartHandshake className="size-4" />
          </span>
        </div>
      </div>

      {/* Confetti dots */}
      <span className="absolute right-[12%] top-[52%] size-3 rotate-12 rounded-[3px] bg-[#e9b96e] shadow-sm" />
      <span className="absolute right-[6%] top-[46%] size-2.5 rounded-full bg-[#b4503a]" />
      <span className="absolute left-[2%] top-[44%] size-2 rotate-45 rounded-[2px] bg-[#5b7056]" />
      <span className="absolute bottom-[4%] right-[14%] size-2.5 rounded-full bg-[#e9b96e]/80" />

      {/* Music pill */}
      <div className="absolute bottom-[12%] right-0 flex rotate-[-2deg] items-center gap-3 rounded-2xl border border-black/5 bg-[#fffaf3] px-4 py-3 text-[#3b2520] shadow-[0_24px_50px_-24px_rgba(40,25,15,0.5)]">
        <span className="inline-flex size-9 items-center justify-center rounded-full bg-[#3b2520] text-[#fff6ec]">
          <Music2 className="size-4" />
        </span>
        <span>
          <span className="block text-xs font-bold">Golden Hour</span>
          <span className="mt-1 flex items-end gap-[2px]">
            {[6, 11, 8, 14, 9, 12, 7, 10, 6].map((height, index) => (
              <span key={index} className="w-[3px] rounded-full bg-[#b4503a]/70" style={{ height }} />
            ))}
          </span>
        </span>
      </div>
    </div>
  );
}

export default function LandingPage() {
  useDocumentMeta({
    title: 'Dearly — Birthday experiences, made with care',
    description:
      'Dearly helps you create a personal, interactive birthday experience for someone you love — with photos, your voice, a song, and a letter worth keeping.',
  });

  const status = useAuthStore((state) => state.status);
  if (status === 'authenticated') return <Navigate to="/dashboard" replace />;
  if (status === 'initializing') {
    return (
      <div className="paper-gradient flex min-h-dvh items-center justify-center" role="status" aria-label="Loading Dearly">
        <Logo />
      </div>
    );
  }

  return (
    <div className="min-h-dvh overflow-x-clip bg-background">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-[var(--d-radius-sm)] focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
      >
        Skip to content
      </a>

      {/* Header */}
      <header className="sticky top-0 z-[var(--z-sticky)] border-b border-border/60 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-[4.25rem] w-full max-w-[74rem] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" aria-label="Dearly home" className="rounded-[var(--d-radius-sm)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <Logo />
          </Link>
          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            <NavAnchor href="#moments">The moments</NavAnchor>
            <NavAnchor href="#how-it-works">How it works</NavAnchor>
            <NavAnchor href="#themes">Themes</NavAnchor>
            <NavAnchor href="#privacy">Privacy</NavAnchor>
            {isDemoMode ? (
              <Link
                to="/demo"
                className="rounded-[var(--d-radius-sm)] px-3 py-2 text-sm font-semibold text-primary transition-colors hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Live demo
              </Link>
            ) : null}
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/auth/sign-in" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
              Sign in
            </Link>
            <Link to="/auth/sign-up" className={buttonVariants({ size: 'sm' })}>
              Start a birthday
              <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main id="main">
        {/* Hero */}
        <section className="paper-gradient relative">
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-b from-transparent to-background" aria-hidden="true" />
          <div className="relative mx-auto grid w-full max-w-[74rem] items-center gap-12 px-4 pb-16 pt-12 sm:px-6 sm:pt-16 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] lg:gap-10 lg:px-8 lg:pb-24 lg:pt-20">
            <div className="max-w-xl">
              <p className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-surface-raised/70 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-primary backdrop-blur-sm">
                <PartyPopper className="size-3.5" aria-hidden="true" />
                A birthday they’ll want to revisit
              </p>
              <h1 className="mt-6 font-display text-[2.65rem] leading-[0.98] tracking-[-0.03em] text-foreground sm:text-6xl lg:text-[4.35rem]">
                Make their birthday feel like a{' '}
                <span className="relative inline-block italic text-primary">
                  whole little world.
                  <svg
                    className="absolute -bottom-2 left-0 h-3 w-full text-primary/35"
                    viewBox="0 0 300 12"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path d="M2 8 C 60 2, 120 11, 180 6 S 270 3, 298 7" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
                  </svg>
                </span>
              </h1>
              <p className="mt-6 max-w-lg text-[1.02rem] leading-relaxed text-muted sm:text-lg">
                Dearly turns your favorite photos, a note in your voice, a song, and the words you’ve been meaning
                to say into one private, interactive birthday experience — opened with a single link.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                {isDemoMode ? (
                  <>
                    <Link to="/demo" className={buttonVariants({ size: 'lg', className: 'h-13 px-7 text-[15px]' })}>
                      <Sparkles aria-hidden="true" />
                      Try the live demo
                    </Link>
                    <Link
                      to="/auth/sign-up"
                      className={buttonVariants({ variant: 'secondary', size: 'lg', className: 'h-13 px-6' })}
                    >
                      Create your first birthday
                    </Link>
                  </>
                ) : (
                  <>
                    <Link to="/auth/sign-up" className={buttonVariants({ size: 'lg', className: 'h-13 px-7 text-[15px]' })}>
                      Create your first birthday
                      <ArrowRight aria-hidden="true" />
                    </Link>
                    <a href="#moments" className={buttonVariants({ variant: 'secondary', size: 'lg', className: 'h-13 px-6' })}>
                      See what’s inside
                    </a>
                  </>
                )}
              </div>
              <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-[13px] font-medium text-muted">
                {['Free to use', 'No app for them to download', 'Private link, pause any time'].map((item) => (
                  <li key={item} className="inline-flex items-center gap-1.5">
                    <Check className="size-4 text-sage" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
              {isDemoMode ? (
                <p className="mt-5 text-[13px] font-semibold">
                  <a
                    href="#moments"
                    className="rounded-[var(--d-radius-sm)] text-muted underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    See what’s inside ↓
                  </a>
                </p>
              ) : null}
            </div>

            <HeroArt />
          </div>
        </section>

        {/* Moments */}
        <section id="moments" aria-labelledby="moments-heading" className="scroll-mt-24 py-20 sm:py-24">
          <div className="mx-auto w-full max-w-[74rem] px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary">One link, nine small moments</p>
              <h2 id="moments-heading" className="mt-3 font-display text-4xl leading-[1.05] text-foreground sm:text-5xl">
                Not a card that gets scrolled past. A sequence they move through.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-muted sm:text-[17px]">
                Each chapter unfolds at their pace — an opening note, an envelope, candles to blow out, photos,
                your voice, your song, and a letter they can keep coming back to.
              </p>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {MOMENTS.map(({ icon: Icon, title, copy }, index) => (
                <article
                  key={title}
                  className="group relative overflow-hidden rounded-[var(--d-radius-xl)] border border-border bg-surface p-6 shadow-card transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-float"
                >
                  <span className="absolute right-5 top-5 font-display text-sm text-subtle/70" aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="inline-flex size-11 items-center justify-center rounded-[var(--d-radius-md)] bg-primary-soft text-primary-hover">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 font-display text-[1.35rem] leading-tight text-foreground">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{copy}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" aria-labelledby="how-heading" className="scroll-mt-24 border-y border-border bg-surface/60 py-20 sm:py-24">
          <div className="mx-auto w-full max-w-[74rem] px-4 sm:px-6 lg:px-8">
            <div className="grid gap-12 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary">How it works</p>
                <h2 id="how-heading" className="mt-3 font-display text-4xl leading-[1.05] text-foreground sm:text-5xl">
                  Thoughtful doesn’t have to mean hours.
                </h2>
                <p className="mt-4 text-base leading-relaxed text-muted">
                  A guided nine-step wizard walks you from their name to a finished page. Everything saves as
                  you go, so you can step away and come back when the right words arrive.
                </p>
                <Link
                  to="/auth/sign-up"
                  className={buttonVariants({ variant: 'secondary', className: 'mt-7' })}
                >
                  Start with step one
                  <ArrowRight aria-hidden="true" />
                </Link>
              </div>

              <ol className="space-y-4">
                {STEPS.map((step) => (
                  <li
                    key={step.number}
                    className="flex gap-5 rounded-[var(--d-radius-xl)] border border-border bg-surface p-5 shadow-card sm:p-6"
                  >
                    <span className="font-display text-3xl leading-none text-primary/80" aria-hidden="true">
                      {step.number}
                    </span>
                    <div>
                      <h3 className="font-display text-[1.35rem] leading-tight text-foreground">{step.title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted">{step.copy}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* Themes */}
        <section id="themes" aria-labelledby="themes-heading" className="scroll-mt-24 py-20 sm:py-24">
          <div className="mx-auto w-full max-w-[74rem] px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary">Six moods, endlessly tweakable</p>
                <h2 id="themes-heading" className="mt-3 font-display text-4xl leading-[1.05] text-foreground sm:text-5xl">
                  A theme that feels like them.
                </h2>
                <p className="mt-4 text-base leading-relaxed text-muted">
                  Start from a hand-tuned palette, then adjust colors, lettering, backdrop, and motion. The studio
                  checks text contrast for you as you go.
                </p>
              </div>
            </div>

            <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {THEME_PRESETS.map((preset) => (
                <li
                  key={preset.id}
                  className="overflow-hidden rounded-[var(--d-radius-xl)] border border-border bg-surface p-3 shadow-card"
                >
                  <ThemeThumb theme={preset.theme} label={preset.name} size="lg" className="aspect-[16/10] w-full" />
                  <div className="flex items-baseline justify-between gap-3 px-2 pb-1 pt-3.5">
                    <h3 className="font-display text-xl leading-none text-foreground">{preset.name}</h3>
                    <p className="text-right text-xs font-medium text-muted">{preset.descriptor}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Privacy */}
        <section id="privacy" aria-labelledby="privacy-heading" className="scroll-mt-24 pb-20 sm:pb-24">
          <div className="mx-auto w-full max-w-[74rem] px-4 sm:px-6 lg:px-8">
            <div className="relative overflow-hidden rounded-[2rem] bg-[#2b1d17] px-6 py-12 text-[#fdf4ea] sm:px-12 sm:py-16 lg:px-16">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  backgroundImage:
                    'radial-gradient(620px 420px at 92% 4%, rgba(226,146,104,0.42), transparent 62%), radial-gradient(520px 460px at 4% 100%, rgba(120,146,108,0.3), transparent 60%)',
                }}
              />
              <div className="relative grid gap-10 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:items-center">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#f4c76a]">Private by design</p>
                  <h2 id="privacy-heading" className="mt-3 font-display text-4xl leading-[1.05] text-[#fff7ec] sm:text-5xl">
                    A keepsake, not a broadcast.
                  </h2>
                  <p className="mt-4 max-w-md text-base leading-relaxed text-[#ecd9c6]">
                    Dearly isn’t a social network. There’s no public feed, no comments, and no algorithm. Just a
                    quiet page you choose who to share with.
                  </p>
                </div>
                <ul className="space-y-5">
                  {[
                    {
                      icon: Link2,
                      title: 'An unguessable link',
                      copy: 'Every page has its own long, random share address. It only works while the page is published.',
                    },
                    {
                      icon: Lock,
                      title: 'Owner-only by default',
                      copy: 'While a page is a draft or archived, nobody else can open it — not even with the link.',
                    },
                    {
                      icon: ShieldCheck,
                      title: 'You stay in control',
                      copy: 'Unpublish to pause the link instantly, or delete a page and its media for good.',
                    },
                    {
                      icon: CreditCard,
                      title: 'Free, with no card required',
                      copy: 'Create an account with an email and password. No payment details, no trial countdown.',
                    },
                  ].map(({ icon: Icon, title, copy }) => (
                    <li key={title} className="flex gap-4">
                      <span className="mt-0.5 inline-flex size-10 shrink-0 items-center justify-center rounded-[var(--d-radius-md)] bg-white/10 text-[#f4c76a]">
                        <Icon className="size-[1.1rem]" aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="font-display text-xl leading-snug text-[#fff7ec]">{title}</h3>
                        <p className="mt-1 text-sm leading-relaxed text-[#ecd9c6]">{copy}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section aria-labelledby="faq-heading" className="border-t border-border py-20 sm:py-24">
          <div className="mx-auto grid w-full max-w-[74rem] gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] lg:gap-16 lg:px-8">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary">Good to know</p>
              <h2 id="faq-heading" className="mt-3 font-display text-4xl leading-[1.05] text-foreground sm:text-5xl">
                Questions, answered.
              </h2>
            </div>
            <div className="divide-y divide-border rounded-[var(--d-radius-xl)] border border-border bg-surface px-5 shadow-card sm:px-7">
              {[
                {
                  q: 'Does the birthday person need an account?',
                  a: 'No. They open your private link in any modern browser and step through the experience. Nothing to install, nothing to sign up for.',
                },
                {
                  q: 'Will music start playing on its own?',
                  a: 'Never. Browsers dislike surprises, and so do guests. Background music and voice notes wait until the visitor presses play.',
                },
                {
                  q: 'What happens to my photos and recordings?',
                  a: 'They belong to you. Large photos are gently resized for fast loading, audio is capped at 25 MB, and deleting a page or media item removes its files too.',
                },
                {
                  q: 'Can I edit after sharing the link?',
                  a: 'Yes. Keep refining the page in the studio — changes appear on the same link straight away. You can also unpublish to pause it or duplicate it for next year.',
                },
                {
                  q: 'Does it work on phones?',
                  a: 'The recipient experience is designed mobile-first, with comfortable touch targets, reduced-motion support, and layouts that adapt from small phones to desktop.',
                },
              ].map((item) => (
                <details key={item.q} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-[var(--d-radius-sm)] text-left text-[15px] font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <span
                      aria-hidden="true"
                      className="inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-border text-muted transition-transform group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="mt-3 max-w-2xl pr-8 text-sm leading-relaxed text-muted">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="pb-20 sm:pb-24">
          <div className="mx-auto w-full max-w-[74rem] px-4 sm:px-6 lg:px-8">
            <div className="paper-gradient subtle-grain flex flex-col items-center rounded-[2rem] border border-border px-6 py-14 text-center shadow-card sm:px-12 sm:py-16">
              <p className="font-script text-3xl text-primary">someone’s birthday is coming</p>
              <h2 className="mt-3 max-w-2xl font-display text-4xl leading-[1.04] text-foreground sm:text-5xl">
                Give them something they’ll want to open again next year.
              </h2>
              <p className="mt-4 max-w-lg text-base leading-relaxed text-muted">
                Start with their name. Dearly helps with the rest, one gentle step at a time.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link to="/auth/sign-up" className={buttonVariants({ size: 'lg', className: 'h-13 px-7' })}>
                  Start a birthday — it’s free
                  <ArrowRight aria-hidden="true" />
                </Link>
                <Link to="/auth/sign-in" className={buttonVariants({ variant: 'secondary', size: 'lg', className: 'h-13 px-6' })}>
                  I already have an account
                </Link>
              </div>
              {isDemoMode ? (
                <Link
                  to="/demo"
                  className="mt-5 inline-flex items-center gap-1.5 rounded-[var(--d-radius-sm)] text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <Sparkles className="size-4" aria-hidden="true" />
                  Or explore the live demo first — no account needed
                </Link>
              ) : null}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-10">
        <div className="mx-auto flex w-full max-w-[74rem] flex-col gap-5 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <Logo />
            <p className="mt-2 text-xs text-muted">Birthday experiences, made with care.</p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium text-muted">
            <a href="#moments" className="hover:text-foreground">The moments</a>
            <a href="#how-it-works" className="hover:text-foreground">How it works</a>
            <a href="#privacy" className="hover:text-foreground">Privacy</a>
            {isDemoMode ? <Link to="/demo" className="hover:text-foreground">Live demo</Link> : null}
            <Link to="/auth/sign-in" className="hover:text-foreground">Sign in</Link>
            <Link to="/auth/sign-up" className="hover:text-foreground">Create account</Link>
          </nav>
          <p className="text-xs text-subtle">© {new Date().getFullYear()} Dearly</p>
        </div>
      </footer>
    </div>
  );
}
