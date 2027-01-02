'use strict'
// A pile is a row of integer grain counts. Crossing one row of pegs, every
// grain flips its own fair coin: half a box to the left or to the right.
// The counts are never fitted, smoothed or rescaled; rewinding replays them.
const TRAY=11, FALL=100, SPAN=37, CAP=1000, UNIT=5, LOAD=6.2
// The tray always holds the same grains. Reshaping pushes them aside: the
// touched boxes keep their height and the others take up the difference.
function level(heap,held=[]){
 const a=heap.map(h=>Math.min(1,Math.max(0,h)))
 for(const group of [a.map((_,i)=>i).filter(i=>!held.includes(i)),held.slice(0,-1),held.slice(-1)]){
  for(let pass=0;pass<40;pass++){
   const d=LOAD-a.reduce((x,y)=>x+y,0),free=group.filter(i=>d>0?a[i]<1:a[i]>0)
   if(Math.abs(d)<1e-9)return a
   if(!free.length)break
   for(const i of free)a[i]=Math.min(1,Math.max(0,a[i]+d/free.length))
  }
 }
 return a
}
const SHAPES=[
 [.97,.97,.8,.25,.1,.1,.1,.35,.97,.97,.55],
 [.05,.12,.2,.3,.42,.55,.68,.82,.95,1,1],
 [.1,.2,.95,.95,.95,.95,.95,.95,.15,.05,0],
 [1,1,1,.6,.3,.15,.15,.3,.5,.6,.6]
].map(a=>level(a))
// For the curve: piles that differ in place, in width and in rows crossed.
const OTHERS=[
 {shape:level([1,1,1,1,1,.75,.35,.1,0,0,0]),rows:40},
 {shape:level([1,.9,.6,.2,0,0,.25,.5,.75,1,1]),rows:100},
 {shape:level([0,0,.1,.5,1,.6,1,1,1,.7,.3]),rows:64}
]
class Pile{
 constructor(shape,rng=Math.random){
  this.rng=rng
  this.rows=[Uint16Array.from(shape,h=>Math.round(CAP*Math.min(1,Math.max(0,h))))]
  this.left=[]
  this.total=this.rows[0].reduce((a,b)=>a+b,0)
  // One ordinary grain is painted gold; its flips belong to the counts.
  let u=Math.floor(rng()*this.total),i=0
  while(i<TRAY-1&&u>=this.rows[0][i])u-=this.rows[0][i++]
  this.gold=[i]
 }
 // rows[n][i] lies at i-(TRAY-1)/2-n/2 boxes from the centre.
 reach(n){
  while(this.rows.length<=n){
   const a=this.rows.at(-1),l=new Uint16Array(a.length),b=new Uint16Array(a.length+1)
   for(let i=0;i<a.length;i++){
    let k=0
    for(let j=0;j<a[i];j++){
     const left=Number(this.rng()<.5)
     k+=left
     if(!j&&i===this.gold[this.left.length])this.gold.push(i+1-left)
    }
    l[i]=k;b[i]+=k;b[i+1]+=a[i]-k
   }
   this.left.push(l);this.rows.push(b)
  }
  return this.rows[n]
 }
 moments(n){
  const a=this.reach(n),at=i=>i-(TRAY-1)/2-n/2
  let m=0,v=0
  a.forEach((c,i)=>{m+=c*at(i)/this.total});a.forEach((c,i)=>{v+=c*(at(i)-m)**2/this.total})
  return {mean:m,sd:Math.sqrt(v)}
 }
}
if(typeof module!=='undefined')module.exports={Pile,TRAY,FALL,SPAN,CAP,UNIT,SHAPES,OTHERS,LOAD,level}

