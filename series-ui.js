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
  return results.length?grid(['Pos.','Pilota','Punti'],results.map(result=>[result.position??result.finishing_position??'—',nameOf('hydra_drivers',result.driver_id),result.points])):'';
 }
 if(!attendance)return '';
 return `<div class="calendar-card-foot">${deadlinePassed(race)?'Consulta presenze':'Conferma presenza'} <span aria-hidden="true">↗</span></div>`;
}

function seriesDriverOptions(drivers,selected){
 return [...drivers].sort((a,b)=>a.gamertag.localeCompare(b.gamertag,'it'))
  .map(driver=>`<option value="${esc(driver.id)}" ${String(driver.id)===String(selected)?'selected':''}>${esc(driver.gamertag)} · ${esc(driver.league)}</option>`).join('');
}

function renderSeriesRaceEditor(){
 const root=$('#admin-series-race-editor');
 const series=publicSeries.filter(item=>item.status==='active'&&!item.affects_championship);
 root.hidden=!token||!series.length;
 if(root.hidden)return;
 const previous=root.querySelector('[name="race"]')?.value;
 root.innerHTML=`<section class="panel"><h4>Risultati delle altre serie</h4>
  <label class="field">Serie<select name="series">${series.map(item=>`<option value="${esc(item.id)}">${esc(item.name)}</option>`).join('')}</select></label>
  <label class="field">Gran Premio<select name="race"></select></label><div data-series-result-fields></div></section>`;
 const seriesSelect=root.querySelector('[name="series"]'),raceSelect=root.querySelector('[name="race"]');
 const previousRace=seriesRaces.find(race=>String(race.id)===previous);
 if(previousRace&&series.some(item=>String(item.id)===String(previousRace.series_id)))seriesSelect.value=String(previousRace.series_id);
 function showRaces(){
  raceSelect.innerHTML='<option value="">Scegli una gara</option>'+seriesRaces
   .filter(race=>String(race.series_id)===seriesSelect.value)
   .map(race=>`<option value="${esc(race.id)}">R${esc(race.round_number)} · ${esc(race.circuit)} · ${race.session_type==='sprint'?'Sprint':'Gara'}${race.league==='U'?'':` · Lega ${esc(race.league)}`}</option>`).join('');
  if([...raceSelect.options].some(option=>option.value===previous))raceSelect.value=previous;
  showResultFields();
 }
 function showResultFields(){
  const target=root.querySelector('[data-series-result-fields]');
  const race=seriesRaces.find(item=>String(item.id)===raceSelect.value);
  target.replaceChildren();
  if(!race)return;
  const drivers=(data.hydra_drivers||[]).filter(driver=>race.league==='U'||driver.league===race.league);
  const existing=seriesResults.filter(result=>result.race_id===race.id);
  target.innerHTML='<form><div data-result-rows></div><div class="actions"><button type="button" data-add-row>＋ Aggiungi pilota</button><button class="gold" type="submit">Pubblica risultati</button></div><p role="status"></p></form>';
  const form=target.querySelector('form'),rows=form.querySelector('[data-result-rows]');
  const isSprint=race.session_type==='sprint';
  const scoring=isSprint?[12,11,10,9,8,7,6,5,4,3,2,1]:[30,25,21,18,15,13,11,9,7,6,5,4,3,2,1];
  function addRow(result){
   const row=document.createElement('div');
   row.className='form-grid series-result-row';
   row.innerHTML=`<label class="field">Pilota<select name="driver_id" required><option value="">Scegli un pilota</option>${seriesDriverOptions(drivers.filter(driver=>!driver.archived||driver.id===result?.driver_id),result?.driver_id)}</select></label>
    <label class="field">Punti<input name="points" type="number" min="0" required ${isSprint?'readonly':''} value="${result?.points??scoring[rows.children.length]??0}"></label>
    <button type="button" class="series-remove-row">Rimuovi riga</button>`;
   row.querySelector('button').onclick=()=>{
    row.remove();
    if(isSprint)[...rows.querySelectorAll('input[name="points"]')].forEach((input,index)=>{input.value=scoring[index]??0;});
   };
   rows.append(row);
  }
  if(existing.length)existing.forEach(addRow);
  else addRow();
  form.querySelector('[data-add-row]').onclick=()=>{if(rows.children.length<22)addRow();};
  form.onsubmit=async event=>{
   event.preventDefault();
   const payload=[...rows.children].map(row=>({driver_id:Number(row.querySelector('select').value),points:isSprint?scoring[[...rows.children].indexOf(row)]??0:Number(row.querySelector('input').value)}));
   const status=form.querySelector('[role="status"]');
   if(!payload.length||new Set(payload.map(row=>row.driver_id)).size!==payload.length){status.textContent='Inserisci almeno un pilota e usa ogni profilo una sola volta.';return;}
   const button=event.submitter;
   button.disabled=true;
   try{
    await request('/rest/v1/rpc/hydra_publish_series_results',{method:'POST',body:JSON.stringify({p_race_id:race.id,p_rows:payload})});
    status.textContent='Risultati pubblicati.';
    await load();
   }catch(error){status.textContent=error.message}
   finally{button.disabled=false}
  };
 }
 seriesSelect.onchange=showRaces;
 raceSelect.onchange=showResultFields;
 showRaces();
}

function renderFeaturedSeries(){
 const featured=publicSeries.find(item=>item.featured&&!item.original_championship);
 const home=$('#home');
 const main=home.querySelector('.home-grid');
 let panel=$('#featured-series-home');
 if(!featured){
  if(panel)panel.hidden=true;
  if(main)main.hidden=false;
  return;
 }
 if(!panel){
  panel=document.createElement('section');
  panel.id='featured-series-home';
  panel.className='panel standings-card';
  if(main)main.before(panel);
  else home.append(panel);
 }
 if(main)main.hidden=true;
 const races=seriesRaces.filter(race=>String(race.series_id)===String(featured.id));
 const next=races.find(race=>race.session_type!=='sprint'&&race.status==='scheduled'&&!deadlinePassed(race));
 panel.innerHTML=`<h3 class="standings-card-title">${esc(featured.name)}</h3>
  ${next?`<p>Prossimo GP · ${esc(next.circuit)} · ${esc(calendarDate(next.race_date))}</p>`:''}
  ${seriesStandings(races)}`;
 panel.hidden=false;
}
