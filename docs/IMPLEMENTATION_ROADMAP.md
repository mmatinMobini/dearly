# Dearly — Implementation Roadmap

> Phased delivery plan with verification gates. Each phase ends with typecheck, lint, tests where applicable, responsive review, and documentation updates.
> Status: **Phases 0–7 complete** (last verified 2026-12-27).

## Phase 0 — Repository Audit ✅

**Done when:** workspace inspected, toolchain confirmed, existing code/dependencies understood.

- Workspace was empty (no existing repository, package.json, or conventions).
- Node `v24.21.0`, npm `11.19.0`, git `2.55.0` available.
- Relevant skills loaded: frontend UI engineering, debugging/error recovery, React best practices, advanced TypeScript, context engineering, CI/CD, OpenCode.
- No legacy code to preserve. Architecture documents authored before implementation.
- `legacy-shop/` is an unrelated pre-existing folder kept untouched (its tests still run in the Vitest sweep and are not part of Dearly).

## Phase 1 — System Design ✅

**Deliverables**

- [x] `docs/SYSTEM_DESIGN.md`
- [x] `docs/ARCHITECTURE.md`
- [x] `docs/DATA_MODEL.md`
- [x] `docs/API_AND_DATA_FLOW.md`
- [x] `docs/IMPLEMENTATION_ROADMAP.md`
- [x] `docs/decisions/ADR-001-frontend-architecture.md`

**Key risks identified**

| Risk | Mitigation |
|---|---|
| RLS bypass via public queries | Owner-only policies; single security-definer RPC for published bundles; private bucket with published-only signing policy |
| Draft media leaking | Storage policy requires published parent; path includes owner id for write isolation |
| Autosave data loss | Working copy stays in Zustand on error; dirty state blocks silent navigation; publish flushes first |
| Browser autoplay restrictions | Music starts only on explicit gesture; always-available control |
| Microphone/browser limitations | Feature detection + file upload fallback |
| Large media hurting UX | Client validation + image resizing/compression + per-file queue |
| Local demo mistaken for production | Persistent demo-mode banner/labels, docs, no service-role keys |
| Scope creep | MVP defined in roadmap; no billing/collaboration/AI |

## Phase 2 — Project Foundation ✅

**Tasks**

- [x] Scaffold Vite + React + TypeScript strict, Tailwind v4, path aliases, ESLint, Vitest setup.
- [x] Install required dependencies: React Router, TanStack Query, Zustand, RHF, Zod, Radix primitives, Lucide, Motion, date-fns, sonner, canvas-confetti, Supabase client, Fontsource variable fonts; dev/test tooling (Playwright included).
- [x] Design tokens (`src/styles/tokens.css`), `globals.css`, `experience.css`, Tailwind theme mapping, light/dark theming with persisted preference (`dearly-ui-theme`, applied before paint by an inline script in `index.html`).
- [x] Shared UI primitives: Button, Input, Textarea, Label, Field, Badge, Alert, Card, Dialog, ConfirmDialog, DropdownMenu, Tabs, Tooltip, Switch, Select, Skeleton, Spinner; shared components Logo, EmptyState, ErrorState, PageHeader, and Sonner toaster.
- [x] Utilities: `cn`, `AppError`/`toAppError`/`getErrorMessage`/`isPlayAbortError`, env/backend mode, date helpers, share token generator, colour/contrast utils, file validation, IDs.
- [x] Contracts (`AuthGateway`, `BirthdayRepository`, `MediaRepository`, `MediaStorage`, `Backend`), local demo backend (localStorage + IndexedDB + PBKDF2 auth + storage + demo seed), Supabase backend (client, auth, repositories, storage, mappers, errors), application services (`BirthdayService`, `MediaService`, image optimizer) and provider selection in `src/infrastructure/index.ts`.
- [x] Providers: QueryClient, AuthProvider, AppErrorBoundary, TooltipProvider, ThemeSync, Toaster.
- [x] Router (`createBrowserRouter`) with RootLayout, `GuestRoute`/`ProtectedRoute`, lazy pages, branded fallback and `RouteErrorScreen`.
- [x] SQL migrations (`0001` schema, `0002` RLS, `0003` storage + public RPC, `0004` function hardening), `supabase/config.toml`, `.env.example`.

**Verification:** `npm run typecheck` clean; `npm run lint` 0 errors (22 warnings, mostly `react-refresh/only-export-components` in UI primitives and 3 in untouched `legacy-shop`); foundation tests green (dates, colours, files, format, share tokens, themes, mappers, mock backend parity).

## Phase 3 — Authentication and Dashboard Shell ✅

**Tasks**

