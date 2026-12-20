begin;

create table public.soulmarks_portfolio (
  slug text primary key check (length(slug) <= 64 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  position integer not null default 100 check (position between 0 and 999),
  revision integer not null default 0 check (revision >= 0),
  draft jsonb not null check (jsonb_typeof(draft) = 'object'),
  live jsonb check (jsonb_typeof(live) = 'object')
);

alter table public.soulmarks_portfolio enable row level security;
revoke all on public.soulmarks_portfolio from public, anon, authenticated;
grant select (slug, position, live) on public.soulmarks_portfolio to anon;
grant select, insert, update on public.soulmarks_portfolio to authenticated;

create policy "Visitors read published portfolio snapshots"
  on public.soulmarks_portfolio for select to anon
  using (live is not null);

create policy "Verified owners read portfolio drafts"
  on public.soulmarks_portfolio for select to authenticated
  using ((select auth.jwt()->>'aal') = 'aal2'
    and exists (select 1 from public.soulmarks_owners where user_id = (select auth.uid())));

create policy "Verified owners create portfolio drafts"
  on public.soulmarks_portfolio for insert to authenticated
  with check ((select auth.jwt()->>'aal') = 'aal2'
    and exists (select 1 from public.soulmarks_owners where user_id = (select auth.uid())));

create policy "Verified owners edit and publish portfolio drafts"
  on public.soulmarks_portfolio for update to authenticated
  using ((select auth.jwt()->>'aal') = 'aal2'
    and exists (select 1 from public.soulmarks_owners where user_id = (select auth.uid())))
  with check ((select auth.jwt()->>'aal') = 'aal2'
    and exists (select 1 from public.soulmarks_owners where user_id = (select auth.uid())));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('soulmarks-portfolio', 'soulmarks-portfolio', false, 52428800,
        array['image/jpeg','image/png','image/webp','video/mp4','video/webm']);

create policy "Verified owners upload original portfolio media"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'soulmarks-portfolio'
    and (select auth.jwt()->>'aal') = 'aal2'
    and exists (select 1 from public.soulmarks_owners where user_id = (select auth.uid()))
    and name ~ '^[a-z0-9]+(-[a-z0-9]+)*/[a-f0-9-]{36}\.(jpg|png|webp|mp4|webm)$'
    and exists (select 1 from public.soulmarks_portfolio where slug = split_part(name, '/', 1)));

create policy "Verified owners read private portfolio media"
  on storage.objects for select to authenticated
  using (bucket_id = 'soulmarks-portfolio'
    and (select auth.jwt()->>'aal') = 'aal2'
    and exists (select 1 from public.soulmarks_owners where user_id = (select auth.uid())));

create policy "Visitors read only media in published snapshots"
  on storage.objects for select to anon
  using (bucket_id = 'soulmarks-portfolio'
    and exists (
      select 1 from public.soulmarks_portfolio p
      where p.slug = split_part(storage.objects.name, '/', 1)
        and p.live->'media' @> jsonb_build_array(jsonb_build_object('path', storage.objects.name))
    ));

commit;
