const stageBox=$('#stage')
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
  B:[mix(-.55,-1.02,ease(z))*m.k,mix(-.02,-.44,ease(z)),mix(-2.3,-2.68,ease(z))],baseK:mix(1,Math.sqrt(1-(S.run*S.course)**2),ease(z)),
  station:[mix(-pass,passing,ease(z/.55)),1.5,21]}
}
function resize(){
 const box=stageBox.getBoundingClientRect();if(!box.width||!box.height)return
 // 1粒の大きさ。低い画面でも文字が読めるように、2より小さくしない
 pix=Math.max(stageBox.clientHeight/166,2);h=H=art.height=Math.round(stageBox.clientHeight/pix);w=W=art.width=Math.round(stageBox.clientWidth/pix);P.imageSmoothingEnabled=false;skyBuild()
}
function badge(x,y,str,col){
 const a=wide(str)+6;x=Math.round(clamp(x,a/2+2,W-a/2-2));y=Math.round(y);C.fillStyle='#050e21';C.fillRect(x-Math.round(a/2),y-7,a,14);txt(str,x,y,col)
}
const starArt=['......#......','.....###.....','.....###.....','....#####....','#############','.###########.','..#########..','...#######...','...#######...','..####.####..','..##.....##..','.#.........#.']
function starLamp(x,y,on,at){
 x=Math.round(x);y=Math.round(y)
 if(on){C.save();C.globalAlpha=.22;ring(x,y,14+(calm?0:Math.round(Math.sin(at*3))),'#ffe18b',true);C.globalAlpha=.3;ring(x,y,10,'#ffe18b',true);C.restore()}
 const put=(i,j,c)=>{C.fillStyle=c;starArt.forEach((row,Y)=>{for(let X=0;X<13;X++)if(row[X]==='#')C.fillRect(x-6+X+i,y-6+Y+j,1,1)})}
 for(const [i,j] of [[-1,0],[1,0],[0,-1],[0,1]])put(i,j,ink)
 put(0,0,on?'#ffe98a':'#5b6c8c');C.fillStyle=on?'#fffdf0':'#8797b5';C.fillRect(x-1,y-3,3,2);C.fillRect(x-3,y-2,3,1)
}
function lampBox(x,y,u,on,at){
 const s=Math.max(2,Math.round(u*.2)),n=2*s+1;x=Math.round(x)-s;y=Math.round(y)-s;C.fillStyle=ink;C.fillRect(x-1,y-1,n+2,n+2)
 if(on){C.save();C.globalAlpha=.3;ring(x+s,y+s,s*3,'#ffcf7c',true);C.restore()}
 C.fillStyle=on?'#ffdf85':'#39465f';C.fillRect(x,y,n,n);C.fillStyle=on?'#fffbe0':'#5b6c8c';C.fillRect(x+1,y+1,n-2,n-2)
}
const mark=(x,y,col)=>{x=Math.round(x);y=Math.round(y);C.fillStyle=ink;C.fillRect(x-2,y-2,5,5);C.fillStyle=col;C.fillRect(x-1,y-1,3,3)}
// 光の通った道。1秒ごとに目盛りを打つので、目盛りの数がそのまま秒数になる。
function trail(where,t,col,corners=[],num=null){
 const f=calm?1:ease((now()-S.inkAt)/.34),stop=t*f,pts=[0,...corners.filter(c=>c<stop),stop].map(where)
 C.save();C.globalAlpha=.5;for(let i=1;i<pts.length;i++)segment(pts[i-1],pts[i],col,1);C.restore()
 for(let n=0;n<=stop+1e-6;n++){const [x,y]=where(n);if(num&&n){const [a,b]=num(n);tiny(n,x+a,y+b)}mark(x,y,col)}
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
  C.save();C.beginPath();C.rect(0,0,W,Math.round(H*S.shade));C.clip();C.fillStyle='#101d32';C.fillRect(0,0,W,H)
  C.fillStyle='#263955';for(let j=0;j<H;j+=8)C.fillRect(0,j,W,1);C.fillStyle='#091524';for(let j=1;j<H;j+=8)C.fillRect(0,j,W,1);C.fillStyle=gold;C.fillRect(0,Math.round(H*S.shade)-2,W,2);C.restore()
 }
 const k=l/REST,off=S.anchor?5.13*(1-k):0,hull=(x,y,z=0)=>p(x*k+off,y,z),still=!S.moving
 if(S.bare&&S.q<.5){const a=hull(-.8,0),b=hull(.8,0);segment(a,b,ink,4);segment(a,b,'#7698b3',2)}
 else vessel({...r,p:hull,B:[r.B[0]/m.k,r.B[1],r.B[2]],scale:k},m,at)
 if(r.box&&!S.moving)dashBox(...r.box)
 const mirror=(a,b)=>{segment(a,b,ink,4);segment(a,b,'#d9fbff',2)}
 mirror(hull(-.49,3),hull(.49,3))
 const world=(X,y,s,z=0)=>p(X-v*t,y,z)   // 窓に固定した点
 if(S.show==='race')race(m,r,world,still)
 if(S.show==='up'||S.show==='star'){
  const line=s=>world(v*s,upAt(m,s).y,s),home=S.q<.5
  const num=S.split?n=>home?(n<m.top-.3?[-7,-2]:n<m.top+.3?[0,-7]:[7,-2]):[n<=3?-6:6,0]:null
  if(still)trail(line,t,blue,[m.top],num);const a=upAt(m);spot(p(a.a,a.y),blue)
 }
 if(S.show==='star'){
  if(still)trail(s=>world(frontAt(m,s)+v*s,0,s),t,rose,[m.front])
  mirror(p(l,0),p(l,.85));spot(p(frontAt(m),0),rose)
  starLamp(...p(0,S.q>.5?.95:1.15).slice(0,2),S.tm>=6-1e-6&&Math.abs(frontAt(m))<.02,at)
 }
 if(S.show==='sync'){
  const hitR=t>=m.rear-1e-6,hitF=t>=m.front-1e-6
  if(still){trail(s=>world(rearStop(m,s)+v*s,0,s),Math.min(t,m.rear),blue);trail(s=>world(frontStop(m,s)+v*s,0,s),Math.min(t,m.front),rose)}
  lampBox(...p(-l,.78).slice(0,2),u,hitR,at);lampBox(...p(l,.78).slice(0,2),u,hitF,at)
  if(!hitR)spot(p(rearStop(m),0),blue);if(!hitF)spot(p(frontStop(m),0),rose)
 }
 // 船のピコは船といっしょに縮む。基地の窓枠より奥に描く。
 const f=p(mix(-1.75,1.5,ease(S.q))*k+off,-.44,mix(-.9,-2.35,ease(S.q))),far=f[3]*mix(1.5,1.12,ease(S.q))<19,tall=far?14:26
 if(f[2]>.3&&!S.bare)pico('ship',f[0],f[1],far,mix(k,1,Math.abs(r.sn)),S.say.ship?'!':'',at,S.q>.5)
 if(r.cs>0&&!S.near)base(r,at)
 if(S.frameOn&&still){const L=p(-4.5,1,.94),R=p(5.13,1,.66),T=p(0,3.69,1.2),B=p(0,-.74,1.2);dashBox(L[0]-1,T[1]-1,R[0]-L[0]+2,B[1]-T[1]+2)}
 if(S.say.ship&&still)S.q<.5?bubble(f[0],f[1]-tall-13,S.say.ship,'#2f8fb0'):bubble(f[0]+15+wide(S.say.ship)/2,f[1]-tall+4,S.say.ship,'#2f8fb0')
 if(S.q===0&&!S.near){const small=H<100;pico('base',W*.375,H*.835,small,1,S.say.base?'!':'',at);if(S.say.base)bubble(W*.375,H*.835-(small?14:26)-13,S.say.base,'#b8632f')}
 if(still&&S.show){
  if(S.q>.5){const c=p(-1.72,2.2);board(S.split?W-22:c[0],c[1],S.tm,'船',blue)}
  else{
   board(S.split?W-22:W*.375+33,S.split?30:H*.76,t,'基地',gold)
   if(!S.split&&['up','star'].includes(S.show)){const c=p(0,3.7);board(c[0],c[1]-19,S.tm,'船',blue)}
  }
 }
 if(S.pace&&still){
  C.fillStyle='#07111f';C.fillRect(2,2,122,15);txt('船の速さ',5,9,white,'left')
  const run=S.q>.5?S.run*S.course:S.course;for(let i=0;i<10;i++){C.fillStyle=i<Math.round(run*10)?'#8ff0b0':'#34425e';C.fillRect(46+i*3,6,2,7)}
  C.fillStyle=gold;C.fillRect(77,4,1,11);txt('光の速さ',80,9,gold,'left')
 }
 if(S.target&&still){const [x,y,R]=S.target(r,m);ring(x,y,R+(calm?0:Math.round(Math.sin(at*4))),gold)}
 if(S.crew&&still&&S.q===1){const c=p(...r.B);badge(c[0],c[1]-Math.min(1.38*c[3],48)-8,'船長',blue)}
 if(S.names){const [x]=p(0,1.5);if(x>8&&x<W-8)badge(x,p(0,3.6)[1]-9,'宇宙船',blue);badge(W*.5,H*.91,'宇宙基地',gold);if(still&&S.q<.5)badge(H*.12,H*.66,'あなた',gold)}
 else if(still&&S.width!==null)badge(W*.5,H-8,'もしもの船を、基地から見る',white)
 else if(still)badge(W*.5,H-8,S.split?(S.q?'船から見た光':'基地から見た光'):S.near?'基地から見た船':S.q>.5?'宇宙船の中':'宇宙基地の中',S.q>.5?blue:gold)
}
function dashBox(x,y,a,b){for(const q of [[x,y,x+a,y],[x,y+b,x+a,y+b],[x,y,x,y+b],[x+a,y,x+a,y+b]])line(...q,white,1,[3,2])}
// 画面の一部を、ひとつの窓として描く
function pane(y,high,q,at){
 const keep=[H,S.q];H=h=high;S.q=q;P.save();P.beginPath();P.rect(0,y,w,h);P.clip();P.translate(0,y);view(at);P.restore();H=h=keep[0];S.q=keep[1]
}
function draw(at){
 const half=Math.round(H/2)
 if(S.show==='chart')chart(at)
 else if(S.split){pane(0,half,0,at);pane(half,H-half,1,at);C.fillStyle=ink;C.fillRect(0,half-1,W,3);C.fillStyle=gold;C.fillRect(0,half,W,1)}
 else view(at)
 if(S.cut)panel(at)
 if(S.dimmer){C.globalAlpha=Math.round(S.dimmer*6)/6;C.fillStyle=ink;C.fillRect(0,0,W,H);C.globalAlpha=1}
 if(S.doors)doors()
 const q=now()-S.shakeAt,a=!calm&&q<.55?3*(1-q/.55):0,move=a?`translate(${Math.round(a*Math.sin(q*70))*pix}px,${Math.round(a*Math.cos(q*57)*.6)*pix}px)`:''
 if(art.style.transform!==move)art.style.transform=move
}
// 章の変わり目の扉。閉じているあいだに場面を入れかえる。
function doors(){
 const a=Math.round(W/2*ease(S.doors))
 for(const s of [0,1]){
  const x=s?W-a:0;C.fillStyle='#22314d';C.fillRect(x,0,a,H);C.fillStyle='#1a2640';for(let y=0;y<H;y+=20)C.fillRect(x,y,a,10);C.fillStyle='#2f4468';for(let y=0;y<H;y+=20)C.fillRect(x,y,a,1)
  C.fillStyle=gold;C.fillRect(s?x:a-2,0,2,H)
 }
 if(S.doors>.98){const [n,name]=S.doorText,y=Math.round(H/2);C.fillStyle=gold;C.fillRect(0,y-22,W,44);C.fillStyle=ink;C.fillRect(0,y-21,W,42);txt(n,W/2,y-8,gold);txt(name,W/2,y+8,white)}
}
// 事件のコマ。下からせり上がる大写しのピコ。
function panel(at){
 const q=now()-S.cutAt,e=calm?1:1-(1-clamp(q/.28))**3,high=Math.round(H*.43),y=Math.round(H-high*e),n=S.cut.length,gleam=calm?0:Math.floor(at*8)
 S.cut.forEach((a,i)=>{
  const x0=Math.round(W*i/n),x1=Math.round(W*(i+1)/n),big=n===1,cx=big?Math.round(Math.min(W*.3,x0+39)):Math.round((x0+x1)/2),home=a.where==='base',easy=a.mood==='smile'
  C.save();C.beginPath();C.rect(x0,y,x1-x0,H-y);C.clip();C.fillStyle=home?(easy?'#7a4a2c':'#7d2433'):(easy?'#1f5c74':'#283a8c');C.fillRect(x0,y,x1-x0,H-y)
  const ray=easy?(home?'#8a5733':'#27697f'):(home?'#96394a':'#3d50a4'),cy=y+Math.round(high*.6)
  for(let j=0;j<22;j++){const b=j/22*tau+rnd(j)*.16,s=.035+.05*rnd(j+9),r=high*(.5+.2*rnd(j+4+gleam));fillDots(C,ray,[[cx+r*Math.cos(b),cy+r*Math.sin(b)],[cx+500*Math.cos(b-s),cy+500*Math.sin(b-s)],[cx+500*Math.cos(b+s),cy+500*Math.sin(b+s)]])}
  const j=calm||easy?0:Math.round(Math.sin(at*47)*.7),lines=a.line.split('\n'),tall=lines.length*12+6,long=Math.max(...lines.map(wide))+10
  const c=picoClose(a.where,a.mood),top=big?y+Math.max(2,Math.min(4,high-60)):y+tall+(high>60?-1:-9)
  C.drawImage(c,cx-33+j,top)
  const X=Math.round(big?Math.max(cx+38+long/2,(cx+33+W)/2):cx)
  const bx=Math.round(clamp(X,long/2+3,W-long/2-3)-long/2),by=big?y+Math.round(high*.24):y+4
  C.fillStyle=ink;C.fillRect(bx-1,by-1,long+2,tall+2);C.fillStyle='#fffdf4';C.fillRect(bx,by,long,tall)
  if(big)for(let k=0;k<5;k++){C.fillStyle=ink;C.fillRect(bx-5+k,by+10-k,1,2*k+2);C.fillStyle='#fffdf4';if(k)C.fillRect(bx-5+k,by+11-k,2,2*k)}
  else for(let k=0;k<4;k++){C.fillStyle=ink;C.fillRect(cx-4+k,by+tall+k,9-2*k,2);C.fillStyle='#fffdf4';C.fillRect(cx-3+k,by+tall+k,Math.max(1,7-2*k),1)}
  lines.forEach((s,k)=>txt(s,bx+long/2,by+9+k*12,'#1a2135','center',''))
  C.restore()
 })
 C.fillStyle=ink;C.fillRect(0,y-2,W,2);C.fillStyle=white;C.fillRect(0,y-1,W,1);if(n>1)C.fillRect(Math.round(W/2)-1,y,2,H-y)
 if(S.cut.alarm){const b=y-21;C.fillStyle=ink;C.fillRect(0,b-1,W,22);C.fillStyle='#e5484d';C.fillRect(0,b,W,20);C.fillStyle='#ffd34d';for(let x=-4;x<W;x+=8)for(let k=0;k<3;k++){C.fillRect(x+k,b+2-k,4,1);C.fillRect(x+k,b+19-k,4,1)}txt('食いちがい警報',W/2,b+10,white,'center','')}
 if(q<.4&&!calm&&S.cut[0].mood!=='smile'){C.globalAlpha=.45*(1-q/.4);C.fillStyle='#ff4a55';C.fillRect(0,0,W,H);C.globalAlpha=1}
}
// 光とのかけっこ。1目盛り = 光が1秒で進む道。基地からは窓に、船からは船に固定する。
function race(m,r,world,still){
 const {v,t}=m,z=1.5,home=S.q<.5,Y=-.05,at=(x,y)=>home?world(x,y,0,z):r.p(x,y,z)
 C.save();C.globalAlpha=Math.abs(2*S.q-1)**2;const A=at(0,Y),E=at(5,Y);segment(A,E,ink,3);segment(A,E,'#dfe9f7',1)
 for(let n=0;n<=5;n++){const a=at(n,Y),x=Math.round(a[0]),y=Math.round(a[1]);C.fillStyle=ink;C.fillRect(x-1,y-3,3,7);C.fillStyle='#dfe9f7';C.fillRect(x,y-2,1,5)}
 C.restore()
 const now=r.p(t-v*t,.5,z)
 if(still)for(let s=0;s<=t+1e-6;s++)mark(...at(s,.5).slice(0,2),blue)
 spot(now,blue,3)
}

