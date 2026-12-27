-- Dearly — row level security
-- Owner-only by default. There are NO policies for the anon role on any table:
-- public pages are served exclusively through public.get_public_birthday(text).

-- ---------------------------------------------------------------------------
-- Ownership helper (security definer avoids recursive RLS evaluation)
-- ---------------------------------------------------------------------------

create or replace function public.owns_birthday_page(p_page_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.birthday_pages p
    where p.id = p_page_id
      and p.owner_id = auth.uid()
  );
$$;

comment on function public.owns_birthday_page(uuid) is
  'True when the current authenticated user owns the given birthday page. Used by child-table RLS policies.';

-- ---------------------------------------------------------------------------
-- Enable RLS on every table
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.birthday_pages enable row level security;
alter table public.birthday_sections enable row level security;
alter table public.media_assets enable row level security;
alter table public.activity_events enable row level security;

-- ---------------------------------------------------------------------------
-- profiles: a user can only see and edit their own profile
-- ---------------------------------------------------------------------------

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- ---------------------------------------------------------------------------
-- birthday_pages: owner full access, scoped to owner_id = auth.uid()
-- ---------------------------------------------------------------------------

drop policy if exists "birthday_pages_select_own" on public.birthday_pages;
create policy "birthday_pages_select_own"
  on public.birthday_pages for select
  to authenticated
  using ((select auth.uid()) = owner_id);

drop policy if exists "birthday_pages_insert_own" on public.birthday_pages;
create policy "birthday_pages_insert_own"
  on public.birthday_pages for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

drop policy if exists "birthday_pages_update_own" on public.birthday_pages;
create policy "birthday_pages_update_own"
  on public.birthday_pages for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists "birthday_pages_delete_own" on public.birthday_pages;
create policy "birthday_pages_delete_own"
  on public.birthday_pages for delete
  to authenticated
  using ((select auth.uid()) = owner_id);

-- ---------------------------------------------------------------------------
-- birthday_sections: access follows the parent page's owner
-- ---------------------------------------------------------------------------

drop policy if exists "birthday_sections_owner_all" on public.birthday_sections;
create policy "birthday_sections_owner_all"
  on public.birthday_sections for all
  to authenticated
  using (public.owns_birthday_page(birthday_page_id))
  with check (public.owns_birthday_page(birthday_page_id));

-- ---------------------------------------------------------------------------
-- media_assets: access follows the parent page's owner
-- ---------------------------------------------------------------------------

drop policy if exists "media_assets_owner_all" on public.media_assets;
create policy "media_assets_owner_all"
  on public.media_assets for all
  to authenticated
  using (public.owns_birthday_page(birthday_page_id))
  with check (public.owns_birthday_page(birthday_page_id));

-- ---------------------------------------------------------------------------
-- activity_events: owners read and append their own events
-- ---------------------------------------------------------------------------

drop policy if exists "activity_events_select_own" on public.activity_events;
create policy "activity_events_select_own"
  on public.activity_events for select
  to authenticated
  using ((select auth.uid()) = owner_id);

drop policy if exists "activity_events_insert_own" on public.activity_events;
create policy "activity_events_insert_own"
  on public.activity_events for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

-- ---------------------------------------------------------------------------
-- Table privileges (defense in depth on top of RLS)
-- The anon role receives no table privileges at all. Even if a future policy
-- were misconfigured, an anonymous visitor could not read creator tables.
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;

revoke all on table public.profiles from public, anon;
revoke all on table public.birthday_pages from public, anon;
revoke all on table public.birthday_sections from public, anon;
revoke all on table public.media_assets from public, anon;
revoke all on table public.activity_events from public, anon;

grant select, insert, update on table public.profiles to authenticated;
grant select, insert, update, delete on table public.birthday_pages to authenticated;
grant select, insert, update, delete on table public.birthday_sections to authenticated;
grant select, insert, update, delete on table public.media_assets to authenticated;
grant select, insert on table public.activity_events to authenticated;
