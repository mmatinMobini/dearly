import { DEMO_EMAIL, DEMO_PASSWORD, LOCAL_RESET_KEY, LOCAL_SESSION_KEY } from '@/shared/constants/app';
import { AppError } from '@/shared/lib/errors';
import { createId } from '@/shared/lib/id';
import { generateShareToken } from '@/shared/utils/share-token';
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
import { hashPassword, verifyPassword } from './crypto';
import { mutateDb, readDb, writeDb, type LocalAccount } from './db';
import type { MockMediaStorage } from './mock-storage';
import { seedDemoWorkspace } from './seed';

interface LocalSession {
  userId: string;
}

interface ResetToken {
  email: string;
  token: string;
  expiresAt: number;
}

const RESET_TTL_MS = 15 * 60 * 1000;

function toAppUser(account: LocalAccount): AppUser {
  return {
    id: account.id,
    email: account.email,
    displayName: account.displayName,
    avatarUrl: null,
    plan: 'free',
    createdAt: account.createdAt,
  };
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function readSession(): LocalSession | null {
  try {
    const raw = localStorage.getItem(LOCAL_SESSION_KEY);
    return raw ? (JSON.parse(raw) as LocalSession) : null;
  } catch {
    return null;
  }
}

function writeSession(session: LocalSession | null): void {
  if (session) localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(session));
  else localStorage.removeItem(LOCAL_SESSION_KEY);
}

function readResets(): ResetToken[] {
  try {
    const raw = localStorage.getItem(LOCAL_RESET_KEY);
    return raw ? (JSON.parse(raw) as ResetToken[]) : [];
  } catch {
    return [];
  }
}

function writeResets(tokens: ResetToken[]): void {
  localStorage.setItem(LOCAL_RESET_KEY, JSON.stringify(tokens));
}

/**
 * Local-demo identity gateway. Credentials stay in this browser profile; this is
 * NOT a production identity boundary and the UI labels the mode accordingly.
 */
export class MockAuthGateway implements AuthGateway {
  readonly mode = 'mock' as const;
  private readonly listeners = new Set<(user: AppUser | null) => void>();

  constructor(private readonly storage: MockMediaStorage) {}

  private notify(user: AppUser | null): void {
    for (const listener of this.listeners) listener(user);
  }

  private currentAccount(): LocalAccount | null {
    const session = readSession();
    if (!session) return null;
    const account = readDb().accounts.find((item) => item.id === session.userId);
    if (!account) {
      writeSession(null);
      return null;
    }
    return account;
  }

  async getCurrentUser(): Promise<AppUser | null> {
    const account = this.currentAccount();
    return account ? toAppUser(account) : null;
  }

  onAuthStateChange(callback: (user: AppUser | null) => void): Unsubscribe {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }

  async signIn(input: SignInInput): Promise<AppUser> {
    const email = normalizeEmail(input.email);
    const account = readDb().accounts.find((item) => item.email === email);
    if (!account) {
      throw new AppError('INVALID_CREDENTIALS', 'That email and password don’t match our records.');
    }
    const valid = await verifyPassword(input.password, account.passwordSalt, account.passwordHash);
    if (!valid) {
      throw new AppError('INVALID_CREDENTIALS', 'That email and password don’t match our records.');
    }
    writeSession({ userId: account.id });
    const user = toAppUser(account);
    this.notify(user);
    return user;
  }

  async signUp(input: SignUpInput): Promise<SignUpResult> {
    const email = normalizeEmail(input.email);
    const db = readDb();
    if (db.accounts.some((account) => account.email === email)) {
      throw new AppError('EMAIL_IN_USE', 'An account with this email already exists. Try signing in.');
    }
    const { hash, salt } = await hashPassword(input.password);
    const account: LocalAccount = {
      id: createId(),
      email,
      displayName: input.displayName.trim(),
      passwordHash: hash,
      passwordSalt: salt,
      createdAt: new Date().toISOString(),
    };
    db.accounts.push(account);
    writeDb(db);
    writeSession({ userId: account.id });
    const user = toAppUser(account);
    this.notify(user);
    return { user, requiresEmailConfirmation: false, email };
  }

  async signOut(): Promise<void> {
    writeSession(null);
    this.notify(null);
  }

  async requestPasswordReset(emailInput: string): Promise<PasswordResetTicket> {
    const email = normalizeEmail(emailInput);
    const account = readDb().accounts.find((item) => item.email === email);
    if (!account) {
      throw new AppError('NOT_FOUND', 'No local account uses that email address.');
    }
    const token = generateShareToken();
    const resets = readResets().filter((item) => item.email !== email);
    resets.push({ email, token, expiresAt: Date.now() + RESET_TTL_MS });
    writeResets(resets);
    return { delivery: 'local', email, token };
  }

  async completePasswordReset(input: CompletePasswordResetInput): Promise<void> {
    const email = input.email ? normalizeEmail(input.email) : '';
    const resets = readResets();
    const ticket = resets.find(
      (item) => item.email === email && item.token === input.token && item.expiresAt > Date.now(),
    );
    if (!ticket) {
      throw new AppError(
        'VALIDATION',
        'This reset link is invalid or has expired. Request a new one and try again.',
      );
    }
    const { hash, salt } = await hashPassword(input.password);
    mutateDb((db) => {
      const account = db.accounts.find((item) => item.email === email);
      if (!account) throw new AppError('NOT_FOUND', 'No local account uses that email address.');
      account.passwordHash = hash;
      account.passwordSalt = salt;
    });
    writeResets(resets.filter((item) => item.email !== email));
  }

  async updateProfile(userId: string, input: UpdateProfileInput): Promise<AppUser> {
    const updated = mutateDb((db) => {
      const account = db.accounts.find((item) => item.id === userId);
      if (!account) throw new AppError('NOT_FOUND', 'We couldn’t find your profile.');
      account.displayName = input.displayName.trim();
      return account;
    });
    const user = toAppUser(updated);
    if (readSession()?.userId === userId) this.notify(user);
    return user;
  }

  /** Local-only convenience: enter a pre-populated workspace for evaluation. */
  async signInDemo(): Promise<AppUser> {
    let db = readDb();
    let account = db.accounts.find((item) => item.email === DEMO_EMAIL);
    if (!account) {
      const { hash, salt } = await hashPassword(DEMO_PASSWORD);
      account = {
        id: createId(),
        email: DEMO_EMAIL,
        displayName: 'Maya Chen',
        passwordHash: hash,
        passwordSalt: salt,
        createdAt: new Date().toISOString(),
      };
      db.accounts.push(account);
      writeDb(db);
    }
    await seedDemoWorkspace(account.id, this.storage);
    writeSession({ userId: account.id });
    db = readDb();
    const fresh = db.accounts.find((item) => item.id === account.id) ?? account;
    const user = toAppUser(fresh);
    this.notify(user);
    return user;
  }
}
