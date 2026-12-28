-- Friends now have to say yes. A friendship is two rows, one each way.
create table public.friend_requests(sender bigint not null references public.accounts(id) on delete cascade, receiver bigint not null references public.accounts(id) on delete cascade, declined boolean not null default false, hidden boolean not null default false, at timestamptz not null default now(), primary key(sender,receiver));
create index friend_requests_receiver on public.friend_requests(receiver);
alter table public.friend_requests enable row level security;
revoke all on public.friend_requests from public, anon, authenticated;
create function public.friend_id(p_name text) returns bigint language sql stable set search_path='' as $$ select id from public.accounts where name_key=public.sc_mark('n:'||lower(btrim(coalesce(p_name,'')))) $$;
create function public.friend_join(p_me bigint,p_them bigint) returns text language plpgsql set search_path='' as $$ begin
  perform 1 from public.accounts where id in(p_me,p_them) order by id for update;
  if (select count(*) from public.friends where account=p_me)>=50 then return 'Your friends list is full.'; end if;
  if (select count(*) from public.friends where account=p_them)>=50 then return 'Their friends list is full.'; end if;
  insert into public.friends values(p_me,p_them),(p_them,p_me) on conflict do nothing;
  delete from public.friend_requests where (sender=p_me and receiver=p_them) or (sender=p_them and receiver=p_me); return null; end $$;
create or replace function public.friend_add(p_token text,p_name text) returns json language plpgsql security definer set search_path='' as $$
declare i bigint:=public.acct_who(p_token); f public.accounts; e text; begin
  if public.slow_down('add:'||i,60,3600) then return json_build_object('error','That is a lot of tries. Wait an hour.'); end if;
  if (select name from public.accounts where id=i) is null then return json_build_object('error','Pick a username first.'); end if;
  select * into f from public.accounts where id=public.friend_id(p_name);
  if f.id is null then return json_build_object('error','Nobody has that username.'); end if;
  if f.id=i then return json_build_object('error','That is you.'); end if;
  if exists(select 1 from public.friends where account=i and friend=f.id) then return json_build_object('error','You are already friends.'); end if;
  if exists(select 1 from public.friend_requests where sender=f.id and receiver=i) then
    e:=public.friend_join(i,f.id); if e is not null then return json_build_object('error',e); end if;
    return json_build_object('name',public.sc_show(f.name),'state','friends'); end if;
  if exists(select 1 from public.friend_requests where sender=i and receiver=f.id and not hidden) then return json_build_object('error','You already asked them. They need to accept.'); end if;
  if (select count(*) from public.friend_requests where sender=i and not hidden)>=50 then return json_build_object('error','You have too many requests waiting.'); end if;
  if (select count(*) from public.friend_requests where receiver=f.id and not declined)>=100 then return json_build_object('error','They have too many requests waiting.'); end if;
  insert into public.friend_requests(sender,receiver) values(i,f.id) on conflict(sender,receiver) do update set hidden=false;
  return json_build_object('name',public.sc_show(f.name),'state','sent'); end $$;
-- a declined request stays quiet: the sender only sees it waiting, and cannot use a new one to nag
create function public.friend_answer(p_token text,p_name text,p_yes boolean) returns json language plpgsql security definer set search_path='' as $$
declare i bigint:=public.acct_who(p_token); f bigint:=public.friend_id(p_name); e text; begin
  if p_yes is null or not exists(select 1 from public.friend_requests where sender=f and receiver=i and not declined) then return json_build_object('error','That request is gone.'); end if;
  if p_yes then e:=public.friend_join(i,f); if e is not null then return json_build_object('error',e); end if;
  else update public.friend_requests set declined=true where sender=f and receiver=i; end if; return json_build_object('ok',true); end $$;
create function public.friend_requests(p_token text) returns json language plpgsql security definer set search_path='' as $$ declare i bigint:=public.acct_who(p_token); begin
  return json_build_object('in',(select coalesce(json_agg(public.sc_show(a.name) order by r.at),'[]'::json) from public.friend_requests r join public.accounts a on a.id=r.sender where r.receiver=i and not r.declined and a.name is not null),
    'out',(select coalesce(json_agg(public.sc_show(a.name) order by r.at),'[]'::json) from public.friend_requests r join public.accounts a on a.id=r.receiver where r.sender=i and not r.hidden and a.name is not null)); end $$;
create or replace function public.friend_remove(p_token text,p_name text) returns void language plpgsql security definer set search_path='' as $$ declare i bigint:=public.acct_who(p_token); f bigint:=public.friend_id(p_name); begin
  delete from public.friends where (account=i and friend=f) or (account=f and friend=i);
  delete from public.friend_requests where sender=i and receiver=f and not declined; update public.friend_requests set hidden=true where sender=i and receiver=f; end $$;
revoke all on function public.friend_id(text),public.friend_join(bigint,bigint),public.friend_answer(text,text,boolean),public.friend_requests(text) from public, anon, authenticated;
grant execute on function public.friend_answer(text,text,boolean),public.friend_requests(text) to anon, authenticated;
alter view admin.accounts rename column added_by to friend_count;
create view admin.friend_requests as select public.sc_show(a.name) as sent_by, public.sc_show(b.name) as sent_to, case when r.declined then 'declined' else 'waiting' end as state, date_trunc('minute',r.at at time zone 'America/New_York') as sent_eastern
from public.friend_requests r join public.accounts a on a.id=r.sender join public.accounts b on b.id=r.receiver order by r.at desc;
revoke all on all tables in schema admin from public, anon, authenticated;
