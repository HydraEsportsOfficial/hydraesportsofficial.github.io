'use strict';
// Homepage enhancement: uses the same read-only data loaded by app.js.
let homeLeague='A',homeType='drivers',lastLeague='A';
function homePhoto(selector,race){const el=document.querySelector(selector),src=circuitImage(race.circuit);if(el&&src){el.style.backgroundImage=`linear-gradient(0deg,rgba(5,15,24,.83),rgba(5,15,24,.15)),url('${src}')`;el.style.backgroundSize='cover';el.style.backgroundPosition='center'}}
function nextHomeRace(today){
 const active=new Map(publicSeries.filter(series=>series.status==='active').map(series=>[String(series.id),series]));
 const next=seriesRaces.filter(race=>active.has(String(race.series_id))&&race.session_type!=='sprint'&&race.status==='scheduled'&&race.race_date>=today)
  .sort((a,b)=>a.race_date.localeCompare(b.race_date)||Number(Boolean(active.get(String(b.series_id)).featured))-Number(Boolean(active.get(String(a.series_id)).featured)))[0];
 return next?{...next,seriesName:active.get(String(next.series_id)).name}:null;
}
function homeRaceLeague(race){return race.league==='U'?'GRIGLIA UNICA':'LEGA '+race.league;}
function renderHome(){
 const featured=featuredActiveSeries();
 const drivers=data.hydra_drivers||[],teams=data.hydra_teams||[];
 const races=featured?seriesRaces.filter(race=>String(race.series_id)===String(featured.id)):data.hydra_races||[];
 const independent=featured&&!featured.affects_championship;
 const single=featured?.format==='single';
 const results=independent?seriesResults.map(row=>({status:'classified',finishing_position:row.position,...row.details,...row})):data.hydra_results||[];
 const officialRaces=new Map(races.filter(race=>race.status==='official').map(race=>[String(race.id),race]));
 const official=results.filter(row=>officialRaces.has(String(row.race_id)));
 const standingsType=independent||single?'drivers':homeType;
 document.querySelectorAll('[data-home-league]').forEach(button=>{button.parentElement.hidden=Boolean(single);});
 document.querySelectorAll('[data-last-league]').forEach(button=>{button.parentElement.hidden=Boolean(single);});
 document.querySelectorAll('[data-home-type]').forEach(button=>{button.parentElement.hidden=Boolean(independent||single);});
 const board=document.getElementById('home-leaderboard');
 document.getElementById('home-leaderboard-series').textContent=featured?.name||'';
 const scores=new Map();
 for(const row of official){
  if(!single&&officialRaces.get(String(row.race_id)).league!==homeLeague)continue;
  const driver=drivers.find(item=>String(item.id)===String(row.driver_id));
  const id=standingsType==='drivers'?row.driver_id:row.team_id??driver?.team_id;
  if(id==null)continue;
  scores.set(String(id),(scores.get(String(id))||0)+Number(row.points||0));
 }
 let entries;
 if(standingsType==='drivers'){
  entries=drivers.filter(driver=>independent?scores.has(String(driver.id)):!driver.archived&&(driver.league===homeLeague||single))
   .map(driver=>{
    const teamObj=independent?null:teams.find(team=>String(team.id)===String(driver.team_id));
    return {name:driver.gamertag,team:independent?'':teamObj?.name||'WILD',teamObj,points:scores.get(String(driver.id))||0};
   });
 }else entries=teams.map(team=>({name:team.name,team:'',teamObj:team,points:scores.get(String(team.id))||0}));
 entries.sort((a,b)=>b.points-a.points||a.name.localeCompare(b.name));
 board.innerHTML=entries.length?`<table class="home-table"><thead><tr><th>#</th><th>${standingsType==='drivers'?'Pilota':'Scuderia'}</th><th>Punti</th></tr></thead><tbody>${entries.slice(0,6).map((x,i)=>`<tr><td><span class="rank ${i===0?'first':''}">${i+1}</span></td><td><div class="home-standing-person">${independent?'':hydraTeamMark(x.teamObj)}<span><strong>${esc(x.name)}</strong>${x.team?`<small>${esc(x.team)}</small>`:""}</span></div></td><td class="points">${x.points}</td></tr>`).join('')}</tbody></table>`:'<p class="empty">Nessuna classifica disponibile.</p>';
 const dated=races.filter(r=>r.race_date).sort((a,b)=>a.race_date.localeCompare(b.race_date));
 const dateParts=new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const datePart=t=>dateParts.find(p=>p.type===t)?.value;const today=datePart('year')+'-'+datePart('month')+'-'+datePart('day');const next=nextHomeRace(today);
 if(next){homePhoto('.race-visual',next);document.getElementById('home-race-title').textContent=next.circuit;document.getElementById('home-race-sub').textContent=`ROUND ${String(next.round_number).padStart(2,'0')} · ${homeRaceLeague(next)} · ${next.seriesName}`;document.getElementById('home-race-date').textContent=new Date(next.race_date+'T12:00:00').toLocaleDateString('it-IT',{day:'numeric',month:'long',year:'numeric'});document.getElementById('home-race-status').textContent='Appuntamento in calendario · orario da verificare';}
 else {document.querySelector('.race-visual').style.removeProperty('background-image');document.getElementById('home-race-title').textContent='CALENDARIO UFFICIALE';document.getElementById('home-race-sub').textContent='Le gare del campionato Hydra';document.getElementById('home-race-date').textContent='Prossima data da confermare';document.getElementById('home-race-status').textContent='Consulta il calendario per le gare registrate.';}
 const last=[...dated].filter(r=>(single||r.league===lastLeague)&&r.session_type!=='sprint'&&r.race_date<today).sort((a,b)=>String(b.race_date).localeCompare(String(a.race_date))||Number(b.round_number)-Number(a.round_number))[0];
 const title=document.getElementById('home-last-title'),meta=document.getElementById('home-last-meta'),top=document.getElementById('home-last-top');
 if(last){homePhoto('#home-last-photo',last);document.getElementById('home-last-photo-title').textContent=last.circuit;title.textContent=last.circuit;meta.textContent=`ROUND ${last.round_number} · ${homeRaceLeague(last)} · ${last.status==='official'?'RISULTATI UFFICIALI':'RISULTATI NON ANCORA UFFICIALI'}`;const rows=results.filter(x=>String(x.race_id)===String(last.id)&&Number(x.finishing_position)>0&&x.status==='classified').sort((a,b)=>Number(a.finishing_position)-Number(b.finishing_position)).slice(0,5);top.innerHTML=rows.length?rows.map(r=>{const d=drivers.find(x=>String(x.id)===String(r.driver_id));const t=teams.find(x=>String(x.id)===String(r.team_id));return `<button type="button" class="last-top-row" data-profile-id="${esc(r.driver_id)}"><span class="last-pos">${esc(r.finishing_position)}°</span>${hydraTeamMark(t)}<span class="last-top-name"><strong>${esc(d?.gamertag||'Pilota')}</strong><small>${esc(t?.name||'WILD')}</small></span><b>${Number(r.points)||0} pt</b></button>`}).join(''):'<p class="empty">Risultati non ancora pubblicati.</p>'}
 else {document.getElementById('home-last-photo').style.backgroundImage='none';document.getElementById('home-last-photo-title').textContent='ULTIMO GP';title.textContent=single?(featured?.name||'Griglia unica'):`Lega ${lastLeague}`;meta.textContent='Nessun Gran Premio ufficiale registrato';top.innerHTML='<p class="empty">I primi cinque classificati compariranno dopo la pubblicazione dei risultati.</p>';}
}
document.querySelectorAll('[data-home-league]').forEach(b=>b.addEventListener('click',()=>{homeLeague=b.dataset.homeLeague;document.querySelectorAll('[data-home-league]').forEach(x=>x.classList.toggle('selected',x===b));renderHome()}));
document.querySelectorAll('[data-home-type]').forEach(b=>b.addEventListener('click',()=>{homeType=b.dataset.homeType;document.querySelectorAll('[data-home-type]').forEach(x=>x.classList.toggle('selected',x===b));renderHome()}));
const originalRender=render;render=function(){originalRender();renderHome()};
if(data.hydra_teams)renderHome();

document.querySelectorAll("[data-last-league]").forEach(b=>b.addEventListener("click",()=>{lastLeague=b.dataset.lastLeague;document.querySelectorAll("[data-last-league]").forEach(x=>x.classList.toggle("selected",x===b));renderHome()}));

// Refresh date-based cards when the page remains open across midnight.
setInterval(()=>{if(data.hydra_races)renderHome()},60000);
