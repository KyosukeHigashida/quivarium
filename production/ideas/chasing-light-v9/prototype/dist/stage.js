// 場面を描く。状態 (下の S) を読むだけで、章の進行は story.js が決める。
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches
const S={}
// 章のはじめの状態
const plain={
 tm:0,q:0,course:.8,width:null,     // 時刻、見る場所 (0=基地, 1=船)、船の速さ、「もしもの船」の長さ (null なら ほんものの船)
 show:'',                           // 描く実験: race / up / sync / star / chart
 shade:0,cruise:0,cw:0,bx:6,bw:0,run:1,flow:0, // 船の窓の幕、通りすぎる船、流れる基地と星
 say:{},pace:false,names:false,crew:false,
 split:false,bare:false,loop:false, // 上下2画面、鏡だけを描く、くり返し飛ばす
 near:0,anchor:false,thrust:1,rush:0,pan:0,frameOn:0, // 窓に寄る、右端をそろえて縮む、噴射、流れる星、点線
 bz:0,baseGhost:false,              // 船の窓から基地に寄る、基地の点線
 rows:0,duo:0,                      // 図: 何秒目まで描いたか、船の図を出す
 hidden:true,guess:'',cut:null,target:null,moving:false}
Object.assign(S,plain,{dimmer:0,doors:0,doorText:'',inkAt:-9,cutAt:-9,shakeAt:-9,lt:0})
const now=()=>performance.now()/1000
const the=(z=S.q,tm=S.tm)=>frame(S.course,z,tm)          // ほんとうの船
const seen=()=>S.width===null?the():{...the(),...(({l,front,rear})=>({l,front,rear}))(frame(S.course,S.q,S.tm,S.width))} // 長さだけ変えた「もしもの船」も含む

