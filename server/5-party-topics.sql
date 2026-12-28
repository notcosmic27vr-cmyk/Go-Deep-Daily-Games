-- Boomshroom Party: the topic changes once everyone still in has answered it. The fuse keeps burning, and passes get quicker each topic.
alter table public.party_players add column said text;
alter table public.party_rooms add column topic int not null default 0;
create or replace function public.party_deal(p_room text,p_turn int,p_wait int) returns void language plpgsql set search_path='' as $$
declare c int; begin
  select id into c from public.party_cats where not(id=any((select cats from public.party_rooms where code=p_room)::int[])) order by random() limit 1;
  if c is null then update public.party_rooms set cats='{}' where code=p_room; select id into c from public.party_cats order by random() limit 1; end if;
  update public.party_players set said=null where room=p_room;
  update public.party_rooms set cat=c, cats=cats||c, used='{}', topic=topic+1, turn=p_turn, open_at=now()+make_interval(secs=>p_wait), boom_at=now()+make_interval(secs=>p_wait+12+random()*18), seq=seq+1 where code=p_room;
end $$;
create function public.party_floor(p_topic int) returns interval language sql immutable set search_path='' as $$ select make_interval(secs=>greatest(4,8.5-p_topic*0.5)) $$;
create or replace function public.party_view(p_room text,p_me int) returns json language sql stable set search_path='' as $$
  select json_build_object('room',r.code,'status',r.status,'host',r.host,'me',p_me,'seq',r.seq,'turn',r.turn,'winner',r.winner,'last',r.last,'topic',r.topic,
    'wait',greatest(0,extract(epoch from r.open_at-now())),'prompt',(select prompt from public.party_cats where id=r.cat),
    'said',(select coalesce(json_agg(x),'[]'::json) from public.party_cats c, unnest(r.used) with ordinality u(k,i), lateral (select nm as x from unnest(c.names) nm where public.party_norm(nm)=u.k limit 1) z where c.id=r.cat),
    'players',(select json_agg(json_build_object('n',p.n,'name',p.name,'hearts',p.hearts,'points',p.points,'playing',p.playing,'said',p.said,'away',p.seen<now()-interval '12 seconds') order by p.n) from public.party_players p where p.room=r.code))
  from public.party_rooms r where r.code=p_room $$;
create or replace function public.party_start(p_room text,p_secret text) returns json language plpgsql security definer set search_path='' as $$
declare k int:=public.party_me(p_room,p_secret); r public.party_rooms; begin
  perform public.party_tick(p_room); select * into r from public.party_rooms where code=p_room for update;
  if r.status='play' then return public.party_view(p_room,k); end if;
  if r.host<>k then raise exception 'Only the host can start'; end if;
  if (select count(*) from public.party_players where room=p_room)<2 then raise exception 'You need at least 2 players'; end if;
  update public.party_players set hearts=2,points=0,playing=true where room=p_room;
  update public.party_rooms set status='play',winner=null,last=null,topic=0,touched=now() where code=p_room;
  perform public.party_deal(p_room,(select n from public.party_players where room=p_room order by random() limit 1),4); return public.party_view(p_room,k); end $$;
create or replace function public.party_answer(p_room text,p_secret text,p_text text) returns json language plpgsql security definer set search_path='' as $$
declare k int:=public.party_me(p_room,p_secret); r public.party_rooms; a text:=public.party_norm(left(p_text,60)); v json; say text; ns text[]; nm text; b timestamptz; nx int; begin
  perform public.party_tick(p_room); select * into r from public.party_rooms where code=p_room for update;
  if r.status='play' and r.turn=k and now()>=r.open_at then
    select names into ns from public.party_cats where id=r.cat; select x into nm from unnest(ns) x where public.party_norm(x)=a limit 1;
    if a=any(r.used) then say:='Someone already said that.';
    elsif nm is null then say:='That does not fit. Try another.';
    else
      nx:=public.party_next(p_room,k); b:=greatest(r.boom_at,now()+public.party_floor(r.topic));
      update public.party_players set points=points+1,said=nm where room=p_room and n=k;
      update public.party_rooms set used=used||a,last=json_build_object('kind','ok','who',k,'said',nm),turn=nx,boom_at=b,seq=seq+1,touched=now() where code=p_room;
      if cardinality(r.used)+1>=cardinality(ns) or not exists(select 1 from public.party_players where room=p_room and playing and hearts>0 and said is null) then
        perform public.party_deal(p_room,nx,4); update public.party_rooms set boom_at=b+interval '4 seconds' where code=p_room;
      end if;
    end if;
  elsif r.status='play' and r.turn<>k then say:='It is not your turn.'; end if;
  v:=public.party_view(p_room,k); return json_build_object('view',v,'say',say); end $$;
revoke all on function public.party_floor(int) from public, anon, authenticated;
