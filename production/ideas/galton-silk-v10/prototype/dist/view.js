'use strict'
const $=q=>document.querySelector(q), $$=q=>Array.from(document.querySelectorAll(q))
const cv=$('#board'),ctx=cv.getContext('2d'), tabs=$$('nav button'), panels=$$('section')
const gold='#f3c477',mint='#8ce6d3',white='#f6f6e9',dim='#b0d1c9'
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const titles=['どんな山が<br>できるだろう？','真ん中には、<br>なぜ集まる？','段を増やすと、<br>どんな形に？','山の形を決める<br>二つの数']
let figures=false,barSelected=false
$('#figures').onclick=()=>{
 figures=!figures
 document.body.classList.toggle('figures',figures)
 $('#figures').setAttribute('aria-pressed',figures)
 status();if(mode===1&&showNumbers)countStep();if(mode===2)depth(true)
 draw()
}
let W,H,D,mid,dx,dy,topY,gate,base,bh,pinR,ballR,mode=0,paused=reduced,clock=0
let bin=5,path=route(toBin(bin)),net=edges(bin),showNumbers=false
let bits=[1,0,1,0,0,1,1,0,1,0],coinTime=2.6
let showLine=false,growing=false,stepClock=0,showMachine=true,mu=0,sd=1
let pointer=null,coinDrag=null,dirty=true,stamp=0
const depths=[4,8,10,16,32,64,128,256,512,1024],laws=depths.map(distribution)
let transition=1,example,origin=0,inspectBar=null,carry=depths.indexOf(64)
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
function label(s,x,y,color=dim,size=13,align='center',family='"Hiragino Sans","Noto Sans CJK JP",sans-serif'){
 ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;ctx.font=size+'px '+family;ctx.fillText(s,x,y)
}
function resize(){
 W=cv.clientWidth;H=cv.clientHeight;D=Math.min(devicePixelRatio||1,2)
 cv.width=W*D;cv.height=H*D;ctx.setTransform(D,0,0,D,0,0);ctx.lineJoin=ctx.lineCap='round'
 mid=W*.5;dx=(W-8)/11;topY=.09*H;gate=.525*H;dy=(gate-topY)/10
 base=H-(mode===2?52:28);bh=base-gate;pinR=Math.min(dx*.12,dy*.21);ballR=pinR*1.6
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
function column(x,pitch,h,fill,alpha=1,rim=1,gap=1){
 const w=pitch-gap*Math.min(pitch*.19,4)
 if(h<=0)return
 ctx.globalAlpha=alpha;ctx.fillStyle=fill
 ctx.fillRect(x-w/2,base-h,w,h)
 ctx.globalAlpha=rim
 if(rim>0)line(x-w/2,base-h,x+w/2,base-h,white,1.12)
 ctx.globalAlpha=1
}
// Keep the original 10-row and 32-row studies as the two size references.
// Cropping, rescaling the horizontal axis and thinning the pins must never
// rescale the balls or their highlights independently of the whole board.
function openingStyle(){
 const pitch=(W-8)/BINS,step=(gate-topY)/ROWS
 return {pin:Math.max(1.02,Math.min(step*.244,pitch*.144)),r:Math.min(pitch*.325,step*.69)}
}
function rig(n,cx,pitch,lip,dense=pitch){
 const step=Math.max(1,lip-topY)/n
 const spacing=n>=256?8:4
 const stride=n<=ROWS&&lip===gate?1:Math.max(1,Math.ceil(Math.max(spacing,(gate-topY)/32-.001)/step))
 // Odd horizontal strides put a retained pin at the centre on even rows
 // and a retained gap there on odd rows. Every visible pin is a real pin.
 const skip=2*Math.floor(Math.max(9,(W-8)/33)/(2*dense))+1
 const opening=openingStyle(),detail=clamp((ROWS-n)/(ROWS-10),0,1)
 const pin=opening.pin+(pinR-opening.pin)*detail
 const r=opening.r+(ballR-opening.r)*detail
 const off=opening.r*1.15+(pinR+ballR-opening.r*1.15)*detail
 return {n,cx,pitch,lip,step,pin,r,stride,skip,detail,off,entry:topY,floor:base,depth:base-lip-3,
  key:[W,H,D,n,cx,pitch,lip,skip].join('/'),x:k=>cx+(k-n/2)*pitch}
}
function lightBall(x,y,f){
 ctx.shadowColor=f.detail?'#ffce6a':gold;ctx.shadowBlur=9+4*f.detail
 gem(x,y,f.r,sun);ctx.shadowBlur=0
}
function brassPin(g,x,y,pin,detail){
 if(detail){
  g.globalAlpha=detail;g.fillStyle='#021e1c'
  g.beginPath();g.arc(x,y+1,pin+1,0,7);g.fill();g.globalAlpha=1
 }
 g.drawImage(brass,x-pin,y-pin,2*pin,2*pin)
}
const stills=[]
function paintBoard(f,slot=0){
 let still=stills[slot]
 if(still?.key!==f.key){
  const {n,cx,pitch,lip,entry,step,pin,r,stride,skip}=f
  const img=still?.img||document.createElement('canvas')
  if(img.width!==cv.width||img.height!==cv.height){img.width=cv.width;img.height=cv.height}
  const g=img.getContext('2d')
  g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H)
  g.globalAlpha=n>32?.27:1
  if(n<256)rails(g,f.x(0),pitch,n+1,lip,base)
  g.globalAlpha=1
  mouth(g,cx,entry,r)
  // Preserve alternating rows and the actual peg positions in the visible crop.
  for(let row=0;row<n;row+=stride){
   const i=row+(stride%2===0?(row/stride)%2:0)
   if(i>=n)break
   const left=Math.max(0,Math.ceil(i/2-cx/pitch))
   const right=Math.min(i,Math.floor(i/2+(W-cx)/pitch))
   const anchor=(i+(i%2)*skip)/2
   const first=anchor+Math.ceil((left-anchor)/skip)*skip
   for(let j=first;j<=right;j+=skip){
    const x=cx+(j-i*.5)*pitch,y=entry+i*step
    brassPin(g,x,y,pin,f.detail)
   }
  }
  still=stills[slot]={key:f.key,img}
 }
 ctx.save()
 if(mode>=2){
  const fade=clamp(Math.log2(f.n/32)/4,0,1)
  ctx.globalAlpha*=(mode===3?.46:1)*(1-.73*fade)
 }
 ctx.drawImage(still.img,0,0,W,H);ctx.restore();sill()
}
function boardBase(){
 rails(ctx,binX(0),dx,11,gate,base)
 mouth(ctx,mid,topY,ballR);sill()
}
function curveEdge(r,j,b){
 const [x,y]=node(r,j),[u,v]=node(r+1,j+b),offset=pinR+ballR
 ctx.moveTo(x,y-offset);ctx.quadraticCurveTo((x+u)/2,y-offset-dy*.29,u,v-offset)
}
let cascade=10,countAll=false
const ease=t=>t*t*(3-2*t)
const pathways=(r,j)=>j<0||j>r?0:choose(r,j)
function countStep(){
 const row=Math.min(10,Math.floor(cascade)+1),j=path[row]
 const a=pathways(row-1,j-1),b=pathways(row-1,j)
 const eq=a&&b?a+' ＋ '+b+' ＝ '+(a+b):'端の道は1通り'
 const word=(figures?row+'段目　':'')+eq
 if($('#sum').textContent!==word)$('#sum').textContent=word
}
function beginCount(replay=false){
 countAll=replay
 cascade=paused||reduced?10:replay?0:9
 countStep();dirty=true
}
function network(){
 for(const [r,j,b,w] of net){
   if(r>cascade)continue
   ctx.beginPath();curveEdge(r,j,b)
   stroke('rgba(250,194,100,'+(.24+.48*Math.sqrt(w))+')',1+pinR*.63*Math.sqrt(w))
 }
}
function joinPaths(){
 const r=Math.min(9,Math.floor(cascade)),j=path[r+1],t=ease(clamp((cascade-r-.12)/.75,0,1))
 for(let b=0;b<2;b++){
  const k=j-b
  if(!pathways(r,k))continue
  const [x,y]=node(r,k),[u,v]=node(r+1,j)
  const end=r===9?base-choose(10,j)/252*(bh-9):v
  const size=Math.min(16,Math.max(11,dy*.77),dx*.44)
  const rx=Math.min(dx*.465,Math.max(size*.72,size*String(pegs[r][k]).length*.34))
  ctx.beginPath();ctx.roundRect(x-rx,y-size*.62,2*rx,size*1.24,size*.5)
  ctx.fillStyle='#ffe4a2';ctx.fill()
  label(pegs[r][k],x,y,'#132c2a',size,'center','Georgia')
  if(t>0&&t<1){
   const a=x+(u-x)*t, h=y+(end-y)*t
   line(x+(u-x)*t*.5,y+(end-y)*t*.5,a,h,gold,1.7)
   lightBall(a,h,{r:ballR*.7,detail:1})
  }
 }
}
function pins(numbers=false){
 for(let r=0;r<10;r++)for(let j=0;j<=r;j++){
  const [x,y]=node(r,j)
  if(numbers&&r<=cascade){dot(x,y,Math.min(dx*.37,dy*.47),'#0d3938');label(pegs[r][j],x,y,gold,Math.min(15,Math.max(10,dy*.72),dx*.414),'center','Georgia')}
  else brassPin(ctx,x,y,pinR,1)
 }
}
function cases(){
 const fill=jade(gate)
 for(let k=0;k<11;k++){
  const x=binX(k),on=(showNumbers||landed())&&bin===k,h=choose(10,k)/252*(bh-9)
  if(on){ctx.fillStyle='#ffcf811a';ctx.fillRect(x-dx*.5,gate,dx,bh);line(x-dx*.49,base,x+dx*.49,base,gold,2.2)}
  if(showNumbers){
   const rise=countAll?ease(clamp(cascade-9,0,1)):1
   column(x,dx,h*rise,fill,on?1:.6)
   if(on&&cascade===10)line(x-dx*.4,base-h,x+dx*.4,base-h,gold,2.5)
  }
  if(figures||showNumbers)label(showNumbers?(cascade===10||!countAll?choose(10,k):""):k,x,base+15,on?gold:dim,Math.min(dx*.43,15),'center','Georgia')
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
 if(!showNumbers){
  if(oldPath){
   ctx.save();ctx.setLineDash([3,5]);ctx.beginPath()
   for(let i=0;i<10;i++)curveEdge(i,oldPath[i],oldPath[i+1]-oldPath[i])
   stroke('#def7ed99',1.5);ctx.restore()
  }
  track(path,Math.min(11,coinTime*6.3-.4))
 }
 else{
  joinPaths()
  if(cascade<10)return
  const x=binX(bin)
  line(x,gate-pinR-ballR,x,base-choose(10,bin)/252*(bh-9),gold,1.8)
  gem(x,base-choose(10,bin)/252*(bh-9),ballR,sun)
 }
}
let dissolve=0,area=null,geometry=null,drops=null
let oldPath=null,feedback='',targetZ=0,depthN=10,previousBar=2,lineFade=0
const landed=()=>coinTime*6.3-.4>=11
const anchorBox=n=>clamp(Math.round((targetZ*Math.sqrt(n)+n)/2),0,n)
function clearCoin(){
 coinDrag=null
 for(const b of $$('#coins button')){
  b.classList.remove('dragging','selected');b.firstChild.style.transform=''
 }
}
let visited=false
let matchRows=false,pairTween=1,prevN=4
const n2=()=>depths[+$('#depth').value]
const axisX=z=>mid+z*W/10.8
const displayP=p=>p>0&&p<.00005?'0.01%未満':p<1&&p>.99995?'99.99%超':(100*p).toFixed(2)+'%'
const endpoints=()=>area??[mu-sd,mu+sd]
const fixed=x=>(Math.abs(x)<.005?0:x).toFixed(2)
function readArea(){
 const [l,r]=endpoints()
 const n=depths[carry],k=anchorBox(n),p=laws[carry][k]
 $('#mass').textContent=showMachine?'金の枠の面積　'+displayP(p):
  fixed(l)+' 〜 '+fixed(r)+'　'+displayP(intervalMass(l,r,mu,sd))
 const landedAll=drops&&drops.t>=DONE
 $('#share').textContent=showMachine?'':(area?'':landedAll?'':'両肩の間　')+(landedAll?'面積 ':'')+'約'+Math.round(100*intervalMass(l,r,mu,sd))+'％'+(landedAll?'　球 '+caught(l,r)+'粒':'')
 $('#center').hidden=showMachine||(!area&&!figures)
 $('#measure').style.visibility=showMachine&&!figures?'hidden':''
 $('#center').disabled=!area
}
function machine(on){
 showMachine=on;drops=null
 if(reduced||paused)dissolve=on?0:1
 status()
}
// 100 draws from the normal law, kept in standard units: moving the mountain
// carries the same balls along. One ball covers 1/100 of the area, so the pile
// is a histogram on the scale of the curve. Columns start at the painted edge.
const DROPS=100,FALL=.75,GAP=.022,DONE=FALL+GAP*DROPS
const gauss=()=>Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(2*Math.PI*Math.random())
const caught=(l,r)=>drops.z.filter(z=>mu+sd*z>=l&&mu+sd*z<=r).length
function release(){
 drops={z:Array.from({length:DROPS},gauss),t:paused||reduced?DONE:0}
 readArea();ending();dirty=true
}
function pile(l,r,unit,height,lift,alpha){
 const even=Math.sqrt(height/unit/DROPS),span=r-l
 const w=span<even*.5?even:span/Math.max(1,Math.round(span/even)),h=1/DROPS/w
 const radius=Math.min(w*unit,h*height)*.48,tops=new Map()
 ctx.save()
 for(let i=0;i<DROPS;i++){
  const t=(drops.t-i*GAP)/FALL
  if(t<=0)break
  const x=mu+sd*drops.z[i],c=Math.floor((x-l)/w),level=tops.get(c)||0
  tops.set(c,level+1)
  const y=base-(level+.5)*h*height,from=lift+radius+2,u=Math.min(1,t)**2
  const inside=x>=l&&x<=r
  ctx.globalAlpha=alpha*(inside?1:.5)*clamp(t*5,0,1)
  gem(mid+(l+(c+.5)*w)*unit,from+(y-from)*u,radius,inside?sun:pearl)
 }
 ctx.restore()
}
function paleJade(y){
 const fill=ctx.createLinearGradient(0,y,0,base)
 fill.addColorStop(0,'#71c9b980');fill.addColorStop(1,'#328d8c38')
 return fill
}
// The mint arrow is one standard deviation. The short posts mark the width
// every mountain is brought back to, so the arrow visibly overshoots them.
function spreadMark(unit,length,alpha=1){
 const y=base+37
 ctx.save();ctx.globalAlpha=alpha
 for(const side of [-1,1]){
  line(mid+side*unit,y-7,mid+side*unit,y+7,'#f6f6e9a8',1.2)
  const tip=mid+side*length
  line(mid,y,tip,y,mint,1.8)
  line(tip-side*5,y-4,tip,y,mint,1.8);line(tip-side*5,y+4,tip,y,mint,1.8)
 }
 label('広がり',Math.max(mid+unit,mid+length)+12,y,mint,13,'left')
 ctx.restore()
}
// Compare n rows with the previous board in two honest steps.
// 1. Same box width: more rows, so the mountain spreads and sinks.
// 2. Narrow the boxes and raise them by the same factor: every area is kept.
// Going back to fewer rows runs the same film backwards.
function regrow(n,unit,height){
 const few=Math.min(n,prevN),many=Math.max(n,prevN),q=n>prevN?pairTween:1-pairTween
 const a=ease(clamp(q/.4,0,1)),b=ease(clamp((q-.55)/.45,0,1))
 const wide=2*unit/Math.sqrt(few),slim=2*unit/Math.sqrt(many),pitch=wide+(slim-wide)*b
 const limit=base-height*.4-6
 if(a<1){ctx.globalAlpha=1-a;paintBoard(rig(few,mid,wide,limit),1)}
 if(a>0){ctx.globalAlpha=a;paintBoard(rig(many,mid,pitch,limit,slim),0)}
 ctx.globalAlpha=1;sill()
 const from=laws[depths.indexOf(few)],to=laws[depths.indexOf(many)],fill=paleJade(limit)
 const share=i=>(Math.abs(i)<=few/2?from[i+few/2]:0)*(1-a)+to[i+many/2]*a
 const tall=i=>share(i)*height*unit/pitch
 const reach=Math.min(many/2,Math.ceil(W/2/pitch)+1)
 for(let i=-reach;i<=reach;i++){
  const h=tall(i)
  if(h<.02)continue
  column(mid+i*pitch,pitch,h,fill,.8,.56,0)
  if(pitch>3)line(mid+(i-.5)*pitch,base-h,mid+(i-.5)*pitch,base,'rgba(2,42,42,.44)',1)
 }
 const before=previousBar-prevN/2,after=(inspectBar??n/2)-n/2
 const k=n>prevN?before+(after-before)*b:after+(before-after)*b
 const h=tall(clamp(Math.round(k),-many/2,many/2))
 ctx.strokeStyle=gold;ctx.lineWidth=1.6
 ctx.strokeRect(mid+(k-.5)*pitch,base-Math.max(2,h),pitch,Math.max(2,h))
 spreadMark(unit,pitch*(Math.sqrt(few)*(1-a)+Math.sqrt(many)*a)/2)
}
function plot(){
 const normal=mode===3,m=normal?mu:0,s=normal?sd:1,law=normal?laws[carry]:laws[+$('#depth').value],n=law.length-1
 const mix=normal?ease(dissolve):0
 const unit=W/(10.8+3.6*mix),step=s/Math.sqrt(n),cx=mid+m*unit,height=(base-gate-6)/.4*(normal?(.84+.16*mix):1)
 const lift=mix*Math.max(0,base-height*phi(m,m,s)*.5-H*.51)
 const morph=normal||n!==10?0:1-ease(transition)
 const yOf=x=>base-height*phi(x,m,s)
 const X=z=>mid+unit*z
 const width=2*unit*step*(1-morph)+dx*morph
 const top=j=>law[j]/(2*step)*height*(1-morph)+morph*(bh-9)*law[j]/law[n/2]
 const peak=yOf(m)
 ctx.save()
 ctx.translate(0,-lift)
 if(normal){
  geometry={unit,cx,y:peak-lift,sy:yOf(m+s)-lift,floor:base-lift}
  if(mix>0){
   const b=cv.getBoundingClientRect(),style=document.body.style
   style.setProperty('--gx',b.x+cx+'px')
   style.setProperty('--gy',b.y+geometry.y+'px')
  }
 }
 const moving2=!normal&&pairTween<1
 if(moving2)regrow(n,unit,height)
 if(mix<1&&!moving2){
  const limit=base-Math.max(height*.4/s,top(n/2))-(normal?38:6)
  const f=rig(n,cx,width,limit)
  if(mix===0)paintBoard(f)
  else{
   // Fade the frame in place instead of rebuilding all its pins as it recedes.
   ctx.globalAlpha=1-mix
   ctx.save()
   ctx.translate(mid,0);ctx.scale(unit/(W/10.8),1);ctx.translate(-mid,0)
   paintBoard(rig(n,axisX(m),2*W/10.8*step,limit))
   ctx.restore()
   ctx.globalAlpha=1
  }
  const fill=paleJade(limit)
  for(let j=0;j<=n;j++){
   const x=f.x(j),h=top(j)
   if(x<-width||x>W+width||h<.02)continue
   const on=(normal?anchorBox(n):inspectBar??n/2)===j
   const dark=normal?.48:.8
   const opacity=(on?1:dark)*(1-mix)
   column(x,width,h,fill,opacity,opacity*.7,0)
   if(width>3&&n<256)line(x-width/2,base-h,x-width/2,base,'rgba(2,42,42,'+opacity*.55+')',1)
  }
  {
   const k=normal?anchorBox(n):inspectBar??n/2,x=f.x(k),h=top(k)
   const prev=2*unit/Math.sqrt(prevN)
   const prevH=height*laws[depths.indexOf(prevN)][previousBar]*Math.sqrt(prevN)/2
   if(matchRows){
    ctx.setLineDash([4,4]);ctx.strokeStyle='#ffedbed4';ctx.lineWidth=1.2
    ctx.strokeRect(x-prev/2,base-prevH,prev,prevH);ctx.setLineDash([])
   }
   ctx.globalAlpha=1-mix
   ctx.strokeStyle=gold;ctx.lineWidth=1.6
   ctx.strokeRect(x-width/2,base-Math.max(2,h),width,Math.max(2,h))
   ctx.globalAlpha=1
   if(matchRows){
    const y=base-h*.50
    line(x-width/2,y,x+width/2,y,gold,2)
    for(const side of [-1,1])line(x+side*width/2,y-4,x+side*width/2,y+4,gold,2)
    const tx=x+unit*2.18
    line(x+width/2,y,tx-5,y,'#f7cb8370')
    label('幅 '+(n===4?'1':'0.5'),tx,y,gold,14,'left')
   }
  }
  if(!normal&&n===32&&trial?.n>=20){
   // Compare the same right-count boxes with the actual trial, without resampling.
   const scale=height/(2*step*trial.n)
   const guide=new Path2D()
   for(let j=0;j<=n;j++){
    const h=trial.counts[j]*scale
    if(!trial.counts[j])continue
    if(h>base-20)label('▲',f.x(j),12,mint,10)
    guide.moveTo(f.x(j)-width*.44,base-Math.min(base-20,h));guide.lineTo(f.x(j)+width*.44,base-Math.min(base-20,h))
   }
   ctx.save();ctx.globalAlpha=.9;ctx.lineWidth=2.5;ctx.strokeStyle=mint;ctx.stroke(guide);ctx.restore()
  }
  if(!example||example.length!==n+1||clock-origin>3.24){
   example=route(toss(n));origin=clock-(paused?2.9:0)
  }
  if(mix===0&&!matchRows){
   const duration=growing&&n>32?.78:2.9
   const t=Math.min(1,(clock-origin)/duration)
   moving(f,example,1,t,base-top(example[n])-f.r,true)
  }
 }
 ctx.globalAlpha=1-morph
 if(normal)line(3,base,W-3,base,'#d5cba8ad')
 if(normal&&figures){
  const ticks=mix>.5?6:5
  for(let i=-ticks;i<=ticks;i++){
   let x=X(i)
   line(x,base,x,base+5,'#a2cebfaa')
   label(i,x,base+15,dim,14,'center','Georgia')
  }
 }else if(!normal&&figures&&!moving2){
  // Match actual box centres to the new scale. Nonintegral standard deviations
  // are not rounded to whole counts when we position a tick.
  const k=inspectBar??n/2, z=(2*k-n)/Math.sqrt(n),x=X(z), gap=2*unit/Math.sqrt(n)
  const dx=clamp(x,27,W-27)
  const old=base+14,now=base+36
  ctx.globalAlpha=(1-morph)*ease(pairTween)
  const taken=[]
  for(const j of new Set([k,n/2,...Array.from({length:11},(_,i)=>n/2+(i-5)*Math.max(1,Math.round(Math.sqrt(n)/2)))])){
   if(j<0||j>n)continue
   const a=mid+(j-n/2)*gap,b=j===k?dx:a
   if(j!==k&&(a<20||a>W-20||taken.some(t=>Math.abs(t-a)<(W>500?50:44))))continue
   taken.push(b)
   line(a,base,b,old-8,j===k?gold:'#a2cebfaa')
   label('右'+j+'回',b,old,j===k?gold:dim,13)
  }
  line(4,base+25,W-4,base+25,'#b0d1c933')
  for(let i=-5;i<=5;i++){
   if(Math.abs(X(i)-dx)<(Number.isInteger(z)?20:34))continue
   label(i,X(i),now,dim,14,'center','Georgia')
  }
  label(Number.isInteger(z)?z:'≈'+fixed(z),dx,now,gold,14)
 }else if(moving2){
 }else if(!normal&&matchRows){
  // Both samples use the same two anchors, one standard deviation apart.
  const y=base+14
  line(mid,y,X(1),y,mint,1.2)
  dot(mid,y,3,gold);dot(X(1),y,3,mint)
  label('右'+n/2+'回',mid-8,y,gold,13,'right')
  label('右'+(n/2+Math.sqrt(n)/2)+'回',X(1)+8,y,mint,13,'left')
  label('約'+Math.round(100*law[n/2])+'％',mid,y+22,gold,14)
 }else if(!normal&&barSelected){
  const k=inspectBar??n/2
  label('右'+k+'回　'+displayP(law[k]),clamp(X((2*k-n)/Math.sqrt(n)),64,W-64),base+17,gold,14)
 }
 if(!normal&&!figures&&!matchRows&&!moving2)spreadMark(unit,unit,1-morph)
 ctx.globalAlpha=1
 if(normal||lineFade>0){
  const contour=new Path2D()
  for(let i=0;i<=Math.ceil(W);i++)contour.lineTo(i,yOf((i-mid)/unit))
  if(normal&&mix>0){
   const under=new Path2D(contour)
   under.lineTo(W,base);under.lineTo(0,base);under.closePath()
   ctx.fillStyle=jade(peak);ctx.globalAlpha=.21*mix;ctx.fill(under)
   const [l,r]=endpoints(),a=X(l),b=X(r)
   ctx.save();ctx.beginPath();ctx.rect(a,peak-2,b-a,base-peak+3);ctx.clip()
   ctx.globalAlpha=.75*mix;ctx.fill(under);ctx.restore()
   if(drops)pile(l,r,unit,height,lift,mix)
   ctx.globalAlpha=mix
   for(const z of [l,r]){
    const u=X(z)
    line(u,yOf(z),u,base,"#8ce6d385",1)
    dot(u,base,3,mint)
   }
  }
  ctx.globalAlpha=(1-morph)*(normal?1:lineFade);ctx.strokeStyle=white;ctx.lineWidth=2.15;ctx.stroke(contour);ctx.globalAlpha=1
 }
 if(normal){
  ctx.save()
  ctx.shadowColor='#002021';ctx.shadowBlur=4
  const tag=(word,x,y,c,align='center')=>{
   ctx.font='14px sans-serif';ctx.textAlign=align;ctx.textBaseline='middle'
   ctx.lineWidth=4;ctx.strokeStyle='#072f30';ctx.strokeText(word,x,y)
   label(word,x,y,c,14,align)
  }
  if(figures){
   const yy=yOf(m+s)+15
   line(cx,yy,X(m+s),yy,white)
   for(const u of [cx,X(m+s)])line(u,yy-4,u,yy+4,white)
   tag('広がり',Math.min(W-50,X(m+s)+9),yOf(m+s)-15,white,'left')
   const ty=Math.max(14,peak-24)
   ctx.fillStyle='#062728ee';ctx.beginPath();ctx.roundRect(cx-21,ty-11,42,22,9);ctx.fill()
   tag('平均',cx,ty,gold)
   ctx.globalAlpha=1
  }
  for(let j=-1;j<=1;j++){
   const z=m+j*s,x=X(z),y=yOf(z)
   if(mix<1){ctx.setLineDash([3,4]);line(x,base,x,y,j?'#8ce6d397':'#f3c477aa');ctx.setLineDash([])}
   if(j){
    dot(x,y,10,'#99eddb46');gem(x,y,6.5,pearl)
   }else lightBall(x,y,{r:7,detail:1})
  }
  ctx.restore()
 }
 ctx.restore()
}
function draw(){ctx.clearRect(0,0,W,H);if(!mode)fieldDraw();else if(mode===1)slots();else plot();dirty=false}
function ending(){
 const over=drops&&drops.t>=DONE
 writeLead(showMachine?'金の頂点を横へ。緑の肩を外へ。':
 over?'100粒なら、面積に近い数だけ入る。では、次の一粒は？':
 '山の下をなぞって範囲を塗り、100粒落とそう。')
 $('h1').innerHTML=showMachine?titles[3]:over?'割合は、わかる。<br>次の一粒は？':'塗った範囲に、<br>何粒入る？'
 $('#next').hidden=!over
}
function status(){
 let lead, title=titles[mode]
 if(mode===1){
   const few=Math.min(bin,10-bin),count=choose(10,bin)
   const why=few===0?'端へは1通り。隣の箱を押すと？':few===5?'端は1通り。真ん中は252通り。':'ここへは'+count+'通り。真ん中へは？'
   if(showNumbers&&cascade>=9&&few===5)title='道が多いほど、<br>よく入る。'
   lead=showNumbers?'どの道も同じ確率。'+(cascade<9?'上の二つを足そう。':why):
    feedback||(few===0?'一度だけ逆に跳ねたら？':'「右」と「左」をひとつずつ、入れ替えてみよう。')
   $('#addition').hidden=!showNumbers
   $('#key').hidden=showNumbers
   $('#coinbar').hidden=showNumbers&&!figures
   $('#toss').hidden=showNumbers&&!figures
 }else if(mode===2){
   lead=depthLead();title=depthTitle()
 }else{
   lead=""
   readArea()
 }
 writeLead(lead);$('h1').innerHTML=title
 if(mode===3)ending()
 $('#axis').hidden=mode!==0||!figures
 $('#reset').hidden=true
 $('#next').hidden=mode===3
 $('#next').textContent=['一粒の道へ','段を増やす','山を動かす'][mode]||'最初の盤へ'
 $('#pascal').setAttribute('aria-pressed',showNumbers);$('#pascal').textContent=showNumbers?'一粒に戻る':'道を数える'
 $('#line').setAttribute('aria-pressed',showLine)
 $('#sample').disabled=showMachine
 $('#machine').classList.toggle('primary',showMachine)
 $('#machine').textContent=showMachine?'範囲を塗る':'釘を戻す'
 document.body.classList.toggle('final',mode===3&&!showMachine)
 $('#caption').hidden=mode===3&&!figures
 $('#caption').textContent=mode===1?(showNumbers?'箱をタップ':landed()?'左 '+(10-bin)+'回　右 '+bin+'回':'落下中'):mode===2?depthCaption():mode===3?(showMachine?depths[carry].toLocaleString('en-US')+' 段の山':'全体の面積 ＝ 1'):''
 $('#motion').setAttribute('aria-label',paused?'動かす':'一時停止')
 $('#motion').innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">'+(paused?'<path d="M6 3L21 12L6 21Z"/>':'<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>')+'</svg>'
 $('#motion').hidden=mode===2&&matchRows||mode===1&&(showNumbers?cascade>=10:coinTime>=2.1)
 if(mode===0)trialUI()
 else cv.setAttribute('aria-label',mode===1?'10段の盤。右に'+bin+'回の箱。'+(showNumbers?choose(10,bin)+'通り。':'')+'左右キーで道を選ぶ。':mode===2?'標準化した二項分布。左右キーで箱を選ぶ。上下キーで段数を変更。':'正規分布。左右キーで平均、上下キーで幅を変更。')
 dirty=true
}
function inspect(k){feedback='';oldPath=null;bits=toBin(k);syncCoins(true)}
function syncCoins(instant){
 path=route(bits);bin=path[10];net=edges(bin);coinTime=instant||paused?2.2:0
 $$('#coins button').forEach((b,i)=>{b.firstChild.textContent=bits[i]?'右':'左';b.classList.toggle('heads',!!bits[i]);b.setAttribute('aria-label',(i+1)+'段目、'+b.textContent)})
 if(showNumbers)beginCount()
 reveal();status()
}
function reveal(){
 $$('#coins button').forEach((b,i)=>b.classList.toggle('future',!showNumbers&&coinTime*6.3-.4<i))
}
function setMode(m){
 if(m===mode&&stamp)return
 pointer=null;clearCoin()
 transition=1
 const bridge=m===2&&mode===1
 if(m===2)barSelected=false
 if(m===2)visited=false
 if(bridge){
  $('#depth').value=depths.indexOf(10);inspectBar=bin;matchRows=false
  depthN=10;pairTween=1;targetZ=(2*bin-10)/Math.sqrt(10)
  example=path;origin=clock;showLine=false;lineFade=0
  transition=showNumbers&&!paused?0:1
 }
 drops=null
 if(m===3){
  if(mode===2){carry=+$('#depth').value;if(matchRows){targetZ=0;inspectBar=depthN/2}mu=0;sd=1;$('#mu').value=0;$('#sd').value=1;area=null;vars()}
  matchRows=false;showMachine=true
 }
 dissolve=0
 if(mode===2&&m!==2)growing=false
 mode=m
 if(m!==2)cv.setAttribute('aria-label','釘の盤')
 tabs.forEach((b,i)=>b.setAttribute('aria-current',i===m));panels.forEach((p,i)=>p.hidden=i!==m)
 if(m===1)syncCoins(true)
 stamp=performance.now()
 status();resize();if(mode===2)depth(true)
}
function depthCaption(){
 const n=depths[+$('#depth').value]
 return matchRows?'点線は'+prevN+'段':n===32&&trial?.n>=20?'緑の横線は実測':figures?'道から計算'+(n>=64?'・釘は一部':''):''
}
function depthLead(){
 const n=depths[+$('#depth').value]
 if(matchRows)return n===4?'中心と広がりをそろえて、重ねよう。':'幅は半分。中央に入る割合も、ほぼ半分。'
 if(n===10&&(barSelected||figures))return '金の箱へは'+choose(n,inspectBar??5)+'通り。棒の面積が、入る確率。'
 if(n===10&&!visited)return 'どれだけ球を落としても、階段の角は残る。'
 if(n===32&&trial?.n>=20)return '最初の盤と同じ32段。緑の横線は、落とした球。'
 if(n===1024&&showLine)return '棒の角が消えて、なめらかな曲線になった。'
 return '段を増やすと、山は広がる。もとの幅へ寄せて比べよう。'
}
function depthTitle(){
 return depthN===1024&&showLine?'この曲線が、<br>正規分布。':matchRows?'高さは<br>変わった？':depthN===10&&!barSelected&&!figures&&!visited?'今度は、<br>釘を増やそう。':titles[2]
}
function depth(keep=false){
 const i=+$('#depth').value,n=depths[i]
 if(!keep){
  if(mode===2)visited=true
  barSelected=false;prevN=depthN;previousBar=inspectBar??prevN/2
  matchRows=false;inspectBar=anchorBox(n)
  pairTween=n!==prevN&&!reduced&&!paused?0:1
  if(n===1024&&prevN!==1024)showLine=true
  if(n<prevN)showLine=false
 }
 depthN=n
 if(paused||reduced)lineFade=Number(showLine)
 if(n!==10)transition=1
 $('#n').textContent=n.toLocaleString('en-US')+' 段'
 if(i===depths.length-1){if(growing)showLine=true;growing=false}
 if(mode===2){
  $('h1').innerHTML=depthTitle();writeLead(depthLead())
  $('#caption').textContent=depthCaption()
 }
 const k=inspectBar??n/2,p=laws[i][k]*100
 const frac=n<=16?choose(n,k).toLocaleString('en-US')+' / '+(2**n).toLocaleString('en-US')+' ≈ ':''
 const value=p<.01?'0.01% 未満':p.toFixed(2)+'%'
 const place=k===n/2?'中央':'右'+k+'回'
 const spread=Math.sqrt(n)/2
 $('#ruler').textContent='中心は右'+(n/2)+'回　／　1目盛りは'+(Number.isInteger(spread)?spread:'約'+fixed(spread))+'回分'
 const pos=(k-n/2)/spread
 if(mode===2)$('#board').setAttribute('aria-label','釘の盤。右'+k+'回の箱の位置は'+(Number.isInteger(pos)?pos:'約'+fixed(pos))+'。'+$('#ruler').textContent)

 $('#depthNote').textContent=matchRows?'中央の高さ　'+(n===4?'0.375':'0.393')+'　　面積　'+value:place+'の面積　'+frac+value
 $('#pair').textContent=matchRows?(n===4?'16段と重ねる':'4段と重ねる'):'4段と16段を比べる'
 $('#motion').hidden=matchRows

 $('#grow').textContent=growing?'止める':i===depths.length-1?'4段に戻す':'段を増やす'
 $('#line').setAttribute('aria-pressed',showLine);dirty=true
}
function readBar(x){
 barSelected=true
 const n=depths[+$('#depth').value]
 transition=1;growing=false
 matchRows=false;pairTween=1;inspectBar=clamp(Math.round((x-mid)*5.4*Math.sqrt(n)/W+n/2),0,n)
 targetZ=(2*inspectBar-n)/Math.sqrt(n)
 depth(true)
}
function vars(){
 mu=+$('#mu').value;sd=+$('#sd').value
 if(mode===3)readArea()
 $('#mv').textContent=mu.toFixed(2);$('#sv').textContent=sd.toFixed(2);dirty=true
}
document.addEventListener('visibilitychange',()=>{stamp=performance.now()})
function frame(now){
 const dt=Math.min(.10,Math.max(0,(now-stamp)/1000));stamp=now
 if(!document.hidden&&!$('dialog').open){
  if(!mode)advance(dt)
  else if(!paused){
   if(mode===3){

    const next=clamp(dissolve+(showMachine?-1:1)*dt/1.5,0,1)
    if(next!==dissolve){dissolve=next;dirty=true}
    if(drops&&drops.t<DONE&&next===1){
     drops.t+=dt;dirty=true
     if(drops.t>=DONE){readArea();ending()}
    }
   }
   if(mode===2&&lineFade!==Number(showLine)&&pairTween===1){
    lineFade=clamp(lineFade+(showLine?1:-1)*dt/.7,0,1);dirty=true
   }
   if(mode===2&&pairTween<1){pairTween=Math.min(1,pairTween+dt/(Math.min(n2(),prevN)>=64?1.3:2.3));origin=clock;dirty=true}
   clock+=dt;transition=Math.min(1,transition+dt/1.15)
   if(mode===1&&showNumbers&&cascade<10){
    const early=cascade<9
    cascade=Math.min(10,cascade+dt/(cascade>=9?1.12:.54))
    countStep();dirty=true
    if(early&&cascade>=9||cascade===10)status()
   }else if(mode===1&&!showNumbers&&coinTime<2.1){
   const was=landed();coinTime+=dt;reveal();if(!was&&landed()||coinTime>=2.1)status();dirty=true
  }else if(mode===2&&!matchRows||mode===3&&showMachine){
   if(mode===2&&growing&&(stepClock+=dt)>([16,32].includes(depths[+$('#depth').value])?5:2.1)){stepClock=0;$('#depth').stepUp();depth()}
   dirty=true
  }
 }
 }
 if(dirty)draw()
 requestAnimationFrame(frame)
}
function pick(e){
 const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height
 return {x,y,k:clamp(Math.round((x-mid)/dx)+5,0,10)}
}
function measureX(x){
 const z=clamp((x-mid)/geometry.unit,-7,7)
 // Snap near visible ticks so the number printed below is the one integrated.
 return Math.abs(z-Math.round(z))*geometry.unit<2?Math.round(z):Math.round(z*100)/100
}
function move(e,first=false){
 if(!pointer||pointer.id!==e.pointerId)return
 const {x,y,k}=pick(e)
 if(!mode){interact(e,x,y,first);return}
 if(pointer.action==='select'){
  if(first||bin!==k)inspect(k)
 }else if(pointer.action==='range'){
  const v=measureX(x)
  area=[Math.min(pointer.anchor,v),Math.max(pointer.anchor,v)]
  if(first)ending()
  readArea()
 }else if(pointer.action==='mean'){
  $('#mu').value=(x-mid)/geometry.unit;vars()
 }else if(pointer.action==='spread'){
  $('#sd').value=Math.abs((x-mid)/geometry.unit-mu);vars()
 }else if(pointer.action==='bar'){
  readBar(x)
 }else if(pointer.action==='depth'){
  if(first){pointer.start=+$('#depth').value;return}
  const index=clamp(pointer.start+Math.round((x-pointer.x)*(depths.length-1)/(.74*W)),0,depths.length-1)
  if(index!==+$('#depth').value){$('#depth').value=index;growing=false;depth()}
 }
 draw()
}
cv.onpointerdown=e=>{
 if(pointer||!e.isPrimary||e.button!==0)return
 const {x,y}=pick(e)
 let action=mode<2?'select':mode===2?(y>=gate-5?'bar':'depth'):Math.abs(x-axisX(mu))<sd*W/21.6?'mean':'spread'
 if(mode===3){
  if(dissolve>0&&dissolve<1||!showMachine&&dissolve===0){dissolve=showMachine?0:1;draw()}
  const g=geometry,dist=Math.abs(x-g.cx)
  if(!showMachine){
   const a=Math.hypot(dist,y-g.y),b=Math.hypot(dist-g.unit*sd,y-g.sy)
   action=Math.min(a,b)<22?(a<=b?'mean':'spread'):'range'
  }
 }
 pointer={id:e.pointerId,action,x,y}
 if(action==='range'){
  const z=measureX(x),[l,r]=endpoints()
  pointer.before=area
  pointer.anchor=Math.abs(y-geometry.floor)<13&&Math.min(Math.abs(z-l),Math.abs(z-r))*geometry.unit<10?(Math.abs(z-l)<Math.abs(z-r)?r:l):z
 }
 if(e.isTrusted)cv.setPointerCapture(e.pointerId)
 move(e,true)
}
cv.onpointermove=e=>move(e)
cv.onlostpointercapture=cv.onpointercancel=cv.onpointerup=e=>{if(e.pointerId===pointer?.id){if(!mode)endField(e)
 if(pointer.action==='range'&&(e.type==='pointercancel'||area[1]-area[0]<.01)){
  area=pointer.before;readArea();ending();dirty=true
 }
 pointer=null}}
cv.onkeydown=e=>{
 if(!e.key.startsWith('Arrow'))return
 e.preventDefault()
 const x=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft'),y=Number(e.key==='ArrowUp')-Number(e.key==='ArrowDown')
 if(!mode){trialKey(x,y);return}
 if(mode===1){
  if(x)inspect(clamp(bin+x,0,10))
 }else if(mode===2){
  if(x){
   const n=depthN,k=clamp((inspectBar??n/2)+x,0,n)
   readBar(clamp(axisX((2*k-n)/Math.sqrt(n)),0,W))
  }else{$('#depth').value=+$('#depth').value+y;growing=false;depth()}
 }
 else if(!showMachine&&e.shiftKey){
  const [l,r]=endpoints()
  area=[clamp(l+x*.1,-7,r-.01),clamp(r+y*.1,l+.01,7)];readArea();ending()
 }else{$('#mu').value=mu+x*.1;$('#sd').value=sd+y*.05;vars()}
 draw()
}
function flip(i,j=i){
 const same=bits[i]===bits[j]
 oldPath=i!==j&&same?null:path
 if(i===j)bits[i]=1-bits[i];else [bits[i],bits[j]]=[bits[j],bits[i]]
 feedback=i===j?'箱も一つ、'+(bits[i]?'右':'左')+'へ。':
 same?'同じ向きだと、道もそのまま。':'道は変わった。着く箱は同じ。'
 syncCoins(true);draw()
}
for(let i=0;i<10;i++){
 let b=document.createElement('button');b.innerHTML='<span></span>';$('#coins').append(b)
 b.onpointerdown=e=>{
  if(!e.isPrimary||coinDrag||e.button!==0)return
  coinDrag={i,id:e.pointerId,x:e.clientX,y:e.clientY}
  if(e.isTrusted)b.setPointerCapture(e.pointerId)
  b.classList.add('selected','dragging')
 }
 const index=e=>{const r=$('#coins').getBoundingClientRect();return clamp(Math.floor(10*(e.clientX-r.left)/r.width),0,9)}
 b.onpointermove=e=>{
  if(coinDrag?.id!==e.pointerId)return
  b.firstChild.style.transform='translate('+(e.clientX-coinDrag.x)+'px,'+(e.clientY-coinDrag.y)+'px)'
  $$('#coins button').forEach((a,j)=>a.classList.toggle('selected',j===i||j===index(e)))
 }
 b.onlostpointercapture=b.onpointercancel=e=>{if(coinDrag?.id===e.pointerId)clearCoin()}
 b.onpointerup=e=>{
  if(coinDrag?.id!==e.pointerId)return
  const r=$('#coins').getBoundingClientRect(),j=index(e)
  if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top-14&&e.clientY<=r.bottom+14)flip(i,j)
  clearCoin()
 }
 b.onclick=e=>{if(!e.detail)flip(i)}
}
tabs.forEach((b,i)=>b.onclick=()=>setMode(i))
$('#motion').onclick=()=>{paused=!paused;if(mode===3){dissolve=showMachine?0:1}transition=1;if(mode===2&&paused){growing=false;pairTween=1;depth(true)}status()}
$('#about').onclick=()=>{$('dialog').showModal();chapter(mode)}
bindTrial()
$('#next').onclick=()=>{if(mode<3)setMode(mode+1);else{setMode(0);resetTrial();startTrial()}}
$('#toss').onclick=()=>{feedback='';oldPath=null;bits=toss();showNumbers=false;paused=reduced;syncCoins(false)}
$('#pascal').onclick=()=>{showNumbers=!showNumbers;coinTime=2.2;if(showNumbers)beginCount(true);reveal();status()}
$('#recount').onclick=()=>{paused=reduced;beginCount(true);status()}
$('#depth').oninput=()=>{growing=false;depth()}
$('#grow').onclick=()=>{
 if(+$('#depth').value===depths.length-1){$('#depth').value=0;showLine=false}
 else if(growing)growing=false
 else{growing=!reduced;paused=reduced;stepClock=0;$('#depth').stepUp()}
 depth();status()
}
$('#line').onclick=()=>{showLine=!showLine;depth(true)}
$('#mu').oninput=$('#sd').oninput=vars
$('#machine').onclick=()=>machine(!showMachine)
$('#sample').onclick=release
$('#center').onclick=()=>{area=null;readArea();ending();dirty=true}
$('#pair').onclick=()=>{
 const current=depths[+$('#depth').value]
 barSelected=false
 const dest=matchRows&&current===4?16:4
 prevN=dest===4?16:4;previousBar=prevN/2;showLine=false;lineFade=0
 pairTween=matchRows&&!paused&&!reduced?0:1
 matchRows=true;growing=false;inspectBar=null
 $('#depth').value=depths.indexOf(dest);depth(true)
}
$('#unit').onclick=()=>{area=null;$('#sd').value=1;$('#mu').value=0;vars();ending()}
const keepWords=/左と右は半々|近い数だけ入る|では、|緑の肩|両肩の間|落とそう|確かめよう|集まった|比べよう|寄せて|予想しよう|金の頂点|金の枠|次の一粒|一粒ずつ|金の線|一歩を|真ん中|右へ[0-9]+回|[0-9,.]+(?:万粒|通り|粒|段|％|回|箱)|1\/1,024|正規分布|標準偏差|見比べよう|増やすと|増やしても|入れ替えたら|変えよう|増やそう|なぞると|範囲/g
const leadNode=$('#lead')
function writeLead(text){
 if(leadNode.textContent===text)return
 const nodes=[]
 let start=0
 for(const match of text.matchAll(keepWords)){
  const span=document.createElement('span')
  span.textContent=match[0]
  nodes.push(text.slice(start,match.index),span)
  start=match.index+match[0].length
 }
 leadNode.replaceChildren(...nodes,text.slice(start))
}
vars();depth();syncCoins(true);setMode(0)
new ResizeObserver(resize).observe(cv)
$('#fail').remove()
requestAnimationFrame(frame)

