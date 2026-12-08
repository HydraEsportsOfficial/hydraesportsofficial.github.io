create function public.hydra_edit_series(p_id bigint,p_name text,p_format text,p_calendar_preview boolean)
returns void language plpgsql security definer set search_path='' as $$
declare current_series public.hydra_series%rowtype;
begin
 if not coalesce(public.hydra_is_admin(),false) then
  raise exception 'Accesso amministratore richiesto.' using errcode='42501';
 end if;
 select * into strict current_series from public.hydra_series where id=p_id for update;
 if p_format is distinct from current_series.format then
  lock table public.hydra_races in share mode;
  if current_series.status<>'draft' or exists(select 1 from public.hydra_races where series_id=p_id) then
   raise exception 'Il formato si può cambiare solo nelle bozze senza gare.';
  end if;
 end if;
 update public.hydra_series
 set name=btrim(p_name),format=p_format,calendar_preview=(current_series.status='draft' and p_calendar_preview)
 where id=p_id;
end $$;
revoke all on function public.hydra_edit_series(bigint,text,text,boolean) from public, anon;
grant execute on function public.hydra_edit_series(bigint,text,text,boolean) to authenticated;
