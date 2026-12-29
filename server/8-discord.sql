-- Discord alerts for the site owner. Events wait in a private table; the "discord" edge function collects them and sends them.
create extension if not exists pg_net with schema extensions;
create table public.bot_events(id bigint generated always as identity primary key, kind text not null, info json not null, made timestamptz not null default now(), taken timestamptz, tries int not null default 0);
alter table public.bot_events enable row level security;
revoke all on public.bot_events from public, anon, authenticated;
-- never lets a problem with the bot get in the way of a game
create function public.bot_say(p_kind text,p_info json) returns void language plpgsql set search_path='' as $$ begin
  if not exists(select 1 from public.site_config where key='discord') then return; end if;
  delete from public.bot_events where made<now()-interval '1 day';
  insert into public.bot_events(kind,info) values(p_kind,p_info);
  perform net.http_post(url:='https://ojkxzqyrmosvydkfdwrz.supabase.co/functions/v1/discord',body:='{"go":1}'::jsonb);
exception when others then null; end $$;
create function public.bot_on_score() returns trigger language plpgsql security definer set search_path='' as $$ begin
  perform public.bot_say('score',(select json_build_object('name',public.sc_show(a.name),'day',new.day+1,'game',new.game,'guesses',new.guesses,'won',new.won) from public.accounts a where a.id=new.account and a.name is not null)); return null;
exception when others then return null; end $$;
create function public.bot_on_lobby() returns trigger language plpgsql security definer set search_path='' as $$ begin
  perform public.bot_say('lobby',json_build_object('name',new.name,'room',new.room)); return null; exception when others then return null; end $$;
create function public.bot_on_over() returns trigger language plpgsql security definer set search_path='' as $$ begin
  perform public.bot_say('party',json_build_object('room',new.code,'players',(select json_agg(json_build_object('name',p.name,'points',p.points,'won',p.n is not distinct from new.winner) order by (p.n is not distinct from new.winner) desc,p.points desc) from public.party_players p where p.room=new.code and p.playing))); return null;
exception when others then return null; end $$;
create trigger bot_score after insert on public.scores for each row execute function public.bot_on_score();
create trigger bot_lobby after insert on public.party_players for each row when (new.n=1) execute function public.bot_on_lobby();
create trigger bot_over after update of status on public.party_rooms for each row when (new.status='over' and old.status='play') execute function public.bot_on_over();
-- only the edge function's own key can use these
create function public.bot_take() returns json language sql security definer set search_path='' as $$
  with t as (update public.bot_events set taken=now(),tries=tries+1 where id in(select id from public.bot_events where (taken is null or taken<now()-interval '1 minute') and tries<5 order by id limit 15 for update skip locked) returning id,kind,info)
  select coalesce(json_agg(t order by id),'[]'::json) from t $$;
create function public.bot_done(p_ids bigint[]) returns void language sql security definer set search_path='' as $$ delete from public.bot_events where id=any(p_ids) $$;
create function public.bot_conf(p_set text default null) returns text language plpgsql security definer set search_path='' as $$ begin
  if p_set is not null then insert into public.site_config values('discord',p_set) on conflict(key) do update set value=excluded.value; end if;
  return (select value from public.site_config where key='discord'); end $$;
create function public.bot_names(p_text text) returns json language sql stable security definer set search_path='' as $$
  select coalesce(json_agg(username),'[]'::json) from (select username from admin.accounts where username not like '(%' and position(lower(p_text) in lower(username))>0 order by lower(username)<>lower(p_text), length(username), username limit 20) q $$;
create function public.bot_stats(p_name text) returns json language sql stable security definer set search_path='' as $$
  select json_build_object('a',to_json(a),'today',(select coalesce(json_agg(json_build_object('game',s.game,'guesses',s.guesses,'won',s.won) order by s.at),'[]'::json) from public.scores s where s.account=a.id and s.day=greatest(0,(now() at time zone 'America/New_York'-interval '12 hours')::date-date '2026-12-28')))
  from admin.accounts a where lower(a.username)=lower(btrim(p_name)) $$;
revoke all on function public.bot_say(text,json),public.bot_on_score(),public.bot_on_lobby(),public.bot_on_over(),public.bot_take(),public.bot_done(bigint[]),public.bot_conf(text),public.bot_names(text),public.bot_stats(text) from public, anon, authenticated;
grant execute on function public.bot_take(),public.bot_done(bigint[]),public.bot_conf(text),public.bot_names(text),public.bot_stats(text) to service_role;
notify pgrst, 'reload schema';
