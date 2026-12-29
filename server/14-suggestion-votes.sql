-- A helper's vote on a suggestion. It only shows on the message; the owner still decides.
alter table public.ideas add column vote text check(vote in('accept','deny'));
drop function public.bot_idea(bigint,text,text);
create function public.bot_idea(p_id bigint,p_status text default null,p_link text default null,p_vote text default null) returns json language plpgsql security definer set search_path='' as $$ begin
  update public.ideas set status=coalesce(p_status,status),link=coalesce(p_link,link),vote=coalesce(p_vote,vote) where id=p_id;
  return (select json_build_object('id',d.id,'text',d.text,'status',d.status,'link',d.link,'vote',d.vote,'name',case when a.name is not null then public.sc_show(a.name) end) from public.ideas d left join public.accounts a on a.id=d.account where d.id=p_id); end $$;
create or replace function public.bot_ideas(p_status text) returns json language sql stable security definer set search_path='' as $$
  select json_build_object('total',(select count(*) from public.ideas where status=p_status),'list',(select coalesce(json_agg(q order by q.id),'[]'::json) from (select d.id,d.text,d.link,d.vote,case when a.name is not null then public.sc_show(a.name) end as name from public.ideas d left join public.accounts a on a.id=d.account where d.status=p_status order by d.id limit 25) q)) $$;
revoke all on function public.bot_idea(bigint,text,text,text) from public, anon, authenticated;
grant execute on function public.bot_idea(bigint,text,text,text) to service_role;
notify pgrst, 'reload schema';
