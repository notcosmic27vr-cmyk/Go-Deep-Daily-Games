-- Friends board for the daily puzzles (Supabase). Tables are closed; the page can only call the three functions.
create table public.players(code text primary key, secret text not null, name text not null, made timestamptz not null default now());
create table public.scores(code text not null references public.players(code) on delete cascade, day int not null, game text not null, guesses int not null, won boolean not null, at timestamptz not null default now(), primary key(code,day,game));
create index scores_day on public.scores(day);
alter table public.players enable row level security;
alter table public.scores enable row level security;
revoke all on public.players, public.scores from public, anon, authenticated;

create function public.puzzle_join(p_name text) returns json language plpgsql security definer set search_path='' as $$
declare c text; s text := replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''); n text := btrim(regexp_replace(coalesce(p_name,''),'\s+',' ','g'));
begin
  if char_length(n) not between 1 and 20 then raise exception 'Name must be 1 to 20 characters'; end if;
  if (select count(*) from public.players where made > now()-interval '1 day') >= 500 then raise exception 'Too many new players today'; end if;
  loop
    c := upper(substr(translate(replace(gen_random_uuid()::text,'-',''),'01','xy'),1,6));
    exit when not exists(select 1 from public.players where code=c);
  end loop;
  insert into public.players(code,secret,name) values(c,encode(sha256(s::bytea),'hex'),n);
  return json_build_object('code',c,'secret',s,'name',n);
end $$;

create function public.puzzle_score(p_code text,p_secret text,p_day int,p_game text,p_guesses int,p_won boolean) returns void language plpgsql security definer set search_path='' as $$
begin
  if not exists(select 1 from public.players where code=p_code and secret=encode(sha256(p_secret::bytea),'hex')) then raise exception 'Unknown player'; end if;
  if p_game not in('riddle','crafting','outline','item','recipe','picture','sound') or p_guesses not between 1 and 8 then raise exception 'Bad score'; end if;
  if abs(p_day-((now() at time zone 'utc')::date-date '2026-12-28')) > 1 then raise exception 'Wrong day'; end if;
  insert into public.scores(code,day,game,guesses,won) values(p_code,p_day,p_game,p_guesses,p_won) on conflict do nothing;
end $$;

create function public.puzzle_board(p_codes text[],p_from int) returns json language sql stable security definer set search_path='' as $$
  select coalesce(json_agg(json_build_object('code',p.code,'name',p.name,'scores',
    (select coalesce(json_agg(json_build_array(s.day,s.game,s.guesses,s.won)),'[]'::json) from public.scores s where s.code=p.code and s.day>=p_from and s.day<p_from+8))),'[]'::json)
  from public.players p where p.code=any(p_codes[1:51]);
$$;
revoke all on function public.puzzle_join(text), public.puzzle_score(text,text,int,text,int,boolean), public.puzzle_board(text[],int) from public;
grant execute on function public.puzzle_join(text), public.puzzle_score(text,text,int,text,int,boolean), public.puzzle_board(text[],int) to anon, authenticated;
