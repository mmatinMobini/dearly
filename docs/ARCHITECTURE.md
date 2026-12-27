# Dearly — Frontend Architecture

> Companion to `SYSTEM_DESIGN.md`. Describes how the codebase is organized and how data moves through it.
> Status: reflects the shipped implementation (last updated 2026-12-27).

## 1. Architectural Style

Dearly is a **feature-based modular monolith** running entirely in the browser, with an **adapter boundary** for backend services. The composition root (`src/app`) wires providers and routes. Features depend on shared primitives and on application services, never on a concrete backend.

```mermaid
flowchart LR
    subgraph UI["Presentation"]
        Pages[Route pages]
        Components[Feature components]
        SharedUI[shared/ui]
    end

    subgraph FeatureLogic["Feature logic"]
        Hooks[Query & mutation hooks]
        Store[Zustand stores]
        Schemas[Zod schemas]
        Model[Domain models & pure utils]
    end

    subgraph Services["Application services"]
        BirthdaySvc[BirthdayService]
        MediaSvc[MediaService]
    end

    subgraph Contracts["Contracts"]
        Repo[BirthdayRepository / MediaRepository]
        Storage[MediaStorage]
        Auth[AuthGateway]
    end

    subgraph Adapters
        Supabase[Supabase adapter]
        Mock[Local demo adapter]
    end

    Pages --> Components --> Hooks
    Components --> Store
    Hooks --> BirthdaySvc & MediaSvc & Auth
    Hooks --> Model
    Components --> Schemas
    BirthdaySvc --> Repo & Storage
    MediaSvc --> Repo & Storage
    Supabase -.implements.-> Repo & Storage & Auth
    Mock -.implements.-> Repo & Storage & Auth
    Components --> SharedUI
```

**Dependency rule:** outer layers may import inner layers; inner layers never import outer layers. `features/birthdays/model` has no React, router, or infrastructure imports. `shared/ui` knows nothing about birthdays. Only `src/infrastructure/supabase` imports `@supabase/supabase-js`. Only `src/infrastructure/index.ts` selects the backend.

## 2. Folder Structure

