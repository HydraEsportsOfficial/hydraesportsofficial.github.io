create table public.hydra_series (
 id bigint generated always as identity primary key,
 name text not null unique check (length(btrim(name)) between 1 and 80),
 format text not null check (format in ('split','single')),
 status text not null default 'draft' check (status in ('draft','active','archived'))
);
create unique index hydra_one_active_series on public.hydra_series(status) where status='active';
insert into public.hydra_series(name,format,status) values ('Stagione 1','split','active');
alter table public.hydra_series enable row level security;
revoke all on public.hydra_series from anon, authenticated;
grant select on public.hydra_series to anon, authenticated;
grant insert (name,format) on public.hydra_series to authenticated;
grant usage on sequence public.hydra_series_id_seq to authenticated;
create policy hydra_series_read on public.hydra_series for select to anon, authenticated
 using (status <> 'draft' or (select public.hydra_is_admin()));
create policy hydra_series_draft_insert on public.hydra_series for insert to authenticated
 with check (status = 'draft' and (select public.hydra_is_admin()));

create function public.hydra_active_series_id() returns bigint language sql stable set search_path='' as $$
 select id from public.hydra_series where status='active'
$$;
alter table public.hydra_races add column series_id bigint references public.hydra_series(id) default public.hydra_active_series_id();
alter table public.hydra_races alter column series_id set not null;
alter table public.hydra_races drop constraint hydra_races_round_number_league_key,
 add constraint hydra_races_series_round_league_key unique(series_id,round_number,league);
alter table public.hydra_races drop constraint hydra_races_league_check,
 add constraint hydra_races_league_check check(league in ('A','B','U'));
alter policy "public read hydra_races" on public.hydra_races using (
 exists(select 1 from public.hydra_series s where s.id=series_id and (s.status<>'draft' or (select public.hydra_is_admin())))
);
create function public.hydra_check_race_series() returns trigger language plpgsql set search_path='' as $$
declare selected_series public.hydra_series%rowtype;
begin
 select * into strict selected_series from public.hydra_series where id=new.series_id;
 if (selected_series.format='single') <> (new.league='U') then
  raise exception 'La lega non corrisponde al formato della serie.';
 end if;
 if tg_op='UPDATE' and old.series_id<>new.series_id then
  raise exception 'La serie di una gara esistente non può essere cambiata.';
 end if;
 if selected_series.status='draft' and new.status<>'scheduled' then
  raise exception 'Le gare di una serie in bozza devono restare in programma.';
 end if;
 return new;
end $$;
create trigger hydra_check_race_series before insert or update on public.hydra_races
 for each row execute function public.hydra_check_race_series();
