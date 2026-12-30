// Vehicle models: lofted bodywork, detailed wheels and the driver's cockpit.
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const rnd=(a,b)=>a+Math.random()*(b-a);
export function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
const glowTex=canvasTex(128,128,g=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(255,255,255,.45)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128)});
const shade=canvasTex(128,128,g=>{const r=g.createRadialGradient(64,64,8,64,64,63);r.addColorStop(0,'rgba(0,0,0,.85)');r.addColorStop(.6,'rgba(0,0,0,.5)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,128,128)});
const glow=(color,size,opacity)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color,opacity,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));s.scale.set(size,size,1);return s};
const pool=(color,w,l,opacity)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,l),new THREE.MeshBasicMaterial({map:glowTex,color,opacity,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));m.rotation.x=-Math.PI/2;return m};

const std=o=>new THREE.MeshStandardMaterial(o), phys=o=>new THREE.MeshPhysicalMaterial(o);
const flake=(()=>{const t=canvasTex(128,128,(g,w,h)=>{const im=g.createImageData(w,h);for(let i=0;i<im.data.length;i+=4)im.data.set([128+rnd(-40,40),128+rnd(-40,40),255,255],i);g.putImageData(im,0,0)});t.colorSpace=THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(14,14);return t})();
const carbonTex=(()=>{const t=canvasTex(64,64,g=>{for(let y=0;y<8;y++)for(let x=0;x<8;x++){const a=(x+y)%4<2;const q=g.createLinearGradient(x*8,y*8,x*8+(a?8:0),y*8+(a?0:8));q.addColorStop(0,'#101115');q.addColorStop(.5,'#3a3d45');q.addColorStop(1,'#101115');g.fillStyle=q;g.fillRect(x*8,y*8,8,8)}});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(6,6);return t})();
export const glass=phys({color:0x0d151e,metalness:.9,roughness:.03,clearcoat:1,envMapIntensity:2.2,side:THREE.DoubleSide});
const clearGlass=phys({color:0x223042,metalness:.6,roughness:.02,clearcoat:1,envMapIntensity:2.4,transparent:true,opacity:.58,depthWrite:false});
export const rubber=std({color:0x111113,roughness:.88}), alloy=std({color:0xd9dde5,metalness:1,roughness:.2}), trim=std({color:0x121318,roughness:.55,metalness:.45,side:THREE.DoubleSide});
const carbon=phys({map:carbonTex,roughness:.4,metalness:.4,clearcoat:1,clearcoatRoughness:.1,side:THREE.DoubleSide});
const gunmetal=std({color:0x4a4f58,metalness:1,roughness:.3}), caliper=std({color:0xd0121f,roughness:.35,metalness:.5});
const discTex=canvasTex(128,128,g=>{g.fillStyle='#8a8d93';g.fillRect(0,0,128,128);for(let r=20;r<62;r+=2){g.strokeStyle=`rgba(0,0,0,${rnd(.04,.2)})`;g.beginPath();g.arc(64,64,r,0,7);g.stroke()}g.fillStyle='#222';for(let i=0;i<24;i++){const a=i/24*6.283,r=i%2?38:52;g.beginPath();g.arc(64+Math.cos(a)*r,64+Math.sin(a)*r,3,0,7);g.fill()}});
const disc=std({map:discTex,metalness:.9,roughness:.4});
const HEAD=new THREE.MeshBasicMaterial({color:0xf4f8ff}), TAIL=new THREE.MeshBasicMaterial({color:0xc8142c}), AMBER=new THREE.MeshBasicMaterial({color:0xffa000});
export const BRAKE=TAIL.clone();

/* ---------- geometry helpers ---------- */
const mesh=(geo,mat,x=0,y=0,z=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);return m};
const box=(w,h,d,mat,x,y,z)=>mesh(new THREE.BoxGeometry(w,h,d),mat,x,y,z);
const tube=(pts,r,mat,seg=40)=>mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p))),seg,r,8),mat);
// join parts that share a material, so a whole car costs only a few draw calls
function fuse(group,skip=[]){const by=new Map();
  for(const m of[...group.children]){if(!m.isMesh||skip.includes(m))continue;m.updateMatrix();const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();g.applyMatrix4(m.matrix);g.clearGroups();
    if(!g.attributes.uv)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
    if(!by.has(m.material))by.set(m.material,{g:[],shadow:false});const v=by.get(m.material);v.g.push(g);v.shadow||=m.castShadow;group.remove(m)}
  for(const[mat,v]of by){const m=new THREE.Mesh(mergeGeometries(v.g),mat);m.castShadow=v.shadow;group.add(m)}}
