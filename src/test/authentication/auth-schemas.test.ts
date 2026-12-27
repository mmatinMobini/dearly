import { describe, expect, it } from 'vitest';
import {
  forgotPasswordSchema,
  profileSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
} from '@/features/authentication/schemas/auth-schemas';

describe('signInSchema', () => {
  it('accepts a valid email and non-empty password', () => {
    const result = signInSchema.safeParse({ email: '  Maya@Example.com ', password: 'secret' });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.email).toBe('Maya@Example.com');
  });

  it('rejects invalid emails and empty passwords', () => {
    expect(signInSchema.safeParse({ email: 'not-an-email', password: 'secret' }).success).toBe(false);
    expect(signInSchema.safeParse({ email: '', password: 'secret' }).success).toBe(false);
    expect(signInSchema.safeParse({ email: 'maya@example.com', password: '' }).success).toBe(false);
  });
});

describe('signUpSchema', () => {
  const valid = {
    displayName: '  Maya Chen ',
    email: 'maya@example.com',
    password: 'birthday1',
    confirmPassword: 'birthday1',
    acceptTerms: true,
  };

  it('accepts valid sign-up details and trims the name', () => {
    const result = signUpSchema.safeParse(valid);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.displayName).toBe('Maya Chen');
  });

  it('requires a name of at least two characters', () => {
    expect(signUpSchema.safeParse({ ...valid, displayName: ' M ' }).success).toBe(false);
  });

  it('enforces password strength', () => {
    for (const password of ['short1', 'allletters', '12345678']) {
      const result = signUpSchema.safeParse({ ...valid, password, confirmPassword: password });
      expect(result.success).toBe(false);
    }
  });

  it('requires matching passwords', () => {
    const result = signUpSchema.safeParse({ ...valid, confirmPassword: 'different1' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(['confirmPassword']);
      expect(result.error.issues[0]?.message).toBe('Passwords don’t match yet.');
    }
  });

  it('requires accepting the terms', () => {
    const result = signUpSchema.safeParse({ ...valid, acceptTerms: false });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.message === 'Please accept the terms to continue.')).toBe(true);
    }
  });
});

describe('forgotPasswordSchema', () => {
  it('validates the email', () => {
    expect(forgotPasswordSchema.safeParse({ email: 'maya@example.com' }).success).toBe(true);
    expect(forgotPasswordSchema.safeParse({ email: 'maya' }).success).toBe(false);
  });
});

describe('resetPasswordSchema', () => {
  it('validates strength and confirmation', () => {
    expect(resetPasswordSchema.safeParse({ password: 'newpass12', confirmPassword: 'newpass12' }).success).toBe(true);
    expect(resetPasswordSchema.safeParse({ password: 'newpass12', confirmPassword: 'newpass13' }).success).toBe(false);
    expect(resetPasswordSchema.safeParse({ password: 'weak', confirmPassword: 'weak' }).success).toBe(false);
  });
});

describe('profileSchema', () => {
  it('trims and bounds the display name', () => {
    const result = profileSchema.safeParse({ displayName: '  Maya Chen  ' });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.displayName).toBe('Maya Chen');
    expect(profileSchema.safeParse({ displayName: 'M' }).success).toBe(false);
    expect(profileSchema.safeParse({ displayName: 'x'.repeat(61) }).success).toBe(false);
  });
});
