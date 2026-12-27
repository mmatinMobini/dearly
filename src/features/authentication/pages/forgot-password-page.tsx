import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, ArrowRight, MailCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { useRequestPasswordReset } from '@/features/authentication/api/use-auth';
import { AuthCard } from '@/features/authentication/components/auth-card';
import {
  forgotPasswordSchema,
  type ForgotPasswordValues,
} from '@/features/authentication/schemas/auth-schemas';
import { isDemoMode } from '@/infrastructure';
import { useDocumentMeta } from '@/shared/hooks/use-document-meta';
import { getErrorMessage } from '@/shared/lib/errors';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';
import { Spinner } from '@/shared/ui/spinner';

export default function ForgotPasswordPage() {
  useDocumentMeta({ title: 'Reset your password — Dearly' });
  const request = useRequestPasswordReset();
  const [formError, setFormError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [localResetPath, setLocalResetPath] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const ticket = await request.mutateAsync(values.email);
      setSentTo(ticket.email);
      if (ticket.delivery === 'local') {
        const params = new URLSearchParams({ email: ticket.email, token: ticket.token });
        setLocalResetPath(`/auth/reset-password?${params.toString()}`);
      }
    } catch (error) {
      setFormError(getErrorMessage(error, 'We couldn’t start the reset. Please try again.'));
    }
  });

  if (sentTo) {
    return (
      <AuthCard
        title="Check your inbox."
        description={
          isDemoMode ? (
            <>
              Local demo mode doesn’t send email. We created a one-time reset link for{' '}
              <strong className="font-semibold text-foreground">{sentTo}</strong> below — it expires in 15
              minutes.
            </>
          ) : (
            <>
              If an account exists for <strong className="font-semibold text-foreground">{sentTo}</strong>,
              a reset link is on its way. It expires shortly, so use it soon.
            </>
          )
        }
        footer={
          <p>
            Remembered it?{' '}
            <Link to="/auth/sign-in" className="font-semibold text-primary underline-offset-4 hover:underline">
              Back to sign in
            </Link>
          </p>
        }
      >
        {localResetPath ? (
          <div className="space-y-3 rounded-[var(--d-radius-lg)] border border-border bg-surface p-5">
            <div className="flex items-start gap-3">
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-gold-soft text-gold-foreground">
                <MailCheck className="size-5" aria-hidden="true" />
              </span>
              <p className="text-sm leading-relaxed text-muted">
                This link works once, in this browser. Open it to choose a new password.
              </p>
            </div>
            <Button asChild className="w-full">
              <Link to={localResetPath}>
                Choose a new password
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
        ) : (
          <div className="flex items-start gap-3 rounded-[var(--d-radius-lg)] border border-border bg-surface p-5">
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-sage-soft text-sage-foreground">
              <MailCheck className="size-5" aria-hidden="true" />
            </span>
            <p className="text-sm leading-relaxed text-muted">
              Didn’t get it? Check spam, confirm the address is right, or request another link in a minute.
            </p>
          </div>
        )}
      </AuthCard>
    );
  }

  const busy = request.isPending || isSubmitting;

  return (
    <AuthCard
      title="Forgot your password?"
      description="Tell us the email you signed up with and we’ll help you get back in."
      footer={
        <p>
          <Link
            to="/auth/sign-in"
            className="inline-flex items-center gap-1.5 font-semibold text-primary underline-offset-4 hover:underline"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Back to sign in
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
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {request.isPending ? <Spinner className="size-4" /> : null}
          Send reset link
          {!request.isPending ? <ArrowRight aria-hidden="true" /> : null}
        </Button>
      </form>
    </AuthCard>
  );
}
