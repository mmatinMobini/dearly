# Dearly — Data Model, Security, and Persistence

> Database: Supabase PostgreSQL · Storage: Supabase Storage · Auth: Supabase Auth  
> Migration source of truth: [`supabase/migrations/`](../supabase/migrations/)

## 1. Entity Relationship Diagram

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "has profile"
    AUTH_USERS ||--o{ BIRTHDAY_PAGES : "owns"
    BIRTHDAY_PAGES ||--o{ BIRTHDAY_SECTIONS : "contains"
    BIRTHDAY_PAGES ||--o{ MEDIA_ASSETS : "stores metadata for"
    BIRTHDAY_PAGES ||--o{ ACTIVITY_EVENTS : "records"

    PROFILES {
        uuid id PK "references auth.users"
        text display_name
        text avatar_url
        text plan "default 'free' (future)"
        timestamptz created_at
        timestamptz updated_at
    }

    BIRTHDAY_PAGES {
        uuid id PK
        uuid owner_id FK "auth.users.id"
        text title
        text recipient_name
        text relationship
        date birthday_date
        text share_token UK "24-char base64url"
        text status "draft | published | archived"
        jsonb theme
        jsonb settings
        timestamptz published_at
        timestamptz created_at
        timestamptz updated_at
    }

    BIRTHDAY_SECTIONS {
        uuid id PK
        uuid birthday_page_id FK
        text section_type "opening | gift | cake | gallery | voice | letter | closing"
        jsonb config
        boolean visible
        integer display_order
        timestamptz created_at
        timestamptz updated_at
    }

    MEDIA_ASSETS {
        uuid id PK
        uuid birthday_page_id FK
        text kind "image | audio"
        text storage_path
        text mime_type
        text file_name
        bigint size_bytes
        integer width
        integer height
        numeric duration_seconds
        text caption
        integer display_order
        timestamptz created_at
        timestamptz updated_at
    }

    ACTIVITY_EVENTS {
        uuid id PK
        uuid owner_id FK
        uuid birthday_page_id FK "nullable, set null on delete"
        text event_type
        text message
        timestamptz created_at
    }
```

## 2. Design Decisions

1. **One aggregate, normalized storage.** `birthday_pages` stores page-level fields, theme, and settings. Sections and media are separate tables so ordering, querying, counts, and future per-row features (e.g., captions, media metadata) are straightforward. The repository rehydrates the aggregate.
2. **JSONB for theme, settings, and section config.** These are flexible, versionable documents owned by the page/section. They are always read/written whole with the aggregate and are not queried relationally. New config fields do not need migrations.
3. **Typed section enum via `CHECK`.** Section types are constrained to known values. Adding a section type requires a small migration (documented extension recipe).
4. **Client-generated UUIDs.** Page, section, and media ids are generated with `crypto.randomUUID()` before insert. This lets storage paths include ids and simplifies optimistic/ordered operations.
5. **Share token is separate from id.** The public URL uses a 144-bit random token; ids never appear publicly.
6. **Media references live in page fields/settings.** Gallery = all `image` assets for the page ordered by `display_order`. Voice = `settings.voiceMediaId`; background music = `settings.musicMediaId`. Deleting a media asset clears matching settings references through the service.
7. **Private media bucket + signed URLs.** `birthday-media` is not public. Owners and anonymous visitors with a published page can obtain short-lived signed URLs only for authorized objects.
8. **No anonymous table access.** Public pages are read exclusively through `get_public_birthday(p_token)`.

## 3. Table Definitions

### 3.1 `profiles`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | uuid | PK, FK → `auth.users(id)` ON DELETE CASCADE | Same as auth user id |
| `display_name` | text | NOT NULL, length 1–80 | Defaults from signup metadata or email local part |
| `avatar_url` | text | NULL | Reserved |
| `plan` | text | NOT NULL DEFAULT `'free'` | Reserved for future subscription plans |
| `created_at` | timestamptz | NOT NULL DEFAULT now() | |
| `updated_at` | timestamptz | NOT NULL DEFAULT now() | Trigger-maintained |

Created automatically by trigger `handle_new_user()` on `auth.users` insert. `display_name` comes from `raw_user_meta_data->>'display_name'` or `split_part(email,'@',1)`.

### 3.2 `birthday_pages`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | uuid | PK | Client-generated |
| `owner_id` | uuid | NOT NULL, FK → `auth.users(id)` ON DELETE CASCADE | Tenant key |
| `title` | text | NOT NULL, length 1–120 | Internal + experience title |
| `recipient_name` | text | NOT NULL, length 1–80 | |
| `relationship` | text | NULL, length ≤ 40 | e.g. Partner, Friend, Mom |
| `birthday_date` | date | NULL | Full date of birth/celebration; countdown uses month/day |
| `share_token` | text | NOT NULL, UNIQUE, length 24 | base64url, generated client-side with CSPRNG |
| `status` | text | NOT NULL DEFAULT `'draft'`, CHECK IN (`draft`,`published`,`archived`) | |
| `theme` | jsonb | NOT NULL DEFAULT `'{}'::jsonb` | `ThemeConfig` |
| `settings` | jsonb | NOT NULL DEFAULT `'{}'::jsonb` | `BirthdaySettings` |
| `published_at` | timestamptz | NULL | Set on publish, cleared on unpublish |
| `created_at` | timestamptz | NOT NULL DEFAULT now() | |
| `updated_at` | timestamptz | NOT NULL DEFAULT now() | Trigger-maintained |

**Indexes**

- `birthday_pages_owner_id_idx (owner_id)`
- `birthday_pages_owner_status_idx (owner_id, status)`
- `birthday_pages_owner_birthday_idx (owner_id, birthday_date)` (partial or plain; useful for calendar)
- Unique index on `share_token` (implicit from UNIQUE)

**Theme JSON example**

```json
{
  "presetId": "blush-letter",
  "colors": {
    "canvas": "#FBEFE9",
    "surface": "#FFF9F4",
    "ink": "#3D241F",
    "accent": "#B9553F"
  },
  "background": "wash",
  "headingFont": "editorial",
  "bodyFont": "sans",
  "corners": "soft",
  "motion": "gentle"
}
```

**Settings JSON example**

```json
{
  "voiceMediaId": "uuid-or-null",
  "musicMediaId": "uuid-or-null",
  "musicTitle": "A little birthday melody",
  "musicVolume": 0.55
}
```

### 3.3 `birthday_sections`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | uuid | PK | Client-generated |
| `birthday_page_id` | uuid | NOT NULL, FK → `birthday_pages(id)` ON DELETE CASCADE | |
| `section_type` | text | NOT NULL, CHECK IN (`opening`,`gift`,`cake`,`gallery`,`voice`,`letter`,`closing`) | |
| `config` | jsonb | NOT NULL DEFAULT `'{}'::jsonb` | Typed by `SectionConfigMap` in TS |
| `visible` | boolean | NOT NULL DEFAULT true | |
| `display_order` | integer | NOT NULL DEFAULT 0, CHECK ≥ 0 | |
| `created_at` / `updated_at` | timestamptz | NOT NULL DEFAULT now() | |

**Constraints & indexes**

- `UNIQUE (birthday_page_id, section_type)` — the MVP supports each section once per page. Lifting this later is additive (drop constraint, add occurrence key).
- `INDEX (birthday_page_id, display_order)`

**Section config contracts**

| Type | Config fields (all strings unless noted) |
|---|---|
| `opening` | `eyebrow`, `title`, `message` |
| `gift` | `title`, `prompt`, `revealMessage` |
| `cake` | `title`, `subtitle`, `wishMessage`, `candleCount` (number 1–9; clamped) |
| `gallery` | `title`, `subtitle` |
| `voice` | `title`, `subtitle` |
| `letter` | `title`, `salutation`, `body`, `signoff` |
| `closing` | `title`, `message`, `signature` |

### 3.4 `media_assets`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | uuid | PK | Client-generated; embedded in storage path |
| `birthday_page_id` | uuid | NOT NULL, FK → `birthday_pages(id)` ON DELETE CASCADE | |
| `kind` | text | NOT NULL, CHECK IN (`image`,`audio`) | |
| `storage_path` | text | NOT NULL, UNIQUE, length 1–512 | `{owner_id}/{page_id}/{asset_id}.{ext}` |
| `mime_type` | text | NOT NULL, length ≤ 100 | Post-optimization MIME |
| `file_name` | text | NOT NULL, length ≤ 255 | Sanitized display filename |
| `size_bytes` | bigint | NOT NULL, CHECK > 0 | Post-optimization bytes |
| `width` | integer | NULL, CHECK > 0 | Images only |
| `height` | integer | NULL, CHECK > 0 | Images only |
| `duration_seconds` | numeric(10,2) | NULL, CHECK ≥ 0 | Best-effort audio duration |
| `caption` | text | NULL, length ≤ 240 | Images: gallery caption; audio: optional note |
| `display_order` | integer | NOT NULL DEFAULT 0, CHECK ≥ 0 | Images: gallery order; audio: ordering |
| `created_at` / `updated_at` | timestamptz | NOT NULL DEFAULT now() | |

**Indexes:** `(birthday_page_id, kind, display_order)`, `(birthday_page_id)`.

### 3.5 `activity_events`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | uuid | PK | |
| `owner_id` | uuid | NOT NULL, FK → `auth.users(id)` ON DELETE CASCADE | |
| `birthday_page_id` | uuid | NULL, FK → `birthday_pages(id)` ON DELETE SET NULL | Keeps activity after deletion |
| `event_type` | text | NOT NULL, length ≤ 40 | `created`, `published`, `unpublished`, `duplicated`, `archived`, `restored`, `deleted` |
| `message` | text | NOT NULL, length ≤ 240 | Human-readable, e.g. `Published “Maya's Golden Hour”` |
| `created_at` | timestamptz | NOT NULL DEFAULT now() | |

**Index:** `(owner_id, created_at DESC)`. Dashboard shows latest 6.

## 4. Row Level Security

All tables have RLS enabled. Helper functions are `SECURITY DEFINER` with `SET search_path = public` to avoid recursive policy evaluation and search-path hijacking.

### 4.1 Ownership helper

```sql
create or replace function public.owns_birthday_page(p_page_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.birthday_pages p
    where p.id = p_page_id and p.owner_id = auth.uid()
  );
$$;
```

### 4.2 Policies

| Table | Operation | Policy rule |
|---|---|---|
| `profiles` | SELECT / UPDATE | `id = auth.uid()` |
| `profiles` | INSERT | `id = auth.uid()` (normally created by trigger) |
| `birthday_pages` | SELECT / UPDATE / DELETE | `owner_id = auth.uid()` |
| `birthday_pages` | INSERT | `owner_id = auth.uid()` |
| `birthday_sections` | ALL (select/insert/update/delete) | `public.owns_birthday_page(birthday_page_id)` |
| `media_assets` | ALL | `public.owns_birthday_page(birthday_page_id)` |
| `activity_events` | SELECT / INSERT | `owner_id = auth.uid()` (insert also `with check`) |

No policy grants `anon` access to any table. A visitor with the anon key cannot select drafts, other creators' data, or even published rows directly.

## 5. Public Read RPC

```sql
create or replace function public.get_public_birthday(p_token text)
returns jsonb
language sql stable security definer set search_path = public
as $$
  select jsonb_build_object(
    'page', to_jsonb(p) - 'owner_id',
    'sections', coalesce((
      select jsonb_agg(to_jsonb(s) order by s.display_order)
      from public.birthday_sections s where s.birthday_page_id = p.id
    ), '[]'::jsonb),
    'media', coalesce((
      select jsonb_agg(to_jsonb(m) order by m.display_order)
      from public.media_assets m where m.birthday_page_id = p.id
    ), '[]'::jsonb)
  )
  from public.birthday_pages p
  where p.share_token = p_token
    and p_token ~ '^[A-Za-z0-9_-]{24}$'
    and p.status = 'published';
$$;

revoke all on function public.get_public_birthday(text) from public;
grant execute on function public.get_public_birthday(text) to anon, authenticated;
```

Notes:
- The function returns `NULL` unless the token matches a **published** page and is exactly 24 URL-safe base64url characters (the token shape generated by `generateShareToken()`; the length/charset guard also lets Postgres reject junk tokens before touching the token index).
- `owner_id` is stripped from the page. No creator email, display name, or private profile data is returned.
- Media rows returned to the public client include `storage_path`. An object key is not a secret: it is useless without a signed URL, and signed-URL creation is authorized by the storage RLS policy (`is_published_media`) only when the object belongs to a published page. Paths contain only random UUIDs, never names or email addresses.
- `SET search_path = public` and explicit function grants protect against search-path hijacking.

## 6. Storage

### 6.1 Bucket

| Property | Value |
|---|---|
| Bucket id / name | `birthday-media` |
| Public | `false` (private) |
| File size limit | 26,214,400 bytes (25 MiB; covers raw audio before client cap) |
| Allowed MIME types | `image/jpeg`, `image/png`, `image/webp`, `image/gif`, `audio/mpeg`, `audio/mp4`, `audio/x-m4a`, `audio/aac`, `audio/wav`, `audio/x-wav`, `audio/ogg`, `audio/webm` |

### 6.2 Object key convention

```text
{owner_id}/{birthday_page_id}/{media_asset_id}.{ext}
```

### 6.3 Storage policies on `storage.objects`

| Policy | Operation | Role | Rule |
|---|---|---|---|
| `dearly_media_owner_select` | SELECT | authenticated | `bucket_id = 'birthday-media' AND (storage.foldername(name))[1] = auth.uid()::text` |
| `dearly_media_owner_insert` | INSERT | authenticated | same prefix check |
| `dearly_media_owner_update` | UPDATE | authenticated | same prefix check (`using` + `with check`) |
| `dearly_media_owner_delete` | DELETE | authenticated | same prefix check |
| `dearly_media_public_select` | SELECT | anon, authenticated | `bucket_id = 'birthday-media' AND public.is_published_media(name)` |

```sql
create or replace function public.is_published_media(p_object_name text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1
    from public.media_assets m
    join public.birthday_pages p on p.id = m.birthday_page_id
    where m.storage_path = p_object_name
      and p.status = 'published'
  );
$$;
```

This allows anonymous signed-URL creation **only** for objects belonging to published pages. Draft and archived media paths fail the check.

### 6.4 Client signing strategy

- Owner editing/preview: `storage.from('birthday-media').createSignedUrls(paths, 21600)` (6 hours).
- Public visitor: same call as anon after `get_public_birthday` succeeds; RLS restricts which paths can be signed.
- `createSignedUrl(s)` returns signed URLs; failures map to `MEDIA_URL_ERROR` and the UI shows media unavailable placeholders.

## 7. Triggers

- `set_updated_at()` trigger on `profiles`, `birthday_pages`, `birthday_sections`, `media_assets`.
- `handle_new_user()` `AFTER INSERT ON auth.users` → inserts `profiles` row (`ON CONFLICT DO NOTHING`).
- Optional: `after insert on birthday_pages` does not auto-create sections; the application creates default sections atomically as a second statement (compensated on failure).

## 8. Access Matrix

| Action | Owner (authenticated) | Other authenticated user | Anonymous visitor |
|---|---|---|---|
| List own pages | ✅ | ❌ | ❌ |
| Read draft page / sections / media rows | ✅ | ❌ | ❌ |
| Create / update / delete page | ✅ | ❌ | ❌ |
| Upload/sign/delete owner media objects | ✅ (own prefix) | ❌ | ❌ |
| Publish / unpublish / archive | ✅ | ❌ | ❌ |
| Read published page bundle | ✅ | ✅ via RPC with token only | ✅ via RPC with token only |
| Sign URLs for published media | ✅ | ✅ (published objects only) | ✅ (published objects only) |
| Sign URLs for draft media | ✅ | ❌ | ❌ |

## 9. Local Demo Backend Data Model

The mock backend mirrors the domain contracts rather than SQL tables. Persistence lives in the browser only:

- `localStorage["dearly.local.db.v1"]`:
  ```ts
  {
    version: 1;
    accounts: LocalAccount[];          // id, email, displayName, passwordHash, passwordSalt, plan, createdAt
    pages: BirthdayPage[];             // full aggregates incl. sections + media metadata
    activities: ActivityEvent[];
  }
  ```
- `localStorage["dearly.local.session.v1"]`: current local session `{ userId }`.
- `localStorage["dearly.local.reset.v1"]`: pending reset tokens `{ email, token, expiresAt }[]`.
- IndexedDB database `dearly-local-media`, object store `files` keyed by storage path → `{ blob: Blob, mimeType: string }`.
- Media URLs: `URL.createObjectURL(blob)` cached in memory per path; revoked when the object is deleted/replaced; page reload naturally discards them.

Local auth hashes passwords with PBKDF2-SHA-256 (100k iterations, random 16-byte salt) through Web Crypto. This prevents plaintext-at-rest in the demo but is **not** a production security boundary. Demo mode is visibly labeled, and README states it cannot sync across devices and does not publish to the internet.

The local backend rejects access to another account's pages with `NOT_FOUND`/`FORBIDDEN`, mirroring RLS semantics for the UI.

### Demo seed (local only)

"Enter demo workspace" creates/uses `demo@dearly.app` and seeds four birthday projects (published, draft, archived, plus a second published page) with upcoming dates relative to seed time. Gallery images are generated as illustrated SVG blobs and audio as synthesized WAV melodies stored in IndexedDB, so the demo works offline without binary fixtures. Seed data is created once per browser profile; existing local demo edits are preserved.

## 10. Migration Files

| File | Contents |
|---|---|
| `202612270001_initial_schema.sql` | Extensions (`pgcrypto` for `gen_random_uuid`), tables, constraints, indexes, updated_at + new-user triggers |
| `202612270002_rls_policies.sql` | `owns_birthday_page`, enable RLS, all owner policies, function execute grants |
| `202612270003_storage_and_public_rpc.sql` | Bucket creation, `is_published_media`, storage policies, `get_public_birthday` RPC |
| `202612270004_harden_functions.sql` | Explicit revokes/grants, search_path pinning, defense-in-depth comments |

RLS verification queries are documented in `README.md` (attempt anon select on tables, attempt signing draft media, verify draft token returns null).

## 11. Data Retention and Deletion

- Deleting a page cascades sections, media metadata, and nulls the reference in activity events. The service removes storage objects best-effort after the row delete; orphaned objects can be swept by a future maintenance job.
- Archiving hides a page from the active dashboard and immediately makes it unavailable publicly (status ≠ published). It remains restorable by the owner.
- Unpublishing returns a page to draft and clears `published_at`; the existing share token is retained so re-publishing keeps the same link.
