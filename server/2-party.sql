-- Boomshroom Party: live rooms. Same rule as the board: closed tables, only the functions can touch them.
create table public.party_cats(id int primary key, prompt text not null, names text[] not null);
create table public.party_rooms(code text primary key, status text not null default 'lobby', host int not null default 1, cat int, used text[] not null default '{}', cats int[] not null default '{}', turn int, open_at timestamptz, boom_at timestamptz, seq int not null default 0, last json, winner int, made timestamptz not null default now(), touched timestamptz not null default now());
create table public.party_players(room text not null references public.party_rooms(code) on delete cascade, n int not null, secret text not null, name text not null, hearts int not null default 2, points int not null default 0, playing boolean not null default false, seen timestamptz not null default now(), primary key(room,n));
alter table public.party_cats enable row level security; alter table public.party_rooms enable row level security; alter table public.party_players enable row level security;
revoke all on public.party_cats, public.party_rooms, public.party_players from public, anon, authenticated;

create function public.party_norm(t text) returns text language sql immutable set search_path='' as $$ select regexp_replace(lower(coalesce(t,'')),'[^a-z0-9]','','g') $$;
create function public.party_me(p_room text,p_secret text) returns int language plpgsql set search_path='' as $$
declare k int; begin select n into k from public.party_players where room=p_room and secret=encode(sha256(p_secret::bytea),'hex'); if k is null then raise exception 'You are not in this room'; end if; return k; end $$;
create function public.party_next(p_room text,p_from int) returns int language sql stable set search_path='' as $$
  select n from public.party_players where room=p_room and playing and hearts>0 order by (n<=p_from), n limit 1 $$;
create function public.party_deal(p_room text,p_turn int,p_wait int) returns void language plpgsql set search_path='' as $$
declare c int; begin
  select id into c from public.party_cats where not(id=any((select cats from public.party_rooms where code=p_room)::int[])) order by random() limit 1;
  if c is null then update public.party_rooms set cats='{}' where code=p_room; select id into c from public.party_cats order by random() limit 1; end if;
  update public.party_rooms set cat=c, cats=cats||c, used='{}', turn=p_turn, open_at=now()+make_interval(secs=>p_wait), boom_at=now()+make_interval(secs=>p_wait+12+random()*18), seq=seq+1 where code=p_room;
end $$;
create function public.party_tick(p_room text) returns void language plpgsql set search_path='' as $$
declare r public.party_rooms; alive int; w int; miss json; begin
  select * into r from public.party_rooms where code=p_room for update;
  if r.code is null then raise exception 'That room does not exist'; end if;
  if r.status='play' and now()>=r.boom_at then
    update public.party_players set hearts=hearts-1 where room=p_room and n=r.turn;
    select json_agg(x) into miss from (select x from public.party_cats c, unnest(c.names) x where c.id=r.cat and not(public.party_norm(x)=any(r.used)) order by random() limit 3) q;
    select count(*),min(n) into alive,w from public.party_players where room=p_room and playing and hearts>0;
    update public.party_rooms set last=json_build_object('kind','boom','who',r.turn,'missed',miss) where code=p_room;
    if alive<=1 then update public.party_rooms set status='over',winner=w,seq=seq+1,touched=now() where code=p_room;
    else perform public.party_deal(p_room,public.party_next(p_room,r.turn),5); end if;
  end if;
  if r.status<>'play' then
    delete from public.party_players where room=p_room and seen<now()-interval '40 seconds';
    update public.party_rooms set host=coalesce((select min(n) from public.party_players where room=p_room),host) where code=p_room and not exists(select 1 from public.party_players where room=p_room and n=host);
  end if;
