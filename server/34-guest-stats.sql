-- what one guest number has done in the daily games. guest_plays is only filled from Dec 30 on and kept 90 days
create function public.bot_guest(p_n bigint) returns json language sql stable security definer set search_path='' as $$
  with r as (select distinct on (p.day,p.game) p.day, p.game, p.guesses, p.won from public.guest_plays p where p.guest=p_n order by p.day,p.game,p.at)
  select json_build_object(
    'name',(select public.sc_show(a.name) from public.accounts a where a.id=g.account),
    'points',coalesce((select sum(case when r.won then round(100.0*(m.mx-r.guesses+1)/m.mx) else 0 end)::int from r join (values ('item',8),('recipe',6),('picture',6),('riddle',5),('crafting',5),('outline',5),('sound',5),('zoom',5),('number',6),('scratch',10),('rush',10)) m(game,mx) using (game)),0),
    'played',(select count(*) from r),'solved',(select count(*) from r where r.won),'days',(select count(distinct r.day) from r),
    'today',coalesce((select json_agg(json_build_object('game',r.game,'guesses',r.guesses,'won',r.won)) from r where r.day=(now() at time zone 'America/New_York')::date-date '2026-12-28'),'[]'::json))
  from public.guests g where g.n=p_n $$;
revoke all on function public.bot_guest(bigint) from public, anon, authenticated;
grant execute on function public.bot_guest(bigint) to service_role;
notify pgrst, 'reload schema';
