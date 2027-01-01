// 場面を描く。状態 (下の S) を読むだけで、章の進行は story.js が決める。
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches
const S={
 tm:0,q:0,course:.8,width:null,     // 時刻、目の位置 (0=A, 1=B)、船の速さ、仮の長さ (null なら本当の長さ)
 show:'',                           // 描く実験: race / up / sync / star / chart
 shade:0,cruise:0,cw:1,bx:0,bw:1,run:1,  // 窓の幕、通りすぎる船、流れる基地
 ball:null,ghost:0,baseGhost:false,wide:0,moving:false,    // 投げた球、船で測った長さの点線、回り込み中
 fold:0,stack:0,now:null,tilt:0,nowB:0,marks:false, // 時空図
 target:null,inkAt:-9}
const now=()=>performance.now()/1000
const the=(z=S.q,tm=S.tm)=>frame(S.course,z,tm,S.width)

function rig(z,m){
 const yaw=Math.PI*ease((z-.12)/.80),sn=Math.sin(yaw),cs=Math.cos(yaw)
 const pitch=.48*sn**2,cp=Math.cos(pitch),sp=Math.sin(pitch)
 const far=Math.min(W*mix(.064,.057,S.wide),H*.096),close=Math.min(W*.121,H*.14)
 const size=mix(far,close,ease(z)),d=24-12*ease(z/.38)-6.35*ease((z-.6)/.4)
 const pass=mix(m.v*(m.t-m.up/2)-.5*S.wide,S.cruise,S.cw)
 const shift=-pass*(1-ease(z/.37)),cy=.46*H
 function p(x,y,depth=0){
  const a=x-shift,dy=y-1.5,r=sn*a+cs*depth,dist=d-cp*r-sp*dy,s=size*d/Math.max(.08,dist)
  return [W*.5+s*(cs*a-sn*depth),cy-s*(dy*cp-r*sp),dist,s]
 }
 const passing=mix(-S.course*(S.tm-3),S.bx,S.bw)
 return {p,cs,sn,mid:0,size,d,far,floor:-.44,foot:p(0,0),ceiling:p(0,3),
  baseX:mix(-pass,passing,ease(z/.55)),
  B:[-1.02*m.k,-.44,mix(-2.3,-2.68,ease(z))],baseK:mix(1,Math.sqrt(1-(S.run?S.course:0)**2),ease(z)),
  station:[mix(-pass,passing,ease(z/.55)),1.5,21]}
}
function resize(){
 W=glass.clientWidth;H=glass.clientHeight;if(!W||!H)return
 const d=Math.min(2,devicePixelRatio||1)
 glass.width=Math.round(W*d);glass.height=Math.round(H*d);C.setTransform(d,0,0,d,0,0)
 pix=H/166;h=art.height=166;w=art.width=Math.round(W/pix);P.imageSmoothingEnabled=false;skyBuild();sky.last=null
}
function badge(x,y,str,col){
 C.font='600 12px system-ui';const wide=C.measureText(str).width+16
 x=clamp(x,wide/2+5,W-wide/2-5);C.fillStyle='#050e21ed';C.fillRect(x-wide/2,y-11,wide,22);txt(str,x,y,col,'center',12)
}
// 星形のランプ。灯ると十字の光が伸びる。
function starLamp(x,y,u,on,at){
 const s=Math.max(2,Math.round(u/9)),c=on?'#fff3b8':'#526079'
 C.fillStyle=ink;C.fillRect(x-4*s,y-2*s,8*s,4*s);C.fillRect(x-2*s,y-4*s,4*s,8*s)
 if(on){C.save();C.globalAlpha=.30;C.fillStyle='#ffdf85';const g=(9+(calm?0:Math.sin(at*3)))*s;C.fillRect(x-g,y-s,2*g,2*s);C.fillRect(x-s,y-g,2*s,2*g);C.globalAlpha=.22;ring(x,y,7*s,'#ffe18b',true);C.restore()}
 C.fillStyle=c;C.fillRect(x-3*s,y-s,6*s,2*s);C.fillRect(x-s,y-3*s,2*s,6*s);if(on){C.fillStyle='#fff';C.fillRect(x-s,y-s,2*s,2*s)}
}
function lampBox(x,y,u,on,at){
 const s=Math.max(5,u*.24);C.fillStyle=ink;C.fillRect(x-s-2,y-s-2,2*s+4,2*s+4)
 if(on){C.save();C.globalAlpha=.3+(calm?0:.06*Math.sin(at*5));ring(x,y,s*3,'#ffcf7c',true);C.restore()}
 C.fillStyle=on?'#fff0b0':'#39465f';C.fillRect(x-s,y-s,2*s,2*s)
}
// 光の通った道。1秒ごとに目盛りを打つので、目盛りの数がそのまま秒数になる。
function trail(where,t,col,corners=[]){
 const f=calm?1:ease((now()-S.inkAt)/.34),stop=t*f,pts=[0,...corners.filter(c=>c<stop),stop].map(where)
 for(let i=1;i<pts.length;i++)segment(pts[i-1],pts[i],col,2)
 for(let n=0;n<=stop+1e-6;n++){const [x,y]=where(n);C.fillStyle=ink;C.fillRect(x-4,y-4,8,8);C.fillStyle=col;C.fillRect(x-2.5,y-2.5,5,5)}
}
function pips(x,y,n,total,col,label,right){
 const g=Math.min(11,(W*.47-26)/Math.max(10,Math.ceil(total))),len=24+Math.ceil(total)*g
 if(right)x-=len
 C.fillStyle='#050d20dd';C.fillRect(x-4,y-12,len+6,24);txt(label,x+9,y,col,'center',14)
 for(let i=0;i<Math.ceil(total-1e-6);i++){
  const room=Math.min(1,total-i),on=clamp(n-i,0,room),X=x+22+i*g,wide=g-2.5
  C.fillStyle='#34425e';C.fillRect(X,y-5,wide*room,10);C.fillStyle=col;C.fillRect(X,y-5,wide*on,10)
 }
}