end $$;
create function public.party_view(p_room text,p_me int) returns json language sql stable set search_path='' as $$
  select json_build_object('room',r.code,'status',r.status,'host',r.host,'me',p_me,'seq',r.seq,'turn',r.turn,'winner',r.winner,'last',r.last,
    'wait',greatest(0,extract(epoch from r.open_at-now())),'prompt',(select prompt from public.party_cats where id=r.cat),
    'said',(select coalesce(json_agg(x),'[]'::json) from public.party_cats c, unnest(r.used) with ordinality u(k,i), lateral (select nm as x from unnest(c.names) nm where public.party_norm(nm)=u.k limit 1) z where c.id=r.cat),
    'players',(select json_agg(json_build_object('n',p.n,'name',p.name,'hearts',p.hearts,'points',p.points,'playing',p.playing,'away',p.seen<now()-interval '12 seconds') order by p.n) from public.party_players p where p.room=r.code))
  from public.party_rooms r where r.code=p_room $$;
create function public.party_name(p text) returns text language plpgsql immutable set search_path='' as $$
declare n text:=btrim(regexp_replace(coalesce(p,''),'\s+',' ','g')); begin if char_length(n) not between 1 and 16 then raise exception 'Name must be 1 to 16 characters'; end if; return n; end $$;

create function public.party_make(p_name text) returns json language plpgsql security definer set search_path='' as $$
declare c text; s text:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''); nm text:=public.party_name(p_name); begin
  delete from public.party_rooms where touched<now()-interval '12 hours';
  if (select count(*) from public.party_rooms)>=500 then raise exception 'Too many rooms are open. Try again later.'; end if;
  loop c:=upper(substr(translate(replace(gen_random_uuid()::text,'-',''),'01','xy'),1,5)); exit when not exists(select 1 from public.party_rooms where code=c); end loop;
  insert into public.party_rooms(code) values(c); insert into public.party_players(room,n,secret,name) values(c,1,encode(sha256(s::bytea),'hex'),nm);
  return json_build_object('room',c,'secret',s,'view',public.party_view(c,1)); end $$;
create function public.party_join(p_room text,p_name text) returns json language plpgsql security definer set search_path='' as $$
declare k int; s text:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''); nm text:=public.party_name(p_name); begin
  perform public.party_tick(p_room);
  if (select status from public.party_rooms where code=p_room)='play' then raise exception 'That game has already started. Wait for it to end.'; end if;
  if (select count(*) from public.party_players where room=p_room)>=10 then raise exception 'That room is full (10 players)'; end if;
  if exists(select 1 from public.party_players where room=p_room and lower(name)=lower(nm)) then raise exception 'Someone in that room already has that name'; end if;
  select coalesce(max(n),0)+1 into k from public.party_players where room=p_room;
  insert into public.party_players(room,n,secret,name) values(p_room,k,encode(sha256(s::bytea),'hex'),nm); update public.party_rooms set touched=now() where code=p_room;
  return json_build_object('room',p_room,'secret',s,'view',public.party_view(p_room,k)); end $$;
create function public.party_state(p_room text,p_secret text) returns json language plpgsql security definer set search_path='' as $$
declare k int:=public.party_me(p_room,p_secret); begin
  update public.party_players set seen=now() where room=p_room and n=k and seen<now()-interval '4 seconds'; perform public.party_tick(p_room); return public.party_view(p_room,k); end $$;
create function public.party_start(p_room text,p_secret text) returns json language plpgsql security definer set search_path='' as $$
declare k int:=public.party_me(p_room,p_secret); r public.party_rooms; begin
  perform public.party_tick(p_room); select * into r from public.party_rooms where code=p_room for update;
  if r.status='play' then return public.party_view(p_room,k); end if;
  if r.host<>k then raise exception 'Only the host can start'; end if;
  if (select count(*) from public.party_players where room=p_room)<2 then raise exception 'You need at least 2 players'; end if;
  update public.party_players set hearts=2,points=0,playing=true where room=p_room;
  update public.party_rooms set status='play',winner=null,last=null,touched=now() where code=p_room;
  perform public.party_deal(p_room,(select n from public.party_players where room=p_room order by random() limit 1),4); return public.party_view(p_room,k); end $$;
