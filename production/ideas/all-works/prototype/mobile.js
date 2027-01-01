// つりあうモビール。針金の支点は、両側の重さ (絵の広さ) が釣り合う場所に毎回計算して置く。
{
const {sin,cos,PI,hypot,sqrt,min,max,abs,ceil,exp}=Math,mix=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>min(b,max(a,x))
const INK='#2a1712',rnd=n=>{const x=sin(n*91.7+2.3)*4375.85;return x-Math.floor(x)}
let rect,W,H,rods=[],roots=[],ghosts=[],wires=1,narrowed=false,hits=[],small=false
const spring=(o,a,v,w,c,dt,goal=0)=>{o[v]+=(-w*w*(o[a]-goal)-c*o[v])*dt;o[a]+=o[v]*dt;return abs(o[a]-goal)>.0015||abs(o[v])>.003}
// 一列ぶん: 左右交互に一枚ずつ提げ、反対側に残り全部を提げる
function cascade(list,cx,y0,d){
 const off=d*.535,dy=d*.57,n=list.length,piece=c=>({c,m:c.R*c.R})
 list.forEach(c=>c.R=d/2*(.9+.1*rnd(c.i+5)))
 if(n===1)return {node:piece(list[0]),x:cx,m:list[0].R**2,y:y0}
 let side=n%2?1:-1,y=y0+(n-2+(n>2?.9:0))*dy
 const rod=(a,ax,b,bx,yy)=>{const m=a.m+b.m,x=(a.m*ax+b.m*bx)/m,r={a,b,la:ax-x,lb:bx-x,m,y:yy,q:0,v:0,w:1.9+1.2*rnd(yy+ax),kids:[a,b]};rods.push(r);return [r,x]}
 let [node,x]=rod(piece(list[n-2]),cx-off,piece(list[n-1]),cx+off,y)
 for(let i=n-3;i>=0;i--){y=y0+i*dy;side=-side;const p=piece(list[i]);[node,x]=side<0?rod(p,cx-off,node,x,y):rod(node,x,p,cx+off,y)}
 return {node,x,m:node.m,y:y0}
}
function hang(list,[x0,y0,x1,y1],most){ // 幅と高さに収まる、いちばん大きな提げ方を選ぶ
 const n=list.length;if(!n)return;const w=x1-x0,h=y1-y0;let best=null
 for(let k=1;k<=n;k++){const per=ceil(n/k),lv=ceil(Math.log2(k)),top=lv*(small?9:15)+6,d=min(w/k/2.1,(h-top)/((max(2,per)-2+(per>2?.9:0))*.57+1.2),most);if(!best||d>best.d+.1)best={k,d,top}}
 const {k,d,top}=best,cw=min(w/k,d*2.9),left=(x0+x1)/2-cw*k/2,used=(max(0,ceil(n/k)-2)+(n/k>2?.9:0))*.57*d+1.2*d+top,y=y0+top+max(0,(h-used)*.5);let parts=[],at=0
 for(let i=0;i<k;i++){const to=Math.round((i+1)*n/k);parts.push(cascade(list.slice(at,to),left+cw*(i+.5),y,d));at=to}
 // 列どうしも、上の針金で釣り合わせる
 let lv=1;while(parts.length>1){const up=[];for(let i=0;i<parts.length;i+=2){const a=parts[i],b=parts[i+1];if(!b){up.push(a);continue}
   const m=a.m+b.m,px=(a.x*a.m+b.x*b.m)/m,yy=y-lv*(small?9:15)*(1+.0*i),r={a:a.node,b:b.node,la:a.x-px,lb:b.x-px,m,y:yy,q:0,v:0,w:1.3+.4*rnd(i+lv),kids:[a.node,b.node]};rods.push(r);up.push({node:r,x:px,m,y:yy})}parts=up;lv++}
 parts[0].y0=y0;roots.push(parts[0])
}
function build(first){
 const old=first?null:world.cells.map(c=>[c.x,c.y,c.r]);if(!first&&wires>.5)ghosts=rods.map(line)
 rods=[];roots=[];small=W<600
 if(narrowed){const rest=world.cells.filter(c=>!c.on),band=small?74:84
  hang(rest,[rect[0],rect[1],rect[2],rect[1]+band],small?17:26);hang(hits,[rect[0],rect[1]+band+6,rect[2],rect[3]],small?150:230)}
 else hang(world.cells,rect,400)
 for(const r of rods)for(const s of ['a','b']){const k=r[s];if(k.c){k.c.up=r;k.c.side=s}else{k.up=r;k.side=s}}
 for(const o of roots){const k=o.node.c||o.node;k.up=null}
 pose();world.cells.forEach((c,i)=>{if(old){c.ox=old[i][0]-c.x;c.oy=old[i][1]-c.y;c.or=old[i][2]-c.R;c.wait=rnd(i)*.16}else{c.ox=c.oy=c.or=0;c.wait=0}c.x+=c.ox;c.y+=c.oy;c.r=c.R+c.or})
 if(first)for(const r of rods){r.q=(rnd(r.y)-.5)*.16;r.v=0}
 else{wires=0;for(const r of rods)r.v=(rnd(r.y+r.la)-.5)*.5}
}
// 支点から順にたどって、針金と絵の場所を決める
function pose(){
 const put=(k,x,y)=>{if(k.c){const c=k.c,l=max(5,c.R*.2)+c.R,f=c.f||0;c.sx=x;c.sy=y;c.x=x+sin(f)*l;c.y=y+cos(f)*l}
  else{k.x=x;k.yy=y;const s=sin(k.q),o=cos(k.q);for(const [e,l] of [[k.a,k.la],[k.b,k.lb]]){const ex=x+l*o,ey=y+l*s;if(l===k.la)k.pa=[ex,ey];else k.pb=[ex,ey];put(e,ex,e.c?ey:ey+(e.y-k.y))}}}
 for(const o of roots)put(o.node,o.x,o.y)
}
const line=r=>({x:r.x,y:r.yy,a:[...r.pa],b:[...r.pb],drop:[r.a,r.b].map((k,i)=>k.c?[k.c.x,k.c.y-k.c.r]:[k.x,k.yy])})
function shape(c,x,y,r,sx){ // 一枚ずつ少し違う、角のない形
 const n=[0,2,3,4,2,3][c.i%6],a=n?[0,0,.07,.075,.045][n]:0,p=rnd(c.i)*6.28,N=28;let q=[]
 for(let i=0;i<N;i++){const t=i/N*2*PI,k=1+a*cos(n*t+p);q.push([x+cos(t)*r*k*sx,y+sin(t)*r*k])}
 const m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];g.moveTo(...m(q[N-1],q[0]));for(let i=0;i<N;i++)g.quadraticCurveTo(...q[i],...m(q[i],q[(i+1)%N]));g.closePath()
}
let g
const world={
 layout(r,w,h,first){rect=r;W=w;H=h;if(!first)build(true)},
 filter(h,n){hits=h;const was=narrowed;narrowed=n;build(!rods.length)},
 focus(c){if(c)c.yv=(c.yv||0)+2.4},
 enter(c){c.f=0},
 move(x,y,dx,dy){ // 通り過ぎた指の風で揺れる
  const q=clamp(dx,-40,40);for(const r of rods){const d=hypot(r.x-x,r.yy-y);if(d<280)r.v+=q*.0011*(1-d/280)}
  for(const c of world.cells){const d=hypot(c.x-x,c.y-y);if(d<170&&!(c.g>.1)){c.yv=(c.yv||0)+q*.022*(1-d/170);c.fv=(c.fv||0)+q*.003*(1-d/170)}}},
 step(dt,env){
  let go=false;const hot=env.hot,still=env.calm();wires=min(1,wires+dt*1.3)
  for(const r of rods){let goal=0;if(hot){let k=hot.up,s=hot.side,a=.13;while(k){if(k===r){goal=(s==='a'?-1:1)*a*(k.a.c&&k.b.c?1:.8);break}a*=.5;s=k.side;k=k.up}}
   if(still){r.q=goal;r.v=0}else if(spring(r,'q','v',r.w*1.25,1.15,dt,goal))go=true;r.q=clamp(r.q,-.3,.3)}
  for(const c of world.cells){c.f??=0;c.fv??=0;c.yaw??=0;c.yv??=0
   if(still||c===env.chosen){c.f=c.fv=0;c.yaw*=exp(-dt*9);c.yv=0}else{if(spring(c,'f','fv',3.4,1.6,dt))go=true;if(spring(c,'yaw','yv',2.1,1.25,dt))go=true}
   const t=(c===hot?1:0);c.g=(c.g||0)+(t-(c.g||0))*(still?1:1-exp(-dt*9));if(abs(t-c.g)>.004)go=true
   if(c.wait>0){c.wait-=dt;go=true}else{const k=still?0:exp(-dt*5.2);c.ox*=k;c.oy*=k;c.or*=k;if(abs(c.ox)+abs(c.oy)+abs(c.or)>.4)go=true}}
  pose();const big=c=>max(c.R*1.2,small?min(W*.25,96):118)
  for(const c of world.cells){c.x+=c.ox;c.y+=c.oy;c.r=max(2,c.R+c.or);if(c.g>.003){const R=mix(c.r,big(c),c.g);c.r=R;c.x=mix(c.x,clamp(c.x,rect[0]+R,rect[2]-R),c.g);c.y=mix(c.y,clamp(c.y,rect[1]+R+8,rect[3]-R),c.g)}}
  for(const h of world.cells)if(h.g>.003)for(const c of world.cells){if(c===h)continue;const dx=c.x-h.x,dy=c.y-h.y,d=hypot(dx,dy)||1,over=h.r+c.r+5-d;if(over>0){const k=over*h.g*(1-c.g);c.x+=dx/d*k;c.y+=dy/d*k}}
  return go||wires<1
 },
 at(x,y){const l=world.cells;const h=l.find(c=>c.g>.4&&hypot(c.x-x,c.y-y)<c.r);return h||l.find(c=>hypot(c.x-x,c.y-y)<max(c.r*1.03,9))},
 spot:c=>({x:c.x,y:c.y,r:c.r*.9}),
 draw(G,env){
  g=G;const z=env.z
  if(z<.9){ // 窓からの日なた
   g.fillStyle='#f9ccb4';const s=max(W,H);for(const k of [0,1]){const x=W*.16+k*s*.33;g.beginPath();g.moveTo(x,-10);g.lineTo(x+s*.27,-10);g.lineTo(x+s*.27+H*.42,H);g.lineTo(x+H*.42,H);g.fill()}}
  const list=[...world.cells].sort((a,b)=>(a.g||0)-(b.g||0)||(a.on===b.on?0:a.on?1:-1)),dx=small?7:13,dy=small?10:19
  // 壁に落ちる影
  g.fillStyle='rgba(122,44,28,.2)';g.beginPath();for(const c of list)shape(c,c.x+dx*(1+c.g),c.y+dy*(1+c.g),c.r,max(.3,cos(c.yaw)));g.fill()
  const rod=(r,a,ox,oy,ink)=>{g.globalAlpha=a;g.strokeStyle=ink;g.lineCap='round';g.beginPath();const bow=min(9,hypot(r.b[0]-r.a[0],r.b[1]-r.a[1])*.07);g.moveTo(r.a[0]+ox,r.a[1]+oy);g.quadraticCurveTo(r.x+ox,r.y-bow+oy,r.b[0]+ox,r.b[1]+oy)
   g.moveTo(r.a[0]+ox,r.a[1]+oy);g.lineTo(r.drop[0][0]+ox,r.drop[0][1]+oy);g.moveTo(r.b[0]+ox,r.b[1]+oy);g.lineTo(r.drop[1][0]+ox,r.drop[1][1]+oy);g.stroke()}
  const now=rods.map(line),wa=clamp(wires*2-1),ga=clamp(1-wires*3);g.lineWidth=small?1:1.6
  for(const r of now)rod(r,wa*.2,dx,dy,'#7a2c1c');for(const r of now)rod(r,wa,0,0,INK);if(ga)for(const r of ghosts)rod(r,ga,0,0,INK)
  g.globalAlpha=wa;g.strokeStyle=INK;g.beginPath();for(const o of roots){const k=o.node.c;g.moveTo(o.x,o.y0);g.lineTo(k?k.x:o.node.x,k?k.y-k.r:o.node.yy)}g.stroke()
  g.fillStyle=INK;g.beginPath();for(const o of roots){g.moveTo(o.x+(small?7:10),o.y0);g.arc(o.x,o.y0,small?7:10,0,PI);g.closePath()}for(const r of now){g.moveTo(r.x+2.4,r.y);g.arc(r.x,r.y-min(9,hypot(r.b[0]-r.a[0],r.b[1]-r.a[1])*.07)/2,small?1.5:2.4,0,2*PI)}g.fill();g.globalAlpha=1
  for(const c of list){const s=max(.3,cos(c.yaw));g.save();g.beginPath();shape(c,c.x,c.y,c.r,s);g.fillStyle=c.bg;g.fill()
   if(c.r>7){g.clip();g.translate(c.x,c.y);g.scale(s,1);env.figure(c,0,0,c.img?c.r*1.09:c.r*.98)}g.restore()}
  if(env.hot&&env.hot.tag)env.card(env.hot,env.hot.x,env.hot.y,env.hot.r,env.hot.tag)
  else for(const c of list)if(c.tag>0)env.card(c,c.x,c.y,c.r,c.tag)
 }}
Shell(world,{wall:'#f4b79f',font:'"Zen Maru Gothic","Hiragino Maru Gothic ProN",sans-serif',card:'#fff6ea',cardInk:INK,round:10,hint:'なぞると揺れる。押すと、作品へ。',hintTouch:'なぞると揺れる。触れると題名、もう一度押すと作品へ。'})
}
