'use strict'
const $=q=>document.querySelector(q), $$=q=>Array.from(document.querySelectorAll(q))
const cv=$('#board'),ctx=cv.getContext('2d'), tabs=$$('nav button'), panels=$$('section')
const gold='#f3c477',mint='#8ce6d3',white='#f6f6e9',dim='#b0d1c9'
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const titles=['どんな山が<br>できるだろう？','真ん中には、<br>なぜ集まる？','段を増やすと、<br>どんな形に？','山の形を決める<br>二つの数']
const mottos=['01　／　予想と実験','02　／　コインと道','03　／　二項分布','04　／　正規分布']
let W,H,D,mid,dx,dy,topY,gate,base,bh,pinR,ballR,mode=0,paused=reduced,clock=0
let bin=10,path=route(toBin(bin)),net=edges(bin),showNumbers=false
let bits=[1,0,1,0,0,1,1,0,1,0],coinTime=2.6
let showLine=true,growing=false,stepClock=0,showMachine=true,mu=0,sd=1
let pointer=null,coinDrag=null,dirty=true,stamp=0
const laws=Array.from({length:9},(_,i)=>distribution(4<<i))
const pegs=Array.from({length:10},(_,i)=>Array.from({length:i+1},(_,j)=>choose(i,j)))
function sprite(colors){
 const c=document.createElement('canvas');c.width=c.height=96
 const g=c.getContext('2d'),f=g.createRadialGradient(32,26,1,47,48,47)
 colors.forEach(([x,color])=>f.addColorStop(x,color))
 g.fillStyle=f;g.beginPath();g.arc(48,48,47,0,7);g.fill()
 return c
}
const brass=sprite([[0,'#fffad4'],[.24,'#ffe9a7'],[.44,'#efbd6a'],[.8,'#ae6626'],[.93,'#744120'],[1,'#fdce75']])
const pearl=sprite([[0,'white'],[.26,'#f4ffff'],[.55,'#bef0e7'],[.84,'#529e9d'],[.93,'#45827f'],[1,'#ddfffc']])
const sun=sprite([[0,'#fff'],[.3,'#fffadd'],[.73,'#fbc06c'],[1,'#ffc97a']])
function dot(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill()}
function gem(x,y,r,s=pearl){ctx.drawImage(s,x-r,y-r,2*r,2*r)}
function stroke(c,w=1){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()}
function line(x,y,u,v,c,w=1){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);stroke(c,w)}
function label(s,x,y,color=dim,size=13,align='center',family='sans-serif'){
 ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;ctx.font=size+'px '+family;ctx.fillText(s,x,y)
}
function resize(){
 W=cv.clientWidth;H=cv.clientHeight;D=Math.min(devicePixelRatio||1,2)
 cv.width=W*D;cv.height=H*D;ctx.setTransform(D,0,0,D,0,0);ctx.lineJoin=ctx.lineCap='round'
 mid=W*.5;dx=(W-8)/11;topY=.09*H;gate=.525*H;dy=(gate-topY)/10
 base=H-28;bh=base-gate;pinR=Math.min(dx*.12,dy*.21);ballR=pinR*1.6
 dirty=true;draw()
}
const node=(r,j)=>[mid+(j-r*.5)*dx,topY+r*dy]
const binX=k=>mid+(k-5)*dx
// The four studies share the same brass mouth, rails, baseline and jade columns.
function mouth(g,x,y,r){
 for(const side of [-1,1]){
  const u=x+side*r*1.36
  g.strokeStyle=gold;g.lineWidth=1.5;g.beginPath()
  g.moveTo(x+side*clamp(W*.047,15,34),3)
  g.quadraticCurveTo(u,y*.16,u,y*.54);g.stroke()
 }
}
function rails(g,x,pitch,n,lip,floor){
 const left=Math.max(3,x-pitch/2),right=Math.min(W-3,x+(n-.5)*pitch)
 const shade=g.createLinearGradient(0,lip,0,floor)
 shade.addColorStop(0,'#132e2e00');shade.addColorStop(1,'#02141380')
 g.fillStyle=shade;g.fillRect(left,lip,right-left,floor-lip)
 g.lineWidth=1;g.strokeStyle='#c0eae230'
 for(let j=0;j<=n;j++){
  const u=x+(j-.5)*pitch
  if(u<2||u>W-2)continue
  g.beginPath();g.moveTo(u,lip);g.lineTo(u,floor);g.stroke()
  g.fillStyle='#dfc58ea8';g.beginPath();g.arc(u,lip,clamp(pitch*.09,.7,1.6),0,7);g.fill()
 }
}
function sill(){line(4,base,W-4,base,'#d5cba8ad',1.1)}
function jade(y){
 const fill=ctx.createLinearGradient(0,y,0,base)
 fill.addColorStop(0,'#c1f5df');fill.addColorStop(.5,'#71c9b9');fill.addColorStop(1,'#328d8c')
 return fill
}
function column(x,pitch,h,fill,alpha=1){
 const w=pitch-Math.min(pitch*.19,4)
 if(h<=0)return
 ctx.globalAlpha=alpha;ctx.fillStyle=fill
 ctx.fillRect(x-w/2,base-h,w,h)
 ctx.globalAlpha=1
 line(x-w/2,base-h,x+w/2,base-h,white,1.12)
}
function boardBase(){
 rails(ctx,binX(0),dx,11,gate,base)
 mouth(ctx,mid,topY,ballR);sill()
}
function curveEdge(r,j,b){
 const [x,y]=node(r,j),[u,v]=node(r+1,j+b),offset=pinR+ballR
 ctx.moveTo(x,y-offset);ctx.quadraticCurveTo((x+u)/2,y-offset-dy*.29,u,v-offset)
}
function network(){
 for(const [r,j,b,w] of net){
   ctx.beginPath();curveEdge(r,j,b)
   stroke('rgba(250,194,100,'+(.24+.48*Math.sqrt(w))+')',1+pinR*.63*Math.sqrt(w))
 }
}
function pins(numbers=false){
 for(let r=0;r<10;r++)for(let j=0;j<=r;j++){
  const [x,y]=node(r,j)
  if(numbers){dot(x,y,Math.min(dx*.37,dy*.47),'#0d3938');label(pegs[r][j],x,y,gold,Math.min(15,dy*.68,dx*.4),'center','Georgia')}
  else{dot(x,y+1,pinR+1,'#021e1c');gem(x,y,pinR,brass)}
 }
}
function cases(){
 const fill=jade(gate)
 for(let k=0;k<11;k++){
  const x=binX(k),on=bin===k,h=choose(10,k)/252*(bh-9)
  if(on){ctx.fillStyle='#ffcf811a';ctx.fillRect(x-dx*.5,gate,dx,bh);line(x-dx*.49,base,x+dx*.49,base,gold,2.2)}
  if(showNumbers){
   column(x,dx,h,fill,on?1:.6)
   if(on)line(x-dx*.4,base-h,x+dx*.4,base-h,gold,2.5)
  }
  label(showNumbers?choose(10,k):k,x,base+15,on?gold:dim,Math.min(dx*.43,15),'center','Georgia')
 }
}
function pos(path,t){
 const off=pinR+ballR
 if(t<0)return [mid,topY-off+Math.max(-1,t)*topY*.55]
 if(t>=10)return [binX(path[10]),gate-off+(bh+off)*Math.min(1,(t-10)**2)]
 let i=Math.floor(t),s=t-i,[x,y]=node(i,path[i])
 return [x+(path[i+1]-path[i]-.5)*dx*s,y-off+dy*(s*s-.58*s*(1-s))]
}
function track(path,t){
 ctx.beginPath()
 for(let i=0;i<Math.min(10,Math.floor(t));i++)curveEdge(i,path[i],path[i+1]-path[i])
 if(t>=0&&t<10){
  const i=Math.floor(t),s=t-i,[x,y]=node(i,path[i])
  ctx.moveTo(x,y-pinR-ballR);ctx.quadraticCurveTo(x+(path[i+1]-path[i]-.5)*dx*s/2,y-pinR-ballR-dy*.29*s,...pos(path,t))
 }
 if(t>=10){ctx.moveTo(...pos(path,10));ctx.lineTo(binX(path[10]),Math.min(base-ballR,pos(path,t)[1]))}
 ctx.shadowBlur=8;ctx.shadowColor='#e99539';stroke(gold,2.4);ctx.shadowBlur=0
 const [x,y]=pos(path,t)
 ctx.shadowColor='#ffce6a';ctx.shadowBlur=13;gem(x,Math.min(base-ballR,y),ballR,sun);ctx.shadowBlur=0
}
function slots(){
 boardBase()
 if(showNumbers)network()
 pins(showNumbers)
 cases()
 if(!showNumbers)track(path,Math.min(11,coinTime*6.3-.4))
 else{
  const x=binX(bin)
  line(x,gate-pinR-ballR,x,base-choose(10,bin)/252*(bh-9),gold,1.8)
  gem(x,base-choose(10,bin)/252*(bh-9),ballR,sun)
 }
}
const axisX=z=>mid+z*W/10.8
let pegCache
function plot(){
 const normal=mode===3, m=normal?mu:0,s=normal?sd:1, law=normal?laws[4]:laws[+$('#depth').value],n=law.length-1
 const unit=W/10.8,step=s/Math.sqrt(n),cx=axisX(m),height=(base-gate-6)/.4
 const yOf=x=>base-height*phi(x,m,s)
 const board=!normal||showMachine
 if(board){
  const limit=base-height*.4/s-6,dh=(limit-topY)/n
  ctx.save();ctx.beginPath();ctx.rect(0,0,W,H);ctx.clip()
  // Show all pins within the viewing window, merging subpixel rows.
  let stride=Math.max(1,Math.ceil(3/dh))
  const key=[W,H,D,n,m,s].join('/')
  if(!pegCache||pegCache.key!==key){
  const img=document.createElement('canvas')
  img.width=cv.width;img.height=cv.height
  const g=img.getContext('2d');g.scale(D,D)
  const width=2*unit*step
  rails(g,cx-n*unit*step,width,n+1,limit,base)
  mouth(g,cx,topY,clamp(dh*.26,3,9))
  const a=clamp(Math.min(dh*.24,width*.14),.72,6.8)
  for(let row=0;row<n;row+=stride){
    // Alternate odd and even rows when the drawing cannot show every level.
    const r=Math.min(n-1,row+(stride%2===0?(row/stride)%2:0))
    const left=Math.max(0,Math.ceil((r-cx/(step*unit))/2))
    const right=Math.min(r,Math.floor((r+(W-cx)/(step*unit))/2))
    for(let j=left;j<=right;j++){
     const x=cx+(2*j-r)*unit*step,y=topY+row*dh
     g.drawImage(brass,x-a,y-a,a*2,a*2)
    }
  }
  pegCache={key,img}
  }
  ctx.drawImage(pegCache.img,0,0,W,H)

  {
   const t=(clock*.5)%1
   for(let j=0;j<6;j++){
    let f=(t+j/6)%1,level=Math.min(f/.8,.99999999)*n,i=Math.floor(level),frac=level-i
    const path=examples[normal?4:+$('#depth').value][j],z=(2*(path[i]+(path[i+1]-path[i])*frac)-level)*step
    const x=cx+z*unit
    const rad=clamp(1.45+dh*.17,1.75,5)
    const contact=base-law[path[n]]*height/(2*step)
    const y=topY+level*dh+Math.max(0,(f-.8)*5)**2*(contact-limit)
    gem(x,y-rad,rad)
   }
  }
  ctx.restore()
  const width=2*unit*step,fill=jade(limit)
  for(let j=0;j<=n;j++){
    const x=cx+(2*j-n)*step*unit,h=law[j]/(2*step)*height
    if(x<-width||x>W+width||h<.02)continue
    column(x,width,h,fill,.86)
   }
 }
 for(let i=-5;i<=5;i++){
  let x=axisX(i)
  line(x,base,x,base+5,'#a2cebfaa')
  label(i,x,base+15,dim,14,'center','Georgia')
 }
 sill()
 if(normal||showLine){
  ctx.beginPath();ctx.moveTo(0,base)
  for(let i=0;i<=W;i++)ctx.lineTo(i,yOf((i-mid)/unit))
  ctx.lineTo(W,base)
  if(!board){ctx.fillStyle=jade(yOf(m));ctx.globalAlpha=.57;ctx.fill();ctx.globalAlpha=1}
  stroke(white,2.25)
 }
 if(normal){
   for(let j=-1;j<=1;j++){
    let z=m+j*s,x=axisX(z),y=yOf(z)
    ctx.setLineDash([3,4]);line(x,base,x,y,j?mint:gold);ctx.setLineDash([])
    dot(x,y,10,j?'#99eddb39':'#ffd19155');gem(x,y,6,j?pearl:sun)
   }
   if(!board){
    label('平均',cx,Math.max(11,yOf(m)-23),gold,15)
    const y=yOf(m+s)+20
    line(cx,y,cx+s*unit,y,white)
    for(const u of [cx,cx+s*unit])line(u,y-4,u,y+4,white)
    label('広がり',cx+s*unit+10,yOf(m+s)-12,white,12,'left')
   }
 }
}
const examples=laws.map(l=>Array.from({length:6},()=>route(toss(l.length-1))))
function draw(){ctx.clearRect(0,0,W,H);if(!mode)fieldDraw();else if(mode===1)slots();else plot();dirty=false}
function status(){
 let lead, title=titles[mode]
 if(mode===1){
   const side=bin<5?'右':'左',few=Math.min(bin,10-bin)
   const why=few===0?'端へは10回とも同じ向き。真ん中の箱を押してみよう。':few===1?side+'へ跳ねるのは一度だけ。どの段でもいいから10通り。':few===5?'右5回、左5回。順番は自由。端の箱と比べよう。':'右'+bin+'回、左'+(10-bin)+'回。順番を変えても着く箱は同じ。'
   lead=showNumbers?'全1,024通りのうち、この箱へは'+choose(10,bin)+'通り。'+why:'10段の釘はコイン10枚と同じ。表は右、裏は左。1枚を裏返すと、着く箱はどう変わる？'
 }else if(mode===2){
   lead='横の目盛りは真ん中が0、左はマイナス、右はプラス。道の数でできる山と白い線を比べよう。'
 }else{
   lead=showMachine?'白い曲線に64段の山を重ねた。金の頂点を左右に、緑の肩を外へ引いてみよう。':'金の頂点を左右に動かすと中心が移る。緑の肩を外へ引くと、高さはどうなる？'
 }
 $('#lead').textContent=lead;$('h1').innerHTML=title;$('#eyebrow').textContent=mottos[mode]
 $('#reset').hidden=true
 $('#next').hidden=mode===3
 $('#next').textContent=['なぜこの形に？','段数を変える','正規分布に触れる'][mode]||''
 $('#pascal').setAttribute('aria-pressed',showNumbers);$('#pascal').textContent=showNumbers?'一粒に戻る':'道を数える'
 $('#line').setAttribute('aria-pressed',showLine)
 $('#machine').textContent=showMachine?'釘を隠す':'釘を戻す'
 $('#caption').textContent=mode===1?(showNumbers?'道の数':'右へ '+bin+' 回'):mode===2?'計算した山':mode===3?(showMachine?'64 段の山':'正規分布'):''
 $('#motion').setAttribute('aria-label',paused?'動かす':'一時停止')
 $('#motion').innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">'+(paused?'<path d="M6 3L21 12L6 21Z"/>':'<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>')+'</svg>'
 $('#motion').hidden=mode===3&&!showMachine||mode===1&&(showNumbers||coinTime>=2.1)
 if(mode===0)trialUI()
 else cv.setAttribute('aria-label',mode===1?'10段の盤。右に'+bin+'回の箱。左右キーで道を選ぶ。':mode===2?'標準化した二項分布。左右キーで段数を変更。':'正規分布。左右キーで平均、上下キーで幅を変更。')
 dirty=true
}
function inspect(k){bits=toBin(k);syncCoins(true)}
function syncCoins(instant){
 path=route(bits);bin=path[10];net=edges(bin);coinTime=instant||paused?2.2:0
 $$('#coins button').forEach((b,i)=>{b.firstChild.textContent=bits[i]?'表':'裏';b.classList.toggle('heads',!!bits[i]);b.setAttribute('aria-label',(i+1)+'枚目、'+b.textContent)})
 reveal();status()
}
function reveal(){
 $$('#coins button').forEach((b,i)=>b.classList.toggle('future',!showNumbers&&coinTime*6.3-.4<i))
}
function setMode(m){
 pointer=null;coinDrag=null;mode=m
 tabs.forEach((b,i)=>b.setAttribute('aria-current',i===m));panels.forEach((p,i)=>p.hidden=i!==m)
 if(m===1)syncCoins(true)
 stamp=performance.now()
 status();resize();if(mode===2)depth()
}
function depth(){
 let i=+$('#depth').value
 $('#n').textContent=(4<<i).toLocaleString('en-US')+' 段'
 if(i===8){showLine=true;growing=false}
 $('#depthNote').textContent=(4<<i)>Math.floor((gate-topY)/3)?'釘を間引いて表示。計算には全段を使用。':'4段から16段にすると、一歩の幅は半分。'
 $('#grow').textContent=growing?'止める':i===8?'4段に戻す':'段を増やす'
 $('#line').setAttribute('aria-pressed',showLine);dirty=true
}
function vars(){
 mu=+$('#mu').value;sd=+$('#sd').value
 $('#mv').textContent=mu.toFixed(2);$('#sv').textContent=sd.toFixed(2);dirty=true
}
document.addEventListener('visibilitychange',()=>{stamp=performance.now()})
function frame(now){
 const dt=Math.min(.10,Math.max(0,(now-stamp)/1000));stamp=now
 if(!document.hidden&&!$('dialog').open){
  if(!mode)advance(dt)
  else if(!paused){
   clock+=dt
   if(mode===1&&!showNumbers&&coinTime<2.1){
   coinTime+=dt;reveal();if(coinTime>=2.1)status();dirty=true
  }else if(mode===2||mode===3&&showMachine){
   if(mode===2&&growing&&(stepClock+=dt)>.87){stepClock=0;$('#depth').stepUp();depth()}
   dirty=true
  }
 }
 }
 if(dirty)draw()
 requestAnimationFrame(frame)
}
function pick(e){
 const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top
 return {x,y,k:clamp(Math.round((x-mid)/dx)+5,0,10)}
}
function move(e,first=false){
 if(!pointer||pointer.id!==e.pointerId)return
 const {x,y,k}=pick(e)
 if(!mode){interact(e,x,y,first);return}
 if(pointer.action==='select'){
  if(first||bin!==k)inspect(k)
 }else if(pointer.action==='mean'){
  $('#mu').value=(x-mid)*10.8/W;vars()
 }else if(pointer.action==='spread'){
  $('#sd').value=Math.abs((x-mid)*10.8/W-mu);vars()
 }else if(pointer.action==='depth'){
  $('#depth').value=Math.round(8*clamp(x/W,0,1));growing=false;depth()
 }
 draw()
}
cv.onpointerdown=e=>{
 if(pointer||!e.isPrimary||e.button!==0)return
 const {x,y}=pick(e)
 const action=mode<2?'select':mode===2?'depth':Math.abs(x-axisX(mu))<sd*W/21.6?'mean':'spread'
 pointer={id:e.pointerId,action,x,y}
 if(e.isTrusted)cv.setPointerCapture(e.pointerId)
 move(e,true)
}
cv.onpointermove=e=>move(e)
cv.onlostpointercapture=cv.onpointercancel=cv.onpointerup=e=>{if(e.pointerId===pointer?.id){if(!mode)endField(e);pointer=null}}
cv.onkeydown=e=>{
 if(!e.key.startsWith('Arrow'))return
 e.preventDefault()
 const x=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft'),y=Number(e.key==='ArrowUp')-Number(e.key==='ArrowDown')
 if(!mode){trialKey(x,y);return}
 if(mode===1){
  if(x)inspect(clamp(bin+x,0,10))
 }else if(mode===2){$('#depth').value=+$('#depth').value+x+y;growing=false;depth()}
 else{$('#mu').value=mu+x*.1;$('#sd').value=sd+y*.05;vars()}
 draw()
}
function flip(i,j=i){
 if(i===j)bits[i]=1-bits[i];else [bits[i],bits[j]]=[bits[j],bits[i]]
 syncCoins(true);draw()
}
for(let i=0;i<10;i++){
 let b=document.createElement('button');b.innerHTML='<span></span>';$('#coins').append(b)
 b.onpointerdown=e=>{if(!e.isPrimary||coinDrag)return;coinDrag={i,id:e.pointerId};b.setPointerCapture(e.pointerId);b.classList.add('selected')}
 const index=e=>{const r=$('#coins').getBoundingClientRect();return clamp(Math.floor(10*(e.clientX-r.left)/r.width),0,9)}
 b.onpointermove=e=>{if(coinDrag?.id===e.pointerId)$$('#coins button').forEach((a,j)=>a.classList.toggle('selected',j===i||j===index(e)))}
 b.onlostpointercapture=b.onpointercancel=()=>{coinDrag=null;$$('#coins button').forEach(a=>a.classList.remove('selected'))}
 b.onpointerup=e=>{if(coinDrag?.id===e.pointerId){flip(i,index(e));b.onpointercancel()}}
 b.onclick=e=>{if(!e.detail)flip(i)}
}
tabs.forEach((b,i)=>b.onclick=()=>setMode(i))
$('#motion').onclick=()=>{paused=!paused;if(mode===2&&paused){growing=false;depth()}status()}
$('#about').onclick=()=>$('dialog').showModal()
bindTrial()
$('#next').onclick=()=>setMode(mode+1)
$('#toss').onclick=()=>{bits=toss();showNumbers=false;paused=reduced;syncCoins(false)}
$('#pascal').onclick=()=>{showNumbers=!showNumbers;coinTime=2.2;reveal();status()}
$('#depth').oninput=()=>{growing=false;depth()}
$('#grow').onclick=()=>{
 if(+$('#depth').value===8){$('#depth').value=0;showLine=true}
 else if(growing)growing=false
 else{growing=!reduced;paused=reduced;stepClock=0;$('#depth').stepUp()}
 depth();status()
}
$('#line').onclick=()=>{showLine=!showLine;$('#line').setAttribute('aria-pressed',showLine);dirty=true}
$('#mu').oninput=$('#sd').oninput=vars
$('#machine').onclick=()=>{showMachine=!showMachine;status()}
$('#unit').onclick=()=>{$('#sd').value=1;$('#mu').value=0;vars()}
vars();depth();syncCoins(true);setMode(0)
new ResizeObserver(resize).observe(cv)
$('#fail').remove()
requestAnimationFrame(frame)
