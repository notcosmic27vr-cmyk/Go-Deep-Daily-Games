-- The guesses list now has you in it too.
create or replace function public.friend_tries(p_token text,p_day int,p_game text) returns json language plpgsql security definer set search_path='' as $$
declare i bigint:=public.acct_who(p_token); begin
  if p_day is null or p_day>=(now() at time zone 'America/New_York')::date-date '2026-12-28' and not exists(select 1 from public.scores where account=i and day=p_day and game=p_game) then raise exception 'Finish this game first'; end if;
  return (select coalesce(json_agg(json_build_object('name',public.sc_show(a.name),'me',a.id=i,'guesses',s.guesses,'won',s.won,'list',case when s.tries is not null then public.sc_show(s.tries)::json end) order by s.won desc,s.guesses,s.at),'[]'::json)
    from public.accounts a join public.scores s on s.account=a.id and s.day=p_day and s.game=p_game where a.name is not null and (a.id=i or a.id in(select f.friend from public.friends f where f.account=i))); end $$;
