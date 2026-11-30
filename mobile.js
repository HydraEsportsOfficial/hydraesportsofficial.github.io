/* Hydra 4.2.1.23 - Mobile menu: Statistiche under Altro. */
(()=>{const more=document.getElementById('mobile-more-button'),menu=document.getElementById('mobile-more-menu'),back=document.getElementById('mobile-more-backdrop'),close=document.getElementById('mobile-more-close');if(!more||!menu)return;const extra=['statistics','teams','rules','admin'];const toggle=open=>{menu.hidden=!open;back.hidden=!open;more.setAttribute('aria-expanded',String(open));document.body.classList.toggle('mobile-menu-open',open)};more.addEventListener('click',()=>toggle(menu.hidden));close.addEventListener('click',()=>toggle(false));back.addEventListener('click',()=>toggle(false));document.addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false)});document.querySelectorAll('.mobile-bottom-nav [data-page],.mobile-more-menu [data-page]').forEach(b=>b.addEventListener('click',()=>{toggle(false);requestAnimationFrame(()=>{const id=b.dataset.page;document.querySelectorAll('.mobile-bottom-nav [data-page]').forEach(n=>n.classList.toggle('active',n.dataset.page===id));more.classList.toggle('active',extra.includes(id))})}));const originalPageLinks=document.querySelectorAll('.site-header [data-page],.site-header [data-go],main [data-go]');originalPageLinks.forEach(b=>b.addEventListener('click',()=>requestAnimationFrame(()=>{const active=document.querySelector('.page.active')?.id;document.querySelectorAll('.mobile-bottom-nav [data-page]').forEach(n=>n.classList.toggle('active',n.dataset.page===active));more.classList.toggle('active',extra.includes(active))})));})();

// Keep the Home navigation above the changing browser chrome on mobile.
(()=>{
 const nav=document.querySelector('.mobile-bottom-nav');
 const home=document.getElementById('home');
 const viewport=window.visualViewport;
 if(!nav||!home||!viewport)return;

 let frame=0;
 let offset=0;
 const schedule=()=>{
  if(frame)return;
  frame=requestAnimationFrame(()=>{
   frame=0;
   let next=0;
   if(home.classList.contains('active')&&viewport.scale===1&&nav.getClientRects().length){
    const unshiftedBottom=nav.getBoundingClientRect().bottom+offset;
    next=Math.max(0,Math.round(unshiftedBottom-viewport.offsetTop-viewport.height));
   }
   if(next===offset)return;
   nav.style.bottom=next?next+'px':'';
   offset=next;
  });
 };

 viewport.addEventListener('resize',schedule);
 viewport.addEventListener('scroll',schedule);
 window.addEventListener('resize',schedule);
 new MutationObserver(schedule).observe(home,{attributes:true,attributeFilter:['class']});
 schedule();
})();
