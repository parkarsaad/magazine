// SXN Night Run: an original 3D highway game.
// Rebuild:  npx esbuild src/game.js --bundle --minify --format=iife --outfile=js/game.bundle.js
import * as THREE from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';

const $=id=>document.getElementById(id);
const wrap=$('game'), canvas=$('view');
const rnd=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.random()*a.length|0];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), lerp=THREE.MathUtils.lerp, damp=THREE.MathUtils.damp;

let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})}
catch(e){$('panel').innerHTML='<h2>3D is not available</h2><p>Try a recent browser with hardware acceleration switched on.</p>';throw e}
let ratio=Math.min(devicePixelRatio||1,1.75);
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();
scene.fog=new THREE.Fog(0x140a2a,60,330);
const camera=new THREE.PerspectiveCamera(62,16/9,.1,900);

/* ---------- textures ---------- */
function tex(w,h,draw,rx=1,ry=1){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
const glowTex=tex(128,128,g=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(255,255,255,.45)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128)});
const speckle=(g,w,h,base,n,a)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<n;i++){g.fillStyle=`rgba(${Math.random()<.5?'255,255,255':'0,0,0'},${rnd(.02,a)})`;g.fillRect(rnd(0,w),rnd(0,h),2,2)}};
const ROAD_W=18, LANES=[-5.4,-1.8,1.8,5.4], ROAD_L=480, TILE=16;
const roadMap=tex(512,512,(g,w,h)=>{speckle(g,w,h,'#24262d',9000,.12);
  const X=x=>(x/ROAD_W+.5)*w;g.fillStyle='rgba(235,238,245,.85)';
  for(const x of[-3.6,0,3.6])g.fillRect(X(x)-2,0,4,h*.45);
  g.fillStyle='#e9ecf2';g.fillRect(X(-7.4)-3,0,6,h);g.fillRect(X(7.4)-3,0,6,h);
  g.fillStyle='rgba(0,0,0,.22)';for(const x of LANES)for(const s of[-.8,.8])g.fillRect(X(x+s)-7,0,14,h)},1,ROAD_L/TILE);
