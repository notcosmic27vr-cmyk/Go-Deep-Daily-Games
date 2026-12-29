-- Suggestions need an account with a username.
create or replace function public.idea_send(p_text text,p_token text default null) returns void language plpgsql security definer set search_path='' as $$
declare i bigint; t text; k bigint; begin
  if p_token is null then raise exception 'Sign in to send a suggestion.'; end if; i:=public.acct_who(p_token);
  if not exists(select 1 from public.accounts where id=i and name is not null) then raise exception 'Pick a username first.'; end if;
  if length(coalesce(p_text,''))>1500 then raise exception 'Keep it under 500 characters.'; end if;
  t:=btrim(regexp_replace(regexp_replace(normalize(coalesce(p_text,''),nfc),'[\u0001-\u0009\u000b-\u001f\u007f-\u009f\u00ad\u0300-\u036f\u061c\u115f\u1160\u180e\u200b-\u200f\u2028-\u202e\u2060-\u206f\u2800\u3164\ufeff\uffa0]','','g'),'\n{3,}',E'\n\n','g'),E' \n');
  if char_length(t)<3 then raise exception 'Write a little more first.'; end if; if char_length(t)>500 then raise exception 'Keep it under 500 characters.'; end if;
  if public.slow_down('idea:'||i,5,3600) or public.slow_down('idea:'||coalesce(public.visitor(),'?'),10,3600) then raise exception 'That is a lot of suggestions. Wait an hour.'; end if;
  if public.slow_down('idea:all',60,3600) or (select count(*) from public.ideas where status='new')>=300 then raise exception 'The suggestion box is full right now. Try again later.'; end if;
  insert into public.ideas(account,text) values(i,t) returning id into k; perform public.bot_say('idea',json_build_object('id',k)); end $$;
