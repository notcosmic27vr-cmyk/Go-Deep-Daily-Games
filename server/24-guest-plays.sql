-- The bot also says when someone who is not signed in finishes a daily game. No name or id is kept.
-- Anyone can call this, so it is capped: 40 an hour, however many people ask.
create table public.guest_plays(day int not null, game text not null, at timestamptz not null default now());
alter table public.guest_plays enable row level security;
revoke all on public.guest_plays from public, anon, authenticated;
create function public.guest_played(p_day int,p_game text,p_guesses int,p_won boolean) returns void language plpgsql security definer set search_path='' as $$
declare mx int:=case p_game when 'riddle' then 5 when 'crafting' then 5 when 'outline' then 5 when 'item' then 8 when 'recipe' then 6 when 'picture' then 6 when 'sound' then 5 end; begin
  if mx is null or p_won is null or p_guesses is null or p_guesses not between 1 and mx or p_day is distinct from (now() at time zone 'America/New_York')::date-date '2026-12-28' then raise exception 'Bad score'; end if;
  perform pg_advisory_xact_lock(hashtext('guest_played'));
  delete from public.guest_plays where at<now()-interval '1 day';
  if (select count(*) from public.guest_plays where at>now()-interval '1 hour')>=40 then return; end if;
  insert into public.guest_plays(day,game) values(p_day,p_game);
  perform public.bot_say('score',json_build_object('name','A guest','day',p_day+1,'game',p_game,'guesses',p_guesses,'won',p_won));
end $$;
revoke all on function public.guest_played(int,text,int,boolean) from public;
grant execute on function public.guest_played(int,text,int,boolean) to anon, authenticated;
notify pgrst, 'reload schema';
