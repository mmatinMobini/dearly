# Dearly — API Contracts and Data Flows

> Describes the TypeScript service contracts, repository interfaces, Supabase RPC usage, caching, and the primary end-to-end flows.

## 1. Contract Overview

```mermaid
classDiagram
    class Backend {
      +mode: 'supabase' | 'mock'
      +auth: AuthGateway
      +birthdayRepository: BirthdayRepository
      +mediaRepository: MediaRepository
      +storage: MediaStorage
    }
    class AuthGateway {
      +getCurrentUser() Promise~AppUser|null~
      +onAuthStateChange(cb) Unsubscribe
      +signIn(input) Promise~AppUser~
      +signUp(input) Promise~SignUpResult~
      +signOut() Promise~void~
      +requestPasswordReset(email) Promise~PasswordResetTicket~
      +completePasswordReset(input) Promise~void~
      +updateProfile(input) Promise~AppUser~
    }
    class BirthdayRepository {
      +list(ownerId) Promise~BirthdayPageSummary[]~
      +getById(ownerId, id) Promise~BirthdayPage|null~
      +create(ownerId, input) Promise~BirthdayPage~
      +update(ownerId, id, patch) Promise~BirthdayPage~
      +delete(ownerId, id) Promise~void~
      +setStatus(ownerId, id, status) Promise~BirthdayPage~
      +getPublicByShareToken(token) Promise~PublicBirthdayPage|null~
      +clearMediaReferences(ownerId, pageId, mediaId) Promise~void~
      +listActivities(ownerId) Promise~ActivityEvent[]~
      +recordActivity(event) Promise~void~
    }
    class MediaRepository {
      +listByOwner(ownerId) Promise~MediaAsset[]~
      +getById(ownerId, id) Promise~MediaAsset|null~
      +create(ownerId, input) Promise~MediaAsset~
      +update(ownerId, id, patch) Promise~MediaAsset~
      +delete(ownerId, id) Promise~MediaAsset~
      +reorder(ownerId, pageId, orderedIds) Promise~void~
    }
    class MediaStorage {
      +put(path, file) Promise~void~
      +copy(from, to) Promise~void~
      +remove(paths) Promise~void~
      +resolveUrls(paths) Promise~Record~string,string~~
    }
    Backend --> AuthGateway
    Backend --> BirthdayRepository
    Backend --> MediaRepository
    Backend --> MediaStorage
```

All methods throw `AppError` (or are normalized with `toAppError` at the boundary) and never return raw provider errors.

## 2. AuthGateway

```ts
interface SignInInput { email: string; password: string }
interface SignUpInput { displayName: string; email: string; password: string }
type PasswordResetTicket =
  | { delivery: 'email'; email: string }                 // Supabase: emailed link
  | { delivery: 'local'; email: string; token: string }; // demo backend: shown in-app
```

The contracts live in `src/infrastructure/contracts/` (`auth-gateway.ts`, `repositories.ts`, `backend.ts`).

| Method | Supabase implementation | Mock implementation |
|---|---|---|
| `getCurrentUser` | `auth.getUser()` → map to `AppUser` | read session + account |
| `onAuthStateChange` | subscribe to `onAuthStateChange`, map session user | in-memory listener set |
| `signIn` | `signInWithPassword` | verify PBKDF2 hash, write session |
| `signUp` | `signUp` with `options.data.display_name`; returns `requiresEmailConfirmation` when no session | create account, auto session |
| `signOut` | `auth.signOut()` | clear session |
| `requestPasswordReset` | `resetPasswordForEmail(email, { redirectTo })` → `{ delivery:'email', email }` | generate 15-min token if account exists → `{ delivery:'local', email, token }` |
| `completePasswordReset` | `auth.updateUser({ password })` | verify `email` + `token`, update hash, invalidate token |
| `updateProfile` | update `profiles.display_name` and auth metadata | update local account |
| `signInDemo?` (optional, mock only) | — | hash the demo password on first use, seed the four sample pages with generated media, write the session, return the demo user |

`AppUser`: `{ id, email, displayName, avatarUrl: string | null, plan: 'free', createdAt }`. `requestPasswordReset` in Supabase mode passes `redirectTo: ${origin}/auth/reset-password`; in demo mode it returns a local one-time token (15-minute expiry) only when the account exists, and the reset screen accepts the token inline because no email can be sent.

