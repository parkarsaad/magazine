// Live artwork drawn on canvas. Nothing here is real project data.
(()=>{
const html=document.documentElement;
const calm=()=>html.classList.contains('still');
const rnd=(a,b)=>a+Math.random()*(b-a);
const box=(g,x,y,w,h,r,fill)=>{g.beginPath();g.roundRect(x,y,w,h,r);if(fill){g.fillStyle=fill;g.fill()}};

/* value noise */
const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);
  return (hash(i,j)*(1-a)+hash(i+1,j)*a)*(1-b)+(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a)*b};
const fbm=(x,y)=>noise(x,y)*.55+noise(x*2.1,y*2.1)*.28+noise(x*4.3,y*4.3)*.17;
const STOPS=[[16,14,48],[47,31,110],[137,30,110],[214,55,62],[255,120,30],[255,196,60],[255,244,200]];
const ramp=Array.from({length:256},(_,i)=>{const p=i/255*(STOPS.length-1),k=Math.min(STOPS.length-2,p|0),f=p-k;return STOPS[k].map((c,n)=>c+(STOPS[k+1][n]-c)*f)});

/* 1. thermal terrain with hill shading and contours */
function heat(){
  const off=document.createElement('canvas'),o=off.getContext('2d');let img,W=0,H=0,spots=[];
  return{
    pointer(x,y,w,h){spots.push({x:x/w,y:y/h,a:.16});if(spots.length>40)spots.shift()},
    draw(g,w,h,t){
      const nw=Math.min(240,Math.ceil(w/2.6)),nh=Math.max(2,Math.round(nw*h/w));
      if(nw!==W||nh!==H){W=off.width=nw;H=off.height=nh;img=o.createImageData(W,H)}
      const hs=new Float32Array(W*H),k=4.2/Math.max(W,H);
      for(let y=0;y<H;y++)for(let x=0;x<W;x++){
        const wx=fbm(x*k+t*.05,y*k)*1.6,wy=fbm(x*k,y*k-t*.04)*1.6;
        let v=(fbm(x*k+wx,y*k+wy)-.5)*1.7+.5;
        for(const s of spots){const dx=x/W-s.x,dy=(y/H-s.y)*H/W,q=dx*dx+dy*dy;if(q<.03)v+=s.a*(1-q/.03)**2}
        hs[y*W+x]=v;
      }
      for(let y=0;y<H;y++)for(let x=0;x<W;x++){
        const i=y*W+x,v=hs[i],dx=v-hs[x?i-1:i],dy=v-hs[y?i-W:i];
        const light=1+Math.max(-.45,Math.min(.45,(-dx-dy)*9));
        const line=Math.floor(v*13)!==Math.floor(hs[x?i-1:i]*13)||Math.floor(v*13)!==Math.floor(hs[y?i-W:i]*13);
        const c=ramp[Math.max(0,Math.min(255,v*255|0))],p=i*4;
        for(let n=0;n<3;n++)img.data[p+n]=c[n]*light+(line?38:0);
        img.data[p+3]=255;
      }
      spots.forEach(s=>s.a*=.95);spots=spots.filter(s=>s.a>.01);
      o.putImageData(img,0,0);g.imageSmoothingQuality='high';g.drawImage(off,0,0,w,h);
    }
  };
}

