import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import DemoEntryPage from '@/features/authentication/pages/demo-entry-page';

vi.mock('@/infrastructure', () => ({
  isDemoMode: false,
  getServices: () => {
    throw new Error('The demo entry page must not call services when Supabase is configured.');
  },
}));

describe('DemoEntryPage without a demo backend', () => {
  it('explains that the live demo is unavailable and links to sign up and sign in', () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/demo']}>
          <DemoEntryPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(screen.getByRole('heading', { name: 'The live demo isn’t switched on here.' })).toBeTruthy();
    expect(screen.getByRole('link', { name: /create an account/i }).getAttribute('href')).toBe(
      '/auth/sign-up',
    );
    expect(screen.getByRole('link', { name: 'Sign in instead' }).getAttribute('href')).toBe(
      '/auth/sign-in',
    );
  });
});
