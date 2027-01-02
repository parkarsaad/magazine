// SXN Night Run: an original 3D highway game.
// Rebuild:  npx esbuild src/game.js --bundle --minify --format=iife --outfile=js/game.bundle.js
import * as THREE from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {makeCar,makeCockpit,drawCluster,drawRadar,glass,rubber,alloy,trim,BRAKE} from './cars.js';
import {MAPS,BEND,createWorlds} from './maps.js';

import {MISSIONS,progress,complete,locked,hear,watch,save} from './missions.js';
import {bodywork} from './damage.js';
const $=id=>document.getElementById(id);
const wrap=$('game'), canvas=$('view');
const rnd=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.random()*a.length|0];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), lerp=THREE.MathUtils.lerp, damp=THREE.MathUtils.damp;

let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})}
catch(e){$('panel').innerHTML='<h2>3D is not available</h2><p>Try a recent browser with hardware acceleration switched on.</p>';throw e}
let ratio=Math.min(devicePixelRatio||1,1.75);
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
const scene=new THREE.Scene();
scene.fog=new THREE.Fog(0x140a2a,60,330);
const camera=new THREE.PerspectiveCamera(62,16/9,.1,900);

/* ---------- textures ---------- */
function tex(w,h,draw,rx=1,ry=1){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
const glowTex=tex(128,128,g=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(255,255,255,.45)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128)});
const speckle=(g,w,h,base,n,a)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<n;i++){g.fillStyle=`rgba(${Math.random()<.5?'255,255,255':'0,0,0'},${rnd(.02,a)})`;g.fillRect(rnd(0,w),rnd(0,h),2,2)}};
const ROAD_W=18, LANES=[-5.4,-1.8,1.8,5.4], ROAD_L=480, TILE=16;
const roadMap=tex(1024,1024,(g,w,h)=>{speckle(g,w,h,'#2b2d31',60000,.16);
  const X=x=>(x/ROAD_W+.5)*w;
  for(const x of LANES)for(const o of[-.85,.85]){const q=g.createLinearGradient(X(x+o)-22,0,X(x+o)+22,0);q.addColorStop(0,'rgba(0,0,0,0)');q.addColorStop(.5,'rgba(0,0,0,.3)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(X(x+o)-22,0,44,h)}
  for(let i=0;i<5;i++){g.fillStyle='rgba(8,9,11,.3)';g.fillRect(rnd(0,w),rnd(0,h),rnd(30,90),rnd(60,200))}
  g.lineCap='round';
  for(let i=0;i<14;i++){g.strokeStyle='rgba(6,6,8,.55)';g.lineWidth=rnd(1,2.5);let x=rnd(0,w),y=rnd(0,h);g.beginPath();g.moveTo(x,y);for(let k=0;k<9;k++){x+=rnd(-16,16);y+=rnd(4,24);g.lineTo(x,y)}g.stroke()}
  for(let i=0;i<7;i++){const x=X(pick(LANES)+pick([-.8,.8])),y=rnd(0,h*.7);g.strokeStyle=`rgba(5,5,6,${rnd(.25,.5)})`;g.lineWidth=13;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+rnd(-20,20),y+90,x+rnd(-45,45),y+rnd(150,280));g.stroke()}
  g.fillStyle='rgba(228,228,220,.9)';for(const x of[-3.6,0,3.6])g.fillRect(X(x)-4,0,8,h*.45);
  g.fillRect(X(-7.4)-6,0,11,h);g.fillStyle='#d9a93a';g.fillRect(X(7.4)-6,0,11,h);
  for(let i=0;i<9000;i++){g.fillStyle='rgba(30,32,36,.45)';g.fillRect(X(pick([-7.4,-3.6,0,3.6,7.4]))+rnd(-7,7),rnd(0,h),rnd(1,3),rnd(1,3))}},1,ROAD_L/TILE);
const asphaltN=(()=>{const N=256,h=Float32Array.from({length:N*N},Math.random);
  const t=tex(N,N,g=>{const im=g.createImageData(N,N),at=(x,y)=>h[((y+N)%N)*N+(x+N)%N];
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(y*N+x)*4;im.data.set([128+(at(x-1,y)-at(x+1,y))*90,128+(at(x,y+1)-at(x,y-1))*90,255,255],i)}g.putImageData(im,0,0)},6,ROAD_L/3);
  t.colorSpace=THREE.NoColorSpace;return t})();
const wetMap=tex(256,256,(g,w,h)=>{g.fillStyle='#777';g.fillRect(0,0,w,h);for(let i=0;i<70;i++){const x=rnd(0,w),y=rnd(0,h),r=rnd(6,34);const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(10,10,10,.9)');q.addColorStop(1,'rgba(10,10,10,0)');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)}},2,ROAD_L/TILE/2);
wetMap.colorSpace=THREE.NoColorSpace;

/* ---------- sky, lights, reflections ---------- */
const skyU={top:{value:new THREE.Color()},mid:{value:new THREE.Color()},low:{value:new THREE.Color()},sun:{value:new THREE.Color()},stars:{value:1},cloud:{value:.3},cloudCol:{value:new THREE.Color()},time:{value:0}};
const sky=new THREE.Mesh(new THREE.SphereGeometry(600,32,20),new THREE.ShaderMaterial({uniforms:skyU,side:THREE.BackSide,depthWrite:false,fog:false,
  vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform vec3 top,mid,low,sun,cloudCol;uniform float stars,cloud,time;varying vec3 p;
  float h(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 v){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(v);v*=2.03;a*=.5;}return s;}
  void main(){float y=max(p.y,0.);vec3 c=mix(low,mid,smoothstep(0.,.16,y));c=mix(c,top,smoothstep(.14,.6,y));
  float d=distance(p,normalize(vec3(.12,.1,-1.)));c+=sun*(smoothstep(.075,.07,d)*1.2+exp(-d*6.)*.45);
  vec2 g=floor(vec2(atan(p.x,p.z)*220.,p.y*220.));c+=stars*step(.9965,h(g))*smoothstep(.05,.3,y)*h(g+3.);
  vec2 q=p.xz/(y+.12);float k=smoothstep(1.-cloud,1.25-cloud*.6,fbm(q*1.7+vec2(time*.012,0.)))*smoothstep(.015,.12,y);
  c=mix(c,cloudCol+sun*exp(-d*3.)*.5,k*.85);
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
  strip(0xffffff,0,9,0,3,.2,16);strip(0xbfd0ff,-10,3,0,.2,1.5,20);strip(0xffe2c4,10,3,0,.2,1.5,20);strip(0xffd0a0,0,2,-14,14,1,.2);strip(0x8a92a8,0,6,12,16,.6,.2);
  const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(env,.02).texture;pm.dispose()}

/* ---------- road and ground ---------- */
const flat=(w,l,mat,y=0,x=0,z=-ROAD_L/2+40)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,l,1,120),mat);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);scene.add(m);return m};
const roadMat=new THREE.MeshStandardMaterial({map:roadMap,roughnessMap:wetMap,roughness:.85,metalness:.3,envMapIntensity:.75,normalMap:asphaltN,normalScale:new THREE.Vector2(.7,.7)});
flat(ROAD_W,ROAD_L,roadMat).receiveShadow=true;
const grassMap=tex(512,512,(g,w,h)=>{speckle(g,w,h,'#35402a',16000,.2);for(let i=0;i<2500;i++){g.strokeStyle=`hsl(${rnd(60,110)} ${rnd(18,40)}% ${rnd(14,34)}%)`;const x=rnd(0,w),y=rnd(0,h);g.beginPath();g.moveTo(x,y);g.lineTo(x+rnd(-3,3),y-rnd(3,9));g.stroke()}},32,ROAD_L/16);
const groundMat=new THREE.MeshStandardMaterial({map:grassMap,roughness:1});
flat(500,ROAD_L,groundMat,-.06).receiveShadow=true;
const gravel=tex(128,512,(g,w,h)=>speckle(g,w,h,'#4a4742',5000,.35),1,ROAD_L/12);
for(const x of[-10.1,10.1]){const side=flat(2.2,ROAD_L,new THREE.MeshStandardMaterial({map:gravel,roughness:1}),-.02,x);(gravel.userData.meshes||=[]).push(side)}
const glow=(color,size,opacity=1)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color,opacity,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));s.scale.set(size,size,1);return s};
const pool=(color,w,l,opacity)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,l),new THREE.MeshBasicMaterial({map:glowTex,color,opacity,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));m.rotation.x=-Math.PI/2;return m};

