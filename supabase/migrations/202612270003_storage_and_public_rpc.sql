-- Dearly — private media bucket, storage policies, and the public read RPC
--
-- Storage object key convention: {owner_id}/{birthday_page_id}/{media_asset_id}.{ext}

-- ---------------------------------------------------------------------------
-- Private bucket
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'birthday-media',
  'birthday-media',
  false,
  26214400, -- 25 MiB: covers raw audio before the client-side cap
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'audio/mpeg',
    'audio/mp4',
    'audio/x-m4a',
    'audio/aac',
    'audio/wav',
    'audio/x-wav',
    'audio/ogg',
    'audio/webm'
  ]
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ---------------------------------------------------------------------------
-- Published-media helper
-- True only when the object's path belongs to a media_assets row whose parent
-- page is currently published. Draft and archived media fail this check.
-- ---------------------------------------------------------------------------

create or replace function public.is_published_media(p_object_name text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.media_assets m
    join public.birthday_pages p on p.id = m.birthday_page_id
    where m.storage_path = p_object_name
      and p.status = 'published'
  );
$$;

comment on function public.is_published_media(text) is
  'True when the storage object belongs to a media asset of a published birthday page.';

-- ---------------------------------------------------------------------------
-- Storage policies on storage.objects
-- ---------------------------------------------------------------------------

drop policy if exists "dearly_media_owner_select" on storage.objects;
create policy "dearly_media_owner_select"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'birthday-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "dearly_media_owner_insert" on storage.objects;
create policy "dearly_media_owner_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'birthday-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "dearly_media_owner_update" on storage.objects;
create policy "dearly_media_owner_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'birthday-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'birthday-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "dearly_media_owner_delete" on storage.objects;
create policy "dearly_media_owner_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'birthday-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Anonymous and authenticated visitors may create signed URLs only for
-- objects that belong to a published page.
drop policy if exists "dearly_media_public_select" on storage.objects;
create policy "dearly_media_public_select"
  on storage.objects for select
  to anon, authenticated
  using (
    bucket_id = 'birthday-media'
    and public.is_published_media(name)
  );

-- ---------------------------------------------------------------------------
-- Public read RPC
-- Returns the complete published bundle as JSON. Returns NULL unless the token
-- matches a published page. owner_id is stripped from the returned page.
-- ---------------------------------------------------------------------------

create or replace function public.get_public_birthday(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'page', to_jsonb(p) - 'owner_id',
    'sections', coalesce((
      select jsonb_agg(to_jsonb(s) order by s.display_order)
      from public.birthday_sections s
      where s.birthday_page_id = p.id
    ), '[]'::jsonb),
    'media', coalesce((
      select jsonb_agg(to_jsonb(m) order by m.display_order)
      from public.media_assets m
      where m.birthday_page_id = p.id
    ), '[]'::jsonb)
  )
  from public.birthday_pages p
  where p.share_token = p_token
    and p_token ~ '^[A-Za-z0-9_-]{24}$'
    and p.status = 'published';
$$;

comment on function public.get_public_birthday(text) is
  'Public read path for published birthday experiences. Returns page (without owner_id), sections, and media metadata as JSON.';

revoke all on function public.get_public_birthday(text) from public;
grant execute on function public.get_public_birthday(text) to anon, authenticated;

revoke all on function public.is_published_media(text) from public;
grant execute on function public.is_published_media(text) to anon, authenticated;
