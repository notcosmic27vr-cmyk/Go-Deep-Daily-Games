-- Suggestion box. The owner reviews them with buttons in Discord; nothing is ever sent back to the person who wrote one.
create table public.ideas(id bigint generated always as identity primary key, account bigint references public.accounts(id) on delete set null, text text not null,
  status text not null default 'new' check(status in('new','accepted','denied','done')), link text, made timestamptz not null default now());
create index on public.ideas(account); create index on public.ideas(status);
alter table public.ideas enable row level security;
revoke all on public.ideas from public, anon, authenticated;
create function public.idea_send(p_text text,p_token text default null) returns void language plpgsql security definer set search_path='' as $$
declare i bigint; t text; k bigint; begin
  if length(coalesce(p_text,''))>1500 then raise exception 'Keep it under 500 characters.'; end if;
  t:=btrim(regexp_replace(regexp_replace(normalize(coalesce(p_text,''),nfc),'[\u0001-\u0009\u000b-\u001f\u007f-\u009f\u00ad\u0300-\u036f\u061c\u115f\u1160\u180e\u200b-\u200f\u2028-\u202e\u2060-\u206f\u2800\u3164\ufeff\uffa0]','','g'),'\n{3,}',E'\n\n','g'),E' \n');
  if char_length(t)<3 then raise exception 'Write a little more first.'; end if; if char_length(t)>500 then raise exception 'Keep it under 500 characters.'; end if;
  if p_token is not null then i:=public.acct_who(p_token); end if;
  if public.slow_down('idea:'||coalesce(public.visitor(),'?'),5,3600) then raise exception 'That is a lot of suggestions. Wait an hour.'; end if;
  if public.slow_down('idea:all',60,3600) or (select count(*) from public.ideas where status='new')>=300 then raise exception 'The suggestion box is full right now. Try again later.'; end if;
  insert into public.ideas(account,text) values(i,t) returning id into k; perform public.bot_say('idea',json_build_object('id',k)); end $$;
create function public.bot_idea(p_id bigint,p_status text default null,p_link text default null) returns json language plpgsql security definer set search_path='' as $$ begin
  update public.ideas set status=coalesce(p_status,status),link=coalesce(p_link,link) where id=p_id;
  return (select json_build_object('id',d.id,'text',d.text,'status',d.status,'link',d.link,'name',case when a.name is not null then public.sc_show(a.name) end) from public.ideas d left join public.accounts a on a.id=d.account where d.id=p_id); end $$;
create function public.bot_ideas(p_status text) returns json language sql stable security definer set search_path='' as $$
  select json_build_object('total',(select count(*) from public.ideas where status=p_status),'list',(select coalesce(json_agg(q order by q.id),'[]'::json) from (select d.id,d.text,d.link,case when a.name is not null then public.sc_show(a.name) end as name from public.ideas d left join public.accounts a on a.id=d.account where d.status=p_status order by d.id limit 25) q)) $$;
create view admin.suggestions as select d.id,case when a.name is null then '(guest)' else public.sc_show(a.name) end as username,d.text,d.status,date_trunc('minute',d.made at time zone 'America/New_York') as sent_eastern from public.ideas d left join public.accounts a on a.id=d.account order by d.id desc;
revoke all on admin.suggestions from public, anon, authenticated;
revoke all on function public.idea_send(text,text),public.bot_idea(bigint,text,text),public.bot_ideas(text) from public, anon, authenticated;
grant execute on function public.idea_send(text,text) to anon, authenticated;
grant execute on function public.bot_idea(bigint,text,text),public.bot_ideas(text) to service_role;
notify pgrst, 'reload schema';
