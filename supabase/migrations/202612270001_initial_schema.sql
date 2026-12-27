-- Dearly — initial schema
-- Tables, constraints, indexes, and triggers for profiles, birthday pages,
-- sections, media metadata, and activity events.
--
-- IDs for birthday_pages, birthday_sections, and media_assets are generated
-- client-side (crypto.randomUUID) so media storage paths can embed them.

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- updated_at trigger helper
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 80),
  avatar_url text,
  plan text not null default 'free',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'Creator profile. One row per auth.users row, created by trigger.';

-- ---------------------------------------------------------------------------
-- birthday_pages
-- ---------------------------------------------------------------------------

create table if not exists public.birthday_pages (
  id uuid primary key,
  owner_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  recipient_name text not null check (char_length(recipient_name) between 1 and 80),
  relationship text check (relationship is null or char_length(relationship) <= 40),
  birthday_date date,
  share_token text not null unique check (share_token ~ '^[A-Za-z0-9_-]{24}$'),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  theme jsonb not null default '{}'::jsonb check (jsonb_typeof(theme) = 'object'),
  settings jsonb not null default '{}'::jsonb check (jsonb_typeof(settings) = 'object'),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.birthday_pages is 'A single birthday experience owned by one creator.';
comment on column public.birthday_pages.share_token is '144-bit base64url token used in the public URL. Never derived from personal data.';

create index if not exists birthday_pages_owner_id_idx on public.birthday_pages (owner_id);
create index if not exists birthday_pages_owner_status_idx on public.birthday_pages (owner_id, status);
create index if not exists birthday_pages_owner_birthday_idx on public.birthday_pages (owner_id, birthday_date);

-- ---------------------------------------------------------------------------
-- birthday_sections
-- ---------------------------------------------------------------------------

create table if not exists public.birthday_sections (
  id uuid primary key,
  birthday_page_id uuid not null references public.birthday_pages (id) on delete cascade,
  section_type text not null check (
    section_type in ('opening', 'gift', 'cake', 'gallery', 'voice', 'letter', 'closing')
  ),
  config jsonb not null default '{}'::jsonb check (jsonb_typeof(config) = 'object'),
  visible boolean not null default true,
  display_order integer not null default 0 check (display_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (birthday_page_id, section_type)
);

comment on table public.birthday_sections is 'Ordered, typed chapters of a birthday experience. Each type appears at most once per page.';

create index if not exists birthday_sections_page_order_idx
  on public.birthday_sections (birthday_page_id, display_order);

-- ---------------------------------------------------------------------------
-- media_assets
-- ---------------------------------------------------------------------------

create table if not exists public.media_assets (
  id uuid primary key,
  birthday_page_id uuid not null references public.birthday_pages (id) on delete cascade,
  kind text not null check (kind in ('image', 'audio')),
  storage_path text not null unique check (char_length(storage_path) between 1 and 512),
  mime_type text not null check (char_length(mime_type) between 1 and 100),
  file_name text not null check (char_length(file_name) between 1 and 255),
  size_bytes bigint not null check (size_bytes > 0),
  width integer check (width is null or width > 0),
  height integer check (height is null or height > 0),
  duration_seconds numeric(10, 2) check (duration_seconds is null or duration_seconds >= 0),
  caption text check (caption is null or char_length(caption) <= 240),
  display_order integer not null default 0 check (display_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.media_assets is 'Metadata for files stored in the private birthday-media bucket at {owner_id}/{page_id}/{asset_id}.{ext}.';

create index if not exists media_assets_page_kind_order_idx
  on public.media_assets (birthday_page_id, kind, display_order);
create index if not exists media_assets_page_idx
  on public.media_assets (birthday_page_id);

-- ---------------------------------------------------------------------------
-- activity_events
-- ---------------------------------------------------------------------------

create table if not exists public.activity_events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  birthday_page_id uuid references public.birthday_pages (id) on delete set null,
  event_type text not null check (char_length(event_type) between 1 and 40),
  message text not null check (char_length(message) between 1 and 240),
  created_at timestamptz not null default now()
);

comment on table public.activity_events is 'Recent creator activity. Rows survive page deletion with birthday_page_id set to null.';

create index if not exists activity_events_owner_created_idx
  on public.activity_events (owner_id, created_at desc);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists set_birthday_pages_updated_at on public.birthday_pages;
create trigger set_birthday_pages_updated_at
  before update on public.birthday_pages
  for each row execute function public.set_updated_at();

drop trigger if exists set_birthday_sections_updated_at on public.birthday_sections;
create trigger set_birthday_sections_updated_at
  before update on public.birthday_sections
  for each row execute function public.set_updated_at();

drop trigger if exists set_media_assets_updated_at on public.media_assets;
create trigger set_media_assets_updated_at
  before update on public.media_assets
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- New auth user -> profile
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta_name text;
  fallback_name text;
begin
  meta_name := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), '');
  fallback_name := coalesce(nullif(split_part(coalesce(new.email, ''), '@', 1), ''), 'Friend');

  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(meta_name, fallback_name), 80))
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
