import {origins,table,edge,pick,fullPoint,localPoint,integerRows,transitionState,rebuildState,stageGeometry,stagePoint,stagePick,tileReveal,smooth,ROW_RATIO,TRANSITION_END} from './model.js';
const blue='#2357e5';
const $=id=>document.getElementById(id),field=$('field'),lens=$('lens');
const strip=$('strip');
const mods=[...document.querySelectorAll('[data-p]')],reduced=matchMedia('(prefers-reduced-motion: reduce)');
const paper='#f9f6ed',ink='#103e3c',accent='#d34b25',colors=['#ebe6d8','#135c58','#b45132','#704e85','#9b6b14'];

let s=pick(128,64,2),drag=null,showOrigin=false,t0=0,frame,spacing,lastMod;
// Raster cache at native 8×7 lattice units; it is never enlarged.
const sheets=new Map(),SRC_STEP=8,SRC_DY=7,SRC_W=2048,SRC_H=1793,TILE=.80;
function sheet(p,annotated){
 const key=p+'/'+annotated;if(sheets.has(key))return sheets.get(key);
 const image=document.createElement('canvas');image.width=SRC_W;image.height=SRC_H;
 const g=image.getContext('2d'),levels=origins(p);
 table(p).forEach((row,n)=>row.forEach((v,k)=>{
  const born=annotated&&levels[n].born[k];if(!v&&!born)return;
  g.fillStyle=v?colors[v]:blue;
  const x=SRC_W/2+(k-n/2)*SRC_STEP,y=SRC_STEP/2+n*SRC_DY,r=SRC_STEP*TILE/2;
  g.fillRect(x-r,y-r,r*2,r*2);
 }));
 if(sheets.size>=4)sheets.delete(sheets.keys().next().value);
 sheets.set(key,image);return image;
}
function paintPattern(g,geo,p,front,annotated){
 const data=table(p),levels=origins(p),pitch=geo.pitch,r=pitch*TILE/2;
 const span=Math.min(4,Math.max(1,3/pitch));
 const edgeFront=front+(span-1)*smooth((front-250)/6);
 const complete=Math.min(256,Math.max(0,Math.floor(edgeFront-span)+1));
 const done=front>=256?256:complete;
 if(done&&pitch<=Math.min(4,SRC_STEP/Math.min(3,devicePixelRatio||1))){
  const img=sheet(p,annotated),scale=pitch/SRC_STEP;
  const height=done===256?SRC_H:done*SRC_DY+.5;
  g.imageSmoothingQuality='high';
  g.drawImage(img,0,0,SRC_W,height,geo.cx-128*pitch,geo.top-pitch/2,256*pitch,height*scale);
 }else{
  for(let n=0;n<done;n++)for(let k=0;k<=n;k++){
   const v=data[n][k],born=annotated&&levels[n].born[k];if(!v&&!born)continue;
   const [x,y]=stagePoint(geo,n,k);g.fillStyle=v?colors[v]:blue;g.fillRect(x-r,y-r,r*2,r*2);
  }
 }
 for(let n=done;n<Math.min(256,Math.ceil(edgeFront));n++){
  const q=tileReveal(edgeFront,n,span),rr=r*q.scale;g.globalAlpha=q.alpha;
  for(let k=0;k<=n;k++){
   const v=data[n][k],born=annotated&&levels[n].born[k];if(!v&&!born)continue;
   const [x,y]=stagePoint(geo,n,k);g.fillStyle=v?colors[v]:blue;g.fillRect(x-rr,y-rr,rr*2,rr*2);
  }
 }
 g.globalAlpha=1;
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
let rebuild=null,rebuildRAF=null;
function reticle(g,geo,alpha=1){
 if(alpha<=0)return;
 const {n,k}=s,[x,y]=stagePoint(geo,n,k);
 const lensWidth=lens.clientWidth,dx=Math.min(62,lensWidth>=310?lensWidth/7:lensWidth/5);
 const extent=Math.max(1,Math.floor((lensWidth/2-dx*.375)/dx));
 const rw=(extent*2+1)*geo.pitch,rh=3*geo.dy;
 g.globalAlpha=alpha;g.strokeStyle=accent;g.lineWidth=.9;g.strokeRect(x-rw/2,y-rh/2,rw,rh);
 g.beginPath();g.moveTo(x-10,y);g.lineTo(x-5,y);g.moveTo(x+5,y);g.lineTo(x+10,y);g.moveTo(x,y-10);g.lineTo(x,y-5);g.moveTo(x,y+5);g.lineTo(x,y+10);g.stroke();
 disk(g,x,y,2,accent,paper,.8);g.globalAlpha=1;
}
function overview(){
 if(bridge){drawBridge(bridge.ms);return}
 if(!stage.hidden){drawGrowth();return}
 const [g,w,h]=surface(field);if(!g)return;
 const geo=stageGeometry(w,h),{n,k,p}=s,motion=rebuild&&rebuildState(rebuild.ms);
 if(motion&&motion.collapse<1){
  const old=rebuild.old,bands=24;
  for(let i=0;i<bands;i++){
   const f=smooth(motion.collapse*1.55-i/bands*.55);
   if(f>=1)continue;
   const sy=i*old.height/bands,sh=old.height/bands,dy=i*h/bands;
   g.globalAlpha=(1-f)**1.4;
   for(const side of [-1,1]){
    const sx=side<0?0:old.width/2;
    g.drawImage(old,sx,sy,old.width/2,sh,(side<0?0:w/2)+side*f*f*w*.075,dy+f*f*h*.12+Math.sin(i*2.7)*f*4,w/2,h/bands);
   }
  }
  g.globalAlpha=1;
 }else{
  const front=motion?motion.front:256;
  paintPattern(g,geo,p,front,showOrigin);
  reticle(g,geo,motion?Math.max(smooth((front-n-1)/12),motion.marker):1);
 }
 drawStrip();
}
function drawStrip(){
 const {n,k,p}=s;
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
  g.strokeStyle='#d69965';g.lineWidth=2.4;g.beginPath();g.moveTo(x+(X-x)*.30,y+(Y-y)*.30);g.lineTo(X+(x-X)*.24,Y+(y-Y)*.24);g.stroke();

 }
 for(let j=-1;j<=1;j++)for(let i=-6;i<=6;i++){
  const row=n+j,col=k+i,x=X+(i-j/2)*dx,y=Y+j*dy;
  if(x<R||x>w-R)continue;
  const parent=j===-1&&(i===-1||i===0)&&n>0,current=j===0&&i===0;
  const v=a[row]?.[col];if(v==null&&!parent)continue;
  // Ink without enclosing worksheet-like rings. A short rule carries selection.
  if(v){g.fillStyle=colors[v];g.fillRect(x-R*.76,y-R*.76,R*1.52,R*1.52)}
  if(current||parent){g.strokeStyle=accent;g.lineWidth=current?2.2:1.3;g.beginPath();g.moveTo(x-R*.75,y-R*.94);g.lineTo(x+R*.75,y-R*.94);g.stroke()}
  if(showOrigin&&v===0&&origins(p)[row].born[col]){
   g.strokeStyle=blue;g.lineWidth=2.8;g.beginPath();
   g.moveTo(x-.36*R,y+.65*R);g.lineTo(x+.36*R,y+.65*R);g.stroke();
  }
  g.fillStyle=v?'white':v==null?'#87978d':ink;g.fillText(v??0,x,y+.5);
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
function stopRebuild(){
 if(!rebuild)return;
 cancelAnimationFrame(rebuildRAF);rebuildRAF=null;rebuild=null;
 document.body.dataset.rebuild='idle';
 delete document.body.dataset.rebuildFront;
}
function change(next,pulse=true){
 if(rebuild){stopRebuild();previous=null} s=next;paint(pulse);
}
function switchMod(p){
 if(p===s.p)return;
 if(reduced.matches){change(pick(s.n,s.k,p));return}
 const old=document.createElement('canvas');old.width=field.width;old.height=field.height;
 old.getContext('2d').drawImage(field,0,0);
 stopRebuild();stopPulse();
 rebuild={old,ms:0,start:performance.now()};
 s=pick(s.n,s.k,p);previous=null;paint(false);
 const tick=now=>{
  if(!rebuild)return;
  rebuild.ms=now-rebuild.start;
  const m=rebuildState(rebuild.ms);
  document.body.dataset.rebuild=m.collapse<1?'collapse':'grow';
  document.body.dataset.rebuildFront=String(m.front);
  if(m.complete){stopRebuild();overview();return}
  overview();rebuildRAF=requestAnimationFrame(tick);
 };
 document.body.dataset.rebuild='collapse';
 rebuildRAF=requestAnimationFrame(tick);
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
 else if(c===field)next=stagePick(stageGeometry(b.width,b.height),u,v,s.p);
 else{
  const dx=e.clientX-x,dy=e.clientY-y;
  if(Math.hypot(dx,dy)>8)drag.moved=true;
  next=drag.moved?localPoint(start,-dx/spacing.dx,-dy/spacing.dy):start;
 }
 if(s.n!==next.n||s.k!==next.k)change(next,false);
}
for(const c of [field,lens,strip]){
 c.onpointerdown=e=>{
  if(bridge||!stage.hidden||drag||!e.isPrimary||e.button!==0)return;
  if(rebuild){stopRebuild();overview()}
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
  if(bridge||!stage.hidden)return;
  if(e.key==='Escape'){finish(true);return}
  const {n,k,p}=s,targets={ArrowUp:[n-1,k],ArrowDown:[n+1,k],ArrowLeft:[n,k-1],ArrowRight:[n,k+1],Home:[n,0],End:[n,n]};
  if(!Object.hasOwn(targets,e.key))return;
  e.preventDefault();finish(false);change(pick(...targets[e.key],p));
 };
}
addEventListener('blur',()=>finish(true));
document.addEventListener('visibilitychange',()=>{if(document.hidden)finish(true)});
mods.forEach(b=>b.onclick=()=>{finish(false);switchMod(+b.dataset.p)});
$('home').onclick=()=>{finish(false);change(pick(128,64,2))};
for(const [id,off] of [['before',-1],['after',0],['below',1]])$(id).onclick=()=>{
 finish(false);const n=edge(s.p)+off;change(pick(n,Math.floor(n/2),s.p));
};
// A/B changes the ink only, even while dragging or during the pulse.
function switchInk(on){
 if(showOrigin===on)return;
 stopRebuild();showOrigin=on;
 $('old').setAttribute('aria-pressed',!on);
 $('fresh').setAttribute('aria-pressed',on);
 paint(false,true);
}
$('old').onclick=()=>switchInk(false);
$('fresh').onclick=()=>switchInk(true);
// A single canvas stays in the document through the entire experience.
let introRow=2,introCol=1,revealed=2,animId=null,bridge=null,bridgeRAF=null;
const growth=field,numbers=integerRows(7),stage=$('intro'),experiment=$('new');
const leadIntro=$('lead-intro'),leadResidue=$('lead-residue');
let introGeom;
function under(g,x,y,pitch,alpha=1){
 g.globalAlpha=alpha;g.strokeStyle=accent;g.lineWidth=1.6;g.beginPath();
 g.moveTo(x-Math.max(3,pitch*.20),y+Math.max(3,pitch*.27));
 g.lineTo(x+Math.max(3,pitch*.20),y+Math.max(3,pitch*.27));g.stroke();g.globalAlpha=1;
}
function drawGrowth(){
 if(bridge){drawBridge(bridge.ms);return}
 if(stage.hidden)return;
 const [g,w,h]=surface(field);if(!g)return;
 const geo=stageGeometry(w,h,7),{pitch}=geo;introGeom=geo;
 if(introRow>0){
  const [x,y]=stagePoint(geo,introRow,introCol);
  for(const k of [introCol-1,introCol])if(numbers[introRow-1][k]!==undefined){
   const [a,b]=stagePoint(geo,introRow-1,k);
   g.strokeStyle='#c87e55';g.lineWidth=1.5;g.beginPath();g.moveTo(a+(x-a)*.25,b+(y-b)*.25);g.lineTo(x+(a-x)*.25,y+(b-y)*.25);g.stroke();
  }
 }
 g.font='500 '+Math.round(pitch*.34)+'px system-ui';g.textAlign='center';g.textBaseline='middle';
 for(let n=0;n<=revealed;n++)for(let k=0;k<=n;k++){
  const [x,y]=stagePoint(geo,n,k),active=n===introRow&&k===introCol,parent=n===introRow-1&&(k===introCol-1||k===introCol);
  g.fillStyle=active?accent:parent?'#b45132':ink;g.fillText(numbers[n][k],x,y);
  if(active||parent)under(g,x,y,pitch,parent?.6:1);
 }
 const l=numbers[introRow-1]?.[introCol-1]??0,r=numbers[introRow-1]?.[introCol]??0;
 $('integer-sum').textContent=introRow?l+' ＋ '+r+' ＝ '+numbers[introRow][introCol]:'はじまりは 1';
}
function selectInteger(n,k){
 introRow=Math.max(0,Math.min(revealed,n));introCol=Math.max(0,Math.min(introRow,k));drawGrowth();
}
function grow(){
 clearInterval(animId);revealed=0;introRow=0;introCol=0;drawGrowth();
 if(reduced.matches){revealed=6;selectInteger(2,1);return}
 animId=setInterval(()=>{
  if(document.hidden||stage.hidden||bridge){clearInterval(animId);revealed=6;return}
  revealed++;selectInteger(revealed,Math.floor(revealed/2));
  if(revealed===6){clearInterval(animId);animId=null;selectInteger(2,1)}
 },1350);
}
growth.addEventListener('pointerdown',e=>{
 if(bridge||stage.hidden||!e.isPrimary||!introGeom)return;
 clearInterval(animId);revealed=6;
 const b=growth.getBoundingClientRect(),geo=introGeom;
 const n=Math.round((e.clientY-b.top-geo.top)/geo.dy),k=Math.round((e.clientX-b.left-geo.cx)/geo.pitch+n/2);
 selectInteger(n,k);
});
growth.addEventListener('keydown',e=>{
 const moves={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]};
 if(bridge||stage.hidden||!moves[e.key])return;e.preventDefault();clearInterval(animId);revealed=6;
 selectInteger(introRow+moves[e.key][0],introCol+moves[e.key][1]);
});
function panelMix(t){
 const a=smooth((t-.70)/.16),b=smooth((t-.84)/.16);
 stage.style.opacity=String(1-a);experiment.style.opacity=String(b);
 leadIntro.style.opacity=String(1-a);leadResidue.style.opacity=String(b);
}
function settle(residue){
 if(!residue&&bridge)revealed=bridge.introLimit;
 cancelAnimationFrame(bridgeRAF);bridgeRAF=null;bridge=null;
 stage.hidden=residue;experiment.hidden=!residue;stage.inert=residue;experiment.inert=!residue;
 panelMix(residue?1:0);
 leadIntro.setAttribute('aria-hidden',String(residue));leadResidue.setAttribute('aria-hidden',String(!residue));
 $('integers').setAttribute('aria-pressed',!residue);$('remainders').setAttribute('aria-pressed',residue);
 field.setAttribute('aria-label',residue?'256段の全景。指でなぞるか矢印キーで選びます':'パスカルの三角形。数を押すと親の足し算が見えます。矢印キーで移動');
 document.body.dataset.transition='idle';delete document.body.dataset.waveFront;
 if(residue){previous=null;paint(false)}else drawGrowth();
}
function drawBridge(ms){
 const [g,w,h]=surface(field);if(!g||!bridge)return;
 const state=transitionState(ms),geo=stageGeometry(w,h,state.depth),{pitch}=geo;
 const front=state.front,p=s.p,data=table(p),alpha=Math.max(0,Math.min(1,(pitch-8)/14));
 if(introRow>0&&front<3){
  const [x,y]=stagePoint(geo,introRow,introCol);g.globalAlpha=1-smooth(front/3);
  for(const k of [introCol-1,introCol])if(numbers[introRow-1][k]!==undefined){
   const [a,b]=stagePoint(geo,introRow-1,k);
   g.strokeStyle='#c87e55';g.lineWidth=1.5;g.beginPath();g.moveTo(a+(x-a)*.25,b+(y-b)*.25);g.lineTo(x+(a-x)*.25,y+(b-y)*.25);g.stroke();
  }
  g.globalAlpha=1;
 }
 paintPattern(g,geo,p,front,showOrigin);
 g.textAlign='center';g.textBaseline='middle';g.font='500 '+Math.max(8,Math.round(pitch*.34))+'px system-ui';
 if(alpha>0){
  // Keep each integer visible until its row is reached, then reveal its residue.
  for(let n=0;n<7;n++)for(let k=0;k<=n;k++){
   const [x,y]=stagePoint(geo,n,k),v=data[n][k],t=state.rows[n];
   if(n>bridge.introLimit&&t<.5)continue;
   if(t<.5){g.globalAlpha=alpha*(1-2*t);const active=n===introRow&&k===introCol,parent=n===introRow-1&&(k===introCol-1||k===introCol);g.fillStyle=active?accent:parent?'#b45132':ink;g.fillText(numbers[n][k],x,y);if(parent)under(g,x,y,pitch,.6*alpha*(1-2*t))}
   else{g.globalAlpha=alpha*(2*t-1);g.fillStyle=v?'white':ink;g.fillText(v,x,y)}
  }
  g.globalAlpha=1;
 }
 const [x,y]=stagePoint(geo,introRow,introCol),mark=smooth((state.t-.76)/.24);
 under(g,x,y,pitch,(1-mark)*Math.min(1,pitch/12));
 reticle(g,geo,mark);
 panelMix(state.t);
 document.body.dataset.transition='wave';document.body.dataset.waveFront=String(front);
 document.body.dataset.dyedRows=String(Math.floor(front));
}
function begin(direction){
 if(bridge){
  if(bridge.direction===direction)return;
  bridge.direction=direction;bridge.last=performance.now();
  $('integers').setAttribute('aria-pressed',direction<0);$('remainders').setAttribute('aria-pressed',direction>0);
  return;
 }
 if(direction>0&&stage.hidden||direction<0&&!stage.hidden)return;
 clearInterval(animId);stopPulse();stopRebuild();finish(false);
 const introLimit=direction>0?revealed:6;
 if(reduced.matches){if(direction>0)s=pick(introRow,introCol,s.p);else revealed=6;settle(direction>0);return}
 if(direction>0)s=pick(introRow,introCol,s.p);
 stage.hidden=false;experiment.hidden=false;stage.inert=true;experiment.inert=true;
 // Keep both side panels in their same grid slot during the crossfade.
 previous=null;bridge={ms:direction>0?0:TRANSITION_END,direction,introLimit,last:performance.now()};
 $('integers').setAttribute('aria-pressed',direction<0);$('remainders').setAttribute('aria-pressed',direction>0);
 paint(false);drawBridge(bridge.ms);
 const tick=now=>{
  if(!bridge)return;
  bridge.ms=Math.max(0,Math.min(TRANSITION_END,bridge.ms+bridge.direction*(now-bridge.last)));
  bridge.last=now;drawBridge(bridge.ms);
  if(bridge.ms===TRANSITION_END&&bridge.direction>0){settle(true);return}
  if(bridge.ms===0&&bridge.direction<0){settle(false);return}
  bridgeRAF=requestAnimationFrame(tick);
 };
 bridgeRAF=requestAnimationFrame(tick);
}
$('regrow').onclick=grow;$('enter').onclick=()=>begin(1);
$('integers').onclick=()=>begin(-1);$('remainders').onclick=()=>begin(1);
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(bridge)settle(bridge.direction>0);if(rebuild){stopRebuild();overview()}}});
const observer=new ResizeObserver(entries=>{
 for(const {target} of entries)geometry.delete(target);
 overview();if(!experiment.hidden){drawStrip();closeup(frame!=null?progress(performance.now()):1)}
});
observer.observe(field);observer.observe(lens);observer.observe(strip);
for(const el of document.querySelectorAll('canvas,button,.caption,.loc,.calc,.integer-sum,.follow')){
 el.addEventListener('dragstart',e=>e.preventDefault());
}
settle(false);grow();document.body.dataset.ready='true';