// 図。横が場所、縦が時間。1秒ごとの船を、下から上へならべる。
function chart(at){
 C.fillStyle='#081226';C.fillRect(0,0,W,H)
 const two=ease(S.duo),top=19,foot=31,left=17,L2=14
 const u1=Math.min((W-left-12)/12.2,(H-top-foot)/10.6),u2=Math.min((W-2*L2-9)/18.6,(H-top-foot)/10.6),u=mix(u1,u2,two)
 const used=two?mix(left+12.2*u1,2*L2+18.6*u2+7,two):left+12.2*u1,x1=mix(left,L2,two)+1.9*u+Math.max(0,W-used)*.45,y=Math.round(H-foot-u*.35-Math.max(0,H-top-foot-10.6*u)*.45)
 one(x1,y,.8,-1.9,mix(10.1,9.4,two),S.rows,'基地のピコの図',gold)
 if(two>.02){C.save();C.globalAlpha=two;one(x1+9.6*u+L2+3.4*u,y,0,-3.4,3.6,Math.min(5,S.duo*5.01),'船のピコの図',blue);C.restore()}
 function one(x0,y0,v,min,max,T,name,col){
  const g=1/Math.sqrt(1-v*v),l=REST/g,at2=(x,t)=>[Math.round(x0+x*u),Math.round(y0-t*u)],high=Math.max(5,Math.round(u*.62)|1),h2=(high-1)/2,L=at2(min,0)[0]-2,foot=y0+Math.round(u*.35)+2,top=at2(0,10.35)[1],end=at2(max,0)[0],pale='#dfe9f7'
  C.fillStyle=pale;C.fillRect(L,top,1,foot-top+1);C.fillRect(L,foot,end-L,1);for(let k=0;k<3;k++){C.fillRect(L-k,top-3+k+1,2*k+1,1);C.fillRect(end+1-k,foot-k,1,2*k+1)}
  txt('時間',L+5,top-4,white,'left');txt('場所',Math.min(W-11,end-9),foot+8,white);txt(name,clamp((L+end)/2,wide(name)/2+1,W-wide(name)/2-1),foot+20,col)
  for(let n=0;n<=10;n++){const Y=at2(0,n)[1];C.fillStyle=pale;C.fillRect(L-2,Y,2,1);if(u>8||n%2===(v?1:1)||n===0)tiny(n,L-3,Y,dim,'right','#081226');C.fillStyle='#16233d';C.fillRect(L+1,Y,end-L-1,1)}
  const hits=[[-3,blue],[3,rose]].map(([x,c])=>{const e=seenFrom(v,x,3);return {...e,c,on:T>=e.t-1e-6}}),soft=two&&v===0?two:1
  for(let n=0;n<=Math.floor(T+1e-6);n++){
   const [a,Y]=at2(v*n-l,n),b=at2(v*n+l,n)[0],on=n===Math.floor(T+1e-6)
   C.globalAlpha=soft*(on?1:.75);C.fillStyle='#7698b3';C.fillRect(a,Y-h2,b-a+1,high);C.fillStyle='#14243f';C.fillRect(a+1,Y-h2+1,b-a-1,high-2)
   C.fillStyle='#c55643';C.fillRect(a-2,Y-h2+1,2,high-2);C.fillStyle='#7698b3';for(let k=1;k<=h2;k++)C.fillRect(b+k,Y-h2+k,1,high-2*k)
   const s=high>5?3:1;for(const [x,e] of [[a+2,hits[0]],[b-1-s,hits[1]]]){C.fillStyle=n>=e.t-1e-6?'#ffe98a':'#4b5d7c';C.fillRect(x,Y-(s-1)/2,s,s)}
  }
  C.globalAlpha=soft
  for(const e of hits){const q=clamp(T/e.t),a=at2(0,0),b=at2(e.x*q,e.t*q);line(...a,...b,e.c,u>8?2:1);for(let n=1;n<=e.t*q+1e-6;n++){const d=at2(Math.sign(e.x)*n,n);C.fillStyle=e.c;C.fillRect(d[0]-1,d[1]-1,3,3)}if(!e.on)dot(...b,e.c,2)}
  for(const e of hits)if(e.on){const b=at2(e.x,e.t);line(L,b[1],b[0],b[1],'#ffe98a',1,[2,2]);C.globalAlpha=soft*.3;ring(...b,u>8?6:4,'#ffe98a',true);C.globalAlpha=soft;ring(...b,2,'#ffe98a',true)}
  ring(...at2(0,0),2,white,true)
  if(S.rows<.1&&!two)badge(Math.max(at2(0,0)[0]+30,L+wide('ここから左右へ光が出る')/2+6),y0-u*1.6,'ここから左右へ光が出る',white)
 }
}
