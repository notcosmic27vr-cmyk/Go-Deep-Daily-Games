-- finished practice games go to the same Discord channel as daily ones. Nothing is saved as a score
create function public.practice_played(p_game text,p_guesses int,p_won boolean,p_token text default null) returns void language plpgsql security definer set search_path='' as $$
declare mx int:=case p_game when 'item' then 8 when 'recipe' then 6 when 'picture' then 6 when 'riddle' then 5 when 'crafting' then 5 when 'outline' then 5 when 'sound' then 5 when 'zoom' then 5 when 'number' then 6 when 'scratch' then 10 when 'rush' then 10 end; who text; begin
  if mx is null or p_won is null or p_guesses is null or p_guesses not between 1 and mx then raise exception 'Bad score'; end if;
  if public.slow_down('practice',200,3600) then return; end if;
  if p_token is not null then begin
    select public.sc_show(a.name) into who from public.accounts a where a.id=public.acct_who(p_token) and a.name is not null;
  exception when others then who:=null; end; end if;
  perform public.bot_say('score',json_build_object('name',coalesce(who,'A guest'),'game',p_game,'guesses',p_guesses,'won',p_won,'practice',true));
end $$;
revoke all on function public.practice_played(text,int,boolean,text) from public;
grant execute on function public.practice_played(text,int,boolean,text) to anon, authenticated;
notify pgrst, 'reload schema';
