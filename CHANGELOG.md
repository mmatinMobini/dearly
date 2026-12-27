# Changelog

All notable changes to Dearly are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow [Semantic Versioning](https://semver.org/).

## [1.1.0] — 2026-12-27

### Added

- **One-click live demo entry (`/demo`).** `DemoEntryPage` signs into the seeded demo workspace in demo mode (seeding the four sample birthdays on first use), forwards to `/dashboard`, and shows branded loading, error/retry, and "not available on this Supabase deployment" states.
- **Live demo call-to-actions on the landing page** (demo mode only): "Try the live demo" hero button, a "Live demo" link in the header and footer, and a final-CTA link under the sign-up buttons.
- **Optional Supabase configuration for the Pages build.** `.github/workflows/deploy.yml` reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from repository Variables; when unset the deployment stays in demo mode.
- New tests: Playwright journey for landing → `/demo` → dashboard, and a component test for the non-demo `/demo` fallback.
- README "Live demo" section, `/demo` route documentation, and live-demo notes in the self-hosting guide.

## [1.0.3] — 2026-12-27

### Fixed

- **Sub-path hosting on GitHub Pages project sites.** The app is now base-path aware (`src/shared/lib/paths.ts`):
  - React Router is created with `basename` derived from `import.meta.env.BASE_URL`, so routes resolve under `/dearly/...` instead of falling through to the 404 page.
  - Share links (`buildShareUrl`), "Open the celebration" / "Live page" anchors, the error boundary's reload button, and Supabase sign-up / password-reset redirect URLs include the deployment base path.
  - Added unit tests for the path helpers (`src/test/shared/paths.test.ts`).

## [1.0.2] — 2026-12-27

### Fixed

- Direct links to client-side routes (for example `/b/:shareToken` and dashboard pages) now work on GitHub Pages. `public/404.html` stores the requested path and bounces to the app root, where `index.html` restores it before React Router mounts.

### Documentation

- Documented the GitHub Pages SPA fallback and base-path configuration in `README.md`.

## [1.0.1] — 2026-12-27

### Fixed

- `vite.config.ts` reads `VITE_BASE_PATH` from `process.env` instead of `import.meta.env`, which is undefined when Vitest loads the config in Node on CI.

## [1.0.0] — 2026-12-27

### Added

- Initial release of Dearly — Birthday Experience Creator.
- Creator auth (sign in, sign up, password recovery, demo workspace) with Supabase and a browser-local demo backend behind one adapter boundary.
- Dashboard (overview, birthdays, calendar, media library, settings), 9-step birthday wizard, and a full studio editor with live preview, content/design/media/details panels, and serialized autosave.
- Public `/b/:shareToken` experience: intro, opening note, gift envelope, cake with candles and confetti, gallery with lightbox, voice message, background music (no autoplay), letter, and closing with replay.
- Supabase schema, owner-only RLS, private storage bucket, published-only public RPC, and function hardening migrations.
- Vitest unit/component suite and Playwright end-to-end journeys.
- GitHub Actions CI, GitHub Pages deployment workflow, and semantic-release style versioning via `npm version`.
