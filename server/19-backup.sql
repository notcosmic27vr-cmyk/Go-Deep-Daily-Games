-- A copy of accounts, scores, friends, requests and suggestions every night, kept for 7 days. Closed to the site: only the owner can use it.
create schema if not exists backup; revoke all on schema backup from public, anon, authenticated, service_role;
create table if not exists backup.copies(day date not null, tbl text not null, rows jsonb not null, made timestamptz not null default now(), primary key(day,tbl)); alter table backup.copies enable row level security;
-- select backup.save();   makes today's copy now
create or replace function backup.save() returns text language plpgsql set search_path='' as $$
declare d date:=(now() at time zone 'America/New_York')::date; begin
  insert into backup.copies(day,tbl,rows)
    select d,'accounts',coalesce(jsonb_agg(to_jsonb(t)),'[]') from public.accounts t union all select d,'scores',coalesce(jsonb_agg(to_jsonb(t)),'[]') from public.scores t
    union all select d,'friends',coalesce(jsonb_agg(to_jsonb(t)),'[]') from public.friends t union all select d,'friend_requests',coalesce(jsonb_agg(to_jsonb(t)),'[]') from public.friend_requests t
    union all select d,'ideas',coalesce(jsonb_agg(to_jsonb(t)),'[]') from public.ideas t
    on conflict(day,tbl) do update set rows=excluded.rows,made=now();
  delete from backup.copies where day<=d-7; return 'Saved '||d; end $$;
-- select * from backup.list;   what is saved
create or replace view backup.list as select day,max(made) at time zone 'America/New_York' as saved_eastern,sum(jsonb_array_length(rows)) filter(where tbl='accounts') as accounts,sum(jsonb_array_length(rows)) filter(where tbl='scores') as scores,sum(jsonb_array_length(rows)) filter(where tbl='friends')/2 as friendships,sum(jsonb_array_length(rows)) filter(where tbl='ideas') as suggestions from backup.copies group by day order by day desc;
-- select backup.restore('2026-12-29');         puts back whatever is missing, and touches nothing else
-- select backup.restore('2026-12-29',true);    also sets names, saves, scores and suggestions back to how they were that day
create or replace function backup.restore(p_day date,p_all boolean default false) returns text language plpgsql set search_path='' as $$
declare a int; s int; f int; r int; i int; g jsonb:=(select jsonb_object_agg(tbl,rows) from backup.copies where day=p_day); begin
  if g is null then raise exception 'There is no copy for %. Run: select * from backup.list;',p_day; end if;
  if p_all then
    update public.accounts t set name=x.name,name_key=x.name_key,data=x.data from jsonb_populate_recordset(null::public.accounts,g->'accounts') x where x.id=t.id;
    update public.scores t set guesses=x.guesses,won=x.won,tries=x.tries from jsonb_populate_recordset(null::public.scores,g->'scores') x where (x.account,x.day,x.game)=(t.account,t.day,t.game);
    update public.ideas t set text=x.text,status=x.status,vote=x.vote from jsonb_populate_recordset(null::public.ideas,g->'ideas') x where x.id=t.id;
  end if;
  insert into public.accounts overriding system value select * from jsonb_populate_recordset(null::public.accounts,g->'accounts') on conflict do nothing; get diagnostics a=row_count;
  insert into public.scores select x.* from jsonb_populate_recordset(null::public.scores,g->'scores') x join public.accounts c on c.id=x.account on conflict do nothing; get diagnostics s=row_count;
  insert into public.friends select x.* from jsonb_populate_recordset(null::public.friends,g->'friends') x join public.accounts c on c.id=x.account join public.accounts e on e.id=x.friend on conflict do nothing; get diagnostics f=row_count;
  insert into public.friend_requests select x.* from jsonb_populate_recordset(null::public.friend_requests,g->'friend_requests') x join public.accounts c on c.id=x.sender join public.accounts e on e.id=x.receiver where not exists(select 1 from public.friends z where z.account=x.sender and z.friend=x.receiver) on conflict do nothing; get diagnostics r=row_count;
  insert into public.ideas overriding system value select (jsonb_populate_record(null::public.ideas,case when exists(select 1 from public.accounts c where c.id=(y->>'account')::bigint) then y else y||'{"account":null}' end)).* from jsonb_array_elements(g->'ideas') y on conflict do nothing; get diagnostics i=row_count;
  return format('Put back %s accounts, %s scores, %s friendships, %s friend requests, %s suggestions.%s',a,s,f/2,r,i,case when a>0 then ' Those people need to sign in again.' else '' end); end $$;
-- someone who deletes their own account on the site is taken out of the copies too
create or replace function backup.forget(p_id bigint) returns void language sql security definer set search_path='' as $$
  update backup.copies set rows=case tbl when 'ideas' then (select coalesce(jsonb_agg(case when y->>'account'=p_id::text then y||'{"account":null}' else y end),'[]') from jsonb_array_elements(rows) y)
    else (select coalesce(jsonb_agg(y),'[]') from jsonb_array_elements(rows) y where p_id::text<>all(array[case tbl when 'accounts' then y->>'id' else '' end,coalesce(y->>'account',''),coalesce(y->>'friend',''),coalesce(y->>'sender',''),coalesce(y->>'receiver','')])) end $$;
revoke all on all tables in schema backup from public, anon, authenticated, service_role; revoke all on all functions in schema backup from public, anon, authenticated, service_role;
create or replace function public.acct_delete(p_token text,p_confirm text) returns void language plpgsql security definer set search_path='' as $$ declare i bigint:=public.acct_who(p_token); begin
  if p_confirm is distinct from 'delete my account' then raise exception 'Not confirmed'; end if; delete from public.accounts where id=i; perform backup.forget(i); end $$;
select cron.schedule('nightly-backup','30 9 * * *','select backup.save()');
select backup.save();
