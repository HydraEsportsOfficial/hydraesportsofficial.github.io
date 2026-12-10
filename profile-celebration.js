function celebrateSeriesWinner(container, driver, drivers, seriesList, races) {
 const winnerIds = new Set(drivers.filter(entry => entry.gamertag === driver.gamertag).map(entry => String(entry.id)));
 const wonCompletedSeries = seriesList.some(series => {
  if (series.status === 'draft') return false;
  const goldSlots = series.format === 'single' ? ['U1'] : ['A1', 'B1'];
  if (!goldSlots.some(slot => winnerIds.has(String(series.honours?.[slot])))) return false;
  const sessions = races.filter(race => String(race.series_id) === String(series.id));
  return sessions.some(race => race.session_type !== 'sprint') &&
   sessions.every(race => race.status === 'official');
 });
 if (!wonCompletedSeries || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

 container.querySelector('.profile-fireworks')?.remove();
 const canvas = document.createElement('canvas');
 canvas.className = 'profile-fireworks';
 canvas.setAttribute('aria-hidden', 'true');
 canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483647';
 const context = canvas.getContext('2d');
 if (!context) return;
 container.append(canvas);

 const width = canvas.width = window.innerWidth;
 const height = canvas.height = window.innerHeight;
 const colors = ['#ffd375', '#fff0bd', '#65b8ff', '#e3efff'];
 const bursts = [[.2,.27,0],[.78,.22,.16],[.48,.21,.38],[.30,.42,.60],[.70,.39,.79]];
 const particles = bursts.flatMap(([x,y,delay]) => Array.from({length:28}, (_, index) => {
  const angle = index * Math.PI * 2 / 28;
  const speed = 44 + Math.random() * Math.min(115, width / 4);
  return {x:x*width,y:y*height,delay,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,color:colors[index % colors.length]};
 }));
 const start = performance.now();
 function frame(now) {
  const elapsed = (now - start) / 1000;
  if (!canvas.isConnected || elapsed >= 2.1) {
   canvas.remove();
   return;
  }
  context.clearRect(0,0,width,height);
  for (const particle of particles) {
   const age = elapsed - particle.delay;
   if (age < 0 || age > 1.15) continue;
   const x = particle.x + particle.vx * age;
   const y = particle.y + particle.vy * age + 55 * age * age;
   context.globalAlpha = 1 - age / 1.15;
   context.strokeStyle = particle.color;
   context.lineWidth = 2;
   context.beginPath();
   context.moveTo(x - particle.vx * .035,y - (particle.vy + 110 * age) * .035);
   context.lineTo(x,y);
   context.stroke();
  }
  requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
}
