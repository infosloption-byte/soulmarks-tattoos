begin;

alter table public.soulmarks_owners
  add column account_role text not null default 'owner' check (account_role in ('owner', 'admin')),
  add column active boolean not null default true,
  add column mfa_required boolean not null default true,
  add constraint soulmarks_owner_stays_active check (account_role <> 'owner' or active);

create table soulmarks_private.admin_invites (
  email text primary key check (email = lower(btrim(email)) and char_length(email) <= 254),
  token_hash bytea not null unique,
  expires_at timestamptz not null
);

create table soulmarks_private.admin_security_log (
  id bigint generated always as identity primary key,
  actor uuid not null,
  action text not null,
  target_email text not null,
  occurred_at timestamptz not null default now()
);

alter table soulmarks_private.admin_invites enable row level security;
alter table soulmarks_private.admin_security_log enable row level security;
revoke all on soulmarks_private.admin_invites, soulmarks_private.admin_security_log from public, anon, authenticated;
grant usage on schema soulmarks_private to anon, authenticated;

create function soulmarks_private.admin_session_active()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.sessions
    where id = nullif(auth.jwt()->>'session_id', '')::uuid
      and user_id = auth.uid()
      and (not_after is null or not_after > now())
  );
$$;

create function soulmarks_private.admin_totp_verified()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(auth.jwt()->>'aal' = 'aal2', false)
    and exists (select 1 from auth.mfa_factors
      where user_id = auth.uid() and status = 'verified' and factor_type = 'totp')
    and exists (select 1 from jsonb_array_elements(coalesce(auth.jwt()->'amr', '[]'::jsonb)) as method
      where method->>'method' = 'totp');
$$;

create function soulmarks_private.admin_has_workspace_access()
returns boolean language sql stable security definer set search_path = '' as $$
  select soulmarks_private.admin_session_active() and exists (
    select 1 from public.soulmarks_owners
    where user_id = auth.uid() and active
      and (not mfa_required or soulmarks_private.admin_totp_verified())
  );
$$;

create function soulmarks_private.admin_can_manage()
returns boolean language sql stable security definer set search_path = '' as $$
  select soulmarks_private.admin_session_active()
    and soulmarks_private.admin_totp_verified()
    and exists (select 1 from public.soulmarks_owners where user_id = auth.uid() and active and account_role = 'owner')
    and exists (select 1 from jsonb_array_elements(coalesce(auth.jwt()->'amr', '[]'::jsonb)) as method
      where method->>'method' = 'totp'
        and to_timestamp((method->>'timestamp')::double precision) between now() - interval '15 minutes' and now() + interval '30 seconds');
$$;

alter policy "Owners read their own membership" on public.soulmarks_owners
  using ((select auth.uid()) = user_id and active and (select soulmarks_private.admin_session_active()));

create function soulmarks_private.check_admin_invite(invite_email text, invite_code text)
returns boolean language sql stable security definer set search_path = '' as $$
  select invite_code ~ '^[0-9a-f]{64}$' and exists (
    select 1 from soulmarks_private.admin_invites
    where email = lower(btrim(invite_email)) and expires_at > now()
      and token_hash = sha256(convert_to(invite_code, 'UTF8'))
  );
$$;

