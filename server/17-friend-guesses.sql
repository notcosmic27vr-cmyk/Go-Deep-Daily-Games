-- What friends guessed. Stored encrypted with each score, and only given out for games you have finished yourself (or days that are over).
alter table public.scores add column if not exists tries bytea;
create or replace function public.tries_of(p_account bigint,p_day int,p_game text,p_n int) returns bytea language plpgsql stable security definer set search_path='' as $$
declare j jsonb; begin
  select public.sc_show(a.data)::jsonb into j from public.accounts a where a.id=p_account and a.data is not null;
  if j->>'day' is distinct from p_day::text or jsonb_typeof(j->'g'->p_game) is distinct from 'array' or jsonb_array_length(j->'g'->p_game)<>p_n or length((j->'g'->p_game)::text)>4000 then return null; end if;
  return public.sc_hide((j->'g'->p_game)::text); exception when others then return null; end $$;
revoke all on function public.tries_of(bigint,int,text,int) from public, anon, authenticated;
do $do$ declare d text; n text; begin d:=pg_get_functiondef('public.acct_score(text,integer,text,integer,boolean)'::regprocedure);
  n:=replace(d,'insert into public.scores(account,day,game,guesses,won) values(i,p_day,p_game,p_guesses,p_won)','insert into public.scores(account,day,game,guesses,won,tries) values(i,p_day,p_game,p_guesses,p_won,public.tries_of(i,p_day,p_game,p_guesses))');
  if n=d then raise exception 'score'; end if; execute n; end $do$;
update public.scores s set tries=public.tries_of(s.account,s.day,s.game,s.guesses) where tries is null;
create or replace function public.friend_tries(p_token text,p_day int,p_game text) returns json language plpgsql security definer set search_path='' as $$
declare i bigint:=public.acct_who(p_token); begin
  if p_day is null or p_day>=(now() at time zone 'America/New_York')::date-date '2026-12-28' and not exists(select 1 from public.scores where account=i and day=p_day and game=p_game) then raise exception 'Finish this game first'; end if;
  return (select coalesce(json_agg(json_build_object('name',public.sc_show(a.name),'guesses',s.guesses,'won',s.won,'list',case when s.tries is not null then public.sc_show(s.tries)::json end) order by s.won desc,s.guesses,s.at),'[]'::json)
    from public.friends f join public.accounts a on a.id=f.friend and a.name is not null join public.scores s on s.account=a.id and s.day=p_day and s.game=p_game where f.account=i); end $$;
revoke all on function public.friend_tries(text,int,text) from public; grant execute on function public.friend_tries(text,int,text) to anon, authenticated;
notify pgrst, 'reload schema';
