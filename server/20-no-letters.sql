-- "starts with a letter" topics are gone, and a new topic no longer starts with a countdown
delete from public.party_cats where prompt like 'Name an item or block that starts with %';
do $do$ declare f text; begin
  f:=pg_get_functiondef('public.party_answer(text,text,text)'::regprocedure);
  f:=replace(f,'public.party_deal(p_room,nx,4)','public.party_deal(p_room,nx,0)');
  f:=replace(f,$$boom_at=b+interval '4 seconds'$$,'boom_at=b');
  execute f;
end $do$;