/* ---------- scenery that loops past ---------- */
const movers=[];
const loop=(obj,span=ROAD_L)=>{scene.add(obj);movers.push({obj,span});return obj};
const std=o=>new THREE.MeshStandardMaterial(o);
const railMat=std({color:0x9aa0a8,metalness:.9,roughness:.38});
const concrete=std({map:tex(256,64,(g,w,h)=>speckle(g,w,h,'#8b8a86',2500,.25),ROAD_L/4,1),roughness:.95});
for(const x of[-9.6,9.6]){for(const y of[.62,.9]){const r=new THREE.Mesh(new THREE.BoxGeometry(.1,.16,ROAD_L,1,1,120),railMat);r.position.set(x,y,-ROAD_L/2+40);r.castShadow=true;scene.add(r)}
  const base=new THREE.Mesh(new THREE.BoxGeometry(.5,.3,ROAD_L,1,1,120),concrete);base.position.set(x+Math.sign(x)*.25,.15,-ROAD_L/2+40);base.receiveShadow=true;scene.add(base)}
// things that repeat at a fixed spacing are one mesh that scrolls by one spacing and wraps
const strips=[];
const at=(geo,x,y,z)=>{const g=geo.index?geo.toNonIndexed():geo.clone();g.translate(x,y,z);return g};
const strip=(geos,mat,period,y=0)=>{const m=new THREE.Mesh(mergeGeometries(geos),mat);m.position.y=y;m.frustumCulled=false;scene.add(m);strips.push({m,period});return m};
{const posts=[],cats=[],post=new THREE.BoxGeometry(.14,.95,.12),cat=new THREE.BoxGeometry(.06,.09,.12);
  for(let z=56;z>-ROAD_L+40;z-=8)for(const x of[-9.6,9.6]){posts.push(at(post,x,.48,z));cats.push(at(cat,x-Math.sign(x)*.09,.82,z))}
  strip(posts,railMat,8);strip(cats,new THREE.MeshBasicMaterial({color:0xffc04a}),8);}
const lampColor=new THREE.Color(0xffd39a), lampGlows=[];
{const metal=[],bulbs=[],spills=[],halo=[];
  const pole=new THREE.CylinderGeometry(.09,.14,8,10),arm=new THREE.BoxGeometry(2.2,.1,.14),bulb=new THREE.BoxGeometry(.8,.1,.34),spill=new THREE.PlaneGeometry(10,15),streak=new THREE.PlaneGeometry(1.1,26);
  spill.rotateX(-Math.PI/2);streak.rotateX(-Math.PI/2);
  for(let i=-1;i<16;i++)for(const side of[-1,1]){const x=side*10.6,z=40-i*30-(side>0?15:0);
    metal.push(at(pole,x,4,z),at(arm,x-side,8,z));bulbs.push(at(bulb,x-side*2,7.93,z));spills.push(at(spill,x-side*3.6,.03,z),at(streak,x-side*4.6,.035,z+6));halo.push(x-side*2,7.86,z)}
  strip(metal,railMat,30);strip(bulbs,new THREE.MeshBasicMaterial({color:lampColor}),30);
  const sm=new THREE.MeshBasicMaterial({map:glowTex,color:lampColor,opacity:.17,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});strip(spills,sm,30);lampGlows.push(sm);
  const hm=new THREE.PointsMaterial({map:glowTex,color:lampColor,size:3,opacity:.75,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});
  const pts=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(halo,3)),hm);pts.frustumCulled=false;scene.add(pts);strips.push({m:pts,period:30});lampGlows.push(hm)}
// instanced scenery: every item keeps its own place and wraps at the far end
const herds=[],dummy=new THREE.Object3D();
function herd(geo,mat,items,shadow=false){const m=new THREE.InstancedMesh(geo,mat,items.length);m.frustumCulled=false;m.castShadow=shadow;scene.add(m);herds.push({m,items});
  items.forEach((it,i)=>{if(it.tint)m.setColorAt(i,it.tint)});return m}
function moveHerds(move){for(const{m,items}of herds){items.forEach((it,i)=>{it.z+=move;if(it.z>40)it.z-=ROAD_L;dummy.position.set(it.x,it.y||0,it.z);dummy.scale.set(it.sx,it.sy,it.sz);dummy.rotation.set(0,it.r||0,0);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)});m.instanceMatrix.needsUpdate=true}}
const winTex=warm=>tex(256,512,(g,w,h)=>{g.fillStyle='#1b1e24';g.fillRect(0,0,w,h);
  for(let y=6;y<h-6;y+=14){g.fillStyle='rgba(255,255,255,.05)';g.fillRect(0,y+10,w,2);
    for(let x=5;x<w-8;x+=13){const lit=Math.random()<.24;g.fillStyle=lit?`hsl(${warm?rnd(32,46):rnd(195,215)} ${rnd(30,70)}% ${rnd(55,82)}%)`:`hsl(215 18% ${rnd(9,17)}%)`;g.fillRect(x,y,9,9)}}});
const towers=[true,true,false,true].map(warm=>{const t=winTex(warm);return std({map:t,roughness:.3,metalness:.55,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.85,envMapIntensity:1.2})});
const unit=new THREE.BoxGeometry(1,1,1);unit.translate(0,.5,0);
towers.forEach((mat,k)=>herd(unit,mat,Array.from({length:24},(_,i)=>{const side=i%2?1:-1,w=rnd(8,17);
  return{x:side*rnd(30,85),z:40-rnd(0,ROAD_L),sx:w,sy:rnd(10,(i+k)%9?36:72),sz:rnd(8,16)}})));
{const trunk=new THREE.CylinderGeometry(.14,.24,2.4,7);trunk.translate(0,1.2,0);
  const parts=[];for(let i=0;i<9;i++){const p=new THREE.IcosahedronGeometry(rnd(.7,1.25),1);const a=p.attributes.position;for(let v=0;v<a.count;v++){const x=a.getX(v),y=a.getY(v),z=a.getZ(v),k=1+Math.sin(x*9.1+y*7.3+z*5.7)*.18;a.setXYZ(v,x*k,y*k,z*k)}p.computeVertexNormals();p.translate(rnd(-1,1),rnd(2.4,4.4),rnd(-1,1));parts.push(p)}
  const items=Array.from({length:130},(_,i)=>{const k=rnd(.7,1.5);return{x:(i%2?1:-1)*rnd(13.5,28),z:40-rnd(0,ROAD_L),sx:k,sy:k*rnd(.85,1.25),sz:k,r:rnd(0,6),tint:new THREE.Color().setHSL(rnd(.22,.34),rnd(.3,.5),rnd(.16,.3))}});
  herd(trunk,std({color:0x4a3628,roughness:1}),items.map(t=>({...t,tint:null})));
  herd(mergeGeometries(parts),std({color:0xffffff,roughness:.95,flatShading:true}),items,true)}
const ridges=[[330,26,.55],[420,52,.3]].map(([dist,height,dark],k)=>{const s=new THREE.Shape();s.moveTo(-520,-10);
  for(let x=-520;x<=520;x+=13){const peak=Math.abs(Math.sin(x*.011+k*2))*.6+Math.abs(Math.sin(x*.031+k))*.3;s.lineTo(x,height*(peak+rnd(0,.14))*Math.min(1,.25+Math.abs(x)/170))}
  s.lineTo(520,-10);const m=new THREE.Mesh(new THREE.ShapeGeometry(s),new THREE.MeshBasicMaterial({fog:false}));m.position.z=-dist;scene.add(m);return{m,dark}});
