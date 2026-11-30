/* Hydra Esports 4.2.0 — presentation only; no API calls or database writes. */
(()=>{'use strict';
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const home=document.getElementById('home');
 const raceDetails=home?.querySelector('.race-details');
 if(raceDetails){const el=document.createElement('div');el.className='hydra-countdown';el.id='hydra-countdown';el.setAttribute('aria-label','Conto alla rovescia per il prossimo Gran Premio');raceDetails.insertBefore(el,raceDetails.querySelector('.gold'));}
 const revealObserver=('IntersectionObserver' in window)?new IntersectionObserver(entries=>{entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('hydra-revealed');revealObserver.unobserve(e.target);}})},{threshold:.06,rootMargin:'0px 0px 35px 0px'}):null;
 function reveal(root){if(!root||reduced.matches)return;const nodes=[];if(root.matches?.('.calendar-card,.cards article,.standings-card,.hydra-standings tbody tr,.home-table tbody tr,.resource-team-card,.calendar-result-panel,.hydra-podium'))nodes.push(root);root.querySelectorAll?.('.calendar-card,.cards article,.standings-card,.hydra-standings tbody tr,.home-table tbody tr,.resource-team-card,.calendar-result-panel,.hydra-podium').forEach(n=>nodes.push(n));nodes.forEach((n,i)=>{if(n.dataset.hydraFx)return;n.dataset.hydraFx='1';n.classList.add('hydra-reveal');n.style.setProperty('--hydra-delay',`${Math.min(i%12,8)*45}ms`);if(revealObserver)revealObserver.observe(n);else n.classList.add('hydra-revealed');});}
 function updateCountdown(){const target=document.getElementById('hydra-countdown');if(!target)return;try{const races=(typeof data!=='undefined'&&data.hydra_races)||[];const now=new Date();const parts=new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);const part=t=>parts.find(p=>p.type===t)?.value;const today=part('year')+'-'+part('month')+'-'+part('day');const next=races.filter(r=>r.race_date&&String(r.race_date).slice(0,10)>=today&&r.status!=='official').sort((a,b)=>String(a.race_date).localeCompare(String(b.race_date)))[0];if(!next){target.hidden=true;return;}const [y,m,d]=String(next.race_date).slice(0,10).split('-').map(Number);const days=Math.round((Date.UTC(y,m-1,d)-Date.UTC(Number(part('year')),Number(part('month'))-1,Number(part('day'))))/86400000);target.hidden=false;target.innerHTML=`<span class="hydra-countdown-label">VERSO IL PROSSIMO GP</span><strong>${days===0?'OGGI':days===1?'DOMANI':days+' GIORNI'}</strong><small>ROUND ${String(next.round_number).padStart(2,'0')} · LEGA ${String(next.league||'').replace(/[^AB]/g,'')}</small>`;}catch(e){target.hidden=true;}}
 function addPodiums(){document.querySelectorAll('#calendar-detail .calendar-result-panel').forEach(panel=>{if(panel.querySelector('.hydra-podium'))return;const table=panel.querySelector('.calendar-results-scroll tbody');if(!table)return;const rows=[...table.querySelectorAll('tr')].slice(0,3);const people=rows.map((tr,i)=>{const cells=tr.querySelectorAll('td');const pos=parseInt(cells[0]?.textContent||'',10);if(pos!==i+1)return null;return {pos,name:cells[1]?.textContent?.trim()||'Pilota',team:cells[2]?.textContent?.trim()||''};}).filter(Boolean);if(!people.length)return;const podium=document.createElement('div');podium.className='hydra-podium';podium.setAttribute('aria-label','Podio della gara');people.forEach(p=>{const card=document.createElement('div');card.className='hydra-podium-place hydra-podium-'+p.pos;const medal=document.createElement('span');medal.className='hydra-podium-medal';medal.textContent=['🥇','🥈','🥉'][p.pos-1];const name=document.createElement('strong');name.textContent=p.name;const team=document.createElement('small');team.className='hydra-podium-team';
 const logo=hydraTeamLogo(p.team);
 if(logo){
  team.setAttribute('role','img');
  team.setAttribute('aria-label',p.team);
  team.title=p.team;
  team.innerHTML=hydraTeamMark({name:p.team});
 }else{
  team.textContent=p.team;
 }
 card.append(medal,name,team);podium.append(card);});const state=panel.querySelector('.calendar-result-state');if(state)state.after(podium);else panel.prepend(podium);reveal(podium);});}
 let pending=false;function refresh(){pending=false;reveal(document.querySelector('.page.active'));updateCountdown();addPodiums();}
 const observer=new MutationObserver(records=>{if(records.some(r=>r.addedNodes.length&&[...r.addedNodes].some(n=>n.nodeType===1&&!n.classList?.contains('hydra-podium')&&!n.classList?.contains('hydra-podium-place')))&&!pending){pending=true;requestAnimationFrame(refresh);}});
 observer.observe(document.querySelector('main')||document.body,{childList:true,subtree:true});
 document.addEventListener('click',e=>{if(e.target.closest('[data-page],[data-go],[data-league],[data-home-league],[data-home-type],[data-calendar-result-league],[data-last-league]'))requestAnimationFrame(refresh);});
 if(reduced.matches)document.documentElement.classList.add('hydra-reduced-motion');
 refresh();window.addEventListener('focus',updateCountdown);
})();