create function public.party_answer(p_room text,p_secret text,p_text text) returns json language plpgsql security definer set search_path='' as $$
declare k int:=public.party_me(p_room,p_secret); r public.party_rooms; a text:=public.party_norm(p_text); v json; say text; ns text[]; begin
  perform public.party_tick(p_room); select * into r from public.party_rooms where code=p_room for update;
  if r.status='play' and r.turn=k and now()>=r.open_at then
    select names into ns from public.party_cats where id=r.cat;
    if a=any(r.used) then say:='Someone already said that.';
    elsif not exists(select 1 from unnest(ns) x where public.party_norm(x)=a) then say:='That does not fit. Try another.';
    else
      update public.party_players set points=points+1 where room=p_room and n=k;
      update public.party_rooms set used=used||a,last=json_build_object('kind','ok','who',k,'said',(select x from unnest(ns) x where public.party_norm(x)=a limit 1)),turn=public.party_next(p_room,k),boom_at=greatest(boom_at,now()+interval '8 seconds'),seq=seq+1,touched=now() where code=p_room;
      if cardinality(r.used)+1>=cardinality(ns) then perform public.party_deal(p_room,public.party_next(p_room,k),4); end if;
    end if;
  elsif r.status='play' and r.turn<>k then say:='It is not your turn.'; end if;
  v:=public.party_view(p_room,k); return json_build_object('view',v,'say',say); end $$;
create function public.party_leave(p_room text,p_secret text) returns void language plpgsql security definer set search_path='' as $$
declare k int:=public.party_me(p_room,p_secret); r public.party_rooms; begin
  select * into r from public.party_rooms where code=p_room for update;
  if r.status='play' then update public.party_players set hearts=0,seen=now()-interval '1 hour' where room=p_room and n=k;
    if (select count(*) from public.party_players where room=p_room and playing and hearts>0)<=1 then update public.party_rooms set status='over',winner=(select min(n) from public.party_players where room=p_room and playing and hearts>0),last=json_build_object('kind','left','who',k),seq=seq+1 where code=p_room;
    elsif r.turn=k then perform public.party_deal(p_room,public.party_next(p_room,k),4); end if;
  else delete from public.party_players where room=p_room and n=k; end if;
  perform public.party_tick(p_room);
  if not exists(select 1 from public.party_players where room=p_room) then delete from public.party_rooms where code=p_room; end if; end $$;
