-- Boomshroom: longer fuse, "wooden" counts as wood, and a user list for the bot
do $m$
declare d text; f text; old text; new text;
  procedure_list text[]:=array[
    'public.party_deal(text,integer,integer)', 'p_wait+12+random()*18', 'p_wait+18+random()*22',
    'public.party_floor(integer)', 'greatest(4,8.5-p_topic*0.5)', 'greatest(7,12-p_topic*0.5)',
    'public.party_words(text)', 'regexp_replace(lower(t),', $$regexp_replace(regexp_replace(lower(t),'\mwooden\M','wood','g'),$$,
    'public.party_match(integer,text,text[])', $$if a='' then return; end if;$$, $$if a='' then return; end if;
  if a='wooden' and exists(select 1 from public.party_cats c where c.id=p_cat and c.prompt='Name something with Wood in its name') then
    select x into name from public.party_cats c, unnest(c.names||c.also) x where c.id=p_cat and x like 'Wooden %' order by public.party_norm(x)=any(p_used), x limit 1; return; end if;$$];
begin
  for k in 0..3 loop
    f:=procedure_list[k*3+1]; old:=procedure_list[k*3+2]; new:=procedure_list[k*3+3];
    d:=pg_get_functiondef(f::regprocedure); if position(old in d)=0 then raise exception 'text not found in %',f; end if;
    execute replace(d,old,new);
  end loop;
end $m$;
create function public.bot_users() returns json language sql stable security definer set search_path='' as $$
  select coalesce(json_agg(json_build_object('n',username,'p',points) order by points desc nulls last, lower(username)),'[]'::json) from admin.accounts where username not like '(%' $$;
revoke all on function public.bot_users() from public, anon, authenticated;
grant execute on function public.bot_users() to service_role;
notify pgrst, 'reload schema';
