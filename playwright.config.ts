import { defineConfig, devices } from '@playwright/test';

// Use a dedicated port: 5173 is Vite's default and may already be serving a
// different project on a developer machine, which Playwright would silently
// reuse if it answered on the same URL.
const PORT = Number(process.env.PLAYWRIGHT_PORT ?? 5273);
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? `http://localhost:${PORT}`;

/**
 * End-to-end tests run against the production build served by `vite preview`
 * in demo mode (webServer below; no Supabase credentials required). The demo
 * backend keeps everything in the browser, so every Playwright browser context
 * gets an isolated workspace. Set PLAYWRIGHT_BASE_URL to test an already
 * running deployment instead (the managed webServer is then skipped).
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['list']],
  timeout: 90_000,
  // The first demo sign-in hashes a password and seeds four sample pages with
  // generated media in the browser, which can take several seconds under load.
  expect: { timeout: 15_000 },
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      // Defaults to Playwright's bundled Chromium. Set PLAYWRIGHT_CHANNEL=chrome
      // (or msedge) to reuse a browser already installed on the machine.
      use: {
        ...devices['Desktop Chrome'],
        ...(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {}),
      },
    },
  ],
  // Build the production bundle and serve it with `vite preview`. This avoids
  // Vite's cold-start dependency optimization (which can reload pages mid-test)
  // and exercises the same bundle that ships. Empty Supabase vars force the
  // local demo backend even if a developer has credentials in `.env.local`.
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
        url: baseURL,
        reuseExistingServer: false,
        timeout: 180_000,
        env: {
          VITE_SUPABASE_URL: '',
          VITE_SUPABASE_ANON_KEY: '',
        },
      },
});
