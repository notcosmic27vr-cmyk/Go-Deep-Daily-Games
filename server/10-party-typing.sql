-- Everyone in a room sees what the player holding the boomshroom is typing, and the owner's Discord bot says who joins a lobby.
alter table public.party_players add column typing text;
create function public.party_type(p_room text,p_secret text,p_text text) returns void language plpgsql security definer set search_path='' as $$
declare k int:=public.party_me(p_room,p_secret); begin
  update public.party_players p set typing=nullif(left(regexp_replace(left(coalesce(p_text,''),60),'[^[:print:]]|[\u0300-\u036f\u061c\u200b-\u200f\u2028-\u202e\u2060-\u206f]','','g'),40),'')
    from public.party_rooms r where p.room=p_room and p.n=k and r.code=p_room and r.status='play' and r.turn=k and now()>=r.open_at; end $$;
create function public.party_untype() returns trigger language plpgsql security definer set search_path='' as $$ begin
  update public.party_players set typing=null where room=new.code and typing is not null; return null; end $$;
create trigger party_untype after update on public.party_rooms for each row when (new.seq<>old.seq) execute function public.party_untype();
create or replace function public.party_view(p_room text,p_me integer) returns json language sql stable set search_path='' as $$
  select json_build_object('room',r.code,'status',r.status,'host',r.host,'me',p_me,'seq',r.seq,'turn',r.turn,'winner',r.winner,'last',r.last,'topic',r.topic,
    'wait',greatest(0,extract(epoch from r.open_at-now())),'prompt',(select prompt from public.party_cats where id=r.cat),
    'typing',(select p.typing from public.party_players p where p.room=r.code and p.n=r.turn and r.status='play'),
    'said',(select coalesce(json_agg(x),'[]'::json) from public.party_cats c, unnest(r.used) with ordinality u(k,i), lateral (select nm as x from unnest(c.names) nm where public.party_norm(nm)=u.k limit 1) z where c.id=r.cat),
    'players',(select json_agg(json_build_object('n',p.n,'name',p.name,'hearts',p.hearts,'points',p.points,'playing',p.playing,'said',p.said,'away',p.seen<now()-interval '12 seconds') order by p.n) from public.party_players p where p.room=r.code))
  from public.party_rooms r where r.code=p_room $$;
create function public.bot_on_join() returns trigger language plpgsql security definer set search_path='' as $$ begin
  perform public.bot_say('join',(select json_build_object('name',new.name,'room',new.room,'host',(select h.name from public.party_players h where h.room=r.code and h.n=r.host),'count',(select count(*) from public.party_players c where c.room=r.code)) from public.party_rooms r where r.code=new.room)); return null;
exception when others then return null; end $$;
create trigger bot_join after insert on public.party_players for each row when (new.n<>1) execute function public.bot_on_join();
revoke all on function public.party_type(text,text,text),public.party_untype(),public.bot_on_join() from public, anon, authenticated;
grant execute on function public.party_type(text,text,text) to anon, authenticated;
notify pgrst, 'reload schema';
