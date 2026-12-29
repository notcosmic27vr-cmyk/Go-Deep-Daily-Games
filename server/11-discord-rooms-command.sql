-- /rooms: the Boomshroom rooms that have someone in them right now.
create function public.bot_lobbies() returns json language sql stable security definer set search_path='' as $$
  select coalesce(json_agg(q order by q.made desc),'[]'::json) from (
    select r.code,r.status,r.topic,r.made,(select json_agg(json_build_object('name',p.name,'host',p.n=r.host,'out',r.status='play' and (p.hearts<1 or not p.playing)) order by p.n) from public.party_players p where p.room=r.code and p.seen>now()-interval '1 minute') players
    from public.party_rooms r where exists(select 1 from public.party_players p where p.room=r.code and p.seen>now()-interval '1 minute') order by r.made desc limit 20) q $$;
revoke all on function public.bot_lobbies() from public, anon, authenticated;
grant execute on function public.bot_lobbies() to service_role;
notify pgrst, 'reload schema';