for(let i=0;i<4;i++){const g=new THREE.Group(),steel=[];
  const bar=(w,h,d,x,y,z,rz=0)=>{const q=new THREE.BoxGeometry(w,h,d);q.rotateZ(rz);steel.push(at(q,x,y,z))};
  for(const x of[-11.2,11.2])bar(.4,9.6,.4,x,4.8,0);
  for(const y of[8.6,9.7])bar(22.8,.16,.16,0,y,0);
  for(let x=-10.8;x<=10.8;x+=1.35)bar(.1,1.55,.1,x,9.15,0,(Math.round(x/1.35)%2?1:-1)*.72);
  g.add(new THREE.Mesh(mergeGeometries(steel),railMat));
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(9,2.2),new THREE.MeshStandardMaterial({roughness:.5,emissive:0xffffff,emissiveIntensity:.3}));
  const face=tex(512,128,(q,w,h)=>{q.fillStyle='#0d5c3f';q.fillRect(0,0,w,h);q.strokeStyle='#eef3ee';q.lineWidth=5;q.strokeRect(8,8,w-16,h-16);q.fillStyle='#f4f8f4';q.font='700 52px Display,system-ui';q.textAlign='center';q.fillText(['SXN NIGHT RUN','KEEP MOVING','NO BRAKES','STAY SHARP'][i],w/2,82)});
  sign.material.map=sign.material.emissiveMap=face;sign.position.set(0,8.3,.3);g.add(sign);g.position.z=-80-i*120;loop(g)}

/* ---------- weather ---------- */
const RAIN=900,rainPos=new Float32Array(RAIN*6);
for(let i=0;i<RAIN;i++){const x=rnd(-30,30),y=rnd(0,22),z=rnd(-70,14);rainPos.set([x,y,z,x,y-.7,z+.35],i*6)}
const rain=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(rainPos,3)),new THREE.LineBasicMaterial({color:0x9fc4ff,transparent:true,opacity:0}));
rain.frustumCulled=false;scene.add(rain);
const C=h=>new THREE.Color(h);
let ZONES=MAPS.city.zones;
const now={...ZONES[0]};for(const k of['top','mid','low','sun','fog','hemi','key','cloudCol','ground'])now[k]=ZONES[0][k].clone();
let flash=0;const BLACK=new THREE.Color(0);
function weather(z,dt){
  const a=1-Math.exp(-dt*.7);
  for(const k of['top','mid','low','sun','fog','hemi','key','cloudCol','ground'])now[k].lerp(z[k],a);
  for(const k of['k','stars','rain','rough','cloud','snow','sand','fogNear','fogFar','lights'])now[k]=lerp(now[k],z[k],a);
  skyU.top.value.copy(now.top);skyU.mid.value.copy(now.mid);skyU.low.value.copy(now.low);skyU.sun.value.copy(now.sun);skyU.stars.value=now.stars;skyU.cloud.value=now.cloud;skyU.cloudCol.value.copy(now.cloudCol);skyU.time.value=clock;
  for(const r of ridges)r.m.material.color.copy(now.fog).lerp(BLACK,r.dark);
  scene.fog.color.copy(now.fog);scene.fog.near=now.fogNear;scene.fog.far=now.fogFar;hemi.groundColor.copy(now.ground);hemi.color.copy(now.hemi);key.color.copy(now.key);key.intensity=now.k;roadMat.roughness=now.rough;
  if(now.rain>.4&&Math.random()<dt*.22)flash=1;
  flash=Math.max(0,flash-dt*4);hemi.intensity=1+flash*5;rain.material.opacity=now.rain;rain.visible=now.rain>.02;
  if(rain.visible){for(let i=0;i<RAIN*6;i+=6){let fall=dt*26,go=dt*speed*.35;
    if(rainPos[i+1]<0){fall-=22}rainPos[i+1]-=fall;rainPos[i+4]-=fall;rainPos[i+2]+=go;rainPos[i+5]+=go;
    if(rainPos[i+2]>14){rainPos[i+2]-=84;rainPos[i+5]-=84}}rain.geometry.attributes.position.needsUpdate=true}
}

/* ---------- cars ---------- */
const hero=makeCar(0x1539d8,'coupe',true);scene.add(hero);
const shine=new THREE.PointLight(0xbfd4ff,28,12,1.6);shine.position.set(0,3.2,3.6);hero.add(shine);
const under=pool(0x3f8cff,3.4,5,0);under.position.y=.05;hero.add(under);
const flames=[-.54,.54].map(x=>{const f=glow(0x55b8ff,1.4,0);f.position.set(x,.48,2.5);hero.add(f);return f});

/* ---------- cockpit, paint and showroom: looks only ---------- */
const cockpit=makeCockpit(hero.userData.paint);cockpit.group.visible=false;hero.add(cockpit.group);
const PAINTS=[['Cobalt',0x1539d8],['Rosso',0xb80f1e],['Pearl',0xdfe3ea],['Graphite',0x24272e],['Racing green',0x0b5a41],['Solar',0xf09a00],...MISSIONS.map(m=>[m.paint,m.colour])];
let paintAt=0;try{paintAt=(+localStorage.getItem('sxn-paint')||0)%PAINTS.length}catch{}
if(!PAINTS[paintAt]||locked(PAINTS[paintAt][0]))paintAt=0;
hero.userData.paint.color.set(PAINTS[paintAt][1]);
let view='chase';try{view=localStorage.getItem('sxn-view')==='cockpit'?'cockpit':'chase'}catch{}
const studio=new THREE.Scene();studio.background=new THREE.Color(0x07080b);studio.fog=new THREE.Fog(0x07080b,14,34);
{const floor=new THREE.Mesh(new THREE.CircleGeometry(24,64),std({color:0x0d0f14,roughness:.42,metalness:.55,envMapIntensity:.35}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;studio.add(floor);
  for(const r of[3.6,3.72]){const ring=new THREE.Mesh(new THREE.TorusGeometry(r,.012,6,120),new THREE.MeshBasicMaterial({color:r>3.65?0xe8202f:0x8a93a8}));ring.rotation.x=Math.PI/2;ring.position.y=.01;studio.add(ring)}
  const soft=new THREE.MeshBasicMaterial({color:new THREE.Color(0xffffff).multiplyScalar(1.05)});
  for(const[x,y,z,w,d]of[[0,4.6,0,.5,6],[-4.5,3.6,0,.16,7],[4.5,3.6,0,.16,7]]){const l=new THREE.Mesh(new THREE.BoxGeometry(w,.06,d),soft);l.position.set(x,y,z);studio.add(l)}
  const wall=new THREE.MeshBasicMaterial({color:0x2a3550});for(let i=0;i<28;i++){const a=i/28*Math.PI*2,p=new THREE.Mesh(new THREE.BoxGeometry(.05,5,.05),wall);p.position.set(Math.cos(a)*15,2.5,Math.sin(a)*15);studio.add(p)}
  studio.add(new THREE.HemisphereLight(0xcfd8ff,0x101014,.7));
  const sun=new THREE.DirectionalLight(0xffffff,1.7);sun.position.set(4,9,3);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-5});studio.add(sun);
  const rim=new THREE.DirectionalLight(0x6f8cff,.9);rim.position.set(-6,3,-6);studio.add(rim)}
let garage=false,inside=false;const orbit={a:2.55,h:.26,d:7,drag:null,idle:9};

/* ---------- traffic, pickups, ramps, sparks ---------- */
const COLOURS=[0xc4142e,0xe8ebf2,0x1d1f27,0xf2a900,0x0f8a66,0x7a2bd1,0x7d8799,0xff5a1f];
const traffic=Array.from({length:12},(_,i)=>{const car=makeCar(COLOURS[i%COLOURS.length],i<7?'coupe':i<10?'suv':'truck');scene.add(car);return{car,v:0,lane:0,to:0,wait:0,passed:false}});
const orbs=Array.from({length:4},()=>{const g=new THREE.Group();g.add(new THREE.Mesh(new THREE.OctahedronGeometry(.55),new THREE.MeshBasicMaterial({color:0x5dffd0})),glow(0x5dffd0,3.4,.8));g.position.y=1.1;scene.add(g);return g});
const ramps=Array.from({length:2},()=>{const s=new THREE.Shape([new THREE.Vector2(-2.6,0),new THREE.Vector2(2.6,0),new THREE.Vector2(2.6,1.3)]);
  const geo=new THREE.ExtrudeGeometry(s,{depth:3,bevelEnabled:false});geo.translate(0,0,-1.5);geo.rotateY(Math.PI/2);
  const m=new THREE.Mesh(geo,std({map:tex(128,128,(g)=>{g.fillStyle='#e8b10c';g.fillRect(0,0,128,128);g.fillStyle='#17181b';for(let i=-128;i<256;i+=64){g.beginPath();g.moveTo(i,0);g.lineTo(i+32,0);g.lineTo(i-96,128);g.lineTo(i-128,128);g.fill()}},.5,.5),metalness:.4,roughness:.45,emissive:0x2a1e00}));const g=new THREE.Group();g.add(m,pool(0xffd23f,5,8,.45));g.children[1].position.y=.05;scene.add(g);return g});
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