**Error mapping (Supabase):** invalid credentials → `INVALID_CREDENTIALS`; already registered → `EMAIL_IN_USE`; weak password → `WEAK_PASSWORD`; unconfirmed email → `EMAIL_NOT_CONFIRMED`; rate limit → `RATE_LIMITED`; network → `NETWORK`; fallback → `UNKNOWN`.

## 3. BirthdayRepository and MediaRepository

The repository contracts are defined in `src/infrastructure/contracts/repositories.ts`:

```ts
interface BirthdayRepository {
  list(ownerId: string): Promise<BirthdayPageSummary[]>;
  getById(ownerId: string, id: string): Promise<BirthdayPage | null>;
  create(ownerId: string, input: CreateBirthdayPageInput): Promise<BirthdayPage>;
  update(ownerId: string, id: string, patch: UpdateBirthdayPageInput): Promise<BirthdayPage>;
  delete(ownerId: string, id: string): Promise<void>;
  setStatus(ownerId: string, id: string, status: BirthdayStatus): Promise<BirthdayPage>;
  getPublicByShareToken(token: string): Promise<PublicBirthdayPage | null>;
  clearMediaReferences(ownerId: string, pageId: string, mediaId: string): Promise<void>;
  listActivities(ownerId: string): Promise<ActivityEvent[]>;
  recordActivity(event: NewActivityEvent): Promise<void>;
}
```

`UpdateBirthdayPageInput` accepts any of `title`, `recipientName`, `relationship`, `birthdayDate`, `theme`, `settings`, and `sections` (full ordered list). When `sections` is present, the repository replaces/reorders the page's section set.

```ts
interface MediaRepository {
  listByOwner(ownerId: string): Promise<MediaAsset[]>;
  getById(ownerId: string, id: string): Promise<MediaAsset | null>;
  create(ownerId: string, input: CreateMediaInput): Promise<MediaAsset>;
  update(ownerId: string, id: string, patch: UpdateMediaInput): Promise<MediaAsset>;
  delete(ownerId: string, id: string): Promise<MediaAsset>; // returns deleted row for storage cleanup
  reorder(ownerId: string, pageId: string, orderedIds: string[]): Promise<void>;
}
```

### Supabase query shapes

| Method | Operation |
|---|---|
| `list` | `birthday_pages.select('*, media_assets(kind)').eq('owner_id', ownerId).order('updated_at', {ascending:false})` → build summaries |
| `getById` | Three parallel selects (`birthday_pages` by id, `birthday_sections` ordered by display_order, `media_assets` ordered by display_order) |
| `create` | Insert page → bulk insert sections. On section failure, delete the inserted page and rethrow |
| `update` | Update page columns scoped by `owner_id` (no row updated → `NOT_FOUND`) → if `sections` provided: upsert all sections by `id`, delete rows no longer present → fetch aggregate via `getById`. If a section write fails the error surfaces; the working copy stays dirty and retryable |
| `delete` | `delete().eq('id', id).eq('owner_id', ownerId).select('id')`; no row → `NOT_FOUND` |
| `setStatus` | `update({ status, published_at: status === 'published' ? now : null }).eq('id', id).eq('owner_id', ownerId)` then fetch aggregate |
| `getPublicByShareToken` | `rpc('get_public_birthday', { p_token: token })`; `null` if no payload/page; map snake_case `page`, `sections`, `media` (sections sorted by `order`) |
| `clearMediaReferences` | Load page settings → null matching `voiceMediaId`; null matching `musicMediaId` and its `musicTitle` → update only if changed |
| `listActivities` | `activity_events.select('*').eq('owner_id', ownerId).order('created_at', {ascending:false}).limit(30)` |
| `recordActivity` | Insert `activity_events` (`event_type`, message trimmed to 240 chars); failures are logged with `console.warn` and never fail the primary user action |

Media repository query shapes:

| Method | Operation |
|---|---|
| `listByOwner` | `media_assets.select('*, birthday_pages!inner(owner_id)').eq('birthday_pages.owner_id', ownerId).order('created_at', {ascending:false})` |
| `getById` | Same ownership join, `eq('id', id).maybeSingle()` |
| `create` | Verify parent page with `birthday_pages.select('id').eq('id', pageId).eq('owner_id', ownerId)` → insert row by client-generated `id` → return mapped row |
| `update` | Build a patch from `caption` / `displayOrder`; verify ownership through the join; update and return row |
| `delete` | `getById` for ownership → `delete().eq('id', id).select('*').single()` → return the deleted row for storage cleanup |
| `reorder` | Verify page ownership → update each asset's `display_order` by index (`eq('birthday_page_id', pageId)`) → surface the first failure |