- [x] Auth layout with editorial split screen; marketing landing page.
- [x] Sign in, sign up, forgot password, reset password using RHF + Zod; demo workspace entry ("Explore the demo workspace") in local mode; Supabase email-confirmation state; local reset-token flow.
- [x] Auth store + `AuthProvider`/`initializeAuth`; protected routes with safe return path; sign-in/up/demo/out clear the query cache.
- [x] Dashboard layout: desktop sidebar, mobile top bar + Radix Dialog navigation sheet, account menu, theme toggle, demo-mode badge, "New birthday" primary action.
- [x] Overview page: greeting, stats, upcoming birthdays, projects grid, recent activity, loading/empty/error states.
- [x] Birthdays page: URL-driven status tabs (All / Drafts / Published / Archived) with counts, update-recency ordering, card actions (open studio, preview, publish with confirmation, unpublish, archive/restore, duplicate, delete with confirmation) and share-link copy/open on published cards.
- [x] Settings page: display name update, appearance (light/dark/system), backend mode explanation and demo callout.

**Shipped deviation:** the original sketch listed a free-text search and an explicit sort control on the Birthdays page. The shipped page uses status tabs + recency ordering instead; a text search is not implemented (recorded under follow-ups).

**Verification:** typecheck, lint, auth schema tests, mock auth tests (sign-up/in/out, profile, reset flow), E2E account journey (failed sign-in, sign-up validation, successful sign-up into an empty workspace, reload persistence); keyboard/label fixes for the sign-in password field.

## Phase 4 — Birthday Wizard and Media Management ✅

**Tasks**