// Compare proportions from this run with exact laws. Each pair has a common scale.
function compareShapes(){
 const svg=(values,scale,measured=false)=>{
  const bars=values.map((p,i)=>{
   const w=measured?196/values.length:196/(values.length-1),h=66*p/scale
   return '<rect x="'+((i-(measured?0:.5))*w)+'" y="'+(69-h)+'" width="'+w+'" height="'+h+'"/>'
  })
  return '<svg viewBox="0 0 196 70" aria-hidden="true"><g fill="'+(measured?'#82d8c5':'#82d8c528')+'" stroke="'+(measured?'#0b3030':'#82d8c5')+'" stroke-width=".65">'+bars.join('')+'</g></svg>'
 }
 const chart=(a,b,x,y,scale,measured)=>'<div><span>'+a+'</span><span>'+b+'</span></div><div>'+svg(x,scale,measured)+svg(y,scale,measured)+'</div>'
 let html=''
 if(trial?.seen>20){
  const counts=n=>{
   const values=Array(BINS).fill(0)
   for(let i=1;i<=n;i++)values[trial.paths[i][ROWS]]+=1/n
   return values
  }
  const a=counts(20),b=counts(trial.seen)
  html=chart('32段・最初の20粒',trial.seen.toLocaleString('en-US')+'粒までの実測',a,b,Math.max(...a,...b),true)
 }
 // Same horizontal unit and vertical density for the two centred histograms.
 const bins=n=>{
  const a=distribution(n),k=Math.floor(2*Math.sqrt(n))
  return Array.from({length:k*2+1},(_,i)=>(a[n/2+i-k]||0)*Math.sqrt(n)/2)
 }
 $('#comparison').innerHTML=html+chart('4段・道から計算','64段・道から計算',bins(4),bins(64),.41,false)
}
function chapter(i){
 $$('.reading article').forEach((a,j)=>a.hidden=i!==j)
 $$('#chapters button').forEach((b,j)=>b.setAttribute('aria-current',i===j))
 if(i===0)$('#memory').textContent=trial?.n?'いま落ちたのは'+trial.n.toLocaleString('en-US')+'粒。球の入った箱は、33個のうち'+trial.counts.filter(Boolean).length+'個です。':''
 if(i===2)compareShapes()
 $$('.reading details').forEach(d=>d.open=false)
 $('.reading').scrollTop=0
}
$$('#chapters button').forEach((b,i)=>b.onclick=()=>chapter(i))
