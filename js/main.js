(async()=>{
const b=document.body,R=b.dataset.root,P=b.dataset.page,D="M80 15H20V50H80V85H20M120 15L180 85M180 15L120 85M220 85V15L280 85V15",H={"profile": ["Profile", "The person behind the record."], "work": ["Work", "Every project, documented."], "research": ["Research", "Questions, explorations and observations."], "technology": ["Technology", "Tools learned through use."], "journal": ["Journal", "Notes written while learning."], "timeline": ["Timeline", "Milestones, in order."], "experiments": ["Experiments", "Prototypes and creative code."], "archive": ["Archive", "Completed work and past records."], "contact": ["Contact", "Start a conversation."], "private": ["Private area", "Nothing private is stored here."]};
const logo=`<svg class="logo" viewBox="0 0 300 100" role="img" aria-label="SXN"><path d="${D}"/></svg>`;
const esc=s=>String(s).replace(/[&<>"]/g,c=>`&#${c.charCodeAt(0)};`);
const url=n=>R+(n==='home'?'index.html':`pages/${n}.html`);
const link=n=>`<a href="${url(n)}"${n===P?' aria-current="page"':''}>${n==='home'?'Home':H[n][0]}</a>`;
const nav=['home',...Object.keys(H)].map(link).join('');
b.insertAdjacentHTML('afterbegin',`<div id="bar"></div><header><a href="${url('home')}">${logo}</a><button id="sb">Search</button><button id="mb" aria-expanded="false">Menu</button><nav>${nav}</nav></header><main></main><footer>${logo}<p>A personal perspective. A documented journey.</p><nav>${nav}</nav><p>Contact and social links: to be added.</p><p>Privacy: this site sets no cookies and runs no analytics. It is hosted on GitHub Pages, which may log visits.</p><p>© ${new Date().getFullYear()} SXN</p></footer><button id="top">Back to top</button><dialog><input type="search" placeholder="Search SXN" aria-label="Search SXN"><div></div><button>Close</button></dialog>`);
const $=s=>document.querySelector(s),names=['projects','profile','research','technology','journal','timeline','experiments','archive'];
const data={};
await Promise.all(names.map(async n=>{try{data[n]=await(await fetch(`${R}data/${n}.json`)).json()}catch{data[n]=[]}}));
const href=(e,n)=>n==='projects'?`${R}projects/${e.id}.html`:`${url(n)}#${e.id}`;
const story=(e,n)=>`<article id="${esc(e.id)}" data-tags="${esc(e.tags.join('|'))}"><h3>${n==='projects'?`<a href="${href(e,n)}">${esc(e.title)}</a>`:esc(e.title)}</h3><p>${esc(e.description)}</p><small>${esc([e.category,e.date].filter(Boolean).join(', '))}</small>${e.cover?`<img src="${R+esc(e.cover)}" alt="" loading="lazy">`:''}</article>`;
const list=(n,a=data[n])=>a.length?a.map(e=>story(e,n)).join(''):'<p class="empty">No entries published yet.</p>';
const m=$('main'),pr=data.projects.find(e=>e.id===P);
if(P==='home'){m.innerHTML=`<section class="cover"><h1>A documented journey</h1><p>SXN records one person’s technical work, research, ideas and development.</p></section><section class="split"><h2>Featured</h2><div class="list">${list('projects',data.projects.filter(e=>e.featured))}</div></section><section class="split"><h2>Current focus</h2><div>${list('research',data.research.filter(e=>e.featured))}</div></section><section class="split"><h2>From the archive</h2><div>${list('archive',data.archive.slice(0,4))}</div></section>`}
else if(pr){m.innerHTML=`<h1>${esc(pr.title)}</h1><p>${esc(pr.description)}</p>`+['Introduction','Problem statement','Objectives','Research','Architecture','Technology stack','Development stages','Team contributions','Screenshots','Challenges','Results','Future development'].map((s,i)=>`<details${i?'':' open'}><summary>${s}</summary><p>${esc(pr.content[s]||'To be documented.')}</p></details>`).join('')}
else{const n=P==='work'?'projects':P;m.innerHTML=`<h1>${H[P][0]}</h1><p class="lede">${H[P][1]}</p>`;
if(P==='private')m.innerHTML+='<p>GitHub Pages serves every file publicly, so there is no password or hidden content. Keep private records out of this repository.</p>';
else if(P==='contact')m.innerHTML+='<p>Email and social links will be listed here.</p>';
else{const tags=[...new Set(data[n].flatMap(e=>e.tags))];m.innerHTML+=(tags.length>1?`<div class="tags">${['All',...tags].map(t=>`<button data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>`:'')+`<div class="list ${P}">${list(n)}</div>`}}
m.onclick=e=>{const t=e.target.dataset.t;if(t)m.querySelectorAll('article').forEach(a=>a.hidden=t!=='All'&&!a.dataset.tags.split('|').includes(t))};
$('#mb').onclick=e=>e.target.setAttribute('aria-expanded',b.classList.toggle('menu'));
const d=$('dialog'),q=d.querySelector('input');
$('#sb').onclick=()=>d.showModal();d.querySelector('button').onclick=()=>d.close();
q.oninput=()=>{const v=q.value.toLowerCase().trim();d.querySelector('div').innerHTML=!v?'':names.flatMap(n=>data[n].filter(e=>[e.title,e.description,...e.tags].join(' ').toLowerCase().includes(v)).map(e=>`<a href="${href(e,n)}">${esc(e.title)}</a>`)).join('')||'<p>No matches. Try another word.</p>'};
$('#top').onclick=()=>scrollTo(0,0);
addEventListener('scroll',()=>$('#bar').style.width=scrollY/(document.documentElement.scrollHeight-innerHeight||1)*100+'%');
if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView();
if(P==='home'&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!sessionStorage.getItem('sxn')){sessionStorage.setItem('sxn',1);intro()}
function intro(){
b.insertAdjacentHTML('beforeend','<div id="intro"><canvas></canvas><p>A personal perspective. A documented journey.</p><button>Skip intro</button></div>');
const o=$('#intro'),c=o.querySelector('canvas'),x=c.getContext('2d'),W=c.width=innerWidth,h=c.height=innerHeight,s=Math.min(W*.8,600)/300;
const t=document.createElement('canvas');t.width=300;t.height=100;const y=t.getContext('2d');y.lineWidth=12;y.stroke(new Path2D(D));
const px=y.getImageData(0,0,300,100).data,pts=[],g=W<700?5:4;
for(let i=0;i<300;i+=g)for(let j=0;j<100;j+=g)if(px[(j*300+i)*4+3]>128){const side=Math.random()<.5;pts.push({x:side?(Math.random()<.5?0:W):Math.random()*W,y:side?Math.random()*h:(Math.random()<.5?0:h),tx:W/2+(i-150)*s,ty:h/2+(j-50)*s,d:Math.random()*600,k:(Math.random()-.5)*200})}
let start,done;const end=()=>{if(done)return;done=1;o.classList.add('open');setTimeout(()=>o.remove(),900)};
o.querySelector('button').onclick=end;
requestAnimationFrame(function f(now){start??=now;const e=now-start;x.clearRect(0,0,W,h);x.fillStyle='#F3F0E9';
if(e>2600){x.shadowColor='#fff';x.shadowBlur=8;o.classList.add('tag')}
for(const p of pts){const u=Math.min(1,Math.max(0,(e-p.d)/2000)),z=1-(1-u)**3;x.fillRect(p.x+(p.tx-p.x)*z+Math.sin(z*Math.PI)*p.k,p.y+(p.ty-p.y)*z,2.5,2.5)}
if(e>4500)end();if(!done)requestAnimationFrame(f)})}
})();
