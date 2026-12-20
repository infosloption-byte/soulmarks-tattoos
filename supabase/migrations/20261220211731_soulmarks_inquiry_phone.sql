begin;

alter table public.soulmarks_inquiries
  add column phone text not null default ''
  check (
    phone = '' or (
      char_length(phone) <= 40
      and phone ~ '^[+]?[0-9(). -]+$'
      and char_length(regexp_replace(phone, '[^0-9]', '', 'g')) between 7 and 15
    )
  );

grant insert (phone) on public.soulmarks_inquiries to anon;
grant select (phone) on public.soulmarks_inquiries to authenticated;

commit;
