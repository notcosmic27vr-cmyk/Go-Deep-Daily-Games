-- guests' guesses are now kept with their results (encrypted like accounts'), and /stats detailed reads both
alter table public.guest_plays add column if not exists tries bytea;
do $do$ declare d text; n text; begin
  d:=pg_get_functiondef('public.guest_played(integer,text,integer,boolean,text)'::regprocedure);
  n:=replace(d,'p_guest text DEFAULT NULL::text)','p_guest text DEFAULT NULL::text, p_list jsonb DEFAULT NULL::jsonb)');
  n:=replace(n,'insert into public.guest_plays(day,game,guest,guesses,won) values(p_day,p_game,substring(who from ''^Guest (\d+)$'')::bigint,p_guesses,p_won)',
    'insert into public.guest_plays(day,game,guest,guesses,won,tries) values(p_day,p_game,substring(who from ''^Guest (\d+)$'')::bigint,p_guesses,p_won,case when jsonb_typeof(p_list)=''array'' and length(p_list::text)<=4000 then public.sc_hide(p_list::text) end)');
  if position('p_list jsonb' in n)=0 or position('won,tries)' in n)=0 then raise exception 'guest_played did not change'; end if;
  drop function public.guest_played(integer,text,integer,boolean,text);
  execute n; end $do$;
revoke all on function public.guest_played(integer,text,integer,boolean,text,jsonb) from public; grant execute on function public.guest_played(integer,text,integer,boolean,text,jsonb) to anon, authenticated;
create function public.bot_detail(p_name text default null, p_guest bigint default null, p_day int default null) returns json language plpgsql stable security definer set search_path='' as $$
declare d int:=coalesce(p_day-1,(now() at time zone 'America/New_York')::date-date '2026-12-28'); i bigint; who text; rows json; begin
  if p_guest is not null then
    if not exists(select 1 from public.guests where n=p_guest) then return null; end if;
    who:='Guest '||p_guest;
    select coalesce(json_agg(json_build_object('game',q.game,'guesses',q.guesses,'won',q.won,'list',case when q.tries is not null then public.sc_show(q.tries)::json end) order by q.at),'[]'::json) into rows
      from (select distinct on (game) * from public.guest_plays where guest=p_guest and day=d order by game,at) q;
  else
    select a.id,public.sc_show(a.name) into i,who from public.accounts a where a.name is not null and lower(public.sc_show(a.name))=lower(btrim(p_name));
    if i is null then return null; end if;
    select coalesce(json_agg(json_build_object('game',s.game,'guesses',s.guesses,'won',s.won,'list',case when s.tries is not null then public.sc_show(s.tries)::json end) order by s.at),'[]'::json) into rows
      from public.scores s where s.account=i and s.day=d;
  end if;
  return json_build_object('name',who,'day',d+1,'rows',rows); end $$;
revoke all on function public.bot_detail(text,bigint,int) from public, anon, authenticated; grant execute on function public.bot_detail(text,bigint,int) to service_role;
notify pgrst, 'reload schema';
