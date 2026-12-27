import { useEffect } from 'react';
import { initializeAuth } from '@/features/authentication/store/auth-store';

/** Hydrates the auth store and keeps it subscribed to the active gateway. */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    void initializeAuth();
  }, []);
  return <>{children}</>;
}
