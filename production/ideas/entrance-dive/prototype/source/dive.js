// ここから潜る動き。d=0 が水面、d=1 が影の原郷の全景。
const deep=document.querySelector('iframe'),ui=document.querySelectorAll('#brand,nav,footer'),door=document.getElementById('dive'),calm=matchMedia('(prefers-reduced-motion: reduce)')
const clamp01=v=>max(0,min(1,v)),ease=v=>(v=clamp01(v),v*v*(3-2*v))
let d=0,course=0,aim=null,aimAt=0,geo=null,deepT=0,there=false,ready=false,targets=null,origin=[.5,.5],hold=0,press=null,wheelSign=0,lean=1
const tell=(type,more)=>deep.contentWindow.postMessage({type,...more},'*')
const rgbOf=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16))
const blend=(stops,u)=>{let i=0;while(i<stops.length-2&&u>stops[i+1][0])i++;const [a,x]=stops[i],[b,y]=stops[i+1],k=clamp01((u-a)/(b-a));return 'rgb('+x.map((v,j)=>Math.round(mix(v,y[j],k)))+')'}
const ramp=list=>list.map(([u,h])=>[u,rgbOf(h)])
// 明るさは左上へ引いていき、影の原郷の光源になる。暗さは右下から満ちる。
const sky=[
 [0,ramp([[0,'#f1eee4'],[.34,'#f3d3a6'],[.62,'#d08a72'],[.9,'#8f5868'],[1,'#8f5868']])],
 [.36,ramp([[0,'#f1eee4'],[.24,'#ecc79c'],[.46,'#b9707a'],[.75,'#4c2c53'],[1,'#3a2045']])],
 [.8,ramp([[0,'#f1eee4'],[.18,'#dfb294'],[.38,'#85506f'],[.62,'#241832'],[1,'#1a142b']])],
 [1,ramp([[0,'#f1eee4'],[.16,'#cfa08f'],[.34,'#643f66'],[.56,'#100e26'],[1,'#0b0c1d']])]]