/* ---------- visual physics: none of this feeds back into driving or collisions ---------- */
const spring=(s,target,k,c,dt)=>{s.v+=((target-s.p)*k-s.v*c)*dt;s.p+=s.v*dt;return s.p};
const roll={p:0,v:0},pitch={p:0,v:0},heave={p:0,v:0};let lastVx=0,lastSpeed=28,lastAir=0,wasHit=3;
const puffTex=tex(128,128,g=>{for(let i=0;i<26;i++){const x=64+rnd(-28,28),y=64+rnd(-28,28),r=rnd(14,34),q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(255,255,255,.22)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)}});
const puffs=Array.from({length:90},()=>{const p=new THREE.Sprite(new THREE.SpriteMaterial({map:puffTex,transparent:true,opacity:0,depthWrite:false}));p.visible=false;scene.add(p);return{p,life:0,max:1,v:new THREE.Vector3(),grow:1,a:0}});
let puffN=0;
function puff(x,y,z,color,a,size,life,grow=3){const q=puffs[puffN++%puffs.length];q.p.position.set(x,y,z);q.p.material.color.set(color);q.p.material.rotation=rnd(0,6);q.p.scale.setScalar(size);q.v.set(rnd(-.8,.8),rnd(.4,1.6),rnd(-1,1));Object.assign(q,{life,max:life,a,grow});q.p.visible=true}
const skidGeo=new THREE.PlaneGeometry(.3,1);skidGeo.rotateX(-Math.PI/2);
const skids=Array.from({length:160},()=>{const m=new THREE.Mesh(skidGeo,new THREE.MeshBasicMaterial({color:0x020203,transparent:true,opacity:0,depthWrite:false}));m.visible=false;scene.add(m);return m});
let skidN=0;function skid(x,z,len){const m=skids[skidN++%skids.length];m.position.set(x,.018,z);m.scale.z=len;m.material.opacity=.5;m.visible=true}
const bits=Array.from({length:48},(_,i)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(rnd(.1,.45),rnd(.03,.12),rnd(.1,.35)),[trim,glass,alloy,rubber][i%4].clone());m.visible=false;scene.add(m);return{m,v:new THREE.Vector3(),w:new THREE.Vector3(),life:0}});
function wreck(t){
  const u=t.car.userData,dir=Math.sign(t.car.position.x-x)||1;
  u.knock={t:1.7,x:0,y:0,vx:dir*rnd(3,6),vy:rnd(3.5,5.5),spin:0,w:dir*rnd(4,7),tip:0};
  bits.forEach((b,i)=>{if(i%2&&i>30)return;b.m.material.color.copy(i%3?b.m.material.color:u.paint.color);b.m.position.set((x+t.car.position.x)/2,rnd(.4,1.3),-1.5);b.v.set(rnd(-9,9),rnd(2,9),rnd(-12,4));b.w.set(rnd(-9,9),rnd(-9,9),rnd(-9,9));b.life=rnd(1.2,2.4);b.m.visible=true});
  for(let i=0;i<16;i++)puff(x+rnd(-1,1),rnd(.3,1.4),-1+rnd(-1,1),0x8a8d92,.5,1.4,rnd(.6,1.4));
  heave.v-=1.6;roll.v+=dir*1.4}
function physics(dt){
  if(!dt)return;const playing=state==='play',move=speed*dt,u=hero.userData;
  const ax=(vx-lastVx)/dt,az=(speed-lastSpeed)/dt;lastVx=vx;lastSpeed=speed;
  if(lastAir>0&&air===0)heave.v-=2.6;lastAir=air;
  const bump=air===0?(Math.random()-.5)*speed*.0012:0;
  u.body.rotation.z=spring(roll,clamp(ax*.0016+vx*.002,-.085,.085),90,11,dt);
  u.body.rotation.x=spring(pitch,air>0?vy*.014:clamp(az*.0028,-.055,.05),80,10,dt);
  heave.v+=bump;u.body.position.y=clamp(spring(heave,0,150,13,dt),-.16,.14);
  const braking=playing&&!!input.down&&!boost&&speed>20&&air===0,hard=playing&&Math.abs(vx)>9&&Math.abs(ax)>25&&speed>35&&air===0;
  for(const w of u.wheels){w.userData.spin.rotation.x-=move/w.userData.r;if(w.userData.front)w.rotation.y=damp(w.rotation.y,-vx*.022,10,dt)}
  BRAKE.color.set(0xc8142c).multiplyScalar(braking?2:1);
  u.tails.forEach(g=>{g.material.opacity=braking?.45:.2;g.scale.setScalar(braking?.8:.55)});u.trail.material.opacity=braking?.45:.1;
  u.ao.position.y=.022-air;u.ao.material.opacity=1/(1+air*.7);
  if(braking||hard)for(const sx of[-1,1]){skid(x+sx*.95,1.45+move/2,Math.max(.6,move*1.2));if(Math.random()<dt*22)puff(x+sx,.25,1.9,0xc6c9cf,.32,.8,rnd(.5,.9))}
  if(air===0&&Math.abs(x)>6.9&&speed>15&&Math.random()<dt*30)puff(x+Math.sign(x),.25,1.8,0x8d7b62,.5,1,rnd(.5,1));
  if(air===0&&now.rain>.25&&Math.random()<dt*40)puff(x+pick([-1,1]),.35,2.2,0xaebfd2,.22,.9,.45,5);
  if(playing&&boost&&Math.random()<dt*30)puff(x+pick([-.55,.55]),.45,2.7,0x9fb4d8,.2,.5,.35,5);
  for(const t of traffic){const c=t.car,cu=c.userData;
    for(const w of cu.wheels)if(w.userData.front)w.rotation.y=damp(w.rotation.y,t.to!==t.lane&&t.signal<=0?-(LANES[t.to]-c.position.x)*.07:0,8,dt);
    const lean=t.to!==t.lane&&t.signal<=0?(LANES[t.to]-c.position.x)*.014:0;cu.body.rotation.z=damp(cu.body.rotation.z,lean,5,dt);
    const k=cu.knock;if(!k)continue;
    k.t-=dt;k.vy-=20*dt;k.y+=k.vy*dt;if(k.y<0){k.y=0;k.vy=Math.abs(k.vy)>2?-k.vy*.35:0}
    k.x+=k.vx*dt;k.spin+=k.w*dt;k.vx*=Math.exp(-dt*1.8);k.w*=Math.exp(-dt*1.6);k.tip=damp(k.tip,k.y*.22,8,dt);
    const settle=clamp(k.t/.6,0,1);cu.rig.position.set(k.x*settle,k.y*settle,0);cu.rig.rotation.set(0,Math.atan2(Math.sin(k.spin),Math.cos(k.spin))*settle,k.tip*Math.sign(k.vx)*settle);
    if(Math.random()<dt*24)puff(c.position.x+cu.rig.position.x,.7,c.position.z,0x55585e,.45,1.1,rnd(.6,1.2));
    if(k.t<=0||c.position.z<-150){cu.knock=null;cu.rig.position.set(0,0,0);cu.rig.rotation.set(0,0,0)}}
  for(const q of puffs){if(q.life<=0)continue;q.life-=dt;q.p.position.addScaledVector(q.v,dt);q.p.position.z+=move*.55;q.p.scale.addScalar(q.grow*dt);q.p.material.opacity=Math.max(0,q.a*q.life/q.max);if(q.life<=0)q.p.visible=false}
  for(const m of skids){if(!m.visible)continue;m.position.z+=move;m.material.opacity-=dt*.12;if(m.position.z>16||m.material.opacity<=0)m.visible=false}
  for(const b of bits){if(b.life<=0)continue;b.life-=dt;b.v.y-=22*dt;b.m.position.addScaledVector(b.v,dt);b.m.position.z+=move*.5;
    if(b.m.position.y<.08){b.m.position.y=.08;b.v.y*=-.4;b.v.x*=.7;b.v.z*=.7;b.w.multiplyScalar(.6)}
    b.m.rotation.x+=b.w.x*dt;b.m.rotation.y+=b.w.y*dt;b.m.rotation.z+=b.w.z*dt;if(b.life<=0)b.m.visible=false}
}

