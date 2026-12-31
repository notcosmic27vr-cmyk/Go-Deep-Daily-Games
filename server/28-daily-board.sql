-- today's leaderboard for the bot: points from today's games only (Eastern), accounts with a username. Gifts and guests are not in it
create function public.bot_daily() returns json language sql stable security definer set search_path='' as $$
  with t as (select (now() at time zone 'America/New_York')::date-date '2026-12-28' as n)
  select json_build_object('day',(select n+1 from t),'list',coalesce(json_agg(q order by q.p desc,q.g,lower(q.n)),'[]'::json)) from (
    select public.sc_show(a.name) as n, count(*) as g, array_agg(s.game) as done, sum(case when s.won then round(100.0*(m.mx-s.guesses+1)/m.mx) else 0 end)::int as p
    from public.scores s join public.accounts a on a.id=s.account and a.name is not null
    join (values ('item',8),('recipe',6),('picture',6),('riddle',5),('crafting',5),('outline',5),('sound',5),('zoom',5),('number',6),('scratch',10),('rush',10)) m(game,mx) using (game)
    where s.day=(select n from t) group by a.id) q $$;
revoke all on function public.bot_daily() from public, anon, authenticated;
grant execute on function public.bot_daily() to service_role;
notify pgrst, 'reload schema';
