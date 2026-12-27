import * as DialogPrimitive from '@radix-ui/react-dialog';
import * as DropdownPrimitive from '@radix-ui/react-dropdown-menu';
import {
  Cake,
  CalendarDays,
  ChevronDown,
  Images,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Settings,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useSignOut } from '@/features/authentication/api/use-auth';
import { DemoModeBadge } from '@/features/authentication/components/demo-notice';
import { useCurrentUser } from '@/features/authentication/api/use-auth';
import { ModeToggle } from '@/features/themes/components/mode-toggle';
import { Logo } from '@/shared/components/logo';
import { cn } from '@/shared/lib/cn';
import { getErrorMessage } from '@/shared/lib/errors';
import { getInitials } from '@/shared/utils/format';
import { Button, buttonVariants } from '@/shared/ui/button';
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/dashboard/birthdays', label: 'Birthdays', icon: Cake, end: false },
  { to: '/dashboard/calendar', label: 'Calendar', icon: CalendarDays, end: false },
  { to: '/dashboard/library', label: 'Media library', icon: Images, end: false },
] as const;

function NavItems({ onNavigate, mobile = false }: { onNavigate?: () => void; mobile?: boolean }) {
  return (
    <nav aria-label={mobile ? 'Mobile workspace' : 'Workspace'} className="space-y-1">
      {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'group flex items-center gap-3 rounded-[var(--d-radius-sm)] px-3 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
              isActive
                ? 'bg-primary-soft text-primary-hover'
                : 'text-muted hover:bg-surface-sunken hover:text-foreground',
            )
          }
        >
          {({ isActive }) => (
            <>
              <Icon
                className={cn('size-[1.1rem] shrink-0', isActive ? 'text-primary' : 'text-subtle group-hover:text-muted')}
                aria-hidden="true"
              />
              {label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

function NewBirthdayButton({ onNavigate, className }: { onNavigate?: () => void; className?: string }) {
  return (
    <Link to="/dashboard/birthdays/new" onClick={onNavigate} className={buttonVariants({ className })}>
      <Plus aria-hidden="true" />
      New birthday
    </Link>
  );
}

function UserCard({ compact = false }: { compact?: boolean }) {
  const user = useCurrentUser();
  const navigate = useNavigate();
  const signOut = useSignOut();
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut.mutateAsync();
      toast.success('Signed out. See you soon.');
      navigate('/auth/sign-in', { replace: true });
    } catch (error) {
      setSigningOut(false);
      toast.error(getErrorMessage(error, 'We couldn’t sign you out. Please try again.'));
    }
  };

  return (
    <DropdownPrimitive.Root>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={cn(
            'flex w-full items-center gap-3 rounded-[var(--d-radius-md)] border border-transparent text-left transition-colors hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary data-[state=open]:bg-surface-sunken',
            compact ? 'p-1.5' : 'p-2',
          )}
          aria-label={`Account menu for ${user.displayName}`}
        >
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
            {getInitials(user.displayName)}
          </span>
          {compact ? (
            <ChevronDown className="size-4 text-muted" aria-hidden="true" />
          ) : (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-foreground">{user.displayName}</span>
                <span className="block truncate text-xs text-muted">{user.email}</span>
              </span>
              <ChevronDown className="size-4 shrink-0 text-muted" aria-hidden="true" />
            </>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="normal-case tracking-normal">
          <span className="block truncate text-sm font-semibold text-foreground">{user.displayName}</span>
          <span className="block truncate text-xs font-medium text-muted">{user.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate('/dashboard/settings')}>
          <Settings aria-hidden="true" />
          Settings
        </DropdownMenuItem>
        <DropdownMenuItem disabled={signingOut} onSelect={() => void handleSignOut()} tone="danger">
          <LogOut aria-hidden="true" />
          {signingOut ? 'Signing out…' : 'Sign out'}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownPrimitive.Root>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-5 pt-6">
        <Link
          to="/dashboard"
          onClick={onNavigate}
          aria-label="Dearly dashboard"
          className="inline-flex rounded-[var(--d-radius-sm)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Logo />
        </Link>
      </div>
      <div className="px-4">
        <NewBirthdayButton onNavigate={onNavigate} className="w-full" />
      </div>
      <div className="mt-6 flex-1 overflow-y-auto px-4">
        <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-subtle">Workspace</p>
        <NavItems onNavigate={onNavigate} />
      </div>
      <div className="space-y-3 border-t border-border px-4 py-4">
        <NavLink
          to="/dashboard/settings"
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 rounded-[var(--d-radius-sm)] px-3 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
              isActive ? 'bg-primary-soft text-primary-hover' : 'text-muted hover:bg-surface-sunken hover:text-foreground',
            )
          }
        >
          <Settings className="size-[1.1rem]" aria-hidden="true" />
          Settings
        </NavLink>
        <div className="flex items-center justify-between gap-2 px-2">
          <DemoModeBadge />
          <ModeToggle />
        </div>
        <UserCard />
      </div>
    </div>
  );
}

export default function DashboardLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const user = useCurrentUser();

  return (
    <div className="min-h-dvh bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-[var(--d-radius-sm)] focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-[var(--z-sticky)] hidden w-[17rem] border-r border-border bg-surface lg:block">
        <SidebarContent />
      </aside>

      {/* Mobile drawer */}
      <DialogPrimitive.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="dearly-modal-overlay lg:hidden" />
          <DialogPrimitive.Content
            aria-describedby={undefined}
            className="fixed inset-y-0 left-0 z-[calc(var(--z-modal)+1)] w-[min(88vw,19rem)] border-r border-border bg-surface shadow-float outline-none lg:hidden"
          >
            <DialogPrimitive.Title className="sr-only">Workspace navigation</DialogPrimitive.Title>
            <div className="absolute right-3 top-5 z-10">
              <DialogPrimitive.Close
                aria-label="Close navigation"
                className="inline-flex size-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-sunken hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <X className="size-4" aria-hidden="true" />
              </DialogPrimitive.Close>
            </div>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      <div className="lg:pl-[17rem]">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-[var(--z-sticky)] flex h-16 items-center justify-between gap-3 border-b border-border bg-background/90 px-4 backdrop-blur-md lg:hidden">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
            >
              <Menu aria-hidden="true" />
            </Button>
            <Link to="/dashboard" aria-label="Dearly dashboard" className="inline-flex items-center">
              <Logo compact />
              <span className="ml-2 font-display text-xl font-semibold tracking-tight">Dearly</span>
            </Link>
          </div>
          <div className="flex items-center gap-1.5">
            <Link
              to="/dashboard/birthdays/new"
              className={buttonVariants({ size: 'sm', variant: 'primary' })}
            >
              <Plus aria-hidden="true" />
              New
            </Link>
            <DropdownPrimitive.Root>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label={`Account menu for ${user.displayName}`}
                  className="inline-flex size-9 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  {getInitials(user.displayName)}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="normal-case tracking-normal">
                  <span className="block truncate text-sm font-semibold text-foreground">{user.displayName}</span>
                  <span className="block truncate text-xs font-medium text-muted">{user.email}</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => setMobileOpen(true)}>
                  <Menu aria-hidden="true" />
                  Open navigation
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownPrimitive.Root>
          </div>
        </header>

        <main id="main-content" className="mx-auto w-full max-w-[82rem] px-4 pb-20 pt-6 sm:px-7 sm:pt-9 lg:px-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
