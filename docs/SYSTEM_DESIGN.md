# Dearly — System Design

> Birthday Experience Creator · Product & Technical System Design  
> Status: Accepted for MVP · Last updated: 2026-12-27

## 1. Product Summary

Dearly is a creator product for making personal digital birthday experiences. A creator signs in, builds a birthday page for someone they care about, customizes its design and content, previews the recipient's experience, and publishes it to an unguessable public link.

The recipient opens `/b/:shareToken` without an account and moves through a designed sequence: an elegant opening, a personal note, an interactive envelope, a cake with candles to blow out, a gallery, a voice message, background music, a letter, and a closing moment.

Dearly is **not** a generic greeting-card generator. It is a small SaaS-style product with:

- A creator workspace (overview, birthday projects, calendar, media library, settings).
- A guided nine-step creation flow.
- A section-based page editor with live preview and autosave.
- A public experience renderer driven by data, not hard-coded templates.
- A secure multi-tenant data layer with owner-only private drafts and tokenized public access.

No AI features, AI APIs, or AI keys exist anywhere in the product.

## 2. Goals and Non-Goals

### Goals

1. Let a first-time creator publish a complete, emotionally resonant birthday page in minutes.
2. Make every visible part of the public experience editable without code.
3. Keep the public experience fast, mobile-first, keyboard accessible, and respectful of `prefers-reduced-motion`.
4. Keep private drafts private and expose only intentionally published content through unpredictable share tokens.
5. Make new sections, themes, media types, and dashboard tools additive rather than invasive.
6. Work immediately in local demo mode and become a real multi-user product by adding two environment variables for Supabase.

### Non-Goals (MVP)

- Payments, subscriptions, or billing (the architecture leaves room for a plan/entitlement boundary).
- Custom domains, native mobile apps, or server-rendered SEO pages.
- Multi-user collaboration or real-time co-editing.
- Sending email/SMS invitations, RSVP tracking, or event scheduling.
- AI generation of copy, images, or voice.
- A general-purpose page builder for arbitrary content types.
- Real cross-device sync in local demo mode. Local mode is a development and evaluation adapter only.

## 3. Users and Jobs

| Persona | Job to be done | Key surfaces |
|---|---|---|
| Creator (primary) | Make a memorable gift for someone without design skills | Auth, dashboard, wizard, editor |
| Recipient / visitor | Open a link on a phone and feel celebrated | `/b/:shareToken` |
| Future developer | Add a section, theme, or dashboard tool without touching existing features | Feature folders, registries, contracts |
| Operator / developer | Configure Supabase, run migrations, verify security and tests | `supabase/`, `.env.example`, docs |

## 4. Core Product Capabilities

### 4.1 Authentication
Email/password sign-up, sign-in, sign-out, persistent sessions, password recovery, and protected creator routes. Visitors to public pages never authenticate. Supabase Auth is the production identity provider.

### 4.2 Dashboard
Overview metrics (active pages, published, drafts, birthdays within 30 days), upcoming birthdays, recent projects, activity feed, and a status-filterable project list (status tabs + recency ordering; free-text search remains a documented follow-up). Actions: create/continue in the wizard or studio, preview, publish/unpublish, duplicate, archive/restore, delete (with confirmation).

### 4.3 Creation Wizard
Nine steps: Recipient → Details → Theme → Photos → Voice → Music → Message → Preview → Publish. Progress is saved to a real draft on every step transition. Leaving and returning resumes the draft; no fake progress is stored only in the browser.

### 4.4 Page Editor
A dedicated full-screen studio with four panel tabs:

- **Content**: page metadata and per-section text fields, plus the section list with visibility toggles and ordering for the seven experience sections.
- **Design**: theme preset, colors (with WCAG contrast feedback), typography, background, corner style, motion level.
- **Media**: image gallery management and voice/music audio management (slots, captions, reorder, remove, replace audio, volume).
- **Details**: names and date, page overview (status, created/published, share link), and a shortcut into the wizard.

