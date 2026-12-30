// Maps: the desert and mountain worlds, their weather, flying sand and snow, and the bending road.
import * as THREE from 'three';
import {mergeGeometries,mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/* The road curves and climbs only on screen: every vertex is shifted by distance squared.
   The car sits where the shift is zero, so steering and collisions are not affected. */
export const BEND={value:new THREE.Vector2()};
const SHIFT=v=>`float bq=max(${v}.z+4.,-300.);bq=min(bq,0.);${v}.xy+=uBend*bq*bq;`;
const patch=(obj,key,from,to)=>{if(obj[key].includes(from))obj[key]=obj[key].replace(from,to);else console.warn('road bend unavailable for',key)};
THREE.ShaderChunk.common+='\nuniform vec2 uBend;';
patch(THREE.ShaderChunk,'project_vertex','mvPosition = modelViewMatrix * mvPosition;',`{vec4 bw=modelMatrix*mvPosition;${SHIFT('bw')}mvPosition=viewMatrix*bw;}`);
patch(THREE.ShaderChunk,'worldpos_vertex','worldPosition = modelMatrix * worldPosition;',`worldPosition = modelMatrix * worldPosition;{${SHIFT('worldPosition')}}`);
patch(THREE.ShaderLib.sprite,'vertexShader','vec4 mvPosition = modelViewMatrix[ 3 ];',`vec4 bs=modelMatrix[3];${SHIFT('bs')}vec4 mvPosition=viewMatrix*bs;`);
THREE.Material.prototype.onBeforeCompile=function(shader){shader.uniforms.uBend=BEND};

const C=h=>new THREE.Color(h), rnd=(a,b)=>a+Math.random()*(b-a), std=o=>new THREE.MeshStandardMaterial(o);
const zone=(name,o)=>({name,stars:0,rain:0,snow:0,sand:0,rough:1,cloud:.3,fogNear:60,fogFar:330,lights:1,ground:C(0x1a1020),...o});
export const MAPS={
  city:{label:'City',note:'Night highway and rain',zones:[
    zone('Neon City',{top:C(0x050b1c),mid:C(0x12213f),low:C(0x3a3f5c),sun:C(0x8793b4),fog:C(0x1b2236),hemi:C(0x9db0d8),key:C(0xbccbf0),cloudCol:C(0x252c44),cloud:.38,k:1.5,stars:1,rough:.82}),
    zone('Sunset Mile',{top:C(0x3566a8),mid:C(0x93a6c4),low:C(0xf0b37a),sun:C(0xffd59a),fog:C(0xb9987f),hemi:C(0xdbe6ff),key:C(0xffc58a),cloudCol:C(0xf6d5bd),cloud:.5,k:3.2}),
    zone('Storm Run',{top:C(0x0b1016),mid:C(0x1c252e),low:C(0x414c57),sun:C(0x0a1018),fog:C(0x27303a),hemi:C(0x93a5ba),key:C(0xaebfd2),cloudCol:C(0x39434e),cloud:.95,k:1.1,rain:.55,rough:.4})]},
  desert:{label:'Desert',note:'Dunes, heat and sandstorms',zones:[
    zone('Dune Sea',{top:C(0x2b6fc4),mid:C(0x86b6e8),low:C(0xf1dcb4),sun:C(0xfff2c8),fog:C(0xdcc59c),hemi:C(0xaccbf0),ground:C(0x8a5f30),key:C(0xffe6bc),cloudCol:C(0xffffff),cloud:.18,k:1.9,sand:.45,fogNear:90,fogFar:420,lights:.15}),
    zone('Golden Hour',{top:C(0x3a4f8c),mid:C(0xd8835a),low:C(0xffb455),sun:C(0xffd27a),fog:C(0xc9854f),hemi:C(0xffd2a0),ground:C(0x8a4f2a),key:C(0xff9e4a),cloudCol:C(0xffc39a),cloud:.35,k:3,sand:.6,fogNear:70,fogFar:380,lights:.4}),
    zone('Sandstorm',{top:C(0x8a6438),mid:C(0xb0844c),low:C(0xc99a5c),sun:C(0x8a6a40),fog:C(0xb48752),hemi:C(0xe8c090),ground:C(0x7a5430),key:C(0xd8a868),cloudCol:C(0xa87c48),cloud:.9,k:1.3,sand:1,fogNear:14,fogFar:150,lights:.9})]},
  mountain:{label:'Mountain',note:'Winding pass, pines and snow',zones:[
    zone('Pine Pass',{top:C(0x1f5fae),mid:C(0x74a8dc),low:C(0xdce9f2),sun:C(0xfff6da),fog:C(0xaec5d8),hemi:C(0xd5e8ff),ground:C(0x3c4a30),key:C(0xfff2dc),cloudCol:C(0xffffff),cloud:.45,k:2.4,fogNear:80,fogFar:400,lights:.2}),
    zone('Summit Snow',{top:C(0x56687c),mid:C(0x8d9dad),low:C(0xc5cfd8),sun:C(0x6a7480),fog:C(0xaab6c2),hemi:C(0xdce8f8),ground:C(0x7d8794),key:C(0xd0dcec),cloudCol:C(0xc8d0da),cloud:.95,k:1.2,snow:1,rough:.6,fogNear:30,fogFar:230,lights:.7}),
    zone('Alpine Dusk',{top:C(0x151d45),mid:C(0x5a4a86),low:C(0xf0907a),sun:C(0xffb08a),fog:C(0x6b5a80),hemi:C(0xb4b0ee),ground:C(0x2a2440),key:C(0xff9c80),cloudCol:C(0xc08aa8),cloud:.4,k:2,stars:.6,fogNear:70,fogFar:360})]}};

/* ---------- textures and shapes ---------- */
function tex(w,h,draw,rx=1,ry=1){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
const grains=(g,w,h,base,n,a)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<n;i++){g.fillStyle=`rgba(${Math.random()<.5?'255,248,230':'40,25,10'},${rnd(.03,a)})`;g.fillRect(rnd(0,w),rnd(0,h),2,2)}};
// lumpy rock: the same direction always gets the same bump, so faces stay joined
function lumpy(geo,amount,freq){const p=geo.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+(Math.sin(x*freq+y*1.7*freq)+Math.sin(y*2.3*freq+z*freq)+Math.sin(z*1.9*freq+x*2.7*freq))*amount/3;p.setXYZ(i,x*k,y*k,z*k)}geo.computeVertexNormals();return geo}
const paintVerts=(geo,fn)=>{const p=geo.attributes.position,col=[];const c=new THREE.Color();for(let i=0;i<p.count;i++){fn(c,p.getX(i),p.getY(i),p.getZ(i));col.push(c.r,c.g,c.b)}geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return geo};

