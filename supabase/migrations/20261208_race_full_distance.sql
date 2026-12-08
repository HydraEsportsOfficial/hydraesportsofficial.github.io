alter table public.hydra_races add column full_distance boolean not null default false;

drop function public.hydra_calendar_previews();
create function public.hydra_calendar_previews()
returns table(series_name text,round_number integer,circuit text,race_date date,league text,sprint_enabled boolean,calendar_columns integer,full_distance boolean)
language sql stable security definer set search_path='' as $$
 select s.name,r.round_number::integer,r.circuit,r.race_date,r.league,r.sprint_enabled,s.calendar_columns,r.full_distance
 from public.hydra_series s join public.hydra_races r on r.series_id=s.id
 where s.calendar_preview and s.status='draft' and r.status='scheduled' and r.session_type='race'
 order by s.id,r.round_number,r.league
$$;
revoke all on function public.hydra_calendar_previews() from public;
grant execute on function public.hydra_calendar_previews() to anon,authenticated;