```text
dearly/
├── docs/
│   ├── SYSTEM_DESIGN.md
│   ├── ARCHITECTURE.md
│   ├── DATA_MODEL.md
│   ├── API_AND_DATA_FLOW.md
│   ├── IMPLEMENTATION_ROADMAP.md
│   └── decisions/ADR-001-frontend-architecture.md
├── e2e/                              # Playwright spec (dearly.spec.ts)
├── public/                           # favicon and static assets
├── src/
│   ├── app/
│   │   ├── layouts/                  # RootLayout, AuthLayout, DashboardLayout
│   │   ├── pages/                    # NotFoundPage
│   │   ├── providers/                # AppProviders, AuthProvider, ErrorBoundary
│   │   └── router/                   # routes, GuestRoute/ProtectedRoute, redirect helper, fallback, RouteErrorScreen
│   ├── features/
│   │   ├── authentication/
│   │   │   ├── api/                  # use-auth (sign in/up/out, reset, profile, demo entry)
│   │   │   ├── components/           # AuthCard, PasswordInput, DemoNotice/DemoModeBadge
│   │   │   ├── pages/                # sign-in, sign-up, forgot-password, reset-password
│   │   │   ├── schemas/              # Zod auth schemas
│   │   │   └── store/                # auth-store (Zustand) + initializeAuth()
│   │   ├── dashboard/
│   │   │   └── pages/                # OverviewPage, BirthdaysPage, SettingsPage
│   │   ├── birthdays/
│   │   │   ├── api/                  # use-birthdays (list, detail, activities, status actions, duplicate, delete, cache sync)
│   │   │   ├── components/           # StatusBadge, ShareLink, ThemeThumb, BirthdayCard
│   │   │   ├── model/                # types, defaults, section meta, section schemas
│   │   │   ├── schemas/              # birthday metadata schema
│   │   │   └── utils/                # page-helpers, page-media, share
│   │   ├── birthday-editor/
│   │   │   ├── components/
│   │   │   │   ├── shared/           # gallery-editor, audio-uploader
│   │   │   │   ├── studio/           # section-editor, content/design/media/details panels, studio-preview
│   │   │   │   ├── wizard/           # wizard-shell + nine step components
│   │   │   │   └── editor-message.tsx
│   │   │   ├── hooks/                # use-autosave, use-voice-recorder
│   │   │   ├── model/                # draft-validation, wizard-steps
│   │   │   ├── pages/                # new-birthday-page, birthday-wizard-page, studio-page, preview-page
│   │   │   └── store/                # editor-store (Zustand working copy)
│   │   ├── public-experience/
│   │   │   ├── api/                  # use-public-experience
│   │   │   ├── components/           # public-experience, section-renderers, audio-player (VoicePlayer), gallery-lightbox
│   │   │   └── pages/                # public-birthday-page
│   │   ├── media-library/
│   │   │   ├── api/                  # use-library (library query + delete mutation)
│   │   │   └── pages/                # library-page
│   │   ├── themes/
│   │   │   ├── components/           # mode-toggle (ModeToggle, ThemeSync), theme-picker, theme-controls
│   │   │   ├── model/                # ThemeConfig, presets, resolver, contrast helpers
│   │   │   └── store/                # ui-theme-store (light/dark/system)
│   │   ├── birthday-calendar/
│   │   │   ├── model/                # calendar grouping/grid helpers
│   │   │   └── pages/                # calendar-page
│   │   └── landing/
│   │       └── pages/                # landing-page
│   ├── shared/
│   │   ├── components/               # PageHeader, EmptyState, ErrorState, Logo, ConfirmDialog
│   │   ├── ui/                       # alert, badge, button, card, dialog, dropdown-menu, field, input, label, select, skeleton, spinner, switch, tabs, textarea, tooltip
│   │   ├── hooks/                    # useDebouncedCallback, useMediaQuery, useClipboard, useDocumentMeta
│   │   ├── lib/                      # cn, errors (AppError, isPlayAbortError), env, id, storage helpers
│   │   ├── utils/                    # date, color, files, format, share-token
│   │   └── constants/                # app limits/keys, query-keys
│   ├── infrastructure/
│   │   ├── contracts/                # backend.ts, auth-gateway.ts, repositories.ts
│   │   ├── supabase/                 # client, errors, mappers, auth gateway, repositories, storage, backend factory
│   │   ├── mock/                     # db, crypto, media-db, mock-storage, seed, auth gateway, repositories
│   │   ├── services/                 # birthday-service, media-service, image-optimizer, factory
│   │   └── index.ts                  # backend selection + singleton services
│   ├── styles/
│   │   ├── tokens.css                # global design tokens, light/dark
│   │   ├── globals.css               # Tailwind import, base styles, utilities
│   │   └── experience.css            # public experience themes/layout/motion
│   ├── test/                         # Vitest setup, fixtures, suites by area
│   ├── App.tsx
│   └── main.tsx
├── supabase/
│   ├── migrations/
│   │   ├── 202612270001_initial_schema.sql
│   │   ├── 202612270002_rls_policies.sql
│   │   ├── 202612270003_storage_and_public_rpc.sql
│   │   └── 202612270004_harden_functions.sql
│   └── config.toml
├── .env.example
├── eslint.config.js
├── playwright.config.ts
├── vite.config.ts
├── tsconfig.json
├── package.json
└── README.md
```

> `legacy-shop/` is an unrelated pre-existing folder left untouched and is not part of Dearly.

## 3. Backend Selection and Services

`src/shared/lib/env.ts` parses `import.meta.env` once and derives the backend mode:

```ts
export const isSupabaseConfigured = Boolean(
  supabaseUrl && supabaseAnonKey && supabaseUrl.startsWith('http'),
);

export const env: EnvConfig = {
  supabaseUrl,
  supabaseAnonKey,
  backendMode: isSupabaseConfigured ? 'supabase' : 'mock',
  appName: 'Dearly',
};
```

`src/infrastructure/index.ts` constructs the matching `Backend` and exposes singleton `services`, `backendMode`, and `isDemoMode`:

```ts
interface Backend {
  mode: BackendMode;
  auth: AuthGateway;
  birthdayRepository: BirthdayRepository;
  mediaRepository: MediaRepository;
  storage: MediaStorage;
}
```

