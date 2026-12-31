-- Zoom, Guess the Number, From Scratch and Craft Rush. Rewrites the max-guess lists in place.
do $m$
declare f text; old text:=$$when 'sound' then 5 end$$; new text:=$$when 'sound' then 5 when 'zoom' then 5 when 'number' then 6 when 'scratch' then 10 when 'rush' then 10 end$$; d text;
begin
  foreach f in array array['public.acct_score(text,integer,text,integer,boolean)','public.guest_played(integer,text,integer,boolean)'] loop
    d:=pg_get_functiondef(f::regprocedure); if position(old in d)=0 then raise exception 'list not found in %',f; end if;
    execute replace(d,old,new);
  end loop;
  -- Craft Rush keeps the recipes made, so its list length is not the score
  d:=pg_get_functiondef('public.tries_of(bigint,integer,text,integer)'::regprocedure); old:=$$or jsonb_array_length(j->'g'->p_game)<>p_n $$;
  if position(old in d)=0 then raise exception 'length check not found'; end if;
  execute replace(d,old,$$or (p_game<>'rush' and jsonb_array_length(j->'g'->p_game)<>p_n) $$);
  d:=pg_get_viewdef('admin.accounts'::regclass); old:=$$('sound'::text,5)$$;
  if position(old in d)=0 then raise exception 'view list not found'; end if;
  execute 'create or replace view admin.accounts as '||replace(d,old,old||$$, ('zoom'::text,5), ('number'::text,6), ('scratch'::text,10), ('rush'::text,10)$$);
end $m$;
