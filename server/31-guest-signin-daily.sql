-- "Guest 3 has signed in as name", once for each guest and account; and guests on today's leaderboard
alter table public.guests add column account bigint references public.accounts(id) on delete set null;
alter table public.guest_plays add column guest bigint, add column guesses int, add column won boolean;

create function public.guest_signed_in(p_token text,p_guest text) returns void language plpgsql security definer set search_path='' as $$
declare i bigint:=public.acct_who(p_token); who text; k bigint; begin
  select public.sc_show(a.name) into who from public.accounts a where a.id=i and a.name is not null;
  if who is null or p_guest is null or p_guest !~ '^[0-9a-f]{32}$' then return; end if;
  update public.guests set account=i where key=public.sc_mark('g:'||p_guest) and account is distinct from i returning n into k;
  if k is not null then perform public.bot_say('score',json_build_object('signin',true,'n',k,'name',who)); end if;
end $$;
revoke all on function public.guest_signed_in(text,text) from public;
grant execute on function public.guest_signed_in(text,text) to anon, authenticated;

create or replace function public.guest_played(p_day int,p_game text,p_guesses int,p_won boolean,p_guest text default null) returns void language plpgsql security definer set search_path='' as $$
declare mx int:=case p_game when 'riddle' then 5 when 'crafting' then 5 when 'outline' then 5 when 'item' then 8 when 'recipe' then 6 when 'picture' then 6 when 'sound' then 5 when 'zoom' then 5 when 'number' then 6 when 'scratch' then 10 when 'rush' then 10 end; who text; begin
  if mx is null or p_won is null or p_guesses is null or p_guesses not between 1 and mx or p_day is distinct from (now() at time zone 'America/New_York')::date-date '2026-12-28' then raise exception 'Bad score'; end if;
  perform pg_advisory_xact_lock(hashtext('guest_played'));
  delete from public.guest_plays where at<now()-interval '90 days';
  if (select count(*) from public.guest_plays where at>now()-interval '1 hour')>=40 then return; end if;
  who:=public.guest_name(p_guest);
  insert into public.guest_plays(day,game,guest,guesses,won) values(p_day,p_game,substring(who from '^Guest (\d+)$')::bigint,p_guesses,p_won);
  perform public.bot_say('score',json_build_object('name',who,'day',p_day+1,'game',p_game,'guesses',p_guesses,'won',p_won));
end $$;

-- the leaderboard for a run of days, guests included. Guest results are only there from Dec 30 on, and are kept 90 days
drop function public.bot_daily();
create function public.bot_board(p_from int,p_to int) returns json language sql stable security definer set search_path='' as $$
  with r as (
    select 'a'||a.id as who, public.sc_show(a.name) as n, s.day, s.game, s.guesses, s.won
    from public.scores s join public.accounts a on a.id=s.account and a.name is not null where s.day between p_from and p_to
    union all
    (select distinct on (p.guest,p.day,p.game) 'g'||p.guest, 'Guest '||p.guest, p.day, p.game, p.guesses, p.won
    from public.guest_plays p left join public.guests g on g.n=p.guest
    where p.day between p_from and p_to and p.guest is not null
      and not exists(select 1 from public.scores s where s.account=g.account and s.day=p.day and s.game=p.game)
    order by p.guest,p.day,p.game,p.at))
  select coalesce(json_agg(q order by q.p desc,q.g,lower(q.n)),'[]'::json) from (
    select r.n, count(*) as g, array_agg(r.game) as done, sum(case when r.won then round(100.0*(m.mx-r.guesses+1)/m.mx) else 0 end)::int as p
    from r join (values ('item',8),('recipe',6),('picture',6),('riddle',5),('crafting',5),('outline',5),('sound',5),('zoom',5),('number',6),('scratch',10),('rush',10)) m(game,mx) using (game)
    group by r.who, r.n) q $$;
-- p_day is the day number as the site shows it. Left out, or later than today, it is today
create function public.bot_daily(p_day int default null) returns json language sql stable security definer set search_path='' as $$
  with t as (select (now() at time zone 'America/New_York')::date-date '2026-12-28'+1 as today), d as (select greatest(1,least(coalesce(p_day,today),today)) as day, today from t)
  select json_build_object('day',day,'today',today,'list',public.bot_board(day-1,day-1)) from d $$;
-- today and the six days before it
create function public.bot_week() returns json language sql stable security definer set search_path='' as $$
  with t as (select (now() at time zone 'America/New_York')::date-date '2026-12-28'+1 as today)
  select json_build_object('from',greatest(1,today-6),'to',today,'list',public.bot_board(greatest(1,today-6)-1,today-1)) from t $$;
revoke all on function public.bot_board(int,int), public.bot_daily(int), public.bot_week() from public, anon, authenticated;
grant execute on function public.bot_daily(int), public.bot_week() to service_role;
notify pgrst, 'reload schema';
