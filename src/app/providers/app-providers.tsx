import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { Toaster } from 'sonner';
import { AuthProvider } from '@/app/providers/auth-provider';
import { AppErrorBoundary } from '@/app/providers/error-boundary';
import { ThemeSync } from '@/features/themes/components/mode-toggle';
import { isAppError } from '@/shared/lib/errors';
import { TooltipProvider } from '@/shared/ui/tooltip';

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => {
          if (isAppError(error)) {
            if (['NOT_FOUND', 'FORBIDDEN', 'UNAUTHENTICATED', 'VALIDATION'].includes(error.code)) return false;
          }
          return failureCount < 2;
        },
      },
      mutations: {
        retry: false,
      },
    },
  });
}

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createQueryClient);

  return (
    <AppErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <TooltipProvider delayDuration={300} skipDelayDuration={150}>
            <ThemeSync />
            {children}
            <Toaster
              position="bottom-right"
              closeButton
              toastOptions={{ className: 'dearly-toast', duration: 4200 }}
            />
          </TooltipProvider>
        </AuthProvider>
      </QueryClientProvider>
    </AppErrorBoundary>
  );
}