| Service | Depends on | Responsibilities |
|---|---|---|
| `BirthdayService` | `BirthdayRepository`, `MediaRepository`, `MediaStorage` | `list`, `listActivities`, `getForEditing` (resolves media URLs), `createDraft` (defaults, share token, activity), `saveDraft` (page metadata/theme/settings/sections only), `publish`/`unpublish`/`archive`/`restore`, `duplicate` (copies media objects with compensation on failure), `remove` (deletes page + storage best-effort), `buildPreview`, `getPublicExperience` (validates token, RPC, resolves URLs), `listLibrary` |
| `MediaService` | `MediaRepository`, `BirthdayRepository`, `MediaStorage` | `upload(ownerId, pageId, file, kind, options?)` (validate, verify page ownership and the 30-image gallery cap, optimize images / probe audio duration, store object, insert row, resolve URL; removes the object if the row insert fails), `replace(ownerId, mediaId, file)` (in-place audio replacement with settings remap), `updateCaption`, `reorder`, `remove` (delete row, clear page references, remove object), `resolveMany` |
| `AuthGateway` | — | Exposed directly from the backend; `use-auth` hooks and `initializeAuth()` wrap it |

`services` is imported by feature `api/` hooks, editor persistence hooks (`useAutosave`), media upload components, and auth bootstrap — never directly by leaf presentational views.

### Why services exist separately from repositories

Repositories mirror persistence aggregates and enforce ownership in their own layer. Services coordinate multiple repositories/storage and contain use-case logic (optimizing images, validating share tokens, copying media on duplicate, normalizing settings). Components calling `getServices().birthdays.publish(ownerId, id)` express intent rather than query mechanics.

## 4. Domain Model Overview

Full field-level definitions live in `DATA_MODEL.md`.

- `BirthdayPage`: aggregate with metadata, `status`, `shareToken`, `theme`, `settings`, `sections`, `media`, timestamps.
- `BirthdayPageView`: `BirthdayPage` whose media assets include resolved, time-limited `url`s. Editors and previews use views.
- `BirthdayPageSummary`: lightweight list item with media counts (`imageCount`, `audioCount`).
- `BirthdaySection`: discriminated union over `SectionType` (`opening`, `gift`, `cake`, `gallery`, `voice`, `letter`, `closing`) with typed `config`.
- `ThemeConfig`: preset id, base colors (`canvas`, `surface`, `ink`, `accent`), `background`, `headingFont`, `bodyFont`, `corners`, `motion`.
- `MediaAsset`: image or audio metadata + storage path + caption/order. `ResolvedMediaAsset` adds `url`.
- `PublicExperience`: privacy-filtered, render-ready payload (`page`, `sections`, `allSections`, `gallery`, `voice`, `music`).

Mappers in `infrastructure/supabase/mappers.ts` translate snake_case rows/JSON into domain types and back. The mock backend stores domain-shaped records in `localStorage` and blobs in IndexedDB so its contract parity is verified by the same tests as the Supabase mappers.

## 5. State Management Details

### 5.1 TanStack Query

Query keys are centralized in `shared/constants/query-keys.ts`:

```ts
queryKeys.birthdays.all                      // ['birthdays']
queryKeys.birthdays.list(ownerId)            // ['birthdays', ownerId, 'list']
queryKeys.birthdays.detail(ownerId, id)      // ['birthdays', ownerId, 'detail', id]
queryKeys.birthdays.activities(ownerId)      // ['birthdays', ownerId, 'activities']
queryKeys.mediaLibrary.byOwner(ownerId)      // ['media-library', ownerId]
queryKeys.publicBirthday.byToken(token)      // ['public-birthday', token]
```

Defaults in `createQueryClient()` (`app/providers/app-providers.tsx`): queries `staleTime: 30_000`, `gcTime: 5 * 60_000`, `refetchOnWindowFocus: false`, `retry` up to 2 times except for non-retryable `AppError` codes (`NOT_FOUND`, `FORBIDDEN`, `UNAUTHENTICATED`, `VALIDATION`); mutations never retry.

Rules:
- Queries are disabled when `ownerId` (or `id`) is missing.
- Sign-in, sign-up, demo entry, and sign-out call `queryClient.clear()`.
- `createDraft` seeds the detail cache for the new page, then invalidates list + activities.
- Status actions (`publish`, `unpublish`, `archive`, `restore`) update the detail cache, patch the summary in the list cache, then invalidate list, activities, media library, and the page detail.
- `duplicate` seeds the clone's detail cache and invalidates list/activities/media library. `delete` removes the detail query and invalidates the same keys.
- Editor autosave mirrors the saved page into the detail cache (`useSyncPageCaches`) and invalidates list + activities when the studio unmounts, so the dashboard is fresh without refetching the detail mid-edit.

