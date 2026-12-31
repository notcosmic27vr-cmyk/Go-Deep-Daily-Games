-- points the owner hands out for fun. The bot shows them marked as a gift; they never count as games played.
-- Give some with: insert into public.gifts select id,100 from admin.accounts where username='someone';
create table public.gifts(account bigint primary key references public.accounts(id) on delete cascade, points numeric not null);
alter table public.gifts enable row level security;
revoke all on public.gifts from anon, authenticated;
create or replace function public.bot_users() returns json language sql stable security definer set search_path='' as $$
  select coalesce(json_agg(json_build_object('n',a.username,'p',(a.points+coalesce(g.points,0))::text||case when g.points is null then '' else ' (gifted)' end) order by a.points+coalesce(g.points,0) desc, lower(a.username)),'[]'::json)
  from admin.accounts a left join public.gifts g on g.account=a.id where a.username not like '(%' $$;
do $m$ declare d text:=pg_get_functiondef('public.bot_stats(text)'::regprocedure); begin
  execute replace(d,'to_json(a),',$$to_jsonb(a)||coalesce((select jsonb_build_object('points',(a.points+g.points)::text||' (gifted)') from public.gifts g where g.account=a.id),'{}'::jsonb),$$);
end $m$;
