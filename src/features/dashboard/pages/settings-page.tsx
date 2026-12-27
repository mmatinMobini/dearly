import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Database, HardDrive, Palette, ShieldCheck, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { useCurrentUser, useUpdateProfile } from '@/features/authentication/api/use-auth';
import { DemoModeCallout } from '@/features/authentication/components/demo-notice';
import {
  profileSchema,
  type ProfileValues,
} from '@/features/authentication/schemas/auth-schemas';
import { ModeToggle } from '@/features/themes/components/mode-toggle';
import { useUiThemeStore, type UiMode } from '@/features/themes/store/ui-theme-store';
import { PageHeader } from '@/shared/components/page-header';
import { LIMITS } from '@/shared/constants/app';
import { useDocumentMeta } from '@/shared/hooks/use-document-meta';
import { isDemoMode } from '@/infrastructure';
import { getErrorMessage } from '@/shared/lib/errors';
import { formatDateMedium } from '@/shared/utils/date';
import { Alert } from '@/shared/ui/alert';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { Field } from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';
import { Spinner } from '@/shared/ui/spinner';

const MODE_COPY: Record<UiMode, string> = {
  light: 'Warm paper surfaces with espresso ink — the default Dearly look.',
  dark: 'A candlelit workspace for late-night writing sessions.',
  system: 'Follows your device’s light or dark setting automatically.',
};

export default function SettingsPage() {
  useDocumentMeta({ title: 'Settings — Dearly' });
  const user = useCurrentUser();
  const updateProfile = useUpdateProfile();
  const mode = useUiThemeStore((state) => state.mode);
  const setMode = useUiThemeStore((state) => state.setMode);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { displayName: user.displayName },
  });

  useEffect(() => {
    reset({ displayName: user.displayName });
  }, [reset, user.displayName]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      await updateProfile.mutateAsync({ userId: user.id, input: { displayName: values.displayName } });
      reset({ displayName: values.displayName });
      setSavedAt(new Date().toISOString());
      toast.success('Profile updated.');
    } catch (error) {
      toast.error(getErrorMessage(error, 'We couldn’t update your profile. Please try again.'));
    }
  });

  const busy = updateProfile.isPending || isSubmitting;

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Settings"
        title="Your account & workspace"
        description="Manage how you appear, how Dearly looks to you, and where your work lives."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <span className="inline-flex size-9 items-center justify-center rounded-[var(--d-radius-md)] bg-primary-soft text-primary-hover">
                  <UserRound className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <CardTitle>Profile</CardTitle>
                  <CardDescription>This name appears in your workspace and activity feed.</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={onSubmit} noValidate className="space-y-4">
                <Field id="settings-displayName" label="Display name" error={errors.displayName?.message}>
                  <Input
                    id="settings-displayName"
                    autoComplete="name"
                    maxLength={LIMITS.displayNameMax}
                    {...register('displayName')}
                  />
                </Field>

                <Field id="settings-email" label="Email" hint="Contact support if you need to change your sign-in email.">
                  <Input id="settings-email" value={user.email} readOnly disabled className="font-medium" />
                </Field>

                {savedAt ? (
                  <Alert tone="success" className="py-2.5">
                    Changes saved at{' '}
                    {new Date(savedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}.
                  </Alert>
                ) : null}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button type="submit" disabled={busy || !isDirty}>
                    {updateProfile.isPending ? <Spinner className="size-4" /> : <Check aria-hidden="true" />}
                    Save changes
                  </Button>
                  {isDirty ? (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => reset({ displayName: user.displayName })}
                      disabled={busy}
                    >
                      Discard
                    </Button>
                  ) : null}
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <span className="inline-flex size-9 items-center justify-center rounded-[var(--d-radius-md)] bg-sage-soft text-sage-foreground">
                  <Palette className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <CardTitle>Appearance</CardTitle>
                  <CardDescription>Choose how the Dearly workspace looks on this device.</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold capitalize text-foreground">{mode} mode</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-muted">{MODE_COPY[mode]}</p>
                </div>
                <ModeToggle />
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                {(['light', 'dark', 'system'] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setMode(option)}
                    aria-pressed={mode === option}
                    className={`rounded-[var(--d-radius-md)] border px-3 py-2.5 text-left text-sm font-semibold capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      mode === option
                        ? 'border-primary bg-primary-soft text-primary-hover'
                        : 'border-border bg-surface text-muted hover:border-border-strong hover:text-foreground'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
              <p className="text-xs leading-relaxed text-subtle">
                This only changes the creator workspace. Each birthday page keeps its own theme for recipients.
              </p>
            </CardContent>
          </Card>
        </div>

        <aside className="min-w-0 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <span className="inline-flex size-9 items-center justify-center rounded-[var(--d-radius-md)] bg-gold-soft text-gold-foreground">
                  <Database className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <CardTitle>Workspace</CardTitle>
                  <CardDescription>Account and storage details.</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3.5 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted">Plan</span>
                <Badge variant="sage">Free</Badge>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted">Member since</span>
                <span className="font-medium text-foreground">{formatDateMedium(user.createdAt)}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted">Backend</span>
                <Badge variant={isDemoMode ? 'gold' : 'success'}>
                  {isDemoMode ? 'Local demo' : 'Supabase'}
                </Badge>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted">Where data lives</span>
                <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                  {isDemoMode ? (
                    <>
                      <HardDrive className="size-3.5 text-subtle" aria-hidden="true" />
                      This browser
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="size-3.5 text-subtle" aria-hidden="true" />
                      Your Supabase project
                    </>
                  )}
                </span>
              </div>
            </CardContent>
          </Card>

          <DemoModeCallout />

          {!isDemoMode ? (
            <div className="rounded-[var(--d-radius-lg)] border border-border bg-surface-sunken/70 p-4 text-xs leading-relaxed text-muted">
              <p className="font-semibold text-foreground">Production setup</p>
              <p className="mt-1">
                Birthdays are stored in your Supabase project with row-level security. Public pages are only
                readable through the published share link RPC, and media is served via short-lived signed URLs.
              </p>
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