/* ---------- maps: scenery, weather and road shape only ---------- */
const worlds=createWorlds(scene,ROAD_L);
const cityOnly=[...herds.map(h=>h.m),...strips.slice(2).map(t=>t.m),...ridges.map(r=>r.m),...gravel.userData.meshes];
let map='city';try{const m=localStorage.getItem('sxn-map');if(MAPS[m])map=m}catch{}
let lastLights=-1;
function setMap(id){
  map=id;try{localStorage.setItem('sxn-map',id)}catch{}
  ZONES=MAPS[id].zones;zone=0;
  const z=ZONES[0];for(const k in z)now[k]=z[k]?.isColor?z[k].clone():z[k];
  worlds.desert.group.visible=id==='desert';worlds.mountain.group.visible=id==='mountain';
  for(const m of cityOnly)m.visible=id==='city';
  // only the city road is wet: by day the puddle map reads as pale blotches
  const wet=id==='city';roadMat.roughnessMap=wet?wetMap:null;roadMat.metalness=wet?.3:.05;roadMat.envMapIntensity=wet?.75:.3;roadMat.needsUpdate=true;
  worlds.dust.clear();lastLights=-1;
  for(const b of document.querySelectorAll('[data-map]'))b.setAttribute('aria-pressed',b.dataset.map===id)}
function scenery(dt){
  const world=worlds[map],move=speed*dt,snowy=now.snow;
  if(state==='play')award(watch(map,dist,score));
  if(map==='city')BEND.value.set(0,0);
  else{const bx=map==='mountain'?Math.sin(dist/150+.6)*.0017+Math.sin(dist/67)*.0004:Math.sin(dist/320+.8)*.00035;
    const by=map==='mountain'?Math.sin(dist/110+1)*.0006:Math.sin(dist/140)*.00024;
    BEND.value.set(damp(BEND.value.x,bx,2,dt),damp(BEND.value.y,by,2,dt))}
  // ground for this map; snow settles over the grass and pines on the summit
  const ground=map==='city'?grassMap:map==='desert'?world.ground:snowy>.5?world.snowGround:world.ground;
  if(groundMat.map!==ground){groundMat.map=ground;groundMat.needsUpdate=true}
  if(map!=='city')ground.offset.y=(ground.offset.y+move/20)%1;
  if(map==='mountain'){world.slush.opacity=snowy;world.pineMat.color.setScalar(1+snowy*3.2)}
  if(Math.abs(now.lights-lastLights)>.01){lastLights=now.lights;for(const c of[hero,...traffic.map(t=>t.car)]){const u=c.userData;u.beam.material.opacity=(c===hero?.3:.14)*now.lights;u.trail.visible=now.lights>.3}}
  worlds.update(world,move);
  const d=worlds.dust;d.mat.uniforms.scale.value=renderer.domElement.height*.9;
  const rate=n=>{const v=n*dt;return(v|0)+(Math.random()<v%1?1:0)};
  if(map==='desert'){
    const tone=now.sand>.8?0xb88a52:0xd6ab72,hard=state==='play'&&(!!input.down||Math.abs(vx)>8),off=Math.abs(x)>6.4;
    if(air===0&&speed>6)for(const sx of[-.98,.98]){const more=(hard?2:1)*(off?2:1)*(boost?1.5:1),side=Math.sign(sx);
      for(let i=rate(speed*.5*more);i>0;i--)d.emit(x+sx+rnd(-.2,.2),rnd(.15,.4),2+rnd(0,.5),side*rnd(.4,3)-vx*.3,rnd(.8,hard||off?4.5:2.8),rnd(-3,3)-speed*.8,tone,rnd(.14,.3),rnd(.35,.8),rnd(.45,1),rnd(1.4,2.6),1.6);
      for(let i=rate(speed*2.4*more);i>0;i--)d.emit(x+sx+rnd(-.18,.18),rnd(.08,.3),1.9+rnd(0,.4),side*rnd(-.6,2.6),rnd(1.5,hard||off?7:5),rnd(-2,2)-speed*.86,pick([0xf0c98a,0xc4925a,0x8e6234]),rnd(.7,1),rnd(.035,.09),rnd(.3,.8),0,12)}
    for(const t of traffic){const p=t.car.position;if(p.z<-90||p.z>10)continue;for(let i=rate(16);i>0;i--)d.emit(p.x+rnd(-1,1),.3,p.z+t.car.userData.len/2,rnd(-1,1),rnd(.4,1.8),-t.v*.6,tone,.26,rnd(.7,1.4),rnd(.6,1.1),2.6,1)}
    // wind-blown sand
    for(let i=rate(now.sand*(now.sand>.8?320:45));i>0;i--){const storm=now.sand>.8;d.emit(rnd(-28,14),rnd(.05,storm?7:.5),rnd(-70,6),rnd(7,storm?22:12),rnd(-.3,.5),0,tone,storm?rnd(.1,.3):.22,storm?rnd(.3,2.6):rnd(.2,.55),rnd(.8,2),storm?.6:.2)}}
  if(map==='mountain'){
    for(let i=rate(snowy*420);i>0;i--)d.emit(rnd(-22,22),rnd(2,12),rnd(-60,8),rnd(-1.5,1.5),rnd(-3.4,-1.6),0,0xffffff,rnd(.5,.95),rnd(.05,.14),rnd(2,3.6));
    if(air===0&&speed>12&&snowy>.3)for(const sx of[-.98,.98])for(let i=rate(speed*.5*snowy);i>0;i--)d.emit(x+sx,.2,1.8,sx*rnd(0,1.6),rnd(.5,2.4),rnd(-3,2)-speed*.7,0xeef4fb,rnd(.2,.45),rnd(.35,.8),rnd(.3,.8),2.4,3)}
  d.update(dt,move)}
for(const b of document.querySelectorAll('[data-map]'))b.onclick=()=>{if(state==='paused')return;setMap(b.dataset.map);if(state==='over'){reset();state='menu';wrap.classList.remove('over');show('Night Run','Pick a map and start your engine.','Start engine')}};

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
let health=100,idle=0,wall=0,scrapeT=0,assist=null,dying=0,work=null,state='menu',speed=22,dist=0,score=0,combo=0,comboT=0,lives=3,nitro=.5,boost=false,air=0,vy=0,safe=0,shake=0,slow=1,zone=0,x=0,vx=0;
let best=0;try{best=+localStorage.getItem('sxn-best')||0}catch{}
const input={left:0,right:0,up:0,down:0,boost:0};
const toast=(t,c='')=>{const e=$('toast');e.textContent=t;e.className='';void e.offsetWidth;e.className='show '+c;if(state==='play')award(hear(t))};
// announced a moment later so it does not cover the message that earned it
function award(won){for(const m of won){save();setTimeout(()=>{toast(`Paint unlocked: ${m.paint}`,'zone');swatches()},1300)}}
function reset(){
  speed=28;dist=0;score=0;combo=0;lives=3;health=100;idle=0;wall=0;assist=null;dying=0;(work??=bodywork(hero)).repair();nitro=.5;air=0;vy=0;safe=2;x=LANES[1];vx=0;zone=0;slow=1;
  traffic.forEach((t,i)=>{t.car.position.z=999;place(t,-55-i*26)});
  orbs.forEach((o,i)=>o.position.set(pick(LANES),1.1,-80-i*95));ramps.forEach((r,i)=>r.position.set(pick(LANES),0,-260-i*330))}
