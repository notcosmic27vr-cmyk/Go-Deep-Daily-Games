-- Everything you and your friends guessed on one day. A game's guesses are left out until you have finished it, unless the day is over.
create or replace function public.friend_day(p_token text,p_day int) returns json language plpgsql security definer set search_path='' as $$
declare i bigint:=public.acct_who(p_token); past boolean:=p_day<(now() at time zone 'America/New_York')::date-date '2026-12-28'; begin
  return (select coalesce(json_object_agg(public.sc_show(a.name),t.g),'{}'::json) from public.accounts a, lateral (select json_object_agg(s.game,public.sc_show(s.tries)::json) g from public.scores s
      where s.account=a.id and s.day=p_day and s.tries is not null and (past or exists(select 1 from public.scores o where o.account=i and o.day=p_day and o.game=s.game))) t
    where a.name is not null and t.g is not null and (a.id=i or a.id in(select f.friend from public.friends f where f.account=i))); end $$;
revoke all on function public.friend_day(text,int) from public; grant execute on function public.friend_day(text,int) to anon, authenticated;
notify pgrst, 'reload schema';
