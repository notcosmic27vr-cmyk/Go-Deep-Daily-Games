-- Optional accounts. Passwords are stored only as bcrypt hashes, sign-in tokens only as sha256 hashes.
create extension if not exists pgcrypto with schema extensions;
create table public.accounts(id bigint generated always as identity primary key, key text unique not null, name text not null, pass text not null, data jsonb, fails int not null default 0, locked timestamptz, made timestamptz not null default now());
create table public.account_tokens(token text primary key, account bigint not null references public.accounts(id) on delete cascade, used timestamptz not null default now());
create index account_tokens_account on public.account_tokens(account);
alter table public.accounts enable row level security; alter table public.account_tokens enable row level security;
revoke all on public.accounts, public.account_tokens from public, anon, authenticated;
create function public.acct_token(p_id bigint) returns text language plpgsql set search_path='' as $$
declare s text:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''); begin
  delete from public.account_tokens where account=p_id and token not in(select token from public.account_tokens where account=p_id order by used desc limit 9);
  insert into public.account_tokens(token,account) values(encode(sha256(s::bytea),'hex'),p_id); return s; end $$;
create function public.acct_who(p_token text) returns bigint language plpgsql set search_path='' as $$
declare i bigint; begin update public.account_tokens set used=now() where token=encode(sha256(p_token::bytea),'hex') returning account into i; if i is null then raise exception 'You are signed out'; end if; return i; end $$;
create function public.acct_make(p_name text,p_pass text) returns json language plpgsql security definer set search_path='' as $$
declare n text:=btrim(regexp_replace(coalesce(p_name,''),'\s+',' ','g')); i bigint; begin
  if n !~ '^[A-Za-z0-9_ -]{3,16}$' then return json_build_object('error','Usernames are 3 to 16 letters, numbers, spaces, - or _.'); end if;
  if length(coalesce(p_pass,'')) not between 8 and 72 then return json_build_object('error','Passwords need 8 to 72 characters.'); end if;
  if (select count(*) from public.accounts where made>now()-interval '1 day')>=300 then return json_build_object('error','Too many new accounts today. Try again tomorrow.'); end if;
  insert into public.accounts(key,name,pass) values(lower(n),n,extensions.crypt(p_pass,extensions.gen_salt('bf',9))) on conflict(key) do nothing returning id into i;
  if i is null then return json_build_object('error','That username is taken.'); end if;
  return json_build_object('name',n,'token',public.acct_token(i)); end $$;
create function public.acct_in(p_name text,p_pass text) returns json language plpgsql security definer set search_path='' as $$
declare a public.accounts; begin
  select * into a from public.accounts where key=lower(btrim(regexp_replace(coalesce(p_name,''),'\s+',' ','g'))) for update;
  if a.id is null then perform extensions.crypt(coalesce(p_pass,''),extensions.gen_salt('bf',9)); return json_build_object('error','Wrong username or password.'); end if;
  if a.locked>now() then return json_build_object('error','Too many wrong tries. Wait 10 minutes, then try again.'); end if;
  if a.pass<>extensions.crypt(coalesce(p_pass,''),a.pass) then
    update public.accounts set fails=case when fails>=7 then 0 else fails+1 end, locked=case when fails>=7 then now()+interval '10 minutes' end where id=a.id;
    return json_build_object('error','Wrong username or password.'); end if;
  update public.accounts set fails=0,locked=null where id=a.id;
  return json_build_object('name',a.name,'token',public.acct_token(a.id)); end $$;
create function public.acct_load(p_token text) returns jsonb language plpgsql security definer set search_path='' as $$ declare i bigint:=public.acct_who(p_token); begin return (select data from public.accounts where id=i); end $$;
create function public.acct_save(p_token text,p_data jsonb) returns void language plpgsql security definer set search_path='' as $$ declare i bigint:=public.acct_who(p_token); begin
  if length(p_data::text)>20000 then raise exception 'Too much data'; end if; update public.accounts set data=p_data where id=i; end $$;
create function public.acct_out(p_token text) returns void language sql security definer set search_path='' as $$ delete from public.account_tokens where token=encode(sha256(p_token::bytea),'hex') $$;
create function public.acct_delete(p_token text,p_code text,p_secret text) returns void language plpgsql security definer set search_path='' as $$ declare i bigint:=public.acct_who(p_token); begin
  delete from public.players where code=p_code and secret=encode(sha256(p_secret::bytea),'hex'); delete from public.accounts where id=i; end $$;
revoke all on function public.acct_token(bigint),public.acct_who(text),public.acct_make(text,text),public.acct_in(text,text),public.acct_load(text),public.acct_save(text,jsonb),public.acct_out(text),public.acct_delete(text,text,text) from public, anon, authenticated;
grant execute on function public.acct_make(text,text),public.acct_in(text,text),public.acct_load(text),public.acct_save(text,jsonb),public.acct_out(text),public.acct_delete(text,text,text) to anon, authenticated;