function crag(detail,tone){let g=new THREE.IcosahedronGeometry(1,detail);g.deleteAttribute('uv');g.deleteAttribute('normal');g=mergeVertices(g);
  const p=g.attributes.position,v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);let k=1,a=.26,f=2.2;
    for(let o=0;o<4;o++){k+=a*(Math.abs(Math.sin(v.x*f+Math.sin(v.z*f*1.3+o))*Math.sin(v.y*f*1.7+Math.sin(v.x*f*.9))*Math.cos(v.z*f*1.1+v.y))-.3);a*=.52;f*=2.13}p.setXYZ(i,v.x*k,v.y*k,v.z*k)}
  g.computeVertexNormals();return paintVerts(g,(c,x,y,z)=>{const layer=Math.sin(y*11+Math.sin(x*4+z*3))*.5+Math.sin(y*29)*.3+Math.sin(x*23+z*19)*.2;tone(c,layer,y)})}

/* ---------- one cloud of particles for sand, snow and spray ---------- */
function particles(scene,N){
  const pos=new Float32Array(N*3),size=new Float32Array(N),alpha=new Float32Array(N),col=new Float32Array(N*3);
  const data=Array.from({length:N},()=>({life:0,max:1,v:new THREE.Vector3(),a:0,grow:0,g:0}));
  const geo=new THREE.BufferGeometry();for(const[n,a,k]of[['position',pos,3],['size',size,1],['alpha',alpha,1],['tint',col,3]])geo.setAttribute(n,new THREE.BufferAttribute(a,k).setUsage(THREE.DynamicDrawUsage));
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{scale:{value:600}},
    vertexShader:`attribute float size,alpha;attribute vec3 tint;uniform float scale;varying float a;varying vec3 c;
      void main(){a=alpha;c=tint;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=min(360.,size*scale/max(1.,-mv.z));}`,
    fragmentShader:`varying float a;varying vec3 c;float h(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){vec2 p=gl_PointCoord-.5;float d=length(p);if(d>.5)discard;
      float k=n(p*7.+c.r*13.+a*3.)*.65+n(p*19.+a*7.)*.35;gl_FragColor=vec4(c*(.82+k*.36),a*smoothstep(.5,.12,d)*smoothstep(.28,.72,k)*1.5);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`});
  const pts=new THREE.Points(geo,mat);pts.frustumCulled=false;pts.renderOrder=3;scene.add(pts);let next=0;const tmp=new THREE.Color();
  return{pts,mat,
    emit(x,y,z,vx,vy,vz,color,a,s,life,grow=0,gravity=0){const i=next++%N,d=data[i];pos.set([x,y,z],i*3);tmp.set(color);col.set([tmp.r,tmp.g,tmp.b],i*3);size[i]=s;d.v.set(vx,vy,vz);Object.assign(d,{life,max:life,a,grow,g:gravity})},
    update(dt,move){for(let i=0;i<N;i++){const d=data[i];if(d.life<=0){alpha[i]=0;continue}d.life-=dt;d.v.y-=d.g*dt;pos[i*3]+=d.v.x*dt;pos[i*3+1]+=d.v.y*dt;pos[i*3+2]+=d.v.z*dt+move;size[i]+=d.grow*dt;
        alpha[i]=Math.max(0,d.a*Math.min(1,d.life/d.max*1.6));if(pos[i*3+2]>16)d.life=0}
      for(const k in geo.attributes)geo.attributes[k].needsUpdate=true},
    clear(){data.forEach(d=>d.life=0);alpha.fill(0);geo.attributes.alpha.needsUpdate=true}}}

