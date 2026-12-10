alter table public.hydra_series add column medal_teams jsonb not null default '{}'::jsonb;

create function public.hydra_save_series_honours(p_series_id bigint,p_honours jsonb,p_medal_teams jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare previous jsonb;
        snapshot jsonb:='{}'::jsonb;
        item record;
        team_name text;
        old_entry jsonb;
begin
 if not coalesce(public.hydra_is_admin(),false) then
  raise exception 'Accesso amministratore richiesto.' using errcode='42501';
 end if;
 select medal_teams into strict previous from public.hydra_series where id=p_series_id for update;
 perform public.hydra_save_series_honours(p_series_id,p_honours);
 if jsonb_typeof(p_medal_teams) is distinct from 'object' then
  raise exception 'Scuderie delle medaglie non valide.';
 end if;
 for item in select * from jsonb_each_text(p_medal_teams) loop
  if item.key !~ '^[ABU][1-3]$' or p_honours->>item.key is null then
   raise exception 'Assegna il pilota prima di indicare la scuderia.';
  end if;
  select name into strict team_name from public.hydra_teams where id=item.value::bigint;
  old_entry:=previous->item.key;
  if old_entry->>'team_id'=item.value and old_entry->>'driver_id'=p_honours->>item.key then
   team_name:=old_entry->>'name';
  end if;
  snapshot:=snapshot||jsonb_build_object(item.key,jsonb_build_object(
   'team_id',item.value,'driver_id',p_honours->>item.key,'name',team_name));
 end loop;
 update public.hydra_series set medal_teams=snapshot where id=p_series_id;
end $$;
revoke all on function public.hydra_save_series_honours(bigint,jsonb,jsonb) from public,anon;
grant execute on function public.hydra_save_series_honours(bigint,jsonb,jsonb) to authenticated;