function start(){audio();if(state!=='paused')reset();state='play';wrap.classList.add('playing');wrap.classList.remove('over');$('panel').hidden=true;canvas.focus({preventScroll:true})}
function pause(){if(state!=='play')return;state='paused';show('Paused','Take a breath. Your run is waiting.','Resume')}
function show(title,text,button){save();$('maps').hidden=state==='paused';wrap.classList.remove('playing');$('panel').hidden=false;$('ptitle').textContent=title;$('ptext').textContent=text;$('play').textContent=button}
const WALL=8.35;
function over(){state='over';wrap.classList.add('over');const s=Math.round(score),record=s>best;if(record){best=s;try{localStorage.setItem('sxn-best',s)}catch{}}
  show(health<=0?(record?'Broke down. New best':'Broke down'):record?'New best run':'Run over',`${s.toLocaleString()} points over ${(dist/1000).toFixed(2)} km. Best: ${best.toLocaleString()}.`,'Drive again')}
/* damage: 100 is a clean car, 0 is a breakdown */
function hurt(amount,px,pz,depth){
  if(dying>0||health<=0)return;
  health=Math.max(0,health-amount);lives=Math.ceil(health/34);work.dent(new THREE.Vector3(px,.6,pz),depth);
  if(health<=0){dying=3.2;combo=0;boost=false;noise(1.4,600,.9);toast('Engine failure','bad')}}
function crash(t){
  combo=0;safe=1.6;shake=1;slow=.35;speed=Math.max(14,speed*.4);noise(.9,3000,.9);wreck(t);
  burst((x+t.car.position.x)/2,1,-1,90,11);t.v=speed+22;t.car.position.z-=3;
  hurt(34,clamp(t.car.position.x-x,-.6,.6),t.car.position.z<0?-2:2,.34);
  if(health>0)toast(`Crash! Car at ${Math.round(health)}%`,'bad')}
