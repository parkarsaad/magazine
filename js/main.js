(()=>{
const d=document, html=d.documentElement, $=(s,c=d)=>c.querySelector(s), $$=(s,c=d)=>[...c.querySelectorAll(s)];
const root=d.body.dataset.root;
const calm=()=>html.classList.contains('still');
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
$$('[data-year]').forEach(e=>e.textContent=new Date().getFullYear());

// menu
const burger=$('.burger');
const menu=open=>{d.body.classList.toggle('menu',open);burger.setAttribute('aria-expanded',open)};
burger.onclick=()=>menu(!d.body.classList.contains('menu'));
addEventListener('keydown',e=>e.key==='Escape'&&menu(false));

// search
const box=$('.search'), q=$('input',box), out=$('.results',box);
$('[data-search]').onclick=()=>{menu(false);box.showModal();q.focus()};
q.oninput=()=>{
  const v=q.value.trim().toLowerCase(); out.textContent=''; if(!v)return;
  const hits=(window.INDEX||[]).filter(r=>(r[0]+' '+r[2]).toLowerCase().includes(v)).slice(0,12);
  for(const [t,u] of hits){const a=d.createElement('a');a.href=root+u;a.textContent=t;out.append(a)}
  if(!hits.length)out.textContent='No matches. Try a project name.';
};
q.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('a',out)?.click()}};

// light and dark
const theme=$('[data-theme]');
const shade=()=>{const on=html.classList.contains('dark');theme.textContent=on?'Light':'Dark';theme.setAttribute('aria-pressed',on);theme.setAttribute('aria-label','Dark mode');$('meta[name=theme-color]').content=on?'#0d0f15':'#e9ebef'};
theme.onclick=()=>{html.classList.toggle('dark');try{localStorage.setItem('sxn-theme',html.classList.contains('dark')?'dark':'light')}catch{}shade()};
shade();

// the film plays only when asked for
const film=$('.film');
if(film){const v=$('video',film);
  const play=()=>{if(!film.open)film.showModal();v.play().catch(()=>{})};
  $$('[data-film]').forEach(b=>b.onclick=play);
  if(location.hash==='#film')play();
  addEventListener('hashchange',()=>location.hash==='#film'&&play());
  film.addEventListener('close',()=>v.pause());
  film.addEventListener('click',e=>e.target===film&&film.close());
}

// pause animation
const still=$('[data-still]');
const paint=()=>{const on=html.classList.contains('still');still.setAttribute('aria-pressed',on);still.textContent=on?'Play animation':'Pause animation'};
still.onclick=()=>{html.classList.toggle('still');try{localStorage.setItem('sxn-still',html.classList.contains('still')?'1':'0')}catch{}paint();size();dispatchEvent(new Event('motionchange'))};
paint();

// reveal on scroll
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -8% 0px'});
$$('.rv,.timeline .stop').forEach(e=>io.observe(e));

// the magazine
const mag=$('.mag'), stage=$('.stage');
if(mag){
  const toggles=$$('[data-open]');
  toggles.forEach(b=>b.addEventListener('click',()=>{
    const open=mag.classList.toggle('open');
    $('.actions [data-open]').textContent=open?'Close the issue':'Open the issue';
    $('.actions [data-open]').setAttribute('aria-pressed',open);
    if(open&&b.closest('.intro')&&innerWidth<900)stage.scrollIntoView({block:'center'});
  }));
  stage.addEventListener('pointermove',e=>{
    if(calm()||e.pointerType==='touch')return;
    const r=stage.getBoundingClientRect(), x=(e.clientX-r.left)/r.width-.5, y=(e.clientY-r.top)/r.height-.5;
    mag.style.setProperty('--rx',x*(mag.classList.contains('open')?6:22)+'deg');
    mag.style.setProperty('--ry',-y*12+'deg');
    mag.style.setProperty('--gx',50-x*140+'%');
  });
  stage.addEventListener('pointerleave',()=>['--rx','--ry','--gx'].forEach(p=>mag.style.removeProperty(p)));
}

// scroll-linked motion
const reel=$('.reel'), track=$('.reel .track'), bar=$('.progress'), line=$('.timeline'), spine=$('.spine'), stretch=$$('[data-stretch]');
let travel=0;
function size(){
  if(!reel)return;
  track.style.removeProperty('--x');
  travel=Math.max(0,track.scrollWidth-innerWidth);
  reel.style.setProperty('--h',travel+innerHeight+'px');
  update();
}
function update(){
  const max=html.scrollHeight-innerHeight;
  bar.style.transform=`scaleX(${max>0?scrollY/max:0})`;
  if(calm())return;
  if(reel){const p=clamp(-reel.getBoundingClientRect().top/(travel||1));track.style.setProperty('--x',-p*travel+'px')}
  if(line){const r=line.getBoundingClientRect();spine.style.setProperty('--p',clamp((innerHeight*.65-r.top)/r.height))}
  for(const el of stretch){
    if(el.matches('.hero h1')){el.style.setProperty('--s',1-clamp(scrollY/innerHeight));continue}
    const r=el.getBoundingClientRect(); if(r.bottom<0||r.top>innerHeight)continue;
    el.style.setProperty('--s',clamp((innerHeight-r.top)/(innerHeight*.6)));
  }
}
let tick=0; addEventListener('scroll',()=>{if(!tick){tick=1;requestAnimationFrame(()=>{tick=0;update()})}},{passive:true});
addEventListener('resize',size); d.fonts.ready.then(size); size();
// keyboard users: bring a focused feature into view above the stack
$$('.spread a').forEach(a=>a.addEventListener('focus',()=>a.matches(':focus-visible')&&a.closest('.spread').scrollIntoView({block:'nearest'})));

// cursor ring and magnetic buttons (mouse only)
if(matchMedia('(pointer:fine)').matches){
  const c=d.createElement('div');c.className='cursor';c.setAttribute('aria-hidden','true');d.body.append(c);
  let x=0,y=0,cx=0,cy=0,run=false;
  const follow=()=>{cx+=(x-cx)*.22;cy+=(y-cy)*.22;c.style.translate=`${cx}px ${cy}px`;run=Math.abs(x-cx)+Math.abs(y-cy)>.3;if(run)requestAnimationFrame(follow)};
  addEventListener('pointermove',e=>{x=e.clientX;y=e.clientY;c.classList.toggle('on',!calm());c.classList.toggle('big',!!e.target.closest('a,button,summary'));if(!run){run=true;follow()}});
  html.addEventListener('pointerleave',()=>c.classList.remove('on'));
  $$('.magnet').forEach(m=>{
    m.addEventListener('pointermove',e=>{if(calm())return;const r=m.getBoundingClientRect();m.style.translate=`${(e.clientX-r.left-r.width/2)*.2}px ${(e.clientY-r.top-r.height/2)*.35}px`});
    m.addEventListener('pointerleave',()=>m.style.translate='');
  });
}
})();
