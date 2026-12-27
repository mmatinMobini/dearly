import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/features/authentication/store/auth-store';
import { getServices } from '@/infrastructure';
import type {
  CompletePasswordResetInput,
  SignInInput,
  SignUpInput,
  SignUpResult,
  UpdateProfileInput,
} from '@/infrastructure/contracts/auth-gateway';
import type { AppUser } from '@/infrastructure/contracts/auth-gateway';

export function useAuth() {
  const user = useAuthStore((state) => state.user);
  const status = useAuthStore((state) => state.status);
  return {
    user,
    status,
    isAuthenticated: status === 'authenticated' && user !== null,
    isInitializing: status === 'initializing',
  };
}

export function useCurrentUser(): AppUser {
  const user = useAuthStore((state) => state.user);
  if (!user) throw new Error('useCurrentUser must only be used inside authenticated routes.');
  return user;
}

export function useSignIn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SignInInput) => getServices().auth.signIn(input),
    onSuccess: (user) => {
      queryClient.clear();
      useAuthStore.getState().setUser(user);
    },
  });
}

export function useSignUp() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SignUpInput): Promise<SignUpResult> => getServices().auth.signUp(input),
    onSuccess: (result) => {
      if (result.user) {
        queryClient.clear();
        useAuthStore.getState().setUser(result.user);
      }
    },
  });
}

export function useSignOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => getServices().auth.signOut(),
    onSuccess: () => {
      queryClient.clear();
      useAuthStore.getState().setUser(null);
    },
  });
}

export function useRequestPasswordReset() {
  return useMutation({
    mutationFn: (email: string) => getServices().auth.requestPasswordReset(email),
  });
}

export function useCompletePasswordReset() {
  return useMutation({
    mutationFn: (input: CompletePasswordResetInput) => getServices().auth.completePasswordReset(input),
  });
}

export function useUpdateProfile() {
  return useMutation({
    mutationFn: ({ userId, input }: { userId: string; input: UpdateProfileInput }) =>
      getServices().auth.updateProfile(userId, input),
    onSuccess: (user) => {
      useAuthStore.getState().setUser(user);
    },
  });
}

export function useSignInDemo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const gateway = getServices().auth;
      if (!gateway.signInDemo) {
        throw new Error('Demo sign-in is only available in local demo mode.');
      }
      return gateway.signInDemo();
    },
    onSuccess: (user) => {
      queryClient.clear();
      useAuthStore.getState().setUser(user);
    },
  });
}
