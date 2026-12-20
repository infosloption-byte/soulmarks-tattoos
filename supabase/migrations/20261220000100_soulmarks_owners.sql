begin;

create table public.soulmarks_owners (
  user_id uuid primary key references auth.users (id) on delete cascade
);

alter table public.soulmarks_owners enable row level security;
revoke all on table public.soulmarks_owners from public, anon, authenticated;
grant select on table public.soulmarks_owners to authenticated;

-- An owner needs to check their membership before enrolling or verifying MFA.
-- Protected admin pages and mutations must independently require AAL2.
create policy "Owners read their own membership"
  on public.soulmarks_owners for select
  to authenticated
  using ((select auth.uid()) = user_id);

commit;
