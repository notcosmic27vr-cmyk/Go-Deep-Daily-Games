-- practice messages also say how many were failed, and how many fails it took once every one is solved
drop function public.practice_played(text,int,boolean,text,text,boolean,text,int,int);
create function public.practice_played(p_game text,p_guesses int,p_won boolean,p_token text default null,p_guest text default null,p_hard boolean default false,p_answer text default null,p_done int default null,p_total int default null,p_failed int default null,p_fails int default null) returns void language plpgsql security definer set search_path='' as $$
declare mx int:=case p_game when 'riddle' then 5 when 'crafting' then 5 when 'outline' then 5 when 'item' then 8 when 'recipe' then 6 when 'picture' then 6 when 'sound' then 5 when 'zoom' then 5 when 'number' then 6 when 'scratch' then 10 when 'rush' then 10 when 'make' then 4 when 'links' then 7 when 'order' then 3 end; who text; begin
  if mx is null or p_won is null or p_guesses is null or p_guesses not between 1 and mx then raise exception 'Bad score'; end if;
  -- anyone can call this, so the answer may hold only plain characters: nothing that makes a link
  if p_answer is not null and p_answer !~ '^[A-Za-z0-9 ()'':,.+-]{1,200}$' then p_answer:=null; end if;
  if p_done is not null and p_done not between 0 and 100000 then p_done:=null; end if;
  if p_total is not null and p_total not between 1 and 100000 then p_total:=null; end if;
  if p_failed is not null and p_failed not between 0 and 100000 then p_failed:=null; end if;
  if p_fails is not null and p_fails not between 0 and 100000 then p_fails:=null; end if;
  if public.slow_down('practice',200,3600) then return; end if;
  if p_token is not null then begin
    select public.sc_show(a.name) into who from public.accounts a where a.id=public.acct_who(p_token) and a.name is not null;
  exception when others then who:=null; end; end if;
  perform public.bot_say('score',json_build_object('name',coalesce(who,public.guest_name(p_guest)),'game',p_game,'guesses',p_guesses,'won',p_won,'practice',true,'hard',coalesce(p_hard,false),'answer',p_answer,'done',p_done,'total',p_total,'failed',p_failed,'fails',p_fails));
end $$;
revoke all on function public.practice_played(text,int,boolean,text,text,boolean,text,int,int,int,int) from public;
grant execute on function public.practice_played(text,int,boolean,text,text,boolean,text,int,int,int,int) to anon, authenticated;
notify pgrst, 'reload schema';
