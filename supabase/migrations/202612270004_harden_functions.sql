-- Dearly — function hardening (defense in depth)
--
-- Explicitly pin function privileges and document the intended execute matrix.
-- SECURITY DEFINER functions keep `set search_path` pinned in their definitions.

-- Public read RPC: callable by anonymous visitors and signed-in creators.
revoke all on function public.get_public_birthday(text) from public, anon, authenticated;
grant execute on function public.get_public_birthday(text) to anon, authenticated;

-- Used inside storage.objects policies, which are evaluated as the querying role.
revoke all on function public.is_published_media(text) from public, anon, authenticated;
grant execute on function public.is_published_media(text) to anon, authenticated;

-- Owner helper: only signed-in users need it (RLS policies for authenticated).
revoke all on function public.owns_birthday_page(uuid) from public, anon, authenticated;
grant execute on function public.owns_birthday_page(uuid) to authenticated;

-- Trigger functions are never meant to be called directly through the API.
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;

-- Re-assert that anon has no privileges on creator tables (mirrors the grants in
-- 202612270002_rls_policies.sql; kept here so hardening is auditable in one file).
revoke all on table public.profiles from anon;
revoke all on table public.birthday_pages from anon;
revoke all on table public.birthday_sections from anon;
revoke all on table public.media_assets from anon;
revoke all on table public.activity_events from anon;

-- RLS must remain enabled on every creator table.
alter table public.profiles enable row level security;
alter table public.birthday_pages enable row level security;
alter table public.birthday_sections enable row level security;
alter table public.media_assets enable row level security;
alter table public.activity_events enable row level security;

-- The bucket is private forever; media is only served through short-lived signed URLs.
update storage.buckets
  set public = false
  where id = 'birthday-media';