const cr=(a,b,c,d,t)=>.5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
// a smooth surface through cross-sections; each section is a half outline from bottom centre to top centre
function loft(sections,rings=70,shape){
  const zs=sections.map(s=>s[0]),n=sections[0][1].length,pos=[],uv=[],idx=[],ring=2*n-2;
  for(let j=0;j<=rings;j++){
    const z=zs[0]+(zs.at(-1)-zs[0])*j/rings;let k=0;while(k<zs.length-2&&z>zs[k+1])k++;
    const t=(z-zs[k])/(zs[k+1]-zs[k]),at=i=>sections[Math.max(0,Math.min(sections.length-1,i))][1];
    let half=sections[k][1].map((_,i)=>[0,1].map(c=>cr(at(k-1)[i][c],at(k)[i][c],at(k+1)[i][c],at(k+2)[i][c],t)));
    if(shape)half=shape(half,z);
    const all=half.concat(half.slice(1,-1).reverse().map(([x,y])=>[-x,y]));
    all.forEach(([x,y],i)=>{pos.push(x,y,z);uv.push(i/ring,z/4.8)})}
  for(let j=0;j<rings;j++)for(let i=0;i<ring;i++){const a=j*ring+i,b=j*ring+(i+1)%ring,c=a+ring,d=b+ring;idx.push(a,b,c,b,d,c)}
  for(const[j,flip]of[[0,true],[rings,false]]){ // end caps, with their own vertices for a crisp edge
    const base=pos.length/3;let cy=0;for(let i=0;i<ring;i++){const p=(j*ring+i)*3;pos.push(pos[p],pos[p+1],pos[p+2]);uv.push(0,0);cy+=pos[p+1]}
    pos.push(0,cy/ring,pos[j*ring*3+2]);uv.push(0,0);
    for(let i=0;i<ring;i++){const a=base+i,b=base+(i+1)%ring,m=base+ring;flip?idx.push(m,b,a):idx.push(m,a,b)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g}

/* ---------- wheels ---------- */
function wheel(r,side){
  const g=new THREE.Group(),spin=new THREE.Group();g.add(spin);g.rotation.order='YXZ';
  const profile=[[.66,-.17],[.8,-.195],[.93,-.19],[.985,-.15],[1,-.06],[1,.06],[.985,.15],[.93,.19],[.8,.195],[.66,.17]].map(([a,b])=>new THREE.Vector2(a*r,b));
  const tyre=mesh(new THREE.LatheGeometry(profile,40),rubber);tyre.rotation.z=Math.PI/2;spin.add(tyre);
  for(const y of[-.075,0,.075]){const groove=mesh(new THREE.TorusGeometry(r*1.001,.006,4,48),trim,y);groove.rotation.y=Math.PI/2;spin.add(groove)}
  const barrel=mesh(new THREE.CylinderGeometry(r*.68,r*.68,.3,36,1,true),gunmetal);barrel.rotation.z=Math.PI/2;spin.add(barrel);
  const face=side*.165,rot=mesh(new THREE.CircleGeometry(r*.56,32),disc,face-side*.09);rot.rotation.y=side*Math.PI/2;spin.add(rot);
  for(const[rad,thick]of[[.68,.028],[.6,.012]]){const lip=mesh(new THREE.TorusGeometry(r*rad,thick,10,40),alloy,face);lip.rotation.y=Math.PI/2;spin.add(lip)}
  for(let i=0;i<5;i++)for(const off of[-.13,.13]){const a=i/5*Math.PI*2+off,sp=box(.04,r*.56,.036,alloy,face-side*.01,Math.cos(a+off*.4)*r*.38,Math.sin(a+off*.4)*r*.38);sp.rotation.x=a+off*.8;spin.add(sp)}
  const hub=mesh(new THREE.CylinderGeometry(r*.14,r*.17,.07,20),gunmetal,face+side*.01);hub.rotation.z=Math.PI/2;spin.add(hub);
  const nut=mesh(new THREE.CylinderGeometry(r*.065,r*.065,.05,6),caliper,face+side*.055);nut.rotation.z=Math.PI/2;spin.add(nut);
  const cal=mesh(new THREE.TorusGeometry(r*.47,.05,8,14,1.5),caliper,face-side*.06);cal.rotation.set(0,Math.PI/2,0);cal.rotateZ(-.2);g.add(cal);
  fuse(spin);g.userData={spin,r};return g}

/* ---------- body shapes: half outlines, nose at -z ---------- */
// [z, floor, sill width, mid width, hip width, mid height, shoulder height, deck height]
const SHAPES={
  coupe:{arch:.49,wz:1.45,r:.42,keys:[[-2.38,.34,.62,.72,.7,.42,.52,.55],[-2.16,.28,.86,.96,.94,.45,.65,.67],[-1.45,.25,.96,1.02,1.1,.58,.85,.82],[-.75,.25,.9,.9,1,.54,.86,.95],[0,.25,.9,.87,.97,.53,.87,1],[.75,.25,.94,.95,1.05,.57,.94,1.02],[1.45,.26,.97,1.06,1.14,.64,1,1.07],[2.1,.32,.92,.98,1.05,.68,.98,1.07],[2.36,.4,.84,.9,.95,.68,.95,1.03]],
    cab:[[-.95,.94,.7,.99],[-.5,.95,.76,1.19],[0,.97,.77,1.36],[.45,.98,.76,1.39],[.95,1,.72,1.3],[1.6,1.02,.56,1.08]],roof:[-.12,.8]},
  suv:{arch:.6,wz:1.45,r:.48,keys:[[-2.3,.5,.7,.82,.8,.7,.95,1],[-2.05,.42,.9,.98,.96,.75,1.1,1.15],[-1.45,.38,.98,1.04,1.08,.85,1.22,1.24],[-.6,.38,.96,.98,1.02,.82,1.25,1.34],[.6,.38,.96,.99,1.03,.82,1.28,1.36],[1.45,.4,.98,1.04,1.08,.86,1.3,1.38],[2.3,.52,.88,.94,.96,.86,1.28,1.35]],
    cab:[[-.95,1.3,.86,1.4],[-.35,1.3,.9,2.08],[.6,1.3,.9,2.18],[1.6,1.3,.88,2.12],[2.18,1.3,.82,1.42]],roof:[-.3,1.6]}};
function bodyGeo(S,from=-9,to=9,rings=76){
  const sec=S.keys.filter(k=>k[0]>=from&&k[0]<=to).map(([z,f,sw,mw,hw,my,sy,ty])=>[z,[[0,f],[sw*.9,f],[sw,f+.09],[mw,my],[hw,sy-.06],[hw*.93,sy+.03],[hw*.7,(sy+ty)/2+.04],[hw*.36,ty],[0,ty]]]);
  return loft(sec,rings,(h,z)=>{for(const w of[-S.wz,S.wz]){const d=z-w;if(Math.abs(d)<S.arch){const y=Math.min(S.r+Math.sqrt(S.arch*S.arch-d*d),h[4][1]-.07);
      h[1]=[.66,Math.max(h[1][1],y)];h[2]=[h[4][0]*.99,Math.max(h[2][1],y)];h[3]=[h[4][0]*1.015,Math.max(h[3][1],y+.04)]}}return h})}
function cabGeo(S,from,to,lift=0,shrink=1){
  const sec=S.cab.map(([z,base,w,top])=>[z,[[0,base],[w,base],[w*.95,base+(top-base)*.42],[w*.76,base+(top-base)*.84],[w*.42,top-.01],[0,top+.01]]]);
  return loft(sec,44,from===undefined?null:(h,z)=>{if(z<from||z>to){const c=h[3];return h.map(()=>[c[0]*.001,h[0][1]])}return h.map(([x,y],i)=>[x*shrink,i<3?h[3][1]-.02:y+lift])})}

const paintMat=color=>phys({color,metalness:.68,roughness:.3,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:1.8,normalMap:flake,normalScale:new THREE.Vector2(.1,.1),side:THREE.DoubleSide});

export function makeCar(color,type='coupe',player=false){
  const g=new THREE.Group(),rig=new THREE.Group(),body=new THREE.Group();g.add(rig);rig.add(body);
  const paint=paintMat(color),tail=player?BRAKE:TAIL;
  let w=2,len=4.5,r=.42,wz=1.45;
  const add=(...m)=>body.add(...m),solid=m=>{m.castShadow=true;add(m);return m};
  if(type==='truck'){w=2.3;len=7.4;r=.55;wz=2.6;
    solid(box(2.35,2.3,5,std({color,metalness:.35,roughness:.45}),0,2.15,1.1));solid(box(2.2,1.9,1.9,paint,0,1.7,-2.55));
    add(box(2.05,.7,.06,glass,0,2.15,-3.52),box(2.3,.35,7.2,trim,0,.85,0),box(1.6,.5,.08,trim,0,1.2,-3.53));
    for(let z=-1.3;z<3.6;z+=.8)for(const s of[-1,1])add(box(.04,2.2,.08,trim,s*1.19,2.15,z));}
  else{
    const S=SHAPES[type];if(type==='suv'){w=2.1;r=.48}
    solid(new THREE.Mesh(bodyGeo(S),paint));
    solid(new THREE.Mesh(cabGeo(S),player?clearGlass:glass));
    solid(new THREE.Mesh(cabGeo(S,S.roof[0],S.roof[1],.012,.99),player?carbon:paint));
    const top=S.cab;
    for(const s of[-1,1]){
      add(tube(top.map(([z,b,cw,t])=>[s*cw*.78,b+(t-b)*.85+.012,z]),.028,trim),tube(top.map(([z,b,cw])=>[s*cw*1.01,b+.012,z]),.022,alloy));
      add(tube([[s*w*.47,.62,-.62],[s*w*.475,.98,-.55]],.007,trim,4),tube([[s*w*.47,.62,.62],[s*w*.475,.98,.68]],.007,trim,4),box(.02,.035,.2,alloy,s*w*.49,.92,.45));
      // wheel arch liners and mirrors
      for(const z of[-wz,wz]){const arch=mesh(new THREE.TorusGeometry(S.arch,.016,8,28,Math.PI),trim,s*(w*.548),r,z);arch.rotation.y=Math.PI/2;add(arch,box(.06,r*1.5,S.arch*1.7,trim,s*.6,r*1.1,z))}
      const mz=type==='suv'?-.8:-.72,my=type==='suv'?1.46:1.09,shell=mesh(new THREE.SphereGeometry(.13,18,12),paint,s*(w/2+.17),my,mz);shell.scale.set(1.15,.62,.75);
      add(shell,box(.22,.035,.09,carbon,s*(w/2),my-.08,mz),box(.2,.11,.012,glass,s*(w/2+.17),my,mz+.098));
    }}
  const front=-len/2-.06,back=len/2+.06,ly=type==='truck'?1.15:type==='suv'?1:.6;
  if(type!=='truck'){
    add(box(w*.86,.045,.34,carbon,0,.25,front+.2),box(w*.5,.17,.08,trim,0,.4,front+.02));
    for(const s of[-1,1]){
      add(box(.09,.09,1.75,carbon,s*w*.47,.28,0),box(.34,.13,.08,trim,s*w*.34,.4,front+.05),box(.34,.012,.09,alloy,s*w*.34,.4,front+.04));
      add(box(.02,.2,.52,trim,s*w*.47,.62,.78));
      for(const dy of[-.05,.05])add(box(.03,.02,.5,carbon,s*w*.474,.62+dy,.79));
    }
    add(box(w*.82,.2,.2,carbon,0,.42,back-.07));
    for(const x of[-.34,-.12,.12,.34])add(box(.025,.2,.34,trim,x*w/2*1.4,.36,back-.08));
    for(const s of[-1,1])for(const dx of[-.09,.09]){const pipe=mesh(new THREE.CylinderGeometry(.075,.075,.16,18,1,true),alloy,s*w*.27+dx,.48,back+.02);pipe.rotation.x=Math.PI/2;const hole=mesh(new THREE.CircleGeometry(.062,18),rubber,s*w*.27+dx,.48,back+.06);add(pipe,hole)}
  }
  for(const s of[-1,1]){
    if(type==='coupe'){
      add(box(.4,.11,.14,trim,s*w*.31,ly,front+.06),tube([[s*w*.17,ly-.02,front-.015],[s*w*.33,ly,front-.01],[s*w*.43,ly+.06,front+.08]],.022,HEAD,12),box(.09,.04,.04,HEAD,s*w*.23,ly+.02,front),box(.09,.04,.04,HEAD,s*w*.32,ly+.03,front));
    }else add(box(.46,.16,.08,trim,s*w*.32,ly,front+.02),box(.4,.1,.1,HEAD,s*w*.32,ly,front));
    const ty=type==='coupe'?.88:type==='truck'?1.25:1.12,tz=type==='coupe'?back+.03:back;
    add(box(.56,.13,.05,trim,s*w*.29,ty,tz-.02),box(.5,.045,.07,tail,s*w*.29,ty+.025,tz),box(.3,.022,.07,tail,s*w*.33,ty-.035,tz));
    const tg=glow(0xff2030,player?.55:1.1,player?.2:.6);tg.position.set(s*w*.3,ty,tz+.1);add(tg);(g.userData.tails||=[]).push(tg);
    const hg=glow(0xdfeaff,player?.8:1.3,.6);hg.position.set(s*w*.31,ly,front-.12);add(hg);
    const bl=box(.1,.07,.08,AMBER,s*w*.45,ty,tz+.005);bl.visible=false;add(bl);(g.userData.blink||=[]).push(bl);}
  if(player){
    add(box(w*.34,.035,.06,tail,0,.905,back+.035));
    // swan-neck rear wing
    const wing=mesh(new THREE.CylinderGeometry(.24,.24,w*1.03,24),carbon,0,1.37,2.12);wing.rotation.z=Math.PI/2;wing.scale.set(.12,1,.95);wing.rotation.x=-.12;add(wing);
    for(const s of[-1,1])add(box(.035,.2,.52,carbon,s*w*.515,1.36,2.12),tube([[s*.5,1.02,1.82],[s*.5,1.4,1.88],[s*.5,1.42,2.05],[s*.5,1.38,2.12]],.028,gunmetal,20));
    for(let i=0;i<4;i++)add(box(.7,.014,.07,carbon,0,1.075,1.66+i*.13));
    // what can be seen through the glass
    const seat=std({color:0x1a1b20,roughness:.6});for(const s of[-1,1])add(box(.36,.5,.14,seat,s*.34,1.04,.55),box(.2,.16,.12,seat,s*.34,1.3,.57),box(.07,.4,.02,caliper,s*.34,1.06,.63));
    const plate=mesh(new THREE.PlaneGeometry(.56,.17),std({map:canvasTex(192,56,(q,cw,ch)=>{q.fillStyle='#dfe2e7';q.fillRect(0,0,cw,ch);q.fillStyle='#11141c';q.font='800 40px system-ui';q.textAlign='center';q.fillText('SXN APEX',cw/2,42)}),roughness:.4}),0,.68,back+.045);plate.userData.keep=true;add(plate);
  }
  fuse(body,[...g.userData.blink,...body.children.filter(c=>c.userData.keep)]);
  const ao=new THREE.Mesh(new THREE.PlaneGeometry(w*1.55,len*1.3),new THREE.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}));ao.rotation.x=-Math.PI/2;ao.position.y=.022;g.add(ao);
  const beam=pool(0xfff0c8,w*3,18,player?.3:.14);beam.position.set(0,.04,-len/2-8);g.add(beam);
  const trail=pool(0xff2030,w*1.5,7,player?.1:.2);trail.position.set(0,.045,len/2+2.8);g.add(trail);
  g.userData.wheels=[];
  for(const x of[-1,1])for(const z of[-wz,wz]){const wl=wheel(r,x);wl.position.set(x*w*.49,r,z);wl.userData.front=z<0;rig.add(wl);g.userData.wheels.push(wl)}
  Object.assign(g.userData,{w,len,body,rig,ao,paint,trail,beam});return g}

