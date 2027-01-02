'use strict'
// A pile is a row of integer grain counts. Crossing one row of pegs, every
// grain flips its own fair coin: half a box to the left or to the right.
// The counts are never fitted, smoothed or rescaled; rewinding replays them.
const TRAY=11, FALL=100, SPAN=37, CAP=1000, UNIT=5
const SHAPES=[
 [.97,.97,.4,.4,.4,.66,.4,.4,.4,.97,.97],
 [.1,.14,.2,.26,.34,.42,.52,.62,.74,.86,.98],
 [.9,.9,.9,0,0,0,0,.5,.5,.5,.5],
 [.8,.8,.8,.8,.8,.8,.8,.8,.8,.8,.8]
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
if(typeof module!=='undefined')module.exports={Pile,TRAY,FALL,SPAN,CAP,UNIT,SHAPES}

if(typeof document!=='undefined'){
 var heap=SHAPES[0].slice(),pile=null,former=null,fall=0,falling=false,pace=0,shaped=false,turn=0,lattice=null
}
const finished=()=>fall===FALL
const sandPitch=()=>W/SPAN
const sandBase=()=>H*.8
const grain=()=>H*.7/CAP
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
  for(let i=0;i<rows;i++)for(let j=-20;j<=20;j++)brassPin(g,mid+(j+(i%2)/2)*p,(i+.5)*s,r,0)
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
   stroke(gold,Math.max(.7,sandPitch()*.07))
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
 if(end>base)paint(base,end,strength)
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
 stroke('#052a2a99',3.6);stroke(gold,1.5)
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
  const tint=Math.sin(Math.PI*t)*(.2+.8*calm)
  const layer=(colour,both)=>{
   ctx.beginPath()
   for(let j=0;j<xs.length-1;j++){
    const c=(xs[j]+xs[j+1])/2,i=Math.floor(c+t/2),k=Math.floor(c-t/2)
    const low=(l[i]||0)*g,high=((a[k]||0)-(l[k]||0))*g,x=x0+xs[j]*p,w=(xs[j+1]-xs[j])*p+.4
    if(both)ctx.rect(x,b-low-high,w,low+high);else if(high)ctx.rect(x,b-low-high,w,high)
   }
   ctx.fillStyle=colour;ctx.fill()
  }
  layer(fill,true)
  const warm=ctx.createLinearGradient(0,b-H*.66,0,b)
  warm.addColorStop(0,'#ffeab8');warm.addColorStop(.6,'#e2b06a');warm.addColorStop(1,'#a26d37')
  ctx.globalAlpha=alpha*tint*.8;layer(warm,false)
  ctx.globalAlpha=alpha;layer(grit(),true)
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
 const land=clamp(fall-FALL+3,0,3)/3
 if(land){ctx.globalAlpha=land;line(4,b,W-4,b,'#d5cba8ad',1.3);ctx.globalAlpha=1}
 if(fall===0&&!shaped){
  const y=Math.min(H-17,b+H*.1),s='なぞって形を変える',hw=86
  ctx.fillStyle='#092e2ef5';ctx.beginPath();ctx.roundRect(mid-hw,y-15,2*hw,30,15);ctx.fill();label(s,mid,y,gold,15)
 }
}
const slideOf=f=>Math.sqrt(f/FALL)*1000
const fallOf=v=>FALL*(v/1000)**2
function sandWords(){
 if(fall===0)return shaped?['これも、<br>丸い山になる？','形が決まったら、釘の上へ。']:['入口を広げ、<br>好きな形に積む。','でこぼこの山も、釘を落ちると丸くなる？']
 if(finished())return former?['また、<br>丸い山になった。','紫は前の山。積んだ形は、もうどちらにも残っていない。']:['でこぼこは、<br>どこへ消えた？','点線が、積んだ形。別の形なら、別の山になる？']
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
 fall=clamp(f,0,FALL);getPile().reach(Math.min(FALL,Math.ceil(fall)))
 if(finished())falling=false
 sandUI()
}
function restack(fresh){
 if(fresh){former=pile;turn++;heap=SHAPES[turn%SHAPES.length].slice();shaped=false}
 pile=null;fall=0;falling=false;pace=0;sandUI()
}
function animateSand(dt){
 if(!falling){if(pace){pace=Math.max(0,pace-90*dt);dirty=true}return}
 // Slow enough to follow the first splits, then the same rule speeds up.
 const v=.62+.3*fall,settle=clamp((FALL-fall)/16,.16,1)
 pace=v*settle;setFall(fall+pace*dt)
}
let heapKey=5
function sculpt(x,y,first){
 const k=clamp(Math.floor((x-mid)/sandPitch()+TRAY/2),0,TRAY-1),h=clamp((sandBase()-y)/(CAP*grain()),0,1)
 const a=first?k:pointer.k,from=first?h:pointer.h
 for(let j=Math.min(k,a);j<=Math.max(k,a);j++)heap[j]=k===a?h:from+(h-from)*(j-a)/(k-a)
 // A drop needs at least a small heap.
 if(heap.every(v=>v<.06))heap[k]=.06
 pointer.k=k;pointer.h=h;pile=null
 if(!shaped){shaped=true;sandUI()}
 dirty=true
}
function sandKey(x,y){
 falling=false
 if(fall){setFall(Math.round(fall)+y+x);return}
 heapKey=clamp(heapKey+x,0,TRAY-1)
 if(y){heap[heapKey]=clamp(heap[heapKey]+.1*y,0,1);if(heap.every(v=>v<.06))heap[heapKey]=.1;pile=null;shaped=true}
 sandUI()
}
function bindSand(){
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
// pile's; only its position and its width can be moved.
function fitted(){
 const {mean,sd:s}=getPile().moments(FALL)
 return Math.abs(mu-mean/UNIT)<.075&&Math.abs(sd-s/UNIT)<.07
}
let near=0
function curveDraw(){
 const mix=ease(dissolve),unit=sandPitch()*UNIT,b=sandBase(),q=getPile();q.reach(FALL)
 const scale=q.total/UNIT*grain(),yOf=z=>b-scale*phi(z,mu,sd),X=z=>mid+unit*z,cx=X(mu),peak=yOf(mu)
 geometry={unit,cx,y:peak,sy:yOf(mu+sd),floor:b}
 if(mix>0){
  const r=cv.getBoundingClientRect(),style=document.body.style
  style.setProperty('--gx',r.x+cx+'px');style.setProperty('--gy',r.y+peak+'px')
 }
 if(mix<1)sandBody(FALL,(1-mix)*.9)
 line(4,b,W-4,b,'#d5cba8ad',1.3)
 const contour=new Path2D()
 for(let i=0;i<=Math.ceil(W);i++)contour.lineTo(i,yOf((i-mid)/unit))
 if(mix>0){
  const under=new Path2D(contour);under.lineTo(W,b);under.lineTo(0,b);under.closePath()
  ctx.fillStyle=jade(peak);ctx.globalAlpha=.21*mix;ctx.fill(under)
  const [l,r]=endpoints(),a=X(l),c=X(r)
  ctx.save();ctx.beginPath();ctx.rect(a,peak-2,c-a,b-peak+3);ctx.clip();ctx.globalAlpha=.75*mix;ctx.fill(under);ctx.restore()
  ctx.globalAlpha=mix
  for(const z of [l,r]){const u=X(z);line(u,yOf(z),u,b,'#8ce6d385',1);dot(u,b,3,mint)}
  ctx.globalAlpha=1
 }
 if(figures)for(let i=-3;i<=3;i++){line(X(i),b,X(i),b+5,'#a2cebfaa');label(i,X(i),b+15,dim,14,'center','Georgia')}
 ctx.save()
 const glow=near*(1-mix)
 if(glow){ctx.shadowColor='#fff3c8';ctx.shadowBlur=18*glow}
 ctx.strokeStyle=white;ctx.lineWidth=2.3+.9*glow;ctx.stroke(contour);ctx.restore()
 ctx.save();ctx.shadowColor='#002021';ctx.shadowBlur=4
 // Handles recede where a falling bead crosses them; its landing is the outcome.
 const moving=mix===1&&particleTime>0&&!pointer&&!reduced
 const px=X(mu+sd*particleZ),u=Math.min(1,particleTime/1.95),py=8+(b-14)*u*u
 for(let j=-1;j<=1;j++){
  const z=mu+j*sd,x=X(z),y=yOf(z)
  if(mix<1){ctx.globalAlpha=1-mix;ctx.setLineDash([3,4]);line(x,b,x,y,j?'#0b3b3bcc':'#3c2f12cc');ctx.setLineDash([]);ctx.globalAlpha=1}
  if(moving)ctx.globalAlpha=.15+.85*ease(clamp((Math.hypot(x-px,y-py)-10)/12,0,1))
  if(mix<1){
   if(j){dot(x,y,11,'#0a2f30aa');gem(x,y,7.5,pearl);ctx.beginPath();ctx.arc(x,y,10.5,0,7);stroke(mint,1.6)}
   else{dot(x,y,12,'#0a2f30aa');lightBall(x,y,{r:8,detail:1});ctx.beginPath();ctx.arc(x,y,11.5,0,7);stroke(gold,1.6)}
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