if(typeof document!=='undefined'){
 var heap=SHAPES[0].slice(),pile=null,former=null,fall=0,falling=false,pace=0,shaped=false,turn=0,lattice=null,landing=9,hintTime=0,matches=0,rise=1,stroked=[],goal=FALL,own=null,other=0,touched=false,wait=0,tries=0,leaving=null
}
const finished=()=>fall===goal
const sandPitch=()=>W/SPAN
const sandBase=()=>H*.85
const grain=()=>H*.77/CAP
const rowStep=()=>clamp(sandPitch()*1.2,11,22)
function getPile(){return pile??=new Pile(heap)}
// One period of the real triangular peg lattice, drawn once and scrolled.
function latticeImage(){
 const p=sandPitch(),s=rowStep(),rows=Math.ceil(H/s/2)*2+4,key=[W,H,D].join()
 if(lattice?.key!==key){
  const img=document.createElement('canvas')
  img.width=cv.width;img.height=Math.ceil(rows*s*D)
  const g=img.getContext('2d');g.scale(D,D)
  const r=Math.max(1.05,Math.min(p*.15,2.9))
  for(let i=0;i<rows;i++)for(let j=-20;j<=20;j++){
   const x=mid+(j+(i%2)/2)*p
   g.globalAlpha=clamp(Math.min(x-r,W-x-r)/(W*.06),0,1)
   if(g.globalAlpha)brassPin(g,x,(i+.5)*s,r,0)
  }
  lattice={key,img,rows}
 }
 return lattice
}
function streamPegs(strength){
 const s=rowStep(),base=sandBase(),{img,rows}=latticeImage(),h=rows*s
 // Row n (counted from 0) meets the floor of the pile when fall equals n.
 const whole=Math.floor(fall/2)*2,y=base-(fall-whole)*s
 const blur=clamp((pace-9)/13,0,1)
 const paint=(top,bottom,alpha)=>{
  ctx.save();ctx.beginPath();ctx.rect(0,top,W,bottom-top);ctx.clip()
  ctx.globalAlpha=alpha*(1-blur*.86)
  const lead=Math.ceil(base/s/2)*2
  for(let o=y-lead*s;o<bottom;o+=h)ctx.drawImage(img,0,o,W,img.height/D)
  if(blur>0){
   ctx.globalAlpha=alpha*blur*.42
   ctx.beginPath()
   for(let j=-38;j<=38;j++){const x=mid+j*sandPitch()/2;ctx.moveTo(x,top);ctx.lineTo(x,bottom)}
   const side=ctx.createLinearGradient(0,0,W,0)
   side.addColorStop(0,'#f3c47700');side.addColorStop(.07,gold);side.addColorStop(.93,gold);side.addColorStop(1,'#f3c47700')
   stroke(side,Math.max(.7,sandPitch()*.07))
  }
  ctx.restore()
 }
 // Rows already crossed recede; none has been crossed before the gate opens.
 const passed=Math.min(1,fall/2)
 if(passed>0){
  ctx.save();ctx.beginPath();ctx.rect(0,Math.max(0,base-fall*s),W,base);ctx.clip()
  paint(0,base,.24*passed*strength);ctx.restore()
 }
 // The last real row is number FALL-1; nothing is drawn below it.
 const end=Math.min(H,base+(FALL-fall)*s)
 if(end>base){
  paint(base,end,strength)
  const v=ctx.createLinearGradient(0,H-16,0,H);v.addColorStop(0,'#0000');v.addColorStop(1,'#000')
  ctx.save();ctx.globalCompositeOperation='destination-out';ctx.globalAlpha=1;ctx.fillStyle=v;ctx.fillRect(0,H-16,W,16);ctx.restore()
 }
}
// The gold grain leaves its thread on the pegs it has already crossed.
function goldThread(){
 const q=getPile(),s=rowStep(),p=sandPitch(),b=sandBase(),style=openingStyle(),r=Math.max(3.1,p*.3)
 const n=Math.min(FALL-1,Math.floor(fall)),t=fall-n,x=k=>mid+(q.gold[k]-(TRAY-1)/2-k/2)*p
 if(n<0||fall===0){lightBall(x(0),b-r-1,{r,detail:0});return}
 q.reach(n+1)
 const y=k=>b+(k+.5-fall)*s-r-1
 ctx.beginPath()
 const first=Math.max(0,Math.ceil(fall-b/s)-1)
 ctx.moveTo(x(first),first?y(first):b-fall*s)
 for(let k=first;k<n;k++)ctx.quadraticCurveTo((x(k)+x(k+1))/2,y(k)-s*.35,x(k+1),y(k+1))
 const u=clamp((t-.5)*2,0,1),dir=x(n+1)-x(n)
 const gx=x(n)+dir*u,gy=b-r-1-(t>.5?Math.sin(Math.PI*u)*s*.42:0)
 if(t>.5)ctx.quadraticCurveTo(x(n)+dir*u*.4,y(n)-s*.3,gx,gy)
 else ctx.lineTo(gx,gy)
 const veil=(c,clear)=>{const v=ctx.createLinearGradient(0,0,0,46);v.addColorStop(.1,clear);v.addColorStop(1,c);return v}
 stroke(veil('#052a2a99','#052a2a00'),3.6);stroke(veil(gold,'#f3c47700'),1.5)
 if(landing<.9){ctx.beginPath();ctx.arc(gx,gy,r+ease(landing/.9)*26,0,7);ctx.save();ctx.globalAlpha=1-landing/.9;stroke(gold,1.6);ctx.restore()}
 lightBall(gx,gy,{r,detail:0})
}
// Fine grains give the pile its substance; they never move its silhouette.
let speck=null
function grit(){
 if(speck)return speck
 const c=document.createElement('canvas');c.width=c.height=96
 const g=c.getContext('2d')
 let v=7
 const next=()=>(v=v*48271%2147483647)/2147483647
 for(let i=0;i<620;i++){
  g.fillStyle=next()<.5?'#f4fff22e':'#04363a38'
  g.beginPath();g.arc(next()*96,next()*96,.5+next()*.75,0,7);g.fill()
 }
 return speck=ctx.createPattern(c,'repeat')
}
function outline(a,n,colour,dash,width){
 const p=sandPitch(),g=grain(),b=sandBase(),x0=mid+(-(TRAY-1)/2-n/2-.5)*p
 ctx.beginPath()
 let on=false
 a.forEach((c,i)=>{
  if(!c){if(on)ctx.lineTo(x0+i*p,b);on=false;return}
  if(!on)ctx.moveTo(x0+i*p,b);on=true
  ctx.lineTo(x0+i*p,b-c*g);ctx.lineTo(x0+(i+1)*p,b-c*g)
  if(i===a.length-1)ctx.lineTo(x0+(i+1)*p,b)
 })
 ctx.setLineDash(dash);stroke(colour,width);ctx.setLineDash([])
}
function sandBody(f,alpha=1){
 const q=getPile(),p=sandPitch(),g=grain(),b=sandBase()
 const n=Math.min(FALL,Math.floor(f)),s=f-n
 // Early rows settle before the next one; the path between rows is the same.
 const calm=clamp(1-(f-7)/6,0,1),t=calm*ease(clamp((s-.12)/.76,0,1))+(1-calm)*s
 const a=q.reach(n),x0=mid+(-(TRAY-1)/2-n/2-.5)*p
 const fill=ctx.createLinearGradient(0,b-H*.55,0,b)
 fill.addColorStop(0,'#c1f5df');fill.addColorStop(.5,'#71c9b9');fill.addColorStop(1,'#2c807f')
 ctx.save();ctx.globalAlpha=alpha
 if(!t||!s){
  a.forEach((c,i)=>{if(c){ctx.fillStyle=fill;ctx.fillRect(x0+i*p,b-c*g,p+.4,c*g)}})
  ctx.fillStyle=grit();a.forEach((c,i)=>{if(c)ctx.fillRect(x0+i*p,b-c*g,p,c*g)})
 }else{
  // Left-goers lie below, right-goers above. At every instant each grain is
  // in exactly one of the two stacks, so the drawn area is constant.
  q.reach(n+1)
  const l=q.left[n],cuts=[]
  for(let i=-1;i<=a.length;i++)cuts.push([i-t/2,i],[i+t/2,i])
  const xs=[...new Set(cuts.map(c=>c[0]))].sort((u,v)=>u-v)
  // The first rows show who goes where; later the two streams read as one.
  const tint=Math.sin(Math.PI*t)*(n<3?.92:n<8?.5-.07*(n-3):.13)
  const strips=[]
  for(let j=0;j<xs.length-1;j++){
   const c=(xs[j]+xs[j+1])/2,i=Math.floor(c+t/2),k=Math.floor(c-t/2)
   strips.push({x:x0+xs[j]*p,w:(xs[j+1]-xs[j])*p,low:(l[i]||0)*g,all:((l[i]||0)+(a[k]||0)-(l[k]||0))*g})
  }
  const paint=(colour,both,strength)=>{
   ctx.fillStyle=colour
   strips.forEach(({x,w,low,all},j)=>{
    const shoulder=Math.max(strips[j-1]?.all||0,strips[j+1]?.all||0),top=Math.min(all,shoulder),from=both?0:low
    ctx.globalAlpha=strength
    if(top>from)ctx.fillRect(x,b-top,w+.4,top-from)
    // A summit one sliver wide is only two boxes passing. It joins the
    // silhouette once it has almost the width of a real box.
    const body=ease(clamp((w/p-.74)/.26,0,1))
    if(all>top&&body){ctx.globalAlpha=strength*body;ctx.fillRect(x,b-all,w+.4,all-Math.max(top,from))}
   })
  }
  paint(fill,true,alpha)
  const warm=ctx.createLinearGradient(0,b-H*.66,0,b)
  warm.addColorStop(0,'#ffeab8');warm.addColorStop(.6,'#e6b36b');warm.addColorStop(1,'#b0783c')
  paint(warm,false,alpha*tint);paint(grit(),true,alpha)
 }
 ctx.restore()
}
function tray(alpha){
 if(alpha<=0)return
 const p=sandPitch(),b=sandBase(),h=CAP*grain()
 ctx.save();ctx.globalAlpha=alpha
 for(const side of [-1,1]){
  const x=mid+side*(TRAY/2*p+3)
  ctx.beginPath();ctx.moveTo(x+side*p*1.6,b-h-8);ctx.quadraticCurveTo(x,b-h+2,x,b-h*.8);ctx.lineTo(x,b);stroke(gold,1.5)
 }
 ctx.restore()
}
function sandDraw(){
 const b=sandBase(),p=sandPitch(),open=clamp(fall/.5,0,1)
 streamPegs(1)
 sandBody(fall)
 if(former){ctx.save();ctx.globalAlpha=.85*clamp((fall-55)/40,0,1);outline(former.reach(FALL),FALL,lilac,[5,3],1.5);ctx.restore()}
 if(fall>0){ctx.save();ctx.globalAlpha=.62;outline(getPile().rows[0],0,gold,[2,4],1.3);ctx.restore()}
 tray(1-open)
 if(fall>0)goldThread()
 // The gate slides apart, then the pile lands on the shared sill.
 const w=TRAY/2*p+3
 if(open<1){line(mid-w-w*open,b+1,mid-w*open,b+1,gold,2.4);line(mid+w*open,b+1,mid+w+w*open,b+1,gold,2.4)}
 const land=clamp(fall-goal+3,0,3)/3
 if(land){ctx.globalAlpha=land;line(4,b,W-4,b,'#d5cba8ad',1.3);ctx.globalAlpha=1}
 if(fall===0&&!shaped){
  // A light strokes the brim until the first touch.
  const q=(1-Math.cos(hintTime*1.3))/2,k=q*(TRAY-1),c=Math.floor(k),h=heap[c]+(heap[Math.min(TRAY-1,c+1)]-heap[c])*(k-c)
  if(!reduced){ctx.save();ctx.shadowColor='#fff';ctx.shadowBlur=14;dot(mid+(k-5)*p,b-h*CAP*grain()-3,Math.max(4,p*.34),'#fffce8dd');ctx.restore()}
  const y=Math.min(H-15,b+H*.075),s='なぞって形を変える',hw=86
  ctx.fillStyle='#092e2ef5';ctx.beginPath();ctx.roundRect(mid-hw,y-15,2*hw,30,15);ctx.fill();label(s,mid,y,gold,15)
 }
}
const slideOf=f=>Math.sqrt(f/FALL)*1000
const fallOf=v=>FALL*(v/1000)**2
function sandWords(){
 if(fall===0)return shaped?['これも、<br>丸い山になる？','形が決まったら、釘の上へ。']:['入口を広げ、<br>好きな形に積む。','一つの口からなら、丸い山になった。この形なら？']
 if(finished())return former?['また、<br>丸い山になった。','紫は前の山。どちらも、積んだ形の面影がない。']:['でこぼこは、<br>どこへ消えた？','点線が、積んだ形。引き伸ばさず、同じ粒が並び直しただけ。']
 return ['一段ごとに、<br>左右へ分かれる。','高い所からは流れ出し、低い所へは両隣から流れ込む。']
}
function sandUI(){
 const [title,lead]=sandWords()
 if($('h1').innerHTML!==title)$('h1').innerHTML=title
 writeLead(lead)
 $('#fall').value=Math.round(slideOf(fall))
 const n=Math.floor(fall+.001)
 $('#n').textContent=n?n+' 段':''
 $('#fall').setAttribute('aria-valuetext',n+'段')
 $('#release').textContent=finished()?'別の形を積む':falling?'止める':fall?'続きを落とす':'釘の上に落とす'
 $('#restack').style.visibility=fall&&!finished()?'':'hidden'
 $('#next').hidden=!finished()&&!former
 const caption=figures&&fall?'広がり '+pile.moments(n).sd.toFixed(2)+' 箱分':''
 $('#caption').textContent=caption
 cv.setAttribute('aria-label',fall?'粒の山。'+n+'段の釘をくぐった。上下キーで一段ずつ進む、戻る。':'11列の入れ物。なぞって山の形を変える。左右キーで列を選び、上下キーで高さを変える。')
 dirty=true
}
function setFall(f){
 fall=clamp(f,0,goal);getPile().reach(Math.min(FALL,Math.ceil(fall)))
 if(finished()){if(falling)landing=0;falling=false}
 if(mode===2)sandUI();else dirty=true
}
function restack(fresh){
 if(fresh){former=pile;turn++;heap=SHAPES[turn%SHAPES.length].slice();shaped=false}
 pile=null;fall=0;falling=false;pace=0;landing=9;if(mode===2)sandUI()
}
function animateSand(dt){
 if(landing<.9){landing+=dt;dirty=true}
 if(mode===2&&!fall&&!shaped&&!reduced){hintTime+=dt;dirty=true}
 if(!falling){if(pace){pace=Math.max(0,pace-90*dt);dirty=true}return}
 // Slow enough to follow the first splits, then the same rule speeds up.
 if(wait>0){wait-=dt;dirty=true;return}
 const v=mode===3?1+.42*fall:.62+.3*fall,settle=mode===3?clamp((goal-fall)/9,.16,1):clamp((goal-fall)/22,.05,1)
 pace=v*settle;setFall(fall+pace*dt)
 if(mode===3&&finished())ending()
}
let heapKey=5
function sculpt(x,y,first){
 const k=clamp(Math.floor((x-mid)/sandPitch()+TRAY/2),0,TRAY-1),h=clamp((sandBase()-y)/(CAP*grain()),0,1)
 const a=first?k:pointer.k,from=first?h:pointer.h
 if(first)stroked=[]
 for(let j=Math.min(k,a);j<=Math.max(k,a);j++)heap[j]=k===a?h:from+(h-from)*(j-a)/(k-a)
 for(const step=a<=k?1:-1,end=k+step,j={v:a};j.v!==end;j.v+=step)stroked=[...stroked.filter(i=>i!==j.v),j.v]
 heap=level(heap,stroked)
 pointer.k=k;pointer.h=h;pile=null
 if(!shaped){shaped=true;sandUI()}
 dirty=true
}
function sandKey(x,y){
 falling=false
 if(fall){setFall(Math.round(fall)+y+x);return}
 heapKey=clamp(heapKey+x,0,TRAY-1)
 if(y){heap[heapKey]+=.1*y;heap=level(heap,[heapKey]);pile=null;shaped=true}
 sandUI()
}
// Another pile falls under the line the visitor has just fitted.
function anotherPile(){
 if(falling)return
 const {shape,rows}=OTHERS[other++%OTHERS.length],lean=shape.reduce((a,h,i)=>a+h*(i-5),0)
 // Always on the far side of the line, so that both numbers have work to do.
 heap=lean*mu>0?shape.slice().reverse():shape.slice()
 leaving=[getPile(),fall];tries++
 pile=null;goal=rows;fall=0;pace=0;landing=9;near=0;touched=false;wait=.9
 if(reduced)setFall(goal)
 else{falling=true;stamp=performance.now()}
 dirty=true;ending()
}
// The visitor's own pile waits in the third room while others are tried.
function keepPile(){own={heap,pile:getPile(),former,turn,shaped,at:fall}}
function takePile(){
 if(own)({heap,pile,former,turn,shaped}=own)
 goal=FALL;fall=own?own.at:0;own=null
}
function bindSand(){
 $('#another').onclick=anotherPile
 $('#fall').oninput=e=>{falling=false;pace=0;setFall(+e.target.value>=1000?FALL:fallOf(+e.target.value))}
 $('#fall').onkeydown=e=>{
  if(!e.key.startsWith('Arrow'))return
  e.preventDefault();falling=false;setFall(Math.round(fall)+(['ArrowRight','ArrowUp'].includes(e.key)?1:-1))
 }
 $('#release').onclick=()=>{
  if(finished()){restack(true);return}
  if(reduced){setFall(FALL);return}
  falling=!falling;paused=false;stamp=performance.now();sandUI()
 }
 $('#restack').onclick=()=>restack(false)
}