function rig(z,m){
 const yaw=Math.PI*ease((z-.12)/.80),sn=Math.sin(yaw),cs=Math.cos(yaw)
 const pitch=.48*sn**2,cp=Math.cos(pitch),sp=Math.sin(pitch)
 const far=mix(Math.min(W*(S.show==='star'?.051:.064),H*.096),Math.min(W*.080,H*.115),ease(S.near)),close=Math.min(W*.121,H*.14)
 const size=mix(far,close,ease(z)),d=24-12*ease(z/.38)-6.35*ease((z-.6)/.4)
 const pass=mix(m.v*(m.t-m.up/2),S.cruise,S.cw)
 const shift=-pass*(1-ease(z/.37)),cy=.46*H
 function p(x,y,depth=0){
  const a=x-shift,dy=y-1.5,r=sn*a+cs*depth,dist=d-cp*r-sp*dy,s=size*d/Math.max(.08,dist)
  return [W*.5+s*(cs*a-sn*depth),cy-s*(dy*cp-r*sp),dist,s]
 }
 const passing=mix(-S.course*(S.tm-3),S.bx,S.bw)
 return {p,cs,sn,mid:0,size,d,far,floor:-.44,foot:p(0,0),ceiling:p(0,3),
  baseX:mix(-pass,passing,ease(z/.55)),
  B:[-1.02*m.k,-.44,mix(-2.3,-2.68,ease(z))],baseK:mix(1,Math.sqrt(1-(S.run*S.course)**2),ease(z)),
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
// 星形のランプ
function starLamp(x,y,u,on,at){
 const R=Math.max(10,u*.42),path=(r,c)=>{C.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.45:r;C.lineTo(x+q*Math.cos(a),y+q*Math.sin(a))}C.closePath();C.fillStyle=c;C.fill()}
 if(on){C.save();C.globalAlpha=.25;ring(x,y,R*(2.1+(calm?0:.12*Math.sin(at*3))),'#ffe18b',true);C.globalAlpha=.3;ring(x,y,R*1.5,'#ffe18b',true);C.restore()}
 path(R+3,ink);path(R,on?'#ffe98a':'#5b6c8c');if(on)path(R*.55,'#fffdf0')
}
function lampBox(x,y,u,on,at){
 const s=Math.max(5,u*.24);C.fillStyle=ink;C.fillRect(x-s-2,y-s-2,2*s+4,2*s+4)
 if(on){C.save();C.globalAlpha=.3+(calm?0:.06*Math.sin(at*5));ring(x,y,s*3,'#ffcf7c',true);C.restore()}
 C.fillStyle=on?'#fff0b0':'#39465f';C.fillRect(x-s,y-s,2*s,2*s)
}
// 光の通った道。1秒ごとに目盛りを打つので、目盛りの数がそのまま秒数になる。
function trail(where,t,col,corners=[],num=null){
 const f=calm?1:ease((now()-S.inkAt)/.34),stop=t*f,pts=[0,...corners.filter(c=>c<stop),stop].map(where)
 C.save();C.globalAlpha=.5;for(let i=1;i<pts.length;i++)segment(pts[i-1],pts[i],col,2);C.restore()
 for(let n=0;n<=stop+1e-6;n++){const [x,y]=where(n);if(num&&n){const [a,b]=num(n);txt(n,x+a,y+b,white,'center',11)}C.fillStyle=ink;C.fillRect(x-5,y-5,10,10);C.fillStyle=col;C.fillRect(x-3,y-3,6,6)}
}

// ひとつの窓を描く。W,H は、その窓の大きさ
function view(at){
 const m=seen(),r=rig(S.q,m),{p}=r,{v,t,l}=m,u=r.size
 P.drawImage(sky,-Math.round((ease((S.q-.12)/.8)+S.pan)*w*.98),0)
 const scroll=ease((S.q-.12)/.8)*w
 if(!S.near)for(let i=0;i<21;i++)if(Math.sin(at*1.5+i*4)>.66)star((w-scroll+rnd(i+12)*w)%w,rnd(i+3)*h,'#a4c6f2')
 C.imageSmoothingEnabled=false
 const moving=S.q>.9?S.run*S.course/.8*(S.bw||S.split?1:0):0
 if(moving)for(let i=0;i<26;i++){const x=(rnd(i+70)*w+S.flow*(18+30*rnd(i)))%w,y=rnd(i+31)*h*.72;rect(x,y,1+Math.round(moving*(2+5*rnd(i))),1,'#b9d3f5')}
 if(S.rush)for(let i=0;i<70;i++){const q=.4+rnd(i+5),x=w-(rnd(i+70)*w*1.6+S.flow*260*q)%(w*1.6),y=rnd(i+31)*h;rect(x,y,1+S.rush*46*q,1,['#b9d3f5','#7fa6e8','#fff4d8'][i%3])}
 if(r.cs<=0)base(r,at)
 if(S.shade>0){
  C.save();C.beginPath();C.rect(0,0,W,H*S.shade);C.clip();C.fillStyle='#101d32';C.fillRect(0,0,W,H)
  for(let j=0;j<H;j+=19){line(0,j,W,j,'#263955',2);line(0,j+2,W,j+2,'#091524')}
  line(0,H*S.shade-3,W,H*S.shade-3,gold,3);C.restore()
 }
 const k=l/REST,off=S.anchor?5.13*(1-k):0,hull=(x,y,z=0)=>p(x*k+off,y,z),still=!S.moving
 if(S.bare&&S.q<.5){const a=hull(-.8,0),b=hull(.8,0);segment(a,b,ink,9);segment(a,b,'#7698b3',5)}
 else vessel({...r,p:hull,B:[r.B[0]/m.k,r.B[1],r.B[2]],scale:k},m,at)
 if(r.box&&!S.moving)dashBox(...r.box)
 const mirror=(a,b)=>{segment(a,b,ink,7);segment(a,b,'#d9fbff',4)}
 mirror(hull(-.49,3),hull(.49,3))
 const world=(X,y,s,z=0)=>p(X-v*t,y,z)   // 窓に固定した点
 if(S.show==='race')race(m,r,world,still)
 if(S.show==='up'||S.show==='star'){
  const line=s=>world(v*s,upAt(m,s).y,s),home=S.q<.5
  const num=S.split?n=>home?(n<m.top-.3?[-12,-4]:n<m.top+.3?[0,-15]:[12,-4]):[n<=3?-13:13,0]:null
  if(still)trail(line,t,blue,[m.top],num);const a=upAt(m);spot(p(a.a,a.y),blue)
 }
 if(S.show==='star'){
  if(still)trail(s=>world(frontAt(m,s)+v*s,0,s),t,rose,[m.front])
  mirror(p(l,0),p(l,.85));spot(p(frontAt(m),0),rose)
  starLamp(...p(0,S.q>.5?.68:.95).slice(0,2),u,S.tm>=6-1e-6&&Math.abs(frontAt(m))<.02,at)
 }
 if(S.show==='sync'){
  const hitR=t>=m.rear-1e-6,hitF=t>=m.front-1e-6
  if(still){trail(s=>world(rearStop(m,s)+v*s,0,s),Math.min(t,m.rear),blue);trail(s=>world(frontStop(m,s)+v*s,0,s),Math.min(t,m.front),rose)}
  lampBox(...p(-l,.78).slice(0,2),u,hitR,at);lampBox(...p(l,.78).slice(0,2),u,hitF,at)
  if(!hitR)spot(p(rearStop(m),0),blue);if(!hitF)spot(p(frontStop(m),0),rose)
 }
 // 船のピコは船といっしょに縮む。基地の窓枠より奥に描く。
 const big=mix(1.5,1.12,ease(S.q)),f=p(mix(-1.75,1.5,ease(S.q))*k+off,-.44,mix(-.9,-2.35,ease(S.q)))
 if(f[2]>.3&&!S.bare)pico('ship',f[0],f[1],big*f[3],mix(k,1,Math.abs(r.sn)),S.say.ship?'!':'',at,S.q>.5)
 if(r.cs>0&&!S.near)base(r,at)
 if(S.frameOn&&still){const L=p(-4.5,1,.94),R=p(5.13,1,.66),T=p(0,3.69,1.2),B=p(0,-.74,1.2);dashBox(L[0],T[1],R[0]-L[0],B[1]-T[1])}
 if(S.say.ship&&still){if(S.q<.5)bubble(f[0],f[1]-big*f[3]-22,S.say.ship,'#2f8fb0');else{C.font='700 13px system-ui';bubble(f[0]+big*f[3]*.45+C.measureText(S.say.ship).width/2+14,f[1]-big*f[3]*.75,S.say.ship,'#2f8fb0')}}
 if(S.q===0&&!S.near){pico('base',W*.375,H*.835,H*.16,1,S.say.base?'!':'',at);if(S.say.base)bubble(W*.375,H*.835-H*.16-22,S.say.base,'#b8632f')}
 if(still&&S.show){
  const n=Math.max(4,Math.min(7,H/62))
  if(S.q>.5){const c=p(-1.72,2.2);board(S.split?W*.84:c[0],c[1],S.tm,'船の時計',blue,n)}
  else{
   board(S.split?W*.84:W*.375+H*.08+n*12,H*(S.split?.3:.76),t,'基地の時計',gold,n*(S.split?1:.8))
   if(!S.split&&['up','star'].includes(S.show)){const c=p(0,3.7);board(c[0],c[1]-n*3.4-16,S.tm,'船の時計',blue,n*.8)}
  }
 }
 if(S.pace&&still){
  C.fillStyle='#07111fee';C.fillRect(6,6,206,26);txt('船の速さ',12,19,white,'left',12)
  const run=S.q>.5?S.run*S.course:S.course;for(let i=0;i<10;i++){C.fillStyle=i<Math.round(run*10)?'#8ff0b0':'#34425e';C.fillRect(66+i*8.5,12,6,14)}
  line(152,9,152,29,gold,2);txt('光の速さ',157,19,gold,'left',12)
 }
 if(S.target&&still){const [x,y,R]=S.target(r,m);ring(x,y,R+(calm?0:2*Math.sin(at*4)),gold)}
 if(S.crew&&still&&S.q===1){const c=p(...r.B);badge(c[0],c[1]-1.38*c[3]-14,'船長',blue)}
 if(S.names){const [x]=p(0,1.5);if(x>20&&x<W-20)badge(x,p(0,3.6)[1]-20,'宇宙船',blue);badge(W*.5,H*.90,'宇宙基地',gold);if(still&&S.q<.5)badge(H*.12,H*.68,'あなた',gold)}
 else if(still&&S.width!==null)badge(W*.5,H-15,'もしもの船を、基地から見る',white)
 else if(still)badge(W*.5,H-15,S.split?(S.q?'船から見た光':'基地から見た光'):S.near?'基地から見た船':S.q>.5?'宇宙船の中':'宇宙基地の中',S.q>.5?blue:gold)
}
function dashBox(x,y,a,b){C.save();C.strokeStyle=white;C.lineWidth=2;C.setLineDash([6,5]);C.strokeRect(x,y,a,b);C.restore()}
// 画面の一部を、ひとつの窓として描く
function pane(y,high,q,at){
 const keep=[W,H,h,S.q];H=high;h=Math.round(high/pix);S.q=q
 P.save();P.beginPath();P.rect(0,Math.round(y/pix),w,h);P.clip();P.translate(0,Math.round(y/pix));C.save();C.beginPath();C.rect(0,y,W,high);C.clip();C.translate(0,y)
 view(at);C.restore();P.restore();[W,H,h,S.q]=keep
}
function draw(at){
 C.clearRect(0,0,W,H)
 if(S.show==='chart')chart(at)
 else if(S.split){pane(0,H/2,0,at);pane(H/2,H/2,1,at);line(0,H/2,W,H/2,ink,6);line(0,H/2,W,H/2,gold,2)}
 else view(at)
 if(S.cut)panel(at)
 if(S.dimmer){C.globalAlpha=S.dimmer;C.fillStyle=ink;C.fillRect(0,0,W,H);C.globalAlpha=1}
 if(S.doors)doors()
 const q=now()-S.shakeAt,a=!calm&&q<.55?7*(1-q/.55):0,move=a?`translate(${a*Math.sin(q*70)}px,${a*Math.cos(q*57)*.6}px)`:''
 if(art.style.transform!==move)art.style.transform=glass.style.transform=move
}
// 章の変わり目の扉。閉じているあいだに場面を入れかえる。
function doors(){
 const a=W/2*ease(S.doors)
 for(const s of [0,1]){
  const x=s?W-a:0;C.fillStyle='#22314d';C.fillRect(x,0,a,H);C.fillStyle='#1a2640';for(let y=0;y<H;y+=46)C.fillRect(x,y,a,22)
  C.fillStyle=gold;C.fillRect(s?x:a-4,0,4,H)
 }
 if(S.doors>.98){const [n,name]=S.doorText;C.fillStyle=ink;C.fillRect(0,H*.5-46,W,92);txt(n,W/2,H*.5-20,gold,'center',14);C.font='800 22px system-ui';C.fillStyle=white;C.textAlign='center';C.fillText(name,W/2,H*.5+14)}
}
// 事件のコマ。下からせり上がる大写しのピコ。
function panel(at){
 const q=now()-S.cutAt,e=calm?1:1-(1-clamp(q/.28))**3,high=H*.43,y=H-high*e,n=S.cut.length
 C.save()
 S.cut.forEach((a,i)=>{
  const x0=W*i/n,x1=W*(i+1)/n,cx=n>1?(x0+x1)/2:W*.25,cy=y+high*.62,home=a.where==='base',calmDown=a.mood==='smile'
  C.save();C.beginPath();C.moveTo(x0,y+(n>1?i*10:14));C.lineTo(x1,y+(n>1?10-i*10:0));C.lineTo(x1,H);C.lineTo(x0,H);C.closePath();C.clip()
  C.fillStyle=home?(calmDown?'#7a4a2c':'#7d2433'):(calmDown?'#1f5c74':'#283a8c');C.fillRect(x0,y,x1-x0,high)
  C.fillStyle=calmDown?'#ffffff12':'#ffffff26'
  for(let j=0;j<30;j++){const b=j/30*tau+rnd(j)*.1,s=.03+.05*rnd(j+9),r=high*(.5+.2*rnd(j+4+(calm?0:Math.floor(at*8))));C.beginPath();C.moveTo(cx+r*Math.cos(b),cy+r*Math.sin(b));C.lineTo(cx+900*Math.cos(b-s),cy+900*Math.sin(b-s));C.lineTo(cx+900*Math.cos(b+s),cy+900*Math.sin(b+s));C.fill()}
  const j=calm||calmDown?0:Math.sin(at*47)*1.6,size=high*(n>1?.98:1.25)
  pico(a.where,cx+j,y+size*(n>1?1.28:1.07),size,1,a.mood,0,i===1)
  C.restore()
  const lines=a.line.split('\n'),f=Math.min(n>1?15:20,W/(n>1?25:19));C.font=`800 ${f}px system-ui`
  const wide=Math.max(...lines.map(s=>C.measureText(s).width))+22,hh=lines.length*f*1.35+16,bx=n>1?cx:Math.max(W*.25+size*.42+wide/2+8,W*.66),X=clamp(bx,wide/2+8,W-wide/2-8),Y=n>1?y+hh/2+8:y+high*.42
  C.fillStyle=ink;C.fillRect(X-wide/2-3,Y-hh/2-3,wide+6,hh+6);C.fillStyle='#fffdf4';C.fillRect(X-wide/2,Y-hh/2,wide,hh)
  C.beginPath();if(n>1){C.moveTo(X-8,Y+hh/2);C.lineTo(X+8,Y+hh/2);C.lineTo(X,Y+hh/2+11)}else{C.moveTo(X-wide/2,Y-8);C.lineTo(X-wide/2,Y+8);C.lineTo(X-wide/2-12,Y+4)}C.fill()
  C.fillStyle='#1a2135';C.textAlign='center';C.textBaseline='middle';lines.forEach((s,k)=>C.fillText(s,X,Y+(k-(lines.length-1)/2)*f*1.35))
 })
 line(0,y+(n>1?0:14),W,y,white,3);if(n>1)line(W/2,y+8,W/2,H,white,3)
 if(S.cut.alarm){const b=y-30*e;C.fillStyle='#e5484d';C.fillRect(0,b,W,28);C.fillStyle='#ffd34d';for(let x=-20;x<W;x+=22){C.beginPath();C.moveTo(x,b+28);C.lineTo(x+8,b+28);C.lineTo(x+14,b+23);C.lineTo(x+6,b+23);C.fill();C.beginPath();C.moveTo(x,b+5);C.lineTo(x+8,b+5);C.lineTo(x+14,b);C.lineTo(x+6,b);C.fill()}txt('食いちがい警報',W/2,b+14,white,'center',13)}
 if(q<.4&&!calm&&S.cut[0].mood!=='smile'){C.globalAlpha=.45*(1-q/.4);C.fillStyle='#ff4a55';C.fillRect(0,0,W,H)}
 C.restore()
}
// 光とのかけっこ。1目盛り = 光が1秒で進む道。基地からは窓に、船からは船に固定する。
function race(m,r,world,still){
 const {v,t}=m,z=1.5,home=S.q<.5,Y=-.05,at=(x,y)=>home?world(x,y,0,z):r.p(x,y,z)
 C.save();C.globalAlpha=Math.abs(2*S.q-1)**2
 for(let n=0;n<=5;n++){const a=at(n,Y),b=at(n+1,Y);if(n<5){segment(a,b,ink,5);segment(a,b,'#dfe9f7',2)}line(a[0],a[1]-6,a[0],a[1]+6,ink,5);line(a[0],a[1]-5,a[0],a[1]+5,'#dfe9f7',2)}
 C.restore()
 const now=r.p(t-v*t,.5,z)
 if(still)for(let s=0;s<=t+1e-6;s++){const a=at(s,.5);C.fillStyle=ink;C.fillRect(a[0]-5,a[1]-5,10,10);C.fillStyle=blue;C.fillRect(a[0]-3,a[1]-3,6,6)}
 spot(now,blue,7)
}

// 図。横が場所、縦が時間。1秒ごとの船を、下から上へならべる。
function chart(at){
 C.fillStyle='#081226';C.fillRect(0,0,W,H)
 const two=ease(S.duo),top=34,foot=42,left=46
 const u1=Math.min((W-left-20)/12.2,(H-top-foot)/10.6),u2=Math.min((W-2*38-16)/18.6,(H-top-foot)/10.6),u=mix(u1,u2,two),free=W-left-12.2*u
 const x1=mix(left,38,two)+1.9*u+Math.max(0,free-20)*.5*(1-two)+two*Math.max(0,W-92-18.6*u)*.3,y=H-foot-u*.35-Math.max(0,H-top-foot-10.6*u)*.45
 one(x1,y,u,.8,-1.9,mix(10.1,9.4,two),S.rows,'基地のピコの図',gold)
 if(two>.02){C.save();C.globalAlpha=two;one(x1+9.6*u+38+3.4*u,y,u,0,-3.4,3.6,Math.min(5,S.duo*5.01),'船のピコの図',blue);C.restore()}
 function one(x0,y0,u,v,min,max,T,name,col){
  const g=1/Math.sqrt(1-v*v),l=REST/g,at2=(x,t)=>[x0+x*u,y0-t*u],high=u*.62,L=at2(min,0)[0]-4,top=Math.max(20,y0-10.35*u)
  const arrow=(a,b,c,d)=>{line(a,b,c,d,'#dfe9f7',2);const q=Math.atan2(d-b,c-a);C.fillStyle='#dfe9f7';C.beginPath();C.moveTo(c+7*Math.cos(q),d+7*Math.sin(q));C.lineTo(c+6*Math.cos(q+2.2),d+6*Math.sin(q+2.2));C.lineTo(c+6*Math.cos(q-2.2),d+6*Math.sin(q-2.2));C.fill()}
  arrow(L,y0+u*.35,L,top);arrow(L,y0+u*.35,at2(max,0)[0],y0+u*.35)
  txt('時間',L+20,top-2,white,'left',13);txt('場所',at2(max,0)[0]-14,y0+u*.35+14,white,'center',13);txt(name,(L+at2(max,0)[0])/2,y0+u*.35+32,col,'center',13)
  for(let n=0;n<=10;n++){const Y=at2(0,n)[1];line(L-4,Y,L,Y,'#dfe9f7',2);txt(n+'秒',L-8,Y,dim,'right',Math.min(12,Math.max(9.5,u*.6)));line(L,Y,at2(max,0)[0],Y,'#6b7ea226',1)}
  const hits=[[-3,blue],[3,rose]].map(([x,c])=>{const e=seenFrom(v,x,3);return {...e,c,on:T>=e.t-1e-6}})
  for(let n=0;n<=Math.floor(T+1e-6);n++){
   const [a,Y]=at2(v*n-l,n),b=at2(v*n+l,n)[0],now=n===Math.floor(T+1e-6)
   C.globalAlpha=(now?1:.8)*(two&&v===0?two:1)
   C.fillStyle='#7698b3';C.fillRect(a,Y-high/2,b-a,high);C.fillStyle='#0d1a30';C.fillRect(a+2,Y-high/2+2,b-a-4,high-4);C.fillStyle='#c55643';C.fillRect(a-high*.35,Y-high*.3,high*.35,high*.6);C.fillStyle='#7698b3';C.beginPath();C.moveTo(b,Y-high/2);C.lineTo(b+high*.5,Y);C.lineTo(b,Y+high/2);C.fill()
   for(const [x,e] of [[a+high*.3,hits[0]],[b-high*.3,hits[1]]]){const on=n>=e.t-1e-6,s=Math.max(2.5,high*.2);C.fillStyle=on?'#ffe98a':'#4b5d7c';C.fillRect(x-s,Y-s,2*s,2*s)}
  }
  C.globalAlpha=two&&v===0?two:1
  for(const e of hits){const q=clamp(T/e.t),a=at2(0,0),b=at2(e.x*q,e.t*q);line(...a,...b,e.c,Math.max(2.5,u*.13));for(let n=0;n<=e.t*q+1e-6;n++){const d=at2(Math.sign(e.x)*n,n);ring(...d,Math.max(2.5,u*.14),e.c,true)}if(!e.on)dot(...b,e.c,5)}
  ring(...at2(0,0),Math.max(4,u*.24),white,true)
  for(const e of hits)if(e.on){const b=at2(e.x,e.t);line(L,b[1],b[0],b[1],'#ffe98a',1.5,[4,4]);C.globalAlpha=.3;ring(...b,u*.62,'#ffe98a',true);C.globalAlpha=1;ring(...b,Math.max(4,u*.26),'#ffe98a',true)}
  if(S.rows<.1&&!two)badge(at2(0,0)[0]+40,y0-u*1.5,'ここから左右へ光が出る',white)
 }
}
