'use strict'
let fast=0,trial=null,prior=null,stopped=false,theory=false,compare=true
let forecast=Array(BINS).fill(0),ratios=null,selected=null,probe=null
let sample=path32(),demoTime=1.4,retinaLayer=null
const lilac='#e0beff',endTime=timeAt(LIMIT)
const field=()=>rig(ROWS,mid,(W-8)/BINS,gate)
function baseLayer(f){
 paintBoard(f)
 if(retinaLayer?.key!==f.key){
  const bead=document.createElement('canvas')
  bead.width=bead.height=10
  bead.getContext('2d').drawImage(pearl,0,0,10,10)
  retinaLayer={key:f.key,fill:jade(f.lip),bead}
 }
}
function fraction(k){return ratios?ratios[k]:0}
function profile(f,height,colour,dashes=[],thick=1.55){
 ctx.beginPath()
 for(let k=0;k<BINS;k++){
  let x=f.x(k),y=f.floor-clamp(height(k),0,f.depth)
  if(!k)ctx.moveTo(x,y);else ctx.lineTo(x,y)
 }
 ctx.setLineDash(dashes);stroke('#032523be',thick+1.8);stroke(colour,thick);ctx.setLineDash([])
}
function slotLabel(f,k){
 let x=f.x(k)
 if(k===null){
  for(let j=0;j<BINS;j+=4)label(j,clamp(f.x(j),14,W-18),f.floor+15,dim,13,'center','Georgia,serif')
  return
 }
 const info=trial?'右 '+k+' 回   ·   '+trial.counts[k].toLocaleString('en-US')+' 粒':'左 '+(ROWS-k)+' 回   ·   右 '+k+' 回'
 label(info,clamp(x,76,W-76),f.floor+15,gold,13)
}
function stepPoint(f,path,i){
 return [f.cx+(path[i]-.5*i)*f.pitch,f.entry+i*f.step-f.off]
}
// A different rebound at every contact. All segments end on the chosen peg.
function hop(f,path,i,q,id){
 const [x,y]=stepPoint(f,path,i)
 const turn=path[i+1]-path[i]-.5
 const bounce=f.detail===1?.58:.65+.32*Math.sin(id*7.71+i*4.19+path[i])
 return [x+turn*q*f.pitch,y+f.step*(q*q-bounce*q*(1-q))]
}
function trace(f,path,u,id,alpha,full=false){
 ctx.save()
 ctx.globalAlpha=alpha
 ctx.beginPath()
 const start=full?0:Math.max(0,Math.floor(u)-6)
 ctx.moveTo(...stepPoint(f,path,start))
 for(let j=start;j<u&&j<f.n;j++){
  const q=Math.min(u-j,1),a=stepPoint(f,path,j),b=hop(f,path,j,q,id),m=hop(f,path,j,q*.5,id)
  ctx.quadraticCurveTo(m[0],2*m[1]-(a[1]+b[1])*.5,...b)
 }
 if(f.detail){ctx.shadowColor='#e99539';ctx.shadowBlur=8*f.detail}
 stroke(gold,f.detail?2.4:Math.max(1.25,f.r*.47));ctx.restore()
}
function moving(f,path,id,t,landing,solo){
 const u=clamp((t-.055)/.785,0,1)*f.n
 let x=f.cx,y
 const r=f.r*(solo?1:.83*clamp(Math.sqrt(48/(f.density||1)),.36,1))
 if(t<.055)y=2+(f.entry-f.off-2)*(t/.055)**1.5
 else if(u<f.n){
  const i=Math.floor(u),v=u-i,q=v+.2*Math.sin(id*1.7+i*2.89)*v*(1-v)
  ;[x,y]=hop(f,path,i,q,id)
 }else{
  x=f.x(path[f.n])
  const a=f.lip-f.off
  y=a+(landing-a)*clamp((t-.84)/.16,0,1)**2
 }
 if(solo){
  if(u>0)trace(f,path,u,id,f.detail?1:id<4?.95:.72,id<4&&f.n<=ROWS)
  if(u>=f.n)line(x,f.lip-f.off,x,y,gold,1.4+f.detail)
  lightBall(x,y,f)
 }else if(f.density>125)ctx.drawImage(f.bead,x-r,y-r,2*r,2*r)
 else gem(x,y,r)
}
function beforeTrial(f){
 const k=selected
 if(k!==null){
  ctx.fillStyle='#f7ca8025';ctx.fillRect(f.x(k-.5),f.lip,f.pitch,f.floor-f.lip)
  line(f.x(k-.5),f.floor,f.x(k+.5),f.floor,gold,2)
 }
 const t=Math.min(1,demoTime/2.4)
 moving(f,sample,1,t,f.floor-f.r,true)
 if(forecast.some(Boolean))profile(f,k=>forecast[k]*f.depth,gold,[],2)
 else{
  const y=(f.lip+f.floor)*.5
  ctx.setLineDash([2,5]);line(5,y,mid-85,y,'#bedfd955');line(mid+85,y,W-5,y,'#bedfd955');ctx.setLineDash([])
  ctx.fillStyle='#092e2ef5';ctx.beginPath();ctx.roundRect(mid-83,y-15,166,30,15);ctx.fill()
  label('なぞって山を描く',mid,y,gold,15)
 }
 slotLabel(f,k)
}
function inTrial(f){
 const {n,counts,time,paths}=trial
 const previous=compare&&prior&&prior.seen>=n&&n>0
 if(previous)prior.setCount(n)
 // One vertical scale throughout the board, also for the two optional curves.
 const cap=Math.max(7,f.depth/(f.pitch*.81),n*.172,...counts,previous?Math.max(...prior.counts):0)
 const pitchY=f.depth/cap,w=f.pitch*.84
 const discrete=clamp((pitchY-3.4)/.65,0,1)
 for(let k=0;k<BINS;k++){
  const count=counts[k]
  if(!count)continue
  const x=f.x(k)
  column(x,f.pitch,count*pitchY,retinaLayer.fill,1-discrete*.94,1-discrete)
 }
 // Draw comparisons between the column fill and its individual pearls.
 if(previous)profile(f,k=>prior.counts[k]*pitchY,lilac,[5,3],1.7)
 if(theory)profile(f,k=>law32[k]*n*pitchY,white,[1,4],2.15)
 if(ratios){
  const ghost=1-clamp(n/60,0,1)
  if(ghost>0){
   ctx.globalAlpha=.86*ghost
   profile(f,k=>forecast[k]*f.depth,gold,[5,4],1.6)
   ctx.globalAlpha=1
  }
  ctx.globalAlpha=1-ghost
  profile(f,k=>fraction(k)*n*pitchY,gold,[],1.9)
  for(let i=0;i<BINS;i++)if(fraction(i)*n>cap)label('▲',f.x(i),f.lip-6,gold,10)
  ctx.globalAlpha=1
 }
 if(discrete>0){
  ctx.globalAlpha=discrete
  const radius=Math.min(w*.49,pitchY*.505)
  for(let k=0;k<BINS;k++)for(let i=0;i<counts[k];i++)gem(f.x(k),f.floor-(i+.5)*pitchY,radius)
  ctx.globalAlpha=1
 }
 if(probe!==null||theory){
  const key=probe??16
  ctx.fillStyle='#ffe4a236';ctx.fillRect(f.x(key-.5),f.lip,f.pitch,f.floor-f.lip)
 }
 if(theory){
  const j=probe??16,avg=law32[j]*n
  label((j===16?'中央':'右'+j+'回')+'　実測 '+counts[j]+'粒　理論値 '+(avg>0&&avg<.01?'0.01粒未満':avg.toFixed(2)+'粒'),mid,f.floor+15,gold,14)
 }else slotLabel(f,probe)
 if(!reduced&&n!==LIMIT){
  const last=reached(time,startAt)
  if(n>0&&n<12){
   const fade=clamp(1-(time-timeAt(n))/.84,0,1)
   if(fade)trace(f,paths[n],ROWS,n,fade*.45,n<4)
  }
  f.density=last-n;f.bead=retinaLayer.bead
  ctx.globalAlpha=clamp(1-f.density/850,.54,1)
  for(let i=n+1;i<=last;i++){
   const p=paths[i],k=p[ROWS]
   const landing=Math.max(f.lip+1,f.floor-(counts[k]+.5)*pitchY)
   moving(f,p,i,(time-startAt(i))/flight(i),landing,i<=12)
  }
  ctx.globalAlpha=1
 }
}
function fieldDraw(){
 const f=field()
 baseLayer(f)
 if(trial)inTrial(f)
 else beforeTrial(f)
}

