-- Security tightening, run after 1-party.sql and 2-accounts.sql.
-- Anything added later starts closed to the public.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated;
alter default privileges revoke execute on functions from public;

-- Speed limits. Keys are scrambled, and old rows are cleared as new ones come in.
create table public.limits(key text primary key, n int not null default 1, until timestamptz not null);
create index limits_until on public.limits(until);
alter table public.limits enable row level security;
revoke all on public.limits from public, anon, authenticated;
create function public.slow_down(p_key text,p_max int,p_secs int) returns boolean language plpgsql set search_path='' as $$
declare k int; begin
  delete from public.limits where until<now();
  insert into public.limits as l(key,until) values(public.sc_mark('l:'||p_key),now()+make_interval(secs=>p_secs)) on conflict(key) do update set n=l.n+1 returning n into k;
  return k>p_max; end $$;
-- the visitor's address as Cloudflare saw it, so it cannot be made up in a request
create function public.visitor() returns text language sql stable set search_path='' as $$ select nullif(current_setting('request.headers',true),'')::json->>'cf-connecting-ip' $$;
revoke all on function public.slow_down(text,int,int), public.visitor() from public, anon, authenticated;

-- A sign-in stops working after 90 days without use.
create or replace function public.acct_who(p_token text) returns bigint language plpgsql set search_path='' as $$
declare i bigint; begin update public.account_tokens set used=now() where token=encode(sha256(p_token::bytea),'hex') and used>now()-interval '90 days' returning account into i; if i is null then raise exception 'You are signed out'; end if; return i; end $$;
create or replace function public.acct_token(p_id bigint) returns text language plpgsql set search_path='' as $$
declare s text:=encode(extensions.gen_random_bytes(32),'hex'); begin
  delete from public.account_tokens where used<now()-interval '90 days';
  delete from public.account_tokens where account=p_id and token not in(select token from public.account_tokens where account=p_id order by used desc limit 9);
  insert into public.account_tokens(token,account) values(encode(sha256(s::bytea),'hex'),p_id); return s; end $$;

-- Scores: only for the puzzle day that is on (it starts at 12pm Eastern, with 10 minutes of slack), and only results the game allows.
create or replace function public.acct_score(p_token text,p_day int,p_game text,p_guesses int,p_won boolean) returns void language plpgsql security definer set search_path='' as $$
declare i bigint:=public.acct_who(p_token); m int:=case p_game when 'item' then 8 when 'recipe' then 6 when 'picture' then 6 when 'riddle' then 5 when 'crafting' then 5 when 'outline' then 5 when 'sound' then 5 end; begin
  if m is null or p_guesses is null or p_won is null or p_guesses not between 1 and m or (not p_won and p_guesses<>m) then raise exception 'Bad score'; end if;
  if p_day is null or not exists(select 1 from unnest(array[-10,0,10]) x where greatest(0,((now()+make_interval(mins=>x)) at time zone 'America/New_York'-interval '12 hours')::date-date '2026-12-28')=p_day) then raise exception 'Wrong day'; end if;
  insert into public.scores(account,day,game,guesses,won) values(i,p_day,p_game,p_guesses,p_won) on conflict do nothing; end $$;

-- Stops someone trying thousands of names to find out who plays.
create or replace function public.friend_add(p_token text,p_name text) returns json language plpgsql security definer set search_path='' as $$ declare i bigint:=public.acct_who(p_token); f public.accounts; begin
  if public.slow_down('add:'||i,60,3600) then return json_build_object('error','That is a lot of tries. Wait an hour.'); end if;
  select * into f from public.accounts where name_key=public.sc_mark('n:'||lower(btrim(coalesce(p_name,''))));
  if f.id is null then return json_build_object('error','Nobody has that username.'); end if;
  if f.id=i then return json_build_object('error','That is you.'); end if;
  if (select count(*) from public.friends where account=i)>=50 then return json_build_object('error','Your friends list is full.'); end if;
  insert into public.friends values(i,f.id) on conflict do nothing; if not found then return json_build_object('error','You already added them.'); end if;
  return json_build_object('name',public.sc_show(f.name)); end $$;