/* 2. top-down car park */
function park(){
  const N=12,paints=['#c8313b','#e9ecf0','#2c5fd0','#22252b','#9aa3ad','#e9a12b','#16776a'];
  const bays=Array.from({length:N},(_,i)=>({p:i%3?1:0,want:i%3?1:0,col:paints[i%paints.length]}));
  let speck,next=1,last=0,layout;
  const car=(g,w,h,col)=>{
    g.save();g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=w*.22;g.shadowOffsetX=w*.1;g.shadowOffsetY=w*.14;box(g,-w/2,-h/2,w,h,w*.3,col);g.restore();
    const s=g.createLinearGradient(-w/2,0,w/2,0);s.addColorStop(0,'rgba(0,0,0,.35)');s.addColorStop(.3,'rgba(255,255,255,.28)');s.addColorStop(.55,'rgba(255,255,255,0)');s.addColorStop(1,'rgba(0,0,0,.4)');box(g,-w/2,-h/2,w,h,w*.3,s);
    for(const sx of[-1,1])box(g,sx*w*.54-w*.07,-h*.2,w*.14,h*.055,3,col);
    box(g,-w*.38,-h*.23,w*.76,h*.19,w*.14,'#111a26');box(g,-w*.36,h*.2,w*.72,h*.11,w*.1,'#111a26');
    box(g,-w*.34,-h*.05,w*.68,h*.25,w*.1,'rgba(255,255,255,.13)');
    for(const sx of[-.3,.12]){box(g,w*sx,-h*.485,w*.18,h*.035,3,'#fff6c9');box(g,w*sx,h*.455,w*.18,h*.03,3,'#ff4d4d')}
  };
  const api={
    pointer(){},
    click(x,y){if(!layout)return;const{bw,bh,ox}=layout;const c=Math.floor((x-ox)/bw),r=y<layout.h/2?0:1;if(c<0||c>=6)return;const b=bays[r*6+c];b.want=b.want?0:1;if(b.want&&b.p<.05)b.col=paints[Math.random()*paints.length|0];if(calm())b.p=b.want},
    draw(g,w,h,t){
      const bw=Math.min(w*.94/6,h*.2),bh=Math.min(bw*1.9,h*.38),ox=(w-bw*6)/2;layout={bw,bh,ox,h};
      if(!speck){speck=document.createElement('canvas');speck.width=speck.height=160;const s=speck.getContext('2d');s.fillStyle='#2b2f36';s.fillRect(0,0,160,160);for(let i=0;i<2600;i++){s.fillStyle=`rgba(${Math.random()<.5?'255,255,255':'0,0,0'},${rnd(.03,.14)})`;s.fillRect(rnd(0,160),rnd(0,160),1.4,1.4)}}
      g.fillStyle=g.createPattern(speck,'repeat');g.fillRect(0,0,w,h);
      const dt=Math.min(.05,t-last||0);last=t;
      if(!calm()&&t>next){const b=bays[Math.random()*N|0];b.want=b.want?0:1;if(b.want&&b.p<.05)b.col=paints[Math.random()*paints.length|0];next=t+rnd(.6,1.6)}
      g.setLineDash([18,14]);g.strokeStyle='rgba(244,194,13,.8)';g.lineWidth=3;g.beginPath();g.moveTo(0,h/2);g.lineTo(w,h/2);g.stroke();g.setLineDash([]);
      let free=0;
      bays.forEach((b,i)=>{
        const r=i/6|0,c=i%6,x=ox+c*bw,y=r?h-bh-h*.04:h*.04;
        b.p+=Math.max(-dt*.9,Math.min(dt*.9,b.want-b.p));if(!b.want)free++;
        g.strokeStyle='rgba(240,242,245,.75)';g.lineWidth=2.5;g.beginPath();
        const far=r?y+bh:y,near=r?y:y+bh;g.moveTo(x,near);g.lineTo(x,far);g.lineTo(x+bw,far);g.lineTo(x+bw,near);g.stroke();
        const led=b.want?'#ff4757':'#2ee59d';g.save();g.shadowColor=led;g.shadowBlur=14;g.fillStyle=led;g.beginPath();g.arc(x+bw/2,r?y+bh-9:y+9,4,0,7);g.fill();g.restore();
        if(b.p>.01){const e=b.p*b.p*(3-2*b.p),cy=h/2+(y+bh/2-h/2)*e;g.save();g.translate(x+bw/2,cy);if(r)g.rotate(Math.PI);g.globalAlpha=Math.min(1,b.p*3);car(g,bw*.64,bh*.8,b.col);g.restore()}
      });
      const out=document.getElementById('free');if(out&&out.textContent!==String(free))out.textContent=free;
    }
  };
  return api;
}

