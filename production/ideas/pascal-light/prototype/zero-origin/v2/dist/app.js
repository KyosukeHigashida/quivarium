import {origins,table,edge,pick,fullPoint,localPoint,integerRows} from './model.js';
const blue='#2357e5';
const $=id=>document.getElementById(id),field=$('field'),lens=$('lens');
const strip=$('strip');
const mods=[...document.querySelectorAll('[data-p]')],reduced=matchMedia('(prefers-reduced-motion: reduce)');
const paper='#f9f6ed',ink='#103e3c',accent='#d34b25',colors=['#ebe6d8','#135c58','#b45132','#704e85','#9b6b14'];

let s=pick(128,64,2),drag=null,showOrigin=false,t0=0,frame,spacing,lastMod;
function sheet(p,annotated){
 const levels=origins(p);

 const image=document.createElement('canvas');image.width=image.height=1536;
 const g=image.getContext('2d',{willReadFrequently:true});
 g.clearRect(0,0,1536,1536);
 table(p).forEach((row,n)=>row.forEach((v,k)=>{
   if(v){g.fillStyle=colors[v];g.fillRect((127.5+k-n/2)*6+.45,n*6+.45,5.1,5.1)}
   else if(annotated&&levels[n].born[k]){
    g.fillStyle=blue;g.fillRect((127.5+k-n/2)*6+.45,n*6+.45,5.1,5.1);
   }
 }));
 return image;
}
// Invalidate dimensions on resize only. Pointer events must not force layout.
const geometry=new WeakMap();
function surface(c){
 const previous=geometry.get(c);
 if(previous){previous[0].clearRect(0,0,previous[1],previous[2]);return previous}
 const w=c.clientWidth,h=c.clientHeight,d=Math.min(3,window.devicePixelRatio||1);
 if(!w||!h)return [];
 if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}
 const g=c.getContext('2d');g.setTransform(c.width/w,0,0,c.height/h,0,0);g.clearRect(0,0,w,h);
 const tuple=[g,w,h];geometry.set(c,tuple);return tuple;
}
function disk(g,x,y,r,fill,stroke,width){
 g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=fill;g.fill();
 if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke()}
}
// Only two same-size bitmaps are needed for the active prime.
const planes=new Map();
let sizeKey='';
function overview(){
 const [g,w,h]=surface(field);if(!g)return;
 const {n,k,p}=s,x=w*(.5+(k-n/2)/256),y=h*(n+.5)/256;
 const key=[field.width,field.height,p].join('/');
 if(key!==sizeKey){planes.clear();sizeKey=key}
 let scaled=planes.get(showOrigin);
 if(!scaled){
  scaled=document.createElement('canvas');scaled.width=field.width;scaled.height=field.height;
  const ctx=scaled.getContext('2d',{willReadFrequently:true});
  const image=sheet(p,showOrigin);ctx.imageSmoothingQuality='high';ctx.drawImage(image,0,0,scaled.width,scaled.height);

  image.width=0;planes.set(showOrigin,scaled);
 }
 g.drawImage(scaled,0,0,w,h);
 g.strokeStyle='#c54b25';g.lineWidth=1.3;
 const margin=(255-n)*w/512;
 g.beginPath();g.moveTo(0,y);g.lineTo(Math.max(4,margin-2),y);
 g.moveTo(w,y);g.lineTo(w-Math.max(4,margin-2),y);g.stroke();
 // Exact overview range of the three visible lens rows, plus a light position reticle.
 const lensWidth=lens.clientWidth,dx=Math.min(62,lensWidth>=310?lensWidth/7:lensWidth/5);
 const extent=Math.max(1,Math.floor((lensWidth/2-dx*.375)/dx));
 const rw=(extent*2+1)*w/256,rh=3*h/256;
 g.strokeStyle=accent;g.lineWidth=.9;g.strokeRect(x-rw/2,y-rh/2,rw,rh);
 g.beginPath();g.arc(x,y,10,0,2*Math.PI);g.strokeStyle='#b3391a';g.lineWidth=1;g.stroke();
 disk(g,x,y,2.5,accent,'white',.8);
 const [band,bw,bh]=surface(strip);if(!band)return;
 const data=table(p)[n],unit=bw/data.length,mid=unit*(k+.5);
 band.fillStyle='#e5dfd0';band.fillRect(0,14,bw,15);
 const level=origins(p)[n];
 data.forEach((v,i)=>{
  if(!v){
   if(showOrigin&&level.born[i]){
    band.fillStyle=blue;band.fillRect(Math.round(i*unit),19,Math.round((i+1)*unit)-Math.round(i*unit),5);
   }
   return;
  }
  band.fillStyle=colors[v];const left=Math.round(i*unit);
  band.fillRect(left,14,Math.max(1,Math.round((i+1)*unit)-left-(unit>6?1:0)),15);
 });
 band.fillStyle=accent;band.beginPath();band.moveTo(mid,13);band.lineTo(mid-5,5);band.lineTo(mid+5,5);band.fill();
 band.beginPath();band.moveTo(mid,30);band.lineTo(mid-5,38);band.lineTo(mid+5,38);band.fill();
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

 }
 for(let j=-1;j<=1;j++)for(let i=-6;i<=6;i++){
  const row=n+j,col=k+i,x=X+(i-j/2)*dx,y=Y+j*dy;
  if(x<R||x>w-R)continue;
  const parent=j===-1&&(i===-1||i===0)&&n>0,current=j===0&&i===0;
  const v=a[row]?.[col];if(v==null&&!parent)continue;
  if(current||parent)disk(g,x,y,R+3.2,paper,accent,current?2.6:1.5);
  if(v==null)g.setLineDash([2,3]);
  disk(g,x,y,R,v==null?paper:v?colors[v]:'#f2eee3',v?null:'#b4b9a8',1);
  g.setLineDash([]);
  if(showOrigin&&v===0&&origins(p)[row].born[col]){
   g.strokeStyle=blue;g.lineWidth=2.8;g.beginPath();
   g.moveTo(x-.36*R,y+.65*R);g.lineTo(x+.36*R,y+.65*R);g.stroke();
  }
  g.fillStyle=v?'white':ink;g.fillText(v??0,x,y+.5);
 }
 if(n>0&&t<1)for(const side of [-1,1]){
  const offset=R/Math.hypot(dx/2,dy);
  const pos=offset+(1-offset*2)*t;
  disk(g,X+side*dx/2*(1-pos),Y-dy*(1-pos),4.2,accent,paper,1);
 }
}
function progress(now){
 return Math.max(0,Math.min(1,(now-t0)/1000));
}
function animate(now){
 const t=progress(now);
 closeup(t);
 frame=t<1&&!drag&&!reduced.matches?requestAnimationFrame(animate):null;
}
function stopPulse(){
 cancelAnimationFrame(frame);
 frame=null;
}
let previous;
function paint(pulse=false,inkChanged=false){
 if(!inkChanged)stopPulse();
 const {p,n,k,l,r,v,count}=s,at=edge(p);
 const original=numbers[n]?.[k];
 const originalLeft=numbers[n-1]?.[k-1]??0,originalRight=numbers[n-1]?.[k]??0;
 $('number-bridge').textContent=original!==undefined?(n?originalLeft+'＋'+originalRight+'＝'+original:'元の数 1')+' → '+p+'で割った余り '+v:'上の二つの余りを足して、'+p+'で割る';
 if(lastMod!==p){
  lastMod=p;$('divisor').textContent=p;
  mods.forEach(b=>b.setAttribute('aria-pressed',+b.dataset.p===p));
  $('before').textContent='第'+(at-1)+'段';$('after').textContent='第'+at+'段';$('below').textContent='第'+(at+1)+'段';
  $('reason').innerHTML='<b>第'+at+'段で0でないのは、両端だけ。</b>第'+(at-1)+'段の余りは'+(p===2?'どれも1です。':'1と'+(p-1)+'が交互に並びます。')+' 隣同士の和はいつも'+p+'。だから、'+p+'で割った余りは0です。端だけは外の0と1を足すので、左右の端に1が残ります。';
 }
 const rowChanged=previous?.n!==n||previous?.p!==p;
 if(rowChanged){
 $('before').setAttribute('aria-pressed',n===at-1);$('after').setAttribute('aria-pressed',n===at);$('below').setAttribute('aria-pressed',n===at+1);

 $('count').textContent=count+' / '+(n+1);
 }
 if(previous?.n!==n||previous?.k!==k)$('coord').textContent='第'+n+'段・第'+k+'列';
 if(previous?.l!==l||previous?.r!==r||!n||!previous?.n)$('add').textContent=n?l+' ＋ '+r+' ＝ '+(l+r):'出発点は 1';
 if(previous?.v!==v)$('value').textContent=v;
 const born=showOrigin&&!!origins(p)[n].born[k];
 const hint=!showOrigin?'余り '+v:born?'足して生まれた0':v===0?'0が受け継がれた':'余り '+v;
 if($('kind').textContent!==hint)$('kind').textContent=hint;
 $('kind').classList.toggle('blue',born);
 if(previous!==s||inkChanged)overview();
 previous=s;
 if(pulse&&!reduced.matches&&n>0){
  t0=performance.now();frame=requestAnimationFrame(animate);
 }
 closeup(frame!=null?progress(performance.now()):1);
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
 if(c===strip)next=pick(start.n,Math.floor((start.n+1)*u/b.width),start.p);
 else if(c===field)next=fullPoint(u/b.width,v/b.height,s.p);
 else{
  const dx=e.clientX-x,dy=e.clientY-y;
  if(Math.hypot(dx,dy)>8)drag.moved=true;
  next=drag.moved?localPoint(start,-dx/spacing.dx,-dy/spacing.dy):start;
 }
 if(s.n!==next.n||s.k!==next.k)change(next,false);
}
for(const c of [field,lens,strip]){
 c.onpointerdown=e=>{
  if(drag||!e.isPrimary||e.button!==0)return;
  const wasRunning=frame!=null;
  stopPulse();
  drag={id:e.pointerId,c,start:s,b:c.getBoundingClientRect(),x:e.clientX,y:e.clientY};
  c.setPointerCapture(e.pointerId);move(e);
  if(wasRunning&&s===drag.start)closeup();
 };
 c.onpointermove=move;
 c.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  move(e);
  const {start,b,moved}=drag;
  if(c===lens&&!moved){
   const dx=(e.clientX-b.left-b.width/2)/spacing.dx,dy=(e.clientY-b.top-b.height/2)/spacing.dy;
   const row=Math.round(dy),col=Math.round(dx+row/2);
   if(Math.abs(row)<=1&&Math.abs(col-row/2)*spacing.dx<=b.width/2-Math.min(spacing.dx,spacing.dy)*.375&&table(s.p)[start.n+row]?.[start.k+col]!=null)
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
for(const [id,off] of [['before',-1],['after',0],['below',1]])$(id).onclick=()=>{
 finish(false);const n=edge(s.p)+off;change(pick(n,Math.floor(n/2),s.p));
};
// A/B changes the ink only, even while dragging or during the pulse.
function switchInk(on){
 if(showOrigin===on)return;
 showOrigin=on;
 $('old').setAttribute('aria-pressed',!on);
 $('fresh').setAttribute('aria-pressed',on);
 paint(false,true);
}
$('old').onclick=()=>switchInk(false);
$('fresh').onclick=()=>switchInk(true);
const observer=new ResizeObserver(entries=>{
 for(const {target} of entries)geometry.delete(target);
 overview();closeup(frame!=null?progress(performance.now()):1);
});
observer.observe(field);observer.observe(lens);observer.observe(strip);
// First observe ordinary integer addition. Opening residues keeps the same selected cell.
let introRow=2,introCol=1,revealed=2,animId=null,integerChanged=true,entered=false;
const growth=$('growth'),numbers=integerRows(7),stage=$('intro'),experiment=$('new');
let introGeom;
function drawGrowth(){
 const [g,w,h]=surface(growth);if(!g)return;
 const step=Math.min(w/7.8,h/6.8),cx=w/2,top=(h-step*6)/2;
 introGeom={step,cx,top};
 const pos=(n,k)=>[cx+(k-n/2)*step,top+n*step];
 if(introRow>0){
  const [x,y]=pos(introRow,introCol);
  for(const k of [introCol-1,introCol])if(numbers[introRow-1][k]!==undefined){
   const [a,b]=pos(introRow-1,k);
   g.strokeStyle='#c87e55';g.lineWidth=1.5;g.beginPath();g.moveTo(a,b);g.lineTo(x,y);g.stroke();
  }
 }
 g.font='500 '+Math.round(step*.37)+'px system-ui';g.textAlign='center';g.textBaseline='middle';
 for(let n=0;n<=revealed;n++)for(let k=0;k<=n;k++){
  const [x,y]=pos(n,k),active=n===introRow&&k===introCol,parent=n===introRow-1&&(k===introCol-1||k===introCol);
  disk(g,x,y,step*.34,active?'#135c58':paper,parent?'#b3391a':'#c7cfc2',parent?1.6:1);
  g.fillStyle=active?'white':ink;g.fillText(numbers[n][k],x,y);
 }
 const l=numbers[introRow-1]?.[introCol-1]??0,r=numbers[introRow-1]?.[introCol]??0;
 $('integer-sum').textContent=introRow?l+' ＋ '+r+' ＝ '+numbers[introRow][introCol]:'はじまりは 1';
}
function selectInteger(n,k){
 integerChanged=true;introRow=Math.max(0,Math.min(revealed,n));introCol=Math.max(0,Math.min(introRow,k));drawGrowth();
}
function grow(){
 clearInterval(animId);integerChanged=true;revealed=0;introRow=0;introCol=0;drawGrowth();
 if(reduced.matches){revealed=6;selectInteger(2,1);return}
 animId=setInterval(()=>{
  if(document.hidden||stage.hidden){clearInterval(animId);revealed=6;return}
  revealed++;selectInteger(revealed,Math.floor(revealed/2));
  if(revealed===6){clearInterval(animId);animId=null;selectInteger(2,1)}
 },430);
}
growth.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||!introGeom)return;
 clearInterval(animId);revealed=6;
 const b=growth.getBoundingClientRect(),{step,cx,top}=introGeom;
 const n=Math.round((e.clientY-b.top-top)/step),k=Math.round((e.clientX-b.left-cx)/step+n/2);
 selectInteger(n,k);
});
growth.onkeydown=e=>{
 const moves={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]};
 if(!moves[e.key])return;e.preventDefault();clearInterval(animId);revealed=6;
 selectInteger(introRow+moves[e.key][0],introCol+moves[e.key][1]);
};
function setStage(residue){
 clearInterval(animId);stopPulse();
 stage.hidden=residue;experiment.hidden=!residue;
 $('integers').setAttribute('aria-pressed',!residue);$('remainders').setAttribute('aria-pressed',residue);
 if(residue){geometry.delete(field);geometry.delete(strip);geometry.delete(lens);previous=null;change(!entered||integerChanged?pick(introRow,introCol,s.p):s);entered=true;integerChanged=false;}
 else{geometry.delete(growth);revealed=6;drawGrowth();}
}
$('regrow').onclick=grow;$('enter').onclick=()=>setStage(true);
$('integers').onclick=()=>setStage(false);$('remainders').onclick=()=>setStage(true);
new ResizeObserver(()=>{geometry.delete(growth);drawGrowth()}).observe(growth);
for(const el of document.querySelectorAll('canvas,button,.caption,.loc,.calc,.integer-sum,.follow')){
 el.addEventListener('dragstart',e=>e.preventDefault());
}
grow();document.body.dataset.ready='true';
