begin;

create table public.soulmarks_stories (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 100),
  caption text not null default '' check (char_length(caption) <= 500),
  file text not null unique check (file ~ '^[a-f0-9-]{36}\.(jpg|png|webp|mp4|webm)$'),
  kind text not null check (kind in ('image', 'video')),
  created_at timestamptz not null default now(),
  published_at timestamptz,
  revision integer not null default 0 check (revision >= 0)
);
create index soulmarks_stories_published on public.soulmarks_stories (published_at desc);
alter table public.soulmarks_stories enable row level security;
revoke all on public.soulmarks_stories from public, anon, authenticated;
grant select (id, title, caption, file, kind, published_at) on public.soulmarks_stories to anon;
grant select, insert, update on public.soulmarks_stories to authenticated;

create policy "Visitors read active studio stories" on public.soulmarks_stories for select to anon
  using (published_at <= now() and published_at > now() - interval '24 hours');
create policy "Verified owners read studio stories" on public.soulmarks_stories for select to authenticated
  using ((select auth.jwt()->>'aal') = 'aal2'
    and exists (select 1 from public.soulmarks_owners where user_id = (select auth.uid())));
create policy "Verified owners create studio stories" on public.soulmarks_stories for insert to authenticated
  with check ((select auth.jwt()->>'aal') = 'aal2'
    and exists (select 1 from public.soulmarks_owners where user_id = (select auth.uid())));
create policy "Verified owners publish studio stories" on public.soulmarks_stories for update to authenticated
  using ((select auth.jwt()->>'aal') = 'aal2'
    and exists (select 1 from public.soulmarks_owners where user_id = (select auth.uid())))
  with check ((select auth.jwt()->>'aal') = 'aal2'
    and exists (select 1 from public.soulmarks_owners where user_id = (select auth.uid())));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('soulmarks-stories', 'soulmarks-stories', false, 52428800,
        array['image/jpeg','image/png','image/webp','video/mp4','video/webm']);

create policy "Verified owners upload studio stories" on storage.objects for insert to authenticated
  with check (bucket_id = 'soulmarks-stories' and name ~ '^[a-f0-9-]{36}\.(jpg|png|webp|mp4|webm)$'
    and (select auth.jwt()->>'aal') = 'aal2'
    and exists (select 1 from public.soulmarks_owners where user_id = (select auth.uid())));
create policy "Verified owners read studio story media" on storage.objects for select to authenticated
  using (bucket_id = 'soulmarks-stories' and (select auth.jwt()->>'aal') = 'aal2'
    and exists (select 1 from public.soulmarks_owners where user_id = (select auth.uid())));
create policy "Visitors read active studio story media" on storage.objects for select to anon
  using (bucket_id = 'soulmarks-stories' and exists
    (select 1 from public.soulmarks_stories story where story.file = storage.objects.name));

commit;