/* 3. ledger: sample tasks and spending */
function ledger(){
  const tasks=['Read for class','Fix the sensor code','Back up notes','Plan the week'],spend=[.35,.6,.45,.8,.3,.7,.55];
  const card=(g,x,y,w,h)=>{g.save();g.shadowColor='rgba(0,0,0,.4)';g.shadowBlur=30;g.shadowOffsetY=16;box(g,x,y,w,h,14,'#f7f8f5');g.restore()};
  return{draw(g,w,h,t){
    const bg=g.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#14936a');bg.addColorStop(1,'#063324');g.fillStyle=bg;g.fillRect(0,0,w,h);
    const u=Math.min(w/440,h/480),cyc=t%9;g.save();g.translate(w/2,h/2);g.scale(u,u);
    g.save();g.translate(-18,-92+Math.sin(t*.9)*6);g.rotate(-.035);card(g,-180,-125,340,230);
    g.fillStyle='#11141c';g.font='700 26px Display,sans-serif';g.fillText('Today',-154,-84);
    tasks.forEach((s,i)=>{const y=-46+i*38,p=Math.max(0,Math.min(1,(cyc-1-i*1.2)*2));
      box(g,-154,y-14,19,19,5,p?'#12855f':'#dfe3dd');
      if(p){g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.moveTo(-150,y-4);g.lineTo(-146,y);g.lineTo(-139,y-9);g.stroke()}
      g.fillStyle=p===1?'#7b847e':'#11141c';g.font='19px Text,serif';g.fillText(s,-122,y+2);
      if(p){g.fillStyle='#7b847e';g.fillRect(-122,y-4,g.measureText(s).width*p,1.5)}});
    g.restore();
    g.save();g.translate(30,118+Math.sin(t*.9+2)*6);g.rotate(.035);card(g,-170,-85,340,190);
    g.fillStyle='#11141c';g.font='700 22px Display,sans-serif';g.fillText('Spending this week',-145,-50);
    spend.forEach((v,i)=>{const k=calm()?1:Math.min(1,Math.max(0,cyc*.9-i*.18)),bh=v*105*(1-(1-k)**3);box(g,-145+i*42,75-bh,28,bh,5,i===3?'#f4a521':'#12855f')});
    g.restore();g.restore();
  }};
}

/* 4. mechanical keyboard typing itself */
function keys(){
  const rows=['qwertyuiop','asdfghjkl','zxcvbnm'],text='practice a little every day ';
  return{draw(g,w,h,t){
    const bg=g.createRadialGradient(w/2,h*.35,0,w/2,h/2,Math.max(w,h)*.75);bg.addColorStop(0,'#3a2479');bg.addColorStop(1,'#100a24');g.fillStyle=bg;g.fillRect(0,0,w,h);
    const i=Math.floor(t*6)%text.length,cur=text[i],press=calm()?0:1-((t*6)%1);
    const k=Math.min(w/11.6,h/8),ox=(w-k*10)/2,oy=h*.46;
    g.textAlign='center';g.fillStyle='#fff';g.font=`600 ${k*.55}px Display,sans-serif`;g.fillText(text.slice(0,i+1)+'|',w/2,h*.24,w*.9);
    box(g,ox-k*.35,oy-k*.35,k*10.7,k*4.7,k*.35,'#1a1433');
    const key=(x,y,wd,label,on)=>{const dy=on?press*k*.12:0;
      box(g,x+2,y+k*.14,wd-4,k*.86,k*.17,'#8a86a3');
      g.save();if(on){g.shadowColor='#a98bff';g.shadowBlur=30}const f=g.createLinearGradient(0,y,0,y+k);f.addColorStop(0,on?'#c9b5ff':'#fbfbfd');f.addColorStop(1,on?'#8d66ff':'#d9d8e3');box(g,x+3,y+dy,wd-6,k*.82,k*.16,f);g.restore();
      g.fillStyle='#1a1433';g.font=`600 ${k*.36}px Display,sans-serif`;g.fillText(label,x+wd/2,y+dy+k*.52)};
    rows.forEach((r,ri)=>[...r].forEach((c,ci)=>key(ox+ci*k+[0,.3,.8][ri]*k,oy+ri*k*1.05,k,c,c===cur)));
    key(ox+k*2.5,oy+k*3.15,k*5,'',cur===' ');g.textAlign='start';
  }};
}

