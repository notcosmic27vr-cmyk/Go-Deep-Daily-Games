-- guests get a number, from a random code their device keeps. Only a scrambled copy of the code is stored
create table public.guests(key text primary key, n bigint generated always as identity);
alter table public.guests enable row level security;
revoke all on public.guests from anon, authenticated;
create function public.guest_name(p_key text) returns text language plpgsql set search_path='' as $$
declare i bigint; begin
  if p_key is null or p_key !~ '^[0-9a-f]{32}$' then return 'A guest'; end if;
  select n into i from public.guests where key=public.sc_mark('g:'||p_key);
  if i is null then insert into public.guests(key) values(public.sc_mark('g:'||p_key)) on conflict do nothing;
    select n into i from public.guests where key=public.sc_mark('g:'||p_key); end if;
  return 'Guest '||i; end $$;
revoke all on function public.guest_name(text) from public, anon, authenticated;

drop function public.guest_played(int,text,int,boolean);
create function public.guest_played(p_day int,p_game text,p_guesses int,p_won boolean,p_guest text default null) returns void language plpgsql security definer set search_path='' as $$
declare mx int:=case p_game when 'riddle' then 5 when 'crafting' then 5 when 'outline' then 5 when 'item' then 8 when 'recipe' then 6 when 'picture' then 6 when 'sound' then 5 when 'zoom' then 5 when 'number' then 6 when 'scratch' then 10 when 'rush' then 10 end; begin
  if mx is null or p_won is null or p_guesses is null or p_guesses not between 1 and mx or p_day is distinct from (now() at time zone 'America/New_York')::date-date '2026-12-28' then raise exception 'Bad score'; end if;
  perform pg_advisory_xact_lock(hashtext('guest_played'));
  delete from public.guest_plays where at<now()-interval '1 day';
  if (select count(*) from public.guest_plays where at>now()-interval '1 hour')>=40 then return; end if;
  insert into public.guest_plays(day,game) values(p_day,p_game);
  perform public.bot_say('score',json_build_object('name',public.guest_name(p_guest),'day',p_day+1,'game',p_game,'guesses',p_guesses,'won',p_won));
end $$;
revoke all on function public.guest_played(int,text,int,boolean,text) from public;
grant execute on function public.guest_played(int,text,int,boolean,text) to anon, authenticated;

drop function public.practice_played(text,int,boolean,text);
create function public.practice_played(p_game text,p_guesses int,p_won boolean,p_token text default null,p_guest text default null) returns void language plpgsql security definer set search_path='' as $$
declare mx int:=case p_game when 'riddle' then 5 when 'crafting' then 5 when 'outline' then 5 when 'item' then 8 when 'recipe' then 6 when 'picture' then 6 when 'sound' then 5 when 'zoom' then 5 when 'number' then 6 when 'scratch' then 10 when 'rush' then 10 end; who text; begin
  if mx is null or p_won is null or p_guesses is null or p_guesses not between 1 and mx then raise exception 'Bad score'; end if;
  if public.slow_down('practice',200,3600) then return; end if;
  if p_token is not null then begin
    select public.sc_show(a.name) into who from public.accounts a where a.id=public.acct_who(p_token) and a.name is not null;
  exception when others then who:=null; end; end if;
  perform public.bot_say('score',json_build_object('name',coalesce(who,public.guest_name(p_guest)),'game',p_game,'guesses',p_guesses,'won',p_won,'practice',true));
end $$;
revoke all on function public.practice_played(text,int,boolean,text,text) from public;
grant execute on function public.practice_played(text,int,boolean,text,text) to anon, authenticated;
notify pgrst, 'reload schema';