A live preview renders the real public experience (desktop/phone framing on large screens; a dedicated full-page preview route on smaller screens). Edits autosave (debounced 900 ms) with an explicit save state and retry path; Preview, Publish, and Unpublish flush pending edits first.

### 4.5 Media Management
- Images: multi-file selection, drag-and-drop, client-side validation and optimization, preview, caption editing, reordering, removal (up to 30 per gallery).
- Audio: file upload and in-browser voice recording (`MediaRecorder`), preview playback, in-place replace, removal, separate background music and voice slots (one of each per page).
- Clear failure states for unsupported formats, oversize files, microphone permission denial, and upload/network failures.

### 4.6 Public Experience
`/b/:shareToken` loads only a published page. The experience is composed from ordered, visible sections plus page-level theme and audio settings:

1. Opening cover (intro, always present, not a reorderable section).
2. Opening note.
3. Envelope gift.
4. Birthday cake with candles.
5. Photo gallery with accessible lightbox.
6. Voice message player.
7. Background music control (page-level, starts only after user interaction).
8. Letter.
9. Closing moment with replay and celebration.

### 4.7 Birthday Calendar and Media Library
- Calendar lists upcoming birthdays for the creator's active pages, groups "today", "this week", "this month", "later", shows days remaining, and links to edit.
- Library aggregates images and audio across pages with search, type filters (All / Photos / Audio), inline image thumbnails and audio preview players, confirmed deletion that cleans up page references, and quick access to the owning page's studio.

## 5. System Context

```mermaid
flowchart LR
    Creator([Creator]) -->|HTTPS| SPA[Dearly React SPA]
    Visitor([Recipient / Visitor]) -->|Public link| SPA
    SPA -->|Auth, Postgres, Storage via HTTPS| SB[(Supabase)]
    SB --> Auth[Supabase Auth]
    SB --> DB[(PostgreSQL + RLS)]
    SB --> Storage[(Private Storage Bucket)]
    SPA -.->|Local demo mode only| Local[(localStorage + IndexedDB)]
```

The SPA is the only application tier. There is no custom server. Supabase supplies authentication, relational data, row-level security, RPC, and object storage. In local demo mode a browser-resident adapter implements the same contracts; the UI clearly labels this mode and never claims cross-device persistence.

## 6. Architectural Principles

1. **Modular monolith, feature-first.** Each product capability owns its UI, state, schemas, and domain types. Features expose narrow public entry points.
2. **Dependency direction is inward.** UI → feature hooks/services → repository & storage contracts → adapters (Supabase or local). UI never imports a database client.
3. **Data contracts are explicit.** Domain models are camelCase TypeScript types. Mappers convert between them and snake_case database rows.
4. **Two backends, one product.** Every backend implements the same contracts. Mode is selected once at startup from environment configuration.
5. **Server state vs client state are separate.** TanStack Query owns all remote/persisted server state. Zustand owns auth snapshot, editor working copy, and UI preferences. React Hook Form owns form drafts.
6. **Sections are data; renderers are registered components.** Adding a section type means extending a union, a config map, a default factory, an editor, and a renderer.
7. **Themes are tokens, not templates.** A theme resolves to CSS custom properties and data attributes consumed by the public renderer and previews.
8. **Secure by default.** Owner-only RLS on tables, private media bucket, security-definer public RPC keyed by share token, and no client-side service-role secrets.
9. **Accessible by default.** Native interactive elements, semantic landmarks, visible focus, labelled controls, accessible primitives for dialogs/menus/tabs, reduced-motion support, and contrast feedback for custom colors.
10. **Small abstractions.** No generic form engine, state framework, or dependency-injection container. Thin registries and plain functions where they pay for themselves.

## 7. High-Level Architecture

