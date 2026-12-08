alter table public.hydra_series
 add column calendar_columns integer not null default 3 check (calendar_columns between 2 and 5);

create function public.hydra_save_series_settings(
 p_id bigint, p_name text, p_format text, p_calendar_preview boolean,
 p_affects_championship boolean, p_calendar_columns integer
)
returns bigint language plpgsql security definer set search_path='' as $$
declare saved_id bigint;
begin
 saved_id := public.hydra_save_series_settings(p_id,p_name,p_format,p_calendar_preview,p_affects_championship);
 update public.hydra_series set calendar_columns=p_calendar_columns where id=saved_id;
 return saved_id;
end $$;
revoke all on function public.hydra_save_series_settings(bigint,text,text,boolean,boolean,integer) from public,anon;
grant execute on function public.hydra_save_series_settings(bigint,text,text,boolean,boolean,integer) to authenticated;

drop function public.hydra_calendar_previews();
create function public.hydra_calendar_previews()
returns table(series_name text,round_number integer,circuit text,race_date date,league text,sprint_enabled boolean,calendar_columns integer)
language sql stable security definer set search_path='' as $$
 select s.name,r.round_number::integer,r.circuit,r.race_date,r.league,r.sprint_enabled,s.calendar_columns
 from public.hydra_series s join public.hydra_races r on r.series_id=s.id
 where s.calendar_preview and s.status='draft' and r.status='scheduled' and r.session_type='race'
 order by s.id,r.round_number,r.league
$$;
revoke all on function public.hydra_calendar_previews() from public;
grant execute on function public.hydra_calendar_previews() to anon,authenticated;
