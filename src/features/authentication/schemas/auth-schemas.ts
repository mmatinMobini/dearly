import { z } from 'zod';
import { LIMITS } from '@/shared/constants/app';

const emailSchema = z
  .string()
  .trim()
  .min(1, 'Enter your email address.')
  .email('Enter a valid email address.')
  .max(254, 'That email address is too long.');

const passwordSchema = z
  .string()
  .min(LIMITS.passwordMin, `Use at least ${LIMITS.passwordMin} characters.`)
  .max(128, 'Keep your password under 128 characters.')
  .regex(/[A-Za-z]/, 'Include at least one letter.')
  .regex(/[0-9]/, 'Include at least one number.');

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password.'),
});
export type SignInValues = z.infer<typeof signInSchema>;

export const signUpSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(2, 'Tell us what to call you.')
      .max(LIMITS.displayNameMax, `Keep your name under ${LIMITS.displayNameMax} characters.`),
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Re-enter your password.'),
    acceptTerms: z.literal(true, {
      errorMap: () => ({ message: 'Please accept the terms to continue.' }),
    }),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords don’t match yet.',
  });
export type SignUpValues = z.infer<typeof signUpSchema>;

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Re-enter your new password.'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords don’t match yet.',
  });
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

export const profileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, 'Tell us what to call you.')
    .max(LIMITS.displayNameMax, `Keep your name under ${LIMITS.displayNameMax} characters.`),
});
export type ProfileValues = z.infer<typeof profileSchema>;
