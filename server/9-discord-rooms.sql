-- The lobby message is remembered so it can be edited when its room closes. Empty rooms close by themselves within a few minutes.
create extension if not exists pg_cron;
create table public.bot_rooms(room text primary key, channel text not null, message text not null, name text not null, made timestamptz not null default now());
alter table public.bot_rooms enable row level security;
revoke all on public.bot_rooms from public, anon, authenticated;
create function public.bot_on_closed() returns trigger language plpgsql security definer set search_path='' as $$ begin
  perform public.bot_say('closed',json_build_object('room',old.code)); return null; exception when others then return null; end $$;
create trigger bot_closed after delete on public.party_rooms for each row execute function public.bot_on_closed();
create function public.bot_room(p_room text,p_channel text default null,p_message text default null,p_name text default null,p_forget boolean default false) returns json language plpgsql security definer set search_path='' as $$ declare r json; begin
  if p_message is not null then insert into public.bot_rooms(room,channel,message,name) values(p_room,p_channel,p_message,p_name) on conflict(room) do update set channel=excluded.channel,message=excluded.message,name=excluded.name; end if;
  select to_json(b) into r from public.bot_rooms b where room=p_room; if p_forget then delete from public.bot_rooms where room=p_room; end if; return r; end $$;
create function public.bot_sweep() returns void language plpgsql set search_path='' as $$ begin
  delete from public.party_rooms r where r.made<now()-interval '5 minutes' and not exists(select 1 from public.party_players p where p.room=r.code and p.seen>now()-interval '5 minutes');
  delete from public.bot_rooms where made<now()-interval '7 days';
  if exists(select 1 from public.bot_events where tries<5 and (taken is null or taken<now()-interval '1 minute')) then
    perform net.http_post(url:='https://ojkxzqyrmosvydkfdwrz.supabase.co/functions/v1/discord',body:='{"go":1}'::jsonb); end if; end $$;
revoke all on function public.bot_on_closed(),public.bot_room(text,text,text,text,boolean),public.bot_sweep() from public, anon, authenticated;
grant execute on function public.bot_room(text,text,text,text,boolean) to service_role;
select cron.schedule('bot-sweep','* * * * *','select public.bot_sweep()');
notify pgrst, 'reload schema';
