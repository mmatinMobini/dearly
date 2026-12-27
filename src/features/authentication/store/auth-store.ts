import { create } from 'zustand';
import { getServices } from '@/infrastructure';
import type { AppUser } from '@/infrastructure/contracts/auth-gateway';

export type AuthStatus = 'initializing' | 'authenticated' | 'unauthenticated';

interface AuthState {
  user: AppUser | null;
  status: AuthStatus;
  setUser: (user: AppUser | null) => void;
  reset: () => void;
}

export const useAuthStore = create<AuthState>()((set) => ({
  user: null,
  status: 'initializing',
  setUser: (user) => set({ user, status: user ? 'authenticated' : 'unauthenticated' }),
  reset: () => set({ user: null, status: 'initializing' }),
}));

let initPromise: Promise<void> | null = null;

/**
 * Hydrate the auth snapshot once and subscribe to downstream auth changes.
 * Safe to call multiple times (React StrictMode, route guards, tests).
 */
export function initializeAuth(): Promise<void> {
  if (initPromise) return initPromise;
  const { auth } = getServices();
  initPromise = (async () => {
    try {
      const user = await auth.getCurrentUser();
      useAuthStore.getState().setUser(user);
    } catch {
      useAuthStore.getState().setUser(null);
    } finally {
      auth.onAuthStateChange((user) => {
        const current = useAuthStore.getState();
        // Avoid clobbering a just-fetched user with a redundant identical snapshot.
        if (current.user?.id === user?.id && current.status !== 'initializing') return;
        current.setUser(user);
      });
    }
  })();
  return initPromise;
}

/** Test helper: clears the memoized initializer so a fresh gateway can hydrate the store. */
export function resetAuthInitializationForTests(): void {
  initPromise = null;
  useAuthStore.getState().reset();
}
