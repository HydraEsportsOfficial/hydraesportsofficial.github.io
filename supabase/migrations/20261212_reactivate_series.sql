CREATE OR REPLACE FUNCTION public.hydra_series_transition(p_id bigint, p_action text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.hydra_series%rowtype;
begin
 if not coalesce(public.hydra_is_admin(),false) then raise exception 'Accesso amministratore richiesto.' using errcode='42501';end if;
 perform pg_advisory_xact_lock(281213,8);
 select * into strict s from public.hydra_series where id=p_id for update;
 if p_action='activate' and s.status in ('draft','archived') then
  if not exists(select 1 from public.hydra_races where series_id=p_id) then raise exception 'Aggiungi almeno una gara.';end if;
  update public.hydra_series set status='active',calendar_preview=false,
   featured=not exists(select 1 from public.hydra_series where featured) where id=p_id;
 elsif p_action='feature' and s.status='active' then
  update public.hydra_series set featured=false where featured and id<>p_id;
  update public.hydra_series set featured=true where id=p_id;
 elsif p_action='draft' and s.status='active' and not s.original_championship then
  if exists(select 1 from public.hydra_races where series_id=p_id and status<>'scheduled') then
   raise exception 'Puoi riportare in bozza solo una serie con tutte le gare ancora in programma.';
  end if;
  update public.hydra_series set status='draft',featured=false,calendar_preview=true where id=p_id;
  if s.featured then
   update public.hydra_series set featured=true where id=(select id from public.hydra_series where status='active' order by id limit 1);
  end if;
 elsif p_action='archive' and s.status='active' then
  if exists(select 1 from public.hydra_races where series_id=p_id and status<>'official') then raise exception 'Pubblica tutti i risultati prima di archiviare la serie.';end if;
  update public.hydra_series set status='archived',featured=false where id=p_id;
  if s.featured then
   update public.hydra_series set featured=true where id=(select id from public.hydra_series where status='active' order by id limit 1);
  end if;
 else raise exception 'Azione non disponibile per lo stato della serie.';
 end if;
end $function$;