```mermaid
flowchart TB
    subgraph App["app/ — composition root"]
        Router[Router + lazy routes]
        Providers[Providers: Query, Auth, Tooltip, Toaster, Theme]
        Layouts[Layouts: Auth, Dashboard, Studio, Public]
    end

    subgraph Features
        AuthF[authentication]
        Dash[dashboard]
        Birth[birthdays]
        Wizard[birthday-editor / wizard]
        Editor[birthday-editor / studio]
        Public[public-experience]
        Media[media-library]
        Themes[themes]
        Cal[birthday-calendar]
    end

    subgraph Shared["shared/ — design system & primitives"]
        UI[ui primitives]
        Comp[components: AudioPlayer, EmptyState, etc.]
        Hooks[hooks: debounce, media query, reduced motion]
        Utils[utils: dates, colors, cn, files]
    end

    subgraph Infra["infrastructure/ — adapters & contracts"]
        Contracts[contracts + Backend interface]
        Supa[Supabase adapter]
        Mock[Mock adapter]
        Services[application services]
    end

    App --> Features
    Features --> Shared
    Features -->|hooks/services only| Services
    Services --> Contracts
    Supa -.implements.-> Contracts
    Mock -.implements.-> Contracts
```

### Layer Responsibilities

| Layer | Owns | Must not |
|---|---|---|
| `app/` | Providers, router, layouts, error boundaries, route guards | Contain business rules |
| `features/*/components` | Rendering and local interaction | Call storage/database clients directly |
| `features/*/hooks`, `api` | Query/mutation wiring, feature orchestration | Embed raw SQL/PostgREST shapes deep in UI |
| `features/*/model`, `schemas`, `utils` | Domain types, Zod schemas, pure logic | Import React components or adapters |
| `infrastructure/services` | Use-case orchestration (upload→optimize→store→row, publish, duplicate, resolve URLs) | Render UI |
| `infrastructure/contracts` | Interfaces for data/auth/storage + `Backend` shape | Depend on React |
| `infrastructure/supabase` | Row mapping, RLS-aware queries, RPC, storage, auth | Leak raw rows into the UI |
| `infrastructure/mock` | Local demo backend using localStorage + IndexedDB, demo seed | Be presented as production persistence |
| `shared/ui` | Accessible design-system primitives | Know about birthdays or auth |
| `shared/utils` | Pure helpers (dates, colors, file validation, share tokens) | Hold mutable app state |

## 8. Module Boundaries and Extensibility

### 8.1 Birthday page aggregate

`BirthdayPage` is the central domain aggregate: metadata, theme, settings, ordered sections, and media assets. Repositories load and save it as an aggregate; list operations return a lightweight `BirthdayPageSummary`.

### 8.2 Section extension recipe

To add a new section (for example, "Reasons I Love You"):

1. Add its id to `SECTION_TYPES` and a typed config entry in `SectionConfigMap`.
2. Add a default factory entry in `defaultSections`.
3. Register an editor component in the section-editor registry.
4. Register a renderer in the public section renderer registry.
5. Add an icon in the icon map and, if needed, a Supabase section-type check constraint migration.
6. Add tests for defaults and rendering.

No existing section renderer or editor needs modification. Section configs are stored as JSONB so new config fields need no schema migration; only new section type names require updating the `CHECK` constraint.

### 8.3 Theme extension recipe

Themes are `ThemeConfig` values. Adding a preset is adding one object to `THEME_PRESETS`; adding a background or font option is adding a union member plus a CSS rule/attribute mapping. The renderer reads resolved CSS variables, not preset ids, so custom colors work everywhere.

### 8.4 Future features

| Future capability | Extension point |
|---|---|
| New media types (video, GIF notes) | Extend `MediaKind`, MIME allow-list, service validator, renderer components |
| New dashboard widgets | Add a widget component and query hook; overview composes widgets |
| Subscription plans | Add `plan`/entitlements to profile domain + service policy guard; UI gates features behind a policy result |
| Custom domains | Replace share-link resolver at the edge/reverse proxy; public route stays token-based |
| Invitations/events | Add new page type alongside birthdays sharing media, theme, and public experience primitives |
| Server-side public rendering | Consume the same `get_public_birthday` RPC / `PublicExperience` contract |

