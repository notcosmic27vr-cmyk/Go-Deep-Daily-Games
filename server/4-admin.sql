-- Readable lists for the site owner. They sit in their own schema, which the website's API does not serve and visitors have no rights to.
-- In the dashboard: Table Editor, switch the schema from "public" to "admin".
create schema admin;
revoke all on schema admin from public, anon, authenticated;
create view admin.accounts as
with d as materialized (select a.id,a.made,case when a.name is not null then public.sc_show(a.name) end as username,case when a.data is not null then public.sc_show(a.data)::jsonb end as data from public.accounts a),
 today as (select greatest(0,(now() at time zone 'America/New_York'-interval '12 hours')::date-date '2026-12-28') as n),
 pts as (select s.account,count(*) as finished,count(*) filter(where s.won) as solved,sum(case when s.won then round(100.0*(m.mx-s.guesses+1)/m.mx) else 0 end)::int as points,max(s.day) as last_day
  from public.scores s join (values('item',8),('recipe',6),('picture',6),('riddle',5),('crafting',5),('outline',5),('sound',5)) m(game,mx) using(game) group by s.account)
select coalesce(d.username,'(no username yet)') as username, coalesce(p.points,0) as points, coalesce(p.finished,0) as games_finished, coalesce(p.solved,0) as games_solved,
 case when p.finished>0 then round(100.0*p.solved/p.finished)::int end as solved_percent,
 coalesce(st.now,0) as streak_now, coalesce(st.best,0) as best_streak, st.each as streaks_by_game,
 (select string_agg(f.username,', ' order by f.username) from public.friends x join d f on f.id=x.friend where x.account=d.id) as friends,
 (select count(*) from public.friends x where x.friend=d.id) as added_by,
 p.last_day+1 as last_day_played, date_trunc('minute',d.made at time zone 'America/New_York') as joined_eastern,
 (select date_trunc('minute',max(t.used) at time zone 'America/New_York') from public.account_tokens t where t.account=d.id) as last_seen_eastern,
 (select count(*) from public.account_tokens t where t.account=d.id) as signed_in_devices, d.id
from d left join pts p on p.account=d.id left join lateral (
 select max((v->>'b')::int) as best, max(case when (v->>'l')::int>=(select n from today)-1 then (v->>'s')::int else 0 end) as now,
  string_agg(k||' '||(case when (v->>'l')::int>=(select n from today)-1 then v->>'s' else '0' end)||' (best '||(v->>'b')||')',', ' order by k) as each
 from jsonb_each(case when jsonb_typeof(d.data->'st')='object' then d.data->'st' else '{}' end) e(k,v)
 where jsonb_typeof(v)='object' and v->>'b' ~ '^\d{1,6}$' and v->>'s' ~ '^\d{1,6}$' and v->>'l' ~ '^-?\d{1,6}$') st on true
order by points desc, d.id;
create view admin.scores as
select public.sc_show(a.name) as username, s.day+1 as day, date '2026-12-28'+s.day as date, s.game, case when s.won then 'solved' else 'missed' end as result, s.guesses, date_trunc('minute',s.at at time zone 'America/New_York') as finished_eastern
from public.scores s join public.accounts a on a.id=s.account order by s.at desc;
revoke all on all tables in schema admin from public, anon, authenticated;