create function soulmarks_private.claim_admin_invite(invite_code text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  account_id uuid := auth.uid();
  account_email text;
  claimed_email text;
begin
  if not soulmarks_private.admin_session_active() or coalesce(invite_code, '') !~ '^[0-9a-f]{64}$' then return false; end if;
  select lower(email) into account_email from auth.users
    where id = account_id and email_confirmed_at is not null;
  if account_email is null then return false; end if;

  delete from soulmarks_private.admin_invites
    where email = account_email and expires_at > now() and token_hash = sha256(convert_to(invite_code, 'UTF8'))
    returning email into claimed_email;
  if claimed_email is null then return false; end if;

  insert into public.soulmarks_owners (user_id, account_role)
    values (account_id, 'admin') on conflict (user_id) do nothing;
  insert into soulmarks_private.admin_security_log (actor, action, target_email)
    values (account_id, 'invite_accepted', claimed_email);
  return exists (select 1 from public.soulmarks_owners where user_id = account_id and active);
end;
$$;

create function soulmarks_private.admin_security(command text, target text default null, enabled boolean default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  email_address text := lower(btrim(target));
  invite_code text;
  member record;
  outcome jsonb;
begin
  if not soulmarks_private.admin_can_manage() then
    raise sqlstate '42501' using message = 'Recent owner verification required';
  end if;

  if command = 'list' then
    return jsonb_build_object(
      'accounts', coalesce((select jsonb_agg(to_jsonb(account) order by account.email)
        from (select u.email, m.account_role, m.active, m.mfa_required, m.user_id = auth.uid() as is_self
          from public.soulmarks_owners m join auth.users u on u.id = m.user_id) account), '[]'::jsonb),
      'invites', coalesce((select jsonb_agg(to_jsonb(invite) order by invite.expires_at)
        from (select email, expires_at from soulmarks_private.admin_invites where expires_at > now()) invite), '[]'::jsonb),
      'activity', coalesce((select jsonb_agg(to_jsonb(event) order by event.occurred_at desc)
        from (select action, target_email, occurred_at from soulmarks_private.admin_security_log
          order by id desc limit 15) event), '[]'::jsonb)
    );
  end if;

  if email_address is null or char_length(email_address) > 254
    or email_address !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then
    raise sqlstate '22023' using message = 'Invalid email';
  end if;

  if command = 'invite' then
    if exists (select 1 from auth.users u join public.soulmarks_owners m on m.user_id = u.id where lower(u.email) = email_address) then
      raise sqlstate '23505' using message = 'An admin account already uses this email';
    end if;
    invite_code := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
    insert into soulmarks_private.admin_invites (email, token_hash, expires_at)
      values (email_address, sha256(convert_to(invite_code, 'UTF8')), now() + interval '48 hours')
      on conflict (email) do update set token_hash = excluded.token_hash, expires_at = excluded.expires_at;
    outcome := jsonb_build_object('code', invite_code);
  elsif command = 'revoke_invite' then
    delete from soulmarks_private.admin_invites where email = email_address;
  elsif command in ('set_access', 'set_mfa') and enabled is not null then
    select m.user_id, m.account_role, m.active into member
      from public.soulmarks_owners m join auth.users u on u.id = m.user_id
      where lower(u.email) = email_address for update of m;
    if not found then raise sqlstate '22023' using message = 'Account not found'; end if;

    if command = 'set_access' then
      if member.account_role = 'owner' then
        raise sqlstate '42501' using message = 'Owner access cannot be disabled here';
      end if;
      update public.soulmarks_owners set active = enabled where user_id = member.user_id;
      if not enabled then delete from auth.sessions where user_id = member.user_id; end if;
    else
      if not member.active then raise sqlstate '22023' using message = 'Account is disabled'; end if;
      update public.soulmarks_owners set mfa_required = enabled where user_id = member.user_id;
    end if;
  else
    raise sqlstate '22023' using message = 'Invalid security action';
  end if;

  insert into soulmarks_private.admin_security_log (actor, action, target_email)
    values (auth.uid(), command || case when enabled is null then '' when enabled then '_on' else '_off' end, email_address);
  return coalesce(outcome, '{}'::jsonb);
end;
$$;

create function public.soulmarks_admin_security(command text, target text default null, enabled boolean default null)
returns jsonb language sql security invoker set search_path = '' as $$
  select soulmarks_private.admin_security(command, target, enabled);
$$;
create function public.soulmarks_check_admin_invite(invite_email text, invite_code text)
returns boolean language sql stable security invoker set search_path = '' as $$
  select soulmarks_private.check_admin_invite(invite_email, invite_code);
$$;
create function public.soulmarks_claim_admin_invite(invite_code text)
returns boolean language sql security invoker set search_path = '' as $$
  select soulmarks_private.claim_admin_invite(invite_code);
$$;

revoke all on function soulmarks_private.admin_session_active(), soulmarks_private.admin_totp_verified(),
  soulmarks_private.admin_has_workspace_access(), soulmarks_private.admin_can_manage(),
  soulmarks_private.admin_security(text, text, boolean), soulmarks_private.check_admin_invite(text, text),
  soulmarks_private.claim_admin_invite(text), public.soulmarks_admin_security(text, text, boolean),
  public.soulmarks_check_admin_invite(text, text), public.soulmarks_claim_admin_invite(text)
  from public, anon, authenticated;
grant execute on function soulmarks_private.admin_session_active(), soulmarks_private.admin_has_workspace_access(),
  soulmarks_private.admin_security(text, text, boolean), soulmarks_private.claim_admin_invite(text),
  public.soulmarks_admin_security(text, text, boolean), public.soulmarks_claim_admin_invite(text) to authenticated;
grant execute on function soulmarks_private.check_admin_invite(text, text), public.soulmarks_check_admin_invite(text, text)
  to anon, authenticated;

alter policy "Verified owners read portfolio drafts"
  on public.soulmarks_portfolio
  using ((select soulmarks_private.admin_has_workspace_access()));

alter policy "Verified owners create portfolio drafts"
  on public.soulmarks_portfolio
  with check ((select soulmarks_private.admin_has_workspace_access()));

alter policy "Verified owners edit and publish portfolio drafts"
  on public.soulmarks_portfolio
  using ((select soulmarks_private.admin_has_workspace_access()))
  with check ((select soulmarks_private.admin_has_workspace_access()));

alter policy "Verified owners upload original portfolio media"
  on storage.objects
  with check (bucket_id = 'soulmarks-portfolio'
    and (select soulmarks_private.admin_has_workspace_access())
    and name ~ '^[a-z0-9]+(-[a-z0-9]+)*/[a-f0-9-]{36}\.(jpg|png|webp|mp4|webm)$'
    and exists (select 1 from public.soulmarks_portfolio where slug = split_part(name, '/', 1)));

alter policy "Verified owners read private portfolio media"
  on storage.objects
  using (bucket_id = 'soulmarks-portfolio'
    and (select soulmarks_private.admin_has_workspace_access()));

alter policy "Verified owners read homepage picks"
  on public.soulmarks_homepage
  using ((select soulmarks_private.admin_has_workspace_access()));

alter policy "Verified owners edit homepage picks"
  on public.soulmarks_homepage
  using ((select soulmarks_private.admin_has_workspace_access()))
  with check ((select soulmarks_private.admin_has_workspace_access()));

alter policy "Verified owners read inquiries"
  on public.soulmarks_inquiries
  using ((select soulmarks_private.admin_has_workspace_access()));

alter policy "Verified owners update inquiry status"
  on public.soulmarks_inquiries
  using ((select soulmarks_private.admin_has_workspace_access()))
  with check ((select soulmarks_private.admin_has_workspace_access()));

alter policy "Verified owners read page views"
  on public.soulmarks_pageviews
  using ((select soulmarks_private.admin_has_workspace_access()));

alter policy "Verified owners read studio stories" on public.soulmarks_stories
  using ((select soulmarks_private.admin_has_workspace_access()));

alter policy "Verified owners create studio stories" on public.soulmarks_stories
  with check ((select soulmarks_private.admin_has_workspace_access()));

alter policy "Verified owners publish studio stories" on public.soulmarks_stories
  using ((select soulmarks_private.admin_has_workspace_access()))
  with check ((select soulmarks_private.admin_has_workspace_access()));

alter policy "Verified owners upload studio stories" on storage.objects
  with check (bucket_id = 'soulmarks-stories' and name ~ '^[a-f0-9-]{36}\.(jpg|png|webp|mp4|webm)$'
    and (select soulmarks_private.admin_has_workspace_access()));

alter policy "Verified owners read studio story media" on storage.objects
  using (bucket_id = 'soulmarks-stories' and (select soulmarks_private.admin_has_workspace_access()));

commit;
