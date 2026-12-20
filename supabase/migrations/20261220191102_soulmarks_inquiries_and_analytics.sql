begin;

create schema if not exists soulmarks_private;
revoke all on schema soulmarks_private from public, anon, authenticated;

create table soulmarks_private.ingest_key (
  id boolean primary key default true check (id),
  digest bytea not null check (octet_length(digest) = 32)
);

create function soulmarks_private.is_ingest_request()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from soulmarks_private.ingest_key
    where digest = pg_catalog.sha256(pg_catalog.convert_to(
      coalesce(nullif(pg_catalog.current_setting('request.headers', true), '')::jsonb->>'x-soulmarks-ingest', ''), 'UTF8'))
  );
$$;
revoke all on function soulmarks_private.is_ingest_request() from public, anon, authenticated;
grant execute on function soulmarks_private.is_ingest_request() to anon;

create table public.soulmarks_inquiries (
  id uuid primary key,
  created_at timestamptz not null default now(),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  contact text not null default '' check (char_length(contact) <= 120),
  style text not null check (char_length(style) between 1 and 60),
  placement text not null default '' check (char_length(placement) <= 120),
  size text not null default '' check (char_length(size) <= 80),
  idea text not null check (char_length(btrim(idea)) between 1 and 1000),
  source_path text not null check (source_path in ('/', '/contact/')),
  status text not null default 'new' check (status in ('new', 'in_progress', 'replied', 'closed')),
  rate_key text not null check (rate_key ~ '^[a-f0-9]{64}$')
);

create index soulmarks_inquiries_recent on public.soulmarks_inquiries (created_at desc, id);
create index soulmarks_inquiries_rate on public.soulmarks_inquiries (rate_key, created_at desc);

alter table public.soulmarks_inquiries enable row level security;
revoke all on public.soulmarks_inquiries from public, anon, authenticated;
grant insert (id, name, contact, style, placement, size, idea, source_path, rate_key) on public.soulmarks_inquiries to anon;
grant select (id, created_at, name, contact, style, placement, size, idea, source_path, status),
  update (status) on public.soulmarks_inquiries to authenticated;

create policy "Trusted site receives inquiries"
  on public.soulmarks_inquiries for insert to anon
  with check ((select soulmarks_private.is_ingest_request()));

create policy "Verified owners read inquiries"
  on public.soulmarks_inquiries for select to authenticated
  using ((select auth.jwt()->>'aal') = 'aal2'
    and exists (select 1 from public.soulmarks_owners where user_id = (select auth.uid())));

create policy "Verified owners update inquiry status"
  on public.soulmarks_inquiries for update to authenticated
  using ((select auth.jwt()->>'aal') = 'aal2'
    and exists (select 1 from public.soulmarks_owners where user_id = (select auth.uid())))
  with check ((select auth.jwt()->>'aal') = 'aal2'
    and exists (select 1 from public.soulmarks_owners where user_id = (select auth.uid())));

create function soulmarks_private.limit_inquiries()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if not soulmarks_private.is_ingest_request() then return new; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('soulmarks-inquiry:' || new.rate_key, 0));
  if not exists (select 1 from public.soulmarks_inquiries where id = new.id) and (
    select count(*) from public.soulmarks_inquiries
    where rate_key = new.rate_key and created_at > pg_catalog.now() - interval '10 minutes'
  ) >= 5 then
    raise sqlstate 'PT429' using message = 'Too many inquiries';
  end if;
  return new;
end;
$$;
revoke all on function soulmarks_private.limit_inquiries() from public, anon, authenticated;
create trigger soulmarks_limit_inquiries before insert on public.soulmarks_inquiries
  for each row execute function soulmarks_private.limit_inquiries();

create table public.soulmarks_pageviews (
  id uuid primary key,
  occurred_at timestamptz not null default now(),
  session_id uuid not null,
  path text not null check (path ~ '^/($|(works|studio|process|contact)/$|works/[a-z0-9]+(-[a-z0-9]+)*/$)' and char_length(path) <= 72),
  source text not null check (source in ('Direct', 'Search', 'Instagram', 'Social', 'Referral', 'Campaign')),
  device text not null check (device in ('Desktop', 'Mobile', 'Tablet'))
);
create index soulmarks_pageviews_recent on public.soulmarks_pageviews (occurred_at);

alter table public.soulmarks_pageviews enable row level security;
revoke all on public.soulmarks_pageviews from public, anon, authenticated;
grant insert (id, session_id, path, source, device) on public.soulmarks_pageviews to anon;
grant select on public.soulmarks_pageviews to authenticated;

create policy "Trusted site records page views"
  on public.soulmarks_pageviews for insert to anon
  with check ((select soulmarks_private.is_ingest_request()));

create policy "Verified owners read page views"
  on public.soulmarks_pageviews for select to authenticated
  using ((select auth.jwt()->>'aal') = 'aal2'
    and exists (select 1 from public.soulmarks_owners where user_id = (select auth.uid())));

create function public.soulmarks_dashboard(days integer)
returns jsonb
language sql stable security invoker
set search_path = ''
as $$
  with settings as (
    select (now() at time zone 'Pacific/Auckland')::date as today,
      case when days = 30 then 30 else 7 end as span
  ),
  period as (
    select today, today - (span - 1) as first_day from settings
  ),
  pageviews as materialized (
    select path, session_id, source, device, occurred_at, (occurred_at at time zone 'Pacific/Auckland')::date as day
    from public.soulmarks_pageviews, period
    where occurred_at >= (first_day::timestamp at time zone 'Pacific/Auckland') and occurred_at <= now()
  ),
  sessions as (
    select distinct on (session_id) session_id, source, device from pageviews order by session_id, occurred_at
  ),
  daily as (
    select first_day + offset_day as day from period
    cross join lateral generate_series(0, today - first_day) as offset_day
  ),
  traffic_by_day as (
    select day, count(*) as views, count(distinct session_id) as sessions from pageviews group by day
  ),
  inquiries as (
    select count(*) filter (where created_at >= (first_day::timestamp at time zone 'Pacific/Auckland')) as received,
      count(*) filter (where status = 'new') as unread
    from public.soulmarks_inquiries, period
  )
  select jsonb_build_object(
    'views', (select count(*) from pageviews),
    'sessions', (select count(*) from sessions),
    'inquiries', (select received from inquiries),
    'newInquiries', (select unread from inquiries),
    'daily', (select jsonb_agg(jsonb_build_object('date', daily.day, 'views', coalesce(traffic_by_day.views, 0),
      'sessions', coalesce(traffic_by_day.sessions, 0)) order by daily.day) from daily left join traffic_by_day using (day)),
    'sources', coalesce((select jsonb_agg(to_jsonb(x) order by total desc, label)
      from (select source as label, count(*) as total from sessions group by source) x), '[]'::jsonb),
    'devices', coalesce((select jsonb_agg(to_jsonb(x) order by total desc, label)
      from (select device as label, count(*) as total from sessions group by device) x), '[]'::jsonb),
    'pages', coalesce((select jsonb_agg(to_jsonb(x) order by total desc, label)
      from (select path as label, count(*) as total from pageviews group by path order by total desc, label limit 8) x), '[]'::jsonb)
  );
$$;
revoke all on function public.soulmarks_dashboard(integer) from public, anon, authenticated;
grant execute on function public.soulmarks_dashboard(integer) to authenticated;

commit;
