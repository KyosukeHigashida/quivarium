import {table,edge,pick,fullPoint,localPoint} from './model.js';
import {mount} from './base/view.js';
const $=id=>document.getElementById(id),field=$('field'),lens=$('lens'),orig=$('original');
const mods=[...document.querySelectorAll('[data-p]')],reduced=matchMedia('(prefers-reduced-motion: reduce)');
const paper='#f9f6ed',ink='#103e3c',accent='#d34b25',colors=['#ebe6d8','#135c58','#b45132','#704e85','#9b6b14'];
const cache=new Map();
let s=pick(128,64,2),drag=null,legacy=false,t0=0,frame,spacing,lastMod;
function sheet(p){
 if(cache.has(p))return cache.get(p);
 const image=document.createElement('canvas');image.width=image.height=1536;
 const g=image.getContext('2d');
 g.fillStyle=paper;g.fillRect(0,0,1536,1536);
 table(p).forEach((row,n)=>row.forEach((v,k)=>{
   if(v){g.fillStyle=colors[v];g.fillRect((127.5+k-n/2)*6,n*6,6,6)}
 }));
 cache.set(p,image);return image;
}
function surface(c){
 const w=c.clientWidth,h=c.clientHeight,d=Math.min(3,window.devicePixelRatio||1);
 if(!w||!h)return [];
 if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}
 const g=c.getContext('2d');g.setTransform(c.width/w,0,0,c.height/h,0,0);g.clearRect(0,0,w,h);
 return [g,w,h];
}
function disk(g,x,y,r,fill,stroke,width){
 g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=fill;g.fill();
 if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke()}
}
function overview(){
 const [g,w,h]=surface(field);if(!g)return;
 const {n,k,p}=s,x=w*(.5+(k-n/2)/256),y=h*(n+.5)/256;
 g.imageSmoothingQuality='high';g.drawImage(sheet(p),0,0,w,h);
 g.strokeStyle='#c54b25';g.lineWidth=1.3;
 g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();
 const cx=Math.max(11,Math.min(w-11,x)),cy=Math.max(11,Math.min(h-11,y));
 disk(g,cx,cy,10,'#fff9ebda',accent,2.3);
 disk(g,x,y,3.8,accent,'white',1.3);
}
function closeup(t=1){
 const [g,w,h]=surface(lens);if(!g)return;
 const {n,k,p}=s,a=table(p),dx=Math.min(62,w>=310?w/7:w/5),dy=h/3;
 spacing={dx,dy};const X=w/2,Y=h/2,R=Math.min(dx,dy)*.375;
 g.font='600 '+Math.round(R*1.05)+'px system-ui';g.textAlign='center';g.textBaseline='middle';
 g.lineCap='round';
 if(n>0)for(const side of [-1,1]){
  const x=X+side*dx/2,y=Y-dy;
  g.strokeStyle='#d69965';g.lineWidth=2.4;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();
  if(t<1)disk(g,x+(X-x)*t,y+dy*t,4.3,accent);
 }
 for(let j=-1;j<=1;j++)for(let i=-6;i<=6;i++){
  const row=n+j,col=k+i,x=X+(i-j/2)*dx,y=Y+j*dy;
  if(x<=0||x>=w)continue;
  const parent=j===-1&&(i===-1||i===0)&&n>0,current=j===0&&i===0;
  const v=a[row]?.[col];if(v==null&&!parent)continue;
  if(current||parent)disk(g,x,y,R+3.2,paper,accent,current?2.6:1.5);
  if(v==null)g.setLineDash([2,3]);
  disk(g,x,y,R,v==null?paper:v?colors[v]:'#f2eee3',v?null:'#b4b9a8',1);
  g.setLineDash([]);g.fillStyle=v?'white':ink;g.fillText(v??0,x,y+.5);
 }
}
function animate(now){
 const t=Math.min(1,(now-t0)/1000);
 closeup(t);
 if(t<1&&!legacy&&!drag)frame=requestAnimationFrame(animate);
}
function paint(pulse=false){
 cancelAnimationFrame(frame);if(legacy)return;
 const {p,n,k,l,r,v,count}=s,at=edge(p);
 if(lastMod!==p){
  lastMod=p;
  mods.forEach(b=>b.setAttribute('aria-pressed',+b.dataset.p===p));
  $('before').textContent='第'+(at-1)+'段';$('after').textContent='第'+at+'段';
  $('reason').innerHTML='<b>内側の二つは足すと'+p+'。両端には1が残る。</b>第'+(at-1)+'段の余りは'+(p===2?'どれも1です。':'1と'+(p-1)+'が交互に並びます。')+' 隣同士を足すと、'+p+'で割った余りは0。端だけは外の0と1を足すので、次の段には二つの点が残ります。';
 }
 $('before').setAttribute('aria-pressed',n===at-1);$('after').setAttribute('aria-pressed',n===at);
 $('coord').textContent='第'+n+'段・第'+k+'列';
 $('count').textContent=count+' / '+(n+1);
 $('add').textContent=n?l+' ＋ '+r+' ＝ '+(l+r):'出発点は 1';
 $('rem').innerHTML=p+'で割ると　余り <strong>'+v+'</strong>';
 overview();closeup();
 if(pulse&&!reduced.matches&&n>0){t0=performance.now();frame=requestAnimationFrame(animate)}
}
function change(next,pulse=true){
 s=next;paint(pulse);
}
function finish(cancel){
 if(!drag)return;
 const d=drag;drag=null;
 if(d.c.hasPointerCapture(d.id))d.c.releasePointerCapture(d.id);
 change(cancel?d.start:s,!cancel);
}
function move(e){
 if(!drag||e.pointerId!==drag.id)return;
 const {c,b,start,x,y}=drag;
 const u=e.clientX-b.left,v=e.clientY-b.top;
 let next;
 if(c===field)next=fullPoint(u/b.width,v/b.height,s.p);
 else{
  const dx=e.clientX-x,dy=e.clientY-y;
  if(Math.hypot(dx,dy)>8)drag.moved=true;
  next=drag.moved?localPoint(start,-dx/spacing.dx,-dy/spacing.dy):start;
 }
 if(s.n!==next.n||s.k!==next.k)change(next,false);
}
for(const c of [field,lens]){
 c.onpointerdown=e=>{
  if(drag||!e.isPrimary||e.button!==0||legacy)return;
  cancelAnimationFrame(frame);
  drag={id:e.pointerId,c,start:s,b:c.getBoundingClientRect(),x:e.clientX,y:e.clientY};
  c.setPointerCapture(e.pointerId);closeup();move(e);
 };
 c.onpointermove=move;
 c.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  move(e);
  const {start,b,moved}=drag;
  if(c===lens&&!moved){
   const dx=(e.clientX-b.left-b.width/2)/spacing.dx,dy=(e.clientY-b.top-b.height/2)/spacing.dy;
   const row=Math.round(dy),col=Math.round(dx+row/2);
   if(Math.abs(row)<=1&&table(s.p)[start.n+row]?.[start.k+col]!=null)
     s=localPoint(start,dx,dy);
  }
  finish(false);
 };
 c.onpointercancel=c.onlostpointercapture=e=>{if(e.pointerId===drag?.id)finish(true)};
 c.oncontextmenu=e=>e.preventDefault();
 c.onkeydown=e=>{
  if(e.key==='Escape'){finish(true);return}
  const {n,k,p}=s,targets={ArrowUp:[n-1,k],ArrowDown:[n+1,k],ArrowLeft:[n,k-1],ArrowRight:[n,k+1],Home:[n,0],End:[n,n]};
  if(!Object.hasOwn(targets,e.key))return;
  e.preventDefault();finish(false);change(pick(...targets[e.key],p));
 };
}
addEventListener('blur',()=>finish(true));
document.addEventListener('visibilitychange',()=>{if(document.hidden)finish(true)});
mods.forEach(b=>b.onclick=()=>{finish(false);change(pick(s.n,s.k,+b.dataset.p))});
$('home').onclick=()=>{finish(false);change(pick(128,64,2))};
for(const [id,off] of [['before',-1],['after',0]])$(id).onclick=()=>{
 finish(false);const n=edge(s.p)+off;change(pick(n,Math.floor(n/2),s.p));
};
// The original work uses only one TeX template: render it offline as MathML.
const math={ready:Promise.resolve(),async render(root){
 for(const cell of root.querySelectorAll('[data-tex]')){
  const tex=cell.dataset.tex;if(tex===cell.dataset.renderedTex)continue;
  const [n,k,v]=tex.match(/\d+/g);
  cell.innerHTML='<math><mo>(</mo><mfrac linethickness="0"><mn>'+n+'</mn><mn>'+k+'</mn></mfrac><mo>)</mo><mo>→</mo><mn>'+v+'</mn></math>';
  cell.dataset.renderedTex=tex;cell.dataset.mathState='ready';
 }
}};
const original=await mount(orig,{math});
function switchView(old){
 if(legacy===old)return;
 finish(true);cancelAnimationFrame(frame);
 if(old)original.locate(s.n,s.k,s.p);
 else s=pick(+orig.dataset.row,+orig.dataset.column,+orig.querySelector('[data-mod]').value);
 legacy=old;
 $('new').hidden=old;orig.hidden=!old;
 $('old').setAttribute('aria-pressed',old);$('fresh').setAttribute('aria-pressed',!old);
 window.scrollTo(0,0);if(!old)paint(true);
}
$('old').onclick=()=>switchView(true);$('fresh').onclick=()=>switchView(false);
const observer=new ResizeObserver(()=>{if(!legacy){overview();closeup()}});
observer.observe(field);observer.observe(lens);
paint(true);document.body.dataset.ready='true';
