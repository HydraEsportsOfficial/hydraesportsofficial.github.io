alter table public.hydra_series add column honours jsonb not null default '{}'::jsonb;

create function public.hydra_save_series_honours(p_series_id bigint,p_honours jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare series public.hydra_series%rowtype;
        award record;
        recipient bigint;
begin
 if not coalesce(public.hydra_is_admin(),false) then
  raise exception 'Accesso amministratore richiesto.' using errcode='42501';
 end if;
 select * into strict series from public.hydra_series where id=p_series_id for update;
 if jsonb_typeof(p_honours) is distinct from 'object' then raise exception 'Albo d’oro non valido.'; end if;
 for award in select * from jsonb_each_text(p_honours) loop
  recipient:=award.value::bigint;
  if award.key='team' then
   if not series.affects_championship or not exists(select 1 from public.hydra_teams where id=recipient) then
    raise exception 'Scuderia non valida per questa serie.';
   end if;
  elsif award.key ~ (case when series.format='single' then '^U[1-3]$' else '^[AB][1-3]$' end) then
   if not exists(select 1 from public.hydra_drivers where id=recipient and (series.format='single' or league=left(award.key,1))) then
    raise exception 'Pilota non valido per questo piazzamento.';
   end if;
  else
   raise exception 'Piazzamento non valido.';
  end if;
 end loop;
 if exists(select 1 from jsonb_each_text(p_honours) where key<>'team' group by left(key,1), value having count(*)>1) then
  raise exception 'Lo stesso pilota non può occupare più posti nello stesso podio.';
 end if;
 update public.hydra_series set honours=p_honours where id=p_series_id;
end $$;
revoke all on function public.hydra_save_series_honours(bigint,jsonb) from public,anon;
grant execute on function public.hydra_save_series_honours(bigint,jsonb) to authenticated;
