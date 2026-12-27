import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { UI_THEME_STORAGE_KEY } from '@/shared/constants/app';

export type UiMode = 'light' | 'dark' | 'system';

interface UiThemeState {
  mode: UiMode;
  setMode: (mode: UiMode) => void;
}

export const useUiThemeStore = create<UiThemeState>()(
  persist(
    (set) => ({
      mode: 'system',
      setMode: (mode) => set({ mode }),
    }),
    { name: UI_THEME_STORAGE_KEY },
  ),
);

export function resolveIsDark(mode: UiMode): boolean {
  if (mode === 'dark') return true;
  if (mode === 'light') return false;
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function applyUiMode(mode: UiMode): void {
  if (typeof document === 'undefined') return;
  const dark = resolveIsDark(mode);
  document.documentElement.classList.toggle('dark', dark);
  document.documentElement.dataset['theme'] = dark ? 'dark' : 'light';
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) themeMeta.setAttribute('content', dark ? '#14110e' : '#f7f2ea');
}