/* ---------- the cockpit, seen from the driver's seat ---------- */
export function makeCockpit(paint){
  const g=new THREE.Group(),shell=new THREE.Group();g.add(shell);
  const grain=canvasTex(128,128,(q,w,h)=>{q.fillStyle='#808080';q.fillRect(0,0,w,h);for(let i=0;i<2600;i++){q.fillStyle=`rgba(${Math.random()<.5?'255,255,255':'0,0,0'},.25)`;q.fillRect(rnd(0,w),rnd(0,h),2,2)}});grain.colorSpace=THREE.NoColorSpace;grain.wrapS=grain.wrapT=THREE.RepeatWrapping;grain.repeat.set(5,5);
  const leather=std({color:0x2a2c34,roughness:.55,bumpMap:grain,bumpScale:1.4}), suede=std({color:0x0d0e11,roughness:.95}), red=std({color:0xb4101c,roughness:.5}), led=new THREE.MeshBasicMaterial({color:0xff2a35});
  const add=(...m)=>shell.add(...m);
  // bonnet ahead of the windscreen
  add(mesh(bodyGeo(SHAPES.coupe,-2.4,-.7,40),paint));
  // dashboard: a side profile swept across the cabin
  const sweep=(pts,width,mat)=>{const s=new THREE.Shape(pts.map(([z,y])=>new THREE.Vector2(z,y))),geo=new THREE.ExtrudeGeometry(s,{depth:width,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:3});geo.translate(0,0,-width/2);geo.rotateY(-Math.PI/2);return mesh(geo,mat)};
  add(sweep([[-.95,.93],[-.62,.955],[-.47,.93],[-.46,.89],[-.5,.87],[-.95,.87]],1.74,suede),
      sweep([[-.62,.86],[-.46,.85],[-.42,.74],[-.5,.6],[-.7,.55],[-.75,.86]],1.74,leather),
      box(1.7,.008,.008,led,0,.868,-.462),box(1.7,.012,.012,alloy,0,.845,-.45));
  for(let i=0;i<22;i++)add(box(.022,.004,.006,red,-.84+i*.08,.958,-.6));
  for(const x of[-.78,.28,.72]){const ring=mesh(new THREE.TorusGeometry(.045,.009,8,24),alloy,x,.79,-.415);add(ring);for(let i=-2;i<=2;i++)add(box(.075,.005,.01,gunmetal,x,.79+i*.016,-.425))}
  // instruments
  const binnacle=mesh(new THREE.CylinderGeometry(.075,.075,.5,24,1,false,0,Math.PI),suede,-.4,.95,-.5);binnacle.rotation.z=Math.PI/2;binnacle.scale.set(1,1,1.3);add(binnacle,box(.48,.14,.04,suede,-.4,.91,-.47));
  const screen=(w,h,cw,ch,x,y,z,tilt,yaw=0)=>{const c=document.createElement('canvas');c.width=cw;c.height=ch;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,toneMapped:false,color:0xc4c4c4}),x,y,z);m.rotation.set(tilt,yaw,0,'YXZ');g.add(m);add(box(w+.025,h+.025,.014,trim,x,y,z-.012));return{ctx:c.getContext('2d'),t,w:cw,h:ch}};
  const cluster=screen(.42,.145,512,176,-.4,.952,-.41,-.14), radar=screen(.28,.2,360,256,.05,.84,-.39,-.12,-.16);
  // steering wheel and the driver's gloved hands
  const wheelG=new THREE.Group();wheelG.position.set(-.4,.765,-.25);wheelG.rotation.x=-.28;g.add(wheelG);
  const turn=new THREE.Group();wheelG.add(turn);
  const R=.165,rimShape=new THREE.TorusGeometry(R,.021,14,56);turn.add(mesh(rimShape,leather),box(.014,.046,.05,red,0,R,0));
  turn.add(box(.14,.085,.05,carbon,0,-.012,-.005),box(.1,.012,.012,alloy,0,.01,.025),mesh(new THREE.CircleGeometry(.022,24),red,0,-.022,.028));
  for(const s of[-1,1]){turn.add(box(.11,.028,.022,carbon,s*.11,-.005,-.008),box(.022,.022,.012,s<0?led:alloy,s*.085,-.04,.024),box(.02,.08,.01,alloy,s*.115,.055,-.045))}
  turn.add(box(.028,.11,.022,carbon,0,-.105,-.008));
  const skin=std({color:0x343842,roughness:.5,bumpMap:grain,bumpScale:1}), sleeve=std({color:0x10131c,roughness:.9,bumpMap:grain,bumpScale:2});
  for(const s of[-1,1]){const hand=new THREE.Group();
    const palm=mesh(new THREE.CapsuleGeometry(.027,.05,6,12),skin,s*.166,.012,.022);palm.rotation.z=s*.12;hand.add(palm);
    for(let i=0;i<4;i++){const f=mesh(new THREE.TorusGeometry(.026,.0095,8,14,4.2),skin,s*R,.042-i*.02,.002);f.rotation.set(Math.PI/2,0,s>0?-1.2:.1,'XYZ');hand.add(f)}
    hand.add(tube([[s*.162,.035,.028],[s*.135,.052,.022],[s*.12,.045,.005]],.011,skin,12),tube([[s*.17,-.02,.03],[s*.19,-.07,.07]],.028,skin,8),tube([[s*.19,-.07,.07],[s*.235,-.17,.18],[s*.27,-.3,.34]],.042,sleeve,16));
    const cuff=mesh(new THREE.TorusGeometry(.033,.008,8,20),red,s*.19,-.07,.07);cuff.rotation.x=.9;hand.add(cuff);turn.add(hand)}
  add(tube([[-.4,.79,-.27],[-.4,.83,-.52]],.04,suede,4));
  // pillars, header, roof and doors
  for(const s of[-1,1]){
    add(tube([[s*.93,.92,-.88],[s*.8,1.2,-.5],[s*.66,1.47,-.08]],.032,suede),tube([[s*.66,1.48,-.08],[s*.66,1.5,.7]],.045,suede,8));
    add(box(.09,.42,1.35,leather,s*.93,.7,.05),box(.1,.05,1.35,suede,s*.92,.93,.05),box(.012,.008,1.1,led,s*.872,.8,.02),box(.03,.04,.3,alloy,s*.865,.74,-.1),box(.04,.02,.7,red,s*.875,.68,.1));
    const mirror=mesh(new THREE.SphereGeometry(.11,18,12),paint,s*1.06,1.04,-.66);mirror.scale.set(1.2,.66,.7);add(mirror,box(.2,.1,.01,glass,s*1.06,1.04,-.58),box(.2,.03,.06,carbon,s*.96,.98,-.66));
  }
  add(tube([[-.66,1.47,-.08],[0,1.5,-.12],[.66,1.47,-.08]],.04,suede,16),box(1.35,.04,.9,suede,0,1.55,.4));
  // centre console, gear selector, seats
  add(box(.3,.22,.95,leather,0,.5,0),box(.24,.012,.6,carbon,0,.615,-.1),box(.07,.09,.09,alloy,0,.66,-.18),mesh(new THREE.SphereGeometry(.035,16,12),leather,0,.72,-.18));
  for(let i=0;i<3;i++){const knob=mesh(new THREE.CylinderGeometry(.022,.022,.025,20),alloy,-.07+i*.07,.63,.06);add(knob)}
  add(box(.04,.03,.04,led,.08,.625,-.02));
  for(const s of[-1,1]){const x=s*.42;add(box(.46,.12,.5,leather,x,.42,.55),box(.3,.02,.42,suede,x,.485,.53),box(.08,.14,.5,leather,x-.22,.48,.55),box(.08,.14,.5,leather,x+.22,.48,.55));
    if(s>0){const back=new THREE.Group();add(box(.4,.72,.12,leather,x,.84,.82),box(.09,.6,.16,leather,x-.22,.82,.78),box(.09,.6,.16,leather,x+.22,.82,.78),box(.012,.55,.01,red,x-.1,.86,.755),box(.012,.55,.01,red,x+.1,.86,.755),box(.2,.16,.11,leather,x,1.27,.83))}}
  add(box(1.8,.05,1.9,suede,0,.3,.1),box(1.9,.62,.04,suede,0,.56,-.675));
  // rear-view mirror
  const target=new THREE.WebGLRenderTarget(320,96);target.texture.wrapS=THREE.RepeatWrapping;target.texture.repeat.x=-1;target.texture.offset.x=1;
  const rear=mesh(new THREE.PlaneGeometry(.22,.066),new THREE.MeshBasicMaterial({map:target.texture}),-.02,1.385,-.2);rear.rotation.y=-.26;g.add(rear);
  const back=mesh(new THREE.BoxGeometry(.238,.082,.025),trim,-.02,1.385,-.218);back.rotation.y=-.26;add(back,tube([[-.02,1.43,-.22],[0,1.5,-.16]],.012,trim,4));
  // wipers and rain on the glass
  const wipers=[-.55,.15].map(x=>{const p=new THREE.Group();p.position.set(x,.955,-.72);const arm=new THREE.Group();arm.add(box(.55,.012,.012,trim,.27,.012,0),box(.5,.022,.016,rubber,.3,0,0));p.add(arm);p.userData.arm=arm;g.add(p);return p});
  const dropTex=canvasTex(512,256,(q,w,h)=>{for(let i=0;i<420;i++){const x=rnd(0,w),y=rnd(0,h),r=rnd(.8,3.6),gr=q.createRadialGradient(x-r*.3,y-r*.3,0,x,y,r);gr.addColorStop(0,'rgba(255,255,255,.9)');gr.addColorStop(.6,'rgba(160,190,220,.25)');gr.addColorStop(1,'rgba(20,30,45,.5)');q.fillStyle=gr;q.beginPath();q.arc(x,y,r,0,7);q.fill()}});dropTex.wrapS=dropTex.wrapT=THREE.RepeatWrapping;
  const drops=mesh(new THREE.PlaneGeometry(1.8,.62),new THREE.MeshBasicMaterial({map:dropTex,transparent:true,opacity:0,depthWrite:false}),0,1.24,-.62);drops.rotation.x=-1.02;g.add(drops);
  fuse(shell);fuse(turn);for(const h of turn.children)if(h.isGroup)fuse(h);
  const lamp=new THREE.PointLight(0xffe4d0,1.5,2.6,1.4);lamp.position.set(.15,1.42,.2);g.add(lamp);const fill=new THREE.PointLight(0x7fa4ff,.7,1.8,1.4);fill.position.set(-.55,1.2,-.05);g.add(fill);
  return{group:g,turn,cluster,radar,target,wipers,drops,dropTex}}

