'use strict';
// Homepage enhancement: uses the same read-only data loaded by app.js.
let homeLeague='A',homeType='drivers',lastLeague='A';
function homePhoto(selector,n){const el=document.querySelector(selector),src=calendarPhotos[Number(n)];if(el&&src){el.style.backgroundImage=`linear-gradient(0deg,rgba(5,15,24,.83),rgba(5,15,24,.15)),url('${src}')`;el.style.backgroundSize='cover';el.style.backgroundPosition='center'}}
function renderHome(){
 const drivers=data.hydra_drivers||[],teams=data.hydra_teams||[],races=data.hydra_races||[],results=data.hydra_results||[];
 const official=results.filter(x=>races.some(r=>r.id===x.race_id&&r.status==='official'));
 const total=id=>official.filter(r=>r.driver_id===id).reduce((n,r)=>n+Number(r.points||0),0);
 let entries;
 if(homeType==='drivers')entries=drivers.filter(d=>!d.archived&&d.league===homeLeague).map(d=>({name:d.gamertag,team:teams.find(t=>t.id===d.team_id)?.name||'WILD',teamObj:teams.find(t=>t.id===d.team_id),points:total(d.id)}));
 else entries=teams.map(t=>({name:t.name,team:'',teamObj:t,points:official.filter(r=>{const d=drivers.find(d=>d.id===r.driver_id);const race=races.find(g=>g.id===r.race_id);return race?.league===homeLeague&&(r.team_id??d?.team_id)===t.id}).reduce((n,r)=>n+Number(r.points||0),0)}));
 entries.sort((a,b)=>b.points-a.points||a.name.localeCompare(b.name));
 document.getElementById('home-leaderboard').innerHTML=entries.length?`<table class="home-table"><thead><tr><th>#</th><th>${homeType==='drivers'?'Pilota':'Scuderia'}</th><th>Punti</th></tr></thead><tbody>${entries.slice(0,6).map((x,i)=>`<tr><td><span class="rank ${i===0?'first':''}">${i+1}</span></td><td><div class="home-standing-person">${hydraTeamMark(x.teamObj)}<span><strong>${esc(x.name)}</strong>${x.team?`<small>${esc(x.team)}</small>`:""}</span></div></td><td class="points">${x.points}</td></tr>`).join('')}</tbody></table>`:'<p class="empty">Nessuna classifica disponibile.</p>';
 const dated=races.filter(r=>r.race_date).sort((a,b)=>a.race_date.localeCompare(b.race_date));
 const dateParts=new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const datePart=t=>dateParts.find(p=>p.type===t)?.value;const today=datePart('year')+'-'+datePart('month')+'-'+datePart('day');const next=dated.find(r=>r.race_date>=today&&r.status!=='official');
 if(next){homePhoto('.race-visual',next.round_number);document.getElementById('home-race-title').textContent=next.circuit;document.getElementById('home-race-sub').textContent=`ROUND ${String(next.round_number).padStart(2,'0')} · LEGA ${next.league}`;document.getElementById('home-race-date').textContent=new Date(next.race_date+'T12:00:00').toLocaleDateString('it-IT',{day:'numeric',month:'long',year:'numeric'});document.getElementById('home-race-status').textContent='Appuntamento in calendario · orario da verificare';}
 else {document.getElementById('home-race-title').textContent='CALENDARIO UFFICIALE';document.getElementById('home-race-sub').textContent='Le gare del campionato Hydra';document.getElementById('home-race-date').textContent='Prossima data da confermare';document.getElementById('home-race-status').textContent='Consulta il calendario per le gare registrate.';}
 const last=[...dated].filter(r=>r.league===lastLeague&&r.race_date<today).sort((a,b)=>String(b.race_date).localeCompare(String(a.race_date))||Number(b.round_number)-Number(a.round_number))[0];
 const title=document.getElementById('home-last-title'),meta=document.getElementById('home-last-meta'),top=document.getElementById('home-last-top');
 if(last){homePhoto('#home-last-photo',last.round_number);document.getElementById('home-last-photo-title').textContent=last.circuit;title.textContent=last.circuit;meta.textContent=`ROUND ${last.round_number} · LEGA ${lastLeague} · ${last.status==='official'?'RISULTATI UFFICIALI':'RISULTATI NON ANCORA UFFICIALI'}`;const rows=results.filter(x=>String(x.race_id)===String(last.id)&&Number(x.finishing_position)>0&&x.status==='classified').sort((a,b)=>Number(a.finishing_position)-Number(b.finishing_position)).slice(0,5);top.innerHTML=rows.length?rows.map(r=>{const d=drivers.find(x=>String(x.id)===String(r.driver_id));const t=teams.find(x=>String(x.id)===String(r.team_id));return `<button type="button" class="last-top-row" data-profile-id="${esc(r.driver_id)}"><span class="last-pos">${esc(r.finishing_position)}°</span>${hydraTeamMark(t)}<span class="last-top-name"><strong>${esc(d?.gamertag||'Pilota')}</strong><small>${esc(t?.name||'WILD')}</small></span><b>${Number(r.points)||0} pt</b></button>`}).join(''):'<p class="empty">Risultati non ancora pubblicati.</p>'}
 else {document.getElementById('home-last-photo').style.backgroundImage='none';document.getElementById('home-last-photo-title').textContent='ULTIMO GP';title.textContent=`Lega ${lastLeague}`;meta.textContent='Nessun Gran Premio ufficiale registrato';top.innerHTML='<p class="empty">I primi cinque classificati compariranno dopo la pubblicazione dei risultati.</p>';}
}
document.querySelectorAll('[data-home-league]').forEach(b=>b.addEventListener('click',()=>{homeLeague=b.dataset.homeLeague;document.querySelectorAll('[data-home-league]').forEach(x=>x.classList.toggle('selected',x===b));renderHome()}));
document.querySelectorAll('[data-home-type]').forEach(b=>b.addEventListener('click',()=>{homeType=b.dataset.homeType;document.querySelectorAll('[data-home-type]').forEach(x=>x.classList.toggle('selected',x===b));renderHome()}));
const originalRender=render;render=function(){originalRender();renderHome()};
if(data.hydra_teams)renderHome();

document.querySelectorAll("[data-last-league]").forEach(b=>b.addEventListener("click",()=>{lastLeague=b.dataset.lastLeague;document.querySelectorAll("[data-last-league]").forEach(x=>x.classList.toggle("selected",x===b));renderHome()}));

// Refresh date-based cards when the page remains open across midnight.
setInterval(()=>{if(data.hydra_races)renderHome()},60000);

(()=>{
 const home=document.getElementById('home');
 const hero=home?.querySelector('.hero');
 const banner=hero?.querySelector('.winter-league-banner');
 if(!banner)return;

 const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
 const started=performance.now();
 function rotateBanner(){
  const elapsed=performance.now()-started;
  const show=elapsed>=20000&&elapsed%20000<5000
   &&home.classList.contains('active')&&!reducedMotion.matches
   &&banner.complete&&banner.naturalWidth>0;
  hero.classList.toggle('show-winter-banner',show);
  const phase=elapsed%20000;
  const next=elapsed<20000||phase>=5000?20000-phase:5000-phase;
  window.setTimeout(rotateBanner,Math.max(1,next));
 }
 rotateBanner();
})();
