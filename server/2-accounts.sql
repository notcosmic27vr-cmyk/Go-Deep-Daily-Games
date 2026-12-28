-- Google accounts, usernames, friends and scores.
-- Usernames, saved progress and Google's account number are stored scrambled: the key sits in Supabase Vault, not in these tables.
create extension if not exists pgcrypto with schema extensions;
select vault.create_secret(encode(extensions.gen_random_bytes(32),'hex'),'site_key','Scrambles usernames and progress');
create table public.site_config(key text primary key, value text not null);
create table public.accounts(id bigint generated always as identity primary key, google text unique not null, name_key text unique, name bytea, data bytea, made timestamptz not null default now());
create table public.account_tokens(token text primary key, account bigint not null references public.accounts(id) on delete cascade, used timestamptz not null default now());
create index account_tokens_account on public.account_tokens(account);
create table public.friends(account bigint not null references public.accounts(id) on delete cascade, friend bigint not null references public.accounts(id) on delete cascade, primary key(account,friend));
create index friends_friend on public.friends(friend);
create table public.scores(account bigint not null references public.accounts(id) on delete cascade, day int not null, game text not null, guesses int not null, won boolean not null, at timestamptz not null default now(), primary key(account,day,game));
alter table public.site_config enable row level security; alter table public.accounts enable row level security; alter table public.account_tokens enable row level security; alter table public.friends enable row level security; alter table public.scores enable row level security;
revoke all on public.site_config, public.accounts, public.account_tokens, public.friends, public.scores from public, anon, authenticated;

create function public.sk() returns text language sql stable set search_path='' as $$ select decrypted_secret from vault.decrypted_secrets where name='site_key' $$;
create function public.sc_mark(t text) returns text language sql stable set search_path='' as $$ select encode(extensions.hmac(t,public.sk(),'sha256'),'hex') $$;
create function public.sc_hide(t text) returns bytea language sql volatile set search_path='' as $$ select extensions.pgp_sym_encrypt(t,public.sk()) $$;
create function public.sc_show(b bytea) returns text language sql stable set search_path='' as $$ select extensions.pgp_sym_decrypt(b,public.sk()) $$;
create function public.acct_token(p_id bigint) returns text language plpgsql set search_path='' as $$
declare s text:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''); begin
  delete from public.account_tokens where account=p_id and token not in(select token from public.account_tokens where account=p_id order by used desc limit 9);
  insert into public.account_tokens(token,account) values(encode(sha256(s::bytea),'hex'),p_id); return s; end $$;
create function public.acct_who(p_token text) returns bigint language plpgsql set search_path='' as $$
declare i bigint; begin update public.account_tokens set used=now() where token=encode(sha256(p_token::bytea),'hex') returning account into i; if i is null then raise exception 'You are signed out'; end if; return i; end $$;

create function public.acct_google(p_sub text,p_aud text) returns json language plpgsql security definer set search_path='' as $$
declare i bigint; n bytea; begin
  if p_sub !~ '^[0-9]{5,40}$' or not exists(select 1 from public.site_config where key='google_client_id' and value=p_aud) then raise exception 'That Google sign-in is not for this site'; end if;
  insert into public.accounts(google) values(public.sc_mark('g:'||p_sub)) on conflict(google) do update set google=excluded.google returning id,name into i,n;
  return json_build_object('token',public.acct_token(i),'name',case when n is not null then public.sc_show(n) end); end $$;
create function public.acct_name(p_token text,p_name text) returns json language plpgsql security definer set search_path='' as $$
declare i bigint:=public.acct_who(p_token); n text:=btrim(coalesce(p_name,'')); begin
  if n !~ '^[A-Za-z0-9_]{3,16}$' then return json_build_object('error','Usernames are 3 to 16 letters, numbers or _.'); end if;
  begin update public.accounts set name_key=public.sc_mark('n:'||lower(n)), name=public.sc_hide(n) where id=i;
  exception when unique_violation then return json_build_object('error','That username is taken. Try another.'); end;
  return json_build_object('name',n); end $$;
