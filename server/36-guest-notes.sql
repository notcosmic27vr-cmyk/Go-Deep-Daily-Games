-- the owner's own guess at who a guest number is, set with /nickname
alter table public.guests add column if not exists note text;
create function public.bot_guest_note(p_n bigint, p_note text default null) returns boolean language plpgsql security definer set search_path='' as $$
begin update public.guests set note=nullif(left(btrim(p_note),20),'') where n=p_n; return found; end $$;
create function public.bot_notes() returns json language sql stable security definer set search_path='' as $$
  select coalesce(json_object_agg(g.n,g.note),'{}'::json) from public.guests g where g.note is not null $$;
revoke all on function public.bot_guest_note(bigint,text), public.bot_notes() from public, anon, authenticated;
grant execute on function public.bot_guest_note(bigint,text), public.bot_notes() to service_role;
notify pgrst, 'reload schema';