/* ---------- the worlds ---------- */
export function createWorlds(scene,ROAD_L){
  const dummy=new THREE.Object3D();
  const make=()=>{const group=new THREE.Group();group.visible=false;scene.add(group);return{group,herds:[],far:[],decals:[]}};
  function herd(world,geo,mat,items,shadow=false){const m=new THREE.InstancedMesh(geo,mat,items.length);m.castShadow=shadow;m.receiveShadow=shadow;m.frustumCulled=false;world.group.add(m);world.herds.push({m,items});items.forEach((it,i)=>it.tint&&m.setColorAt(i,it.tint));return m}
  const spread=(n,fn)=>Array.from({length:n},(_,i)=>({z:40-rnd(0,ROAD_L),...fn(i,i%2?1:-1)}));
  const uni=(k,extra)=>({sx:k,sy:k,sz:k,...extra});
  function decal(world,map,w,y,opacity){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,ROAD_L,1,120),std({map,transparent:true,depthWrite:false,opacity,roughness:1}));m.rotation.x=-Math.PI/2;m.position.set(0,y,-ROAD_L/2+40);m.receiveShadow=true;world.group.add(m);world.decals.push(map)}

  const drift=(rgb,n)=>tex(256,1024,(g,w,h)=>{for(let i=0;i<n;i++){const left=Math.random()<.5,d=Math.pow(Math.random(),2.4)*(34+22*Math.sin(i%7)),y=rnd(0,h),x=left?d+Math.sin(y/h*Math.PI*10)*7:w-d-Math.sin(y/h*Math.PI*14)*7;g.fillStyle=`rgba(${rgb},${rnd(.25,.85)*(1-d/70)})`;g.fillRect(x,y,rnd(1,3),rnd(2,11))}},1,ROAD_L/64);

  /* desert */
  const desert=make();
  {const sandMap=tex(512,512,(g,w,h)=>{grains(g,w,h,'#b0814a',20000,.22);g.lineWidth=5;for(let y=0;y<h;y+=22){g.strokeStyle='rgba(120,76,36,.16)';g.beginPath();for(let x=0;x<=w;x+=16)g.lineTo(x,y+Math.sin(x/w*Math.PI*6+y)*6);g.stroke()}},24,ROAD_L/20);
    desert.ground=sandMap;
    decal(desert,drift('205,160,100',26000),18,.014,1);
    // dunes
    const dune=new THREE.SphereGeometry(1,40,20,0,Math.PI*2,0,Math.PI/2);paintVerts(dune,(c,x,y,z)=>c.setHSL(.082,.55,.34+y*.13+Math.sin(x*9+z*4)*.02));
    herd(desert,dune,std({vertexColors:true,roughness:1}),spread(60,(i,s)=>{const w=rnd(10,30);return{x:s*(rnd(20,75)+w*.6),sx:w,sy:rnd(2.5,9),sz:w*rnd(.6,1.6),r:rnd(-.5,.5)}}),true);
    // cacti
    const stem=(r,h,x,y)=>{const g=new THREE.CapsuleGeometry(r,h,6,12);g.translate(x,y,0);return g};
    const elbow=(x,y)=>{const g=new THREE.CylinderGeometry(.17,.17,.7,10);g.rotateZ(Math.PI/2);g.translate(x,y,0);return g};
    herd(desert,mergeGeometries([stem(.3,3.4,0,2),elbow(.45,1.9),stem(.18,1.1,.8,2.6),elbow(-.42,2.5),stem(.17,.8,-.72,3)]),std({color:0x3f7a42,roughness:.85}),spread(46,(i,s)=>uni(rnd(.6,1.3),{x:s*rnd(12,32),r:rnd(0,6)})),true);
    // red rock
    const rock=crag(3,(c,l)=>c.setHSL(.052,.52,.31+l*.08));
    herd(desert,rock,std({vertexColors:true,roughness:.95}),spread(90,(i,s)=>{const k=i%11?rnd(.25,1.1):rnd(2,4.5);return{x:s*(rnd(11,40)+(k>1.5?14:0)),sx:k*rnd(.8,1.5),sy:k*rnd(.5,1),sz:k,r:rnd(0,6),y:k*.15}}),true);
    // dry grass
    const tuft=mergeGeometries(Array.from({length:14},()=>{const g=new THREE.ConeGeometry(.035,rnd(.5,.9),3);g.translate(0,.3,0);g.rotateZ(rnd(-.9,.9));g.rotateY(rnd(0,6));return g}));
    herd(desert,tuft,std({color:0xa89a52,roughness:1}),spread(150,(i,s)=>uni(rnd(.6,1.4),{x:s*rnd(10.8,26),r:rnd(0,6)})));
    // power line
    const post=new THREE.CylinderGeometry(.11,.16,9,8);post.translate(0,4.5,0);const cross=new THREE.BoxGeometry(2,.14,.14);cross.translate(0,8.4,0);
    herd(desert,mergeGeometries([post,cross]),std({color:0x5a3d28,roughness:1}),Array.from({length:12},(_,i)=>({x:-13,z:40-i*40,sx:1,sy:1,sz:1})));
    // flat topped mesas on the horizon
    for(let i=0;i<11;i++){const h=rnd(24,62),r=rnd(18,42),g=new THREE.CylinderGeometry(r*rnd(.55,.75),r,h,13,7);lumpy(g,.14,.19);paintVerts(g,(c,x,y)=>c.setHSL(.045+Math.sin(y*.5)*.012,.5,.33+Math.sin(y*.9)*.06+Math.sin(y*2.3)*.03));
      const m=new THREE.Mesh(g,std({vertexColors:true,roughness:1,flatShading:true}));const side=i%2?1:-1;m.position.set(side*rnd(50,250),h/2-3,-rnd(250,360));desert.group.add(m);desert.far.push(m)}}

  /* mountain */
  const mountain=make();
  {mountain.ground=tex(512,512,(g,w,h)=>{grains(g,w,h,'#55603c',18000,.25);for(let i=0;i<60;i++){g.fillStyle='rgba(125,115,100,.4)';g.beginPath();g.ellipse(rnd(0,w),rnd(0,h),rnd(6,30),rnd(4,16),rnd(0,3),0,7);g.fill()}},24,ROAD_L/20);
    mountain.snowGround=tex(512,512,(g,w,h)=>{g.fillStyle='#dfe6ee';g.fillRect(0,0,w,h);for(let i=0;i<9000;i++){g.fillStyle=`rgba(${Math.random()<.5?'255,255,255':'120,140,165'},${rnd(.05,.3)})`;g.fillRect(rnd(0,w),rnd(0,h),3,3)}},24,ROAD_L/20);
    const slush=drift('236,242,248',22000);
    decal(mountain,slush,18,.014,0);mountain.slush=mountain.group.children.at(-1).material;
    // rock face along the left of the pass
    const cliff=crag(4,(c,l,y)=>c.setHSL(.07,.11,.17+l*.06+(y>.75?.07:0)));
    herd(mountain,cliff,std({vertexColors:true,roughness:.95}),Array.from({length:80},(_,i)=>({x:-rnd(19,24),z:40-i*6,y:rnd(0,2),sx:rnd(5,7.5),sy:i%3?rnd(5,12):rnd(12,20),sz:rnd(4.5,8),r:rnd(0,6)})),true);
    // boulders and pines
    herd(mountain,crag(2,(c,l)=>c.setHSL(.08,.08,.38+l*.08)),std({vertexColors:true,roughness:1}),spread(80,(i,s)=>{const k=rnd(.25,1.1);return uni(k,{x:s*rnd(11,17),r:rnd(0,6),y:k*.2})}),true);
    const tier=(r,h,y)=>{const g=new THREE.ConeGeometry(r,h,18,3,true),p=g.attributes.position;
      for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),low=.5-p.getY(i)/h,k=1+Math.sin(a*9+y*3)*.22*low+Math.sin(a*5+y)*.12*low;p.setXYZ(i,p.getX(i)*k,p.getY(i)-Math.abs(Math.sin(a*4.5+y))*.3*low*low,p.getZ(i)*k)}
      g.computeVertexNormals();g.translate(0,y,0);return g};
    const trunk=new THREE.CylinderGeometry(.16,.24,1.4,7).toNonIndexed();trunk.translate(0,.7,0);
    herd(mountain,trunk,std({color:0x4a3424,roughness:1}),[]);mountain.herds.pop();mountain.group.children.pop();
    const pine=mergeGeometries(Array.from({length:7},(_,i)=>tier(1.75-i*.22,1.5-i*.07,1.7+i*.62)));
    const pines=spread(330,(i,s)=>{const k=rnd(.7,1.7),h=rnd(.27,.38);return{x:i%3?rnd(12.5,48):-rnd(44,70),sx:k,sy:k*rnd(.9,1.35),sz:k,r:rnd(0,6),tint:new THREE.Color().setHSL(h,rnd(.35,.55),rnd(.07,.14))}});
    mountain.pineMat=std({color:0xffffff,roughness:.95,side:THREE.DoubleSide});
    herd(mountain,pine,mountain.pineMat,pines,true);herd(mountain,trunk,std({color:0x4a3424,roughness:1}),pines.map(p=>({...p,tint:null})));
    // snow-capped peaks
    for(let i=0;i<13;i++){const h=rnd(70,150),r=h*rnd(.8,1.15),g=new THREE.ConeGeometry(r,h,22,14);lumpy(g,.2,.085);
      paintVerts(g,(c,x,y,z)=>{const line=h*(.06+Math.sin(x*.21)*.05+Math.sin(z*.17+x*.09)*.07);if(y>line)c.setHSL(.58,.25,.82+Math.sin(x*.4)*.05);else c.setHSL(.6,.12,.24+Math.sin(y*.3+x*.1)*.05)});
      const m=new THREE.Mesh(g,std({vertexColors:true,roughness:.9,flatShading:true,emissive:0x18243a}));m.position.set((i-6)*rnd(52,66),h/2-22,-rnd(330,430));mountain.group.add(m);mountain.far.push(m)}}

  const dust=particles(scene,1800);
  return{desert,mountain,dust,
    update(world,move){if(!world)return;
      for(const{m,items}of world.herds){items.forEach((it,i)=>{it.z+=move;if(it.z>40)it.z-=ROAD_L;dummy.position.set(it.x,it.y||0,it.z);dummy.scale.set(it.sx,it.sy,it.sz);dummy.rotation.set(0,it.r||0,0);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)});m.instanceMatrix.needsUpdate=true}
      for(const map of world.decals)map.offset.y=(map.offset.y+move/64)%1;
      // the horizon stays put while the near road bends
      for(const m of world.far){m.userData.home??=m.position.clone();const h=m.userData.home;m.position.set(h.x-BEND.value.x*9e4*.3,h.y-BEND.value.y*9e4,h.z)}}}}
