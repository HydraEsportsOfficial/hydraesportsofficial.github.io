alter table public.hydra_series add column calendar_preview boolean not null default false;
update public.hydra_series set calendar_preview=true where lower(btrim(name))='winter league' and status='draft';

create function public.hydra_calendar_previews()
returns table(series_name text, round_number integer, circuit text, race_date date, league text)
language sql stable security definer set search_path='' as $$
 select s.name, r.round_number::integer, r.circuit, r.race_date, r.league
 from public.hydra_series s
 join public.hydra_races r on r.series_id=s.id
 where s.calendar_preview and s.status='draft' and r.status='scheduled'
 order by s.id,r.round_number,r.league
$$;

revoke all on function public.hydra_calendar_previews() from public;
grant execute on function public.hydra_calendar_previews() to anon, authenticated;