## 9. Route Structure

| Route | Access | Purpose |
|---|---|---|
| `/` | Public | Marketing landing; redirects authenticated creators to dashboard |
| `/auth/sign-in` | Guests | Sign in, demo entry |
| `/auth/sign-up` | Guests | Create account |
| `/auth/forgot-password` | Guests | Request recovery |
| `/auth/reset-password` | Guests / recovery session | Set a new password |
| `/dashboard` | Creator | Overview |
| `/dashboard/birthdays` | Creator | All birthday projects |
| `/dashboard/calendar` | Creator | Upcoming birthdays |
| `/dashboard/library` | Creator | Media library |
| `/dashboard/settings` | Creator | Profile, appearance, workspace info |
| `/dashboard/birthdays/new` | Creator | Wizard step 1 → creates draft |
| `/dashboard/birthdays/:id/wizard` | Owner | Remaining wizard steps |
| `/dashboard/birthdays/:id/edit` | Owner | Full-screen editor studio |
| `/dashboard/birthdays/:id/preview` | Owner | Full draft preview experience |
| `/demo` | Public | One-click live demo entry (demo mode only; signs into the seeded workspace) |
| `/b/:shareToken` | Public | Published recipient experience |
| `*` | Public | Not found |

Unknown or unpublished tokens receive the same friendly "This celebration isn't available" screen so token probing reveals nothing about drafts.

## 10. State Management Strategy

| State | Tool | Location | Notes |
|---|---|---|---|
| Auth snapshot | Zustand | `features/authentication/store` | Hydrated from `AuthGateway.getCurrentUser()` + `onAuthStateChange` subscription |
| Server data | TanStack Query | Feature `api` hooks | Query keys scoped by owner; cache invalidation on mutations |
| Editor working copy | Zustand | `features/birthday-editor/store` | Holds resolved page, dirty revision, save status, active panel/device |
| Wizard step & forms | URL query + RHF + local state | Wizard route | Draft persisted in backend on every step save |
| UI theme (light/dark/system) | Zustand persist | `features/themes/store` | Applies `.dark` on `<html>` |
| Form state | React Hook Form + Zod | Auth, wizard, editor text fields | Inline, accessible messages |
| Filters/search | URL search params | Dashboard, library, calendar | Shareable and back-button friendly |
| Media blobs | IndexedDB (demo) / Storage (Supabase) | Infrastructure | Only resolved URLs enter components |

## 11. Security and Privacy Design

- **Authentication:** Supabase Auth (production). Sessions are managed by the Supabase client and subscribed to by the auth store.
- **Authorization:** Every table has RLS enabled. Owners can select/insert/update/delete only rows whose parent page belongs to `auth.uid()`. There are no anonymous table policies.
- **Public read path:** One `SECURITY DEFINER` RPC, `get_public_birthday(p_token text)`, returns a JSON bundle only when the token matches a page whose status is `published`. It excludes `owner_id` and unrelated private fields.
- **Share tokens:** 18 random bytes from `crypto.getRandomValues`, base64url encoded (24 chars, 144 bits). Unique-indexed. Never derived from IDs or recipient names.
- **Storage:** Private bucket `birthday-media`. Authenticated owners write only under a path prefixed with their user id. Public media access is granted only via storage RLS when the object is referenced by a published page; the public client requests short-lived signed URLs for the paths returned by the RPC. Draft media cannot be signed anonymously.
- **Secrets:** Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are exposed to the SPA. RLS is the security boundary. Service-role keys never appear in frontend code or `.env.example`.
- **Search engines:** Public pages are intentionally unlisted; the public route sets `noindex` while mounted. This is not a substitute for access control.
- **Privacy communication:** Publishing UI explains that anyone with the link can open the experience; share links are only generated/shown for published pages in the dashboard. Draft preview stays behind authentication.
- **Input handling:** Zod validation on forms and service boundaries; React escapes rendered text; no `dangerouslySetInnerHTML` for user content. URLs are not user-supplied except storage paths; signed URLs are generated by storage.
- **Local demo mode:** Data stays in this browser profile. Passwords are salted/hashed locally only to avoid plaintext at rest, but local storage is not a production security boundary. The UI labels the mode as demo, and documentation states it does not sync across devices.

