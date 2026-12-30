-- Go Deep 0.1.8 (80): two new recipes, and the Crab and Spider are gone
update public.party_cats set names = array_remove(array_remove(names,'Crab'),'Spider') where id = 6;
update public.party_cats set names = array_append(array_remove(names,'To-do Board'),'To-do Board') where id = 17;
update public.party_cats set names = array_append(array_remove(names,'Main Research Tree'),'Main Research Tree') where id = 18;
select id, prompt, cardinality(names), 'To-do Board' = any(names||also), 'Main Research Tree' = any(names||also), 'Crab' = any(names) from public.party_cats where id in (6,17,18,44);