function sideswipe(t,wide){
  const p=t.car.position,side=Math.sign(p.x-x)||1,force=8+Math.min(14,Math.abs(vx));
  combo=0;safe=.7;shake=.6;speed*=.86;noise(.4,2200,.7);burst(x+side*hero.userData.w/2,.8,p.z*.5,40,8);
  x=clamp(p.x-side*(wide+.25),-WALL,WALL);vx=-side*7;p.x+=side*.35;t.v=Math.max(10,t.v-3);
  hurt(force,side*hero.userData.w/2,clamp(p.z,-1.6,1.6),.22);
  if(health>0)toast(`Side hit! Car at ${Math.round(health)}%`,'bad')}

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
studio.environment=scene.environment;
const composer=new EffectComposer(renderer),pass=new RenderPass(scene,camera);composer.addPass(pass);
const bloom=new UnrealBloomPass(new THREE.Vector2(512,512),.42,.5,.86);composer.addPass(bloom);
const blur=new ShaderPass({uniforms:{tDiffuse:{value:null},amount:{value:0}},
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D tDiffuse;uniform float amount;varying vec2 v;
  void main(){vec2 d=v-vec2(.5,.52);float m=smoothstep(.16,.62,length(d*vec2(1.,1.25)))*amount;vec3 c=vec3(0.);
  for(int i=0;i<10;i++)c+=texture2D(tDiffuse,v-d*m*float(i)*.1).rgb;c/=10.;
  c*=1.-.32*smoothstep(.38,.85,length(v-.5));gl_FragColor=vec4(c,1.);}`});
composer.addPass(blur);composer.addPass(new OutputPass());
let high=true;try{high=localStorage.getItem('sxn-gfx')!=='low'}catch{}
function quality(){ratio=high?Math.min(devicePixelRatio||1,1.75):1;useBloom=high;key.shadow.mapSize.setScalar(high?2048:1024);key.shadow.map?.dispose();key.shadow.map=null;$('gfx').textContent=high?'Graphics: high':'Graphics: low';resize()}
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);composer.setPixelRatio(ratio);composer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()}
new ResizeObserver(resize).observe(canvas);

/* ---------- the loop ---------- */
let last=performance.now(),slowFrames=0,clock=0,useBloom=true;
quality();$('gfx').onclick=()=>{high=!high;try{localStorage.setItem('sxn-gfx',high?'high':'low')}catch{}quality()};
function tick(ms){
  requestAnimationFrame(tick);
  const raw=Math.min(.05,(ms-last)/1000);last=ms;
  if(!visible||document.hidden||state==='paused'){hum(false);return}
  bloom.strength=garage?.14:.42;bloom.threshold=garage?.97:.86;
  if(garage){BEND.value.set(0,0);worlds.dust.pts.visible=false;showroom(raw);return}
  worlds.dust.pts.visible=true;
  // drop resolution, then bloom, if this device cannot keep up
  if(state==='play'){slowFrames=raw>.028?slowFrames+1:Math.max(0,slowFrames-2);if(slowFrames>90){slowFrames=0;if(ratio>1){ratio=1;resize()}else if(ratio>.75){ratio=.75;resize()}else{useBloom=false;high=false;$('gfx').textContent='Graphics: low'}}}
  slow=damp(slow,1,1.6,raw);const dt=raw*slow;clock+=dt;
  if(state==='play')drive(dt);else if(state==='menu'){speed=22;x=damp(x,LANES[1]+Math.sin(clock*.5)*1.2,2,dt)}else speed=damp(speed,0,2,dt);
  world(dt);physics(dt);hum(state==='play');
  blur.uniforms.amount.value=damp(blur.uniforms.amount.value,state==='play'?clamp((speed-38)/90,0,.3)*.34+(boost?.13:0):0,4,raw);
  cabin(dt,raw);
  useBloom?composer.render():renderer.render(scene,camera);
}
let frame=0;
const mirrorCam=new THREE.PerspectiveCamera(24,320/96,.5,300);
// cockpit camera, instruments and mirror; reads the game, never writes to it
function cabin(dt,raw){
  const on=view==='cockpit';
  cockpit.group.visible=on;hero.userData.rig.visible=!on;hero.userData.beam.visible=true;hero.userData.trail.visible=hero.userData.ao.visible=!on;
  for(const f of flames)f.visible=!on;
  if(on)hero.visible=true;
  const near=on?.04:.1;if(camera.near!==near){camera.near=near;camera.updateProjectionMatrix()}
  if(!on)return;
  blur.uniforms.amount.value=0;
  const s=shake*.035+(boost?.004:0),j=Math.sin(clock*47)*s,k=Math.sin(clock*59+1)*s;
  hero.updateMatrixWorld();
  camera.position.set(-.4+j,1.23+k+heave.p*.35,.45).applyMatrix4(hero.matrixWorld);
  camera.lookAt(new THREE.Vector3(-.33,.71+pitch.p*1.5,-4).applyMatrix4(hero.matrixWorld));camera.rotateZ(roll.p*-.3);
  const fov=(camera.aspect<1?88:68)+(boost?6:0)+speed*.04;if(Math.abs(camera.fov-fov)>.05){camera.fov=damp(camera.fov,fov,5,raw);camera.updateProjectionMatrix()}
  sky.position.copy(camera.position);
  cockpit.turn.rotation.z=damp(cockpit.turn.rotation.z,-vx*.075,12,raw);
  cockpit.drops.material.opacity=clamp((now.rain-.1)*1.6,0,.6);cockpit.dropTex.offset.y=(cockpit.dropTex.offset.y+raw*(.05+speed*.002))%1;
  const sweep=now.rain>.2?(1-Math.cos(clock*4.2))*.95:0;for(const w of cockpit.wipers){w.rotation.x=-1.02+Math.PI/2;w.userData.arm.rotation.y=0;w.userData.arm.rotation.z=.06+sweep}
  if(frame++%3===0){
    drawCluster(cockpit.cluster,Math.round(speed*3.6),nitro,lives,Math.round(score).toLocaleString(),(dist/1000).toFixed(2));
    drawRadar(cockpit.radar,x,traffic.map(t=>({x:t.car.position.x,z:t.car.position.z})));
    hero.visible=false;mirrorCam.position.set(x,1.7+air,1.6);mirrorCam.lookAt(x,1.1+air,30);
    renderer.setRenderTarget(cockpit.target);renderer.render(scene,mirrorCam);renderer.setRenderTarget(null);hero.visible=true}
}
function showroom(dt){
  orbit.idle+=dt;if(orbit.idle>2.5&&!inside)orbit.a+=dt*.22;
  cockpit.group.visible=inside;hero.userData.rig.visible=!inside;
  if(inside){
    hero.updateMatrixWorld();const yaw=orbit.a-2.55,h=clamp(orbit.h-.26,-.5,.5);
    camera.position.set(-.38,1.25,.55);camera.lookAt(-.38+Math.sin(-yaw)*3,1.25-.55-h*2.4,.55-Math.cos(yaw)*3);
    camera.near=.04;camera.fov=camera.aspect<1?88:70;
    drawCluster(cockpit.cluster,0,1,3,'0','0.00');drawRadar(cockpit.radar,0,[])
  }else{
    const d=orbit.d*(camera.aspect<1?1.95:1);
    camera.position.set(Math.sin(orbit.a)*Math.cos(orbit.h)*d,.55+Math.sin(orbit.h)*d,Math.cos(orbit.a)*Math.cos(orbit.h)*d);camera.lookAt(0,.62,0);camera.near=.1;camera.fov=38}
  camera.updateProjectionMatrix();blur.uniforms.amount.value=0;
  useBloom?composer.render():renderer.render(studio,camera);
}
function enterGarage(){
  if(state==='play'||state==='paused')return;garage=true;inside=false;orbit.a=2.55;orbit.h=.26;orbit.d=7;orbit.idle=9;
  studio.add(hero);pass.scene=studio;hero.position.set(0,0,0);hero.rotation.set(0,0,0);hero.visible=true;
  const u=hero.userData;u.body.rotation.set(0,0,0);u.body.position.y=0;u.rig.visible=true;u.beam.visible=u.trail.visible=false;u.ao.visible=true;u.ao.position.y=.022;u.ao.material.opacity=1;
  u.tails.forEach(g=>g.material.opacity=.12);u.body.children.forEach(o=>{if(o.isSprite){o.userData.o??=o.material.opacity;o.material.opacity=.12}});for(const w of u.wheels)w.rotation.y=w.userData.front?.32:0;for(const f of flames)f.visible=false;under.visible=false;shine.visible=false;
  wrap.classList.add('garage');$('panel').hidden=true;$('garage').hidden=false;swatches()}
function leaveGarage(){
  garage=false;inside=false;scene.add(hero);pass.scene=scene;under.visible=shine.visible=true;hero.userData.beam.visible=hero.userData.trail.visible=true;
  cockpit.group.visible=false;hero.userData.rig.visible=true;hero.userData.body.children.forEach(o=>{if(o.isSprite)o.material.opacity=o.userData.o});for(const f of flames)f.visible=true;camera.fov=62;camera.updateProjectionMatrix();
  wrap.classList.remove('garage');$('garage').hidden=true;$('panel').hidden=false}
function swatches(){const box=$('paints');box.textContent='';PAINTS.forEach(([name,c],i)=>{const b=document.createElement('button'),need=locked(name);b.style.background='#'+c.toString(16).padStart(6,'0');b.setAttribute('aria-label',need?`${name} paint, locked: ${need.text}`:name+' paint');b.setAttribute('aria-pressed',i===paintAt);
  if(need)b.className='locked';
  b.onclick=()=>{if(need){$('pname').textContent=`${name} is locked. ${need.text}.`;return}paintAt=i;hero.userData.paint.color.set(c);try{localStorage.setItem('sxn-paint',i)}catch{}swatches()};box.append(b)});$('pname').textContent=PAINTS[paintAt][0]}
function missionList(){$('mlist').replaceChildren(...MISSIONS.map(m=>{const li=document.createElement('li'),p=progress(m),far=m.id==='desert'||m.id==='mountain';if(complete(m))li.className='done';
  li.innerHTML=`<i style="background:#${m.colour.toString(16).padStart(6,'0')}"></i><div><b>${m.title}</b><span>${m.text}</span><progress max="${m.goal}" value="${p}" aria-label="${m.title} progress"></progress></div><em>${complete(m)?m.paint+' unlocked':far?`${(p/1000).toFixed(1)} of 3 km`:`${p.toLocaleString()} of ${m.goal.toLocaleString()}`}</em>`;return li}))}
$('tomissions').onclick=()=>{missionList();$('missions').showModal()};
$('togarage').onclick=enterGarage;$('leave').onclick=leaveGarage;
$('look').onclick=()=>{inside=!inside;orbit.a=2.55;orbit.h=.26;orbit.idle=0;$('look').textContent=inside?'See the outside':'Sit inside'};
canvas.addEventListener('pointerdown',e=>{if(garage){orbit.drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)}});
canvas.addEventListener('pointermove',e=>{if(!garage||!orbit.drag)return;orbit.a-=(e.clientX-orbit.drag[0])*.008;orbit.h=clamp(orbit.h+(e.clientY-orbit.drag[1])*.004,.04,.8);orbit.drag=[e.clientX,e.clientY];orbit.idle=0});
for(const n of['pointerup','pointercancel'])canvas.addEventListener(n,()=>orbit.drag=null);
canvas.addEventListener('wheel',e=>{if(garage){e.preventDefault();orbit.d=clamp(orbit.d+e.deltaY*.004,4.8,9.5);orbit.idle=0}},{passive:false});
function setView(v){view=v;try{localStorage.setItem('sxn-view',v)}catch{}$('cam').textContent=v==='cockpit'?'View: cockpit':'View: chase';wrap.classList.toggle('cockpit',v==='cockpit')}
$('cam').onclick=()=>{setView(view==='chase'?'cockpit':'chase');canvas.focus({preventScroll:true})};
addEventListener('keydown',e=>{if(e.code==='KeyC'&&state==='play'&&!e.repeat)setView(view==='chase'?'cockpit':'chase')});
setView(view);
function drive(dt){
  if(dying>0){ // broken down: no power, coast to a stop
    dying-=dt;boost=false;speed=damp(speed,0,1.5,dt);vx=damp(vx,0,2,dt);x=clamp(x+vx*dt,-WALL,WALL);dist+=speed*dt;shake=Math.max(shake,dying*.08);
    if(dying<=0){dying=0;speed=0;over()}return}
  const wounded=health<20?.62:health<45?.8:1,top=Math.min(72,42+dist/220)*wounded;
  boost=!!input.boost&&nitro>.01;
  if(boost)nitro=Math.max(0,nitro-dt*.3);else nitro=Math.min(1,nitro+dt*.018);
  const target=wall>0?13:boost?top+28*wounded:input.down?18:input.up?top+8:top;
  speed=damp(speed,target,wall>0?1.5:boost?2.2:input.down?2.4:.55,dt);
  const steer=input.right-input.left,touched=steer||input.up||input.down||input.boost;
  idle=touched?0:idle+dt;
  // left alone, or leaning on the barrier: bring the car back to the middle of the road
  if(assist===null&&((idle>4&&Math.abs(x)>2.4)||scrapeT>2.5))assist=x<0?LANES[1]:LANES[2];
  if(assist!==null&&((steer&&scrapeT<=2.5)||Math.abs(x-assist)<.08)){assist=null;scrapeT=0}
  vx=damp(vx,steer*(12+speed*.06),air>0?2:9,dt);if(assist!==null){
    const beside=traffic.some(o=>Math.abs(o.car.position.z)<7&&(o.car.position.x-x)*(assist-x)>0&&Math.abs(o.car.position.x-x)<3.4);
    vx=damp(vx,beside?0:clamp((assist-x)*2.2,-7,7),6,dt);if(!idle)idle=0}
  const before=x;x=clamp(x+vx*dt,-WALL,WALL);
  // the barrier is solid: it stops the car, slows it and scratches it
  if(Math.abs(x)>=WALL-.01&&air<1){const s=Math.sign(x);
    if(wall<=0){const force=Math.abs(before-x)/Math.max(dt,1e-3)+Math.abs(vx);speed*=.82;shake=.6;noise(.35,1800,.6);vx=-s*4;x=s*(WALL-.05);
      if(safe<=0){hurt(5+Math.min(10,force*.4),s*hero.userData.w/2,0,.16);if(health>0)toast(`Barrier! Car at ${Math.round(health)}%`,'bad')}}
    wall=.35;
  }
  if(wall>0){wall-=dt;const s=Math.sign(x);if(Math.abs(x)>WALL-.5){scrapeT+=dt;if(Math.random()<dt*30)burst(x+s*1.15,.6,rnd(-1,1),6,4);if(safe<=0&&speed>8)hurt(dt*3,s*hero.userData.w/2,rnd(-1,1),dt*.05)}}
  else scrapeT=Math.max(0,scrapeT-dt*2);
  dist+=speed*dt;score+=speed*dt*(boost?2:1)*.5;safe=Math.max(0,safe-dt);
  comboT-=dt;if(comboT<=0)combo=0;
  const z=Math.floor(dist/1400)%3;if(z!==zone){zone=z;toast(ZONES[z].name,'zone')}
  if(air>0||vy>0){vy-=20*dt;air=Math.max(0,air+vy*dt);if(air===0){vy=0;shake=.5;noise(.3,900,.5);burst(x,.2,1,30,6)}}
}
function world(dt){
  const move=speed*dt;
  roadMap.offset.y=(roadMap.offset.y+move/TILE)%1;wetMap.offset.y=(wetMap.offset.y+move/TILE/2)%1;
  grassMap.offset.y=(grassMap.offset.y+move/16)%1;gravel.offset.y=(gravel.offset.y+move/12)%1;asphaltN.offset.y=(asphaltN.offset.y+move/3)%1;
  for(const t of strips)t.m.position.z=(t.m.position.z+move)%t.period;
  moveHerds(move);scenery(dt);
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
    for(const w of t.car.userData.wheels)w.userData.spin.rotation.x-=t.v*dt/w.userData.r;
    if(playing){
      const dx=Math.abs(p.x-x),long=(t.car.userData.len+hero.userData.len)/2-.3,wide=(t.car.userData.w+hero.userData.w)/2-.2,high=t.car.userData.len>6?3.2:1.6;
      const touching=air<high&&dx<wide&&Math.abs(p.z)<long;
      if(touching&&safe<100){
        // from the side if it was clear sideways a moment ago, otherwise nose to tail
        const sideways=Math.abs(p.z)<long-.45;
        if(safe<=0)sideways?sideswipe(t,wide):crash(t);
        else if(sideways){const s=Math.sign(p.x-x)||1;p.x=x+s*wide;t.lane=t.to}  // never drive through each other
        else{p.z=p.z<0?-long:long;t.v=p.z<0?Math.max(t.v,speed+6):Math.min(t.v,speed-6)}
      }
      else if(!t.passed&&was<1&&p.z>=1){t.passed=true;
        if(air>.8){score+=500;toast('Jumped it! +500')}
        else if(dx<wide+1.5){combo++;comboT=4;const pts=100*Math.min(combo,8);score+=pts;nitro=Math.min(1,nitro+.14);beep(380+combo*60);toast(`Near miss +${pts}${combo>1?'  x'+Math.min(combo,8):''}`)}}
    }
    if(p.z>24||p.z<-420)place(t,Math.min(...traffic.map(o=>o.car.position.z),-180)-rnd(14,40));
  }
  for(const o of orbs){o.position.z+=move;o.rotation.y+=dt*3;
    if(playing&&Math.abs(o.position.z)<2.4&&Math.abs(o.position.x-x)<1.8&&air<1.5){nitro=Math.min(1,nitro+.35);score+=150;health=Math.min(100,health+6);lives=Math.ceil(health/34);beep(720,.2);toast('Nitro +150');o.position.z=60}
    if(o.position.z>20)o.position.set(pick(LANES),1.1,-rnd(220,420))}
  for(const r of ramps){r.position.z+=move;
    if(playing&&air===0&&vy===0&&Math.abs(r.position.z)<2.6&&Math.abs(r.position.x-x)<2){vy=11+speed*.03;air=.01;slow=.6;score+=200;beep(220,.4,.25);toast('Big air +200')}
    if(r.position.z>20)r.position.set(pick(LANES),0,-rnd(450,800))}
  for(let i=0;i<SPARKS;i++){if(spPos[i*3+1]<-5)continue;const v=spVel[i];v.y-=22*dt;spPos[i*3]+=v.x*dt;spPos[i*3+1]+=v.y*dt;spPos[i*3+2]+=(v.z+speed*.4)*dt}
  sparks.geometry.attributes.position.needsUpdate=true;
  // the hero car
  hero.position.set(x,air,0);hero.rotation.y=damp(hero.rotation.y,-vx*.018,8,dt);
  hero.visible=true;  // it used to blink after a hit, which looked like it had vanished
  if(state==='play'){const hurtness=1-health/100;
    if(health<60&&Math.random()<dt*(5+hurtness*14))puff(x+rnd(-.5,.5),1.15+air,1.9,health<25?0x8b8f99:0xb4b7bf,.16+hurtness*.24,.55+hurtness*.35,rnd(.7,1.2),2.4);
    if(health<20&&Math.random()<dt*9)burst(x+rnd(-.5,.5),.9+air,-1.5,3,3)}
  for(const f of flames){f.material.opacity=boost?rnd(.6,1):0;f.scale.setScalar(rnd(1,1.9))}
  under.material.opacity=boost?.55:0;
  // chase camera
  shake=Math.max(0,shake-dt*2);const s=shake*.4+(boost?.035:0),jx=s*(Math.sin(clock*47)+Math.sin(clock*31))*.5,jy=s*(Math.sin(clock*53+1)+Math.sin(clock*29))*.5;
  const narrow=camera.aspect<1;
  camera.position.set(damp(camera.position.x,x*.72,6,dt)+jx,(narrow?5.6:3.5)+air*.6+jy,narrow?12:8.2);
  camera.lookAt(x*.55,.9+air*.7,-9);camera.rotation.z+=-vx*.0022;
  const fov=(narrow?76:58)+speed*.16+(boost?8:0);if(Math.abs(camera.fov-fov)>.05){camera.fov=damp(camera.fov,fov,4,dt);camera.updateProjectionMatrix()}
  sky.position.copy(camera.position);
  // heads-up display
  $('speed').textContent=Math.round(speed*3.6);$('dial').style.setProperty('--v',clamp(speed/100,0,1));$('score').textContent=Math.round(score).toLocaleString();$('dist').textContent=(dist/1000).toFixed(2);
  const cond=$('cond');cond.style.setProperty('--v',health/100);cond.className=health<25?'bad':health<55?'warn':'';$('health').textContent=Math.round(health)+'%';$('nitro').style.transform=`scaleX(${nitro})`;$('best').textContent=best.toLocaleString();
  wrap.classList.toggle('boosting',boost&&state==='play');
}
if(new URLSearchParams(location.search).has('debug')){window.__jump=d=>{dist=d;safe=1e9};window.__garage=(a,i)=>{enterGarage();orbit.a=a;orbit.idle=-1e9;inside=!!i};window.__leave=leaveGarage;window.__view=setView;window.__map=setMap;window.__health=()=>health;window.__put=v=>{x=v;vx=0};window.__side=()=>{safe=0;traffic[0].car.position.set(x+1.6,0,0);traffic[0].v=speed;traffic[0].lane=traffic[0].to};window.__hit=()=>{safe=0;traffic[0].car.position.set(x,0,-5);traffic[0].v=10}}
if(new URLSearchParams(location.search).has('debug'))window.__run=()=>({state,speed,dist,score,lives,nitro,x,air,bend:[BEND.value.x,BEND.value.y],calls:renderer.info.render.calls});
scene.traverse(o=>o.frustumCulled=false);
setMap(map);reset();state='menu';document.fonts.ready.then(()=>requestAnimationFrame(tick));
