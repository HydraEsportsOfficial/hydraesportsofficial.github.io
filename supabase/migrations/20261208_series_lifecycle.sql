alter table public.hydra_series add column featured boolean not null default false;
update public.hydra_series set featured=true where status='active';
create unique index hydra_one_featured_series on public.hydra_series(featured) where featured;
alter table public.hydra_series add constraint hydra_featured_series_active check(not featured or status='active');
drop index public.hydra_one_active_series;

create function public.hydra_series_transition(p_id bigint,p_action text)
returns void language plpgsql security definer set search_path='' as $$
declare s public.hydra_series%rowtype;
begin
 if not coalesce(public.hydra_is_admin(),false) then raise exception 'Accesso amministratore richiesto.' using errcode='42501';end if;
 perform pg_advisory_xact_lock(281213,8);
 select * into strict s from public.hydra_series where id=p_id for update;
 if p_action='activate' and s.status='draft' then
  if not exists(select 1 from public.hydra_races where series_id=p_id) then raise exception 'Aggiungi almeno una gara.';end if;
  update public.hydra_series set status='active',calendar_preview=false,
   featured=not exists(select 1 from public.hydra_series where featured) where id=p_id;
 elsif p_action='feature' and s.status='active' then
  update public.hydra_series set featured=false where featured and id<>p_id;
  update public.hydra_series set featured=true where id=p_id;
 elsif p_action='archive' and s.status='active' then
  if exists(select 1 from public.hydra_races where series_id=p_id and status<>'official') then raise exception 'Pubblica tutti i risultati prima di archiviare la serie.';end if;
  update public.hydra_series set status='archived',featured=false where id=p_id;
  if s.featured then
   update public.hydra_series set featured=true where id=(select id from public.hydra_series where status='active' order by id limit 1);
  end if;
 else raise exception 'Azione non disponibile per lo stato della serie.';
 end if;
end $$;
revoke all on function public.hydra_series_transition(bigint,text) from public,anon;
grant execute on function public.hydra_series_transition(bigint,text) to authenticated;

-- Keep existing race editors, career data and legacy callers tied to the original championship.
alter table public.hydra_series add column original_championship boolean not null default false;
update public.hydra_series set original_championship=true where featured;
create unique index hydra_one_original_series on public.hydra_series(original_championship) where original_championship;
create or replace function public.hydra_active_series_id() returns bigint language sql stable set search_path='' as $$
 select id from public.hydra_series where original_championship
$$;

create table public.hydra_series_results (
 race_id bigint not null references public.hydra_races(id),
 driver_id bigint not null references public.hydra_drivers(id),
 position integer not null check(position>0),
 points integer not null check(points>=0),
 primary key(race_id,driver_id), unique(race_id,position)
);
alter table public.hydra_series_results enable row level security;
revoke all on public.hydra_series_results from anon,authenticated;
grant select on public.hydra_series_results to anon,authenticated;
create policy hydra_series_results_read on public.hydra_series_results for select to anon,authenticated
 using(exists(select 1 from public.hydra_races r where r.id=race_id and r.status='official'));

create function public.hydra_publish_series_results(p_race_id bigint,p_rows jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare race public.hydra_races%rowtype;
        series public.hydra_series%rowtype;
begin
 if not coalesce(public.hydra_is_admin(),false) then raise exception 'Accesso amministratore richiesto.' using errcode='42501';end if;
 perform pg_advisory_xact_lock(281213,8);
 select * into strict race from public.hydra_races where id=p_race_id for update;
 select * into strict series from public.hydra_series where id=race.series_id;
 if series.original_championship or series.status<>'active' then raise exception 'Serie non disponibile per questo salvataggio.';end if;
 if jsonb_array_length(p_rows) not between 1 and 22 then raise exception 'Inserisci da 1 a 22 piloti.';end if;
 if exists(select 1 from jsonb_to_recordset(p_rows) x(driver_id bigint,points integer) left join public.hydra_drivers d on d.id=x.driver_id
           where d.id is null or (race.league<>'U' and d.league<>race.league)) then raise exception 'Pilota non valido per la gara.';end if;
 delete from public.hydra_series_results where race_id=p_race_id;
 insert into public.hydra_series_results(race_id,driver_id,position,points)
 select p_race_id,(x.row->>'driver_id')::bigint,x.position::int,(x.row->>'points')::int
 from jsonb_array_elements(p_rows) with ordinality x(row,position);
 update public.hydra_races set status='official' where id=p_race_id;
end $$;
revoke all on function public.hydra_publish_series_results(bigint,jsonb) from public,anon;
grant execute on function public.hydra_publish_series_results(bigint,jsonb) to authenticated;

create or replace function public.hydra_attendance_allowed(p_race_id bigint,p_driver_id bigint)
returns boolean language sql stable set search_path='' as $$
 select exists(select 1 from public.hydra_races r join public.hydra_series series on series.id=r.series_id
 join public.hydra_drivers d on d.id=p_driver_id and (r.league='U' or d.league=r.league)
 left join public.hydra_attendance_settings s on s.race_id=r.id
 where r.id=p_race_id and series.status='active' and r.status='scheduled' and r.race_date is not null
 and now()<coalesce(s.deadline_at,((r.race_date::timestamp+interval '18 hours') at time zone 'Europe/Rome')))
$$;
