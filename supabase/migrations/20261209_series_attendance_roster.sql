alter table public.hydra_series add column attendance_driver_ids bigint[];

create function public.hydra_save_attendance_roster(p_series_id bigint,p_driver_ids bigint[])
returns void language plpgsql security definer set search_path='' as $$
begin
 if not coalesce(public.hydra_is_admin(),false) then
  raise exception 'Accesso amministratore richiesto.' using errcode='42501';
 end if;
 if exists(select 1 from unnest(p_driver_ids) as selected(id)
   where not exists(select 1 from public.hydra_drivers d where d.id=selected.id and not coalesce(d.archived,false))) then
  raise exception 'La lista contiene un pilota non disponibile.';
 end if;
 update public.hydra_series set attendance_driver_ids=p_driver_ids where id=p_series_id;
 if not found then raise exception 'Serie inesistente.'; end if;
end $$;
revoke all on function public.hydra_save_attendance_roster(bigint,bigint[]) from public,anon;
grant execute on function public.hydra_save_attendance_roster(bigint,bigint[]) to authenticated;

create function public.hydra_check_attendance_roster()
returns trigger language plpgsql security definer set search_path='' as $$
declare allowed_ids bigint[];
declare race_league text;
begin
 select s.attendance_driver_ids,r.league into allowed_ids,race_league
 from public.hydra_races r join public.hydra_series s on s.id=r.series_id
 where r.id=new.race_id for share of s;
 if allowed_ids is not null and not exists(
  select 1 from public.hydra_drivers d where d.id=new.driver_id and d.id=any(allowed_ids)
   and not coalesce(d.archived,false) and (race_league='U' or d.league=race_league)
 ) then raise exception 'Pilota non iscritto alle presenze di questa serie.' using errcode='23514'; end if;
 return new;
end $$;
revoke all on function public.hydra_check_attendance_roster() from public,anon,authenticated;
create trigger hydra_check_attendance_roster before insert or update on public.hydra_attendance
 for each row execute function public.hydra_check_attendance_roster();
