(()=>{
const d=document, html=d.documentElement, $=(s,c=d)=>c.querySelector(s), $$=(s,c=d)=>[...c.querySelectorAll(s)];
const compact=matchMedia('(max-width:1024px)');
const calm=()=>html.classList.contains('still');

/* large title collapses into the bar, as on a phone */
const top=$('.top'), h1=$('main h1:not(.sr)');
const small=d.createElement('span');small.className='bar-title';small.setAttribute('aria-hidden','true');
small.textContent=d.body.dataset.page==='index'?'SXN':d.title.split(/[|,]/)[0].trim();top.append(small);
const collapse=()=>top.classList.toggle('scrolled',h1?h1.getBoundingClientRect().bottom<70:scrollY>60);
addEventListener('scroll',collapse,{passive:true});collapse();

/* sheets: slide up, drag down to dismiss */
function open(s){if(s.open)return;s.classList.remove('closing');s.style.translate='';s.showModal();html.classList.add('sheeted')}
function close(s){if(!s.open||s.classList.contains('closing'))return;const end=()=>{s.classList.remove('closing');s.style.translate='';s.close()};
  if(calm())return end();s.classList.add('closing');setTimeout(end,260)}
$$('.sheet').forEach(s=>{
  s.addEventListener('close',()=>html.classList.remove('sheeted'));
  s.addEventListener('cancel',e=>{e.preventDefault();close(s)});
  s.addEventListener('click',e=>{if(e.target===s||e.target.closest('[data-close]'))close(s)});
  const grab=$('.grab',s);let y0=null,dy=0,t0=0;
  grab.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;y0=e.clientY;dy=0;t0=e.timeStamp;grab.setPointerCapture(e.pointerId);s.style.transition='none'});
  grab.addEventListener('pointermove',e=>{if(y0===null)return;dy=Math.max(0,e.clientY-y0);s.style.translate=`0 ${dy}px`});
  const drop=e=>{if(y0===null)return;y0=null;s.style.transition='';if(dy>110||dy/(e.timeStamp-t0)>.6)close(s);else s.style.translate=''};
  grab.addEventListener('pointerup',drop);grab.addEventListener('pointercancel',drop);
});

/* tab bar */
const more=$('#more');
$('[data-tab=more]').onclick=()=>open(more);
$('[data-tab=search]').onclick=()=>$('[data-search]').click();
const dark=$('[data-dark]'), motion=$('[data-motion]');
const sync=()=>{dark.setAttribute('aria-checked',html.classList.contains('dark'));motion.setAttribute('aria-checked',!calm())};
dark.onclick=()=>{$('[data-theme]').click();sync()};
motion.onclick=()=>{$('[data-still]').click();sync()};sync();
$('[data-install]').onclick=()=>{$('#install-note').hidden=false};
$$('a',more).forEach(a=>a.addEventListener('click',()=>close(more)));
const search=$('.search');
search.addEventListener('click',e=>{if(e.target===search)search.close()});
addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();search.open||$('[data-search]').click()}});

/* project quick look */
const peek=$('#peek');
$$('.spread').forEach(card=>{card.addEventListener('click',e=>{
  if(!compact.matches||e.metaKey||e.ctrlKey)return;
  if(card.closest('.list')&&!e.target.closest('a'))return;
  if(e.target.closest('canvas')&&$('canvas',card).dataset.art==='park')return; // the car park is playable
  e.preventDefault();
  const link=$('h3 a',card), from=$('canvas',card), to=$('canvas',peek), g=to.getContext('2d');
  g.clearRect(0,0,to.width,to.height);
  if(from.width&&from.height){const k=Math.max(to.width/from.width,to.height/from.height);g.drawImage(from,(to.width-from.width*k)/2,(to.height-from.height*k)/2,from.width*k,from.height*k)}
  $('h3',peek).textContent=link.textContent;$('p',peek).textContent=$('.stand',card).textContent;
  $('a.btn',peek).href=link.href;peek.style.setProperty('--c',card.style.getPropertyValue('--c'));
  open(peek);
})});

/* cards or list on the work page */
const seg=$('.segment');
if(seg){const set=v=>{$('.features').classList.toggle('list',v==='list');$$('button',seg).forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===v));seg.dataset.on=v;try{localStorage.setItem('sxn-view',v)}catch{}};
  $$('button',seg).forEach(b=>b.onclick=()=>set(b.dataset.view));let v='cards';try{v=localStorage.getItem('sxn-view')||v}catch{}set(v)}

/* the tab bar steps aside while driving */
const game=$('#game');
if(game)new MutationObserver(()=>html.classList.toggle('driving',game.classList.contains('playing'))).observe(game,{attributes:true,attributeFilter:['class']});

/* light that follows the pointer over cards */
$$('.card').forEach(c=>c.addEventListener('pointermove',e=>{const r=c.getBoundingClientRect();c.style.setProperty('--mx',e.clientX-r.left+'px');c.style.setProperty('--my',e.clientY-r.top+'px')}));

/* front page: the moving hero, which can be stopped */
const clip=$('.cine video'), hold=$('.cine-pause');
if(clip){let wanted=!calm();
  const apply=()=>{const on=wanted&&!calm()&&!d.hidden;on?clip.play().catch(()=>{}):clip.pause();hold.textContent=wanted&&!calm()?'Pause video':'Play video';hold.setAttribute('aria-pressed',!wanted)};
  hold.onclick=()=>{if(calm()){$('[data-still]').click();wanted=true}else wanted=!wanted;apply()};
  new IntersectionObserver(([e])=>e.isIntersecting?apply():clip.pause()).observe(clip);
  addEventListener('motionchange',apply);d.addEventListener('visibilitychange',apply);apply()}

/* project index: the preview follows the pointer or keyboard */
$$('.index li').forEach((li,i)=>{const show=()=>{$$('.index li').forEach((x,j)=>x.classList.toggle('on',i===j));$$('.previews .art').forEach((x,j)=>x.classList.toggle('on',i===j))};
  li.addEventListener('pointerenter',show);li.addEventListener('focusin',show)});

/* section shortcuts on a project page */
$$('[data-jump]').forEach(b=>b.onclick=()=>{const t=$$('.sections .topic')[b.dataset.jump];t.open=true;t.scrollIntoView({behavior:calm()?'auto':'smooth',block:'center'});$('summary',t).focus({preventScroll:true})});
})();