> Note: public-token queries are not actively invalidated from the studio; a recipient's open page picks up publish/unpublish on its next fetch/reload. The studio and dashboard show creator-side state immediately.

### 5.2 Auth store

`useAuthStore`: `{ user: AppUser | null, status: 'initializing' | 'authenticated' | 'unauthenticated', setUser(user), reset() }`.

`initializeAuth()` (module-level, idempotent via a cached promise) hydrates the current user from `services.auth.getCurrentUser()` and subscribes to `services.auth.onAuthStateChange()`. `AuthProvider` calls it on mount. `GuestRoute` redirects authenticated users to a safe internal `redirect` target (must start with `/` and not `//`); `ProtectedRoute` sends guests to `/auth/sign-in?redirect=<path>` and shows a branded full-screen loader while auth initializes.

### 5.3 Editor store

`useEditorStore` holds the studio working copy:

```ts
{
  page: BirthdayPageView | null;
  hydratedFor: string | null;  // page id the working copy belongs to
  revision: number;            // increments on every dirty mutation
  savedRevision: number;
  saveStatus: 'idle' | 'dirty' | 'saving' | 'saved' | 'error';
  saveError: string | null;
  lastSavedAt: number | null;
  panel: 'content' | 'design' | 'media' | 'details';
  selectedSection: SectionType | null;
  device: 'desktop' | 'mobile';
  hydrate(page), clear(),
  setPanel(panel), setSelectedSection(type), setDevice(device),
  patchMetadata(patch), updateSectionConfig(type, patch), setSectionVisible(type, visible),
  setSections(sections), setTheme(theme), patchSettings(patch),
  addMedia(asset), updateMediaAsset(id, patch), removeMediaAssets(ids),
  replaceMediaAsset(oldId, asset), setMediaOrder('image', ordered),
  markSaving(rev), markSaved(rev, savedPage), markSaveError(rev, message), retrySave(),
  applyServerPage(page),
}
```

Persistence semantics:

- **Hydration guard:** `hydrate(page)` does nothing if the same page (`hydratedFor === page.id`) already has unsaved edits (`revision > savedRevision`), so background refetches never clobber local work. A different page id always replaces the working copy.
- **Dirty tracking:** `touch()` increments `revision`, sets `saveStatus: 'dirty'`, and clears `saveError`. `replaceMediaAsset` is the one media action that does **not** dirty the page — the media service has already persisted the replacement.
- **`useAutosave(ownerId)`:** watches `revision`/`savedRevision`/`saveStatus`, debounces 900 ms (`AUTOSAVE_DELAY_MS`), and runs one save at a time. Edits made while a save is in flight are persisted by an immediate follow-up loop. Before saving it runs `validateDraftForSave(page)`; an invalid half-typed draft (for example an emptied title) is not persisted — the status becomes `'error'` with the blocking message, and publish stays blocked until fixed. Failures keep the working copy and mark `'error'` until `retry()` or a new edit. A failing save never regresses an already-saved revision. It also warns on `beforeunload` while dirty and best-effort flushes on unmount.
- **`markSaved(rev, savedPage)`:** if `rev` is still the latest revision, the local page is replaced with the server snapshot (normalized/sanitized) and status becomes `'saved'`; if newer edits arrived mid-save, only `savedRevision` advances and status returns to `'dirty'`.
- **`applyServerPage(page)`:** used after publish/unpublish/archive/restore. With no unsaved edits it adopts the full server page and resets save bookkeeping; with unsaved edits it only adopts status fields (`status`, `publishedAt`, `shareToken`, `updatedAt`).
- **Studio hydration rule:** `StudioPage` hydrates the store from `detailQuery.data` only when `hydratedFor !== data.id`, mirrors store updates into the detail query cache, and invalidates list + activities on unmount. `PreviewPage` reads the live store page when `hydratedFor === id`, otherwise the fetched detail data, so preview reflects unsaved edits made in the studio while still working after a reload.

### 5.4 Theme store

