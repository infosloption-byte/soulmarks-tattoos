begin;

create table public.soulmarks_homepage (
  id smallint primary key check (id = 1),
  featured text[] not null check (cardinality(featured) <= 4 and array_position(featured, null) is null),
  revision integer not null default 0 check (revision >= 0)
);

insert into public.soulmarks_homepage (id, featured)
values (1, array['oni-flame', 'night-flight', 'through-the-thorn', 'still-blooming']);

alter table public.soulmarks_homepage enable row level security;
revoke all on public.soulmarks_homepage from public, anon, authenticated;
grant select (id, featured) on public.soulmarks_homepage to anon;
grant select, update (featured, revision) on public.soulmarks_homepage to authenticated;

create policy "Visitors read homepage picks"
  on public.soulmarks_homepage for select to anon using (true);

create policy "Verified owners read homepage picks"
  on public.soulmarks_homepage for select to authenticated
  using ((select auth.jwt()->>'aal') = 'aal2'
    and exists (select 1 from public.soulmarks_owners where user_id = (select auth.uid())));

create policy "Verified owners edit homepage picks"
  on public.soulmarks_homepage for update to authenticated
  using ((select auth.jwt()->>'aal') = 'aal2'
    and exists (select 1 from public.soulmarks_owners where user_id = (select auth.uid())))
  with check ((select auth.jwt()->>'aal') = 'aal2'
    and exists (select 1 from public.soulmarks_owners where user_id = (select auth.uid())));

-- Invalidate concurrent selections even when an archived slug was not picked yet.
create function public.soulmarks_clear_archived_homepage_project()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.soulmarks_homepage
  set featured = pg_catalog.array_remove(featured, new.slug),
      revision = revision + 1
  where id = 1;
  return new;
end;
$$;

revoke all on function public.soulmarks_clear_archived_homepage_project() from public, anon, authenticated;

create trigger soulmarks_clear_archived_homepage_project
  after insert or update of live on public.soulmarks_portfolio
  for each row when (new.live->>'archived' = 'true')
  execute function public.soulmarks_clear_archived_homepage_project();

commit;