// live instrument graphics
export function drawCluster(s,kmh,nitro,lives,score,dist){const{ctx:q,w,h}=s;q.fillStyle='#05070b';q.fillRect(0,0,w,h);
  const cx=w/2,cy=104,R=86,a0=Math.PI*.8,span=Math.PI*1.4,p=Math.min(1,kmh/360);q.lineWidth=10;
  q.strokeStyle='#232833';q.beginPath();q.arc(cx,cy,R,a0,a0+span);q.stroke();q.strokeStyle=p>.7?'#ff2a35':'#e9edf5';q.beginPath();q.arc(cx,cy,R,a0,a0+span*p);q.stroke();
  q.textAlign='center';q.fillStyle='#fff';q.font='800 70px Display,system-ui';q.fillText(kmh,cx,cy+14);q.fillStyle='#8c95a8';q.font='600 18px Display,system-ui';q.fillText('km/h',cx,cy+40);
  q.textAlign='left';q.fillText('score',20,36);q.fillText('distance',20,108);q.fillStyle='#fff';q.font='700 32px Display,system-ui';q.fillText(score,20,70);q.fillText(dist+' km',20,142);
  q.textAlign='right';q.fillStyle='#8c95a8';q.font='600 18px Display,system-ui';q.fillText('nitro',w-20,36);q.fillText('lives',w-20,108);
  q.fillStyle='#232833';q.fillRect(w-124,50,104,14);q.fillStyle='#f4a521';q.fillRect(w-124,50,104*nitro,14);q.fillStyle='#ff4d6d';q.font='32px system-ui';q.fillText('●'.repeat(Math.max(0,lives))+'○'.repeat(3-Math.max(0,lives)),w-20,142);s.t.needsUpdate=true}
export function drawRadar(s,x,cars){const{ctx:q,w,h}=s;q.fillStyle='#0c1a30';q.fillRect(0,0,w,h);
  q.strokeStyle='#46679c';q.lineWidth=2;for(const l of[-7.2,-3.6,0,3.6,7.2]){q.beginPath();q.moveTo(w/2+l*17,0);q.lineTo(w/2+l*17,h);q.stroke()}
  for(const c of cars){const px=w/2+c.x*17,py=h-48+c.z*2.3;if(py<-20||py>h+20)continue;q.fillStyle=c.z>-22&&Math.abs(c.x-x)<2.4&&c.z<0?'#ff2a35':'#9aa8c0';q.beginPath();q.roundRect(px-14,py-11,28,22,6);q.fill()}
  q.fillStyle='#3f8cff';q.beginPath();q.roundRect(w/2+x*17-15,h-62,30,34,7);q.fill();q.fillStyle='#8c95a8';q.font='600 20px Display,system-ui';q.textAlign='left';q.fillText('traffic',12,26);s.t.needsUpdate=true}