`useUiThemeStore` persists `'light' | 'dark' | 'system'` to `localStorage` under `dearly-ui-theme`. `ThemeSync` resolves the system preference, applies the `.dark` class to `document.documentElement`, and listens to `matchMedia` changes. An inline script in `index.html` applies the initial class before paint to avoid a flash. `ModeToggle` renders the three-way control.

## 6. Routing and Code Splitting

`src/app/router/index.tsx` exports `routes` and `createAppRouter()` using `createBrowserRouter(routes, { basename: getRouterBasename() })`. `RootLayout` wraps every route with `errorElement: <RouteErrorScreen />` ("Something went sideways" with retry/reload and home actions).

**Sub-path deployments:** `src/shared/lib/paths.ts` derives the deployment base from `import.meta.env.BASE_URL` (`/` in dev, `/dearly/` when built with `VITE_BASE_PATH=/dearly/`). `getRouterBasename()` feeds React Router so all `<Link>`/`navigate` targets resolve under the base; `withBasePath()` is used for raw `href` anchors such as "Open the celebration"/"Live page"; `toAbsoluteAppUrl()` builds share links (`buildShareUrl`) and Supabase auth redirect URLs; `getBasePath()` is used by the error boundary's reload button. On GitHub Pages, `public/404.html` bounces unknown paths to the base and `index.html` restores the full path before React Router mounts (see `README.md` → Self-hosting on GitHub).

- **Eager:** auth screens, `OverviewPage`, layouts, guards, error/fallback screens.
- **Lazy (`React.lazy` + `Suspense`):** landing page, BirthdaysPage, CalendarPage, LibraryPage, SettingsPage, NewBirthdayPage, BirthdayWizardPage, StudioPage, PreviewPage, PublicBirthdayPage. A branded `RouteFallback` is shown while chunks load.
- **Guests only:** `/auth/*` (with `/auth` redirecting to `/auth/sign-in`).
- **Creator only (`ProtectedRoute`):** `/dashboard/*`, `/dashboard/birthdays/new`, `/dashboard/birthdays/:id/wizard`, `/dashboard/birthdays/:id/edit`, `/dashboard/birthdays/:id/preview`.
- **Public:** `/`, `/demo`, and `/b/:shareToken`. `/demo` (`DemoEntryPage`, lazy) is the one-click live demo entry: in demo mode it signs into the seeded demo account (or skips ahead when the demo user is already signed in), forwards to `?redirect=` (sanitised to app-internal paths, default `/dashboard`), and renders loading, error/retry, and a "not available on a Supabase deployment" explanation when `isDemoMode` is false. The landing page shows "Try the live demo" call-to-actions (header, hero, final CTA, footer) only in demo mode. Unknown paths render `NotFoundPage` ("We couldn't find that page.") with links that adapt to auth state.

The studio and preview are full-viewport routes outside `DashboardLayout`; the studio has its own header (back link, title, status, save indicator, panel toggle, device toggle, Preview, Publish/Unpublish, share link) and the preview has "Back to studio", the page title, status badge, privacy note ("Only you can see this preview"), and a "Live page" link when published.

`src/app/providers/error-boundary.tsx` (`AppErrorBoundary`) catches render errors above the router with reload/home recovery, complementing the route-level `RouteErrorScreen`.

## 7. Design System

### 7.1 Tokens

Global dashboard tokens live in `src/styles/tokens.css` as CSS custom properties for light and `.dark`. Tailwind CSS v4 maps them through `@theme inline` so utilities (`bg-surface`, `text-foreground`, `border-border`, `bg-primary`, `text-muted`, `font-display`) are semantic.

| Token group | Examples |
|---|---|
| Surfaces | `--background`, `--surface`, `--surface-raised`, `--surface-sunken` |
| Ink | `--foreground`, `--muted-foreground`, `--subtle-foreground`, `--inverse-foreground` |
| Lines | `--border`, `--border-strong` |
| Brand | `--primary`, `--primary-hover`, `--primary-foreground`, `--primary-soft`, `--accent`, `--sage`, `--gold` |
| Status | `--success`, `--warning`, `--danger`, `--danger-foreground`, `--danger-soft` |
| Radii | `--d-radius-xs` … `--d-radius-xl` |
| Shadow / motion / layers | `--shadow-xs`, `--shadow-card`, `--shadow-float`, `--z-sticky`, `--z-overlay`, `--z-modal`, `--z-toast` |