- [x] Wizard shell with nine-step progress rail, saved state, previous/next navigation, editable completed steps, step jumping, and "Open in studio" escape hatch (also reachable from the studio's Content panel).
- [x] Step 1 new draft creation (`/dashboard/birthdays/new`) and existing-page step 1; creates the draft then redirects to `?step=2`.
- [x] Step 2 details (title, recipient, relationship, birthday date) with RHF/Zod.
- [x] Step 3 theme picker with live preview (reuses presets).
- [x] Step 4 photos: drag-and-drop, multi-file queue, gallery manager (reorder, caption, replace-in-place via upload/remove, per-item error states).
- [x] Step 5 voice: upload + in-browser `MediaRecorder` voice recorder with feature detection, playback, and guidance; recording is unavailable fallback to upload when `MediaRecorder`/microphone is unavailable.
- [x] Step 6 music: upload, title, preview, remove, volume.
- [x] Step 7 message: opening note + letter editor with live preview, RHF/Zod.
- [x] Step 8 preview: embedded real `PublicExperience` in preview mode + full preview link.
- [x] Step 9 publish: readiness checklist, publish mutation, success state with share URL, copy/open/studio actions.
- [x] `MediaService`: validation (type/size, gallery cap), image optimization, audio duration probe, storage + repository orchestration, object cleanup on failed insert, upload errors surfaced per item.

**Verification:** typecheck, lint, media-service tests in `mock-backend.test.ts` (upload/reject/caption/remove/clear references/replace/duplicate/delete), `page-media` and draft-validation tests, E2E wizard creation journey and studio-upload journey.

## Phase 5 — Editor Studio ✅

**Tasks**

- [x] Studio shell: top bar (back, truncated title + status badge, save indicator, panel collapse, desktop/phone toggle on `lg+`, Preview, Publish / share-link + Unpublish), archived notice, save-error banner with retry, readiness dialog ("Almost ready to publish"), success dialog ("It’s live." with `ShareLink`, "Open the celebration", "Keep editing"). Navigation guard: Preview/Publish/Unpublish flush first; `beforeunload` warns while dirty. Browser back/forward uses a best-effort flush on unmount rather than a blocking modal.
- [x] Zustand editor store + hydration guard + debounced (900 ms) serialized autosave hook with revision handling, draft validation gate, retry, flush-on-preview/publish/unpublish, and `applyServerPage` for status refresh without clobbering unsaved edits.
- [x] Design panel: preset gallery, custom colours with contrast feedback, background, typography, corner style, motion level.
- [x] Content panel: metadata form, section list with visibility toggles and reordering, and per-type editors for all seven section types (opening, gift, cake, gallery, voice, letter, closing).
- [x] Media panel: gallery editor + voice slot + music slot (reuses wizard components), volume control.
- [x] Live preview pane using `PublicExperience` in preview mode with desktop/phone framing (`lg+`); the panel can be collapsed to widen the preview, and on smaller screens the header Preview button opens the dedicated preview route.
- [x] Preview route (`/dashboard/birthdays/:id/preview`): reads the live store page when hydrated for the id, else the fetched detail; header with "Back to studio", status badge, privacy note, and "Live page" link when published.
- [x] Publish/unpublish controls (shared `useStatusAction` hook); save-state hydration rule (`hydratedFor !== data.id`), detail-cache mirroring, and list/activity invalidation on unmount.

**Verification:** `editor-store.test.ts` (hydration, editing actions, media actions, save lifecycle/races, `applyServerPage`), `draft-validation.test.ts`, E2E studio journey (edit → autosave → reload persistence → preview → publish dialogs → live page → unpublish) and studio-media journey (photo upload, caption persistence, reload).

## Phase 6 — Public Experience, Calendar, Library ✅

**Tasks**

- [x] Public experience engine: theme CSS variables + dataset attributes, decorative backdrop, typography, motion levels, reduced-motion support.
- [x] Intro cover ("Open your surprise"), chapter flow, bottom-corner music dock with play/pause/retry, explicit-gesture start only, voice ducking, `AbortError` treated as a normal pause.
- [x] Sections: Opening note, Gift envelope (open/close with keyboard button semantics), Birthday cake (lit candles, blow-out individually or all, wish reveal, confetti via lazy-loaded `canvas-confetti` gated by motion/reduced-motion), Gallery (responsive 2/3-column grid + Radix Dialog lightbox with keyboard navigation, focus trap/restore), Voice message (`VoicePlayer` with play/pause/replay/seek), Letter, Closing (with "Replay from the beginning").
- [x] Public page states: loading shell, neutral not-found/unpublished/archived/malformed state ("This celebration isn't available."), error with retry; `noindex` meta.
- [x] Calendar page: month grid with today highlight, grouped upcoming list (Today / This week / This month / Further ahead), days-remaining labels, links to studio.
- [x] Library page: all media across pages, search by name/caption, type filter (All / Photos / Audio), inline image thumbnails and native audio preview players, delete with confirmation + reference cleanup, open owning page in the studio.
- [x] Not-found page polish; route error screen; app error boundary.

**Verification:** `public-experience.test.tsx` (13 component tests: no autoplay, theme vars, story flow, music-start race, envelope, cake/confetti, lightbox keyboard/focus, voice + ducking, replay, live vs preview credit, minimal motion, missing-media fallbacks, empty states), date/calendar tests, E2E public audio journey, unavailable-link check.

## Phase 7 — Supabase Integration, Polish, Testing, Deployment ✅

**Tasks**

- [x] SQL migrations (schema, triggers, RLS, storage policies, RPC, hardening), `supabase/config.toml`, `.env.example`.
- [x] Supabase repository/storage/auth implementation reviewed against migrations; RLS/storage verification queries documented in `README.md`.
- [x] Playwright suite (5 journeys at v1.0, 6 from v1.1): studio edit/autosave/preview/publish/unpublish, published-page audio behaviour, studio photo upload + caption persistence, wizard creation + navigation, accounts/validation/unavailable links/404, and landing "Try the live demo" → `/demo` → seeded dashboard. Runs against the production build via `vite preview` on dedicated port 5273 with forced demo-mode env vars; `PLAYWRIGHT_CHANNEL=chrome` supported because bundled Chromium may be unavailable.
- [x] Performance pass: lazy routes, detail cache mirroring to avoid refetch churn, lazy `canvas-confetti` import, images with alt text/`loading="lazy"`; Vite chunk-size warning (>500 kB, mostly Supabase + React vendor code) accepted as informational.
- [x] Accessibility pass: labelled inputs (including `Field` multi-child support and the sign-in password label fix), visible focus rings, keyboard-operable envelope/cake/lightbox/music/voice controls, live regions for save/save-error/music/playback status, reduced-motion handling.
- [x] README: overview, features, stack, quick start (demo + Supabase), env vars, migrations, RLS/storage verification queries, scripts, tests (incl. browser notes), routes, structure, security/privacy notes, deployment, demo limitations, troubleshooting.
- [x] Final docs sync after implementation (`ARCHITECTURE.md`, `API_AND_DATA_FLOW.md`, this roadmap; `DATA_MODEL.md` RPC snippet updated with the token regex).
- [x] `.gitignore` added (node_modules, dist, env files except `.env.example`, test artifacts).

### Final verification log (2026-12-27)

| Gate | Command | Result |
|---|---|---|
| Typecheck | `npm run typecheck` | Pass, 0 errors |
| Lint | `npm run lint` | Pass, 0 errors, 22 warnings (pre-existing style/fast-refresh warnings; 3 are in untouched `legacy-shop`) |
| Unit/component tests | `npm test` | 19 files / 229 tests passed (18 Dearly files = 222 tests, plus `legacy-shop` 7 tests) |
| Production build | `npm run build` (also run by the Playwright webServer) | Pass; Vite prints the expected >500 kB chunk advisory |
| E2E | `PLAYWRIGHT_CHANNEL=chrome npx playwright test` | 5/5 passed against build + `vite preview` on port 5273 (~1.8 min) |

Bugs found and fixed during verification:

- `Field` crashed when given multiple children (e.g. an input plus `<datalist>`); it now injects ARIA wiring into the first valid element child and leaves siblings untouched (covered by `src/test/shared/field.test.tsx`).
- The sign-in password input had no accessible label association; it now has `id="password"` with a real `<label htmlFor="password">`.
- Pausing music or a voice note before `play()` settled rejected with `AbortError` and showed a false error/retry state; `isPlayAbortError` now ignores it (covered by the "pauses while music is still starting" test).
- First demo sign-in in a cold browser can take several seconds while PBKDF2 hashing and seeding run; E2E timeouts were set to 90 s per test / 15 s per assertion and the suite was moved from the cold dev server to build + preview to remove HMR-related flakiness.
- Generic `attachMediaUrls` typing fixed so resolved media URLs are type-safe in tests and build.

### Definition of done mapping

| Requirement | Where satisfied |
|---|---|
| Auth (sign up/in/out, recovery, guards, persistence) | Auth pages, auth store, `AuthGateway`, E2E accounts journey |
| Dashboard (stats, upcoming, projects, filter, actions, activity) | Overview + Birthdays pages |
| 9-step wizard with saved progress | Wizard pages + step components, E2E wizard journey |
| Editor (colors, typography, background, gallery, audio, sections order, live preview) | Studio + store/autosave + `PublicExperience` |
| Media (multi-image, DnD, reorder, captions, voice + music, validation, playback) | `MediaService`, gallery/audio components, studio-media E2E |
| Public experience flow + animations + mobile | `PublicExperience` + section renderers, 13 component tests, public-audio E2E |
| Calendar / Library | `CalendarPage` / `LibraryPage` + `calendar.test.ts` |
| Security | Migrations 0001–0004, owner-only RLS, private bucket, public RPC, README verification queries |
| Tests | Vitest (`src/test`) + Playwright (`e2e/dearly.spec.ts`) |
| Docs | `README.md` + `docs/` + ADR |

## Releases after v1.0 (GitHub + GitHub Pages)

| Version | Change | Verification |
|---|---|---|
| `v1.0.1` | `vite.config.ts` reads `VITE_BASE_PATH` from `process.env` (Vitest/CI startup fix). | CI green on `main` and `develop`. |
| `v1.0.2` | `public/404.html` + `index.html` restore script so direct deep links work on GitHub Pages. | Deploy workflow green; live deep-link check. |
| `v1.0.3` | Base-path-aware routing, share links, auth redirects, error-boundary reload (`src/shared/lib/paths.ts`); `CHANGELOG.md` added. | Typecheck, lint, 20 Vitest files / 234 tests; sub-path preview smoke test; live Pages smoke test (landing, deep link, sign-in, studio, public page). |
| `v1.1.0` | One-click live demo: `/demo` (`DemoEntryPage`), landing "Try the live demo" CTAs, optional Supabase repository Variables in the Pages build. | Typecheck, lint, 21 Vitest files / 235 tests, 6 Playwright journeys green; verified live at `https://mmatinmobini.github.io/dearly/`. |

GitHub Actions: `.github/workflows/ci.yml` (typecheck, lint, tests, build on pushes/PRs to `main` and `develop`) and `.github/workflows/deploy.yml` (production build + GitHub Pages deploy on push to `main`). Versioning: `npm version patch|minor|major -m "chore(release): v%s"` then `git push origin main --tags` and fast-forward `develop`.

## Known follow-ups (not blocking MVP)

- Free-text search and an explicit sort control on the Birthdays page (the shipped page uses status tabs and recency order).
- Live invalidation of an already-open public page when the creator publishes/unpublishes (today it refreshes on next load/fetch; creator-side state updates immediately).
- A blocking in-app navigation guard for browser Back/Forward from a dirty studio (currently `beforeunload` for tab close/reload plus best-effort flush on unmount; Preview/Publish/Unpublish flush explicitly).
- Bundled Playwright Chromium was not installed in this environment (download timed out); E2E was verified with system Chrome via `PLAYWRIGHT_CHANNEL=chrome`. CI should run `npx playwright install --with-deps chromium`.

## Post-MVP Backlog (designed-for, not built)

- Subscriptions/plans and entitlement checks using `profiles.plan`.
- Custom domains via edge resolver.
- More templates and page types (anniversaries, invitations).
- Email delivery and scheduled reveal dates.
- Media transcoding, video sections, collaborative editing.
- Server-side rendering/OG image generation for shared links.
- Background cleanup job for orphaned storage objects.
- Analytics for page views (privacy-respecting).