create or replace function public.acct_name(p_token text,p_name text) returns json language plpgsql security definer set search_path='' as $$
declare i bigint:=public.acct_who(p_token); n text:=btrim(coalesce(p_name,'')); begin
  if n !~ '^[A-Za-z0-9_]{3,16}$' then return json_build_object('error','Usernames are 3 to 16 letters, numbers or _.'); end if;
  if public.slow_down('name:'||i,20,3600) then return json_build_object('error','That is a lot of tries. Wait an hour.'); end if;
  begin update public.accounts set name_key=public.sc_mark('n:'||lower(n)), name=public.sc_hide(n) where id=i;
  exception when unique_violation then return json_build_object('error','That username is taken. Try another.'); end;
  return json_build_object('name',n); end $$;

-- Party names: no invisible, text-flipping or stacked characters. Rooms: harder codes, emptied sooner, and a limit per visitor.
create or replace function public.party_name(p text) returns text language plpgsql immutable set search_path='' as $$
declare n text; begin if length(coalesce(p,''))>64 then raise exception 'Name must be 1 to 16 characters'; end if;
  n:=btrim(regexp_replace(regexp_replace(normalize(coalesce(p,''),nfc),'[\u0001-\u001f\u007f-\u009f\u00ad\u0300-\u036f\u061c\u115f\u1160\u180e\u200b-\u200f\u2028-\u202e\u2060-\u206f\u2800\u3164\ufeff\uffa0]','','g'),'\s+',' ','g'));
  if char_length(n) not between 1 and 16 then raise exception 'Name must be 1 to 16 characters'; end if; return n; end $$;
create or replace function public.party_make(p_name text) returns json language plpgsql security definer set search_path='' as $$
declare c text; s text:=encode(extensions.gen_random_bytes(32),'hex'); nm text:=public.party_name(p_name); ip text:=public.visitor(); begin
  if ip is not null and public.slow_down('room:'||ip,30,3600) then raise exception 'You have made a lot of rooms. Wait an hour.'; end if;
  delete from public.party_rooms r where r.made<now()-interval '15 minutes' and not exists(select 1 from public.party_players p where p.room=r.code and p.seen>now()-interval '15 minutes');
  if (select count(*) from public.party_rooms)>=500 then raise exception 'Too many rooms are open. Try again later.'; end if;
  loop select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789',get_byte(b,g)%32+1,1),'' order by g) into c from (select extensions.gen_random_bytes(5) b) q, generate_series(0,4) g; exit when not exists(select 1 from public.party_rooms where code=c); end loop;
  insert into public.party_rooms(code) values(c); insert into public.party_players(room,n,secret,name) values(c,1,encode(sha256(s::bytea),'hex'),nm);
  return json_build_object('room',c,'secret',s,'view',public.party_view(c,1)); end $$;
create or replace function public.party_join(p_room text,p_name text) returns json language plpgsql security definer set search_path='' as $$
declare k int; s text:=encode(extensions.gen_random_bytes(32),'hex'); nm text:=public.party_name(p_name); ip text:=public.visitor(); begin
  if ip is not null and public.slow_down('join:'||ip,120,3600) then raise exception 'You have joined a lot of rooms. Wait an hour.'; end if;
  perform public.party_tick(p_room);
  if (select status from public.party_rooms where code=p_room)='play' then raise exception 'That game has already started. Wait for it to end.'; end if;
  if (select count(*) from public.party_players where room=p_room)>=10 then raise exception 'That room is full (10 players)'; end if;
  if exists(select 1 from public.party_players where room=p_room and lower(name)=lower(nm)) then raise exception 'Someone in that room already has that name'; end if;
  select coalesce(max(n),0)+1 into k from public.party_players where room=p_room;
  insert into public.party_players(room,n,secret,name) values(p_room,k,encode(sha256(s::bytea),'hex'),nm); update public.party_rooms set touched=now() where code=p_room;
  return json_build_object('room',p_room,'secret',s,'view',public.party_view(p_room,k)); end $$;
