'use strict';
(()=>{
  const box=document.getElementById('gearDeck'), select=document.getElementById('pilotFit');
  const sector=document.getElementById('sectorArt');
  window.addEventListener('rift:outfit',({detail:{map,outfit}})=>{
    const src='./gear/arena-'+map+'.webp';
    if(sector.getAttribute('src')!==src)sector.src=src;
    for(const n of box.querySelectorAll('[data-note]'))n.hidden=Number(n.dataset.idx)!==(n.dataset.note==='arena'?map:outfit);
    for(const b of box.querySelectorAll('[data-fit]'))b.setAttribute('aria-pressed',String(Number(b.dataset.idx)===outfit));
  });
  for(const b of box.querySelectorAll('[data-fit]'))b.addEventListener('click',()=>{
    select.value=b.dataset.idx;
    select.dispatchEvent(new Event('change',{bubbles:true}));
  });
})();
