alter table public.hydra_series add column attendance_by_team boolean not null default true;
update public.hydra_series set attendance_by_team=false where lower(btrim(name))='winter league';
