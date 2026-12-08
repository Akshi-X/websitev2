/* Unified event search, date and organizer filters for timeline and gallery. */
(() => {
 'use strict';
 const container=document.querySelector('.alternating-timeline'); if(!container)return;
 const timeline=[...container.querySelectorAll('.timeline-entry[data-event-scope]')];
 const gallery=[...document.querySelectorAll('.gallery-event-card[data-event-scope]')];
 const byLink=new Map(timeline.map(x=>[x.querySelector('a').getAttribute('href'),x]));
 const scopeButtons=[...document.querySelectorAll('[data-scope-filter]')], categoryButtons=[...document.querySelectorAll('.acm-category-tabs [data-category]')];
 const search=document.querySelector('#event-search'),year=document.querySelector('#event-year'),order=document.querySelector('#event-order'),reset=document.querySelector('#event-reset');
 let scope='all',category='all';
 const years=[...new Set(timeline.map(x=>x.dataset.year))].sort().reverse();
 for(const y of years){const option=document.createElement('option');option.value=y;option.textContent=y;year.append(option);}
 const url=new URL(location.href);search.value=url.searchParams.get('search')||'';
 const months=['Date not confirmed','January','February','March','April','May','June','July','August','September','October','November','December'];
 const terms=()=>search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
 const match=(x)=> (scope==='all'||x.dataset.eventScope===scope)&&(year.value==='all'||x.dataset.year===year.value)&&terms().every(t=>[...x.querySelectorAll(".entry-title,.entry-date,.entry-desc,.acm-role")].map(el=>el.textContent).join(" ").toLowerCase().split(/[^\p{L}\p{N}]+/u).some(word=>t.length<=3?word===t:word.startsWith(t)));
 function update(){
  container.querySelectorAll('.archive-month').forEach(x=>x.remove());
  const sorted=[...timeline].sort((a,b)=>(order.value==='oldest'?1:-1)*a.dataset.sort.localeCompare(b.dataset.sort));
  let group='',n=0,g=0;
  for(const e of sorted){const show=match(e);e.hidden=!show;if(show){const k=e.dataset.year+'-'+e.dataset.month;if(k!==group){group=k;const h=document.createElement('h3');h.className='archive-month';h.textContent=months[Number(e.dataset.month)]+' '+e.dataset.year;container.append(h);}e.classList.toggle('left',n%2===0);e.classList.toggle('right',n%2!==0);n++;}container.append(e);}
  for(const card of gallery){const e=byLink.get(card.getAttribute('href'));const show=Boolean(e&&match(e))&&(category==='all'||(card.dataset.category||'').split(/\s+/).includes(category));card.hidden=!show;if(show)g++;}
  for(const b of scopeButtons){const a=b.dataset.scopeFilter===scope;b.classList.toggle('active',a);b.setAttribute('aria-pressed',String(a));}
  for(const b of categoryButtons){const a=b.dataset.category===category;b.classList.toggle('active',a);b.setAttribute('aria-pressed',String(a));}
  document.querySelectorAll('[data-scope-status]').forEach(x=>x.textContent=n?`${n} of ${timeline.length} events`:'No matching events. Try another search or reset filters.');
  document.querySelectorAll('[data-gallery-status]').forEach(x=>x.textContent=g?`${g} event${g===1?'':'s'}`:'No events match these filters.');
 }
 scopeButtons.forEach(b=>b.addEventListener('click',()=>{scope=b.dataset.scopeFilter;update();}));
 categoryButtons.forEach(b=>b.addEventListener('click',()=>{category=b.dataset.category;update();}));
 search.addEventListener('input',update);year.addEventListener('change',update);order.addEventListener('change',update);
 reset.addEventListener('click',()=>{scope=category='all';search.value='';year.value='all';order.value='newest';update();search.focus();});
 update();
})();
