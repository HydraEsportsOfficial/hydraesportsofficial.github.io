function hydraTeamLogo(name){const logos={"Alpine": "alpine", "Aston Martin": "astonmartin", "Audi": "audi", "Cadillac": "cadillac", "Ferrari": "ferrari", "Haas": "haas", "McLaren": "mclaren", "Mercedes": "mercedes", "Racing Bulls": "racingbulls", "Red Bull": "redbullracing", "Williams": "williams"};const key=Object.keys(logos).find(k=>name.includes(k));if(!key)return '';const slug=logos[key];return `assets/team-logos/${slug}.png`}
'use strict';
// Publishable API key only. Never place a service_role/secret key in browser code.
const URL_BASE='https://wgjdhdssiveqedluktwi.supabase.co';
const PUBLIC_KEY='sb_publishable_SjpllvJDfzLQM7nD_0CnJQ_B31PCe_I';
const ADMIN_LOGIN='Admin';
const ADMIN_EMAIL='hydra1esports@gmail.com';
const tables=['hydra_teams','hydra_drivers','hydra_races','hydra_results','hydra_resource_events','hydra_team_power_units','hydra_attendance','hydra_attendance_settings'];
const schema={hydra_teams:[['name','text','Nome scuderia'],['coin_balance','number','Saldo COIN']],hydra_drivers:[['gamertag','text','Gamertag'],['league','select:A|B','Lega'],['team_id','fk:hydra_teams','Scuderia'],['power_units_used','number','PU utilizzate'],['race_number','number','Numero di gara (1–99, univoco)']],hydra_races:[['round_number','number','Round'],['circuit','text','Circuito'],['race_date','date','Data'],['league','select:A|B','Lega'],['status','select:scheduled|provisional|official','Stato']],hydra_results:[['race_id','fk:hydra_races','Gara'],['driver_id','fk:hydra_drivers','Pilota'],['team_id','fk:hydra_teams','Scuderia rappresentata nel GP'],['finishing_position','number','Posizione'],['qualifying_position','number','Posizione qualifiche'],['fastest_lap','select:true|false','Giro veloce'],['penalty_seconds','number','Penalità secondi'],['penalty_coin','number','Penalità COIN'],['points','number','Punti'],['status','select:classified|dnf|dns|dsq','Esito'],['notes','text','Note']],hydra_resource_events:[['team_id','fk:hydra_teams','Scuderia'],['driver_id','fk:hydra_drivers','Pilota'],['race_id','fk:hydra_races','Gara'],['coin_delta','number','Variazione COIN'],['pu_delta','number','Variazione PU'],['reason','text','Motivazione']]};
let data={},token=null,selected=null,league='A';
function showStandingsTab(){const general=league==='GENERAL';$('#standings-league-content').hidden=general;$('#standings-general-content').hidden=!general;}
const $=s=>document.querySelector(s);const esc=v=>String(v??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nameOf=(table,id)=>{let r=(data[table]||[]).find(x=>String(x.id)===String(id));return r?(r.name||r.gamertag||`${r.circuit} · ${r.league} · R${r.round_number}`):'—'};
async function request(path,opts={}){const headers={'apikey':PUBLIC_KEY,'Content-Type':'application/json',...(token?{'Authorization':`Bearer ${token}`}:{'Authorization':`Bearer ${PUBLIC_KEY}`}),...(opts.headers||{})};const response=await fetch(URL_BASE+path,{...opts,headers});const body=await response.text();let result;try{result=body?JSON.parse(body):null}catch{result=body}if(!response.ok)throw Error(result?.message||result?.error_description||`Errore ${response.status}`);return result}
let publicSeries=[],seriesRaces=[],seriesResults=[];
function championshipRaces(){
 return seriesRaces.filter(race=>publicSeries.some(series=>series.affects_championship&&String(series.id)===String(race.series_id)));
}
function championshipEditorRaces(){
 return championshipRaces().filter(race=>publicSeries.some(series=>(series.original_championship||series.status==='active')&&String(series.id)===String(race.series_id)));
}
async function loadSeriesData(){
 const [series,results]=await Promise.all([
  request('/rest/v1/hydra_series?select=*&order=id.asc'),
  request('/rest/v1/hydra_series_results?select=*&order=race_id.asc,position.asc')
 ]);
 publicSeries=series.filter(item=>item.status!=='draft');
 seriesRaces=data.hydra_races||[];
 seriesResults=results;
 const original=publicSeries.find(item=>item.original_championship);
 if(original)data.hydra_races=seriesRaces.filter(race=>String(race.series_id)===String(original.id));
}
async function load(){try{await Promise.all(tables.map(async t=>data[t]=await request(`/rest/v1/${t}?select=*&order=${t==='hydra_team_power_units'?'team_id.asc,slot.asc':t==='hydra_attendance'?'race_id.asc,driver_id.asc':t==='hydra_attendance_settings'?'race_id.asc':'id.asc'}`)));await loadSeriesData();renderSeriesStandingsSelector();if(token){try{await loadAdminSeries(seriesRaces)}catch(e){$('#admin-series-status').textContent=e.message}}render();renderAttendance();void renderCalendarPreviews();if(token){renderAdmin();renderAttendanceAdmin();renderRosterAdmin()}}catch(e){console.error(e);if($('#stat-drivers')) $('#stat-drivers').textContent='!';$('#standings-table').innerHTML=`<p class="empty">Impossibile caricare i dati: ${esc(e.message)}</p>`}}
function grid(head,rows,positionMark=()=>''){if(!rows.length)return '<p class="empty">Nessun dato ancora pubblicato.</p>';return `<table><thead><tr>${head.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((row,index)=>`<tr>${row.map((v,column)=>`<td>${esc(v)}${column===0?positionMark(index):''}</td>`).join('')}</tr>`).join('')}</tbody></table>`}
function hydraTeamColor(name){const n=String(name||'').toLowerCase();if(n.includes('ferrari'))return '#e8002d';if(n.includes('mclaren'))return '#ff8700';if(n.includes('mercedes'))return '#8ce0d4';if(n.includes('red bull')&&!n.includes('racing bulls'))return '#3671c6';if(n.includes('racing bulls'))return '#5a9ce4';if(n.includes('williams'))return '#00a3e0';if(n.includes('aston martin'))return '#229971';if(n.includes('alpine'))return '#f39ac5';if(n.includes('haas'))return '#d9dce2';if(n.includes('audi'))return '#f04d55';if(n.includes('cadillac'))return '#a78bfa';return '#d4b474'}
const calendarFastLapIcon = '<span class="calendar-fastest-lap" role="img" aria-label="Giro veloce" title="Giro veloce"></span>';

function calendarTeamLabel(team){
 if(!team)return '—';
 if(!hydraTeamLogo(team.name))return esc(team.name);
 return `<span class="calendar-team-label"><span aria-hidden="true">${calendarTeamMark(team)}</span><span>${esc(team.name)}</span></span>`;
}

function calendarTeamMark(team){
 const name=team?.name||'—';
 if(!hydraTeamLogo(name))return esc(name);
 return `<span class="calendar-team-mark" role="img" aria-label="${esc(name)}" title="${esc(name)}">${hydraTeamMark(team)}</span>`;
}
function hydraTeamMark(team){if(!team)return '<span class="team-mini-logo wild-mark">W</span>';return `<span class="team-mini-logo ${/Ferrari|Red Bull|Cadillac/i.test(team.name)?"team-mini-logo--detailed":""} ${/Cadillac/i.test(team.name)?"team-mini-logo--cadillac":""}" style="--team-accent:${hydraTeamColor(team.name)}"><img src="${hydraTeamLogo(team.name)}" alt="" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.hidden=false"><b hidden>${esc(team.name.slice(0,2).toUpperCase())}</b></span>`}
function honourCategory(slot){
 if(slot==='team')return 'Campione Costruttori';
 const league=slot[0]==='U'?'Griglia unica':'Lega '+slot[0];
 return `${league} · ${slot[1]}° posto`;
}
function honoursFor(record,team=false){
 if(!record)return [];
 const drivers=data.hydra_drivers||[];
 const ids=team?[String(record.id)]:drivers.filter(driver=>driver.gamertag===record.gamertag).map(driver=>String(driver.id));
 return publicSeries.flatMap(series=>Object.entries(series.honours||{})
  .filter(([slot,id])=>(slot==='team')===team&&ids.includes(String(id)))
  .map(([slot,id])=>{
   const teamAtAward=series.medal_teams?.[slot];
   const teamLabel=String(teamAtAward?.driver_id)===String(id)?teamAtAward.name:'';
   return {mark:Object.hasOwn(trophyMarks,slot)?slot:'U'+slot[1],label:[series.name,honourCategory(slot),teamLabel].filter(Boolean).join(' · '),official:series.affects_championship};
  }));
}
function honourSummary(awards){
 return [true,false].map(official=>['A1','B1','U1','U2','U3','team'].map(mark=>{
  const count=awards.filter(award=>award.mark===mark&&Boolean(award.official)===official).length;
  return count?awardMark(mark)+(count>1?'×'+count:''):'';
 }).filter(Boolean).join(' ')).filter(Boolean).join(' · ');
}
function honourBadges(awards){
 if(!awards.length)return '';
 const summary=honourSummary(awards);
 return `<details class="honour-badge"><summary aria-label="Piazzamenti nell’Albo d’oro">${summary}</summary><ul>${awards.map(award=>`<li>${awardMark(award.mark,36,true)} ${esc(award.label)}</li>`).join('')}</ul></details>`;
}
function hydraStandingsTable(rows,isDrivers){if(!rows.length)return '<p class="empty">Nessun dato ancora pubblicato.</p>';const leaderPoints=Math.max(...rows.map(x=>Number(isDrivers?x.driver.points:x.team.points)||0));return `<div class="standings-scroll"><table class="hydra-standings"><thead><tr><th>POS</th><th>${isDrivers?'PILOTA / SCUDERIA':'SCUDERIA'}</th><th>PUNTI</th></tr></thead><tbody>${rows.map(x=>{const name=isDrivers?x.driver.gamertag:x.team.name;const t=x.team;return `<tr><td><span class="standings-rank ${x.rank<=3?'podium-rank':''}">${x.rank}</span>${x.rank===1?standingTrophy(isDrivers?x.driver.league:'team'): ''}</td><td>${isDrivers?`<button type="button" class="standing-identity" data-profile-id="${esc(x.driver.id)}">${hydraTeamMark(t)}<span><strong>${esc(name)}</strong><small>${esc(t?.name||'WILD')}</small></span></button>`:`<div class="standing-identity">${hydraTeamMark(t)}<strong>${esc(name)}</strong></div>`}</td><td class="standing-points">${Number(isDrivers?x.driver.points:x.team.points)||0}${x.rank>1?` <span class="standing-gap">(-${Math.max(0,leaderPoints-(Number(isDrivers?x.driver.points:x.team.points)||0))})</span>`:""}</td></tr>`}).join('')}</tbody></table></div>`}
function openDriverProfile(id){const d=(data.hydra_drivers||[]).find(x=>String(x.id)===String(id));if(!d)return;const races=data.hydra_races||[],results=(data.hydra_results||[]).filter(r=>String(r.driver_id)===String(id)),official=results.filter(r=>races.some(g=>String(g.id)===String(r.race_id)&&g.status==='official'));const team=(data.hydra_teams||[]).find(t=>String(t.id)===String(d.team_id));const points=official.reduce((n,r)=>n+(Number(r.points)||0),0);const placed=official.filter(r=>r.status==='classified'&&Number(r.finishing_position)>0);const wins=placed.filter(r=>Number(r.finishing_position)===1).length,podiums=placed.filter(r=>Number(r.finishing_position)<=3).length,best=placed.length?Math.min(...placed.map(r=>Number(r.finishing_position))):null;const allDrivers=(data.hydra_drivers||[]).filter(x=>x.league===d.league).map(x=>({id:x.id,pts:(data.hydra_results||[]).filter(r=>String(r.driver_id)===String(x.id)&&races.some(g=>String(g.id)===String(r.race_id)&&g.status==='official')).reduce((n,r)=>n+Number(r.points||0),0)})).sort((x,y)=>y.pts-x.pts);const position=allDrivers.findIndex(x=>String(x.id)===String(d.id))+1;const poles=official.filter(r=>Number(r.qualifying_position)===1).length,fastLaps=official.filter(r=>r.fastest_lap===true||String(r.fastest_lap)==='true').length;const allPoints=results.filter(r=>races.some(g=>String(g.id)===String(r.race_id)&&g.status==='official')).reduce((n,r)=>n+(Number(r.points)||0),0);const stats=[['Punti Campionato',points],['Posizione in Campionato',position+'°'],['Gare Disputate',new Set(official.filter(r=>r.status!=='dns').map(r=>r.race_id)).size],['Vittorie Totali',wins],['Podi',podiums],['Miglior Piazzamento',best?best+'°':'—'],['Pole Position',poles],['Giri Veloci',fastLaps],['Punti Totali',allPoints]];$('#driver-profile-content').innerHTML=`<div class="profile-heading">${hydraTeamMark(team)}<div><div class="eyebrow">HYDRA ESPORTS · LEGA ${esc(d.league)}</div><h2 id="profile-name">${esc(d.gamertag)}</h2>${honourBadges(honoursFor(d))}<p>${esc(team?.name||'Pilota WILD')}</p></div></div><div class="profile-stats">${stats.map(([label,value])=>`<div><strong>${esc(value)}</strong><small>${esc(label)}</small></div>`).join('')}</div><h3>Storico gare</h3><div class="profile-results">${official.sort((x,y)=>{const a=races.find(g=>String(g.id)===String(x.race_id)),b=races.find(g=>String(g.id)===String(y.race_id));return (b?.round_number||0)-(a?.round_number||0)}).map(r=>{const race=races.find(g=>String(g.id)===String(r.race_id));const historic=(data.hydra_teams||[]).find(t=>String(t.id)===String(r.team_id));return `<div class="profile-result"><span><strong>R${esc(race?.round_number||'—')} · ${esc(race?.circuit||'GP')}</strong><small>${esc(historic?.name||'WILD')} · ${esc(r.status||'—')}</small></span><span>${r.finishing_position?esc(r.finishing_position)+'°':'—'} <b>${Number(r.points)||0} pt</b></span></div>`}).join('')||'<p class="empty">Nessuna gara ufficiale registrata.</p>'}</div>`;$('#driver-profile-overlay').hidden=false;document.body.classList.add('profile-open');$('.profile-close').focus();celebrateSeriesWinner($('#driver-profile-content'),d,data.hydra_drivers,publicSeries,seriesRaces)}
function closeDriverProfile(){$('#driver-profile-overlay').hidden=true;document.body.classList.remove('profile-open')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-profile-id]');if(b){if(b.closest('#hydra-driver-directory')){window.location.href='pilota.html?id='+encodeURIComponent(b.dataset.profileId)}else{openDriverProfile(b.dataset.profileId)}return}if(e.target.closest('[data-close-profile]'))closeDriverProfile()});document.addEventListener('keydown',e=>{if(e.key==='Escape')closeDriverProfile()});
function hydraOvrRatings(){
 const drivers=data.hydra_drivers||[],raceList=championshipRaces().filter(x=>x.status==='official').sort((a,b)=>String(a.race_date||'').localeCompare(String(b.race_date||''))||Number(a.round_number)-Number(b.round_number)||Number(b.session_type==='sprint')-Number(a.session_type==='sprint'));
 const results=data.hydra_results||[],byId=new Map(drivers.map(d=>[String(d.id),d])),byName=new Map(),scores=new Map();
 const key=d=>String(d.gamertag||'').trim().toLocaleLowerCase('it');
 for(const d of drivers){const k=key(d);if(!k)continue;if(!byName.has(k))byName.set(k,[]);byName.get(k).push(d);const lk=k+'|'+d.league;if(!scores.has(lk))scores.set(lk,{elo:d.league==='A'?1600:1400,starts:0,finish:0,q:0,ren:0,cos:0,rac:0,streak:0})}
 const officialCount=new Map();for(const r of results){if(r.status==='dns'||!raceList.some(g=>String(g.id)===String(r.race_id)))continue;const d=byId.get(String(r.driver_id));if(!d)continue;const k=key(d)+'|'+d.league;officialCount.set(k,(officialCount.get(k)||0)+1)}
 const ratingEligible=d=>{const records=byName.get(key(d))||[];const otherPrimary=records.some(x=>x.league!==d.league&&x.team_id!=null);return !otherPrimary&&(officialCount.get(key(d)+'|'+d.league)||0)>=3};
 const clamp=(n,lo=1,hi=99)=>Math.max(lo,Math.min(hi,Math.round(n)));
 for(const race of raceList){
  const field=results.filter(r=>String(r.race_id)===String(race.id)).map(r=>({...r,driver:byId.get(String(r.driver_id))})).filter(r=>r.driver&&r.driver.league===race.league&&r.status!=='dns'&&r.driver.archived!==true);
  const starters=field.filter(r=>r.status==='classified'||r.status==='dnf'||r.status==='dsq');
  const size=starters.length;if(size<2)continue;
  const eligible=starters.filter(r=>ratingEligible(r.driver));
  const changes=new Map();
  for(const r of eligible){
   const s=scores.get(key(r.driver)+'|'+r.driver.league);if(!s)continue;
   const pos=Number(r.finishing_position),qual=Number(r.qualifying_position),finished=r.status==='classified'&&pos>0;
   const qScore=qual>0?1-(Math.min(qual,size)-1)/(size-1):.5;
   const fScore=finished?1-(Math.min(pos,size)-1)/(size-1):0;
   s.starts++;s.finish+=finished?1:0;s.q+=qScore;s.ren+=fScore;s.cos+=finished?fScore:0;s.rac+=finished?(qual>0?clamp(50+50*(qual-pos)/(size-1),0,100)/100:fScore):0;
   let delta=0,opponents=0;
   for(const other of eligible){if(other===r)continue;const os=scores.get(key(other.driver)+'|'+other.driver.league);if(!os)continue;
    const expected=1/(1+Math.pow(10,(os.elo-s.elo)/400));
    const otherFinished=other.status==='classified'&&Number(other.finishing_position)>0;
    const actual=finished&&otherFinished?(pos<Number(other.finishing_position)?1:pos===Number(other.finishing_position)?.5:0):finished?1:otherFinished?0:.5;
    delta+=actual-expected;opponents++;
   }
   const averageDelta=opponents?delta/opponents:0;const nextStreak=averageDelta>0?s.streak+1:0;const kFactor=averageDelta>0?(nextStreak>=4?25:nextStreak===3?24:nextStreak===2?22:20):20;
   changes.set(key(r.driver)+'|'+r.driver.league,{delta:kFactor*averageDelta,streak:nextStreak});
  }
  for(const [k,change] of changes){scores.get(k).elo+=change.delta;scores.get(k).streak=change.streak;}
 }
 const out=new Map();
 for(const [name,records] of byName){
  const played=[...new Set(records.filter(ratingEligible).map(d=>d.league))].map(l=>scores.get(name+'|'+l)).filter(s=>s&&s.starts);
  if(!played.length){out.set(name,null);continue}
  const primary=played.slice().sort((a,b)=>b.starts-a.starts)[0];
  const total=played.reduce((n,s)=>n+s.starts,0),sum=prop=>played.reduce((n,s)=>n+s[prop],0),avg=prop=>sum(prop)/total;
  const ratingA=records.some(d=>d.league==='A'&&ratingEligible(d)&&scores.get(name+'|A')?.starts);
  const leagueScore=ratingA?scores.get(name+'|A'):primary;
  const mapOvr=(elo,league)=>league==='A'?clamp((elo-700)/10,81,100):clamp(elo<=1400?70+(elo-1400)/10:70+(elo-1400)/6,60,80);const ovr=mapOvr(leagueScore.elo,ratingA?'A':'B');
  const scoreA=scores.get(name+'|A'),scoreB=scores.get(name+'|B');const ovrA=scoreA?.starts&&records.some(d=>d.league==='A'&&ratingEligible(d))?mapOvr(scoreA.elo,'A'):null;const ovrB=scoreB?.starts&&records.some(d=>d.league==='B'&&ratingEligible(d))?mapOvr(scoreB.elo,'B'):null;out.set(name,{ovr,ovrA,ovrB,elo:Math.round(leagueScore.elo),vel:clamp(1+98*avg('q')),ren:clamp(1+98*avg('ren')),cos:clamp(1+98*avg('cos')),rac:clamp(1+98*avg('rac')),aff:clamp(100*(sum('finish')+2)/(total+2.5)),races:total});
 }
 return out;
}
function renderDriverDirectory(){const target=$('#hydra-driver-directory');if(!target)return;const groups=new Map();for(const d of data.hydra_drivers||[]){if(d.archived)continue;const key=String(d.gamertag||'').trim().toLocaleLowerCase('it');if(!key)continue;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(d)}const sort=$('#hydra-driver-sort')?.value||'name';const ovrRatings=hydraOvrRatings();const selectedLeague=document.querySelector('[data-driver-league].selected')?.dataset.driverLeague||'all';const rows=[...groups.values()].map(all=>{const baseRating=ovrRatings.get(String(all[0].gamertag||'').trim().toLocaleLowerCase('it'));const primary=all.filter(x=>x.team_id!=null);const visible=primary.length?primary:all;const ds=selectedLeague==='all'?visible:visible.filter(x=>x.league===selectedLeague);if(!ds.length)return null;const d=ds.find(x=>x.team_id!=null)||ds[0];const num=ds.find(x=>x.race_number!=null)?.race_number;const leagues=[...new Set(ds.map(x=>x.league))].sort();const teamRecords=ds.map(x=>(data.hydra_teams||[]).find(t=>String(t.id)===String(x.team_id))).filter(Boolean);const teams=[...new Set(ds.map(x=>{const t=(data.hydra_teams||[]).find(t=>String(t.id)===String(x.team_id));return t?.name||'WILD'}))];return{d,num,leagues,teams,team:teamRecords[0],rating:(()=>{const base=ovrRatings.get(String(d.gamertag||'').trim().toLowerCase());return base?{...base,ovr:selectedLeague==='A'?base.ovrA:selectedLeague==='B'?base.ovrB:base.ovr}:null})()}}).filter(Boolean).sort((a,b)=>sort==='ovr'?(b.rating?.ovr??-1)-(a.rating?.ovr??-1)||a.d.gamertag.localeCompare(b.d.gamertag,'it'):sort==='number'?(a.num==null)-(b.num==null)||Number(a.num??999)-Number(b.num??999)||a.d.gamertag.localeCompare(b.d.gamertag,'it'):a.d.gamertag.localeCompare(b.d.gamertag,'it',{sensitivity:'base',numeric:true}));$('#hydra-driver-count').textContent=rows.length+' piloti attivi';target.innerHTML=rows.length?rows.map(x=>`<button type="button" class="hydra-directory-card" data-profile-id="${esc(x.d.id)}"><span class="hydra-directory-number">${x.num==null?'—':esc(x.num)}</span>${hydraTeamMark(x.team)}<span class="hydra-directory-info"><strong>${esc(x.d.gamertag)}</strong><small>${esc(x.teams.join(' · '))} · ${x.leagues.map(l=>'Lega '+esc(l)).join(' / ')}</small></span><span class="hydra-directory-ovr"><small>OVR</small><strong>${x.rating?.ovr??"—"}</strong></span><span class="hydra-directory-arrow">›</span></button>`).join(''):'<p class="empty">Nessun pilota attivo.</p>'}
const driverSortControl=$('#hydra-driver-sort');
const driverLeagueButtons=document.querySelectorAll('[data-driver-league]');
const driverDirectoryKey='hydra-driver-directory-preferences';

function selectDriverLeague(league){
 driverLeagueButtons.forEach(button=>{
  const selected=button.dataset.driverLeague===league;
  button.classList.toggle('selected',selected);
  button.setAttribute('aria-pressed',String(selected));
 });
}

try{
 const preferences=JSON.parse(sessionStorage.getItem(driverDirectoryKey));
 if(preferences){
  if([...driverSortControl.options].some(option=>option.value===preferences.sort)){
   driverSortControl.value=preferences.sort;
  }
  if([...driverLeagueButtons].some(button=>button.dataset.driverLeague===preferences.league)){
   selectDriverLeague(preferences.league);
  }
 }
}catch{}

function updateDriverDirectory(){
 try{
  const league=document.querySelector('[data-driver-league].selected')?.dataset.driverLeague;
  sessionStorage.setItem(driverDirectoryKey,JSON.stringify({sort:driverSortControl.value,league}));
 }catch{}
 renderDriverDirectory();
}

driverSortControl.addEventListener('change',updateDriverDirectory);
driverLeagueButtons.forEach(button=>button.addEventListener('click',()=>{
 selectDriverLeague(button.dataset.driverLeague);
 updateDriverDirectory();
}));
function render(){showStandingsTab();renderDriverDirectory();const drivers=data.hydra_drivers||[],teams=data.hydra_teams||[],races=data.hydra_races||[],results=data.hydra_results||[];if($('#stat-drivers')) $('#stat-drivers').textContent=drivers.length;if($('#stat-teams')) $('#stat-teams').textContent=teams.length;if($('#stat-races')) $('#stat-races').textContent=races.length;
const official=results.filter(r=>races.some(g=>g.id===r.race_id&&g.status==='official'));
const driverById=new Map(drivers.map(d=>[String(d.id),d]));
const leaguePoints=new Map(),combinedPoints=new Map();
for(const r of official){const d=driverById.get(String(r.driver_id));if(!d)continue;const points=Number(r.points)||0;const race=races.find(g=>g.id===r.race_id);const teamId=r.team_id??d.team_id;if(!teamId||!race)continue;const key=`${race.league}:${teamId}`;leaguePoints.set(key,(leaguePoints.get(key)||0)+points);combinedPoints.set(String(teamId),(combinedPoints.get(String(teamId))||0)+points)}
const standings=drivers.filter(d=>!d.archived&&d.league===league).map(d=>({...d,points:official.filter(r=>String(r.driver_id)===String(d.id)).reduce((sum,r)=>sum+(Number(r.points)||0),0)})).sort((a,b)=>b.points-a.points||a.gamertag.localeCompare(b.gamertag,'it'));
$('#standings-league-drivers').textContent=`Lega ${league}`;
$('#standings-league-teams').textContent=`Lega ${league}`;
$('#standings-table').innerHTML=hydraStandingsTable(standings.map((d,i)=>({rank:i+1,driver:d,team:teams.find(t=>String(t.id)===String(d.team_id))})),true);
const sortTeams=arr=>arr.sort((a,b)=>b.points-a.points||a.name.localeCompare(b.name,'it'));
const constructorsLeague=sortTeams(teams.map(t=>({...t,points:leaguePoints.get(`${league}:${t.id}`)||0})));
$('#constructors-league-table').innerHTML=hydraStandingsTable(constructorsLeague.map((t,i)=>({rank:i+1,team:t})),false);
const constructorsCombined=sortTeams(teams.map(t=>({...t,points:combinedPoints.get(String(t.id))||0})));
$('#constructors-table').innerHTML=hydraStandingsTable(constructorsCombined.map((t,i)=>({rank:i+1,team:t})),false);
const teamPu=data.hydra_team_power_units||[];
$('#team-cards').innerHTML=teams.length?teams.map(t=>{const td=drivers.filter(d=>!d.archived&&d.team_id===t.id),tp=drivers.find(d=>d.id===t.team_principal_driver_id),slots=teamPu.filter(x=>x.team_id===t.id),slot=n=>slots.find(x=>Number(x.slot)===n),total=slots.length===4?slots.reduce((sum,x)=>sum+Number(x.remaining||0),0):'—';return `<article class="team-roster-card" style="--team-accent:${hydraTeamColor(t.name)}"><div class="team-logo"><img src="${hydraTeamLogo(t.name)}" alt="Logo ${esc(t.name)}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='block'"><span style="display:none">${esc(t.name.split(' ').filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase())}</span></div><div class="eyebrow">SCUDERIA · ${td.length} TITOLARI</div><h3>${esc(t.name)}</h3>${honourBadges(honoursFor(t,true))}<p class="team-tp">TEAM PRINCIPAL: <strong>${esc(t.team_principal_name||tp?.gamertag||'Da assegnare')}</strong></p><div class="hydra-team-finances"><div><small>SALDO COIN</small><strong>${esc(t.coin_balance??'—')}</strong></div><div><small>PU DISPONIBILI</small><strong>${esc(total)}</strong></div></div><div class="hydra-team-pu-slots">${[1,2,3,4].map(n=>`<span class="hydra-pu-slot"><span class="hydra-pu-label">PU ${n}</span><span class="hydra-pu-value"><i class="resource-pu-dot ${slot(n)?(Number(slot(n).remaining)===Number(slot(n).total)?'is-full':Number(slot(n).remaining)>0&&Number(slot(n).remaining)<Number(slot(n).total)?'is-partial':Number(slot(n).remaining)===0?'is-empty':'is-unknown'):'is-unknown'}" aria-hidden="true"></i> <b>${slot(n)?esc(slot(n).remaining)+'/'+esc(slot(n).total):'—'}${Number(slot(n)?.total)>2?' <span style="display:inline-block;font-size:2em;line-height:1;vertical-align:middle" role="img" aria-label="Capacità Power Unit superiore a 2" title="Capacità Power Unit superiore a 2">⚠️</span>':''}</b></span></span>`).join('')}</div><div class="roster-leagues">${['A','B'].map(l=>`<div><strong>LEGA ${l}</strong>${td.filter(d=>d.league===l).map(d=>{
 const medals=honourSummary(honoursFor(d));
 return `<button type="button" data-profile-id="${esc(d.id)}" class="hydra-roster-pilot">${esc(d.gamertag)}${medals?` <span>${medals}</span>`:''}</button>`;
}).join('')||'<span>Posto libero</span>'}</div>`).join('')}</div>${['A','B'].some(l=>td.filter(d=>d.league===l).length>2)?'<p class="roster-warning">⚠ Roster da verificare: oltre due titolari per lega</p>':''}</article>`}).join(''):'<p class="empty">Nessuna scuderia ancora inserita.</p>';for(const l of ['A','B']){const wild=drivers.filter(d=>!d.archived&&d.team_id==null&&d.league===l).sort((x,y)=>x.gamertag.localeCompare(y.gamertag,'it'));$('#wild-count-'+l.toLowerCase()).textContent=`${wild.length} piloti`;$('#wild-list-'+l.toLowerCase()).innerHTML=wild.map(d=>`<button type="button" class="wild-driver" data-profile-id="${esc(d.id)}"><span class="wild-avatar">${esc(d.gamertag.slice(0,2).toUpperCase())}</span><span><strong>${esc(d.gamertag)}</strong><small>WILD · Lega ${l}</small></span><span class="wild-arrow">↗</span></button>`).join('')||'<p class="empty">Nessun pilota WILD in questa lega.</p>';}
renderCalendar(races,results);
const sel=$('#race-select'),prev=sel.value;sel.innerHTML='<option value="">Seleziona una gara</option>'+races.map(r=>`<option value="${r.id}">${esc(`R${r.round_number} · ${r.circuit} · Lega ${r.league}`)}</option>`).join('');sel.value=races.some(r=>String(r.id)===prev)?prev:'';renderResults();

}

let calendarSelectedRound=null;
function calendarDate(raw){
 if(!raw)return 'Data da definire';
 const dt=new Date(String(raw).slice(0,10)+'T12:00:00');
 return Number.isNaN(dt.getTime())?'Data da definire':dt.toLocaleDateString('it-IT',{day:'2-digit',month:'short',year:'numeric'});
}
function calendarAwaitingResults(r,today){
 return r?.status==='scheduled'&&Boolean(r.race_date)&&String(r.race_date).slice(0,10)<today;
}
function calendarStatus(r,today){
 if(calendarAwaitingResults(r,today))return 'IN ATTESA DEI RISULTATI';
 return r?.status==='official'?'CONCLUSA':r?.status==='provisional'?'PROVVISORIA':r?.status==='scheduled'?'IN PROGRAMMA':'DA DEFINIRE';
}
const circuitCatalog=[
 ["Melbourne", "🇦🇺", "australia|melbourne|albert park", "Albert Park & Australia Grand Prix Circuit.jpg"],
 ["Jeddah", "🇸🇦", "arabia saudita|jeddah", "Jeddah Corniche Circuit viewed from above.png"],
 ["Silverstone", "🇬🇧", "silverstone|gran bretagna|regno unito", "Silverstone Circuit (14624952224).jpg"],
 ["Spa-Francorchamps", "🇧🇪", "spa|belgio", "Circuit de Spa-Francorchamps, April 22, 2018 SkySat (cropped).jpg"],
 ["Zandvoort", "🇳🇱", "zandvoort|olanda|paesi bassi", "Circuit Park Zandvoort aerial photo.jpg"],
 ["Barcellona", "🇪🇸", "barcellona|barcelona|spagna|catalunya", "Circuit de Barcelona-Catalunya, April 19, 2018 SkySat (cropped).jpg"],
 ["Singapore", "🇸🇬", "singapore|marina bay", "Marina Bay Street Circuit, May 8, 2018 SkySat (cropped).jpg"],
 ["Austin", "🇺🇸", "austin|americas|cota", "Circuit of the Americas, April 22, 2018 SkySat (cropped2).jpg"],
 ["Las Vegas", "🇺🇸", "las vegas", "Las Vegas Strip at night 2023.jpg"],
 ["Imola", "🇮🇹", "imola|emilia romagna", "Autodromo aerea poster.jpg"],
 ["Abu Dhabi", "🇦🇪", "abu dhabi|yas marina", "Yas Marina Circuit, October 12, 2018 SkySat (cropped).jpg"],
 ["Interlagos", "🇧🇷", "interlagos|brasile|sao paulo", "Vista aérea del Autódromo José Carlos Pace 01.jpg"],
 ["Montréal", "🇨🇦", "montreal|canada|gilles villeneuve", "Circuit Gilles-Villeneuve, May 29, 2018 SkySat (cropped).jpg"],
 ["Suzuka", "🇯🇵", "suzuka|giappone", "Suzuka International Racing Course, July 10, 2018 SkySat (cropped).jpg"],
 ["Spielberg", "🇦🇹", "spielberg|austria|red bull ring", "Luftaufnahme (c)Red Bull Ring.jpg"],
 ["Shanghai", "🇨🇳", "shanghai|cina|china", "Shanghai International Circuit, April 7, 2018 SkySat (rotated).jpg"],
 ["Bahrain", "🇧🇭", "bahrain|sakhir", "Bahrain International Circuit, November 2, 2017 SkySat (cropped).jpg"],
 ["Miami", "🇺🇸", "miami", "Autódromo Internacional de Miami.jpg"],
 ["Monaco", "🇲🇨", "monaco|monte carlo", "Circuit de Monaco, April 1, 2018 SkySat (cropped).jpg"],
 ["Hungaroring", "🇭🇺", "hungaroring|ungheria|budapest", "Hungaroring, April 28, 2018 SkySat (cropped).jpg"],
 ["Monza", "🇮🇹", "monza", "Monza aerial photo.jpg"],
 ["Baku", "🇦🇿", "baku|azerbaigian|azerbaijan", "Baku Street Circuit.jpg"],
 ["Città del Messico", "🇲🇽", "citta del messico|mexico city|messico|mexico|hermanos rodriguez", "Vista aérea del Autódromo Hermanos Rodríguez 03.jpg"],
 ["Lusail", "🇶🇦", "lusail|losail|qatar", "Grand Stand.JPG"],
 ["Madrid", "🇪🇸", "madrid|madring", "Trazado Circuito Madring.jpg"],
 ["Mystery GP", "❔", "mystery|sorpresa", null]
].map(([name,flag,aliases,file])=>({
 name,flag,aliases:aliases.split('|'),
 image:file?'https://commons.wikimedia.org/wiki/Special:FilePath/'+encodeURIComponent(file)+'?width=960':'mystery.svg',
 source:file?'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(file.replaceAll(' ','_')):''
}));
const reverseCircuits=circuitCatalog.filter(circuit=>['Spielberg','Silverstone','Zandvoort'].includes(circuit.name))
 .map(circuit=>({...circuit,name:circuit.name+' (Reverse)'}));
function circuitInfo(name){
 const normalized=' '+String(name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()+' ';
 const reverse=/ (reverse|inverso|inversa|invertito|invertita) /.test(normalized);
 const matches=circuit=>circuit.aliases.some(alias=>normalized.includes(' '+alias+' '));
 if(reverse)return reverseCircuits.find(matches);
 return circuitCatalog.find(circuit=>normalized.trim()===circuit.aliases[0])
  ||circuitCatalog.find(circuit=>matches(circuit)&&circuit.name==='Madrid')
  ||circuitCatalog.find(matches);
}
function circuitImage(name){return circuitInfo(name)?.image||'mystery.svg'}
const circuitCountries=new Intl.DisplayNames(['it'],{type:'region'});
function circuitCountryCode(flag){
 const letters=[...(flag||'')].map(symbol=>symbol.codePointAt(0)-0x1f1e6);
 return letters.length===2&&letters.every(letter=>letter>=0&&letter<=25)
  ?String.fromCharCode(...letters.map(letter=>65+letter)):'';
}
function calendarFlagImages(circuits){
 return [...new Set(circuits.map(circuit=>circuit?.flag||'🏁'))].map(flag=>{
  const code=circuitCountryCode(flag);
  return code?`<img src="assets/flags/${code.toLowerCase()}.svg" width="24" height="18" alt="${esc(circuitCountries.of(code))}">`
   :`<span aria-hidden="true">${flag}</span>`;
 }).join(' ');
}
async function renderCalendarPreviews(){
 const root=$('#calendar-previews');
 try{
  const drafts=await request('/rest/v1/rpc/hydra_calendar_previews').catch(error=>{
   console.warn('Bozze del calendario non disponibili',error);
   return [];
  });
  const extra=publicSeries.filter(item=>!item.original_championship);
  const rows=[...drafts.map(race=>({...race,status:'scheduled'})),...seriesRaces.flatMap(race=>{
   const series=extra.find(item=>String(item.id)===String(race.series_id));
   return series&&race.session_type!=='sprint'?[{...race,series_name:series.name}]:[];
  })];
  const menu=$('#calendar-series-switch');
  const active=$('#calendar-current-series');
  if(!rows.length){
   root.hidden=true;
   menu.hidden=true;
   active.hidden=false;
   return;
  }
  const original=publicSeries.find(item=>item.original_championship);
  const groups=new Map();
  for(const race of rows){
   if(!groups.has(race.series_name))groups.set(race.series_name,[]);
   groups.get(race.series_name).push(race);
  }
  const names=[...groups.keys()];
  const seriesByName=name=>extra.find(item=>item.name===name);
  const previous=menu.querySelector('[aria-pressed="true"]')?.dataset.seriesName;
  const featured=featuredActiveSeries();
  const featuredKey=String(featured?.id??'');
  const sameFeatured=menu.dataset.featuredSeries===featuredKey;
  menu.dataset.featuredSeries=featuredKey;
  root.innerHTML=[...groups].map(([name,races],index)=>{
   const byRound=new Map();
   for(const race of races){
    if(!byRound.has(race.round_number))byRound.set(race.round_number,[]);
    byRound.get(race.round_number).push(race);
   }
   const cards=[...byRound].sort(([a],[b])=>a-b).map(([number,entries])=>{
    const sessions=entries.sort((a,b)=>a.league.localeCompare(b.league)).map(race=>{
     const sprint=race.id&&seriesRaces.find(item=>item.session_type==='sprint'&&String(item.series_id)===String(race.series_id)&&item.round_number===race.round_number&&item.league===race.league);
     return {race,sprint,league:race.league==='U'?'Griglia unica':`Lega ${race.league}`,
      attendance:race.id&&race.status==='scheduled'&&seriesByName(name)?.status==='active'};
    });
    const combined=sessions.length>1;
    const attendanceRaces=sessions.filter(session=>session.attendance).map(session=>session.race);
    const hasResults=sessions.some(({race,sprint})=>race.status==='official'||sprint?.status==='official');
    const wholeCard=hasResults||attendanceRaces.length>0;
    const tag=wholeCard?'button':'article';
    const resultIds=sessions.flatMap(({race,sprint})=>[sprint,race]).filter(race=>race?.status==='official').map(race=>race.id);
    const cardAttrs=hasResults?`type="button" data-series-report="${esc(resultIds.join(','))}"`:
     attendanceRaces.length?`type="button" data-series-attendance="${esc(attendanceRaces.map(race=>race.id).join(','))}"`:'';
    const round=String(number).padStart(2,'0');
    const trackLabel=race=>{
     const circuit=circuitInfo(race.circuit);
     return circuit?circuitCountryLabel(circuit):race.circuit;
    };
    const names=[...new Set(entries.map(trackLabel))];
    const flags=calendarFlagImages(entries.map(race=>circuitInfo(race.circuit)));
    const pictures=[...new Set(entries.map(race=>circuitImage(race.circuit)))];
    const status=entries.every(race=>race.status==='official')?'CONCLUSO':entries.some(race=>race.status==='scheduled')?'IN PROGRAMMA':'IN ATTESA DEI RISULTATI';
    const leagues=sessions.map(({race,league})=>`<div class="calendar-league"><span class="calendar-league-name">${esc(league)}${names.length>1?` · ${esc(trackLabel(race))}`:''}</span><span class="calendar-league-date">${esc(calendarDate(race.race_date))}</span>${combined&&race.sprint_enabled||race.full_distance?`<span class="calendar-league-status">${[combined&&race.sprint_enabled?'SPRINT':'',race.full_distance?'GARA AL 100%':''].filter(Boolean).join(' · ')}</span>`:''}</div>`).join('');
    const cardFoot=hasResults?'Dettagli e risultati':attendanceRaces.length?
     (attendanceRaces.some(race=>!deadlinePassed(race))?'Conferma presenza':'Consulta presenze'):'';
    return `${hasResults&&attendanceRaces.length?'<div>':''}<${tag} class="calendar-card" ${cardAttrs}>
     <div class="calendar-card-top"><span><span class="calendar-country-flag">${flags}</span> ROUND ${esc(round)}<span class="calendar-mobile-track"> – ${esc(names.join(' / '))}</span></span><span class="calendar-card-badge">${status}</span></div>
     <div class="calendar-card-art" aria-hidden="true"><div class="calendar-circuit-images">${pictures.map(src=>`<img src="${src}" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='mystery.svg'">`).join('')}</div><span class="calendar-art-number">${esc(round)}</span></div>
     <div class="calendar-card-main"><h3>${esc(names.join(' / '))}</h3><p>${entries.some(race=>race.sprint_enabled)?'WEEKEND SPRINT':'HYDRA GRAND PRIX'}</p></div>
     <div class="calendar-leagues">${leagues}</div>${cardFoot?`<div class="calendar-card-foot">${cardFoot} <span aria-hidden="true">↗</span></div>`:''}</${tag}>
     ${hasResults&&attendanceRaces.length?`<button type="button" class="calendar-card-foot" data-series-attendance="${esc(attendanceRaces.map(race=>race.id).join(','))}">Presenze</button></div>`:''}`;
   });
   return `<section class="series-calendar-preview" data-preview-index="${index}" style="--calendar-columns:${calendarColumns(seriesByName(name)?.calendar_columns??races[0]?.calendar_columns)}" hidden>
    <h3>${esc(name)}</h3><p class="muted">${seriesByName(name)?.status==='archived'?'Serie archiviata':seriesByName(name)?'Calendario ufficiale':'Calendario in anteprima'} · ${cards.length} round</p>
    <div class="calendar-grid">${cards.join('')}</div>
   </section>`;
  }).join('');
  const choices=[original?.name||'Stagione 1',...names].map((name,index)=>`<button type="button" data-calendar-preview="${index-1}" data-series-name="${esc(name)}" aria-pressed="false">${esc(name)}${(index===0?original:seriesByName(name))?.status==='archived'?' · Archivio':''}</button>`).join('');
  menu.innerHTML=choices;
  const buttons=[...menu.querySelectorAll('button')];
  const panels=[...root.querySelectorAll('[data-preview-index]')];
  function select(index){
   const viewingPreview=index>=0;
   $('#calendar-close')?.click();
   active.hidden=viewingPreview;
   root.hidden=!viewingPreview;
   panels.forEach((panel,i)=>{panel.hidden=i!==index;});
   buttons.forEach(button=>{
    const selected=Number(button.dataset.calendarPreview)===index;
    button.classList.toggle('selected',selected);
    button.setAttribute('aria-pressed',String(selected));
   });
  }
  buttons.forEach(button=>button.onclick=()=>select(Number(button.dataset.calendarPreview)));
  const previousIndex=previous===(original?.name||'Stagione 1')?-1:names.indexOf(previous);
  const previousAvailable=previous===(original?.name||'Stagione 1')||previousIndex>=0;
  const featuredIndex=featured?.original_championship?-1:names.indexOf(featured?.name);
  select(sameFeatured&&previousAvailable?previousIndex:featuredIndex);
  root.querySelectorAll('[data-series-report]').forEach(button=>button.onclick=()=>{
   const ids=button.dataset.seriesReport.split(',');
   const races=ids.map(id=>seriesRaces.find(race=>String(race.id)===id)).filter(Boolean);
   if(!races.length)return;
   const sessions=races.map(race=>({
    race,label:(race.league==='U'?'Griglia unica':`Lega ${race.league}`)+
     (race.session_type==='sprint'?' · Sprint':races.some(item=>item.session_type==='sprint')?' · Gara':'')
   }));
   const results=races.flatMap(race=>raceEditorResults(race));
   const title=[...new Set(races.map(race=>race.circuit))].join(' / ');
   showCalendarRaceReport(sessions,results,races[0].round_number,title,'',()=>{hideCalendarRaceReport();button.focus();});
   $('#calendar-detail').scrollIntoView({behavior:'smooth',block:'nearest'});
  });
  root.querySelectorAll('[data-series-attendance]').forEach(button=>button.onclick=()=>{
   const ids=button.dataset.seriesAttendance.split(',');
   const races=seriesRaces.filter(race=>ids.includes(String(race.id)));
   if(races.length)openCalendarAttendanceModal(races[0].round_number,races);
  });
  menu.hidden=false;
 }catch(error){console.warn('Anteprima serie non disponibile',error);}
}
function circuitCountryLabel(circuit, uppercase=false){
 const code=circuitCountryCode(circuit.flag);
 if(!code)return circuit.name;
 const country=circuitCountries.of(code);
 return `${uppercase?country.toLocaleUpperCase('it'):country} – ${circuit.name}`;
}
function circuitEditorFields(saved){
 const known=circuitInfo(saved);
 return `<label class="field">Circuito<select id="admin-circuit-choice" required>
  <option value="">Scegli un circuito</option>
  ${[...circuitCatalog,...reverseCircuits].sort((a,b)=>circuitCountryLabel(a,true).localeCompare(circuitCountryLabel(b,true),'it')).map(circuit=>`<option value="${esc(circuit.name)}" ${known===circuit?'selected':''}>${esc(circuitCountryLabel(circuit,true))}</option>`).join('')}
  <option value="custom" ${saved&&!known?'selected':''}>Altro circuito</option>
 </select></label>
 <div id="admin-circuit-custom" hidden><label class="field">Nome del circuito
  <input name="circuit" value="${esc(saved)}">
 </label></div>
 <div id="admin-circuit-preview" hidden><img alt="Anteprima circuito"><a target="_blank" rel="noopener noreferrer">Fonte e attribuzione</a></div>`;
}
function bindCircuitEditor(saved){
 const choice=$('#admin-circuit-choice');
 const custom=$('#admin-circuit-custom');
 const input=custom.querySelector('input');
 const known=circuitInfo(saved);
 let customName=known?'':saved;
 const sync=()=>{
  const isCustom=choice.value==='custom';
  custom.hidden=!isCustom;
  input.required=isCustom;
  input.value=isCustom?customName:known?.name===choice.value?saved:choice.value;
  updateCircuitPreview(input);
 };
 choice.addEventListener('change',()=>{
  sync();
  if(!custom.hidden)input.focus();
 });
 input.addEventListener('input',()=>{
  customName=input.value;
  updateCircuitPreview(input);
 });
 sync();
}
function updateCircuitPreview(input){
 const preview=$('#admin-circuit-preview');
 const circuit=circuitInfo(input.value);
 preview.hidden=!input.value.trim();
 const image=preview.querySelector('img');
 if(image.getAttribute('src')!==circuitImage(input.value)){
  image.onerror=()=>{image.onerror=null;image.src='mystery.svg';};
  image.src=circuitImage(input.value);
 }
 const source=preview.querySelector('a');
 source.hidden=!circuit?.source;
 if(circuit?.source)source.href=circuit.source;
}
async function loadCalendarRaceTimes(panel){
 const raceId=encodeURIComponent(panel.dataset.calendarTimesRace);
 const fields=panel.querySelectorAll('[data-calendar-time-driver]');
 if(!fields.length)return;
 try{
  const times=await request('/rest/v1/hydra_result_times?select=driver_id,time_display&race_id=eq.'+raceId);
  if(!panel.isConnected)return;
  const byDriver=new Map(times.map(t=>[String(t.driver_id),t.time_display?.trim()]));
  const cells=panel.querySelectorAll('[data-calendar-time-cell]');
  let hasTableTime=false;
  cells.forEach(cell=>{
   const time=byDriver.get(cell.dataset.calendarTimeCell);
   if(!time)return;
   cell.textContent=time;
   hasTableTime=true;
  });
  if(hasTableTime){
   panel.querySelector('[data-calendar-time-heading]').hidden=false;
   cells.forEach(cell=>{cell.hidden=false;});
  }
  fields.forEach(field=>{
   const time=byDriver.get(field.dataset.calendarTimeDriver);
   if(!time)return;
   field.querySelector('dd').textContent=time;
   field.hidden=false;
  });
 }catch(error){
  console.warn('Tempi ufficiali del riepilogo non disponibili',error);
 }
}

function calendarColumns(value){
 const columns=Number(value);
 return [2,3,4,5].includes(columns)?columns:3;
}
function renderCalendar(races,results){
 const original=publicSeries.find(series=>series.original_championship);
 $('#calendar-current-series').style.setProperty('--calendar-columns',calendarColumns(original?.calendar_columns));
 const byRound=new Map();
 for(const r of races){
  const n=Number(r.round_number);
  if(!byRound.has(n))byRound.set(n,[]);
  byRound.get(n).push(r);
 }
 const rounds=[...byRound.keys()].sort((a,b)=>a-b);
 const nowParts=new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
 const part=t=>nowParts.find(p=>p.type===t)?.value;
 const today=part('year')+'-'+part('month')+'-'+part('day');
 const next=rounds.find(n=>byRound.get(n).some(r=>r.race_date&&String(r.race_date).slice(0,10)>=today&&r.status!=='official'))??null;
 const completed=rounds.filter(n=>byRound.get(n).every(r=>r.status==='official')).length;
 $('#calendar-summary').textContent=`${rounds.length} ROUND · ${completed} CONCLUSI`;
 const circuitNames=rr=>[...new Set(rr.map(r=>r.circuit).filter(Boolean))];
 const circuitFor=rr=>circuitNames(rr).join(' / ')||'Circuito da definire';
 $('#calendar-table').innerHTML=rounds.map(n=>{
  const rr=byRound.get(n),done=rr.every(r=>r.status==='official'),isNext=n===next;
  const names=circuitNames(rr);
  const pictures=[...new Set((names.length?names:['']).map(circuitImage))];
  const circuits=names.map(circuitInfo);
  const flags=calendarFlagImages(circuits);
  const mobileTitle=names.map((name,index)=>circuits[index]?.name||name).join(' / ');
  const hasScheduledRace=rr.some(r=>r.status==='scheduled'&&!calendarAwaitingResults(r,today));
  const badge=done?'CONCLUSO':isNext?'PROSSIMO ROUND':!hasScheduledRace&&rr.some(r=>calendarAwaitingResults(r,today))?'IN ATTESA DEI RISULTATI':'IN PROGRAMMA';
  const leagues=['A','B'].map(l=>{
   const r=rr.find(x=>x.league===l);
   return `<div class="calendar-league"><span class="calendar-league-name">LEGA ${l}${r&&names.length>1?` · ${esc(circuitInfo(r.circuit)?.name||r.circuit)}`:''}</span><span class="calendar-league-date">${r?esc(calendarDate(r.race_date)):'Non programmata'}</span><span class="calendar-league-status ${r?.status==='official'?'is-done':''}">${esc(calendarStatus(r,today))}${r?.full_distance?' · GARA AL 100%':''}</span></div>`;
  }).join('');
  return `<button type="button" class="calendar-card ${isNext?'calendar-card-next':''} ${done?'calendar-card-done':''} ${calendarSelectedRound===n?'calendar-card-active':''}" data-calendar-round="${n}" aria-expanded="${calendarSelectedRound===n?'true':'false'}">
    <div class="calendar-card-top"><span><span class="calendar-country-flag">${flags||'🏁'}</span> ROUND ${String(n).padStart(2,'0')}<span class="calendar-mobile-track"> – ${esc(mobileTitle||circuitFor(rr))}</span></span><span class="calendar-card-badge">${badge}</span></div>
    <div class="calendar-card-art" aria-hidden="true"><div class="calendar-circuit-images">${pictures.map(src=>`<img src="${src}" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='mystery.svg'">`).join('')}</div><span class="calendar-art-number">${String(n).padStart(2,'0')}</span></div>
    <div class="calendar-card-main"><h3>${esc(circuitFor(rr))}</h3><p>HYDRA GRAND PRIX</p></div>
    <div class="calendar-leagues">${leagues}</div><div class="calendar-card-foot">${hasScheduledRace?'CONFERMA PRESENZA':'DETTAGLI E RISULTATI'} <span>↗</span></div></button>`;
 }).join('')||'<p class="empty">Nessun Gran Premio ancora inserito.</p>';
 document.querySelectorAll('[data-calendar-round]').forEach(b=>b.onclick=()=>{
  const n=Number(b.dataset.calendarRound);
  const roundRaces=byRound.get(n)||[];
  if(roundRaces.some(r=>r.status==='scheduled'&&!calendarAwaitingResults(r,today))){openCalendarAttendanceModal(n);return;}
  calendarSelectedRound=calendarSelectedRound===n?null:n;
  renderCalendar(races,results);
  if(calendarSelectedRound!==null)$('#calendar-detail').scrollIntoView({behavior:'smooth',block:'nearest'});
 });
 if(calendarSelectedRound===null||!byRound.has(calendarSelectedRound)){hideCalendarRaceReport();return;}
 const rr=byRound.get(calendarSelectedRound);
 const sessions=['A','B'].map(league=>({race:rr.find(race=>race.league===league),label:`LEGA ${league}`}));
 showCalendarRaceReport(sessions,results,calendarSelectedRound,circuitFor(rr),today,()=>{
  calendarSelectedRound=null;
  renderCalendar(races,results);
 });
}

function hideCalendarRaceReport(){
 const detail=$('#calendar-detail');
 document.body.classList.remove('calendar-report-open');
 detail.hidden=true;
 detail.replaceChildren();
}

function showCalendarRaceReport(sessions,results,round,title,today,onClose){
 const detail=$('#calendar-detail');
 detail.hidden=false;
 const driversById=new Map((data.hydra_drivers||[]).map(d=>[String(d.id),d]));
 const teamsById=new Map((data.hydra_teams||[]).map(t=>[String(t.id),t]));
 const panels=sessions.map(({race:r,label})=>{
  if(!r)return `<article class="calendar-result-panel"><h4>${esc(label)}</h4><p class="muted">Gara non ancora inserita.</p></article>`;
  const rows=results.filter(x=>String(x.race_id)===String(r.id))
   .sort((a,b)=>(a.finishing_position??999)-(b.finishing_position??999)
    ||String(driversById.get(String(a.driver_id))?.gamertag||'').localeCompare(String(driversById.get(String(b.driver_id))?.gamertag||''),'it'));
  if(r.status==='scheduled'&&!calendarAwaitingResults(r,today))return calendarAttendancePanel(r);
  const body=r.status==='official'&&rows.length
   ?`<div class="calendar-results-scroll"><table><thead><tr><th>POS</th><th>PILOTA</th><th>SCUDERIA</th><th>Q</th><th hidden data-calendar-time-heading scope="col">Tempo / distacco</th><th>PEN. SEC</th><th>PEN. COIN</th><th>PT</th></tr></thead><tbody>${rows.map(x=>{
    const d=driversById.get(String(x.driver_id)),t=teamsById.get(String(x.team_id??(r.league==='U'?null:d?.team_id)));
    return `<tr><td>${esc(x.finishing_position??'—')}${x.status==='dnf'?' <small>RIT</small>':''}</td><td>${esc(d?.gamertag||'—')}${x.fastest_lap?calendarFastLapIcon:''}</td><td data-team-name="${esc(t?.name||'—')}">${calendarTeamLabel(t)}</td><td>${esc(x.qualifying_position??'—')}</td><td hidden data-calendar-time-cell="${x.status==='classified'?esc(x.driver_id):''}">—</td><td>${esc(x.penalty_seconds??'—')}</td><td>${esc(x.penalty_coin??'—')}</td><td>${esc(x.points??0)}</td></tr>`;
   }).join('')}</tbody></table></div><div class="calendar-mobile-results">${rows.map(x=>{const d=driversById.get(String(x.driver_id)),t=teamsById.get(String(x.team_id??(r.league==='U'?null:d?.team_id)));return `<div class="calendar-mobile-result"><span class="calendar-mobile-pos">${esc(x.finishing_position??'—')}</span><div class="calendar-mobile-driver"${t?` style="--team-accent:${hydraTeamColor(t.name)}"`:''}><strong>${esc(d?.gamertag||'—')}${x.fastest_lap?calendarFastLapIcon:''}</strong>${calendarTeamLabel(t)}</div><div class="calendar-mobile-pts"><strong>${esc(x.points??0)}</strong><small>PT</small></div><details class="calendar-mobile-extra"><summary>Dettagli gara</summary><dl class="calendar-mobile-metrics">
    ${x.status==='classified'? `<div hidden data-calendar-time-driver="${esc(x.driver_id)}"><dt>${Number(x.finishing_position)===1?'Tempo totale':'Distacco dal primo'}</dt><dd></dd></div>`:''}
    <div><dt>Pos. in qualifica</dt><dd>${esc(x.qualifying_position??'—')}</dd></div>
    ${Number(x.penalty_seconds)?`<div><dt>Penalità tempo</dt><dd>${esc(x.penalty_seconds)} s</dd></div>`:''}
    ${Number(x.penalty_coin)?`<div><dt>Penalità COIN</dt><dd>${esc(x.penalty_coin)}</dd></div>`:''}
   </dl>${x.status==='dnf'?'<p class="calendar-mobile-retired">Ritirato</p>':''}</details></div>`}).join('')}</div>`
   :`<p class="calendar-no-results">${r.status==='official'?'Risultati non disponibili.':'Risultati disponibili dopo l’ufficializzazione della gara.'}</p>`;
  return `<article class="calendar-result-panel"${r.status==='official'&&rows.length?` data-calendar-times-race="${esc(r.id)}"`:''}><div class="calendar-result-head"><h4>${esc(label)}</h4><span>${esc(calendarDate(r.race_date))}</span></div><p class="calendar-result-state">${esc(calendarStatus(r,today))}</p>${body}</article>`;
 }).join('');
 const tabs=sessions.length>1?`<div class="calendar-league-tabs" role="tablist" aria-label="Seleziona sessione">${sessions.map(({label},index)=>`<button type="button" data-calendar-result-league="${index}" aria-selected="false">${esc(label)}</button>`).join('')}</div>`:'';
 detail.innerHTML=`<div class="calendar-detail-title"><div><span class="calendar-kicker">RACE REPORT · ROUND ${String(round).padStart(2,'0')}</span><h3>${esc(title)}</h3></div><button type="button" id="calendar-close" aria-label="Chiudi dettagli">✕</button></div>${tabs}<div class="calendar-results-grid">${panels}</div>`;
 detail.querySelectorAll('[data-calendar-times-race]').forEach(loadCalendarRaceTimes);
 const tabButtons=[...detail.querySelectorAll('[data-calendar-result-league]')];
 const setResultSession=index=>{
  tabButtons.forEach((button,i)=>{button.classList.toggle('selected',i===index);button.setAttribute('aria-selected',String(i===index));});
  detail.querySelectorAll('.calendar-result-panel').forEach((panel,i)=>panel.classList.toggle('calendar-result-hidden',i!==index));
 };
 tabButtons.forEach((button,index)=>button.onclick=()=>setResultSession(index));
 setResultSession(0);
 document.body.classList.add('calendar-report-open');
 $('#calendar-close').onclick=onClose;
 bindCalendarAttendance();
}


// Hydra 3.2: confirmations for each scheduled race, retaining nickname-based access.
function attendanceDrivers(race,league=race?.league,includeArchived=false){
 const ids=publicSeries.find(series=>String(series.id)===String(race?.series_id))?.attendance_driver_ids;
 const selected=ids==null?null:new Set(ids.map(String));
 return (data.hydra_drivers||[]).filter(driver=>
  (includeArchived&&!selected||!driver.archived)&&(league==='U'||driver.league===league)
  &&(!selected||selected.has(String(driver.id))));
}
function attendanceUsesTeams(race){
 return publicSeries.find(series=>String(series.id)===String(race?.series_id))?.attendance_by_team!==false;
}
function attendanceGroupedList(drivers,rows,byTeam=true){
 const statuses=new Map(rows.map(x=>[String(x.driver_id),x.response]));
 const renderRows=members=>[...members].sort((a,b)=>a.gamertag.localeCompare(b.gamertag,'it')).map(d=>{const state=statuses.get(String(d.id))||'pending';return '<div class="attendance-driver-row"><span>'+esc(d.gamertag)+'</span><span class="att-state '+state+'">'+(state==='present'?'✓ Presente':state==='absent'?'✕ Assente':'○ In attesa')+'</span></div>'}).join('');
 if(!byTeam)return renderRows(drivers);
 const teams=[...(data.hydra_teams||[])].sort((a,b)=>a.name.localeCompare(b.name,'it'));
 const groups=teams.map(t=>({name:t.name,drivers:drivers.filter(d=>String(d.team_id)===String(t.id))})).filter(g=>g.drivers.length);
 const wild=drivers.filter(d=>!teams.some(t=>String(t.id)===String(d.team_id)));
 if(wild.length)groups.push({name:'Piloti WILD',drivers:wild});
 return groups.map(g=>'<section class="attendance-team-group'+(g.name==='Piloti WILD'?' attendance-wild-group':'')+'"><h4 class="attendance-team-heading">'+(g.name==='Piloti WILD'?'<span class="attendance-team-wild-icon" aria-hidden="true">W</span>':(hydraTeamLogo(g.name)?'<img class="attendance-team-logo" src="'+esc(hydraTeamLogo(g.name))+'" alt="" loading="lazy" onerror="this.style.display=\'none\'">':''))+'<span>'+esc(g.name)+'</span></h4>'+renderRows(g.drivers)+'</section>').join('');
}
function calendarAttendancePanel(r){
 const drivers=attendanceDrivers(r).sort((a,b)=>a.gamertag.localeCompare(b.gamertag,'it'));
 const rows=(data.hydra_attendance||[]).filter(x=>String(x.race_id)===String(r.id));
 const statuses=new Map(rows.map(x=>[String(x.driver_id),x.response]));
 const present=drivers.filter(d=>statuses.get(String(d.id))==='present').length;
 const absent=drivers.filter(d=>statuses.get(String(d.id))==='absent').length;
 const closed=deadlinePassed(r);
 const opts=drivers.map(d=>`<option value="${d.id}">${esc(d.gamertag)} · ${esc(nameOf('hydra_teams',d.team_id)||'Senza scuderia')}</option>`).join('');
 const list=attendanceGroupedList(drivers,rows);
 return `<article class="calendar-result-panel calendar-att-panel" data-att-race="${r.id}"><div class="calendar-result-head"><h4>LEGA ${esc(r.league)} · PRESENZE</h4><span>${esc(calendarDate(r.race_date))}</span></div><p class="muted">${closed?'Conferme chiuse':'Conferme aperte'} · Scadenza: ${attDeadline(r)?esc(italyDate(attDeadline(r))):'ore 18:00 del giorno della gara (Italia)'}</p><label class="field">Il tuo nickname<select class="calendar-att-driver"><option value="">Seleziona il tuo nickname</option>${opts}</select></label><div class="attendance-actions"><button type="button" class="attendance-choice calendar-att-yes" ${closed?'disabled':''}>✓ Presente</button><button type="button" class="attendance-choice calendar-att-no" ${closed?'disabled':''}>✕ Assente</button></div><p class="muted calendar-att-current">Seleziona il nickname per vedere la tua risposta.</p><p class="calendar-att-message" role="status"></p><p class="muted small">Il nickname non verifica l'identità: non selezionare quello di altri piloti.</p><div class="attendance-counts"><div><b>${present}</b><small>Presenti</small></div><div><b>${absent}</b><small>Assenti</small></div><div><b>${drivers.length-present-absent}</b><small>In attesa</small></div></div><div class="attendance-list">${list}</div></article>`;
}
function setAttendanceChoiceState(yes,no,response){
 if(!yes||!no)return;
 yes.classList.toggle('is-selected-present',response==='present');
 no.classList.toggle('is-selected-absent',response==='absent');
 yes.setAttribute('aria-pressed',String(response==='present'));
 no.setAttribute('aria-pressed',String(response==='absent'));
}
function bindCalendarAttendance(){
 document.querySelectorAll('.calendar-att-panel').forEach(panel=>{
  const race=(data.hydra_races||[]).find(r=>String(r.id)===panel.dataset.attRace);
  const select=panel.querySelector('.calendar-att-driver');
  const message=panel.querySelector('.calendar-att-message');
  const update=()=>{const entry=(data.hydra_attendance||[]).find(x=>String(x.race_id)===String(race.id)&&String(x.driver_id)===select.value);panel.querySelector('.calendar-att-current').textContent=select.value?'Risposta attuale: '+(entry?.response==='present'?'Presente':entry?.response==='absent'?'Assente':'In attesa'):'Seleziona il nickname per confermare.';setAttendanceChoiceState(panel.querySelector('.calendar-att-yes'),panel.querySelector('.calendar-att-no'),select.value?entry?.response:null)};
  select.onchange=update;update();
  for(const [cls,response] of [['.calendar-att-yes','present'],['.calendar-att-no','absent']])panel.querySelector(cls).onclick=async()=>{
   const driverId=Number(select.value);if(!driverId){message.textContent='Seleziona prima il tuo nickname.';return}
   if(deadlinePassed(race)){message.textContent='Termine per le conferme scaduto.';return}
   message.textContent='Salvataggio in corso…';
   try{await request('/rest/v1/hydra_attendance?on_conflict=race_id,driver_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({race_id:race.id,driver_id:driverId,response})});data.hydra_attendance=await request('/rest/v1/hydra_attendance?select=*');const round=calendarSelectedRound;renderCalendar(data.hydra_races||[],data.hydra_results||[]);const restored=document.querySelector(`.calendar-att-panel[data-att-race="${race.id}"]`);if(restored){restored.querySelector('.calendar-att-driver').value=String(driverId);restored.querySelector('.calendar-att-driver').dispatchEvent(new Event('change'));restored.querySelector('.calendar-att-message').textContent='Risposta salvata correttamente.'}}
   catch(err){message.textContent='Salvataggio non riuscito: '+err.message}
  };
 });
}

// 4.1.1 — one accessible attendance dialog per selected future round.
let calendarModalRound=null;
let calendarModalRaces=[];
function calendarModalRace(){
 return calendarModalRaces.find(race=>race.league===$('#calendar-modal-league').value)||null;
}
function openCalendarAttendanceModal(round,seriesRoundRaces=null){
 const scheduled=seriesRoundRaces||(data.hydra_races||[]).filter(race=>Number(race.round_number)===round&&race.status==='scheduled');
 const first=scheduled.find(race=>!deadlinePassed(race))||scheduled[0];
 if(!first)return;
 calendarModalRound=round;
 calendarModalRaces=scheduled;
 const leagueSelect=$('#calendar-modal-league');
 const singleSeriesRace=seriesRoundRaces&&scheduled.length===1;
 const leagues=seriesRoundRaces?[...new Set(scheduled.map(race=>race.league))].sort():['A','B'];
 leagueSelect.innerHTML=leagues.map(league=>`<option value="${esc(league)}">${league==='U'?'Griglia unica':`Lega ${esc(league)}`}</option>`).join('');
 leagueSelect.closest('label').style.display=singleSeriesRace?'none':'';
 leagueSelect.value=first.league;
 if(seriesRoundRaces)$('#calendar-modal-driver').value='';
 $('#calendar-modal-message').textContent='';
 $('#calendar-attendance-overlay').hidden=false;document.body.classList.add('profile-open');
 renderCalendarModal();$(singleSeriesRace?'#calendar-modal-driver':'#calendar-modal-league').focus();
}
function closeCalendarAttendanceModal(){
 $('#calendar-attendance-overlay').hidden=true;document.body.classList.remove('profile-open');calendarModalRound=null;calendarModalRaces=[];
}
function renderCalendarModal(){
 const race=calendarModalRace(),league=race?.league||$('#calendar-modal-league').value,driver=$('#calendar-modal-driver');
 const old=driver.value;
 const byTeam=attendanceUsesTeams(race);
 const drivers=attendanceDrivers(race,league).sort((a,b)=>a.gamertag.localeCompare(b.gamertag,'it'));
 driver.innerHTML='<option value="">Seleziona il tuo nickname</option>'+drivers.map(d=>`<option value="${d.id}">${esc(d.gamertag)}${byTeam?` · ${esc(nameOf('hydra_teams',d.team_id)||'WILD')}`:''}</option>`).join('');
 if(drivers.some(d=>String(d.id)===old))driver.value=old;
 $('#calendar-modal-race').textContent=`Round ${String(calendarModalRound).padStart(2,'0')} · ${league==='U'?'Griglia unica':'Lega '+league} · ${race?.circuit||'Gara non programmata'}`;
 const closed=!race||deadlinePassed(race);
 $('#calendar-modal-deadline').textContent=!race?'Nessuna gara futura programmata per questa lega.':`Scadenza: ${attDeadline(race)?italyDate(attDeadline(race)):'ore 18:00 del giorno della gara (Italia)'} · ${closed?'Conferme chiuse':'Conferme aperte'}`;
 driver.disabled=!race;
 $('#calendar-modal-yes').disabled=$('#calendar-modal-no').disabled=closed;
 const response=(data.hydra_attendance||[]).find(a=>race&&String(a.race_id)===String(race.id)&&String(a.driver_id)===driver.value)?.response;
 $('#calendar-modal-current').textContent=driver.value?'Risposta attuale: '+(response==='present'?'Presente':response==='absent'?'Assente':'In attesa'):'Seleziona il tuo nickname per confermare.';
 setAttendanceChoiceState($('#calendar-modal-yes'),$('#calendar-modal-no'),driver.value?response:null);
 const rows=race?(data.hydra_attendance||[]).filter(x=>String(x.race_id)===String(race.id)):[];
 const statuses=new Map(rows.map(x=>[String(x.driver_id),x.response]));
 const present=drivers.filter(d=>statuses.get(String(d.id))==='present').length;
 const absent=drivers.filter(d=>statuses.get(String(d.id))==='absent').length;
 $('#calendar-modal-counts').innerHTML=race?`<div><b>${present}</b><small>Presenti</small></div><div><b>${absent}</b><small>Assenti</small></div><div><b>${drivers.length-present-absent}</b><small>In attesa</small></div>`:'';
 $('#calendar-modal-list').innerHTML=race?attendanceGroupedList(drivers,rows,byTeam):'<p class="muted">Nessuna gara selezionata.</p>';
}
$('#calendar-modal-league').addEventListener('change',()=>{$('#calendar-modal-driver').value='';$('#calendar-modal-message').textContent='';renderCalendarModal()});
$('#calendar-modal-driver').addEventListener('change',renderCalendarModal);
document.querySelectorAll('[data-close-calendar-att]').forEach(b=>b.addEventListener('click',closeCalendarAttendanceModal));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#calendar-attendance-overlay').hidden)closeCalendarAttendanceModal()});
for(const [id,response] of [['calendar-modal-yes','present'],['calendar-modal-no','absent']]){
 $('#'+id).addEventListener('click',async()=>{
  const race=calendarModalRace(),driverId=Number($('#calendar-modal-driver').value),message=$('#calendar-modal-message');
  if(!race){message.textContent='Nessuna gara programmata per questa lega.';return}
  if(!driverId){message.textContent='Seleziona prima il tuo nickname.';return}
  if(deadlinePassed(race)){message.textContent='Termine per le conferme scaduto.';renderCalendarModal();return}
  $('#calendar-modal-yes').disabled=$('#calendar-modal-no').disabled=true;message.textContent='Salvataggio in corso…';
  try{
   await request('/rest/v1/hydra_attendance?on_conflict=race_id,driver_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({race_id:race.id,driver_id:driverId,response})});
   data.hydra_attendance=await request('/rest/v1/hydra_attendance?select=*');
   renderCalendarModal();message.textContent='Risposta salvata correttamente.';
  }catch(e){renderCalendarModal();message.textContent='Salvataggio non riuscito: '+e.message}
 });
}
function renderResults(){const raceId=Number($('#race-select').value);const rows=(data.hydra_results||[]).filter(r=>r.race_id===raceId).sort((a,b)=>(a.finishing_position??999)-(b.finishing_position??999));$('#results-table').innerHTML=grid(['Pos.','Pilota','Esito','Punti','Note'],rows.map(r=>[r.finishing_position??'—',nameOf('hydra_drivers',r.driver_id),r.status,r.points,r.notes||'—']))}
function page(name){document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id===name));document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.page===name));window.scrollTo(0,0)}$('#hydra-twitch').onclick=()=>window.open('https://www.twitch.tv/hydraesports_series','_blank','noopener,noreferrer');document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>page(b.dataset.page));document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>page(b.dataset.go));document.querySelectorAll('[data-league]').forEach(b=>b.onclick=()=>{league=b.dataset.league;document.querySelectorAll('[data-league]').forEach(x=>x.classList.toggle('selected',x===b));render()});$('#race-select').onchange=renderResults;
async function login(e){e.preventDefault();const user=$('#login-name').value.trim();if(user.toLowerCase()!==ADMIN_LOGIN.toLowerCase()){alert('Credenziali non valide');return}const password=$('#login-password').value;try{const r=await request('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email:ADMIN_EMAIL,password})});token=r.access_token;sessionStorage.setItem('hydra_session',JSON.stringify({access_token:r.access_token,refresh_token:r.refresh_token}));$('#login-password').value='';await checkAdmin()}catch(e){token=null;alert('Accesso non riuscito: '+e.message)}}
async function checkAdmin(){try{const u=await request('/auth/v1/user');const admins=await request('/rest/v1/hydra_admins?select=user_id');if(!admins.some(a=>a.user_id===u.id))throw Error('Account senza permessi amministrativi');$('#login-box').hidden=true;$('#admin-box').hidden=false;$('#admin-welcome').textContent='Accesso amministratore attivo · '+ADMIN_LOGIN;try{await loadAdminSeries()}catch(e){$('#admin-series-status').textContent=e.message}renderAdmin();renderAttendanceAdmin();renderRosterAdmin();renderSeriesRaceEditor()}catch(e){token=null;sessionStorage.removeItem('hydra_session');$('#login-box').hidden=false;$('#admin-box').hidden=true;alert(e.message)}}
$('#login-form').onsubmit=login;$('#logout').onclick=async()=>{try{await request('/auth/v1/logout',{method:'POST'})}catch{}token=null;sessionStorage.removeItem('hydra_session');$('#admin-box').hidden=true;$('#login-box').hidden=false};
function renderAvailableRaceNumbers(){const panel=$('#available-race-numbers');if(!panel)return;const visible=$('#edit-entity').value==='hydra_drivers';panel.hidden=!visible;if(!visible)return;const taken=new Set((data.hydra_drivers||[]).filter(d=>!d.archived&&d.race_number!=null).map(d=>Number(d.race_number)));const free=Array.from({length:99},(_,i)=>i+1).filter(n=>!taken.has(n));$('#available-race-numbers-count').textContent=free.length+' numeri disponibili su 99';$('#available-race-numbers-list').textContent=free.join(' · ')||'Nessun numero disponibile';}
function exportDriversCsv(){
 if(!token)return;
 const drivers=[...(data.hydra_drivers||[])].sort((a,b)=>a.gamertag.localeCompare(b.gamertag,'it',{sensitivity:'base',numeric:true}));
 const teams=new Map((data.hydra_teams||[]).map(team=>[String(team.id),team.name]));
 const officialRaces=new Set((data.hydra_races||[]).filter(race=>race.status==='official').map(race=>String(race.id)));
 const resultsByDriver=new Map();
 for(const result of data.hydra_results||[]){
  if(result.status==='dns'||!officialRaces.has(String(result.race_id)))continue;
  const id=String(result.driver_id);
  if(!resultsByDriver.has(id))resultsByDriver.set(id,[]);
  resultsByDriver.get(id).push(result);
 }
 const ratings=hydraOvrRatings();
 const rows=[['Nickname','Numero pilota','Lega','Scuderia','Stato','OVR','VEL','REN','COS','RAC','AFF','Gare ufficiali','Punti','Vittorie','Podi','Pole position','Giri veloci','Miglior arrivo','Arrivi al traguardo']];
 for(const driver of drivers){
  const rating=ratings.get(driver.gamertag.trim().toLocaleLowerCase('it'));
  const ovr=driver.league==='A'?rating?.ovrA:rating?.ovrB;
  const results=resultsByDriver.get(String(driver.id))||[];
  const places=results.filter(result=>result.status==='classified'&&Number(result.finishing_position)>0).map(result=>Number(result.finishing_position));
  rows.push([driver.gamertag,driver.race_number,driver.league,teams.get(String(driver.team_id))||'WILD',driver.archived?'Archiviato':'Attivo',
   ovr,rating?.vel,rating?.ren,rating?.cos,rating?.rac,rating?.aff,results.length,
   results.reduce((sum,result)=>sum+(Number(result.points)||0),0),places.filter(place=>place===1).length,
   places.filter(place=>place<=3).length,results.filter(result=>Number(result.qualifying_position)===1).length,
   results.filter(result=>result.fastest_lap).length,places.length?Math.min(...places):null,places.length]);
 }
 const csvCell=value=>{
  const raw=String(value??'');
  const safe=typeof value==='string'&&/^[\s]*[=+@-]|^[\t\r\n]/.test(raw)?"'"+raw:raw;
  return '"'+safe.replace(/"/g,'""')+'"';
 };
 const csv='\uFEFF'+rows.map(row=>row.map(csvCell).join(';')).join('\r\n');
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'}));
 const link=document.createElement('a');
 link.href=url;
 link.download='Hydra_Piloti.csv';
 document.body.appendChild(link);
 link.click();
 link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
$('#admin-driver-export').addEventListener('click',exportDriversCsv);

let driverEditMode=null;

function renderDriverEditor(items){
 const list=$('#edit-list');
 list.innerHTML=`<div class="driver-editor-choice" role="group" aria-labelledby="driver-editor-prompt">
  <h3 id="driver-editor-prompt">Come vuoi gestire i profili pilota?</h3>
  <div class="driver-editor-actions">
   <button type="button" data-driver-edit-mode="create" aria-pressed="false"><span aria-hidden="true">＋</span>Crea nuovo profilo</button>
   <button type="button" data-driver-edit-mode="edit" aria-pressed="false"><span aria-hidden="true">✎</span>Modifica un profilo esistente</button>
  </div>
 </div>
  <div id="admin-driver-picker" hidden><label class="field">Seleziona il pilota
   <select><option value="">Scegli un profilo</option>${items.map(driver=>`<option value="${esc(driver.id)}">${esc(driver.gamertag)} · Lega ${esc(driver.league)}${driver.archived?' · Archiviato':''}</option>`).join('')}</select>
  </label></div>`;
 const picker=$('#admin-driver-picker');
 const select=picker.querySelector('select');
 const choices=list.querySelectorAll('[data-driver-edit-mode]');
 const showProfile=row=>{
  const ready=driverEditMode==='create'||Boolean(row);
  selected=row;
  $('#edit-form').hidden=!ready;
  $('#edit-title').hidden=!ready;
  if(ready){
   editRow(row);
   $('#edit-title').textContent=row?`Modifica ${row.gamertag} · Lega ${row.league}`:'Crea nuovo profilo pilota';
  }else{
   $('#edit-fields').replaceChildren();
  }
 };
 choices.forEach(button=>button.onclick=()=>{
  const mode=button.dataset.driverEditMode;
  if(driverEditMode===mode)return;
  driverEditMode=mode;
  choices.forEach(choice=>{
   choice.setAttribute('aria-pressed',String(choice===button));
  });
  picker.hidden=mode!=='edit';
  select.value='';
  $('#admin-status').textContent='';
  showProfile(null);
  if(mode==='edit')select.focus();
 });
 select.onchange=()=>{
  $('#admin-status').textContent='';
  showProfile(items.find(driver=>String(driver.id)===select.value)||null);
 };
 showProfile(null);
}

let adminSeries=[],adminSeriesRaces=[];
let seriesAdminMode=null;
const seriesModeButtons=[...document.querySelectorAll('[data-series-mode]')];
seriesModeButtons.forEach(button=>button.onclick=()=>{
 const next=button.dataset.seriesMode;
 if(next===seriesAdminMode)return;
 seriesAdminMode=next;
 $('#admin-series-status').textContent='';
 renderAdmin();
 $(next==='create'?'#admin-series-form input[name="name"]':'#admin-series-select').focus();
});
const seriesPicker=$('#admin-series-select');
function selectedAdminSeries(){return adminSeries.find(series=>String(series.id)===seriesPicker.value);}
async function loadAdminSeries(races){
 const [series,allRaces]=await Promise.all([
  request('/rest/v1/hydra_series?select=id,name,format,status,calendar_preview,featured,original_championship,affects_championship,calendar_columns,attendance_driver_ids,honours,medal_teams&order=id.asc'),
  races??request('/rest/v1/hydra_races?select=*&order=id.asc')
 ]);
 const previous=seriesPicker.value;
 adminSeries=series;
 adminSeriesRaces=allRaces;
 const active=series.find(item=>item.featured)||series.find(item=>item.status==='active');
 const labels={draft:'Bozza',active:'In corso',archived:'Archiviata'};
 seriesPicker.innerHTML=series.map(item=>`<option value="${esc(item.id)}">${esc(item.name)} · ${labels[item.status]}</option>`).join('');
 if(series.some(item=>String(item.id)===previous))seriesPicker.value=previous;
 else if(active)seriesPicker.value=String(active.id);
}
seriesPicker.onchange=()=>{
 $('#admin-status').textContent='';
 renderAdmin();
};
function syncSeriesImpact(form,locked=false){
 const fields=form.elements;
 const isSingle=fields.format.value==='single';
 fields.affects_championship.disabled=locked||isSingle;
 if(isSingle)fields.affects_championship.checked=false;
 form.querySelector('[data-series-impact-hint]').textContent=isSingle
  ?'Griglia unica: serie indipendente, senza effetti su COIN, PU e OVR.'
  :locked?'Il tipo è bloccato per questa serie.':'Attiva per far contare i risultati per COIN, PU e OVR.';
}
const seriesCreateForm=$('#admin-series-form');
seriesCreateForm.elements.format.onchange=()=>syncSeriesImpact(seriesCreateForm);
syncSeriesImpact(seriesCreateForm);
$('#admin-series-form').onsubmit=async event=>{
 event.preventDefault();
 if(!token)return;
 const form=event.currentTarget,fields=new FormData(form);
 const name=String(fields.get('name')||'').trim();
 if(!name)return;
 const button=form.querySelector('button');
 const status=$('#admin-series-status');
 button.disabled=true;
 try{
  const createdId=await request('/rest/v1/rpc/hydra_save_series_settings',{method:'POST',
   body:JSON.stringify({p_id:null,p_name:name,p_format:fields.get('format'),p_calendar_preview:false,p_affects_championship:fields.has('affects_championship'),p_calendar_columns:Number(fields.get('calendar_columns'))})});
  await loadAdminSeries();
  seriesPicker.value=String(createdId);
  form.reset();
  syncSeriesImpact(form);
  seriesAdminMode='edit';
  status.textContent='Serie creata in bozza.';
  if($('#edit-entity').value==='hydra_races')renderAdmin();
 }catch(error){status.textContent=error.message}
 finally{button.disabled=false}
};

const rosterForm=$('#admin-attendance-roster');
const rosterMode=rosterForm.elements.mode;
const rosterList=$('#admin-attendance-roster-list');
rosterMode.onchange=()=>{rosterList.hidden=rosterMode.value!=='selected';};
rosterForm.onsubmit=async event=>{
 event.preventDefault();
 const series=selectedAdminSeries();
 if(!series||!token)return;
 const ids=rosterMode.value==='selected'?new FormData(rosterForm).getAll('driver_id').map(Number):null;
 const button=rosterForm.querySelector('button');
 const status=$('#admin-series-status');
 button.disabled=true;
 try{
  await request('/rest/v1/rpc/hydra_save_attendance_roster',{method:'POST',
   body:JSON.stringify({p_series_id:series.id,p_driver_ids:ids})});
  await load();
  status.textContent='Iscritti alle presenze salvati.';
 }catch(error){status.textContent=error.message}
 finally{button.disabled=false}
};
const seriesEditForm=$('#admin-series-edit-form');
const honoursForm=$('#admin-series-honours');
function renderHonoursEditor(series){
 const drivers=data.hydra_drivers||[];
 const teams=data.hydra_teams||[];
 const fields=(series.format==='single'?['U']:['A','B']).flatMap(league=>
  [1,2,3].map(place=>[league+place,drivers.filter(driver=>league==='U'||driver.league===league)]));
 if(series.affects_championship)fields.push(['team',teams]);
 $('#admin-series-honours-fields').innerHTML=fields.map(([slot,candidates])=>{
  const label=record=>slot==='team'?record.name:record.gamertag;
  const recipient=series.honours?.[slot];
  const savedTeam=series.medal_teams?.[slot];
  const selectedTeam=String(savedTeam?.driver_id)===String(recipient)?savedTeam?.team_id:null;
  return `<label class="field">${awardMark(slot,28,true)} ${honourCategory(slot)}
   <select name="${slot}"><option value="">Da assegnare</option>${[...candidates]
    .sort((a,b)=>label(a).localeCompare(label(b),'it'))
    .map(record=>`<option value="${esc(record.id)}" ${String(recipient)===String(record.id)?'selected':''}>${esc(label(record))}</option>`).join('')}</select></label>
   ${slot==='team'?'':`<label class="field">Scuderia della medaglia · ${honourCategory(slot)}
    <select name="medal_team_${slot}" ${recipient?'':'disabled'}><option value="">Non indicata</option>${[...teams]
     .sort((a,b)=>a.name.localeCompare(b.name,'it'))
     .map(team=>`<option value="${esc(team.id)}" ${String(selectedTeam)===String(team.id)?'selected':''}>${esc(String(selectedTeam)===String(team.id)?savedTeam.name:team.name)}</option>`).join('')}</select></label>`}`;
 }).join('');
 for(const [slot] of fields){
  const teamSelect=honoursForm.elements['medal_team_'+slot];
  if(!teamSelect)continue;
  const driverSelect=honoursForm.elements[slot];
  teamSelect.disabled=!driverSelect.value;
  driverSelect.onchange=()=>{
   teamSelect.value='';
   teamSelect.disabled=!driverSelect.value;
  };
 }
}
honoursForm.onsubmit=async event=>{
 event.preventDefault();
 const series=selectedAdminSeries();
 if(!series||!token)return;
 const awards={},medalTeams={};
 for(const [key,id] of new FormData(honoursForm)){
  if(!id)continue;
  if(key.startsWith('medal_team_'))medalTeams[key.slice('medal_team_'.length)]=id;
  else awards[key]=id;
 }
 const button=honoursForm.querySelector('button');
 const status=$('#admin-series-status');
 button.disabled=true;
 try{
  await request('/rest/v1/rpc/hydra_save_series_honours',{method:'POST',
   body:JSON.stringify({p_series_id:series.id,p_honours:awards,p_medal_teams:medalTeams})});
  await load();
  status.textContent='Albo d’oro salvato.';
 }catch(error){status.textContent=error.message}
 finally{button.disabled=false}
};
function renderSeriesEditor(series){
 const badges=$('#admin-series-badges');
 const stateLabels={draft:'Bozza',active:'In corso',archived:'Archiviata'};
 badges.innerHTML=series?`<span class="series-badge series-badge-${esc(series.status)}">${stateLabels[series.status]}</span>
  <span class="series-badge">${series.affects_championship?'Stagione ufficiale':'Torneo indipendente'}</span>
  ${series.featured?'<span class="series-badge series-badge-highlight">In evidenza</span>':''}
  ${series.status==='draft'&&series.calendar_preview?'<span class="series-badge series-badge-highlight">Anteprima pubblica</span>':''}`:'';
 const details=$('#admin-series-edit');
 details.hidden=!series;
 const lifecycle=$('#admin-series-actions');
 lifecycle.hidden=!series;
 if(series){
  const activate=lifecycle.querySelector('[data-series-action="activate"]');
  activate.hidden=!['draft','archived'].includes(series.status);
  activate.textContent=series.status==='archived'?'Riattiva serie':'Attiva serie';
  lifecycle.querySelector('[data-series-action="feature"]').hidden=series.status!=='active'||series.featured;
  lifecycle.querySelector('[data-series-action="archive"]').hidden=series.status!=='active';
  lifecycle.querySelector('[data-series-action="draft"]').hidden=series.status!=='active'||series.original_championship||
   adminSeriesRaces.some(race=>String(race.series_id)===String(series.id)&&race.status!=='scheduled');
 }
 if(!series)return;
 renderHonoursEditor(series);
 const selected=new Set((series.attendance_driver_ids||[]).map(String));
 rosterMode.value=series.attendance_driver_ids==null?'all':'selected';
 rosterList.innerHTML=(data.hydra_drivers||[]).filter(driver=>!driver.archived)
  .sort((a,b)=>a.gamertag.localeCompare(b.gamertag,'it'))
  .map(driver=>`<label style="display:block;padding:4px"><input type="checkbox" class="series-checkbox" name="driver_id" value="${esc(driver.id)}" ${selected.has(String(driver.id))?'checked':''}> ${esc(driver.gamertag)} · Lega ${esc(driver.league)}</label>`).join('');
 rosterMode.onchange();
 if(details.dataset.seriesId!==String(series.id))details.open=false;
 details.dataset.seriesId=String(series.id);
 const fields=seriesEditForm.elements;
 const isDraft=series.status==='draft';
 fields.name.value=series.name;
 fields.format.value=series.format;
 fields.calendar_columns.value=calendarColumns(series.calendar_columns);
 fields.format.disabled=!isDraft||adminSeriesRaces.some(race=>String(race.series_id)===String(series.id));
 fields.calendar_preview.checked=series.calendar_preview;
 fields.affects_championship.checked=series.affects_championship;
 const impactLocked=series.original_championship||series.status==='archived'||
  adminSeriesRaces.some(race=>String(race.series_id)===String(series.id)&&race.status==='official');
 fields.format.onchange=()=>syncSeriesImpact(seriesEditForm,impactLocked);
 syncSeriesImpact(seriesEditForm,impactLocked);
 $('#admin-series-preview-option').hidden=!isDraft;
}
seriesEditForm.onsubmit=async event=>{
 event.preventDefault();
 const series=selectedAdminSeries();
 if(!series||!token)return;
 const fields=seriesEditForm.elements;
 const name=fields.name.value.trim();
 if(!name)return;
 const status=$('#admin-series-status');
 const button=seriesEditForm.querySelector('button');
 button.disabled=true;
 try{
  await request('/rest/v1/rpc/hydra_save_series_settings',{method:'POST',body:JSON.stringify({
   p_id:series.id,p_name:name,p_format:fields.format.value,p_calendar_preview:fields.calendar_preview.checked,p_affects_championship:fields.affects_championship.checked,p_calendar_columns:Number(fields.calendar_columns.value)
  })});
  await load();
  status.textContent='Impostazioni della serie salvate.';
 }catch(error){status.textContent=error.message}
 finally{button.disabled=false}
};

$('#admin-series-actions').onclick=async event=>{
 const button=event.target.closest('[data-series-action]');
 const series=selectedAdminSeries();
 if(!button||!series||!token)return;
 if(button.dataset.seriesAction==='archive'&&!confirm(`Archiviare ${series.name}?`))return;
 if(button.dataset.seriesAction==='draft'&&!confirm(`Riportare ${series.name} in bozza? Le presenze si chiuderanno e il calendario resterà visibile in anteprima.`))return;
 button.disabled=true;
 try{
  await request('/rest/v1/rpc/hydra_series_transition',{method:'POST',body:JSON.stringify({p_id:series.id,p_action:button.dataset.seriesAction})});
  await load();
  $('#admin-series-status').textContent='Stato della serie aggiornato.';
 }catch(error){$('#admin-series-status').textContent=error.message}
 finally{button.disabled=false}
};
function renderAdmin(){
 renderAvailableRaceNumbers();
 const table=$('#edit-entity').value;
 const isDrivers=table==='hydra_drivers';
 $('#team-roster-editor').hidden=true;
 $('#team-coin-history').hidden=true;
 $('#admin-team-watermark').hidden=true;
 $('#admin-team-watermark').parentElement.removeAttribute('data-selected-team');
 const isCalendar=table==='hydra_races';
 $('#admin-series-tools').hidden=!isCalendar;
 const series=selectedAdminSeries();
 if(!isCalendar)seriesAdminMode=null;
 if(isCalendar){
  const creating=seriesAdminMode==='create',editing=seriesAdminMode==='edit';
  $('#admin-series-create').hidden=!creating;
  $('#admin-series-existing').hidden=!editing;
  seriesModeButtons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.seriesMode===seriesAdminMode)));
  if(editing)renderSeriesEditor(series);
 }
 const items=isCalendar&&series?adminSeriesRaces.filter(race=>String(race.series_id)===String(series.id)&&race.session_type!=='sprint'):data[table]||[];
 driverEditMode=null;
 selected=null;
 $('#admin-driver-export').hidden=!isDrivers;
 $('#edit-form').hidden=isDrivers;
 $('#edit-title').hidden=isDrivers;
 $('#reset-edit').hidden=isDrivers;
 if(isCalendar&&(seriesAdminMode!=='edit'||!series)){
  $('#edit-form').hidden=true;
  $('#edit-title').hidden=true;
  $('#edit-fields').replaceChildren();
  $('#edit-list').replaceChildren();
  return;
 }
 if(isDrivers){
  renderDriverEditor([...items].sort((a,b)=>String(a.gamertag||'').localeCompare(String(b.gamertag||''),'it',{sensitivity:'base',numeric:true})));
  return;
 }
 if(table==='hydra_teams'){
  const list=$('#edit-list');
  list.innerHTML=`<div class="admin-team-picker" role="group" aria-label="Seleziona scuderia">${items.map(team=>`
   <button type="button" data-edit="${esc(team.id)}" style="--team-accent:${hydraTeamColor(team.name)}" aria-pressed="false">
    <span aria-hidden="true">${hydraTeamMark(team)}</span>
    <strong class="admin-team-full-name">${esc(team.name)}</strong>
    <strong class="admin-team-short-name">${esc(team.name.match(/Racing Bulls|Aston Martin|Red Bull|Alpine|Audi|Cadillac|Ferrari|Haas|McLaren|Mercedes|Williams/i)?.[0]||team.name)}</strong>
   </button>`).join('')}</div>`;
  list.querySelectorAll('[data-edit]').forEach(button=>button.onclick=()=>{
   const team=items.find(item=>String(item.id)===button.dataset.edit);
   if(!team)return;
   editRow(team);
   if(matchMedia('(max-width:760px)').matches){
    $('#edit-title').closest('.admin-team-details').scrollIntoView({
     block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'
    });
   }
  });
  editRow(items.find(team=>String(team.id)===$("#roster-team").value)||null);
  return;
 }
 if(isCalendar){
  const races=[...items].sort((a,b)=>a.round_number-b.round_number||a.league.localeCompare(b.league));
  const list=$('#edit-list');
  list.innerHTML=races.length?`<div class="admin-series-races" role="group" aria-label="Gare della serie">${races.map(race=>`<button type="button" data-edit="${esc(race.id)}" aria-pressed="false">
   <small>R${esc(String(race.round_number).padStart(2,'0'))} · ${race.league==='U'?'Griglia unica':`Lega ${esc(race.league)}`}</small>
   <strong>${esc(race.circuit)}${race.sprint_enabled?' · Sprint':''}${race.full_distance?' · Gara al 100%':''}</strong><span>${esc(calendarDate(race.race_date))}</span>
  </button>`).join('')}</div>`:'<p class="muted">Nessuna gara inserita.</p>';
  list.querySelectorAll('[data-edit]').forEach(button=>button.onclick=()=>editRow(races.find(race=>String(race.id)===button.dataset.edit)));
  editRow(null);
  return;
 }
 $('#edit-list').innerHTML='<div class="admin-list">'+items.map(r=>`<button type="button" data-edit="${r.id}">${esc(table==='hydra_races'?`R${String(r.round_number).padStart(2,'0')} · ${r.league==='U'?'Griglia unica':'Lega '+r.league} · ${r.circuit}`:r.name||r.gamertag||r.circuit||r.reason||`Record ${r.id}`)}</button>`).join('')+'</div>';
 $('#edit-list').querySelectorAll('[data-edit]').forEach(button=>button.onclick=()=>editRow(items.find(item=>String(item.id)===button.dataset.edit)));
 editRow(null);
}
function editRow(row){selected=row;const table=$('#edit-entity').value;
if(table==='hydra_races')$('#edit-list').querySelectorAll('[data-edit]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.edit===String(row?.id))));
if(table==='hydra_teams'){
 const teamSelect=$('#roster-team');
 const id=row?String(row.id):'';
 if(teamSelect.value!==id)$('#roster-message').textContent='';
 renderRosterAdmin(id);
 $('#team-roster-editor').hidden=!row;
 renderTeamCoinHistory(row);
 $('#edit-title').hidden=!row;
 $('#edit-form').hidden=!row;
 $('#reset-edit').hidden=true;
 const logo=row&&hydraTeamLogo(row.name);
 const watermark=$('#admin-team-watermark');
 watermark.hidden=!logo;
 if(logo)watermark.src=logo;
 if(row){
  watermark.parentElement.dataset.selectedTeam='';
  watermark.parentElement.style.setProperty('--selected-team-color',hydraTeamColor(row.name));
 }
 $('#edit-list').querySelectorAll('[data-edit]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.edit===id)));
}$('#edit-title').textContent=table==='hydra_teams'&&row?`${row.name} · Dati e COIN`:table==='hydra_races'?(row?`Modifica gara · ${row.circuit}`:'Aggiungi gara'):row?`Modifica record #${row.id}`:'Nuovo record';
$('#reset-edit').textContent=table==='hydra_races'?'Nuova gara':'Nuovo';
$('#edit-save').textContent=table==='hydra_teams'?'Salva scuderia':'Salva';
$('#edit-fields').innerHTML=schema[table].map(([key,type,label])=>{let control='';if(key==='circuit')return circuitEditorFields(row?.circuit??'');if(table==='hydra_races'&&key==='league'&&selectedAdminSeries()?.format==='single')return '<label class="field">Lega<select name="league"><option value="U">Griglia unica</option></select></label>';if(table==='hydra_races'&&key==='status'&&selectedAdminSeries()?.status==='draft')return '<label class="field">Stato<select name="status"><option value="scheduled">In programma</option></select></label>';if(type.startsWith('select:')){control=`<select name="${key}">${type.slice(7).split('|').map(x=>`<option value="${esc(x)}" ${row?.[key]===x?'selected':''}>${esc(x)}</option>`).join('')}</select>`}else if(type.startsWith('fk:')){const target=type.slice(3);control=`<select name="${key}"><option value="">— Nessuno —</option>${(data[target]||[]).map(x=>`<option value="${x.id}" ${row?.[key]===x.id?'selected':''}>${esc(x.name||x.gamertag||`${x.circuit} · ${x.league} · R${x.round_number}`)}</option>`).join('')}</select>`}else control=`<input name="${key}" type="${type}" value="${esc(row?.[key]??'')}" ${['name','gamertag','circuit','reason','round_number'].includes(key)?'required':''} ${key==='race_number'?'min="1" max="99" step="1" placeholder="Non assegnato"':''}>`;return key==='coin_balance'?`<label class="field admin-coin-card"><span><span aria-hidden="true">💰</span> Saldo COIN</span>${control}</label>`:`<label class="field">${esc(label)}${control}</label>`}).join('');if(table==='hydra_races'){
 bindCircuitEditor(row?.circuit??'');
 const series=selectedAdminSeries();
 const toggles=[{name:'full_distance',icon:'🏁',label:'Gara al 100%'}];
 if(series&&!series.original_championship){
  const sprint=adminSeriesRaces.find(race=>race.session_type==='sprint'&&String(race.series_id)===String(row?.series_id)&&race.round_number===row?.round_number&&race.league===row?.league);
  const locked=sprint&&sprint.status!=='scheduled';
  toggles.unshift({name:'sprint_enabled',icon:'⚡',label:'Weekend Sprint',locked,
   help:locked?'La Sprint ha già un risultato e non può essere rimossa.':'La Sprint ha risultati separati. Le presenze valgono per tutto il GP.'});
 }
 $('#edit-fields').insertAdjacentHTML('beforeend',`<div class="field admin-race-options">
  <div class="admin-race-toggle-row">${toggles.map(({name,locked,help})=>`
   <input type="checkbox" name="${name}" hidden ${row?.[name]?'checked':''}>
   <button type="button" class="hydra-lap-button" data-race-toggle="${name}" ${help?'aria-describedby="admin-sprint-help"':''} ${locked?'disabled':''}></button>`).join('')}</div>
  ${toggles[0].help?`<small id="admin-sprint-help">${toggles[0].help}</small>`:''}
 </div>`);
 for(const {name,icon,label} of toggles){
  const input=$(`#edit-fields [name="${name}"]`);
  const button=$(`#edit-fields [data-race-toggle="${name}"]`);
  const renderToggle=()=>{
   button.classList.toggle('active',input.checked);
   button.setAttribute('aria-pressed',String(input.checked));
   button.innerHTML=`<span aria-hidden="true">${icon}</span> ${label}${input.checked?' <span aria-hidden="true">✓</span>':''}`;
  };
  button.onclick=()=>{
   input.checked=!input.checked;
   renderToggle();
  };
  renderToggle();
 }
}if(table==='hydra_results'&&!row){const driverSelect=$('#edit-fields select[name=driver_id]'),teamSelect=$('#edit-fields select[name=team_id]');const suggest=()=>{const driver=(data.hydra_drivers||[]).find(d=>String(d.id)===driverSelect.value);if(driver?.team_id)teamSelect.value=String(driver.team_id)};driverSelect.addEventListener('change',suggest);suggest()}}
function renderTeamCoinHistory(team){
 const panel=$('#team-coin-history');
 panel.hidden=!team;
 if(!team)return;
 const teamId=String(team.id);
 if(panel.dataset.teamId!==teamId)panel.open=false;
 panel.dataset.teamId=teamId;
 const races=new Map((data.hydra_races||[]).map(race=>[String(race.id),race]));
 const movements=(data.hydra_resource_events||[])
  .filter(event=>String(event.team_id)===teamId&&Number(event.coin_delta))
  .sort((a,b)=>String(b.created_at||'').localeCompare(String(a.created_at||''))||Number(b.id)-Number(a.id));
 $('#team-coin-history-list').innerHTML=movements.length?`<ul class="admin-coin-history-list">${movements.map(event=>{
  const race=races.get(String(event.race_id));
  const amount=Number(event.coin_delta);
  const date=event.created_at?italyDate(event.created_at):'Data non disponibile';
  return `<li><div><strong>${esc(event.reason||'Causale non indicata')}</strong>
   <small>${esc(date)}${race?` · ${esc(race.circuit)} · Lega ${esc(race.league)}`:''}</small></div>
   <b class="${amount>0?'coin-credit':'coin-debit'}">${amount>0?'+':''}${esc(amount.toLocaleString('it-IT'))} COIN</b></li>`;
 }).join('')}</ul>`:'<p class="muted">Nessun movimento COIN registrato per questa scuderia.</p>';
}

const rosterPowerUnitSlots={A:{1:1,2:2},B:{1:3,2:4}};

function renderTeamPowerUnits(team){
 const slots=(data.hydra_team_power_units||[]).filter(slot=>String(slot.team_id)===String(team.id));
 $('#roster-current').querySelectorAll('[data-roster-pu]').forEach(mount=>{
  const number=Number(mount.dataset.rosterPu);
  const slot=slots.find(item=>Number(item.slot)===number);
  if(!slot){
   mount.textContent=`PU ${number} · Slot non configurato`;
   return;
  }
  mount.innerHTML=`<form class="admin-team-pu-slot" aria-label="PU ${number}">
   <h5>PU ${number}</h5>
   <div class="admin-seat-pu-fields">
    <label class="field">Residue<input name="remaining" type="number" min="0" max="10" required value="${esc(slot.remaining)}"></label>
    <label class="field">Totali<input name="total" type="number" min="2" max="10" required value="${esc(slot.total)}"></label>
   </div>
   <button type="submit">Salva PU ${number}</button><p class="muted" role="status"></p>
  </form>`;
  const form=mount.querySelector('form');
  form.onsubmit=async event=>{
   event.preventDefault();
   const values=new FormData(form),remaining=Number(values.get('remaining')),total=Number(values.get('total'));
   const status=form.querySelector('[role="status"]');
   if(!Number.isInteger(remaining)||!Number.isInteger(total)||total<2||total>10||remaining<0||remaining>total){
    status.textContent='Inserisci da 2 a 10 PU totali e un numero di residue compreso tra 0 e il totale.';
    return;
   }
   const button=form.querySelector('button');
   button.disabled=true;
   try{
    await rosterPatch(`/rest/v1/hydra_team_power_units?team_id=eq.${slot.team_id}&slot=eq.${slot.slot}`,{remaining,total});
    const saved=(data.hydra_team_power_units||[]).find(item=>item.team_id===slot.team_id&&item.slot===slot.slot);
    if(saved)Object.assign(saved,{remaining,total});
    render();
    status.textContent='Salvato.';
   }catch(error){
    status.textContent='Errore: '+error.message;
   }finally{
    button.disabled=false;
   }
  };
 });
}
$('#edit-entity').onchange=()=>{
 $('#admin-status').textContent='';
 renderAdmin();
};
$('#reset-edit').onclick=()=>editRow(null);
$('#edit-form').onsubmit=async e=>{e.preventDefault();const table=$('#edit-entity').value;
if(table==='hydra_teams'&&!selected)return;
if(table==='hydra_drivers'&&!(driverEditMode==='create'&&!selected||driverEditMode==='edit'&&selected))return;
const payload={};for(const [key,type] of schema[table]){const raw=new FormData(e.target).get(key);payload[key]=raw===''?null:(type==='number'||type.startsWith('fk:')?Number(raw):raw)}if(table==='hydra_teams'){
 payload.name=payload.name?.trim();
 if(!payload.name){$('#admin-status').textContent='Inserisci il nome della scuderia.';return}
 if(payload.name===selected.name)delete payload.name;
 if(payload.coin_balance===selected.coin_balance)delete payload.coin_balance;
 if(!Object.keys(payload).length){$('#admin-status').textContent='Nessuna modifica da salvare.';return}
}
if(table==='hydra_drivers'&&payload.race_number!=null){const num=payload.race_number;if(!Number.isInteger(num)||num<1||num>99){$('#admin-status').textContent='Il numero di gara deve essere compreso tra 1 e 99.';return}const duplicate=(data.hydra_drivers||[]).find(d=>!d.archived&&Number(d.race_number)===num&&String(d.id)!==String(selected?.id)&&String(d.gamertag||'').trim().toLocaleLowerCase('it')!==String(payload.gamertag||'').trim().toLocaleLowerCase('it'));if(duplicate){$('#admin-status').textContent='Numero '+num+' già assegnato a '+duplicate.gamertag+'.';return}}if(table==='hydra_drivers'&&selected&&(payload.team_id!==selected.team_id||payload.league!==selected.league))payload.roster_seat=null;if(table==='hydra_races'&&!selected&&selectedAdminSeries())payload.series_id=Number(seriesPicker.value);if(table==='hydra_races'&&e.target.elements.sprint_enabled)payload.sprint_enabled=e.target.elements.sprint_enabled.checked;if(table==='hydra_races')payload.full_distance=e.target.elements.full_distance.checked;const path=`/rest/v1/${table}`+(selected?`?id=eq.${selected.id}`:'');try{await request(path,{method:selected?'PATCH':'POST',headers:{'Prefer':'return=minimal'},body:JSON.stringify(payload)});$('#admin-status').textContent='Salvato correttamente.';await load()}catch(err){$('#admin-status').textContent='Errore: '+err.message}};
(async()=>{await load();const stored=sessionStorage.getItem('hydra_session');if(stored){try{const s=JSON.parse(stored);const r=await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:s.refresh_token})});token=r.access_token;sessionStorage.setItem('hydra_session',JSON.stringify({access_token:r.access_token,refresh_token:r.refresh_token}));await checkAdmin()}catch{sessionStorage.removeItem('hydra_session')}}})();


// Attendance v2.1: public nickname-based attendance; deadline enforcement is server-side.
const attLeague=$('#attendance-league'),attDriver=$('#attendance-driver');
const attRaces=()=> (data.hydra_races||[]).filter(r=>r.status==='scheduled'&&r.race_date);
const attDeadline=r=>{const x=(data.hydra_attendance_settings||[]).find(s=>s.race_id===r.id);return x?.deadline_at||null};
function italyDate(s){return new Intl.DateTimeFormat('it-IT',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Rome'}).format(new Date(s))}
function attendanceRace(){return attRaces().filter(r=>r.league===attLeague.value).sort((a,b)=>a.race_date.localeCompare(b.race_date)||a.round_number-b.round_number)[0]||null}
function romeNowParts(){const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());const v=k=>parts.find(p=>p.type===k)?.value;return {date:`${v('year')}-${v('month')}-${v('day')}`,time:`${v('hour')}:${v('minute')}`}}
function deadlinePassed(r){const explicit=attDeadline(r);if(explicit)return Date.now()>=Date.parse(explicit);const now=romeNowParts();return now.date>r.race_date || (now.date===r.race_date && now.time>='18:00')}

function renderAttendance(){
 const race=attendanceRace(),drivers=attendanceDrivers(race,attLeague.value,true).sort((a,b)=>a.gamertag.localeCompare(b.gamertag));
 const old=attDriver.value;attDriver.innerHTML='<option value="">Seleziona il tuo nickname</option>'+drivers.map(d=>`<option value="${d.id}">${esc(d.gamertag)} · ${esc(nameOf('hydra_teams',d.team_id))}</option>`).join('');if(drivers.some(d=>String(d.id)===old))attDriver.value=old;
 const raceEl=$('#attendance-race'),counts=$('#attendance-counts'),list=$('#attendance-list');
 if(!race){raceEl.innerHTML='<p class="empty">Nessuna prossima gara programmata per questa lega. La Direzione Gara deve inserire la data nel calendario.</p>';counts.innerHTML='';list.innerHTML='';attDriver.disabled=true;$('#attendance-yes').disabled=$('#attendance-no').disabled=true;$('#attendance-current').textContent='';setAttendanceChoiceState($('#attendance-yes'),$('#attendance-no'),null);return}
 const closed=deadlinePassed(race);raceEl.innerHTML=`<strong>Round ${race.round_number} · ${esc(race.circuit)}</strong><p>${esc(race.race_date)} · Lega ${esc(race.league)}</p><p class="muted">Scadenza: ${attDeadline(race)?esc(italyDate(attDeadline(race))):'ore 18:00 del giorno della gara (Italia)'} · ${closed?'Conferme chiuse':'Conferme aperte'}</p>`;
 attDriver.disabled=false;$('#attendance-yes').disabled=$('#attendance-no').disabled=closed;
 const rows=(data.hydra_attendance||[]).filter(x=>x.race_id===race.id&&drivers.some(d=>d.id===x.driver_id));const present=rows.filter(x=>x.response==='present').length,absent=rows.filter(x=>x.response==='absent').length;
 counts.innerHTML=`<div><b>${present}</b><small>Presenti</small></div><div><b>${absent}</b><small>Assenti</small></div><div><b>${Math.max(0,drivers.length-present-absent)}</b><small>In attesa</small></div>`;
 list.innerHTML=attendanceGroupedList(drivers,rows);
 const mine=rows.find(x=>String(x.driver_id)===attDriver.value);$('#attendance-current').textContent=attDriver.value?`Risposta attuale: ${mine?.response==='present'?'Presente':mine?.response==='absent'?'Assente':'In attesa'}`:'Seleziona il tuo nickname per confermare.';
 setAttendanceChoiceState($('#attendance-yes'),$('#attendance-no'),attDriver.value?mine?.response:null);
}
async function saveAttendance(response){const race=attendanceRace(),driver=Number(attDriver.value);if(!race||!driver)return $('#attendance-message').textContent='Seleziona prima il tuo nickname.';if(deadlinePassed(race))return $('#attendance-message').textContent='Termine per le conferme scaduto.';
 try{await request('/rest/v1/hydra_attendance?on_conflict=race_id,driver_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({race_id:race.id,driver_id:driver,response})});$('#attendance-message').textContent='Risposta salvata correttamente.';data.hydra_attendance=await request('/rest/v1/hydra_attendance?select=*');renderAttendance()}catch(e){$('#attendance-message').textContent='Salvataggio non riuscito: '+e.message}}
attLeague.onchange=()=>{attDriver.value='';$('#attendance-message').textContent='';renderAttendance()};attDriver.onchange=renderAttendance;
$('#attendance-yes').onclick=()=>saveAttendance('present');$('#attendance-no').onclick=()=>saveAttendance('absent');
function renderAttendanceAdmin(){if(!token)return;const select=$('#admin-att-race'),old=select.value;const races=seriesRaces.filter(r=>r.status==='scheduled'&&r.session_type!=='sprint'&&publicSeries.some(series=>series.status==='active'&&String(series.id)===String(r.series_id))).sort((a,b)=>(a.race_date||'9999').localeCompare(b.race_date||'9999'));
 select.innerHTML='<option value="">Seleziona una gara programmata</option>'+races.map(r=>`<option value="${r.id}">${esc((publicSeries.find(series=>String(series.id)===String(r.series_id))?.name||'')+' · R'+r.round_number+' · '+r.circuit+' · '+(r.league==='U'?'Griglia unica':'Lega '+r.league)+' · '+(r.race_date||'data mancante'))}</option>`).join('');if(races.some(r=>String(r.id)===old))select.value=old;updateAdminAttendanceRace();renderAdminAttendanceSummary()}
function updateAdminAttendanceRace(){const race=seriesRaces.find(r=>String(r.id)===$('#admin-att-race').value);const sel=$('#admin-att-driver');sel.innerHTML='<option value="">Seleziona pilota</option>'+((race?attendanceDrivers(race,race.league,race.league!=='U'):[]).map(d=>`<option value="${d.id}">${esc(d.gamertag)}</option>`).join(''));const saved=race&&attDeadline(race);$('#admin-att-deadline').value=saved?new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(saved)).replace(' ','T'):(race?.race_date?race.race_date+'T18:00':'');renderAdminAttendanceSummary()}
$('#admin-att-race').onchange=updateAdminAttendanceRace;
// Convert a Rome wall-clock date to UTC, accounting for DST independently of the browser time zone.
function romeToIso(local){let guess=Date.parse(local+':00Z');for(let i=0;i<3;i++){const shown=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(guess)).replace(' ','T');guess+=Date.parse(local+':00Z')-Date.parse(shown+':00Z')}return new Date(guess).toISOString()}
$('#admin-att-save-deadline').onclick=async()=>{const raceId=Number($('#admin-att-race').value),v=$('#admin-att-deadline').value;if(!raceId||!v)return $('#admin-att-message').textContent='Seleziona gara e scadenza.';try{await request('/rest/v1/hydra_attendance_settings?on_conflict=race_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({race_id:raceId,deadline_at:romeToIso(v)})});$('#admin-att-message').textContent='Scadenza salvata.';await load()}catch(e){$('#admin-att-message').textContent='Errore: '+e.message}};
$('#admin-att-save-response').onclick=async()=>{const raceId=Number($('#admin-att-race').value),driverId=Number($('#admin-att-driver').value),response=$('#admin-att-response').value;if(!raceId||!driverId)return $('#admin-att-message').textContent='Seleziona gara e pilota.';try{await request('/rest/v1/hydra_attendance?on_conflict=race_id,driver_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({race_id:raceId,driver_id:driverId,response})});$('#admin-att-message').textContent='Presenza aggiornata.';await load()}catch(e){$('#admin-att-message').textContent='Errore: '+e.message}};

// Hydra 2.2: administrative attendance summary, filters and CSV export.
function adminAttendanceRows(){
 const race=seriesRaces.find(r=>String(r.id)===$('#admin-att-race').value);
 if(!race)return [];
 const responses=new Map((data.hydra_attendance||[]).filter(a=>a.race_id===race.id).map(a=>[String(a.driver_id),a.response]));
 return attendanceDrivers(race,race.league,race.league!=='U').map(d=>({
   nickname:d.gamertag,teamId:d.team_id,team:nameOf('hydra_teams',d.team_id)||'Senza scuderia',
   status:responses.get(String(d.id))||'pending'
 })).sort((a,b)=>a.nickname.localeCompare(b.nickname,'it',{sensitivity:'base'}));
}
function filteredAdminAttendanceRows(){
 const status=$('#admin-att-filter-status').value,team=$('#admin-att-filter-team').value;
 return adminAttendanceRows().filter(r=>(status==='all'||r.status===status)&&(team==='all'||String(r.teamId)===team));
}
function renderAdminAttendanceSummary(){
 const box=$('#admin-att-summary');if(!box)return;
 const race=seriesRaces.find(r=>String(r.id)===$('#admin-att-race').value);
 box.hidden=!race;if(!race)return;
 const all=adminAttendanceRows(),teamSelect=$('#admin-att-filter-team'),previous=teamSelect.value;
 const byTeam=attendanceUsesTeams(race);
 teamSelect.parentElement.hidden=!byTeam;
 teamSelect.parentElement.style.display=byTeam?'':'none';
 $('#admin-att-team-heading').hidden=!byTeam;
 const teamOptions=[...new Map(all.map(r=>[String(r.teamId),r.team])).entries()].sort((a,b)=>a[1].localeCompare(b[1],'it'));
 teamSelect.innerHTML='<option value="all">Tutte le scuderie</option>'+teamOptions.map(([id,name])=>`<option value="${esc(id)}">${esc(name)}</option>`).join('');
 teamSelect.value=byTeam&&teamOptions.some(([id])=>id===previous)?previous:'all';
 const n=status=>all.filter(r=>r.status===status).length;
 $('#admin-att-counts').innerHTML=`<div><strong>${n('present')}</strong><span>Presenti</span></div><div><strong>${n('absent')}</strong><span>Assenti</span></div><div><strong>${n('pending')}</strong><span>In attesa</span></div>`;
 renderAdminAttendanceTable();
}
function renderAdminAttendanceTable(){
 const rows=filteredAdminAttendanceRows();
 const byTeam=!$('#admin-att-team-heading').hidden;
 $('#admin-att-table-info').textContent=`${rows.length} piloti visualizzati su ${adminAttendanceRows().length}`;
 $('#admin-att-table-body').innerHTML=rows.length?rows.map(r=>`<tr><td>${esc(r.nickname)}</td>${byTeam?`<td>${esc(r.team)}</td>`:''}<td><span class="admin-att-state ${r.status}">${r.status==='present'?'Presente':r.status==='absent'?'Assente':'In attesa'}</span></td></tr>`).join(''):`<tr><td colspan="${byTeam?3:2}">Nessun pilota corrisponde ai filtri.</td></tr>`;
}
$('#admin-att-filter-status').onchange=renderAdminAttendanceTable;
$('#admin-att-filter-team').onchange=renderAdminAttendanceTable;
$('#admin-att-export').onclick=()=>{
 const race=seriesRaces.find(r=>String(r.id)===$('#admin-att-race').value);
 if(!race)return;
 const csvCell=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
 const byTeam=attendanceUsesTeams(race);
 const rows=[['Nickname',...(byTeam?['Scuderia']:[]),'Lega','Stato'],...filteredAdminAttendanceRows().map(r=>[r.nickname,...(byTeam?[r.team]:[]),race.league==='U'?'Griglia unica':race.league,r.status==='present'?'Presente':r.status==='absent'?'Assente':'In attesa'])];
 const csv='\uFEFF'+rows.map(row=>row.map(csvCell).join(';')).join('\r\n');
 const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'}),url=URL.createObjectURL(blob),link=document.createElement('a');
 link.href=url;link.download=`Hydra_Presenze_${race.league}_${race.race_date||'gara'}.csv`;
 document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
};


function renderRosterAdmin(teamId){
 if(!token)return;
 const teams=data.hydra_teams||[],drivers=data.hydra_drivers||[],sel=$('#roster-team'),prev=teamId??sel.value;
 sel.innerHTML=teams.map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join('');
 sel.value=prev;
 const team=teams.find(t=>String(t.id)===sel.value);if(!team)return;
 const current=drivers.filter(d=>d.team_id===team.id);
 const candidates=drivers.filter(d=>!d.archived).sort((a,b)=>a.gamertag.localeCompare(b.gamertag,'it'));
 $('#roster-current').innerHTML=['A','B'].map(league=>{
  const members=current.filter(driver=>!driver.archived&&driver.league===league);
  return `<section class="admin-league-card admin-league-card-${league.toLowerCase()}">
   <h4>Lega ${league} <small>${members.length}/2 titolari</small></h4>
   <div class="admin-league-seats">${[1,2].map(seat=>{
    const driver=members.find(member=>Number(member.roster_seat)===seat);
    const options=driver?[driver]:candidates.filter(candidate=>candidate.league===league);
    return `<div class="admin-league-seat"><label><span>Posto ${league}${seat}</span>
     <select aria-label="Posto ${league}${seat}" data-seat-number="${seat}" data-seat-league="${league}" data-current-driver="${esc(driver?.id??'')}">
      <option value="">Posto libero</option>
      ${options.map(option=>`<option value="${esc(option.id)}" ${option===driver?'selected':''}>${esc(option.gamertag)}${driver?'':` · ${esc(teams.find(t=>t.id===option.team_id)?.name||'WILD')}`}</option>`).join('')}
     </select></label><div data-roster-pu="${rosterPowerUnitSlots[league][seat]}"></div></div>`;
   }).join('')}</div>
  </section>`;
 }).join('');
 $('#roster-current').querySelectorAll('[data-seat-league]').forEach(control=>{
  control.onchange=()=>saveRosterSeat(control,team);
 });
 renderTeamPowerUnits(team);
 $('#roster-tp').value=team.team_principal_name||drivers.find(d=>d.id===team.team_principal_driver_id)?.gamertag||'';
}
async function rosterPatch(path,payload){const rows=await request(path,{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify(payload)});if(!Array.isArray(rows)||rows.length!==1)throw Error('Aggiornamento non confermato. Controlla i permessi.')}
let rosterSeatSaving=false;
async function saveRosterSeat(control,team){
 const previous=control.dataset.currentDriver;
 const next=control.value;
 const league=control.dataset.seatLeague;
 const seat=Number(control.dataset.seatNumber);
 control.value=previous;
 if(rosterSeatSaving||$('#roster-team').value!==String(team.id)||next===previous)return;
 const drivers=data.hydra_drivers||[];
 const driver=drivers.find(item=>String(item.id)===(previous||next));
 const releasing=Boolean(previous);
 if(!driver||driver.archived||driver.league!==league)return;
 if(releasing&&(next||driver.team_id!==team.id||Number(driver.roster_seat)!==seat))return;
 const status=$('#roster-message');
 const source=(data.hydra_teams||[]).find(item=>item.id===driver.team_id);
 const moving=source?.id===team.id&&!releasing;
 const question=releasing?`Svincolare ${driver.gamertag}? Diventerà WILD.`
  :moving?`Spostare ${driver.gamertag} al Posto ${seat} della Lega ${league}?`
  :source?`Trasferire ${driver.gamertag} da ${source.name} a ${team.name}?`
  :`Ingaggiare ${driver.gamertag} in ${team.name}?`;
 if(!confirm(question))return;
 rosterSeatSaving=true;
 const controls=$('#roster-current').querySelectorAll('[data-seat-league]');
 controls.forEach(select=>select.disabled=true);
 const teamFilter=driver.team_id==null?'is.null':`eq.${driver.team_id}`;
 const seatFilter=driver.roster_seat==null?'is.null':`eq.${driver.roster_seat}`;
 try{
  await rosterPatch(`/rest/v1/hydra_drivers?id=eq.${driver.id}&team_id=${teamFilter}&league=eq.${league}&roster_seat=${seatFilter}&archived=eq.false`,
   {team_id:releasing?null:team.id,roster_seat:releasing?null:seat});
  if(!moving&&source?.team_principal_driver_id===driver.id){
   await rosterPatch(`/rest/v1/hydra_teams?id=eq.${source.id}&team_principal_driver_id=eq.${driver.id}`,{team_principal_driver_id:null});
  }
  status.textContent=releasing?'Pilota svincolato.':moving?'Posto aggiornato.':source?'Trasferimento completato.':'Ingaggio completato.';
 }catch(error){
  status.textContent=error.message;
 }finally{
  await load();
  rosterSeatSaving=false;
  controls.forEach(select=>select.disabled=false);
 }
}
$('#roster-save-tp').onclick=async()=>{
 const id=Number($('#roster-team').value),v=$('#roster-tp').value.trim();
 if(!id)return;
 if(v.length>80)return $('#roster-message').textContent='Nickname troppo lungo (massimo 80 caratteri).';
 try{await rosterPatch(`/rest/v1/hydra_teams?id=eq.${id}`,{team_principal_name:v||null,team_principal_driver_id:null});$('#roster-message').textContent='Team Principal aggiornato.';await load()}catch(e){$('#roster-message').textContent=e.message}
};