const wetMap=tex(256,256,(g,w,h)=>{g.fillStyle='#777';g.fillRect(0,0,w,h);for(let i=0;i<70;i++){const x=rnd(0,w),y=rnd(0,h),r=rnd(6,34);const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(10,10,10,.9)');q.addColorStop(1,'rgba(10,10,10,0)');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)}},2,ROAD_L/TILE/2);
wetMap.colorSpace=THREE.NoColorSpace;

/* ---------- sky, lights, reflections ---------- */
const skyU={top:{value:new THREE.Color()},mid:{value:new THREE.Color()},low:{value:new THREE.Color()},sun:{value:new THREE.Color()},stars:{value:1}};
const sky=new THREE.Mesh(new THREE.SphereGeometry(600,32,20),new THREE.ShaderMaterial({uniforms:skyU,side:THREE.BackSide,depthWrite:false,fog:false,
  vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform vec3 top,mid,low,sun;uniform float stars;varying vec3 p;
  float h(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
  void main(){float y=max(p.y,0.);vec3 c=mix(low,mid,smoothstep(0.,.16,y));c=mix(c,top,smoothstep(.14,.6,y));
  float d=distance(p,normalize(vec3(.12,.1,-1.)));c+=sun*(smoothstep(.075,.07,d)*1.2+exp(-d*6.)*.45);
  vec2 g=floor(vec2(atan(p.x,p.z)*220.,p.y*220.));c+=stars*step(.9965,h(g))*smoothstep(.05,.3,y)*h(g+3.);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`}));
scene.add(sky);
const hemi=new THREE.HemisphereLight(0x8899ff,0x1a1020,1);scene.add(hemi);
const key=new THREE.DirectionalLight(0xaab4ff,1.6);key.position.set(14,26,10);key.castShadow=true;key.shadow.mapSize.set(1024,1024);
Object.assign(key.shadow.camera,{left:-20,right:20,top:30,bottom:-30,near:1,far:80});scene.add(key);
// a studio of light strips that gives the paintwork and the wet road something to reflect
{const env=new THREE.Scene();env.background=new THREE.Color(0x10121c);
  const strip=(c,x,y,z,w,h,d)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(3)}));m.position.set(x,y,z);env.add(m)};
  strip(0xffffff,0,9,0,3,.2,16);strip(0x5a7dff,-10,3,0,.2,1.5,20);strip(0xff4fa3,10,3,0,.2,1.5,20);strip(0xffb060,0,2,-14,14,1,.2);
  const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(env,.02).texture;pm.dispose()}

/* ---------- road and ground ---------- */
const flat=(w,l,mat,y=0,x=0,z=-ROAD_L/2+40)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,l),mat);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);scene.add(m);return m};
const roadMat=new THREE.MeshStandardMaterial({map:roadMap,roughnessMap:wetMap,roughness:.85,metalness:.35,envMapIntensity:.7});
flat(ROAD_W,ROAD_L,roadMat).receiveShadow=true;
const groundMat=new THREE.MeshStandardMaterial({color:0x0b0d14,roughness:1});
flat(500,ROAD_L,groundMat,-.06);
const glow=(color,size,opacity=1)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color,opacity,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));s.scale.set(size,size,1);return s};
const pool=(color,w,l,opacity)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,l),new THREE.MeshBasicMaterial({map:glowTex,color,opacity,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));m.rotation.x=-Math.PI/2;return m};

/* ---------- scenery that loops past ---------- */
const movers=[];
const loop=(obj,span=ROAD_L)=>{scene.add(obj);movers.push({obj,span});return obj};
const std=o=>new THREE.MeshStandardMaterial(o);
const railMat=std({color:0x8d94a8,metalness:.9,roughness:.35});
for(const x of[-9.6,9.6]){const r=new THREE.Mesh(new THREE.BoxGeometry(.18,.34,ROAD_L),railMat);r.position.set(x,.75,-ROAD_L/2+40);scene.add(r);
  for(let i=0;i<60;i++){const p=new THREE.Mesh(new THREE.BoxGeometry(.14,.8,.14),railMat);p.position.set(x,.4,40-i*8);loop(p)}}
const lampColor=new THREE.Color(0xffc477), lampGlows=[];
for(let i=0;i<16;i++)for(const side of[-1,1]){const g=new THREE.Group();
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.09,.13,8,8),railMat);pole.position.y=4;
  const arm=new THREE.Mesh(new THREE.BoxGeometry(2.2,.1,.14),railMat);arm.position.set(-side,8,0);
  const bulb=new THREE.Mesh(new THREE.BoxGeometry(.8,.12,.34),new THREE.MeshBasicMaterial({color:lampColor}));bulb.position.set(-side*2,7.92,0);
  const halo=glow(lampColor,3.2,.8);halo.position.copy(bulb.position);const spill=pool(lampColor,9,14,.2);spill.position.set(-side*3.4,.03,0);
  lampGlows.push(halo,spill);g.add(pole,arm,bulb,halo,spill);g.position.set(side*10.6,0,40-i*30-(side>0?15:0));loop(g)}
const winTex=hue=>tex(128,256,(g,w,h)=>{g.fillStyle='#07080f';g.fillRect(0,0,w,h);for(let y=4;y<h-4;y+=8)for(let x=4;x<w-4;x+=8)if(Math.random()<.34){g.fillStyle=`hsl(${Math.random()<.7?hue:42} ${rnd(50,90)}% ${rnd(45,80)}%)`;g.fillRect(x,y,4,3)}});
const towers=[210,320,190,265].map(h=>std({color:0x151826,roughness:.5,metalness:.6,emissive:0xffffff,emissiveMap:winTex(h),emissiveIntensity:1.1}));
const unit=new THREE.BoxGeometry(1,1,1);unit.translate(0,.5,0);
for(let i=0;i<90;i++){const m=new THREE.Mesh(unit,pick(towers)),side=i%2?1:-1,w=rnd(8,18);
  m.scale.set(w,rnd(10,i%9?38:75),rnd(8,16));m.position.set(side*rnd(22,70),0,40-rnd(0,ROAD_L));loop(m)}
const neon=[0x36e0ff,0xff3d9a,0x8b6bff,0x5dffb0];
for(let i=0;i<4;i++){const g=new THREE.Group(),c=neon[i],m=new THREE.MeshBasicMaterial({color:c});
  for(const x of[-11,11]){const p=new THREE.Mesh(new THREE.BoxGeometry(.5,9.5,.5),m);p.position.set(x,4.75,0);g.add(p)}
  const top=new THREE.Mesh(new THREE.BoxGeometry(22.5,.5,.5),m);top.position.y=9.5;g.add(top);
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(9,1.8),new THREE.MeshBasicMaterial({map:tex(512,104,(q,w,h)=>{q.fillStyle='#090a12';q.fillRect(0,0,w,h);q.fillStyle='#fff';q.font='800 64px Display,system-ui';q.textAlign='center';q.fillText(['SXN NIGHT RUN','KEEP MOVING','NO BRAKES','STAY SHARP'][i],w/2,76)}),color:c}));
  sign.position.set(0,8.2,.3);g.add(sign);g.position.z=-80-i*120;loop(g)}

/* ---------- weather ---------- */
const RAIN=900,rainPos=new Float32Array(RAIN*6);
for(let i=0;i<RAIN;i++){const x=rnd(-30,30),y=rnd(0,22),z=rnd(-70,14);rainPos.set([x,y,z,x,y-.7,z+.35],i*6)}
const rain=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(rainPos,3)),new THREE.LineBasicMaterial({color:0x9fc4ff,transparent:true,opacity:0}));
rain.frustumCulled=false;scene.add(rain);
const C=h=>new THREE.Color(h);
const ZONES=[
  {name:'Neon City',top:C(0x05061a),mid:C(0x25124a),low:C(0x7a2a78),sun:C(0x4a5aa0),fog:C(0x1c0f38),hemi:C(0x8f9bff),key:C(0xaab4ff),k:1.6,stars:1,rain:.0,rough:.85},
  {name:'Sunset Mile',top:C(0x23306b),mid:C(0xc14d6a),low:C(0xffa24a),sun:C(0xffc56b),fog:C(0xa4506a),hemi:C(0xffc9a0),key:C(0xffb070),k:3,stars:0,rain:0,rough:1},
  {name:'Storm Run',top:C(0x04070d),mid:C(0x101c2c),low:C(0x263a4c),sun:C(0x0a1018),fog:C(0x14222f),hemi:C(0x7794b8),key:C(0x9ab8e0),k:1,stars:0,rain:.55,rough:.45}];
const now={...ZONES[0]};for(const k of['top','mid','low','sun','fog','hemi','key'])now[k]=ZONES[0][k].clone();
let flash=0;
function weather(z,dt){
  const a=1-Math.exp(-dt*.7);
  for(const k of['top','mid','low','sun','fog','hemi','key'])now[k].lerp(z[k],a);
  for(const k of['k','stars','rain','rough'])now[k]=lerp(now[k],z[k],a);
  skyU.top.value.copy(now.top);skyU.mid.value.copy(now.mid);skyU.low.value.copy(now.low);skyU.sun.value.copy(now.sun);skyU.stars.value=now.stars;
  scene.fog.color.copy(now.fog);hemi.color.copy(now.hemi);key.color.copy(now.key);key.intensity=now.k;roadMat.roughness=now.rough;
  if(now.rain>.4&&Math.random()<dt*.22)flash=1;
  flash=Math.max(0,flash-dt*4);hemi.intensity=1+flash*5;rain.material.opacity=now.rain;rain.visible=now.rain>.02;
  if(rain.visible){for(let i=0;i<RAIN*6;i+=6){let fall=dt*26,go=dt*speed*.35;
    if(rainPos[i+1]<0){fall-=22}rainPos[i+1]-=fall;rainPos[i+4]-=fall;rainPos[i+2]+=go;rainPos[i+5]+=go;
    if(rainPos[i+2]>14){rainPos[i+2]-=84;rainPos[i+5]-=84}}rain.geometry.attributes.position.needsUpdate=true}
}

/* ---------- cars ---------- */
const glass=std({color:0x0a1220,metalness:1,roughness:.06}), rubber=std({color:0x0c0c0f,roughness:.9}), alloy=std({color:0xd5dae6,metalness:1,roughness:.22}), trim=std({color:0x14161d,roughness:.5,metalness:.6});
const HEAD=new THREE.MeshBasicMaterial({color:0xfff3d0}), TAIL=new THREE.MeshBasicMaterial({color:0xff1f3d}), AMBER=new THREE.MeshBasicMaterial({color:0xffa000});
// side profiles as [length, height]; the nose points to -z
function shell(pts,width,mat,bevel=.12){const s=new THREE.Shape();s.moveTo(...pts[0]);for(let i=1;i<pts.length;i++){const p=pts[i];p.length===4?s.quadraticCurveTo(...p):s.lineTo(...p)}
  const g=new THREE.ExtrudeGeometry(s,{depth:width-bevel*2,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:4,curveSegments:14});
  g.translate(0,0,-(width-bevel*2)/2);g.rotateY(Math.PI/2);const m=new THREE.Mesh(g,mat);m.castShadow=true;return m}
const box=(w,h,d,mat,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);return m};
function wheel(r){const g=new THREE.Group();const t=new THREE.Mesh(new THREE.CylinderGeometry(r,r,.34,24),rubber);t.rotation.z=Math.PI/2;g.add(t);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(r*.62,.035,8,24),alloy);for(const s of[-1,1]){const a=rim.clone();a.rotation.y=Math.PI/2;a.position.x=s*.18;g.add(a);
    for(let i=0;i<5;i++){const sp=box(.03,r*1.2,.07,alloy,s*.18,0,0);sp.rotation.x=i*Math.PI/5;g.add(sp)}}return g}
function makeCar(color,type='coupe',player=false){
  const g=new THREE.Group(),body=new THREE.Group();g.add(body);
  const paint=new THREE.MeshPhysicalMaterial({color,metalness:.75,roughness:.28,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:1.6});
  let w=2,len=4.5,r=.42,wz=1.45;
  if(type==='truck'){w=2.3;len=7.4;r=.55;wz=2.6;
    body.add(box(2.35,2.3,5,std({color,metalness:.4,roughness:.5}),0,2.15,1.1),box(2.2,1.9,1.9,paint,0,1.7,-2.55),box(2.05,.7,.06,glass,0,2.15,-3.52),box(2.3,.35,7.2,trim,0,.85,0));}
  else if(type==='suv'){w=2.1;r=.48;
    body.add(shell([[-2.25,.5],[2.25,.5],[2.3,1.25],[1.4,1.4],[-2.2,1.45],[-2.25,.5]],w,paint),shell([[-2.1,1.4],[1.2,1.38],[.55,2.2],[-2,2.2],[-2.1,1.4]],w*.92,glass),box(w*.9,.12,2.4,paint,0,2.27,.75));}
  else{
    body.add(shell([[-2.25,.38],[2.3,.38],[2.42,.55,2.3,.72],[1.6,.98,.7,1.03],[-1.5,1.12],[-2.25,1.1],[-2.33,.7,-2.25,.38]],w,paint),
             shell([[-1.45,1.02],[.95,1],[.25,1.55,-.25,1.56],[-.8,1.52,-1.45,1.02]],w*.8,glass,.1),
             box(w*.64,.06,.55,paint,0,1.63,.3),box(w*.98,.16,3.2,trim,0,.4,0));
    if(player)body.add(box(w*1.02,.08,.45,trim,0,1.4,2.05),box(.08,.3,.2,trim,-.65,1.23,2.05),box(.08,.3,.2,trim,.65,1.23,2.05));}
  const front=-len/2-(type==='coupe'?.1:.06),back=len/2+(type==='coupe'?.1:.06),ly=type==='truck'?1.15:.8;
  for(const s of[-1,1]){
    body.add(box(.42,.12,.08,HEAD,s*w*.32,ly,front),box(.5,.1,.08,TAIL,s*w*.3,ly+.1,back));
    const tg=glow(0xff2244,player?.55:1.5,player?.18:.75);tg.position.set(s*w*.3,ly+.1,back+.1);body.add(tg);
    const hg=glow(0xfff0c8,1.4,.7);hg.position.set(s*w*.32,ly,front-.1);body.add(hg);
    const bl=box(.14,.14,.1,AMBER,s*w*.48,ly+.1,back);bl.visible=false;body.add(bl);(g.userData.blink||=[]).push(bl);}
  const beam=pool(0xfff0c8,w*3,18,player?.34:.16);beam.position.set(0,.04,-len/2-8);g.add(beam);
  const trail=pool(0xff2244,w*1.6,6,.22);trail.position.set(0,.04,len/2+2.4);if(player)trail.material.opacity=.1;g.add(trail);
  g.userData.wheels=[];
  for(const x of[-1,1])for(const z of[-wz,wz]){const wl=wheel(r);wl.position.set(x*w*.49,r,z);g.add(wl);g.userData.wheels.push(wl)}
  Object.assign(g.userData,{w,len,body,paint});return g}

const hero=makeCar(0x1539d8,'coupe',true);scene.add(hero);
const shine=new THREE.PointLight(0xbfd4ff,28,12,1.6);shine.position.set(0,3.2,3.6);hero.add(shine);
hero.userData.body.add(box(1.5,.07,.06,TAIL,0,.93,2.37),new THREE.Mesh(new THREE.PlaneGeometry(.8,.24),new THREE.MeshBasicMaterial({map:tex(160,48,(g,w,h)=>{g.fillStyle='#e9ecf2';g.fillRect(0,0,w,h);g.fillStyle='#11141c';g.font='800 36px system-ui';g.textAlign='center';g.fillText('SXN',w/2,37)})})));
{const plate=hero.userData.body.children.at(-1);plate.position.set(0,.6,2.47)}
const under=pool(0x36e0ff,5,7,.55);under.position.y=.05;hero.add(under);
const flames=[-.55,.55].map(x=>{const f=glow(0x55b8ff,1.4,0);f.position.set(x,.55,2.55);hero.add(f);return f});

/* ---------- traffic, pickups, ramps, sparks ---------- */
const COLOURS=[0xc4142e,0xe8ebf2,0x1d1f27,0xf2a900,0x0f8a66,0x7a2bd1,0x7d8799,0xff5a1f];
const traffic=Array.from({length:12},(_,i)=>{const car=makeCar(COLOURS[i%COLOURS.length],i<7?'coupe':i<10?'suv':'truck');scene.add(car);return{car,v:0,lane:0,to:0,wait:0,passed:false}});
const orbs=Array.from({length:4},()=>{const g=new THREE.Group();g.add(new THREE.Mesh(new THREE.OctahedronGeometry(.55),new THREE.MeshBasicMaterial({color:0x5dffd0})),glow(0x5dffd0,3.4,.8));g.position.y=1.1;scene.add(g);return g});
const ramps=Array.from({length:2},()=>{const s=new THREE.Shape([new THREE.Vector2(-2.6,0),new THREE.Vector2(2.6,0),new THREE.Vector2(2.6,1.3)]);
  const geo=new THREE.ExtrudeGeometry(s,{depth:3,bevelEnabled:false});geo.translate(0,0,-1.5);geo.rotateY(Math.PI/2);
  const m=new THREE.Mesh(geo,std({color:0xf4c20d,metalness:.6,roughness:.35,emissive:0x5a4200}));const g=new THREE.Group();g.add(m,pool(0xffd23f,5,8,.45));g.children[1].position.y=.05;scene.add(g);return g});
const SPARKS=220,spPos=new Float32Array(SPARKS*3),spVel=Array.from({length:SPARKS},()=>new THREE.Vector3());
const sparks=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(spPos,3)),new THREE.PointsMaterial({color:0xffb347,size:.3,map:glowTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
sparks.frustumCulled=false;scene.add(sparks);spPos.fill(-99);
let spN=0;function burst(x,y,z,n,p){for(let i=0;i<n;i++){const k=spN++%SPARKS;spPos.set([x,y,z],k*3);spVel[k].set(rnd(-p,p),rnd(1,p),rnd(-p,p))}}

function place(t,z){
  let lane,tries=0;
  do{lane=Math.random()*4|0;tries++}while(tries<12&&traffic.some(o=>o!==t&&Math.abs(o.car.position.z-z)<16&&(o.to===lane||o.lane===lane)));
  // never close all four lanes at once
  while(new Set(traffic.filter(o=>o!==t&&Math.abs(o.car.position.z-z)<22).map(o=>o.to).concat(lane)).size>3)z-=26;
  Object.assign(t,{lane,to:lane,v:rnd(16,30),wait:rnd(2,7),passed:false});t.car.position.set(LANES[lane],0,z);t.car.rotation.set(0,0,0)}

/* ---------- sound, all synthesised ---------- */
let ac,master,engine,engine2,engGain,windGain,muted=false;
function audio(){if(ac){ac.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();
  master=ac.createGain();master.gain.value=muted?0:.5;master.connect(ac.destination);
  const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=700;engGain=ac.createGain();engGain.gain.value=0;lp.connect(engGain);engGain.connect(master);
  engine=ac.createOscillator();engine.type='sawtooth';engine2=ac.createOscillator();engine2.type='square';for(const o of[engine,engine2]){o.connect(lp);o.start()}
  const src=ac.createBufferSource();src.buffer=noiseBuf(2);src.loop=true;const bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.value=900;windGain=ac.createGain();windGain.gain.value=0;src.connect(bp);bp.connect(windGain);windGain.connect(master);src.start()}
function noiseBuf(s){const b=ac.createBuffer(1,ac.sampleRate*s,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b}
function noise(dur,freq,vol){if(!ac)return;const s=ac.createBufferSource();s.buffer=noiseBuf(dur);const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(freq,ac.currentTime);f.frequency.exponentialRampToValueAtTime(80,ac.currentTime+dur);const g=ac.createGain();g.gain.setValueAtTime(vol,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+dur);s.connect(f);f.connect(g);g.connect(master);s.start()}
function beep(f,dur=.12,vol=.2){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.setValueAtTime(f,ac.currentTime);o.frequency.exponentialRampToValueAtTime(f*1.8,ac.currentTime+dur);g.gain.setValueAtTime(vol,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+dur);o.connect(g);g.connect(master);o.start();o.stop(ac.currentTime+dur)}
function hum(on){if(!ac)return;const t=ac.currentTime,gear=(speed%17)/17;engine.frequency.setTargetAtTime(45+gear*75+speed*.9,t,.05);engine2.frequency.setTargetAtTime((45+gear*75+speed*.9)*.502,t,.05);engGain.gain.setTargetAtTime(on?.16+(boost?.08:0):0,t,.1);windGain.gain.setTargetAtTime(on?Math.min(.3,speed/300)+(boost?.15:0):0,t,.1)}

/* ---------- state ---------- */
let state='menu',speed=22,dist=0,score=0,combo=0,comboT=0,lives=3,nitro=.5,boost=false,air=0,vy=0,safe=0,shake=0,slow=1,zone=0,x=0,vx=0;
let best=0;try{best=+localStorage.getItem('sxn-best')||0}catch{}
const input={left:0,right:0,up:0,down:0,boost:0};
const toast=(t,c='')=>{const e=$('toast');e.textContent=t;e.className='';void e.offsetWidth;e.className='show '+c};
function reset(){
  speed=28;dist=0;score=0;combo=0;lives=3;nitro=.5;air=0;vy=0;safe=2;x=LANES[1];vx=0;zone=0;slow=1;
  traffic.forEach((t,i)=>{t.car.position.z=999;place(t,-55-i*26)});
  orbs.forEach((o,i)=>o.position.set(pick(LANES),1.1,-80-i*95));ramps.forEach((r,i)=>r.position.set(pick(LANES),0,-260-i*330))}
function start(){audio();if(state!=='paused')reset();state='play';wrap.classList.add('playing');wrap.classList.remove('over');$('panel').hidden=true;canvas.focus({preventScroll:true})}
function pause(){if(state!=='play')return;state='paused';show('Paused','Take a breath. Your run is waiting.','Resume')}
function show(title,text,button){wrap.classList.remove('playing');$('panel').hidden=false;$('ptitle').textContent=title;$('ptext').textContent=text;$('play').textContent=button}
function over(){state='over';wrap.classList.add('over');const s=Math.round(score),record=s>best;if(record){best=s;try{localStorage.setItem('sxn-best',s)}catch{}}
  show(record?'New best run':'Run over',`${s.toLocaleString()} points over ${(dist/1000).toFixed(2)} km. Best: ${best.toLocaleString()}.`,'Drive again')}
function crash(t){
  lives--;combo=0;safe=2.2;shake=1;slow=.35;speed=Math.max(18,speed*.4);noise(.9,3000,.9);
  burst((x+t.car.position.x)/2,1,-1,90,11);t.v=speed+22;t.car.position.z-=3;
  toast(lives>0?`Hit! ${lives} ${lives===1?'life':'lives'} left`:'Wrecked','bad');if(lives<=0)over()}

/* ---------- controls ---------- */
const KEYS={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',Space:'boost',ShiftLeft:'boost'};
addEventListener('keydown',e=>{
  if(state!=='play')return;
  if(e.code==='Escape'||e.code==='KeyP'){pause();return}
  if(KEYS[e.code]){e.preventDefault();input[KEYS[e.code]]=1}});
addEventListener('keyup',e=>{if(KEYS[e.code])input[KEYS[e.code]]=0});
for(const b of document.querySelectorAll('[data-hold]')){
  const set=v=>e=>{e.preventDefault();input[b.dataset.hold]=v};
  b.addEventListener('pointerdown',set(1));for(const n of['pointerup','pointercancel','pointerleave'])b.addEventListener(n,set(0));b.addEventListener('contextmenu',e=>e.preventDefault())}
$('play').onclick=start;$('pause').onclick=pause;
$('mute').onclick=e=>{muted=!muted;if(master)master.gain.value=muted?0:.5;e.target.textContent=muted?'Sound off':'Sound on'};
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():wrap.requestFullscreen?.();
if(!wrap.requestFullscreen)$('full').hidden=true;
document.addEventListener('visibilitychange',()=>document.hidden&&pause());
let visible=true;new IntersectionObserver(([e])=>{visible=e.intersectionRatio>.25;if(!visible){pause();hum(false)}},{threshold:[0,.25,.5]}).observe(wrap);
addEventListener('blur',()=>{for(const k in input)input[k]=0;pause()});

/* ---------- rendering ---------- */
const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new THREE.Vector2(512,512),.75,.55,.82);composer.addPass(bloom);composer.addPass(new OutputPass());
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);composer.setPixelRatio(ratio);composer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()}
new ResizeObserver(resize).observe(canvas);resize();

/* ---------- the loop ---------- */
let last=performance.now(),slowFrames=0,clock=0,useBloom=true;
function tick(ms){
  requestAnimationFrame(tick);
  const raw=Math.min(.05,(ms-last)/1000);last=ms;
  if(!visible||document.hidden||state==='paused'){hum(false);return}
  // drop resolution, then bloom, if this device cannot keep up
  if(state==='play'){slowFrames=raw>.028?slowFrames+1:Math.max(0,slowFrames-2);if(slowFrames>90){slowFrames=0;if(ratio>1){ratio=1;resize()}else if(ratio>.75){ratio=.75;resize()}else useBloom=false}}
  slow=damp(slow,1,1.6,raw);const dt=raw*slow;clock+=dt;
  if(state==='play')drive(dt);else if(state==='menu'){speed=22;x=damp(x,LANES[1]+Math.sin(clock*.5)*1.2,2,dt)}else speed=damp(speed,0,2,dt);
  world(dt);hum(state==='play');
  useBloom?composer.render():renderer.render(scene,camera);
}
function drive(dt){
  const top=Math.min(72,42+dist/220);
  boost=!!input.boost&&nitro>.01;
  if(boost)nitro=Math.max(0,nitro-dt*.3);else nitro=Math.min(1,nitro+dt*.018);
  const target=boost?top+28:input.down?18:input.up?top+8:top;
  speed=damp(speed,target,boost?2.2:input.down?2.4:.55,dt);
  const steer=input.right-input.left;
  vx=damp(vx,steer*(12+speed*.06),air>0?2:9,dt);x=clamp(x+vx*dt,-7.6,7.6);
  if(Math.abs(x)>=7.6&&Math.abs(vx)>3){burst(x+Math.sign(x)*1.2,.7,0,3,5);shake=Math.max(shake,.15)}
  dist+=speed*dt;score+=speed*dt*(boost?2:1)*.5;safe=Math.max(0,safe-dt);
  comboT-=dt;if(comboT<=0)combo=0;
  const z=Math.floor(dist/1400)%3;if(z!==zone){zone=z;toast(ZONES[z].name,'zone')}
  if(air>0||vy>0){vy-=20*dt;air=Math.max(0,air+vy*dt);if(air===0){vy=0;shake=.5;noise(.3,900,.5);burst(x,.2,1,30,6)}}
}
function world(dt){
  const move=speed*dt;
  roadMap.offset.y=(roadMap.offset.y+move/TILE)%1;wetMap.offset.y=(wetMap.offset.y+move/TILE/2)%1;
  for(const m of movers){m.obj.position.z+=move;if(m.obj.position.z>40)m.obj.position.z-=m.span}
  weather(ZONES[zone],dt);
  const playing=state==='play';
  for(const t of traffic){
    const p=t.car.position,was=p.z;p.z+=(speed-t.v)*dt;
    t.wait-=dt;
    if(t.wait<0&&t.to===t.lane&&p.z<-28){const n=clamp(t.lane+(Math.random()<.5?-1:1),0,3);
      if(n!==t.lane&&!traffic.some(o=>o!==t&&(o.to===n||o.lane===n)&&Math.abs(o.car.position.z-p.z)<14)){t.to=n;t.signal=.9}t.wait=rnd(3,8)}
    const changing=t.to!==t.lane;
    if(changing){t.signal-=dt;if(t.signal<=0){p.x=damp(p.x,LANES[t.to],3,dt);if(Math.abs(p.x-LANES[t.to])<.05)t.lane=t.to}}
    t.car.userData.blink.forEach((b,i)=>b.visible=changing&&(i===(t.to>t.lane?1:0))&&Math.sin(clock*14)>0);
    // keep cars from driving through each other
    for(const o of traffic)if(o!==t&&Math.abs(o.car.position.x-p.x)<2){const gap=p.z-o.car.position.z;if(gap>0&&gap<10)t.v=Math.min(t.v,o.v)}
    for(const w of t.car.userData.wheels)w.rotation.x-=t.v*dt*2;
    if(playing){
      const dx=Math.abs(p.x-x),long=(t.car.userData.len+hero.userData.len)/2-.3,wide=(t.car.userData.w+hero.userData.w)/2-.2,high=t.car.userData.len>6?3.2:1.6;
      if(safe<=0&&air<high&&dx<wide&&Math.abs(p.z)<long)crash(t);
      else if(!t.passed&&was<1&&p.z>=1){t.passed=true;
        if(air>.8){score+=500;toast('Jumped it! +500')}
        else if(dx<wide+1.5){combo++;comboT=4;const pts=100*Math.min(combo,8);score+=pts;nitro=Math.min(1,nitro+.14);beep(380+combo*60);toast(`Near miss +${pts}${combo>1?'  x'+Math.min(combo,8):''}`)}}
    }
    if(p.z>24||p.z<-420)place(t,Math.min(...traffic.map(o=>o.car.position.z),-180)-rnd(14,40));
  }
  for(const o of orbs){o.position.z+=move;o.rotation.y+=dt*3;
    if(playing&&Math.abs(o.position.z)<2.4&&Math.abs(o.position.x-x)<1.8&&air<1.5){nitro=Math.min(1,nitro+.35);score+=150;beep(720,.2);toast('Nitro +150');o.position.z=60}
    if(o.position.z>20)o.position.set(pick(LANES),1.1,-rnd(220,420))}
  for(const r of ramps){r.position.z+=move;
    if(playing&&air===0&&vy===0&&Math.abs(r.position.z)<2.6&&Math.abs(r.position.x-x)<2){vy=11+speed*.03;air=.01;slow=.6;score+=200;beep(220,.4,.25);toast('Big air +200')}
    if(r.position.z>20)r.position.set(pick(LANES),0,-rnd(450,800))}
  for(let i=0;i<SPARKS;i++){if(spPos[i*3+1]<-5)continue;const v=spVel[i];v.y-=22*dt;spPos[i*3]+=v.x*dt;spPos[i*3+1]+=v.y*dt;spPos[i*3+2]+=(v.z+speed*.4)*dt}
  sparks.geometry.attributes.position.needsUpdate=true;
  // the hero car
  hero.position.set(x,air,0);hero.rotation.y=damp(hero.rotation.y,-vx*.018,8,dt);
  const b=hero.userData.body;b.rotation.z=damp(b.rotation.z,vx*.007,6,dt);b.rotation.x=damp(b.rotation.x,air>0?vy*.02:boost?.02:0,6,dt);b.position.y=Math.sin(clock*38)*.008*(speed/60);
  hero.visible=safe<=0||safe>100||state!=='play'||Math.sin(clock*30)>-.4;
  for(const w of hero.userData.wheels)w.rotation.x-=speed*dt*2;
  for(const f of flames){f.material.opacity=boost?rnd(.6,1):0;f.scale.setScalar(rnd(1,1.9))}
  under.material.opacity=boost?.9:.4;
  // chase camera
  shake=Math.max(0,shake-dt*2);const s=shake*.45+(boost?.04:0);
  const narrow=camera.aspect<1;
  camera.position.set(damp(camera.position.x,x*.72,6,dt)+rnd(-s,s),(narrow?5.6:3.5)+air*.6+rnd(-s,s),narrow?12:8.2);
  camera.lookAt(x*.55,.9+air*.7,-9);camera.rotation.z+=-vx*.0022;
  const fov=(narrow?76:58)+speed*.16+(boost?8:0);if(Math.abs(camera.fov-fov)>.05){camera.fov=damp(camera.fov,fov,4,dt);camera.updateProjectionMatrix()}
  sky.position.copy(camera.position);
  // heads-up display
  $('speed').textContent=Math.round(speed*3.6);$('score').textContent=Math.round(score).toLocaleString();$('dist').textContent=(dist/1000).toFixed(2);
  $('lives').textContent='●'.repeat(Math.max(0,lives))+'○'.repeat(3-Math.max(0,lives));$('nitro').style.transform=`scaleX(${nitro})`;$('best').textContent=best.toLocaleString();
  wrap.classList.toggle('boosting',boost&&state==='play');
}
if(new URLSearchParams(location.search).has('debug'))window.__jump=d=>{dist=d;safe=1e9};
if(new URLSearchParams(location.search).has('debug'))window.__run=()=>({state,speed,dist,score,lives,nitro,x,air,calls:renderer.info.render.calls});
reset();state='menu';document.fonts.ready.then(()=>requestAnimationFrame(tick));
