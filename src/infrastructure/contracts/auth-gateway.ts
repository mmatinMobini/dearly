export interface AppUser {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  plan: 'free';
  createdAt: string;
}

export interface SignInInput {
  email: string;
  password: string;
}

export interface SignUpInput {
  displayName: string;
  email: string;
  password: string;
}

export interface SignUpResult {
  user: AppUser | null;
  requiresEmailConfirmation: boolean;
  email: string;
}

export type PasswordResetTicket =
  | { delivery: 'email'; email: string }
  | { delivery: 'local'; email: string; token: string };

export interface CompletePasswordResetInput {
  password: string;
  email?: string;
  token?: string;
}

export interface UpdateProfileInput {
  displayName: string;
}

export type Unsubscribe = () => void;

/**
 * Identity port. Supabase Auth implements this in production; the local demo
 * gateway implements the same behavior for single-browser evaluation.
 */
export interface AuthGateway {
  readonly mode: 'supabase' | 'mock';
  getCurrentUser(): Promise<AppUser | null>;
  onAuthStateChange(callback: (user: AppUser | null) => void): Unsubscribe;
  signIn(input: SignInInput): Promise<AppUser>;
  signUp(input: SignUpInput): Promise<SignUpResult>;
  signOut(): Promise<void>;
  requestPasswordReset(email: string): Promise<PasswordResetTicket>;
  completePasswordReset(input: CompletePasswordResetInput): Promise<void>;
  updateProfile(userId: string, input: UpdateProfileInput): Promise<AppUser>;
  /** Available in local demo mode only. */
  signInDemo?(): Promise<AppUser>;
}
