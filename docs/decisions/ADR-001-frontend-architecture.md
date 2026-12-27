# ADR-001 — Feature-Based Frontend Modular Monolith with a Backend Adapter Boundary

- **Status:** Accepted
- **Date:** 2026-12-27
- **Deciders:** Dearly engineering
- **Related:** `docs/ARCHITECTURE.md`, `docs/DATA_MODEL.md`, `docs/API_AND_DATA_FLOW.md`

## Context

Dearly is a new React product with no existing repository. It must be a production-quality, extensible creator platform, not a one-off birthday page. Constraints:

1. The product must run and be testable immediately, even before a Supabase project exists.
2. Production must use Supabase Auth, PostgreSQL, Storage, and RLS without building a custom server.
3. The product will grow with new sections, themes, media types, dashboard tools, and eventually plans/custom domains.
4. A junior developer should be able to navigate the codebase; architecture must avoid unnecessary abstraction.
5. Private drafts must remain private; public access must be limited to published pages via unpredictable links.

The main decisions are: (a) how to structure frontend code, (b) how UI talks to data, (c) how the product works without a configured backend, and (d) how public access is exposed securely.

## Decision

### 1. Feature-based modular monolith

Organize by product capability (`authentication`, `dashboard`, `birthdays`, `birthday-editor`, `public-experience`, `media-library`, `themes`, `birthday-calendar`) with a composition root in `src/app`, generic primitives in `src/shared`, and backend code in `src/infrastructure`.

Within a feature: `components/`, `hooks/`, `api/`, `model/`, `schemas/`, `store/`, `pages/` as needed. Domain models and pure utilities do not import React, router, or infrastructure.

### 2. State separation

- **TanStack Query** for server/persisted state (lists, details, public experiences, media library).
- **Zustand** for cross-component client state: auth snapshot, editor working copy, UI theme preference.
- **React Hook Form + Zod** for form state and validation.
- **URL search params** for shareable filters/tabs.
- **Local component state** for everything else.

### 3. Repository + Storage + Service boundary with two adapters

UI components never import Supabase. Feature hooks call application services (`BirthdayService`, `MediaService`). Services depend on contracts (`BirthdayRepository`, `MediaRepository`, `MediaStorage`, `AuthGateway`). Two adapters implement the contracts:

- **Supabase adapter** — production path.
- **Local mock adapter** — localStorage + IndexedDB, explicitly labeled demo mode.

At startup `src/infrastructure/index.ts` selects the adapter based on presence of `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Services are backend-agnostic. Tests run against the local adapter or mock services.

### 4. Section/theme registries

Birthday sections are typed data (`SectionType` + `SectionConfigMap`) rendered by a registry of components and edited by a registry of editors. Themes are `ThemeConfig` values resolved to CSS custom properties + data attributes; stored themes do not encode templates. Adding a section/theme is additive.

### 5. Secure public access boundary

- Owner-only RLS on all tables; no anonymous table access.
- One `SECURITY DEFINER` RPC `get_public_birthday(p_token)` returns the published bundle only.
- Private storage bucket; storage SELECT policy permits signing objects only when they belong to a published page (`is_published_media`). Owner writes are restricted to the `{auth.uid()}/...` prefix.
- Public pages use 144-bit random share tokens.

## Alternatives Considered

| Option | Why not chosen |
|---|---|
| **Single global `components/`, `hooks/`, `services/` folders organized by type** | Easy at first, but couples unrelated features and degrades as sections, templates, and dashboard tools grow. Feature folders keep change surface local. |
| **UI calls Supabase client directly** | Fastest prototype path, but spreads PostgREST shapes, error handling, and storage mechanics across components; makes tests and future backend changes expensive. Services/repositories centralize this. |
| **Custom backend (Node/Express/Nest) in front of Postgres** | Adds hosting, auth, deployment, and security surface with no MVP requirement that Supabase cannot satisfy. Supabase RLS + RPC covers the needs. Could be introduced later behind the same service contracts if needed. |
| **Redux Toolkit / XState for all state** | More ceremony than needed. Server data belongs in TanStack Query; editor working copy fits Zustand; forms fit RHF. |
| **Mock-only prototypes for data features** | Would make the product a nonfunctional demo. Real Supabase adapter + migrations are delivered alongside the mock adapter. |
| **Public bucket for media** | Simplest URLs, but exposes draft media to anyone who knows/guesses a path and does not meet the "intentionally published" requirement. Private bucket + RLS-authorized signed URLs is chosen. |
| **Anonymous SELECT policies on published rows** | RLS cannot restrict anon queries to a single share token; a visitor could enumerate published pages. RPC keyed by token avoids this. |
| **Single JSON document for the whole page in one table** | Simplest writes, but poor for counts, per-media metadata, future features, and constraints. Normalized sections/media tables with JSONB only for flexible config gives a better balance. |
| **One monolithic page-builder engine with drag-and-drop freeform layout** | Overengineered for an emotional guided experience; harms mobile quality and accessibility. Ordered section composition is sufficient and extensible. |
| **Iframe-based preview** | Extra routing/state duplication and harder real-time updates. The public renderer runs directly in preview mode with scoped CSS and a fixed-height scroll container. |

## Consequences

### Positive
- Local demo mode enables immediate use, offline development, deterministic component/E2E tests, and UI evaluation without credentials.
- Replacing or adding a backend adapter is contained.
- New sections/themes are additive and colocated.
- Clear ownership of security rules in SQL migrations and adapter boundaries.
- Server state, editor state, and form state each use the tool best suited to them.

### Negative / trade-offs
- Two backend implementations must stay contract-compatible; mapper tests and shared domain types reduce drift.
- Multi-step backend writes (create page + sections, duplicate with media copies) are not transactional across client calls; explicit compensation logic is required and documented.
- Local demo mode cannot provide real email delivery, cross-device sync, or true public sharing; the UI labels it clearly and does not pretend otherwise.
- Some mapping boilerplate between snake_case rows and camelCase domain objects.
- The public RPC and storage helper functions must be carefully reviewed; a security regression here is high impact. The RLS verification checklist is part of the README.

## Follow-ups

- Add integration tests against a Supabase branch database in CI when a project is provisioned.
- Consider SQL functions for atomic page creation/duplication if partial-failure telemetry shows real issues.
- Revisit pagination and cursor-based queries when a creator has hundreds of pages.
- Add orphaned-storage cleanup job for failed/partial deletes.
