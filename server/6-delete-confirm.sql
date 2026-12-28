-- Deleting needs a spelled-out confirmation, so a stray click or an old open tab can never do it.
drop function public.acct_delete(text);
create function public.acct_delete(p_token text,p_confirm text) returns void language plpgsql security definer set search_path='' as $$ declare i bigint:=public.acct_who(p_token); begin
  if p_confirm is distinct from 'delete my account' then raise exception 'Not confirmed'; end if; delete from public.accounts where id=i; end $$;
revoke all on function public.acct_delete(text,text) from public, anon, authenticated;
grant execute on function public.acct_delete(text,text) to anon, authenticated;