// The visitor lays one curve over their own pile. Its area always equals the
// pile's; only its position and its width can be moved. Within a tenth of the
// pile's own width, the summits also agree to about a tenth.
function fitted(){
 const {mean,sd:s}=getPile().moments(goal)
 return finished()&&touched&&Math.abs(mu*UNIT-mean)<.12*s&&Math.abs(sd*UNIT/s-1)<.1
}
// The line warms as it approaches, before the match itself.
function warmth(){
 if(!finished())return 0
 const {mean,sd:s}=getPile().moments(goal)
 return .4*clamp(1-Math.hypot(mu-mean/UNIT,sd-s/UNIT)/.6,0,1)
}
function exchange(){
 if(wait<=.6||!leaving){
  const a=clamp((.6-wait)/.3,0,1)
  ctx.save();ctx.translate(0,-(1-a)*18);sandBody(fall,a*.92);ctx.restore()
  return
 }
 const now=[pile,fall];[pile,fall]=leaving
 const a=clamp((wait-.6)/.3,0,1)
 ctx.save();ctx.beginPath();ctx.rect(0,0,W,sandBase());ctx.clip();ctx.translate(0,(1-a)*18);sandBody(fall,a*.92);ctx.restore()
 ;[pile,fall]=now
}
let near=0
function curveDraw(){
 const leave=ease(clamp(dissolve*2,0,1)),mix=ease(clamp(dissolve*2-1,0,1)),unit=sandPitch()*UNIT,b=sandBase(),q=getPile()
 const scale=q.total/UNIT*grain(),yOf=z=>b-scale*phi(z,mu,sd),X=z=>mid+unit*z,cx=X(mu),peak=yOf(mu)
 geometry={unit,cx,y:peak,sy:yOf(mu+sd),floor:b}
 if(mix>0){
  const r=cv.getBoundingClientRect(),style=document.body.style
  style.setProperty('--gx',r.x+cx+'px');style.setProperty('--gy',r.y+peak+'px')
 }
 if(leave<1){
  ctx.save();ctx.globalAlpha=1-leave;streamPegs(1-leave);ctx.restore()
  if(wait>0)exchange();else sandBody(fall,(1-leave)*.92)
  ctx.save();ctx.globalAlpha=.62*(1-leave)*clamp((.6-wait)/.3,0,1);outline(q.rows[0],0,gold,[2,4],1.3);ctx.restore()
 }
 line(4,b,W-4,b,'#d5cba8ad',1.3)
 const contour=new Path2D()
 for(let i=0;i<=Math.ceil(W);i++)contour.lineTo(i,yOf((i-mid)/unit))
  const under=new Path2D(contour);under.lineTo(W,b);under.lineTo(0,b);under.closePath()
 // The same amount of light always lies under the line.
 ctx.fillStyle='#fffbe6';ctx.globalAlpha=.17*(1-mix)*rise;ctx.fill(under);ctx.globalAlpha=1
 if(mix>0){
  ctx.fillStyle=jade(peak);ctx.globalAlpha=.21*mix;ctx.fill(under)
  const [l,r]=endpoints(),a=X(l),c=X(r)
  ctx.save();ctx.beginPath();ctx.rect(a,peak-2,c-a,b-peak+3);ctx.clip();ctx.globalAlpha=.75*mix;ctx.fill(under);ctx.restore()
  ctx.globalAlpha=mix
  for(const z of [l,r]){const u=X(z);line(u,yOf(z),u,b,'#8ce6d385',1);dot(u,b,3,mint)}
  ctx.globalAlpha=1
 }
 if(figures)for(let i=-3;i<=3;i++){line(X(i),b,X(i),b+5,'#a2cebfaa');dot(X(i),b+15,10,'#082c2dee');label(i*UNIT,X(i),b+15,dim,14,'center','Georgia')}
 ctx.save()
 const glow=Math.max(near,showMachine?warmth():0)*(1-leave)
 if(glow){ctx.shadowColor='#fff3c8';ctx.shadowBlur=18*glow}
 const ends=ctx.createLinearGradient(0,0,W,0)
 ends.addColorStop(0,'#f6f6e900');ends.addColorStop(.06,white);ends.addColorStop(.94,white);ends.addColorStop(1,'#f6f6e900')
 ctx.globalAlpha=rise;ctx.strokeStyle=ends;ctx.lineWidth=2.3+.9*glow;ctx.stroke(contour);ctx.restore()
 ctx.save();ctx.shadowColor='#002021';ctx.shadowBlur=4
 // Handles recede where a falling bead crosses them; its landing is the outcome.
 const moving=mix===1&&particleTime>0&&!pointer&&!reduced
 const px=X(mu+sd*particleZ),u=Math.min(1,particleTime/1.95),py=8+(b-14)*u*u
 for(let j=-1;j<=1;j++){
  const z=mu+j*sd,x=X(z),y=yOf(z)
  if(mix<1&&(pointer?.action==='mean'&&!j||pointer?.action==='spread'&&j)){ctx.globalAlpha=1-mix;ctx.setLineDash([3,4]);line(x,b,x,y,'#f6f6e9aa');ctx.setLineDash([]);ctx.globalAlpha=1}
  if(moving)ctx.globalAlpha=.15+.85*ease(clamp((Math.hypot(x-px,y-py)-10)/12,0,1))
  if(mix<1){
   ctx.globalAlpha=rise
   if(j){dot(x,y,11,'#0a2f30aa');gem(x,y,7.5,pearl);ctx.beginPath();ctx.arc(x,y,10.5,0,7);stroke(mint,1.6)}
   else{dot(x,y,12,'#0a2f30aa');lightBall(x,y,{r:6.5,detail:1});ctx.beginPath();ctx.arc(x,y,10.5,0,7);stroke(gold,1.6)}
  }else{ctx.beginPath();ctx.arc(x,y,j?7.5:8,0,7);stroke('#092c2e',4);stroke(j?mint:gold,2.4)}
  ctx.globalAlpha=1
 }
 if(moving){
  ctx.shadowBlur=0
  if(u<1){line(px,py-22*u,px,py,'#f5cc7b7d',1.5);dot(px,py,5.9,'#092c2e');lightBall(px,py,{r:4.7,detail:0})}
  else{
   const [l,r]=endpoints(),z=mu+sd*particleZ,hit=z>=l&&z<=r
   dot(px,py,6,'#032426');gem(px,py,4.7,hit?sun:pearl)
   if(hit){ctx.beginPath();ctx.arc(px,py,8,0,7);stroke(gold,1.2)}
  }
 }
 ctx.restore()
}