const strand=[ramp([[0,'#a99e83'],[.3,'#fff1d6'],[.6,'#ffc48c'],[1,'#ffc48c']]),ramp([[0,'#a99e83'],[.3,'#fff1d6'],[.6,'#c5b7ff'],[1,'#c5b7ff']])]
const fishInk=ramp([[0,'#1a211f'],[.4,'#2a1a2c'],[.62,'#ffbd82'],[1,'#ffd9a6']])
const redInk=ramp([[0,'#d64019'],[1,'#ff6a45']])
function sprite(a,b){const s=document.createElement('canvas');s.width=s.height=64;const q=s.getContext('2d'),r=q.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,a);r.addColorStop(1,b);q.fillStyle=r;q.fillRect(0,0,64,64);return s}
const amber=sprite('rgba(255,170,100,.85)','rgba(255,120,70,0)'),ember=sprite('rgba(255,90,60,.95)','rgba(255,60,40,0)'),lamp=sprite('rgba(255,226,170,.9)','rgba(255,150,105,0)')
const toScreen=(x,y)=>portrait?[y*K,x*K]:[x*K,y*K]
function orbit(i,a,t,k=0){
 const {cx,cy,unit}=geo,tilt=.49+.024*sin(i*2),lift=(i%3-1)*.42*unit,R=unit*geo.tiers[i].r+unit*k*.11
 const r=.018*sin(i*3+t*.023),q=(geo.portrait?-1.16:-.32)+.035*sin(.037*t)
 let x=cos(a)*R,y=sin(a)*R*tilt
 ;[x,y]=[x*cos(r)-y*sin(r),x*sin(r)+y*cos(r)+lift]
 return [cx+x*cos(q)-y*sin(q),cy+x*sin(q)+y*cos(q)]
}
const spun=(i,a,t)=>a+t*(i%2?.018:-.012)/Math.sqrt(geo.tiers[i].r/9)+i*.45
// 魚と灯りを、中心から見た向きの順に組にする。道が交わりにくく、一匹ずつ目で追える。
function pairUp(){
 const lights=[]
 geo.tiers.forEach((tier,i)=>tier.points.forEach(([a,k])=>{
  const [x,y]=orbit(i,spun(i,a,deepT),deepT)
  if(x>-20&&x<W+20&&y>-20&&y<H+20)lights.push({i,a,k,angle:atan2(y-geo.cy,x-geo.cx)})
 }))
 if(!lights.length)return
 lights.sort((a,b)=>a.angle-b.angle)
 const order=A.map(f=>{const [x,y]=toScreen(f.x,f.y);return [f,atan2(y-geo.cy,x-geo.cx)]}).sort((a,b)=>a[1]-b[1])
 targets=new Map(order.map(([f],n)=>[f,lights[Math.floor(n*lights.length/order.length)]]))
}
function hole(){
 if(hold<=0||!press)return
 const r=(26+62*ease(hold))*(1-ease(d/.16)),x=p?p.x:press.x,y=p?p.y:press.y
 if(r<1)return
 const cut=g.createRadialGradient(x,y,0,x,y,r)
 const a=ease(hold*5)
 cut.addColorStop(0,'rgba(0,0,0,'+.93*a+')');cut.addColorStop(.55,'rgba(0,0,0,'+.8*a+')');cut.addColorStop(1,'rgba(0,0,0,0)')
 g.save();g.globalCompositeOperation='destination-out';g.fillStyle=cut;g.beginPath();g.arc(x,y,r,0,T);g.fill();g.restore()
}
// 輪の上の点。細かさは、伸びた直線部分と丸い端の両方で足りるように混ぜてある。
const around=(()=>{
 const half=[];for(let i=0;i<=96;i++){if(i%2===0)half.push(PI*i/96);half.push(Math.acos(max(-1,min(1,Math.atanh((1-i/48)*Math.tanh(2.2))/2.2))))}
 half.sort((a,b)=>a-b);const one=half.filter((a,i)=>!i||a-half[i-1]>.002)
 return [...one.slice(0,-1),...one.slice(0,-1).map(a=>a+PI)].map(a=>{const c=cos(a),s=sin(a);return {c,s,g:Math.tanh(2.2*c)/Math.tanh(2.2),w:Math.tanh(3*s)/Math.tanh(3)}})
})()
const waveAt=(j,x)=>{const l=paths[j],q=max(0,min(l.length-1.001,(x+2)/2)),i=q|0;return l[i]+(q-i)*(l[i+1]-l[i])}
function orbitLoop(path,tier,rank,start,near,zoom,mid){
 const {unit}=geo,k=rank%5-2,R=unit*geo.tiers[tier].r+unit*k*.11,Q=R*(.49+.024*sin(tier*2)),lift=(tier%3-1)*.42*unit
 const u=ease(start),open=ease(start*1.75),stretch=max(W,H)*.78*(1-ease((start-.12)/.88)),scale=K*zoom
 // 軸の向きと中心。最後は影の原郷の軌道とぴったり重なる。
 const q=(geo.portrait?-1.16:-.32)+.035*sin(.037*deepT),turn=mix(portrait?-PI/2:0,q+.018*sin(tier*3+deepT*.023),u)
 const [ox,oy]=near(0,0),axis=portrait?(geo.cy-oy)/scale:(geo.cx-ox)/scale,b0=-95+7.5*mid
 const [mx,my]=near(...toScreen(axis,b0)),X=mix(mx,geo.cx-lift*sin(q),u),Y=mix(my,geo.cy+lift*cos(q),u)
 const C=cos(turn),D=sin(turn),dir=portrait?-1:1,offset=7.5*rank
 // 画面の外の部分は線を引かない。
 let out=true
 for(let i=0;i<=around.length;i++){const e=around[i%around.length]
  const along=R*e.c+stretch*e.g
  let across=open*Q*e.s
  if(open<1){const b=b0+(e.s<0?-offset:offset),wave=waveAt(e.s<0?mid-rank:mid+rank,axis+dir*along/scale)-b;across+=(1-open)*scale*(offset*e.w+wave*e.w*e.w)}
  const x=X+along*C-across*D,y=Y+along*D+across*C
  const off=x<-160||x>W+160||y<-160||y>H+160
  i&&!(off&&out)?path.lineTo(x,y):path.moveTo(x,y)
  out=off
 }
}
// 潜る絵は専用の幕に、少し粗く描く。水面の画面は作り直さないので、行き来の瞬間に途切れない。
const veil=document.getElementById('veil'),v2=veil.getContext('2d')
function fit(){const D=min(1.4,cap,devicePixelRatio);veil.width=Math.floor(W*D);veil.height=Math.floor(H*D)}
let under=null
function diveFrame(){
 // 水面のすぐ近くは水面の画面にそのまま描き、同じ絵の幕を重ねながら引き継ぐ。
 if(d>.035)divePaint(veil,v2)
 if(d<.065)divePaint(canvas,g)
}
function divePaint(canvas,brush){
 const keep=g;g=brush
 const P=[origin[0]*W,origin[1]*H],zoom=1+1.35*ease(d/.7),m0=(d-.2)/.62
 const drift=ease(d/.7),near=(x,y)=>[mix(P[0],W/2,drift*.5)+(x-P[0])*zoom,mix(P[1],H/2,drift*.5)+(y-P[1])*zoom]
 const dpr=canvas.width/W
 g.save();g.setTransform(dpr,0,0,dpr,0,0)
 const field=g.createLinearGradient(0,0,W,H);for(const [at,stops] of sky)field.addColorStop(at,blend(stops,d))
 g.fillStyle=field;g.fillRect(0,0,W,H)
 // 水面の紙をそのまま重ね、潜るにつれて溶かす。d=0 では水面の絵と完全に一致する。
 const melt=ease(d/.2)
 if(melt<1){
  const [x,y]=near(0,0),flat=()=>g.setTransform(dpr*zoom,0,0,dpr*zoom,dpr*x,dpr*y)
  g.save();flat();g.globalAlpha=1-melt;g.drawImage(paper,0,0,W,H);g.globalAlpha=1
  g.scale(K,K);if(portrait)g.transform(0,1,1,0,0,0)
  if(d<.12){under=()=>{flat();g.drawImage(grain,0,0,W,H)};waves();under=null}
  hole();g.restore()
 }
 g.globalCompositeOperation='lighter'
 const glow=ease((d-.12)/.5)*(1-.25*ease((d-.8)/.2)),gr=W*.75
 g.globalAlpha=glow*.34;g.drawImage(lamp,-.04*W-gr,H*.14-gr,gr*2,gr*2);g.globalAlpha=1
 g.globalCompositeOperation='source-over'
 // 砂紋: 中心から同じだけ離れた上下の二本を、画面の外でつながった長い輪とみなす。
 // 輪は最初から閉じているので、縮んで軌道になる途中にも継ぎ目や角ができない。
 const n=paths.length,mid=(n-1)>>1,batch=[new Path2D(),new Path2D()],stride=max(4,Math.round(paths[0].length/72))
 const trace=(path,line)=>{for(let q=0;q<line.length+stride;q+=stride){const i=min(q,line.length-1),[x,y]=near(...toScreen(i*2-2,line[i]));q?path.lineTo(x,y):path.moveTo(x,y)}}
 for(let rank=0;rank<=mid;rank++){
  const tier=Math.floor(rank/5),path=batch[tier%3===1?1:0],start=m0*1.25-rank*.0055
  if(start<=0||tier>=geo.tiers.length){trace(path,paths[mid-rank]);if(rank&&paths[mid+rank])trace(path,paths[mid+rank]);continue}
  orbitLoop(path,tier,rank,start,near,zoom,mid)
 }
 g.lineWidth=mix(1.15,.8,ease(d))
 batch.forEach((b,i)=>{g.strokeStyle=blend(strand[i],d);g.globalAlpha=melt*mix(.75,.34,ease(d*1.3));g.stroke(b)})
 // 水面を抜ける輪。触れた場所から広がり、画面の外へ出る。
 for(let i=0;i<3;i++){
  const u=(d-i*.045)/.42;if(u<=0||u>=1)continue
  const r=Math.pow(u,1.5)*hypot(W,H)*1.05
  g.globalAlpha=(1-u)*min(1,u*8)*[.9,.5,.3][i];g.strokeStyle='#fffaf0';g.lineWidth=1+7*u*(1-i*.25)
  g.beginPath();g.arc(...near(...P),r,0,T);g.stroke()
 }
 g.globalAlpha=1
 const m=clamp01(m0),lit=ease((d-.42)/.22),dots=[new Path2D(),new Path2D(),new Path2D()],ink=blend(fishInk,d),red=blend(redInk,d),bodies=[]
 if(lit>0)g.globalCompositeOperation='lighter'
 for(const f of A){
  const o=targets?.get(f);let [x,y]=near(...toScreen(f.x,f.y)),turn=0
  const u=ease(m*1.3-(f.h/T)*.3)
  if(u>0&&(o||f.red)){
   const to=f.red?geo.red:orbit(o.i,spun(o.i,o.a,deepT),deepT)
   const a=atan2(y-geo.cy,x-geo.cx),b=atan2(to[1]-geo.cy,to[0]-geo.cx),R=hypot(x-geo.cx,y-geo.cy),Q=hypot(to[0]-geo.cx,to[1]-geo.cy)
   const delta=atan2(sin(b-a),cos(b-a)),w=mix(R,Q,u)
   turn=u*delta;x=geo.cx+w*cos(a+turn);y=geo.cy+w*sin(a+turn)
  }
  if(x<-90||x>W+90||y<-90||y>H+90)continue
  const len=f.len*K*zoom*(1-.94*ease(u*1.15)),bright=o?.35+.65*o.k:1
  if(lit>0){const r=(f.red?30:3+9*bright)*mix(1.5,1,u);g.globalAlpha=lit*(f.red?1:.55*bright);g.drawImage(f.red?ember:amber,x-r,y-r,2*r,2*r)}
  if(len>2.4)bodies.push([x,y,(portrait?PI/2-f.d:f.d)+turn,len,mix(1,.45+.55*bright,lit),f.red])
  else if(f.red)bodies.push([x,y,0,0,1,true])
  else{const p=dots[min(2,(bright-.35)*4.6|0)],r=.6+1.1*bright;p.moveTo(x+r,y);p.arc(x,y,r,0,T)}
 }
 g.globalCompositeOperation='source-over'
 g.fillStyle=ink
 dots.forEach((p,i)=>{g.globalAlpha=mix(1,[.7,.82,.94][i],lit);g.fill(p)})
 for(const [x,y,a,len,alpha,isRed] of bodies){
  g.globalAlpha=alpha;g.fillStyle=isRed?red:ink
  if(!len){g.beginPath();g.arc(x,y,3,0,T);g.fill();continue}
  const C=cos(a)*len*dpr,D=sin(a)*len*dpr;g.setTransform(C,D,-D,C,x*dpr,y*dpr);g.fill(fish)
 }
 g.restore();g=keep
}
function chrome(){
 const v=1-ease(d*5)
 for(const e of ui){e.style.opacity=v;e.inert=d>.12}
 if(d>.02&&!panel.hidden)$('info').click()
 // 同じ場所のひとつのボタンが、水面では「潜る」、影の原郷では「浮かぶ」になる。
 const below=d>.5;if(door.classList.contains('below')!==below){door.classList.toggle('below',below);door.querySelector('span').textContent=below?'浮かぶ':'潜る'}
 door.style.opacity=below?ease((d-.86)/.14):v;door.inert=d>.12&&d<1
 if(calm.matches){canvas.style.opacity=1-d;veil.style.opacity=0}
 else{
  // 水面の画面は、見えない間も指やホイールを受け取る。
  canvas.style.opacity=d<.065?1:0
  veil.style.opacity=d<.065?ease((d-.035)/.03):1-ease((d-.74)/.26)
 }
 canvas.style.visibility=d>=1?'hidden':'visible'
}
function moveD(v){
 if(!geo||!ready)return
 const was=d;d=clamp01(v)
 if(was===0&&d>0){targets=null;pairUp()}
 if(d>=1&&!there){there=true;course=0;aim=null;hold=0;press=null;held=false;p=null;deep.style.pointerEvents='auto';deep.inert=false;tell('arrive');deep.focus({preventScroll:true})}
 if(d<=0&&was>0){course=0;aim=null}
 chrome()
}
function dive(x=W/2,y=H/2){if(d===0)origin=[x/W,y/H];aim=null;course=1}
function surface(){if(!there)return;there=false;deep.style.pointerEvents='none';deep.inert=true;tell('cover');origin=[.5,.5];aim=null;course=-1;wheelSign=-1;lean=-1;moveD(.9999);canvas.focus?.({preventScroll:true})}
function advance(dt,now){
 if(press&&held&&d===0){
  hold=press.still?min(1,hold+dt/1.5):max(.12,hold-dt*1.6)
  if(hold>=1){const [x,y]=toScreen(press.x,press.y);dive(x,y)}
 }else if(hold>0&&d===0){hold-=dt*2.6;if(hold<=0){hold=0;press=null}}
 if(aim!==null){
  moveD(Math.abs(aim-d)<.002?aim:d+(aim-d)*(1-exp(-dt*11)))
  if(aim!==null&&now-aimAt>280){course=lean>0&&d>.2?1:-1;aim=null}
 }else if(course)moveD(d+course*dt/(calm.matches?.5:course>0?4.2:3))
}
// 「浮かぶ」の場所を先に空けておく。着いてから空けると、影の原郷の絵が動いてしまう。
const room=()=>tell('room',{room:H-door.getBoundingClientRect().top})
addEventListener('message',e=>{
 if(e.source!==deep.contentWindow)return
 const m=e.data||{}
 if(m.type==='geometry'){geo=m;if(d>0&&d<1)pairUp()}
 if(m.type==='time')deepT=m.t
 if(m.type==='ready'){ready=true;room()}
 if(m.type==='surface')surface()
})
canvas.addEventListener('wheel',e=>{
 e.preventDefault();if(there||!geo)return
 const now=performance.now(),v=e.deltaY*(e.deltaMode?20:1)
 // 水面ではどちらに回しても潜る。途中で逆に回すと引き返す。
 if(d===0){if(Math.abs(v)<2)return;wheelSign=Math.sign(v);origin=[e.clientX/W,e.clientY/H];aim=0}
 course=0;lean=Math.sign(v*wheelSign)||lean;aim=clamp01((aim??d)+v*wheelSign*.0009);aimAt=now
},{passive:false})
const touches=new Map();let span=0
canvas.addEventListener('pointerdown',e=>{
 touches.set(e.pointerId,[e.clientX,e.clientY])
 if(touches.size===2){const [a,b]=[...touches.values()];span=hypot(a[0]-b[0],a[1]-b[1]);press=null;hold=0;held=false;p=null;if(d===0)origin=[(a[0]+b[0])/2/W,(a[1]+b[1])/2/H];return}
 if(d>0)return
 press={x:p.x,y:p.y,cx:e.clientX,cy:e.clientY,still:true}
 const red=A.find(f=>f.red)
 if(red&&hypot(red.x-p.x,red.y-p.y)<26)dive(e.clientX,e.clientY)
})
canvas.addEventListener('pointermove',e=>{
 if(touches.has(e.pointerId))touches.set(e.pointerId,[e.clientX,e.clientY])
 if(touches.size===2){held=false;p=null;const [a,b]=[...touches.values()],l=hypot(a[0]-b[0],a[1]-b[1]);if(span){course=0;wheelSign=1;lean=Math.sign(l-span)||lean;aim=clamp01((aim??d)+(l-span)/min(W,H)*.8);aimAt=performance.now()}span=l}
 else if(press&&p){if(hypot(e.clientX-press.cx,e.clientY-press.cy)>12){press.still=false;press.cx=e.clientX;press.cy=e.clientY;press.x=p.x;press.y=p.y;press.at=performance.now()}else if(performance.now()-(press.at||0)>250)press.still=true}
})
for(const n of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(n,e=>{touches.delete(e.pointerId);if(touches.size<2)span=0})
setInterval(()=>{if(press&&!press.still&&held&&performance.now()-(press.at||0)>400)press.still=true},150)
door.onclick=()=>there?tell('leave'):dive()
// 解説文だけは選べる。ほかの場所に触れたら、残っている選択を消す。
document.addEventListener('pointerdown',e=>{if(!e.target.closest?.('article'))getSelection()?.removeAllRanges()},true)
// 描画が追いつかない端末では、線の細かさを少し落として動きを優先する。
let cap=2,slow=0,seen=0
function quality(now,gap){
 if(there||document.hidden||gap>400){slow=seen=0;return}
 seen++;if(gap>24)slow++
 if(seen<24)return
 if(slow>15&&cap>1.25&&d===0){cap=cap>1.5?1.5:1.25;resample()}
 slow=seen=0
}
function resample(){
 const D=min(cap,devicePixelRatio)*K
 if(Math.abs(paper.width-Math.floor(W*D/K))<2)return
 canvas.width=paper.width=W*D/K;canvas.height=paper.height=H*D/K
 c.setTransform(D,0,0,D,0,0);g.setTransform(D,0,0,D,0,0)
 if(portrait){c.transform(0,1,1,0,0,0);g.transform(0,1,1,0,0,0)}
 background();fit();paint()
}
