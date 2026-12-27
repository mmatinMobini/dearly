import type { User } from '@supabase/supabase-js';
import type {
  AppUser,
  AuthGateway,
  CompletePasswordResetInput,
  PasswordResetTicket,
  SignInInput,
  SignUpInput,
  SignUpResult,
  Unsubscribe,
  UpdateProfileInput,
} from '../contracts/auth-gateway';
import { toAbsoluteAppUrl } from '@/shared/lib/paths';
import type { DearlySupabaseClient } from './client';
import { authErrorToAppError, supabaseErrorToAppError } from './errors';

function mapUser(user: User): AppUser {
  const metadataName = typeof user.user_metadata?.['display_name'] === 'string'
    ? (user.user_metadata['display_name'] as string)
    : '';
  const email = user.email ?? '';
  const fallbackName = email.split('@')[0] || 'Friend';
  return {
    id: user.id,
    email,
    displayName: metadataName.trim() || fallbackName,
    avatarUrl: null,
    plan: 'free',
    createdAt: user.created_at,
  };
}

export class SupabaseAuthGateway implements AuthGateway {
  readonly mode = 'supabase' as const;

  constructor(private readonly client: DearlySupabaseClient) {}

  async getCurrentUser(): Promise<AppUser | null> {
    const { data, error } = await this.client.auth.getUser();
    if (error || !data.user) return null;
    return mapUser(data.user);
  }

  onAuthStateChange(callback: (user: AppUser | null) => void): Unsubscribe {
    const { data } = this.client.auth.onAuthStateChange((_event, session) => {
      callback(session?.user ? mapUser(session.user) : null);
    });
    return () => {
      data.subscription.unsubscribe();
    };
  }

  async signIn(input: SignInInput): Promise<AppUser> {
    const { data, error } = await this.client.auth.signInWithPassword({
      email: input.email.trim().toLowerCase(),
      password: input.password,
    });
    if (error) throw authErrorToAppError(error);
    if (!data.user) throw authErrorToAppError({ message: 'Unable to sign in.' });
    return mapUser(data.user);
  }

  async signUp(input: SignUpInput): Promise<SignUpResult> {
    const email = input.email.trim().toLowerCase();
    const { data, error } = await this.client.auth.signUp({
      email,
      password: input.password,
      options: {
        data: { display_name: input.displayName.trim() },
        emailRedirectTo: toAbsoluteAppUrl('/auth/sign-in'),
      },
    });
    if (error) throw authErrorToAppError(error);

    // When email confirmation is enabled, Supabase may return a user with no
    // identities for an already-registered address to avoid account enumeration.
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      throw authErrorToAppError({ code: 'user_already_exists' });
    }

    if (data.session && data.user) {
      return { user: mapUser(data.user), requiresEmailConfirmation: false, email };
    }
    return { user: null, requiresEmailConfirmation: true, email };
  }

  async signOut(): Promise<void> {
    const { error } = await this.client.auth.signOut();
    if (error) throw authErrorToAppError(error);
  }

  async requestPasswordReset(emailInput: string): Promise<PasswordResetTicket> {
    const email = emailInput.trim().toLowerCase();
    const { error } = await this.client.auth.resetPasswordForEmail(email, {
      redirectTo: toAbsoluteAppUrl('/auth/reset-password'),
    });
    if (error) throw authErrorToAppError(error);
    return { delivery: 'email', email };
  }

  async completePasswordReset(input: CompletePasswordResetInput): Promise<void> {
    const { error } = await this.client.auth.updateUser({ password: input.password });
    if (error) throw authErrorToAppError(error);
  }

  async updateProfile(userId: string, input: UpdateProfileInput): Promise<AppUser> {
    const displayName = input.displayName.trim();
    const { data: profile, error } = await this.client
      .from('profiles')
      .update({ display_name: displayName })
      .eq('id', userId)
      .select('id, display_name, created_at')
      .single();
    if (error) throw supabaseErrorToAppError(error, 'We couldn’t update your profile. Please try again.');

    await this.client.auth.updateUser({ data: { display_name: displayName } });
    const { data: authData } = await this.client.auth.getUser();
    const base = authData.user ? mapUser(authData.user) : null;
    return {
      id: userId,
      email: base?.email ?? '',
      displayName: (profile?.display_name as string | undefined) ?? displayName,
      avatarUrl: null,
      plan: 'free',
      createdAt: (profile?.created_at as string | undefined) ?? base?.createdAt ?? new Date().toISOString(),
    };
  }
}