All Supabase errors pass through `supabaseErrorToAppError` (`infrastructure/supabase/errors.ts`), which maps PostgREST/network failures to `AppError` codes (`FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `NETWORK`, `UNKNOWN`, …) with friendly messages; raw provider text is never shown in the UI.

## 4. Application Services

### 4.1 `BirthdayService`

| Method | Purpose | Side effects / orchestration |
|---|---|---|
| `list(ownerId)` | Dashboard data | Repository list |
| `getForEditing(ownerId, id)` | Studio/wizard/preview page load | `getById` → batch resolve media URLs → `BirthdayPageView` |
| `createDraft(ownerId, input)` | Start a birthday | Generate UUID + 144-bit share token, default theme/settings/seven sections, repo create, record `created` activity |
| `saveDraft(ownerId, page)` | Editor autosave / wizard step save | Strips resolved `url` fields; persists **page metadata, theme, normalized settings, and sorted/sanitized sections only** — the client-supplied `page.media` array is ignored (media rows change only through `MediaService` / `MediaRepository`), so stale client media can never recreate or delete assets. Returns the resolved updated view |
| `publish(ownerId, id)` | Publish | setStatus `published`, activity `published` |
| `unpublish(ownerId, id)` | Return to draft | setStatus `draft`, activity `unpublished` |
| `archive(ownerId, id)` | Hide from active list + public | setStatus `archived`, activity `archived` |
| `restore(ownerId, id)` | Restore archived to draft | setStatus `draft`, activity `restored` |
| `duplicate(ownerId, id)` | Copy a page | Load source, create new draft aggregate with new ids + token, copy each media object to a new path, create media rows; remap `voiceMediaId`/`musicMediaId` to the new media ids; on failure clean up created rows/objects; activity `duplicated` |
| `remove(ownerId, id)` | Delete permanently | Get media paths, repo delete, storage remove best-effort, activity `deleted` (page id null) |
| `buildPreview(pageView)` | Editor/wizard preview | Pure transform page view → `PublicExperience` (resolved media, sections sorted/visible, voice/music lookup) |
| `getPublicExperience(token)` | Recipient page | Reject malformed token (`isValidShareToken`) → repo `getPublicByShareToken` → resolve media URLs → `PublicExperience`; returns `null` when unpublished/unknown |
| `listLibrary(ownerId)` | Media library page | Load page summaries + each page aggregate, resolve all media URLs in one batch, return items with `pageTitle`, `recipientName`, `pageStatus` sorted by `createdAt` desc |
| `listActivities(ownerId)` | Recent activity | Repository |

Activity writes go through a private `safeRecord` helper: a failed activity insert logs a warning and never fails the primary action.

### 4.2 `MediaService`

| Method | Purpose |
|---|---|
| `upload(ownerId, pageId, file, kind, options?)` | Validate kind/type/size → verify page ownership and the 30-image gallery cap → assign next `order` → optimize images (canvas; GIFs as-is) and probe audio duration → build path `{ownerId}/{pageId}/{assetId}.{ext}` → `storage.put` → `mediaRepository.create` (on failure remove the uploaded object) → resolve URL → `ResolvedMediaAsset` |
| `replace(ownerId, mediaId, file)` | Upload a replacement for an existing image/audio asset (same kind, same caption), remap `voiceMediaId`/`musicMediaId` if they pointed at the old asset, move the new asset into the old `order`, delete the old row/references/object; on failure roll back so the original stays intact |
| `updateCaption(ownerId, mediaId, caption)` | Trim, enforce ≤ 240 characters (`VALIDATION`), repository update |
| `reorder(ownerId, pageId, orderedIds)` | Persist gallery/image order |
| `remove(ownerId, mediaId)` | Repository delete (returns the removed row) → clear page references (`voiceMediaId`, `musicMediaId`, `musicTitle`) → storage remove best-effort → returns the removed asset |
| `resolveMany(assets)` | Batch map `storage_path` → signed URL (`ResolvedMediaAsset[]`) |

`UploadMediaOptions` is `{ caption?: string }`. Image dimensions and audio duration are probed server-side (in the service) from the file itself; audio duration that cannot be probed is stored as `null`.

### 4.3 PublicExperience shape

```ts
interface PublicExperience {
  page: {
    id: string;
    title: string;
    recipientName: string;
    birthdayDate: string | null;
    theme: ThemeConfig;
    settings: BirthdaySettings;
    publishedAt: string | null;
  };
  sections: BirthdaySection[];             // sorted by order, visible only for rendering
  allSections: BirthdaySection[];          // used by editor preview messaging
  gallery: ResolvedMediaAsset[];           // kind=image, ordered
  voice: ResolvedMediaAsset | null;
  music: ResolvedMediaAsset | null;
}
```

## 5. TanStack Query Keys and Invalidation

Keys are defined in `src/shared/constants/query-keys.ts` and accessed as `queryKeys.<group>.<key>(...)`.

| Query key | Hooks | Written / invalidated by |
|---|---|---|
| `['birthdays', ownerId, 'list']` | `useBirthdayList` | Seeded/patched by `createDraft`, status actions, duplicate; invalidated by `createDraft`, duplicate, delete, status actions (via `useInvalidateBirthdays`), the wizard, and when the studio unmounts; library media delete also invalidates it |
| `['birthdays', ownerId, 'detail', id]` | `useBirthdayDetail` | Written by `createDraft`, duplicate, status actions; mirrored live from the studio working copy (`setQueryData` on every store change) and synced after autosave via `useSyncPageCaches`; invalidated by status actions, duplicate, and library media delete; removed by delete; never refetched mid-edit |
| `['birthdays', ownerId, 'activities']` | `useActivities` | Invalidated by createDraft, duplicate, delete, status actions, wizard saves, studio unmount, library media delete |
| `['media-library', ownerId]` | media library hooks (`features/media-library/api/use-library.ts`) | Invalidated by media mutations and by page status actions, duplicate, and delete |
| `['public-birthday', token]` | `usePublicExperience` | Read-only cache for the public route (`staleTime` 5 min in the hook). It is not actively invalidated from creator mutations; a recipient's open tab picks up publish/unpublish on reload/next fetch |

Query defaults (`createQueryClient`, `src/app/providers/app-providers.tsx`): `staleTime: 30_000`, `gcTime: 5 * 60_000`, `refetchOnWindowFocus: false`, query `retry` up to 2 attempts except non-retryable `AppError` codes (`NOT_FOUND`, `FORBIDDEN`, `UNAUTHENTICATED`, `VALIDATION`); mutations `retry: false`. The public experience hook overrides `staleTime` to 5 minutes. Every auth transition (sign in, sign up, demo entry, sign out) calls `queryClient.clear()`.

## 6. End-to-End Flows

### 6.1 Create and publish

```mermaid
sequenceDiagram
    actor C as Creator
    participant W as Wizard
    participant S as BirthdayService
    participant R as Repository
    participant ST as Storage
    participant P as PublicPage

    C->>W: Fill recipient step → Continue
    W->>S: createDraft(ownerId, recipient)
    S->>S: ids, share token, default theme + 7 sections
    S->>R: create(page + sections)
    R-->>S: BirthdayPage
    W->>W: navigate /dashboard/birthdays/:id/wizard?step=2
    loop Steps 2–7
      C->>W: Edit + Continue
      W->>S: saveDraft / media upload / settings update
      S->>R: update
      S->>ST: put media (if any)
    end
    C->>W: Preview step
    W->>W: render PublicExperience (preview mode, resolved signed URLs)
    C->>W: Publish
    W->>S: publish(ownerId, id)
    S->>R: setStatus(published)
    W->>C: Show share link + copy/open buttons
    C->>P: Open /b/:token (or recipient does)
    P->>S: getPublicExperience(token)
    S->>R: rpc get_public_birthday
    R-->>S: published bundle
    S->>ST: resolve signed URLs (storage RLS: published only)
    S-->>P: PublicExperience
```

### 6.2 Editor autosave

```mermaid
sequenceDiagram
    actor C as Creator
    participant UI as Studio panels
    participant ES as Editor store (Zustand)
    participant AS as useAutosave
    participant S as BirthdayService
    participant QC as Query cache

    C->>UI: Change theme color / section text
    UI->>ES: setTheme / updateSectionConfig
    ES->>ES: revision++
    ES-->>UI: saveStatus = dirty
    UI->>UI: Preview re-renders immediately
    AS->>AS: debounce 900ms (AUTOSAVE_DELAY_MS) after last change
    AS->>AS: validateDraftForSave(page)
    alt draft is invalid (e.g. empty title)
      AS->>ES: saveStatus = error with the blocking message
    else valid
      AS->>S: saveDraft(ownerId, snapshot)
      S-->>AS: resolved BirthdayPageView
      AS->>ES: markSaved(revision, savedPage)
      AS->>QC: mirror saved page into detail cache
    end
    alt revision advanced during save
      AS->>AS: immediately loop and save newer edits
    end
    alt save fails
      AS->>ES: saveStatus = error, keep working copy
      UI-->>C: "Not saved" + Try again
    end
```

Additional rules in `use-autosave.ts`:

- **Serialized saves:** one request in flight at a time; newer edits are persisted by a follow-up loop through the same `flush`.
- **No clobbering:** `hydrate` refuses to overwrite the working copy of the same page while it has unsaved edits; `markSaved` only replaces the local page when its revision is still the latest; `markSaveError` ignores errors older than what has already been saved.
- **Preview / Publish / Unpublish flush first:** "Preview" and publish await `flush()`; publish refuses to continue when flushing fails or the draft still has validation or publish-readiness issues (the dialog lists them). Unpublish also flushes pending edits before changing status.
- **`applyServerPage(saved)`** applies the server response after publish/unpublish/archive/restore without discarding newer unsaved text edits (it then adopts only `status`, `publishedAt`, `shareToken`, `updatedAt`).
- **Unmount:** leaving the studio best-effort flushes pending changes and invalidates `list` + `activities`; `beforeunload` warns while revision > savedRevision.
- **Media actions:** adding/removing/reordering/captioning media goes through `MediaService`; `replaceMediaAsset` does not mark the page dirty because the service already persisted the replacement.

### 6.3 Media upload

1. UI validates immediately for instant feedback (type/size) and displays a queue item.
2. `MediaService.upload` validates again, optimizes images (except GIF) using an offscreen canvas/`createImageBitmap`, producing WebP (fallback JPEG) if needed.
3. Storage `put` at `{ownerId}/{pageId}/{assetId}.{ext}`.
4. Repository inserts the metadata row. If the insert fails, the uploaded object is removed best-effort and the error is returned.
5. Service resolves a signed URL and returns `ResolvedMediaAsset`.
6. UI updates the editor store (`addMedia`) and mirrors the current page into the detail cache (studio); the wizard keeps its own local page state and updates it from the mutation result. Media-panel and library actions invalidate `['media-library', ownerId]` and the affected page caches as needed.
7. When a page is deleted, `MediaService.remove` deletes the media row, clears `voiceMediaId`/`musicMediaId`/`musicTitle` references on the owning page, and removes the stored object. `replace` swaps an audio or image asset in place, remaps voice/music references, and rolls back on failure so the original stays intact.

Audio duration is probed in `MediaService.upload`; if it cannot be determined it is stored as `null` and the UI tolerates it.

### 6.4 Public experience bootstrap

1. Router matches `/b/:shareToken`; `PublicBirthdayPage` validates the token shape, sets `noindex`, and renders a themed loading shell.
2. `usePublicExperience(token)` calls `BirthdayService.getPublicExperience(token)`.
3. The service rejects malformed tokens (`isValidShareToken`: `/^[A-Za-z0-9_-]{24}$/`) before any query. The Supabase adapter then calls the `get_public_birthday` RPC. `null` → neutral not-found state ("This celebration isn't available.").
4. The service resolves signed URLs for gallery, voice, and music in one batch call and builds the `PublicExperience` payload (`sections` visible-only, `allSections`, `gallery`, `voice`, `music`).
5. `PublicExperience` renders the cover (`ExperienceIntro`: "Happy birthday, {recipientName}." with an "Open your surprise" button). Nothing plays automatically; the music dock and `<audio preload="none">` only mount after the recipient begins.
6. Clicking "Open your surprise" reveals the chapter flow in the scroll container (Opening note → envelope → cake → gallery → voice → letter → closing) with scroll-reveal motion, and the background-music dock appears bottom-corner. Music starts **only** when the recipient taps the music button; `AbortError` from pausing before playback starts is treated as a normal pause, not an error. While the voice note plays, music volume ducks (22% of the chosen volume). The cake's confetti burst fires when all candles are blown out (or via the celebration control) and is disabled when the theme's motion is `minimal` or the user prefers reduced motion.
7. Closing offers "Replay from the beginning", which pauses/resets audio and returns to the cover.

Unknown tokens, unpublished drafts, archived pages, and malformed tokens all resolve to the same not-found screen. No owner data is exposed.

### 6.5 Duplicate and delete

- **Duplicate:** (studio card action / `useDuplicateBirthday`) loads the source with media; builds a clone aggregate with fresh UUIDs, title `duplicateTitle(...)` ("Copy of …" capped at 120 chars), draft status, new share token, `publishedAt: null`; copies every media object from `{owner}/{sourcePage}/…` to `{owner}/{newPage}/{newAsset}.{ext}`; creates the clone page, sections and media rows; remaps `voiceMediaId`/`musicMediaId` to the cloned media ids; records activity `duplicated` on the new page. If copying or inserting fails, it deletes the created page row and copied storage objects. The UI then navigates to the clone's studio.
- **Delete:** fetch page + media; delete the page row (cascade removes sections/media rows); delete storage objects best-effort; record `deleted` activity (page id null). Removing the page from the detail cache, list, activities, and library caches is handled by `useDeleteBirthday` / `useInvalidateBirthdays`.

### 6.6 Local demo mode flows

The mock backend implements the same contracts against in-memory objects persisted to `localStorage` (`dearly.local.db.v1`) after each mutation; media blobs live in IndexedDB (`dearly-local-media`). `MockMediaStorage.resolveUrls` reads blobs from IndexedDB and returns cached `blob:` object URLs (revoked when removed). `getPublicByShareToken` returns the page aggregate only if status is `published`, enforcing the same privacy rule as RLS. Mock auth hashes passwords with PBKDF2 (100,000 iterations, SHA-256) and stores sessions under `dearly.local.session.v1`. The demo account (`demo@dearly.app` / `dearly-demo`) seeds four sample pages with generated SVG illustrations and synthesized WAV audio once (guarded by the reset key `dearly.local.reset.v1`). Signing up creates an empty workspace; the demo button and demo labels are shown only in mock mode.

## 7. Validation Boundaries

| Rule | Where enforced |
|---|---|
| Auth fields (email format, password ≥ 8 with letter + number, name 1–60) | Zod schemas (form) + service/gateway |
| Birthday metadata: title 2–120, recipient 1–80, relationship ≤ 40, date valid and not in the future | Zod schema + DB constraints (lengths, date type) |
| Section text limits | Editor inputs `maxLength` + Zod section schemas + DB `jsonb` size sanity |
| Theme shape | `themeConfigSchema` on write; `normalizeTheme` fallback on read (forward/backward compatibility) |
| Media type/size | Client validation util + upload service (same function) + bucket MIME/size limits |
| Caption ≤ 240 | UI + service |
| Share token format `/^[A-Za-z0-9_-]{24}$/` | Route page validation before query; invalid → not-found |
| Color values `#RRGGBB` | Color utilities/schema; invalid values fall back to preset defaults |

## 8. Test Seams

- Pure domain utilities (`shared/utils/date.ts`, `features/themes/model`, `features/birthdays/utils`, schemas) are tested directly.
- Components accept data and callbacks as props where practical, allowing tests without the backend.
- `services` singleton can be mocked with `vi.mock('@/infrastructure', ...)` for hook tests.
- E2E runs in mock mode against the production build served by `vite preview` on port 5273 (`playwright.config.ts` sets empty Supabase env vars and `reuseExistingServer: false`); localStorage/IndexedDB persist across navigations in the browser context, giving realistic wizard → editor → publish → public verification without external services. `PLAYWRIGHT_CHANNEL=chrome` reuses an installed Chrome when Playwright's bundled browser is unavailable.
- The demo backend suite (`src/test/infrastructure/mock-backend.test.ts`) is the contract-parity seam: it exercises ownership isolation, the "saveDraft never touches media rows" rule, publishing lifecycle, media reference cleanup, duplicate/delete compensation, and the seed.
