-- The day now starts at 12am Eastern instead of 12pm.
do $do$ declare d text; begin
  execute replace(pg_get_functiondef('public.bot_stats(text)'::regprocedure),$$'America/New_York'-interval '12 hours'$$,$$'America/New_York'$$);
  execute replace(pg_get_functiondef('public.acct_score(text,integer,text,integer,boolean)'::regprocedure),$$'America/New_York'-interval '12 hours'$$,$$'America/New_York'$$);
  execute 'create or replace view admin.accounts as '||replace(pg_get_viewdef('admin.accounts'::regclass),$$((now() AT TIME ZONE 'America/New_York'::text) - '12:00:00'::interval)$$,$$(now() AT TIME ZONE 'America/New_York'::text)$$);
end $do$;