revoke all on function public.party_norm(text),public.party_me(text,text),public.party_next(text,int),public.party_deal(text,int,int),public.party_tick(text),public.party_view(text,int),public.party_name(text),public.party_make(text),public.party_join(text,text),public.party_state(text,text),public.party_start(text,text),public.party_answer(text,text,text),public.party_leave(text,text) from public, anon, authenticated;
grant execute on function public.party_make(text),public.party_join(text,text),public.party_state(text,text),public.party_start(text,text),public.party_answer(text,text,text),public.party_leave(text,text) to anon, authenticated;
insert into public.party_cats(id,prompt,names) values
(1,'Name a tool or weapon',array['Assault Rifle','Bow','Bronze Axe','Bronze Hoe','Bronze Pickaxe','Bronze Spear','Bronze Sword','Crossbow','Explosive Grenade','Explosive Keg','Iron Axe','Iron Pickaxe','Iron Sword','Musket','Sledge Hammer','Stone Axe','Stone Pickaxe','Stone Spear','Wooden Club','Wooden Pickaxe','Wooden Spear']),
(2,'Name a crafting material',array['Black Powder','Brick','Bronze Ingot','Charcoal','Clay','Cloth','Coal','Cooked Sulfur','Copper Ore','Fertile Soil','Glass','Iron Ingot','Iron Nugget','Iron Ore','Lead Ingot','Lead Nugget','Lead Ore','Sand','Smooth Stone','Stick','Stone','String','Sulfur Ore','Wheat','Wood']),
(3,'Name something with durability',array['Assault Rifle','Bow','Bronze Axe','Bronze Chestplate','Bronze Gauntlets','Bronze Hoe','Bronze Pickaxe','Bronze Spear','Bronze Sword','Crossbow','Green Keycard','Iron Axe','Iron Pickaxe','Iron Sword','Musket','Sledge Hammer','Stone Axe','Stone Pickaxe','Stone Spear','Wooden Club','Wooden Pickaxe','Wooden Spear']),
(4,'Name something you can find in a crate',array['1x4 Wood','Assault Rifle','Bomb Arrow','Bow','Brick','Bronze Axe','Bronze Chestplate','Bronze Gauntlets','Bronze Ingot','Bronze Pickaxe','Bronze Spear','Bronze Sword','Bronze Zipline Anchor','Cloth','Cooked Sulfur','Crossbow','Explosive Grenade','Explosive Keg','Grappling Arrow','Green Keycard','Iron Arrow','Iron Ingot','Iron Pickaxe','Iron Sword','Lead Ingot','Merit Token Tier 1','Musket','Musketball','Sledge Hammer','Stone','Stone Arrow','Stone Axe','Stone Pickaxe','Stone Spear','String','Torch','Warp Beacon','Wood','Wooden Club','Wooden Spear']),
(5,'Name a cosmetic',array['Alpha Zipper','Blue Fabric Color','Brown Eye Color','Brown Fabric Color','Burlap Sack Arms','Burlap Sack Body','Burlap Sack Outfit','Colony Miner Outfit','Dark Blue Eye Color','Dark Blue Fabric Color','Dark Green Fabric Color','Default Zipper','Green Eye Color','Grey Fabric Color','Hair 1','Hair 2','Hair 3','Hair 4','Hipster Hat','Hipster Jacket','Hipster Jacket Sleeves','Hipster Outfit','Hipster Pants','Hipster Shirt','Hipster Shirt Sleeves','Light Blue Eye Color','Light Blue Fabric Color','Light Brown Eye Color','Mine Captain Belt','Mine Captain Harness','Mine Captain Helmet','Mine Captain Outfit','Mine Captain Sleeves','Mine Captain Vest','Miner Hat','Miner Overalls','Miner Shirt','Miner Sleeves','Mint Fabric Color','OG Survivor Cap','OG Survivor Outfit','OG Survivor Scarf','OG Zipper','Peach Fabric Color','Pink Fabric Color','Purple Eye Color','Purple Fabric Color','Red Fabric Color','Yellow Eye Color']),
(6,'Name a mob',array['Alpaca','Bear','Chicken','Crab','Firefly','Frog','Jellyfish','Shark','Spider','Squid','Worm']),
(7,'Name something you can hold',array['Assault Rifle','Bear Crate Key','Black Powder','Bomb Arrow','Bow','Brick','Bronze Axe','Bronze Chestplate','Bronze Gauntlets','Bronze Hoe','Bronze Ingot','Bronze Pickaxe','Bronze Spear','Bronze Sword','Charcoal','Clay','Cloth','Coal','Cooked Sulfur','Copper Ore','Crossbow','Explosive Grenade','Explosive Keg','Fertile Soil','Glass','Grappling Arrow','Green Keycard','Iron Arrow','Iron Axe','Iron Ingot','Iron Nugget','Iron Ore','Iron Pickaxe','Iron Sword','Lead Ingot','Lead Nugget','Lead Ore','Merit Token Tier 1','Merit Token Tier 2','Merit Token Tier 3','Merit Token Tier 4','Merit Token Tier 5','Musket','Musketball','Sand','Sledge Hammer','Smooth Stone','Stick','Stone','Stone Arrow','Stone Axe','Stone Pickaxe','Stone Spear','String','Sulfur Ore','Supply Crate Key','Water Bucket','Wheat','Wood','Wooden Club','Wooden Pickaxe','Wooden Spear']),
(8,'Name a station, light, door or chest',array['Block Cutter Tier 1','Block Cutter Tier 2','Block Cutter Tier 3','Bronze Zipline Anchor','Campfire Pit','Crafting Table Tier 1','Crafting Table Tier 2','Crafting Table Tier 3','Crafting Table Tier 4','Furnace Tier 1','Furnace Tier 2','Furnace Tier 3','Iron Double Door','Iron Single Door','Lantern','Large Chest','Largest Chest','Marshmallow Bowl','Mixing Table Tier 1','Skewer Stick Basket','Small Chest','Smart Storage','Smart Storage Dispenser','Smart Storage Input','Stone Double Door','Stone Single Door','Tag Flag Spawner','Torch','Wall Torch','Wood Double Door','Wood Single Door']),
(9,'Name something made with Wood',array['1x1 Wood','1x4 Wood','1x8 Wood','4x4 Wood','4x8 Wood','8x8 Wood','Block Cutter Tier 1','Block Cutter Tier 2','Campfire Pit','Charcoal','Crafting Table Tier 1','Crafting Table Tier 2','Crafting Table Tier 3','Crossbow','Explosive Keg','Furnace Tier 1','Large Chest','Musket','Skewer Stick Basket','Small Chest','Stone Single Door','Tag Flag Spawner','Wood Single Door','Wooden Club','Wooden Pickaxe','Wooden Spear']),
(10,'Name something made with Sticks',array['Bomb Arrow','Bow','Bronze Axe','Bronze Hoe','Bronze Pickaxe','Bronze Spear','Bronze Sword','Crafting Table Tier 1','Crafting Table Tier 3','Grappling Arrow','Iron Arrow','Iron Axe','Iron Pickaxe','Skewer Stick Basket','Sledge Hammer','Stone Arrow','Stone Axe','Stone Pickaxe','Stone Spear','Tag Flag Spawner','Torch','Wall Torch','Wooden Club','Wooden Pickaxe','Wooden Spear']),
(11,'Name something made with Bronze Ingots',array['Block Cutter Tier 2','Block Cutter Tier 3','Bronze Axe','Bronze Chestplate','Bronze Gauntlets','Bronze Hoe','Bronze Pickaxe','Bronze Spear','Bronze Sword','Bronze Zipline Anchor','Crafting Table Tier 3','Crossbow','Furnace Tier 2','Grappling Arrow','Iron Arrow','Iron Axe','Iron Sword','Largest Chest','Mixing Table Tier 1','Sledge Hammer','Stone Single Door','Supply Crate Key','Water Bucket']),
(12,'Name something made with Iron Ingots',array['1x1 Iron','1x1 Wall Spotlight','1x2 Wall Spotlight','1x4 Iron','1x8 Iron','4x4 Iron','4x8 Iron','8x8 Iron','Block Cutter Tier 3','Bomb Arrow','Crafting Table Tier 4','Crossbow','Furnace Tier 3','Grappling Arrow','Iron Arrow','Iron Axe','Iron Pickaxe','Iron Single Door','Iron Sword','Lantern','Mixing Table Tier 1','Musket','Short Construction SpotLight','Sledge Hammer','Smart Storage','Smart Storage Dispenser','Smart Storage Input','Tall Construction SpotLight']),
(13,'Name something made with Cloth',array['Bow','Bronze Axe','Bronze Spear','Bronze Sword','Bronze Zipline Anchor','Crossbow','Iron Pickaxe','Lantern','Marshmallow Bowl','Musket','Musketball','Smart Storage Dispenser','Smart Storage Input','Tag Flag Spawner']),
(14,'Name something made with Stone',array['1x1 Stone','1x4 Stone','1x8 Stone','4x4 Stone','4x8 Stone','8x8 Stone','Block Cutter Tier 1','Bronze Zipline Anchor','Campfire Pit','Crafting Table Tier 2','Furnace Tier 1','Furnace Tier 2','Smooth Stone','Stone Arrow','Stone Axe','Stone Pickaxe','Stone Spear']),
(15,'Name something made with Bricks',array['1x1 Brick','1x4 Brick','1x8 Brick','4x4 Brick','4x8 Brick','8x8 Brick','Block Cutter Tier 3','Crafting Table Tier 4','Furnace Tier 3','Mixing Table Tier 1']),
(16,'Name something that needs a tier 1 crafting table',array['1x1 Brick','1x1 Iron','1x1 Smooth Stone','1x1 Stone','1x1 Wall Spotlight','1x1 Wood','1x4 Brick','1x4 Iron','1x4 Smooth Stone','1x4 Stone','1x4 Wood','2x2 Glass','4x4 Brick','4x4 Iron','4x4 Smooth Stone','4x4 Stone','4x4 Wood','Bronze Gauntlets','Crafting Table Tier 1','Crafting Table Tier 2','Dirt block','Iron Double Door','Iron Ingot','Iron Single Door','Lead Ingot','Stone Axe','Stone Double Door','Stone Single Door','Torch','Wall Torch','Wood Double Door','Wood Single Door','Wooden Club','Wooden Pickaxe','Wooden Spear']),
(17,'Name something that needs a tier 2 crafting table',array['1x8 Brick','1x8 Iron','1x8 Smooth Stone','1x8 Stone','1x8 Wood','4x8 Brick','4x8 Iron','4x8 Smooth Stone','4x8 Stone','4x8 Wood','8x8 Brick','8x8 Iron','8x8 Smooth Stone','8x8 Stone','8x8 Wood','Block Cutter Tier 1','Campfire Pit','Crafting Table Tier 3','Furnace Tier 1','Marshmallow Bowl','Merit Token Tier 2','Merit Token Tier 3','Merit Token Tier 4','Merit Token Tier 5','Short Construction SpotLight','Skewer Stick Basket','Small Chest','Stone Pickaxe','Stone Spear','Tag Flag Spawner','Water Bucket']),
(18,'Name something that needs a tier 3 crafting table',array['Block Cutter Tier 2','Bow','Bronze Axe','Bronze Chestplate','Bronze Hoe','Bronze Pickaxe','Bronze Spear','Bronze Sword','Bronze Zipline Anchor','Crafting Table Tier 4','Furnace Tier 2','Iron Sword','Large Chest','Largest Chest','Stone Arrow','Supply Crate Key']),
(19,'Name something that needs a tier 4 crafting table',array['1x2 Wall Spotlight','Block Cutter Tier 3','Bomb Arrow','Crossbow','Explosive Keg','Furnace Tier 3','Grappling Arrow','Iron Arrow','Iron Axe','Iron Pickaxe','Lantern','Mixing Table Tier 1','Musket','Musketball','Sledge Hammer','Smart Storage','Smart Storage Dispenser','Smart Storage Input','Tall Construction SpotLight']),
(20,'Name something you unlock in the Bronze Age',array['Block Cutter Tier 2','Bow','Bronze Axe','Bronze Chestplate','Bronze Gauntlets','Bronze Hoe','Bronze Pickaxe','Bronze Spear','Bronze Sword','Bronze Zipline Anchor','Crafting Table Tier 3','Dirt block','Furnace Tier 2','Iron Ingot','Largest Chest','Stone Arrow','Supply Crate Key','Water Bucket']),
(21,'Name something you unlock in the Iron Age',array['Block Cutter Tier 3','Bomb Arrow','Crafting Table Tier 4','Crossbow','Explosive Keg','Grappling Arrow','Iron Arrow','Iron Axe','Iron Pickaxe','Iron Sword','Lantern','Mixing Table Tier 1','Sledge Hammer','Smart Storage','Smart Storage Dispenser','Smart Storage Input']),
(22,'Name an item or block that starts with B',array['Bear Crate Key','Black Powder','Block Cutter Tier 1','Block Cutter Tier 2','Block Cutter Tier 3','Bomb Arrow','Bow','Brick','Bronze Axe','Bronze Chestplate','Bronze Gauntlets','Bronze Hoe','Bronze Ingot','Bronze Pickaxe','Bronze Spear','Bronze Sword','Bronze Zipline Anchor']),
(23,'Name an item or block that starts with C',array['Campfire Pit','Charcoal','Clay','Cloth','Coal','Cooked Sulfur','Copper Ore','Crafting Table Tier 1','Crafting Table Tier 2','Crafting Table Tier 3','Crafting Table Tier 4','Crossbow']),
(24,'Name an item or block that starts with S',array['Sand','Short Construction SpotLight','Skewer Stick Basket','Sledge Hammer','Small Chest','Smart Storage','Smart Storage Dispenser','Smart Storage Input','Smooth Stone','Stick','Stone','Stone Arrow','Stone Axe','Stone Double Door','Stone Pickaxe','Stone Single Door','Stone Spear','String','Sulfur Ore','Supply Crate Key']);
