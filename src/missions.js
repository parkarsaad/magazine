/* Missions only watch a run. They never change driving or scoring. */
export const MISSIONS=[
  {id:'close',paint:'Toxic',colour:0x8fdc1f,title:'Close calls',text:'Make 15 near misses',goal:15},
  {id:'air',paint:'Magenta',colour:0xc4187a,title:'Air time',text:'Hit 5 ramps',goal:5},
  {id:'desert',paint:'Dune',colour:0xc9a36a,title:'Dune runner',text:'Drive 3 km in the desert in one run',goal:3000},
  {id:'mountain',paint:'Glacier',colour:0x8fd3e8,title:'Over the pass',text:'Drive 3 km in the mountains in one run',goal:3000},
  {id:'score',paint:'Gold',colour:0xb8901f,title:'High roller',text:'Score 10,000 points in one run',goal:10000}];
const KEY='sxn-missions';
let done={};try{done=JSON.parse(localStorage.getItem(KEY))||{}}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(done))}catch{}};
export const progress=m=>Math.min(m.goal,Math.floor(done[m.id]||0));
export const complete=m=>progress(m)>=m.goal;
export const locked=paint=>MISSIONS.find(m=>m.paint===paint&&!complete(m));
// returns the missions this update finished
function set(id,value){const m=MISSIONS.find(m=>m.id===id);if(complete(m)||value<=(done[id]||0))return[];done[id]=value;const won=complete(m);if(won||m.goal<100)save();return won?[m]:[]}
export function hear(message){
  if(message.startsWith('Near miss'))return set('close',(done.close||0)+1);
  if(message.startsWith('Big air'))return set('air',(done.air||0)+1);
  return[]}
export function watch(map,dist,score){
  return[...(map==='city'?[]:set(map,dist)),...set('score',score)]}
export {save};