function trialUI(){
 const running=!!trial, finished=running&&trial.n===LIMIT
 $('#prediction').hidden=running
 $('#experiment').hidden=!running
 $('#motion').hidden=running
 $('#next').hidden=!finished
 $('#eyebrow').textContent=mottos[0]
 $('#reset').hidden=!running
 $('#caption').textContent=running?'実測 ・ 32段':selected===null?'練習の一粒':'選んだ道の例'
 $('h1').innerHTML=running?'一粒ずつ、<br>どんな山になる？':'どんな山が<br>できるだろう？'
 if(running){
  $('#more').textContent=finished?'同じ順で再生':stopped?'再開':'一時停止'
  $('#overlay').setAttribute('aria-pressed',theory)
  $('#previous').hidden=!prior
  $('#previous').setAttribute('aria-pressed',compare)
  $('#guessKey').hidden=!ratios
  metrics()
 }else{
  const k=selected,painted=forecast.some(Boolean)
  $('#clear').hidden=!painted&&k===null
  $('#guide').hidden=false
  $('#guide').textContent=painted?'金の線があなたの予想。結果と比べよう。':'箱をタップすると、そこへ着く道が見える。'
  writeLead(k===null?'釘に当たるたび、左か右かは半々。1万粒が落ちたら？　下の箱に予想を描いてみよう。':
   k===0||k===ROWS?'端に着く道は一本だけ。32回とも同じ向きに跳ねる。真ん中の箱はどうだろう？':
   k===16?'右へ16回、左へ16回。順番が違っても、真ん中に着く。端の箱には何通り？':
   '右へ'+k+'回、左へ'+(ROWS-k)+'回。この箱に着く道の一例です。順番を変えても、着く箱は同じ。')
  cv.setAttribute('aria-label','32段の盤。左右キーで箱を選び、上下キーで山を描く。'+(k===null?'':'右に'+k+'回の箱。'))
 }
 dirty=true
}
// Spread the early marks apart so each stop has a separate tap target.
const ten=timeAt(10),twenty=timeAt(20),tick10=endTime*.22
const warp=(t,a,b)=>t<=a?t*b/a:t<twenty?b+(t-a)*(twenty-b)/(twenty-a):t
const sliderTime=t=>warp(t,ten,tick10)
const ticks=Array.from(document.querySelectorAll('.ticks button'))
const joinedTrial=n=>compare&&prior&&prior.seen>=n
function observation(n){
 if(n===LIMIT&&ratios&&!theory){
  const guess=Math.round(100*ratios.slice(14,19).reduce((a,b)=>a+b,0))
  const actual=(trial.counts.slice(14,19).reduce((a,b)=>a+b,0)/100).toFixed(1)
  return '真ん中の5箱に、予想は'+guess+'％。実際は'+actual+'％。金の線と比べて、山の幅はどうだった？'
 }
 if(theory&&n===LIMIT)return '白い点線は32段の全ての道から計算した平均粒数。箱を押して、実際の粒数と比べよう。'
 if(theory)return '白い点線は32段の全ての道から計算した平均粒数。球を増やすと実測の山はどう変わる？'
 const joined=joinedTrial(n)
 if(fast&&n<LIMIT)return '一粒ずつの行き先はばらばら。山の輪郭は、どう変わっていく？'
 if(n<4)return '釘を通るたび、左右は半々。次の一粒も同じ箱に入るかな？　数字を押すとその粒数で止まる。'
 if(joined&&n===LIMIT){
  prior.setCount(n)
  const peak=a=>a.indexOf(Math.max(...a))
  return '前回の頂上は右'+peak(prior.counts)+'回、今回は右'+peak(trial.counts)+'回の箱。20粒に戻すと、二つの山はどれくらい違う？'
 }
 if(joined)return n<100?'紫の破線は前回の同じ粒数。どの箱がいちばん違う？':'紫の破線は前回の同じ粒数。20粒と1万粒を押して、二つの山の違いを見比べよう。'
 if(n===20&&stopped)return '20粒で、球の入った箱は'+trial.counts.filter(Boolean).length+'個。次は「10,000」を押すと、この続きが見える。'
 if(n<40)return '同じ箱に続けて入った？　空いた箱はある？　20粒で止めるには下の「20」を押そう。'
 if(n<1000)return '山のいちばん高いところはどの箱？　箱を押すと粒数が分かる。「理論値」で全ての道から求めた山と比べよう。'
 if(n===LIMIT){
 return '20粒の山と、1万粒の山。どちらがでこぼこ？　「20」に戻って見比べよう。'
 }
 return '一粒ずつの行き先はまだ読めない。最初の20粒の山と、今の山はどこが違う？'
}
function metrics(){
 const n=trial.n
 const count=n.toLocaleString('en-US')+' 粒'
 const lead=observation(n)
 writeLead(lead)
 for(const b of ticks)b.classList.toggle('here',+b.dataset.n===n)
 $('#total').textContent=n?count:'落下中'
 $('#time').value=Math.ceil(sliderTime(trial.time)*1000000)
 $('#time').setAttribute('aria-valuetext',count)
 $('#previous').disabled=!!prior&&n>prior.seen
 $('#previous').textContent=prior&&n>prior.seen?'前回分終了':'前回'
 cv.setAttribute('aria-label','落ちた球 '+count+'。左右キーで各箱の粒数を確認。'+(probe===null?'':'右に'+probe+'回の箱に'+trial.counts[probe]+'粒。'))
}
function startTrial(){
 if(trial?.seen)prior=trial
 fast=0;trial=new Trial()
 theory=false;compare=true;probe=null
 const sum=forecast.reduce((a,b)=>a+b,0)
 ratios=sum?forecast.map(y=>y/sum):null
 stopped=false;stamp=performance.now()
 trial.seek(0)
 trialUI();draw()
}
function resetTrial(){
 if(trial?.seen)prior=trial
 fast=0;trial=null;probe=selected=null
 sample=path32();demoTime=reduced?2.4:1.4
 paused=reduced;status();draw()
}
function seekTrial(t,stop=true){
 if(!trial)return
 if(stop)fast=0
 const n=trial.n,wasStopped=stopped
 trial.seek(t)
 if(trial.n===LIMIT)fast=0
 stopped=stop||trial.n===LIMIT
 if(wasStopped!==stopped||(n===LIMIT)!==(trial.n===LIMIT))trialUI()
 else if(n!==trial.n)metrics()
 else $('#time').value=Math.ceil(sliderTime(trial.time)*1000000)
 dirty=true
}
function advance(dt){
 if(!trial){
  if(paused)return
  demoTime+=dt
  if(demoTime>3.02){
   demoTime=0;sample=selected===null?path32():pathTo(selected)
  }
  dirty=true
 }else if(!stopped)seekTrial(trial.time+dt*(fast||1),false)
}
function showPath(k){
 selected=k;sample=pathTo(k)
 demoTime=paused?2.4:0;trialUI()
}
function pickBin(x){return clamp(Math.floor((x-4)/field().pitch),0,ROWS)}
function interact(e,x,y,first){
 const f=field(),k=pickBin(x),h=clamp((f.floor-y)/f.depth,0,1)
 if(trial){probe=k;metrics();draw();return}
 if(first){
  Object.assign(pointer,{x,y,k,h,sketch:y>f.lip-5&&y<f.floor-3,paint:false})
  if(!pointer.sketch)showPath(k)
 }else if(pointer.sketch){
  if(!pointer.paint&&Math.hypot(pointer.x-x,pointer.y-y)<4)return
  pointer.paint=true
  const a=pointer.k
  for(let j=Math.min(k,a);j<=Math.max(k,a);j++)
   forecast[j]=k===a?h:pointer.h+(h-pointer.h)*(j-a)/(k-a)
  pointer.k=k;pointer.h=h
 }else if(selected!==k)showPath(k)
 draw()
}
function endField(e){
 if(e.type==='pointerup'&&!trial&&pointer.sketch&&!pointer.paint)showPath(pointer.k)
 if(!trial)trialUI()
 draw()
}
function trialKey(x,y){
 if(trial){
  if(x){probe=clamp((probe??16)+x,0,ROWS);metrics()}
  if(y)seekTrial(timeAt(clamp(trial.n+y,0,LIMIT)))
 }else{
  if(x||selected===null)showPath(clamp((selected??16)+x,0,ROWS))
  if(y){forecast[selected]=clamp(forecast[selected]+.05*y,0,1);trialUI()}
 }
 draw()
}
function bindTrial(){
 for(const b of ticks){
  const n=+b.dataset.n
  b.style.left=(sliderTime(timeAt(n))/endTime*100)+'%'
  b.onclick=()=>{
   if(n===LIMIT&&!reduced&&trial.seen<LIMIT&&trial.n<9500){
    fast=Math.max(1,(endTime-trial.time)/2.75);stopped=false;stamp=performance.now();trialUI()
   }else seekTrial(timeAt(n))
   draw()
  }
 }
 $('#time').max=Math.ceil(endTime*1000000)
 $('#time').oninput=e=>{
  seekTrial(warp(+e.target.value/1000000,tick10,ten));draw()
 }
 $('#time').onkeydown=e=>{
  if(!e.key.startsWith('Arrow'))return
  e.preventDefault()
  const next=trial.n+(['ArrowRight','ArrowUp'].includes(e.key)?1:-1)
  seekTrial(timeAt(clamp(next,0,LIMIT)));draw()
 }
 $('#drop').onclick=startTrial
 $('#more').onclick=()=>{
  fast=0;stamp=performance.now()
  if(trial.n===LIMIT)seekTrial(0,false)
  else{stopped=!stopped;trialUI()}
 }
 $('#repeat').onclick=startTrial
 $('#clear').onclick=()=>{forecast.fill(0);selected=null;sample=path32();demoTime=paused?2.4:1.4;trialUI()}
 $('#reset').onclick=resetTrial
 $('#previous').onclick=()=>{compare=!compare;trialUI()}
 $('#overlay').onclick=()=>{theory=!theory;if(theory&&probe===null)probe=16;trialUI()}
}
