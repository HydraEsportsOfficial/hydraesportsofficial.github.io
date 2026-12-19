alter table public.hydra_series_results add column details jsonb not null default '{}'::jsonb;

grant insert, delete on public.hydra_series_results to authenticated;
create policy hydra_series_results_admin_read on public.hydra_series_results
 for select to authenticated using ((select public.hydra_is_admin()));
create policy hydra_series_results_admin_insert on public.hydra_series_results
 for insert to authenticated with check ((select public.hydra_is_admin()) and exists (
  select 1 from public.hydra_races r join public.hydra_series s on s.id=r.series_id
  where r.id=race_id and s.status='active' and not s.affects_championship));
create policy hydra_series_results_admin_delete on public.hydra_series_results
 for delete to authenticated using ((select public.hydra_is_admin()) and exists (
  select 1 from public.hydra_races r join public.hydra_series s on s.id=r.series_id
  where r.id=race_id and s.status='active' and not s.affects_championship));

CREATE OR REPLACE FUNCTION public.hydra406_save_race(p_race_id bigint, p_rows jsonb, p_apply_finances boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
 r public.hydra_races%ROWTYPE; v jsonb; t bigint; d bigint; pos int; st text; v_slot int; pu int; pen int; pts int; winner bigint; second_team bigint; pole bigint; fastest bigint; finance boolean; oldrows boolean; ev record; b record; affects boolean; row_order int:=0;
BEGIN
 IF auth.uid() IS NULL OR NOT EXISTS(SELECT 1 FROM public.hydra_admins WHERE user_id=auth.uid()) THEN RAISE EXCEPTION 'Admin richiesto'; END IF;
 PERFORM pg_advisory_xact_lock(281213,8);
 SELECT * INTO r FROM public.hydra_races WHERE id=p_race_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Gara inesistente'; END IF;
 SELECT s.affects_championship INTO affects FROM public.hydra_series s WHERE s.id=r.series_id AND (s.original_championship OR s.status='active');
 IF NOT FOUND THEN RAISE EXCEPTION 'Usa il pannello dei risultati della serie corrispondente.'; END IF;
 IF jsonb_typeof(p_rows)<>'array' OR jsonb_array_length(p_rows)<1 OR jsonb_array_length(p_rows)>22 THEN RAISE EXCEPTION 'Servono da 1 a 22 piloti'; END IF;
 IF (SELECT count(DISTINCT value->>'driver_id') FROM jsonb_array_elements(p_rows))<>jsonb_array_length(p_rows) THEN RAISE EXCEPTION 'Piloti duplicati'; END IF;
 IF (SELECT count(*) FROM jsonb_array_elements(p_rows) WHERE value->>'status'='classified')<>(SELECT count(DISTINCT value->>'finishing_position') FROM jsonb_array_elements(p_rows) WHERE value->>'status'='classified') THEN RAISE EXCEPTION 'Posizioni duplicate'; END IF;
 SELECT EXISTS(SELECT 1 FROM public.hydra_results WHERE race_id=p_race_id) INTO oldrows;
 finance:=affects AND (r.managed_finances OR (NOT oldrows AND p_apply_finances));
 IF affects AND r.managed_finances THEN
  FOR ev IN SELECT * FROM public.hydra_resource_events WHERE race_id=p_race_id AND reason LIKE 'H406:%' LOOP
   UPDATE public.hydra_teams SET coin_balance=coalesce(coin_balance,0)-ev.coin_delta WHERE id=ev.team_id;
   IF ev.pu_delta<>0 THEN
    v_slot:=substring(ev.reason from 'slot:([1-4])')::int;
    UPDATE public.hydra_team_power_units SET remaining=remaining-ev.pu_delta WHERE team_id=ev.team_id AND slot=v_slot;
   END IF;
  END LOOP;
  DELETE FROM public.hydra_resource_events WHERE race_id=p_race_id AND reason LIKE 'H406:%';
 END IF;
 IF affects THEN
  DELETE FROM public.hydra_results WHERE race_id=p_race_id;
 ELSE
  DELETE FROM public.hydra_series_results WHERE race_id=p_race_id;
 END IF;
 FOR v IN SELECT value FROM jsonb_array_elements(p_rows) LOOP
  d:=(v->>'driver_id')::bigint;t:=nullif(v->>'team_id','')::bigint;
  pos:=nullif(v->>'finishing_position','')::int;st:=coalesce(v->>'status','classified');
  pu:=coalesce((v->>'pu_lost')::int,0);v_slot:=nullif(v->>'pu_slot','')::int;pen:=coalesce((v->>'penalty_coin')::int,0);
  IF st NOT IN ('classified','dnf','dns','dsq') OR (st='classified' AND pos IS NULL) OR pos<1 OR pos>22 OR pu<0 OR pu>2 OR pen<0 THEN RAISE EXCEPTION 'Dati gara non validi'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.hydra_drivers WHERE id=d AND (r.league='U' OR league=r.league)) THEN RAISE EXCEPTION 'Pilota non valido per questa lega'; END IF;
  IF t IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.hydra_teams WHERE id=t) THEN RAISE EXCEPTION 'Scuderia inesistente'; END IF;
  IF finance AND pu>0 AND (t IS NULL OR v_slot IS NULL OR v_slot NOT BETWEEN 1 AND 4) THEN RAISE EXCEPTION 'Perdita PU: specifica scuderia e slot'; END IF;
  pts:=CASE WHEN st='classified' THEN case when r.session_type='sprint' then greatest(13-pos,0) else (ARRAY[30,25,21,18,15,13,11,9,7,6,5,4,3,2,1])[pos] end ELSE 0 END;
  IF affects THEN
  INSERT INTO public.hydra_results(race_id,driver_id,team_id,finishing_position,points,status,qualifying_position,fastest_lap,penalty_seconds,penalty_coin,notes,pu_lost,pu_slot)
  VALUES(p_race_id,d,t,pos,coalesce(pts,0),st,nullif(v->>'qualifying_position','')::int,coalesce((v->>'fastest_lap')::boolean,false),coalesce((v->>'penalty_seconds')::numeric,0),pen,nullif(v->>'notes',''),pu,v_slot);
  ELSE
   row_order:=row_order+1;
   INSERT INTO public.hydra_series_results(race_id,driver_id,position,points,details)
   VALUES(p_race_id,d,row_order,coalesce(pts,0),jsonb_build_object(
    'finishing_position',pos,'status',st,'team_id',t,'qualifying_position',nullif(v->>'qualifying_position','')::int,
    'fastest_lap',coalesce((v->>'fastest_lap')::boolean,false),'penalty_seconds',coalesce((v->>'penalty_seconds')::numeric,0),
    'penalty_coin',pen,'notes',nullif(v->>'notes',''),'pu_lost',pu,'pu_slot',v_slot));
  END IF;
  IF st='classified' AND pos=1 THEN winner:=t; END IF;
  IF st='classified' AND pos=2 THEN second_team:=t; END IF;
  IF nullif(v->>'qualifying_position','')::int=1 THEN pole:=t; END IF;
  IF coalesce((v->>'fastest_lap')::boolean,false) THEN fastest:=t; END IF;
  IF finance AND t IS NOT NULL THEN
   IF pen>0 THEN
    UPDATE public.hydra_teams SET coin_balance=coalesce(coin_balance,0)-pen WHERE id=t;
    INSERT INTO public.hydra_resource_events(team_id,driver_id,race_id,coin_delta,reason) VALUES(t,d,p_race_id,-pen,'H406:penalty');
   END IF;
   IF pu>0 THEN
    UPDATE public.hydra_team_power_units SET remaining=remaining-pu WHERE team_id=t AND slot=v_slot AND remaining>=pu;
    IF NOT FOUND THEN RAISE EXCEPTION 'PU insufficienti per team % slot %',t,v_slot; END IF;
    INSERT INTO public.hydra_resource_events(team_id,driver_id,race_id,pu_delta,reason) VALUES(t,d,p_race_id,-pu,'H406:PU:slot:'||v_slot);
   END IF;
  END IF;
 END LOOP;
 IF finance THEN
  FOR b IN SELECT team_id,amount FROM (VALUES(winner,200),(pole,100),(fastest,50),(CASE WHEN winner=second_team THEN winner ELSE NULL END,150)) AS z(team_id,amount) WHERE team_id IS NOT NULL LOOP
   UPDATE public.hydra_teams SET coin_balance=coalesce(coin_balance,0)+b.amount WHERE id=b.team_id;
   INSERT INTO public.hydra_resource_events(team_id,race_id,coin_delta,reason) VALUES(b.team_id,p_race_id,b.amount,'H406:bonus');
  END LOOP;
 END IF;
 UPDATE public.hydra_races SET status='official',managed_finances=finance WHERE id=p_race_id;
 RETURN jsonb_build_object('ok',true,'finance_applied',finance,'rows',jsonb_array_length(p_rows));
END $function$;
