import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, MailCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useSignUp } from '@/features/authentication/api/use-auth';
import { AuthCard } from '@/features/authentication/components/auth-card';
import { PasswordInput } from '@/features/authentication/components/password-input';
import { signUpSchema, type SignUpValues } from '@/features/authentication/schemas/auth-schemas';
import { isDemoMode } from '@/infrastructure';
import { LIMITS } from '@/shared/constants/app';
import { useDocumentMeta } from '@/shared/hooks/use-document-meta';
import { getErrorMessage } from '@/shared/lib/errors';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';
import { Spinner } from '@/shared/ui/spinner';
import { safeRedirectPath } from '@/app/router/redirect';

export default function SignUpPage() {
  useDocumentMeta({ title: 'Create your account — Dearly' });
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const signUp = useSignUp();
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmEmail, setConfirmEmail] = useState<string | null>(null);
  const redirect = safeRedirectPath(searchParams.get('redirect'));

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      displayName: '',
      email: '',
      password: '',
      confirmPassword: '',
      acceptTerms: false as unknown as true,
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const result = await signUp.mutateAsync({
        displayName: values.displayName,
        email: values.email,
        password: values.password,
      });
      if (result.requiresEmailConfirmation) {
        setConfirmEmail(result.email);
      } else {
        navigate(redirect, { replace: true });
      }
    } catch (error) {
      setFormError(getErrorMessage(error, 'We couldn’t create your account. Please try again.'));
    }
  });

  if (confirmEmail) {
    return (
      <AuthCard
        title="Check your inbox."
        description={
          <>
            We sent a confirmation link to <strong className="font-semibold text-foreground">{confirmEmail}</strong>.
            Confirm your address to finish creating your account.
          </>
        }
        footer={
          <p>
            Already confirmed?{' '}
            <Link to="/auth/sign-in" className="font-semibold text-primary underline-offset-4 hover:underline">
              Sign in
            </Link>
          </p>
        }
      >
        <div className="flex items-start gap-3 rounded-[var(--d-radius-lg)] border border-border bg-surface p-5">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-sage-soft text-sage-foreground">
            <MailCheck className="size-5" aria-hidden="true" />
          </span>
          <div className="text-sm leading-relaxed text-muted">
            <p className="font-semibold text-foreground">One quick step left.</p>
            <p className="mt-1">
              The link expires after a short while. If it doesn’t arrive in a minute, check spam or try
              signing up again.
            </p>
          </div>
        </div>
      </AuthCard>
    );
  }

  const busy = signUp.isPending || isSubmitting;

  return (
    <AuthCard
      title="Make someone’s day."
      description="Create a free account and start building a birthday they’ll want to revisit."
      footer={
        <p>
          Already have an account?{' '}
          <Link to="/auth/sign-in" className="font-semibold text-primary underline-offset-4 hover:underline">
            Sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError ? <Alert tone="danger">{formError}</Alert> : null}

        <Field id="displayName" label="Your name" error={errors.displayName?.message}>
          <Input
            id="displayName"
            autoComplete="name"
            placeholder="Maya Chen"
            maxLength={LIMITS.displayNameMax}
            {...register('displayName')}
          />
        </Field>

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

        <Field
          id="password"
          label="Password"
          error={errors.password?.message}
          hint={`At least ${LIMITS.passwordMin} characters, with a letter and a number.`}
        >
          <PasswordInput id="password" autoComplete="new-password" placeholder="Create a password" {...register('password')} />
        </Field>

        <Field id="confirmPassword" label="Confirm password" error={errors.confirmPassword?.message}>
          <PasswordInput
            id="confirmPassword"
            autoComplete="new-password"
            placeholder="Type it once more"
            {...register('confirmPassword')}
          />
        </Field>

        <div className="space-y-1.5 pt-0.5">
          <label htmlFor="acceptTerms" className="flex items-start gap-2.5 text-[13px] leading-relaxed text-muted">
            <input
              id="acceptTerms"
              type="checkbox"
              className="mt-0.5 size-4 shrink-0 rounded border-border-strong accent-[var(--primary)]"
              aria-invalid={errors.acceptTerms ? true : undefined}
              aria-describedby={errors.acceptTerms ? 'acceptTerms-error' : undefined}
              {...register('acceptTerms')}
            />
            <span>
              I understand that published birthday pages are visible to anyone with the private link, and
              I’m happy to keep my login details safe.
            </span>
          </label>
          {errors.acceptTerms ? (
            <p id="acceptTerms-error" role="alert" className="text-xs font-medium text-danger">
              {errors.acceptTerms.message}
            </p>
          ) : null}
        </div>

        {isDemoMode ? (
          <p className="rounded-[var(--d-radius-md)] bg-surface-sunken px-3.5 py-2.5 text-xs leading-relaxed text-muted">
            In local demo mode this account is created in this browser only — no email is sent and nothing
            syncs to another device.
          </p>
        ) : null}

        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {signUp.isPending ? <Spinner className="size-4" /> : null}
          Create my account
          {!signUp.isPending ? <ArrowRight aria-hidden="true" /> : null}
        </Button>
      </form>
    </AuthCard>
  );
}