function draw(at){
 const m=the(),r=rig(S.q,m),{p,foot,ceiling}=r,{v,t,l}=m,u=r.size
 const scroll=Math.round(ease((S.q-.12)/.8)*w*.98),blink=Math.floor(at*4)
 if(scroll!==sky.last||blink!==sky.blink){
  sky.last=scroll;sky.blink=blink;P.drawImage(sky,-scroll,0)
  for(let i=0;i<21;i++)if(Math.sin(at*1.5+i*4)>.66)star((w-scroll+rnd(i+12)*w)%w,rnd(i+3)*h,'#a4c6f2')
 }
 C.clearRect(0,0,W,H);C.imageSmoothingEnabled=false
 const dark=S.show==='chart'?S.fold:0
 if(r.cs<=0)base(r,at)
 if(S.shade>0){
  C.save();C.beginPath();C.rect(0,0,W,H*S.shade);C.clip();C.fillStyle='#101d32';C.fillRect(0,0,W,H)
  for(let j=0;j<H;j+=19){line(0,j,W,j,'#263955',2);line(0,j+2,W,j+2,'#091524')}
  line(0,H*S.shade-3,W,H*S.shade-3,gold,3);C.restore()
 }
 const k=l/REST
 vessel({...r,p:(x,y,z=0)=>p(x*k,y,z),B:[r.B[0]/m.k,r.B[1],r.B[2]],scale:k},m,at)
 if(r.cs>0)base(r,at)
 segment(p(-.49*k,3),p(.49*k,3),blue,3)
 const world=(X,y,s,z=0)=>p(X-v*t,y,z)   // 窓に固定した点
 const still=!S.moving
 if(S.ball){const c=p(S.ball.x*m.k,S.ball.y,-2.2);S.ball.px=c;const s=Math.max(3,c[3]*.13);C.fillStyle=ink;C.fillRect(c[0]-s-2,c[1]-s-2,2*s+4,2*s+4);C.fillStyle=red;C.fillRect(c[0]-s,c[1]-s,2*s,2*s);C.fillStyle='#ffd0bd';C.fillRect(c[0]-s*.6,c[1]-s*.6,s*.6,s*.6)}
 if(S.ghost>0&&S.q<.3){
  C.save();C.globalAlpha=S.ghost;const a=p(-3.5,-.44),b=p(3.5,3.6)
  C.strokeStyle=white;C.lineWidth=2;C.setLineDash([5,5]);C.strokeRect(a[0],b[1],b[0]-a[0],a[1]-b[1]);C.setLineDash([]);C.restore()
 }
 if(S.baseGhost&&r.cs<0&&still){
  const a=p(r.baseX-5.2,-.7,21),b=p(r.baseX+5.2,4.1,21);C.setLineDash([5,5]);C.lineWidth=2;C.strokeStyle=white;C.strokeRect(b[0],b[1],a[0]-b[0],a[1]-b[1]);C.setLineDash([])
 }
 if(S.show==='race')race(m,r,world,still)
 if(S.show==='up'||S.show==='star'){
  const line=s=>world(v*s,upAt(m,s).y,s)
  if(still)trail(line,t,blue,[m.top]);const a=upAt(m);spot(p(a.a,a.y),blue)
 }
 if(S.show==='star'){
  if(still)trail(s=>world(frontAt(m,s)+v*s,0,s),t,gold,[m.front])
  const end=p(l,.8);segment(p(l,0),end,gold,5);segment(p(l-.1,.75),p(l+.1,.75),gold,3)
  spot(p(frontAt(m),0),gold)
  const lit=S.tm>=6-1e-6&&Math.abs(frontAt(m))<.02
  starLamp(...p(0,S.q>.5?.62:.75).slice(0,2),u,lit,at)
 }
 if(S.show==='sync'||S.show==='chart'){
  const hitR=t>=m.rear-1e-6,hitF=t>=m.front-1e-6
  if(still&&!dark){trail(s=>world(rearStop(m,s)+v*s,0,s),Math.min(t,m.rear),gold);trail(s=>world(frontStop(m,s)+v*s,0,s),Math.min(t,m.front),gold)}
  lampBox(...p(-l,.78).slice(0,2),u,hitR,at);lampBox(...p(l,.78).slice(0,2),u,hitF,at)
  if(!hitR)spot(p(rearStop(m),0),gold);if(!hitF)spot(p(frontStop(m),0),gold)
 }
 if(S.show==='race'&&still){if(S.q<.5)pips(8,18,t,5,gold,'A');else pips(W-6,18,S.tm,3,blue,'B',true)}
 if(['up','sync','star'].includes(S.show)&&still&&!dark){
  const full=6
  if(S.q<.5){pips(8,18,t,full/m.k,gold,'A');pips(W-6,18,S.tm,full,blue,'B',true)}else pips(W-6,18,S.tm,full,blue,'B',true)
 }
 if(S.target&&still){
  const [x,y,R]=S.target(r,m);ring(x,y,R+(calm?0:2*Math.sin(at*4)),gold)
 }
 if(S.names){
  const [x]=p(0,1.5);if(x>20&&x<W-20)badge(x,p(0,3.6)[1]-20,'Bの船',blue);badge(H*.14,H*.70,'A',gold)
 }
 if(dark)chart(at,r,m)
}
function race(m,r,world,still){
 const {v,t}=m,z=1.5,q=S.q
 // 1目盛り = 光が1秒で進む距離。A の目では窓に、B の目では船に固定する。
 C.save();C.globalAlpha=Math.abs(2*q-1)**2
 for(let n=0;n<=5;n++){const a=q<.5?world(n,-.95,0,z):r.p(n,-.95,z),b=q<.5?world(n+1,-.95,0,z):r.p(n+1,-.95,z)
  if(n<5)segment(a,b,'#c9d8ee',2);line(a[0],a[1]-5,a[0],a[1]+5,'#c9d8ee',2)}
 C.restore()
 if(still)for(let s=1;s<=t+1e-6;s++){const a=world(s,0,s,z),y=world(s,-.95,s,z)[1];if(q<.5||s<=t){const X=q<.5?a:r.p(s,0,z);line(X[0],X[1],X[0],y,blue+'88',1,[2,3])}}
 const from=world(0,0,0,z),to=r.p(t-v*t,0,z);if(still&&t){segment(from,to,blue,2);for(let s=0;s<=t+1e-6;s++){const a=r.p(s-v*t,0,z);C.fillStyle=ink;C.fillRect(a[0]-4,a[1]-4,8,8);C.fillStyle=blue;C.fillRect(a[0]-2.5,a[1]-2.5,5,5)}}spot(to,blue,5)
 const ball=r.p(0,.62,z),s=Math.max(4,ball[3]*.16)
 C.fillStyle=ink;C.fillRect(ball[0]-s-2,ball[1]-s-2,2*s+4,2*s+4);C.fillStyle=red;C.fillRect(ball[0]-s,ball[1]-s,2*s,2*s);C.fillStyle='#ffd0bd';C.fillRect(ball[0]-s*.6,ball[1]-s*.6,s*.6,s*.6)
}