Exact values are in `src/styles/tokens.css`; components reference the tokens rather than raw hex values.

### 7.2 Visual Direction

Premium editorial warmth: ivory paper surfaces, deep espresso ink, terracotta primary, sage and gold accents, restrained motion. Fraunces (display serif), Manrope (UI sans), Caveat (handwritten accents) are bundled via `@fontsource-variable/*` — no external font requests.

Avoided: purple/indigo SaaS palette, generic gradient hero, oversized pill cards everywhere, heavy drop shadows, uniform card grids without hierarchy, and placeholder copy.

### 7.3 Experience theming

`ThemeConfig` is resolved at render time by the theme resolver into CSS variables on the experience root (`--exp-canvas`, `--exp-surface`, `--exp-ink`, `--exp-accent`, derived soft colors, `--exp-accent-ink`). `data-background`, `data-heading-font`, `data-body-font`, `data-corners`, and `data-motion` attributes select decorative layers, typography, radii, and animation intensity. This decouples stored theme configuration from CSS implementation. Six presets ship in `features/themes/model/presets.ts` (`blush-letter`, `golden-hour`, `garden-party`, `midnight-toast`, `peach-soda`, `lilac-note`).

### 7.4 Reusable UI inventory

`src/shared/ui`: `Alert`, `Badge`, `Button` (plus `buttonVariants`), `Card`, `Dialog`, `DropdownMenu`, `Field`, `Input`, `Label`, `Select`, `Skeleton`, `Spinner`, `Switch`, `Tabs`, `Textarea`, `Tooltip`.
`src/shared/components`: `Logo`, `EmptyState`, `ErrorState`, `PageHeader`, `ConfirmDialog`.
Feature-level reusable components: `ShareLink`, `StatusBadge`, `ThemeThumb`, `ThemePicker`, gallery editor, audio uploader/recorder, `VoicePlayer`, `GalleryLightbox`.

Radix powers Dialog, DropdownMenu, Tabs, Tooltip, Switch, Label, and Slot. `<button>` is used for clickable actions; links styled as buttons use `<Button asChild><Link/></Button>` or `buttonVariants`. `Field` wires `id`, `aria-invalid`, and `aria-describedby` into its first valid element child and leaves extra siblings (for example a `<datalist>`) untouched.

## 8. Media Pipeline

```mermaid
sequenceDiagram
    participant U as Creator
    participant UI as Media UI
    participant S as MediaService
    participant O as Image optimizer
    participant ST as MediaStorage
    participant DB as MediaRepository

    U->>UI: Select / drop / record files
    UI->>UI: Validate type + size, show queue
    UI->>S: upload(ownerId, pageId, file, kind, options)
    S->>S: Validate again, optimize images (except GIF)
    S->>ST: put(path, optimizedBlob, contentType)
    ST-->>S: storagePath
    S->>DB: create(asset row)
    DB-->>S: MediaAsset
    S->>ST: resolve URL (signed / object URL)
    S-->>UI: ResolvedMediaAsset
    UI->>UI: Update editor store + query cache, toast
```

- Image limits: input ≤ 15 MB, MIME in JPEG/PNG/WebP/GIF. Images larger than 1800 px or 900 KB are resized/re-encoded to WebP (fallback JPEG) at quality 0.86, max dimension 2000 px; GIFs upload as-is. Output cap 5 MB. Up to 30 gallery images per page.
- Audio limits: ≤ 25 MB, MIME in MP3, MP4/M4A, WAV, OGG, WebM, AAC. Voice recordings from `MediaRecorder` are accepted as WebM/OGG/MP4.
- Storage path: `{ownerId}/{pageId}/{assetId}.{ext}`. The asset id is generated client-side so the path is deterministic before insert.
- URLs: Supabase `createSignedUrls(paths, 6h)`; the local mock creates object URLs from IndexedDB blobs and caches them, revoking on delete.
- Audio probing: `MediaService.upload` calls `probeAudioDuration` (from `infrastructure/services/image-optimizer.ts`) while preparing audio; a duration that cannot be determined is stored as `null` and tolerated by the UI.

## 9. Error Handling

