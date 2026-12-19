'use strict';

function seriesStandings(races){
 const official=new Map(races.filter(race=>race.status==='official').map(race=>[String(race.id),race]));
 const leagues=new Map();
 const scores=new Map();
 for(const result of [...seriesResults,...(data.hydra_results||[])]){
  if(!official.has(String(result.race_id)))continue;
  leagues.set(result.driver_id,official.get(String(result.race_id)).league);
  scores.set(result.driver_id,(scores.get(result.driver_id)||0)+(Number(result.points)||0));
 }
 const rows=[...scores].map(([id,points])=>({name:nameOf('hydra_drivers',id),points,league:leagues.get(id)}))
  .sort((a,b)=>b.points-a.points||a.name.localeCompare(b.name,'it'));
 if(!rows.length)return '<p class="empty">La classifica sarà disponibile dopo la pubblicazione dei primi risultati ufficiali.</p>';
 const teamScores=new Map();
 for(const result of data.hydra_results||[]){
  if(!official.has(String(result.race_id))||result.team_id==null)continue;
  teamScores.set(result.team_id,(teamScores.get(result.team_id)||0)+(Number(result.points)||0));
 }
 const constructors=[...teamScores].map(([id,points])=>[nameOf('hydra_teams',id),points]).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'it'));
 const firstByLeague=new Map();
 rows.forEach(({league},index)=>{if(!firstByLeague.has(league))firstByLeague.set(league,index);});
 const drivers=grid(['Pos.','Pilota','Punti'],rows.map((row,index)=>[index+1,row.name,row.points]),index=>{
  const league=rows[index].league;
  return firstByLeague.get(league)===index?standingTrophy(league):'';
 });
 return drivers+(constructors.length?'<h4>Classifica Costruttori</h4>'+grid(['Pos.','Scuderia','Punti'],constructors.map(([name,points],index)=>[index+1,name,points]),index=>index===0?standingTrophy('team'):''):'');
}

function seriesRaceDetails(race,attendance){
 const results=[...seriesResults,...(data.hydra_results||[])].filter(result=>String(result.race_id)===String(race.id)).sort((a,b)=>(a.position??a.finishing_position??999)-(b.position??b.finishing_position??999));
 if(race.status==='official'){
  return results.length?grid(['Pos.','Pilota','Punti'],results.map(result=>{
   const details=result.details;
   const position=details?(details.status==='classified'?details.finishing_position:details.status.toUpperCase()):result.position??result.finishing_position;
   return [position??'—',nameOf('hydra_drivers',result.driver_id),result.points];
  })):'';
 }
 if(!attendance)return '';
 return `<div class="calendar-card-foot">${deadlinePassed(race)?'Consulta presenze':'Conferma presenza'} <span aria-hidden="true">↗</span></div>`;
}

function raceAffectsChampionship(race){
 return publicSeries.some(series=>String(series.id)===String(race.series_id)&&series.affects_championship);
}

function editableResultRaces(){
 const independent=new Set(publicSeries.filter(series=>series.status==='active'&&!series.affects_championship).map(series=>String(series.id)));
 return [...championshipEditorRaces(),...seriesRaces.filter(race=>independent.has(String(race.series_id)))];
}

function raceEditorResults(race){
 if(raceAffectsChampionship(race))return (data.hydra_results||[]).filter(row=>String(row.race_id)===String(race.id))
  .sort((a,b)=>(a.finishing_position??999)-(b.finishing_position??999));
 return seriesResults.filter(row=>String(row.race_id)===String(race.id)).sort((a,b)=>a.position-b.position)
  .map(row=>({status:'classified',finishing_position:row.position,...row.details,driver_id:row.driver_id}));
}

function renderSeriesRaceEditor(){
 const seriesSelect=$('#admin-result-series');
 const raceSelect=$('#admin-result-gp');
 const editorSelect=$('#admin-race-select');
 const editor=$('#admin-official-race-editor');
 const races=editableResultRaces();
 const series=publicSeries.filter(item=>races.some(race=>String(race.series_id)===String(item.id)));
 const previousSeries=seriesSelect.value;
 const previousRace=raceSelect.value;
 seriesSelect.innerHTML='<option value="">Scegli una serie</option>'+series.map(item=>
  `<option value="${esc(item.id)}">${esc(item.name)}</option>`).join('');
 if(series.some(item=>String(item.id)===previousSeries))seriesSelect.value=previousSeries;
 function showRace(){
  const race=races.find(item=>String(item.id)===raceSelect.value);
  editor.hidden=!race;
  const nextId=race?String(race.id):'';
  if(editorSelect.value!==nextId){
   editorSelect.value=nextId;
   editorSelect.dispatchEvent(new Event('change'));
  }
 }
 function showRaces(restoreId=''){
  const available=races.filter(race=>String(race.series_id)===seriesSelect.value)
   .sort((a,b)=>a.round_number-b.round_number||a.league.localeCompare(b.league)||Number(b.session_type==='sprint')-Number(a.session_type==='sprint'));
  raceSelect.disabled=!seriesSelect.value;
  raceSelect.innerHTML='<option value="">Scegli una gara</option>'+available.map(race=>
   `<option value="${esc(race.id)}">R${esc(race.round_number)} · ${esc(race.circuit)}${race.league==='U'?'':` · Lega ${esc(race.league)}`} · ${race.session_type==='sprint'?'Sprint':'Gara'}</option>`).join('');
  if(available.some(race=>String(race.id)===restoreId))raceSelect.value=restoreId;
  showRace();
 }
 seriesSelect.onchange=()=>showRaces();
 raceSelect.onchange=showRace;
 showRaces(previousRace);
}

function featuredActiveSeries(){
 return publicSeries.find(series=>series.status==='active'&&series.featured)||
  publicSeries.find(series=>series.status==='active')||null;
}

function renderSeriesStandingsSelector(){
 const menu=$('#standings-series-switch');
 const originalPanel=$('#standings-current-series');
 const seriesPanel=$('#standings-preview-series');
 const results=$('#standings-series-results');
 const featured=featuredActiveSeries();
 const featuredId=String(featured?.id??'');
 const selectedId=menu.dataset.featuredSeries===featuredId?menu.dataset.selectedSeries:null;
 const defaultSeries=featured||publicSeries.find(series=>series.original_championship)||publicSeries[0];
 function show(series){
  const showOriginal=!series||series.original_championship;
  originalPanel.hidden=!showOriginal;
  seriesPanel.hidden=showOriginal;
  if(!showOriginal){
   seriesPanel.querySelector('h3').textContent=series.name;
   results.innerHTML=seriesStandings(seriesRaces.filter(race=>String(race.series_id)===String(series.id)));
  }
  menu.dataset.selectedSeries=String(series?.id??'');
  menu.querySelectorAll('button').forEach(button=>{
   const selected=button.dataset.standingsSeries===menu.dataset.selectedSeries;
   button.classList.toggle('selected',selected);
   button.setAttribute('aria-pressed',String(selected));
  });
 }
 menu.dataset.featuredSeries=featuredId;
 menu.innerHTML=publicSeries.map(series=>`<button type="button" data-standings-series="${esc(series.id)}" aria-pressed="false">${esc(series.name)}${series.status==='archived'?' · Archivio':''}</button>`).join('');
 menu.querySelectorAll('button').forEach(button=>{
  button.onclick=()=>show(publicSeries.find(series=>String(series.id)===button.dataset.standingsSeries));
 });
 menu.hidden=publicSeries.length<2;
 show(publicSeries.find(series=>String(series.id)===selectedId)||defaultSeries);
}
