alter table public.hydra_drivers add column roster_seat smallint;
with ranked as (
 select id,row_number() over(partition by team_id,league order by lower(gamertag) collate "C",id) as seat
 from public.hydra_drivers where archived is false and team_id is not null
)
update public.hydra_drivers d set roster_seat=r.seat from ranked r where d.id=r.id;
alter table public.hydra_drivers add constraint hydra_driver_roster_seat_valid check (
 case when team_id is null or archived is true then roster_seat is null
 else roster_seat is not null and roster_seat in (1,2) end
);
create unique index hydra_driver_one_per_roster_seat on public.hydra_drivers(team_id,league,roster_seat) where roster_seat is not null;
create function public.hydra_fill_roster_seat() returns trigger language plpgsql set search_path='' as $$
begin
 if new.team_id is null or new.archived is true then
  new.roster_seat:=null;
 elsif new.roster_seat is null then
  select seat into new.roster_seat from generate_series(1,2) as s(seat)
  where not exists(select 1 from public.hydra_drivers d where d.team_id=new.team_id and d.league=new.league and d.roster_seat=s.seat and d.id<>new.id)
  order by seat limit 1;
  if new.roster_seat is null then raise exception 'Entrambi i posti di questa lega sono occupati.'; end if;
 end if;
 return new;
end $$;
create trigger hydra_fill_roster_seat before insert or update of team_id,league,archived,roster_seat on public.hydra_drivers for each row execute function public.hydra_fill_roster_seat();
