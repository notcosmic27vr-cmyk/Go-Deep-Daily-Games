-- practice messages also get how the game was done: the guesses and what they were marked against
do $do$ declare d text; n text; begin
  d:=pg_get_functiondef('public.practice_played(text,integer,boolean,text,text,boolean,text,integer,integer,integer,integer)'::regprocedure);
  n:=replace(d,'p_fails integer DEFAULT NULL::integer)','p_fails integer DEFAULT NULL::integer, p_how jsonb DEFAULT NULL::jsonb)');
  n:=replace(n,'''fails'',p_fails)','''fails'',p_fails,''how'',case when jsonb_typeof(p_how)=''object'' and length(p_how::text)<=8000 then p_how end)');
  if position('p_how jsonb' in n)=0 or position('''how''' in n)=0 then raise exception 'practice_played did not change'; end if;
  drop function public.practice_played(text,int,boolean,text,text,boolean,text,int,int,int,int);
  execute n; end $do$;
revoke all on function public.practice_played(text,int,boolean,text,text,boolean,text,int,int,int,int,jsonb) from public;
grant execute on function public.practice_played(text,int,boolean,text,text,boolean,text,int,int,int,int,jsonb) to anon, authenticated;
notify pgrst, 'reload schema';