## 12. Error Handling and Loading Model

- A single `AppError` shape (`code`, `message`, optional `cause`) normalizes backend failures into user-safe messages.
- Route-level `RouteErrorBoundary` shows a branded recovery screen; an app-level error boundary wraps providers.
- Async surfaces always model **loading** (skeletons mirroring layout), **empty** (meaningful copy + primary action), **error** (message + retry), and **success**.
- Mutations use toast feedback for background operations and inline errors for forms.
- Media uploads validate before work starts, show per-file progress/error, and never block unrelated UI.
- Save failures in the editor preserve the working copy and expose retry; draft data is not discarded.

## 13. Accessibility and Motion

- Landmarks, heading hierarchy, labelled inputs, `aria-describedby` for hints/errors, `aria-live` for save status/toasts, and visible `:focus-visible` rings.
- Radix primitives for Dialog, Dropdown, Tabs, Tooltip, and Switch provide focus trapping, escape handling, roving focus, and ARIA wiring.
- Interactive experience elements (envelope, candles, gallery thumbnails, audio controls) are real buttons with labels and keyboard activation.
- Custom theme colors are checked for contrast in the editor; warnings are shown when text/background or accent/background pairs fall below WCAG AA.
- `prefers-reduced-motion`: Motion transitions collapse to fades/none, confetti is suppressed, smooth scrolling becomes instant, and CSS animations are disabled.
- Intro and music never autoplay sound. Playback begins only from a user gesture.

## 14. Performance Model

- Route-level code splitting with `React.lazy` for studio, wizard, public experience, and secondary dashboard pages.
- Local font packages (no runtime Google Fonts request); font-display swap.
- Images optimized client-side (resize longest edge to 2000px, JPEG/WebP encode) before upload; galleries use `loading="lazy"`, `decoding="async"`, explicit aspect ratio containers, and signed URLs resolved in one batch request.
- Query caching avoids refetch storms; editor media updates patch cached data.
- Animations use transform/opacity and Motion's `LazyMotion`-friendly patterns where practical; confetti runs on a single canvas and only on user actions.
- Cleanup of object URLs (demo storage cache), audio elements, media recorders, timers, and event listeners on unmount.

## 15. Assumptions and Risks

| Assumption / risk | Decision / mitigation |
|---|---|
| Supabase project is not yet provisioned | Ship local demo backend + full SQL migrations and env template; UI labels demo mode. |
| Autoplay is blocked by browsers | Music is opt-in by gesture; music control is always reachable. |
| Microphone recording support varies | Feature-detect `MediaRecorder` + `getUserMedia`; allow file upload fallback; clear messages. |
| Client-side only multi-step writes are not transactional | Repository compensates on partial create/duplicate failure; documented in ADR. Acceptable for MVP scale. |
| Signed URL expiry during long sessions | 6-hour expiry; public page refreshes on reload. Preview re-resolves on load. |
| Arbitrary custom colors could hurt readability | Editor shows live contrast badges/warnings; presets are AA-oriented. |
| Section type constraint in SQL | Documented migration step when adding a new section type. |

## 16. Definition of Done (MVP)

A creator can sign up/in, create a draft, complete the wizard, customize design and content, manage images and audio, preview the real experience, publish, and share a link that opens for an anonymous visitor. Drafts and media are protected by RLS and storage policies. Core logic and critical journeys are covered by tests. Setup, architecture, and deployment are documented.
