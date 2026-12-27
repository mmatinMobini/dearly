# Dearly — Birthday Experience Creator

Dearly is a production-oriented React application for building and sharing personal digital birthday experiences. A creator signs in, plans a birthday in a guided nine-step wizard, polishes it in a live-preview studio, and publishes it to an unguessable link at `/b/:shareToken`. The recipient opens that link without an account and moves through a choreographed experience: an intro cover, a personal opening, an interactive envelope, a cake with candles to blow out, a photo gallery, a voice message, background music, a letter, and a closing moment.

No AI features, no AI keys, no tracking. Everything runs in the browser against either **Supabase** (Auth + Postgres with RLS + Storage) or a built-in **local demo backend** that stores data in this browser only.

---

## Live demo

**Try it now:** **[mmatinmobini.github.io/dearly](https://mmatinmobini.github.io/dearly/)** — click **Try the live demo** (or open [`/demo`](https://mmatinmobini.github.io/dearly/demo)) to step straight into a seeded workspace. No account, install, or setup is needed.

The GitHub Pages deployment is built without Supabase credentials, so it runs in the built-in **local demo mode**: four sample birthdays — with generated photos, voice notes, and music — are created inside your browser and saved to that browser only (localStorage + IndexedDB). Publish a page in the demo and its share link opens in the same browser. To connect the hosted site to a real Supabase project instead, add two repository Variables and re-run the deploy — see [Self-hosting on GitHub](#self-hosting-on-github-github-pages).

---

## Table of contents

- [Live demo](#live-demo)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Quick start (local demo mode)](#quick-start-local-demo-mode)
- [Connecting Supabase](#connecting-supabase)
- [Environment variables](#environment-variables)
- [Scripts](#scripts)
- [Testing](#testing)
- [Routes](#routes)
- [Project structure](#project-structure)
- [Data, persistence, and security model](#data-persistence-and-security-model)
- [Deployment](#deployment)
- [Demo-mode limitations](#demo-mode-limitations)
- [Documentation](#documentation)
- [Troubleshooting](#troubleshooting)

---

## Features

### Creator workspace

- **Authentication** — sign in, sign up, forgot password, and reset password with React Hook Form + Zod validation. Route guards preserve the intended destination (`?redirect=`), and sign-out clears cached workspace data. In Supabase mode, sign-up handles the email-confirmation state; in demo mode, password reset is completed in-app with a local one-time token.
- **Overview dashboard** — greeting, workspace stats, upcoming birthdays with countdowns, a projects grid, and recent activity. Loading, empty, and error states are all covered.
- **Birthdays** — all pages with URL-driven status tabs (All / Drafts / Published / Archived) and update-recency ordering, plus card actions: open studio, preview, publish (with confirmation) / unpublish, archive / restore, duplicate, and delete (with confirmation). Published cards show the private share link with copy and open controls.
- **Birthday calendar** — month grid plus grouped upcoming list (Today, This week, This month, Further ahead) driven by the creator's birthday dates.
- **Media library** — every uploaded image and audio file across pages, with text search, type filters (All / Photos / Audio), inline image thumbnails and audio preview players, delete-with-reference-cleanup, and a link to open the owning page in the studio.

### Nine-step wizard (`/dashboard/birthdays/new`)

1. Recipient & title (creates the draft)
2. Relationship, birthday date, and details
3. Theme (presets + live preview card)
4. Photos (drag-and-drop, multi-file queue, reorder, captions, remove)
5. Voice message (upload or record in-browser with `MediaRecorder`, with playback)
6. Background music (upload, title, volume)
7. Opening note & letter (live previews)
8. Full preview (embedded real public experience)
9. Publish checklist, publish, and share

Progress is saved as you go, completed steps are editable, and the wizard can hand off to the studio at any point.

### Studio editor (`/dashboard/birthdays/:id/edit`)

- Zustand working copy with a revision counter and **debounced autosave** (900 ms). The save indicator shows Unsaved changes / Saving / All changes saved / Not saved with retry; unsaved work is kept on failure and flushed before publish or navigation to preview.
- Four panels: **Content** (page details, opening, gift, cake, gallery, voice, letter, closing, visibility/order), **Design** (theme presets, colours, background, typography, corners, motion), **Media** (gallery uploads, captions, voice, music, volume), **Details** (metadata, share link, publish state).
- Live preview pane using the same `PublicExperience` renderer as the public page, with desktop/phone framing on large screens. The editor panel can be collapsed to give the preview more room; on smaller screens the full-page Preview route (`/dashboard/birthdays/:id/preview`) is the preview surface.
- Publish/unpublish with readiness checks ("Almost ready to publish" dialog lists what is missing) and a success dialog with the share link.
- Durable state rules: the store hydrates only when the route's page id changes, the detail query cache is mirrored from the store, and publish/unpublish refresh the store without discarding newer local edits.

### Public experience (`/b/:shareToken`)

- Cover screen ("Open your surprise") → personal opening → interactive envelope → cake with candles → confetti → gallery with keyboard-accessible lightbox → voice message player → letter → closing with replay.
- **Audio never autoplays.** Background music starts only from an explicit tap on the music dock, pauses duck while the voice note plays, and exposes play/pause/retry states. The voice player has play/pause/replay/scrub and ignores harmless `AbortError` races when pausing before playback starts.
- Theme-driven via CSS variables (`--exp-*`) and `data-*` attributes for background, heading font, body font, corners, and motion.
- Reduced-motion aware: reveal animations, confetti, and decorative motion are disabled or reduced when the user prefers reduced motion.
- Mobile-first layout, touch targets, focus management, live regions, and `noindex` for shared links.
- Unknown, malformed, unpublished, archived, and deleted links all resolve to the same neutral "This celebration isn't available." screen — no owner data leaks.

### Themes and design system

- Three bundled variable fonts (Fraunces, Manrope, Caveat) served locally — no external font requests.
- Warm editorial design: ivory paper, espresso ink, terracotta primary, sage and gold accents, with light/dark dashboard themes persisted in `localStorage` (`dearly-ui-theme`) and applied before first paint.
- Radix-based primitives (Dialog, Dropdown Menu, Tabs, Tooltip, Switch, Label, Slot) wrapped in `src/shared/ui`, with a `Field` component that injects ids and ARIA attributes into the first form control while leaving siblings (such as `<datalist>`) untouched.

---

## Tech stack

| Concern | Choice |
|---|---|
| UI | React 19, React Router 7 (`createBrowserRouter`), strict TypeScript |
| Build | Vite 6, Tailwind CSS v4 (`@tailwindcss/vite`) |
| Server state | TanStack Query 5 |
| Client state | Zustand 5 (auth, editor working copy, UI theme) |
| Forms & validation | React Hook Form 7, Zod 3, `@hookform/resolvers` |
| UI primitives | Radix UI, Lucide icons, Sonner toasts |
| Motion | Motion (Framer Motion), `canvas-confetti` (lazy-loaded) |
| Media | Client-side image optimization (canvas), `MediaRecorder` voice notes |
| Backend | Supabase Auth / Postgres / Storage behind adapter ports; local demo backend otherwise |
| Unit & component tests | Vitest, React Testing Library, user-event, jsdom |
| End-to-end tests | Playwright |
| Dates | date-fns |

---

## Quick start (local demo mode)

**Prerequisites:** Node.js 20 or newer (built and tested on Node 24) and npm.

```bash
npm install
npm run dev
```

Open the URL Vite prints (by default <http://localhost:5173>).

With no environment file, Dearly starts in **local demo mode**:

- The UI is labelled as demo mode (a banner/badge appears in auth and dashboard surfaces).
- Click **Explore the demo workspace** on the sign-in page to enter a seeded workspace with four sample pages: *Maya's Golden Hour* (published, with generated photos, voice note, and background music), *Noah Turns Thirty* (draft), *Mom's Garden Party* (published, birthday today), and *Theo's Peach Soda Summer* (archived).
- Or sign in with the demo account: `demo@dearly.app` / `dearly-demo`.
- Signing up creates a brand-new, empty workspace in this browser.

Demo data lives entirely in this browser: metadata in `localStorage` (`dearly.local.db.v1`, `dearly.local.session.v1`) and media blobs in IndexedDB (`dearly-local-media`). To reset, sign out and clear site data (or delete those keys/database in DevTools → Application).

> The demo backend exists for evaluation and automated tests. It is **not** production infrastructure — see [Demo-mode limitations](#demo-mode-limitations).

---

## Connecting Supabase

1. **Create a project** in the [Supabase dashboard](https://supabase.com/dashboard).
2. **Apply the migrations** in order. Either use the Supabase CLI from the repository root:

   ```bash
   supabase link --project-ref <your-project-ref>
   supabase db push
   ```

   …or open **SQL Editor** and run each file in order:

   - `supabase/migrations/202612270001_initial_schema.sql` — tables, constraints, indexes, triggers, profile creation on sign-up
   - `supabase/migrations/202612270002_rls_policies.sql` — owner-only RLS policies and grants
   - `supabase/migrations/202612270003_storage_and_public_rpc.sql` — private `birthday-media` bucket, storage policies, `is_published_media`, `get_public_birthday`
   - `supabase/migrations/202612270004_harden_functions.sql` — revokes trigger-function execute from public roles

3. **Configure Auth URLs** in Supabase → Authentication → URL Configuration:
   - Site URL: your app origin (for example `https://dearly.example.com`, or `http://localhost:5173` for local use).
   - Redirect URLs: add `<origin><base>/auth/reset-password` (and `<origin><base>/auth/sign-in` if you want the default fallback), where `<base>` is `/` for a root deployment or `/<repo>/` on a GitHub Pages project site (for example `https://<user>.github.io/dearly/auth/reset-password`). The app builds these URLs with the deployment base path automatically.
   - Email confirmation is optional. If "Confirm email" is enabled, sign-up shows a "check your inbox" state and the user signs in after confirming.

4. **Create `.env.local`** from `.env.example` and fill in your project URL and **anon/publishable** key:

   ```bash
   VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
   VITE_SUPABASE_ANON_KEY=<your-anon-or-publishable-key>
   ```

5. Restart `npm run dev` (Vite reads env files at startup). Once both values are present and the URL starts with `http`, Dearly switches to Supabase mode: the demo labels and the demo button disappear.

> **Never** put a Supabase `service_role` or secret key in a `VITE_*` variable. Those variables are embedded in the browser bundle. Only the anon/publishable key belongs in the browser; RLS and storage policies are what protect the data.

### RLS and storage verification checklist

Run these in the Supabase SQL Editor after applying migrations (or adapt them for a scratch project with test users).

```sql
-- 1. RLS is enabled on every application table (expect rowsecurity = true for all).
select relname, relrowsecurity
from pg_class
join pg_namespace on pg_namespace.oid = pg_class.relnamespace
where nspname = 'public'
  and relname in ('profiles', 'birthday_pages', 'birthday_sections', 'media_assets', 'activity_events')
order by relname;

-- 2. No table-level privilege is granted to anon (expect zero rows).
select table_name, privilege_type
from information_schema.role_table_grants
where grantee = 'anon'
  and table_schema = 'public'
  and table_name in ('profiles', 'birthday_pages', 'birthday_sections', 'media_assets', 'activity_events');

-- 3. The media bucket is private.
select id, public, file_size_limit, allowed_mime_types
from storage.buckets
where id = 'birthday-media';

-- 4. Public RPC only returns rows for published pages (run with an anon key over HTTP:
--    POST /rest/v1/rpc/get_public_birthday  { "p_token": "<token>" }).
--    A draft or archived page's token must return null.

-- 5. Storage isolation: as an authenticated user, a client using user A's session
--    cannot read/write objects under user B's uid folder (storage.objects policies
--    check (storage.foldername(name))[1] = auth.uid()::text).
```

What the policies enforce, in short:

- Every application table is owner-only through RLS (`owner_id = auth.uid()` or `owns_birthday_page(page_id)`). There are no anonymous table policies and no table grants to `anon`.
- Public visitors read a published page only through the `SECURITY DEFINER` RPC `get_public_birthday(p_token)`, which requires a 24-character base64url token and `status = 'published'`, and strips `owner_id`.
- `birthday-media` is a private bucket (25 MiB object limit, MIME allow-list). Owners can read/write only under `{their uid}/...`. Signed URLs for non-owners are allowed only for objects whose media row belongs to a published page.

See [`docs/DATA_MODEL.md`](docs/DATA_MODEL.md) for the complete schema, policy definitions, and RPC body.

---

## Environment variables

Copy `.env.example` → `.env.local` and adjust. Vite exposes only variables prefixed with `VITE_`.

| Variable | Required | Description |
|---|---|---|
| `VITE_SUPABASE_URL` | For Supabase mode | Project URL (`https://<ref>.supabase.co`). Leave empty together with the key to use local demo mode. |
| `VITE_SUPABASE_ANON_KEY` | For Supabase mode | Anon / publishable key. Never a service-role key. |

Backend selection is implemented in `src/shared/lib/env.ts`: Supabase is used only when **both** values are non-empty and the URL starts with `http`; otherwise the local demo backend is used.

---

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the Vite dev server. |
| `npm run build` | Type-check (`tsc --noEmit`) and build the production bundle into `dist/`. |
| `npm run preview` | Serve the production build locally. |
| `npm run typecheck` | TypeScript only (`tsc --noEmit`). |
| `npm run lint` | ESLint over the repository. |
| `npm test` | Run the Vitest unit/component suite once. |
| `npm run test:watch` | Vitest in watch mode. |
| `npm run test:e2e` | Run the Playwright end-to-end suite. |

---

## Testing

### Unit and component tests (Vitest)

```bash
npm test          # single run
npm run test:watch
```

The suite runs in jsdom with `src/test/setup.ts` registering jest-dom and mocking `matchMedia`, `ResizeObserver`, `HTMLMediaElement.play/pause/load`, and object URLs. It covers:

- **Shared utilities** — dates/countdowns, colours and contrast helpers, file validation, share tokens, `Field` behaviour.
- **Themes** — presets, CSS variable resolution, normalisation, contrast.
- **Birthdays** — schemas, defaults, section helpers, page helpers, share URLs, media resolution.
- **Authentication** — Zod schemas (sign-in, sign-up, password rules, reset).
- **Infrastructure** — Supabase mappers and the mock backend contract parity (database CRUD, status transitions, media reference cleanup, public token rules).
- **Public experience** — intro/gift/cake/gallery/voice/letter/closing interactions, keyboard lightbox, no-autoplay guarantee, music/voice playback, reduced motion, and the `AbortError` playback race.
- **Editor and calendar** — `useEditorStore` hydration, editing/media/save-lifecycle/`applyServerPage` behaviour, draft and publish validation, birthday schemas, and calendar grouping/countdowns.

Tests never call Supabase; unit/component and E2E tests run against the deterministic local demo backend.

### End-to-end tests (Playwright)

`playwright.config.ts` builds the app and serves it with `vite preview` on **port 5273** with `--strictPort` and `reuseExistingServer: false`, forcing empty Supabase env vars so the tests run in demo mode. (The port is deliberately not 5173 so another local dev server cannot be picked up accidentally.) The webServer command is `npm run build && npm run preview -- --port ${PORT} --strictPort`, with a 180 s startup timeout; tests have a 90 s timeout and 15 s expect timeout because the first demo sign-in hashes a password and seeds four sample pages with generated media in the browser.

The suite (`e2e/dearly.spec.ts`) covers:

1. **Studio journey** — open the demo workspace, edit a draft, autosave, reload persistence, open Preview, publish through the readiness/success dialogs, open the live page, walk the public sections, unpublish, and confirm the public link becomes unavailable.
2. **Public audio behaviour** — a published demo page with real generated media never autoplays audio; music and voice can be played, paused, and replayed; replay returns to the cover and tears down the music dock.
3. **Studio media** — upload a photo into a draft's gallery, save a caption, verify persistence in the demo database, reload, and confirm the image and caption survive with "All changes saved".
4. **Wizard** — create a birthday, move through steps, jump back via the step rail, and see the new draft in the Birthdays list.
5. **Accounts and errors** — failed sign-in messaging, sign-up validation (password mismatch), successful sign-up into an empty workspace with reload persistence, unavailable public links, and the branded 404 route.
6. **Live demo entry** — the landing page's "Try the live demo" call-to-action opens `/demo`, shows the setup state, signs into the demo account, forwards to `/dashboard`, and shows the "Local demo" badge.

**Browser requirement.** By default Playwright uses its bundled Chromium, which you install once with:

```bash
npx playwright install chromium
npm run test:e2e
```

If you already have Google Chrome installed, you can use it instead without downloading anything:

```bash
# PowerShell
$env:PLAYWRIGHT_CHANNEL = "chrome"; npm run test:e2e
```

```bash
# bash / zsh
PLAYWRIGHT_CHANNEL=chrome npm run test:e2e
```

Or use Edge with `PLAYWRIGHT_CHANNEL=msedge`. Set `PLAYWRIGHT_PORT` to change the preview port (default 5273) or `PLAYWRIGHT_BASE_URL` to run against an already-running deployment (the managed build/preview server is then skipped). The full run takes roughly 2–6 minutes because it rebuilds the app and exercises real browser flows. Artifacts on failure are written to `test-results/` and `playwright-report/` (ignored by git).

---

## Routes

| Path | Access | Description |
|---|---|---|
| `/` | Public | Marketing landing page. |
| `/auth/sign-in`, `/auth/sign-up`, `/auth/forgot-password`, `/auth/reset-password` | Guests | Authentication screens (authenticated users are redirected). |
| `/dashboard` | Creator | Overview. |
| `/dashboard/birthdays` | Creator | All birthday pages, status filter. |
| `/dashboard/calendar` | Creator | Birthday calendar and upcoming list. |
| `/dashboard/library` | Creator | Media library. |
| `/dashboard/settings` | Creator | Profile, appearance, backend mode. |
| `/dashboard/birthdays/new` | Creator | Start the nine-step wizard. |
| `/dashboard/birthdays/:id/wizard` | Creator | Resume the wizard for a draft. |
| `/dashboard/birthdays/:id/edit` | Creator | Studio editor. |
| `/dashboard/birthdays/:id/preview` | Creator | Full-page preview with "Back to studio"; reads live store state when available. |
| `/demo` | Public | One-click live demo entry: signs into the seeded demo workspace in demo mode (seeding on first use), or explains that a Supabase-connected deployment has no demo workspace. |
| `/b/:shareToken` | Public | Published birthday experience. |
| `*` | Public | Branded "We couldn't find that page." screen. |

All creator routes are protected. Route-level errors render `RouteErrorScreen` ("Something went sideways").

---

## Project structure

```text
dearly/
├── docs/                              # Architecture, data model, flows, roadmap, ADR
├── e2e/dearly.spec.ts                 # Playwright journeys
├── public/favicon.svg
├── src/
│   ├── app/                           # Composition root
│   │   ├── layouts/                   # RootLayout, AuthLayout, DashboardLayout
│   │   ├── pages/                     # NotFoundPage
│   │   ├── providers/                 # AppProviders, AuthProvider, ErrorBoundary
│   │   └── router/                    # createBrowserRouter routes, guards, redirect, fallbacks
│   ├── features/
│   │   ├── authentication/            # schemas, store, api/use-auth, components, pages
│   │   ├── dashboard/                 # overview, birthdays list, settings pages
│   │   ├── birthdays/                 # domain model, schemas, utils, api hooks, status/share/card components
│   │   ├── birthday-editor/           # wizard (9 steps), studio panels, editor store, autosave, preview page
│   │   ├── public-experience/         # PublicExperience, section renderers, audio player, lightbox, public page
│   │   ├── media-library/             # library hook + page
│   │   ├── birthday-calendar/         # calendar model + page
│   │   ├── themes/                    # presets, resolver, theme controls, UI theme store
│   │   └── landing/                   # landing page
│   ├── infrastructure/
│   │   ├── contracts/                 # AuthGateway, BirthdayRepository, MediaRepository, MediaStorage, Backend
│   │   ├── mock/                      # localStorage/IndexedDB demo backend + seed content
│   │   ├── supabase/                  # client, auth gateway, repositories, storage, mappers, errors
│   │   ├── services/                  # BirthdayService, MediaService, image optimizer, factory
│   │   └── index.ts                   # backend selection + singleton services
│   ├── shared/                        # ui primitives, components, hooks, lib, utils, constants
│   ├── styles/                        # tokens.css, globals.css, experience.css
│   ├── test/                          # Vitest setup + suites (mirrors feature layout)
│   ├── App.tsx, main.tsx
├── supabase/
│   ├── config.toml
│   └── migrations/                    # 0001 schema, 0002 RLS, 0003 storage + RPC, 0004 hardening
├── .env.example, .gitignore
├── playwright.config.ts, vite.config.ts, tsconfig.json, eslint.config.js
└── README.md
```

**Dependency rule:** UI → feature hooks (`api/`, feature hooks) → services (`BirthdayService`, `MediaService`) → contracts → adapters (Supabase or mock). No component or feature imports `@supabase/supabase-js` directly; only `src/infrastructure/supabase` does. Only `src/infrastructure/index.ts` chooses the backend.

> `legacy-shop/` is an unrelated pre-existing folder kept untouched; it is not part of the Dearly app.

### How data moves

- **Views** read via TanStack Query hooks keyed in `src/shared/constants/query-keys.ts` (`['birthdays', ownerId, ...]`, `['media-library', ownerId]`, `['public-birthday', token]`).
- **Mutations** go through `getServices()` (`services.birthdays`, `services.media`, `services.auth`) and invalidate the affected keys.
- **Editor autosave** calls `BirthdayService.saveDraft`, which persists page metadata, theme, settings, and sections only. Media rows are created/updated/deleted exclusively through `MediaService` / `MediaRepository`; removing media clears `settings.voiceMediaId` / `settings.musicMediaId` when needed. The public experience is assembled by `BirthdayService.buildPreview` (studio/wizard) or `getPublicExperience` (public route).

---

## Data, persistence, and security model

- **Tables:** `profiles`, `birthday_pages`, `birthday_sections`, `media_assets`, `activity_events`. Page `theme`, `settings`, and section `config` are JSONB validated in the app with Zod; section `type` is constrained to the seven section kinds.
- **Sections:** `opening`, `gift`, `cake`, `gallery`, `voice`, `letter`, `closing` — ordered by `display_order`, each individually toggleable. Gallery photos are `kind = 'image'` assets sorted by their own `order`; voice and music are `kind = 'audio'` assets referenced from `settings.voiceMediaId` / `settings.musicMediaId`.
- **Share tokens:** 18 random bytes encoded as base64url (24 characters, `^[A-Za-z0-9_-]{24}$`), generated when a draft is created and never reused by duplicates.
- **Media pipeline:** client-side validation (type/size) → image optimisation via canvas when needed (resize to ≤ 2000 px, re-encode to WebP/JPEG fallback, 5 MB output cap; GIFs pass through) → upload to `{ownerId}/{pageId}/{assetId}.{ext}` → metadata row → resolved URL. Deleting media removes the object, the row, and any page reference. SQL bucket limits are the backstop.
- **Public access:** only `get_public_birthday(p_token)` for published pages; signed media URLs work only for objects tied to a published page. Drafts, archived pages, and unknown tokens are indistinguishable to the public.
- **No secrets in the client:** only the Supabase anon/publishable key is ever exposed via `VITE_*`.
- **Defence in depth:** RLS on every table, explicit grants, `SECURITY DEFINER` functions with `set search_path`, and revoked execution on trigger-only functions (migration 0004).

Full detail: [`docs/DATA_MODEL.md`](docs/DATA_MODEL.md) and [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

---

## Deployment

Dearly is a static single-page app (`npm run build` → `dist/`). Deploy `dist/` to any static host with **history fallback**, so deep links such as `/b/:shareToken` and `/dashboard/...` load `index.html`.

**Vercel** — framework preset Vite, build command `npm run build`, output `dist`. Add a rewrite for all non-file paths to `/index.html` (Vercel's Vite preset handles SPA fallback; if not, add `{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }` to `vercel.json`).

**Netlify** — build command `npm run build`, publish directory `dist`, and a `_redirects` file in `public/` (or the Netlify UI):

```text
/*    /index.html   200
```

**Any static host** — configure the equivalent SPA fallback.

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the hosting provider's build environment. They are baked in at build time, so a rebuild/redeploy is required to change them. If you deploy under a sub-path (for example GitHub Pages project sites), also set `VITE_BASE_PATH` (e.g. `/dearly/`). Remember to add the production `<origin><base>/auth/reset-password` URL to Supabase Auth redirect URLs.

Before going live:

1. Apply the four migrations to the production Supabase project.
2. Run the RLS/storage checks above against that project.
3. Confirm the deployed build shows no demo-mode labels (they disappear whenever Supabase is configured).
4. Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, and the E2E suite.

---

## Versioning and releases

Dearly follows **semantic versioning** (`MAJOR.MINOR.PATCH`) tracked in `package.json` and as git tags:

- `v1.1.0` — one-click live demo entry at `/demo`, "Try the live demo" call-to-actions on the landing page, and optional Supabase repository Variables in the Pages deploy workflow (current).
- `v1.0.3` — base-path-aware routing, share links, and auth redirects for GitHub Pages sub-path hosting.
- `v1.0.2` — `404.html` SPA fallback so direct links to `/b/:shareToken` and dashboard routes work on GitHub Pages.
- `v1.0.1` — CI fix: read `VITE_BASE_PATH` from `process.env` in `vite.config.ts`.
- `v1.0.0` — initial stable release.
- **Patch** (`x.y.Z`) — bug fixes, docs, small refactors with no behavior change.
- **Minor** (`x.Y.0`) — new backward-compatible features (new section type, theme, dashboard widget).
- **Major** (`X.0.0`) — breaking changes (contract/data-model changes, removed features).

### Bump a version

Use npm's standard version command, which updates `package.json`, creates a commit, and tags the release:

```bash
# patch — bug fix
npm version patch -m "chore(release): v%s"

# minor — new feature
npm version minor -m "chore(release): v%s"

# major — breaking change
npm version major -m "chore(release): v%s"
```

Then push the commit **and the tag**:

```bash
git push origin main --tags
```

Pushing a tag to `main` triggers the GitHub Pages deploy workflow, which builds and self-hosts the new version.

### Branch strategy

| Branch | Purpose |
|---|---|
| `main` | Production. Only merged from `develop` or `release/*`. Every tag deployed here is self-hosted on GitHub Pages. |
| `develop` | Integration. Feature branches merge here; CI runs on every push. |
| `feature/<name>` | New work (from `develop`, back to `develop`). |
| `release/vX.Y.Z` | Release prep (from `develop`, back to `main` + `develop`). |
| `hotfix/<name>` | Urgent production fix (from `main`, back to `main` + `develop`). |

Never push directly to `main` in a team workflow — open a pull request and let CI (typecheck, lint, tests, build) pass first.

---

## Self-hosting on GitHub (GitHub Pages)

Dearly is a static SPA, so it can be self-hosted for free on **GitHub Pages** with no external hosting:

1. Create a new repository on GitHub (public or private).
2. Push this repo (see commands below).
3. In GitHub → Settings → Pages → Build and deployment → Source: select **GitHub Actions**.
4. On the first push to `main`, the `.github/workflows/deploy.yml` workflow builds `dist/` and publishes it to GitHub Pages.
5. Your site will be available at `https://mmatinmobini.github.io/dearly/` (a project site with base path `/dearly/`).
6. If you rename or fork the repository, update both `VITE_BASE_PATH` in `.github/workflows/deploy.yml` and `BASE` in `public/404.html` to `/<new-repo-name>/`, or empty for a user/org site.

`public/404.html` is a GitHub Pages SPA fallback: GitHub Pages returns it for unknown paths such as `/dearly/b/<shareToken>`. It stores the requested path in `sessionStorage` and redirects to the app root; `index.html` restores the URL with `history.replaceState` before React Router mounts, so direct links to published birthdays and dashboard routes work.

The app itself is base-path aware (`src/shared/lib/paths.ts`): React Router runs with `basename` set from `import.meta.env.BASE_URL`, and share links, "open live page" anchors, the error boundary's reload button, and Supabase auth redirect URLs all include the deployment base path. See `CHANGELOG.md` for the release history.

### Live demo on GitHub Pages

The deployed site **is** the project's live demo. It is built without Supabase credentials, so every visitor gets the local demo backend and the landing page shows **Try the live demo** (which launches the seeded workspace through `/demo`). Nothing is stored on a server — each visitor's pages live in their own browser.

To connect the Pages deployment to Supabase instead, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under **Settings → Secrets and variables → Actions → Variables** and re-run the "Deploy to GitHub Pages" workflow (or push to `main`). The workflow already passes them to the build; when they are empty, the build stays in demo mode. With Supabase configured, demo-mode labels and the "Try the live demo" buttons disappear automatically, and `/demo` explains that the demo workspace is not available. Remember to add `https://<user>.github.io/<repo>/auth/reset-password` and `https://<user>.github.io/<repo>/auth/sign-in` to Supabase Auth → Redirect URLs.

The CI workflow (`.github/workflows/ci.yml`) runs on every push and pull request to `main` and `develop`, verifying typecheck, lint, unit tests, and the production build before anything is deployed.

### Push commands (run once)

Replace `<your-username>` and `<repo-name>` with your values:

```bash
git init
git add .
git commit -m "chore: initial release v1.0.0"

git branch -M main
git branch develop

git tag v1.0.0

git remote add origin https://github.com/<your-username>/<repo-name>.git
git push -u origin main --tags
git push -u origin develop
```

After that, everyday work goes on feature branches, and releases go to `main` with a version tag.

---

## Demo-mode limitations

The local demo backend is clearly labelled **Demo mode** throughout the UI and exists so the product can be evaluated and tested without external services. It is **not** production infrastructure:

- All data and media stay in this browser profile. Nothing is published to the internet, and another device or browser cannot open a "shared" link.
- "Public" links work in the same browser only, because the page and media live in local storage.
- Password reset is simulated locally (a one-time token is shown in the UI because no email can be sent).
- There is no server-side enforcement: demo privacy rules mirror the Supabase RLS rules in the demo repositories, but anyone with access to the browser profile can read local data.
- Clearing site data or using a private window permanently removes the demo workspace.
- Seed media is generated on the fly (SVG illustrations and synthesised WAV audio) and is intentionally lightweight.

For real sharing, use Supabase mode.

---

## Documentation

| Document | Contents |
|---|---|
| [`docs/SYSTEM_DESIGN.md`](docs/SYSTEM_DESIGN.md) | Product summary, personas, user journeys, functional and non-functional requirements, section model, success metrics. |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Feature-based modular monolith, directory map, state management, routing, design system, media pipeline, error handling, testing. |
| [`docs/DATA_MODEL.md`](docs/DATA_MODEL.md) | ER diagram, tables, constraints, migrations, RLS policies, storage policies, RPC, security notes. |
| [`docs/API_AND_DATA_FLOW.md`](docs/API_AND_DATA_FLOW.md) | Service and repository contracts, Supabase query shapes, query keys and invalidation, end-to-end sequence diagrams, validation boundaries. |
| [`docs/IMPLEMENTATION_ROADMAP.md`](docs/IMPLEMENTATION_ROADMAP.md) | Phased delivery plan with verification gates and what shipped in each phase. |
| [`docs/decisions/ADR-001-frontend-architecture.md`](docs/decisions/ADR-001-frontend-architecture.md) | Decision record for the frontend architecture. |

---

## Troubleshooting

| Symptom | Likely cause / fix |
|---|---|
| App uses demo mode even though `.env.local` has Supabase values | Vite reads env at startup — restart `npm run dev`. Both values must be present and `VITE_SUPABASE_URL` must start with `http`. Check for stray quotes/spaces. |
| "Invalid API key" or auth requests fail in Supabase mode | Confirm you used the anon/publishable key (not service_role) and that the project URL matches. |
| Password reset email link lands on the wrong page or errors | Add `<origin><base>/auth/reset-password` (including `/<repo>/` on a GitHub Pages project site) to Supabase Auth → URL Configuration → Redirect URLs, and set Site URL to your origin. |
| Public link works in one browser but not another in demo mode | Expected — demo data is browser-local. Configure Supabase for real sharing. |
| Media upload fails in Supabase mode | Check the `birthday-media` bucket exists and is private (migration 0003), file type/size is within limits (images ≤ 15 MB input / 5 MB output, audio ≤ 25 MB), and you are signed in. |
| Microphone recording unavailable | Browsers require a secure context (`https://` or `localhost`) for microphone capture. Use the audio upload fallback. |
| `npm run test:e2e` fails with "Executable doesn't exist" | Install Playwright's browser (`npx playwright install chromium`) or use an installed browser: `PLAYWRIGHT_CHANNEL=chrome npm run test:e2e`. |
| E2E fails because port 5273 is in use | Stop the process listening on 5273; the config uses `--strictPort` and never reuses an existing server. |
| First demo sign-in in E2E is slow | Expected in a cold browser: it PBKDF2-hashes the demo password and seeds four pages with generated media. The config allows 15 s per assertion and 90 s per test. |
| Public page shows "This celebration isn't available." | The token is unknown/malformed, or the page was unpublished, archived, or deleted. Published pages only. |
| Demo data looks stale | Clear site data for the origin (localStorage keys `dearly.local.*` and IndexedDB database `dearly-local-media`) and reload. |
| Build warns about large chunks | Expected informational warning from Vite; heavy routes (studio, public experience, calendar, library, landing) are lazy-loaded. |
