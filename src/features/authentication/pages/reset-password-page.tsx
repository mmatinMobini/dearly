import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router-dom';
import { useCompletePasswordReset } from '@/features/authentication/api/use-auth';
import { AuthCard } from '@/features/authentication/components/auth-card';
import { PasswordInput } from '@/features/authentication/components/password-input';
import { resetPasswordSchema, type ResetPasswordValues } from '@/features/authentication/schemas/auth-schemas';
import { isDemoMode } from '@/infrastructure';
import { useDocumentMeta } from '@/shared/hooks/use-document-meta';
import { getErrorMessage } from '@/shared/lib/errors';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { Spinner } from '@/shared/ui/spinner';

export default function ResetPasswordPage() {
  useDocumentMeta({ title: 'Choose a new password — Dearly' });
  const [searchParams] = useSearchParams();
  const complete = useCompletePasswordReset();
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const email = searchParams.get('email') ?? undefined;
  const token = searchParams.get('token') ?? undefined;
  const missingLocalToken = isDemoMode && (!email || !token);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await complete.mutateAsync({ password: values.password, email, token });
      setDone(true);
    } catch (error) {
      setFormError(getErrorMessage(error, 'We couldn’t update your password. Please try again.'));
    }
  });

  if (missingLocalToken) {
    return (
      <AuthCard
        title="This reset link is incomplete."
        description="Reset links only work once and expire after 15 minutes. Request a fresh one to continue."
        footer={
          <p>
            <Link to="/auth/sign-in" className="font-semibold text-primary underline-offset-4 hover:underline">
              Back to sign in
            </Link>
          </p>
        }
      >
        <Alert tone="warning" title="Need a new link?">
          Local demo mode doesn’t email reset links, so open the button shown after requesting a reset.
        </Alert>
        <Button asChild className="mt-4 w-full">
          <Link to="/auth/forgot-password">
            Request a new reset link
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </AuthCard>
    );
  }

  if (done) {
    return (
      <AuthCard
        title="Password updated."
        description="You’re all set. Sign in with your new password to get back to your birthdays."
      >
        <div className="flex items-start gap-3 rounded-[var(--d-radius-lg)] border border-border bg-surface p-5">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-success-soft text-success">
            <CheckCircle2 className="size-5" aria-hidden="true" />
          </span>
          <p className="text-sm leading-relaxed text-muted">
            For extra peace of mind, any reset link you requested earlier can no longer be used.
          </p>
        </div>
        <Button asChild size="lg" className="mt-5 w-full">
          <Link to="/auth/sign-in">
            Continue to sign in
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </AuthCard>
    );
  }

  const busy = complete.isPending || isSubmitting;

  return (
    <AuthCard
      title="Choose a new password."
      description={
        email
          ? `Setting a new password for ${email}.`
          : 'Pick something memorable and hard for others to guess.'
      }
      footer={
        <p>
          <Link to="/auth/sign-in" className="font-semibold text-primary underline-offset-4 hover:underline">
            Back to sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError ? <Alert tone="danger">{formError}</Alert> : null}
        <Field
          id="password"
          label="New password"
          error={errors.password?.message}
          hint="At least 8 characters, with a letter and a number."
        >
          <PasswordInput
            id="password"
            autoComplete="new-password"
            placeholder="New password"
            {...register('password')}
          />
        </Field>
        <Field id="confirmPassword" label="Confirm new password" error={errors.confirmPassword?.message}>
          <PasswordInput
            id="confirmPassword"
            autoComplete="new-password"
            placeholder="Type it once more"
            {...register('confirmPassword')}
          />
        </Field>
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {complete.isPending ? <Spinner className="size-4" /> : null}
          Update password
          {!complete.isPending ? <ArrowRight aria-hidden="true" /> : null}
        </Button>
      </form>
    </AuthCard>
  );
}