- `AppError` class in `shared/lib/errors.ts` with `code: AppErrorCode` and friendly `message`. Backend adapters translate provider-specific errors (`infrastructure/supabase/errors.ts`, auth error mapping) so raw SQL/provider messages never reach the UI. `getErrorMessage(error, fallback)` extracts a safe message.
- `isPlayAbortError(error)` distinguishes the harmless `AbortError` produced when a media element is paused before `play()` resolves from a real playback failure; music and voice controls use it to avoid false error/retry states.
- Toasts (`sonner`) for mutation successes/failures; inline form errors for validation; `ErrorState` blocks for query failures with retry.
- Editor save errors keep the dirty working copy and show a banner with "Try again"; save validation messages name the blocking field.
- Media upload errors are tracked per item in the upload queue so one bad file does not fail the batch.
- `AppErrorBoundary` and `RouteErrorScreen` catch render/router failures with reload and navigation options.

## 10. Testing Architecture

| Layer | Tool | Focus |
|---|---|---|
| Unit | Vitest | Date/countdown utilities, colour/contrast helpers, file validation, share tokens, format helpers, theme presets/resolution, birthday schemas/defaults/helpers, draft/publish validation, calendar grouping, editor store, Supabase mappers, mock backend contract parity (auth, ownership isolation, persistence rule, publishing lifecycle, media service, duplicate/delete, seed) |
| Component | Vitest + React Testing Library + user-event | `PublicExperience` (cover, no autoplay, envelope, cake/confetti, gallery lightbox keyboard/focus, voice player, music dock, replay, reduced motion, fallbacks, `AbortError` race), `Field` |
| E2E | Playwright | Studio edit/autosave/reload/preview/publish/unpublish journey, public audio behaviour, studio photo upload + caption persistence, wizard creation + step navigation, accounts/validation/unavailable links/404, landing "Try the live demo" → `/demo` → seeded dashboard |

Test environment: jsdom configured in `vite.config.ts`; `src/test/setup.ts` registers jest-dom and mocks `matchMedia`, `ResizeObserver`, `HTMLMediaElement.play/pause/load`, and object URLs. Unit/component/E2E tests run against the deterministic local demo backend; Supabase SQL policies are verified against a Supabase project with the checklist in `README.md`.

**E2E specifics:** `playwright.config.ts` builds and serves the production bundle with `vite preview` on port 5273 (`--strictPort`, `reuseExistingServer: false`) with empty Supabase env vars to force demo mode. Tests run with a 90 s timeout and 15 s expect timeout; the webServer startup timeout is 180 s. `PLAYWRIGHT_CHANNEL=chrome` (or `msedge`) reuses an installed browser instead of Playwright's bundled Chromium.

## 11. Build and Tooling

- Vite 6 + `@vitejs/plugin-react`, TypeScript strict (`noUncheckedIndexedAccess`, `noUnusedLocals`, `noUnusedParameters`).
- Tailwind CSS v4 via `@tailwindcss/vite`.
- ESLint 9 flat config with typescript-eslint, react-hooks, react-refresh; `tsc --noEmit` type check.
- Path alias `@/` → `src/`.
- Scripts: `dev`, `build` (`tsc --noEmit && vite build`), `preview`, `typecheck`, `lint`, `test`, `test:watch`, `test:e2e`.
- Fonts bundled via `@fontsource-variable/*` packages.

## 12. Deployment

Static SPA deployable to any host with history fallback (Vercel/Netlify/Cloudflare Pages). Required rewrite: all non-asset paths → `/index.html` so `/b/:token` and `/dashboard/...` deep links work. Environment variables are build-time (`VITE_*`). Supabase migrations are applied with the Supabase CLI or SQL editor. See `README.md` for the full setup and deployment checklist.

## 13. Architectural Constraints Checklist for Contributors

- No `supabase` import outside `src/infrastructure/supabase`.
- No network/storage calls inside leaf UI components; use feature API hooks/services.
- No `any` in source or tests; prefer `unknown` + narrowing.
- New section types follow the extension recipe in `SYSTEM_DESIGN.md`.
- New heavy routes are lazy-loaded.
- New interactive controls are keyboard reachable and have accessible names.
- New mutations invalidate affected query keys.
- New schema/table/RLS changes ship as numbered migrations with policies in the same change.
- Never autoplay audio on the public page; new audio controls must respect the explicit-gesture rule and ignore `AbortError` from interrupted `play()` calls.