create function public.acct_load(p_token text) returns json language plpgsql security definer set search_path='' as $$ declare i bigint:=public.acct_who(p_token); a public.accounts; begin
  select * into a from public.accounts where id=i; return json_build_object('name',case when a.name is not null then public.sc_show(a.name) end,'data',case when a.data is not null then public.sc_show(a.data)::json end); end $$;
create function public.acct_save(p_token text,p_data jsonb) returns void language plpgsql security definer set search_path='' as $$ declare i bigint:=public.acct_who(p_token); begin
  if length(p_data::text)>20000 then raise exception 'Too much data'; end if; update public.accounts set data=public.sc_hide(p_data::text) where id=i; end $$;
create function public.acct_out(p_token text) returns void language sql security definer set search_path='' as $$ delete from public.account_tokens where token=encode(sha256(p_token::bytea),'hex') $$;
create function public.acct_delete(p_token text) returns void language plpgsql security definer set search_path='' as $$ declare i bigint:=public.acct_who(p_token); begin delete from public.accounts where id=i; end $$;
create function public.acct_score(p_token text,p_day int,p_game text,p_guesses int,p_won boolean) returns void language plpgsql security definer set search_path='' as $$ declare i bigint:=public.acct_who(p_token); begin
  if p_game not in('riddle','crafting','outline','item','recipe','picture','sound') or p_guesses not between 1 and 8 then raise exception 'Bad score'; end if;
  if abs(p_day-((now() at time zone 'utc')::date-date '2026-12-28')) > 1 then raise exception 'Wrong day'; end if;
  insert into public.scores(account,day,game,guesses,won) values(i,p_day,p_game,p_guesses,p_won) on conflict do nothing; end $$;
create function public.friend_add(p_token text,p_name text) returns json language plpgsql security definer set search_path='' as $$ declare i bigint:=public.acct_who(p_token); f public.accounts; begin
  select * into f from public.accounts where name_key=public.sc_mark('n:'||lower(btrim(coalesce(p_name,''))));
  if f.id is null then return json_build_object('error','Nobody has that username.'); end if;
  if f.id=i then return json_build_object('error','That is you.'); end if;
  if (select count(*) from public.friends where account=i)>=50 then return json_build_object('error','Your friends list is full.'); end if;
  insert into public.friends values(i,f.id) on conflict do nothing; if not found then return json_build_object('error','You already added them.'); end if;
  return json_build_object('name',public.sc_show(f.name)); end $$;
create function public.friend_remove(p_token text,p_name text) returns void language plpgsql security definer set search_path='' as $$ declare i bigint:=public.acct_who(p_token); begin
  delete from public.friends where account=i and friend=(select id from public.accounts where name_key=public.sc_mark('n:'||lower(p_name))); end $$;
create function public.friend_board(p_token text,p_from int) returns json language plpgsql security definer set search_path='' as $$ declare i bigint:=public.acct_who(p_token); begin
  return (select coalesce(json_agg(json_build_object('name',public.sc_show(a.name),'me',a.id=i,'scores',(select coalesce(json_agg(json_build_array(s.day,s.game,s.guesses,s.won)),'[]'::json) from public.scores s where s.account=a.id and s.day>=p_from and s.day<p_from+8))),'[]'::json)
    from public.accounts a where a.name is not null and (a.id=i or a.id in(select friend from public.friends where account=i))); end $$;
revoke all on function public.sk(),public.sc_mark(text),public.sc_hide(text),public.sc_show(bytea),public.acct_token(bigint),public.acct_who(text),public.acct_google(text,text),public.acct_name(text,text),public.acct_load(text),public.acct_save(text,jsonb),public.acct_out(text),public.acct_delete(text),public.acct_score(text,int,text,int,boolean),public.friend_add(text,text),public.friend_remove(text,text),public.friend_board(text,int) from public, anon, authenticated;
grant execute on function public.acct_name(text,text),public.acct_load(text),public.acct_save(text,jsonb),public.acct_out(text),public.acct_delete(text),public.acct_score(text,int,text,int,boolean),public.friend_add(text,text),public.friend_remove(text,text),public.friend_board(text,int) to anon, authenticated;
grant execute on function public.acct_google(text,text) to service_role;
-- Then: insert into public.site_config values('google_client_id','...');  and deploy server/google/index.ts as the edge function "google" (verify_jwt off).