// 時空図。横は窓と同じ左右、縦は時刻。1秒と1光秒を同じ長さで描く。
function chart(at,r,m){
 const f=S.fold,v=Math.tanh(Math.atanh(.8)*(1-S.q)),mid=seenFrom(v,0,3)
 const u=mix(Math.min(W*.8/11.6,H*.72/10.2),Math.min(W*.8/8,H*.86/11.4),ease(S.q)),cy=H*.5
 const at2=(x,t)=>{const e=seenFrom(v,x,t);return [W/2+(e.x-mid.x)*u,cy-(e.t-mid.t)*u]}
 const fromA=(X,T)=>{const e=toShip(.8,X,T);return at2(e.x,e.t)}
 const seg=(a,b,c,n,d)=>line(a[0],a[1],b[0],b[1],c,n,d)
 C.globalAlpha=f*.9;C.fillStyle='#050d20';C.fillRect(0,0,W,H);C.globalAlpha=f
 const T=S.stack*10
 // A が1秒に1枚ずつ撮った記録
 for(let n=0;n<=Math.floor(T+1e-6);n++)seg(fromA(.8*n-1.8,n),fromA(.8*n+1.8,n),'#ca745199',5)
 if(S.grid)for(let n=0;n<=10;n++){seg(fromA(-1.8,n),fromA(9.8,n),'#6b7ea22e',1);seg(fromA(n-1,0),fromA(n-1,10),'#6b7ea22e',1)}
 const ride=(x,c,n)=>{const t0=-.8*x,t1=t0+T/ (1/.6);seg(at2(x,t0),at2(x,t1),c,n)}   // 船に乗った点の道すじ
 ride(-3,'#67afb9',2);ride(3,'#67afb9',2)
 const seen=(x)=>{const e=seenFrom(.8,x,3),g=clamp(T/e.t);return [[0,0],[x*g,3*g],T>=e.t-1e-6]}
 for(const x of [-3,3]){const [,b,hit]=seen(x),a=at2(0,0),c=at2(...b);seg(a,c,gold,2.5);if(!hit)dot(...c,gold,4)}
 const E=[at2(-3,3),at2(3,3)]
 for(const [i,x] of [-3,3].entries())if(seen(x)[2])lampBox(...E[i],26,true,at)
 if(S.marks){const up=S.q>.5;badge(E[0][0]-(up?0:4),E[0][1]+(up?26:40),'後ろのランプ',white);badge(E[1][0]+(up?0:4),E[1][1]+26,'前のランプ',white)}
 if(S.now!==null){const a=fromA(-3,S.now),b=fromA(11,S.now);seg(a,b,gold,3);S.nowY=a[1];badge(38,clamp(a[1]-16,14,H-14),'Aのいま',gold)}
 if(S.nowB){
  C.globalAlpha=f*S.nowB;const e=s=>[4+6.4*s,5+S.tilt*6.4*s],a=fromA(...e(-1)),b=fromA(...e(1));seg(a,b,blue,3)
  S.tiltAt=b;const c=fromA(...e(.2));badge(c[0]-30*S.tilt,c[1]-20,S.tilt===.8?'Bのいま':'いま',blue);C.globalAlpha=f
 }
 txt('あと ↑',W-34,H-16,dim,'center',12)
 // いま積んでいる1枚。窓で見ていた船と同じ横位置に浮かべる。
 if(S.stack<1&&S.q<.5){
  const a=fromA(.8*T-1.8,T),b=fromA(.8*T+1.8,T),high=3*u*.8,g=mix(3.3*r.far,high,f),y=mix(r.p(0,0)[1],a[1],f)
  seg([a[0],y],[b[0],y],white,4);C.strokeStyle='#67afb9';C.lineWidth=2;C.strokeRect(a[0],y-g,b[0]-a[0],g)
 }
 C.globalAlpha=1
}
