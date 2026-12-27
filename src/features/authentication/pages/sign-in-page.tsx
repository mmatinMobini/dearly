import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useSignIn, useSignInDemo } from '@/features/authentication/api/use-auth';
import { AuthCard } from '@/features/authentication/components/auth-card';
import { DemoModeBadge } from '@/features/authentication/components/demo-notice';
import { PasswordInput } from '@/features/authentication/components/password-input';
import { signInSchema, type SignInValues } from '@/features/authentication/schemas/auth-schemas';
import { isDemoMode } from '@/infrastructure';
import { DEMO_EMAIL, DEMO_PASSWORD } from '@/shared/constants/app';
import { useDocumentMeta } from '@/shared/hooks/use-document-meta';
import { getErrorMessage } from '@/shared/lib/errors';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';
import { Spinner } from '@/shared/ui/spinner';
import { safeRedirectPath } from '@/app/router/redirect';

export default function SignInPage() {
  useDocumentMeta({ title: 'Sign in — Dearly' });
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const signIn = useSignIn();
  const demo = useSignInDemo();
  const [formError, setFormError] = useState<string | null>(null);
  const redirect = safeRedirectPath(searchParams.get('redirect'));

  const fromState = (location.state as { from?: string } | null)?.from;
  const target = fromState ? safeRedirectPath(fromState) : redirect;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await signIn.mutateAsync(values);
      navigate(target, { replace: true });
    } catch (error) {
      setFormError(getErrorMessage(error, 'We couldn’t sign you in. Please try again.'));
    }
  });

  const onDemo = async () => {
    setFormError(null);
    try {
      await demo.mutateAsync();
      navigate(target === '/' ? '/dashboard' : target, { replace: true });
    } catch (error) {
      setFormError(getErrorMessage(error, 'Demo sign-in is unavailable right now.'));
    }
  };

  const busy = signIn.isPending || demo.isPending || isSubmitting;

  return (
    <AuthCard
      title="Welcome back."
      description="Sign in to keep writing, polishing, and sharing your birthday experiences."
      footer={
        <p>
          New to Dearly?{' '}
          <Link to="/auth/sign-up" className="font-semibold text-primary underline-offset-4 hover:underline">
            Create an account
          </Link>
        </p>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError ? <Alert tone="danger">{formError}</Alert> : null}

        <Field id="email" label="Email" error={errors.email?.message}>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
            {...register('email')}
          />
        </Field>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="password" className="text-sm font-semibold leading-none text-foreground">
              Password
            </label>
            <Link
              to="/auth/forgot-password"
              className="text-xs font-semibold text-primary underline-offset-4 hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            placeholder="Your password"
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={errors.password ? 'password-error' : undefined}
            {...register('password')}
          />
          {errors.password ? (
            <p id="password-error" role="alert" className="text-xs font-medium text-danger">
              {errors.password.message}
            </p>
          ) : null}
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {signIn.isPending ? <Spinner className="size-4" /> : null}
          Sign in
          {!signIn.isPending ? <ArrowRight aria-hidden="true" /> : null}
        </Button>
      </form>

      {isDemoMode ? (
        <div className="mt-6 rounded-[var(--d-radius-lg)] border border-border bg-surface/70 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
                Just looking around? <DemoModeBadge />
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                Step into a pre-filled workspace with sample birthdays, photos, and audio — stored only in
                this browser.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="secondary"
            className="mt-3 w-full"
            onClick={onDemo}
            disabled={busy}
          >
            {demo.isPending ? <Spinner className="size-4" /> : <Sparkles aria-hidden="true" />}
            Explore the demo workspace
          </Button>
          <p className="mt-2.5 text-center text-[11px] leading-relaxed text-subtle">
            Or sign in manually with <code className="font-semibold">{DEMO_EMAIL}</code> /{' '}
            <code className="font-semibold">{DEMO_PASSWORD}</code>
          </p>
        </div>
      ) : null}
    </AuthCard>
  );
}