/* 5. network */
function net(){
  const pts=Array.from({length:70},(_,i)=>({a:i*2.39996,y:1-2*(i+.5)/70}));
  return{draw(g,w,h,t){
    g.fillStyle='#04161c';g.fillRect(0,0,w,h);
    const R=Math.min(w,h)*.38,p=pts.map(q=>{const r=Math.sqrt(1-q.y*q.y),a=q.a+t*.18,z=Math.sin(a)*r,s=1/(1.9-z*.55);return{x:w/2+Math.cos(a)*r*R*s*1.8,y:h/2+q.y*R*s*1.8,z,v:q}});
    for(let i=0;i<p.length;i++)for(let j=i+1;j<p.length;j++){const A=p[i],B=p[j],d=Math.hypot(A.x-B.x,A.y-B.y);if(d<R*.5){
      g.strokeStyle=`rgba(64,205,240,${(1-d/R/.5)*.55*(A.z+B.z+2.2)/4})`;g.beginPath();g.moveTo(A.x,A.y);g.lineTo(B.x,B.y);g.stroke();
      if((i*7+j)%23===0){const f=(t*.7+i*.13)%1;g.fillStyle='#fff';g.beginPath();g.arc(A.x+(B.x-A.x)*f,A.y+(B.y-A.y)*f,2,0,7);g.fill()}}}
    for(const q of p){g.fillStyle=`rgba(150,232,255,${.35+(q.z+1)*.32})`;g.beginPath();g.arc(q.x,q.y,2+(q.z+1)*1.8,0,7);g.fill()}
  }};
}

const scenes={heat,park,ledger,keys,net},live=new Set();
for(const c of document.querySelectorAll('canvas[data-art]')){
  const g=c.getContext('2d'),s=scenes[c.dataset.art](),it={c,g,s,w:0,h:0,on:false};
  it.render=t=>{const w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;const r=Math.min(devicePixelRatio||1,2);
    if(w!==it.w||h!==it.h){it.w=w;it.h=h;c.width=w*r;c.height=h*r}g.setTransform(r,0,0,r,0,0);s.draw(g,w,h,calm()?4.2:t)};
  const at=e=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)*c.clientWidth/r.width,(e.clientY-r.top)*c.clientHeight/r.height]};
  c.addEventListener('pointermove',e=>s.pointer?.(...at(e),c.clientWidth,c.clientHeight));
  c.addEventListener('click',e=>{s.click?.(...at(e));if(calm())it.render(0)});
  new IntersectionObserver(([e])=>{it.on=e.isIntersecting;if(it.on)it.render(performance.now()/1000)}).observe(c);
  new ResizeObserver(()=>it.render(performance.now()/1000)).observe(c);
  live.add(it);
}
let prev=0;
function loop(ms){requestAnimationFrame(loop);if(calm()||ms-prev<33)return;prev=ms;for(const it of live)if(it.on)it.render(ms/1000)}
requestAnimationFrame(loop);
addEventListener('motionchange',()=>live.forEach(it=>it.render(performance.now()/1000)));
document.fonts.ready.then(()=>live.forEach(it=>it.on&&it.render(performance.now()/1000)));
})();
