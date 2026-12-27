// Typing test
(()=>{
const lines=['Good systems start with a clear problem.','A sensor only reports what it can measure.','Small projects teach lessons that reading cannot.','Practise a little every day and speed will follow.','Data is useful once someone can act on it.'];
const target=document.getElementById('target'),input=document.getElementById('typed'),wpm=document.getElementById('wpm'),acc=document.getElementById('acc');
let line='',start=0,n=-1,done=false;
function load(){n=(n+1)%lines.length;line=lines[n];input.value='';input.maxLength=line.length;start=0;done=false;wpm.textContent=0;acc.textContent=100;show()}
function show(){const v=input.value;target.textContent='';[...line].forEach((c,i)=>{const s=document.createElement('span');s.textContent=c;if(i<v.length)s.className=v[i]===c?'ok':'no';else if(i===v.length)s.className='at';target.append(s)})}
input.addEventListener('input',()=>{
  if(done)return;const v=input.value;start=start||performance.now();
  const right=[...v].filter((c,i)=>c===line[i]).length,min=(performance.now()-start)/60000;
  acc.textContent=v.length?Math.round(right/v.length*100):100;
  if(min>0.02)wpm.textContent=Math.round(right/5/min);
  show();if(v.length===line.length)done=true;
});
input.addEventListener('keydown',e=>{if(e.key==='Enter')load()});
document.getElementById('again').onclick=()=>{load();input.focus()};
load();
})();
