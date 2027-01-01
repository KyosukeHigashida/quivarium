// 潮の島々。作品ごとの山を題材ごとに足し合わせて地形にし、等高線で切った紙を重ねて描く。場所は動かず、潮の高さだけが変わる。
{
const {sin,cos,PI,hypot,sqrt,min,max,abs,ceil,floor,exp}=Math,mix=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>min(b,max(a,x))
// 地形の高さの切り口。海の中の浅瀬、浜、陸、の順
const CUTS=[[.10,'#1a6678'],[.20,'#23788a'],[.32,'#3a95a0'],[.42,'#f3e3b3'],[.56,'#d9cf8e'],[.70,'#b2bd76'],[.84,'#87a568']]
let rect,W,H,small,cam={x:0,y:0,k:1},aim=null,names=[],hits=[],narrowed=false,g,own=false,pull=0
const sx=x=>(x-cam.x)*cam.k+W/2,sy=y=>(y-cam.y)*cam.k+(rect[1]+rect[3])/2
function seat(){ // 題材ごとに隣り合う場所を決め、題材の間に海峡をあける
 const cs=world.cells,w=rect[2]-rect[0],h=rect[3]-rect[1],rows=max(1,Math.round(sqrt(ROOMS.length*h/w*.9))),lines=Array.from({length:rows},()=>[]);let n=0
 for(const r of ROOMS){lines[min(rows-1,floor((n+r.works.length/2)/cs.length*rows))].push(r);n+=r.works.length}
 const list=cs.map(c=>({c,w:0,want:w*h/cs.length}));let y=rect[1]
 lines.forEach((line,k)=>{const count=line.reduce((a,r)=>a+r.works.length,0),hh=h*count/cs.length;let x=rect[0];if(k%2)line.reverse()
  for(const r of line){const ww=w*r.works.length/count,mine=list.filter(o=>o.c.room===r),cols=max(1,Math.round(sqrt(mine.length*ww/hh))),rs=ceil(mine.length/cols)
   mine.forEach((o,i)=>{const q=floor(i/cols);o.x=x+ww*(i%cols+.5+(q%2?.22:-.22))/cols;o.y=y+hh*(q+.5)/rs});x+=ww}y+=hh})
 for(let i=0;i<80;i++)Cells.relax(list,rect,.6)
 const pitch=sqrt(w*h/cs.length);names=[]
 for(const r of ROOMS){const m=list.filter(o=>o.c.room===r),mx=m.reduce((a,o)=>a+o.x,0)/m.length,my=m.reduce((a,o)=>a+o.y,0)/m.length;for(const o of m){o.c.hx=mix(mx,o.x,.84);o.c.hy=mix(my,o.y,.84)}}
 for(const c of cs){c.near=1e9;for(const o of cs)if(o!==c)c.near=min(c.near,hypot(o.hx-c.hx,o.hy-c.hy));c.q=min(pitch*.36,c.near*.45)}
 world.pitch=pitch
 // 題材の名前は、どの作品にも重ならない海辺に置く
 const f=small?13:18;names=[]
 for(const room of ROOMS){const m=cs.filter(c=>c.room===room),hw=room.name.length*f/2+4,hh=f*.62,a=min(...m.map(c=>c.hx)),b=max(...m.map(c=>c.hx)),mid=(a+b)/2;let best=null
  for(let i=0;i<=24;i++)for(const side of [1,-1]){const x=clamp(mix(a,b,i/24),rect[0]+hw,rect[2]-hw),on=m.filter(c=>abs(c.hx-x)<hw+c.q*.7);if(!on.length)continue
   for(const gap of [2,6,11]){const y=side>0?max(...on.map(c=>c.hy+c.q))+hh+gap:min(...on.map(c=>c.hy-c.q))-hh-gap;let cost=abs(x-mid)/80+(side<0?.8:0)+gap*.04+(y+hh>rect[3]+6?30:0)+(y-hh<rect[1]-4?30:0)
    for(const c of cs){const d=hypot(max(0,abs(c.hx-x)-hw),max(0,abs(c.hy-y)-hh));cost+=max(0,c.q+1-d)*2}
    for(const o of names)if(abs(o.x-x)<o.hw+hw&&abs(o.y-y)<2*hh)cost+=30
    if(!best||cost<best.cost)best={cost,x,y,hw,room}}}
  names.push(best)}
}
function view(list){ // 合う島がみな入るところまで、地図を引き寄せる
 const w=rect[2]-rect[0],h=rect[3]-rect[1];if(!list.length||list.length===world.cells.length)return {x:(rect[0]+rect[2])/2,y:(rect[1]+rect[3])/2,k:1}
 const p=world.pitch*.62,x0=min(...list.map(c=>c.hx))-p,x1=max(...list.map(c=>c.hx))+p,y0=min(...list.map(c=>c.hy))-p,y1=max(...list.map(c=>c.hy))+p
 return {x:(x0+x1)/2,y:(y0+y1)/2,k:clamp(min(w/(x1-x0),h/(y1-y0)),1,small?3.2:3)}
}
// 等高線の中を一つの道にまとめる。隣どうしの升目の継ぎ目は、同じ道の中なので見えない
let F,nx,ny,step
function field(env){
 step=small?7:9;nx=ceil(W/step)+2;ny=ceil(H/step)+2;const size=nx*ny;if(!F||F.length!==size)F=new Float32Array(size);F.fill(0);const T=new Float32Array(size)
 for(const room of ROOMS){T.fill(0);let any=false,a0=nx,a1=0,b0=ny,b1=0
  for(const c of world.cells)if(c.room===room&&c.a>.01){const R=c.reach*cam.k,cx=c.x,cy=c.y,i0=max(0,floor((cx-R)/step)),i1=min(nx-1,ceil((cx+R)/step)),j0=max(0,floor((cy-R)/step)),j1=min(ny-1,ceil((cy+R)/step));if(i1<i0||j1<j0)continue;any=true;a0=min(a0,i0);a1=max(a1,i1);b0=min(b0,j0);b1=max(b1,j1)
   for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const dx=i*step-cx,dy=j*step-cy,d=(dx*dx+dy*dy)/(R*R);if(d<1){const q=1-d;T[j*nx+i]+=c.a*q*q*(1+.16*sin(c.i*2.1+3*Math.atan2(dy,dx))*d*4*q)}}}
  if(any)for(let j=b0;j<=b1;j++)for(let i=a0;i<=a1;i++){const k=j*nx+i;if(T[k]>F[k])F[k]=T[k]}}
}
function contour(lv,ox,oy){
 g.beginPath()
 for(let j=0;j<ny-1;j++){let run=-1;for(let i=0;i<nx-1;i++){const k=j*nx+i,a=F[k],b=F[k+1],c=F[k+nx+1],d=F[k+nx],n=(a>lv)+(b>lv)+(c>lv)+(d>lv)
   if(n===4){if(run<0)run=i;if(i<nx-2)continue;i++}
   if(run>=0){g.rect(run*step+ox,j*step+oy,(i-run)*step,step);run=-1}
   if(n===0||n===4)continue
   const x=i*step+ox,y=j*step+oy,P=[[x,y,a],[x+step,y,b],[x+step,y+step,c],[x,y+step,d]];let first=true
   for(let e=0;e<4;e++){const u=P[e],v=P[(e+1)&3];if(u[2]>lv){first?g.moveTo(u[0],u[1]):g.lineTo(u[0],u[1]);first=false}
    if((u[2]>lv)!==(v[2]>lv)){const t=(lv-u[2])/(v[2]-u[2]),X=u[0]+(v[0]-u[0])*t,Y=u[1]+(v[1]-u[1])*t;first?g.moveTo(X,Y):g.lineTo(X,Y);first=false}}
   g.closePath()}}
}
const world={drag:true,
 layout(r,w,h,first){rect=r;W=w;H=h;small=w<600;seat();cam=view(narrowed?hits:[]);aim=null;own=false;for(const c of world.cells){c.a??=first?0:1;c.r??=0}},
 filter(h,n){hits=h;narrowed=n;aim=view(n?h:[]);own=false},
 bring(c){if(sx(c.hx)<30||sx(c.hx)>W-30||sy(c.hy)<rect[1]+20||sy(c.hy)>rect[3]-20)aim={...cam,x:c.hx,y:c.hy}},
 move(x,y,dx,dy,down){if(!down)return;aim=null;own=true;cam.x-=dx/cam.k;cam.y-=dy/cam.k;this.fence()},
 wheel(x,y,f){aim=null;own=true;const k=clamp(cam.k*f,1,5),m=(rect[1]+rect[3])/2,px=cam.x+(x-W/2)/cam.k,py=cam.y+(y-m)/cam.k;cam.k=k;cam.x=px-(x-W/2)/k;cam.y=py-(y-m)/k;this.fence()},
 fence(){const w=(rect[2]-rect[0])/2,h=(rect[3]-rect[1])/2,mx=(rect[0]+rect[2])/2,my=(rect[1]+rect[3])/2,a=w*(1-1/cam.k),b=h*(1-1/cam.k);cam.x=clamp(cam.x,mx-a,mx+a);cam.y=clamp(cam.y,my-b,my+b)},
 step(dt,env){
  const still=env.calm(),k=still?1:1-exp(-dt*3.4);let go=false
  if(aim){cam.k=exp(mix(Math.log(cam.k),Math.log(aim.k),k));cam.x=mix(cam.x,aim.x,k);cam.y=mix(cam.y,aim.y,k);go=true;if(abs(cam.k-aim.k)<.002&&hypot(cam.x-aim.x,cam.y-aim.y)<.15){cam={...aim};aim=null}}
  for(const c of world.cells){const hot=c===env.hot,on=!narrowed||c.on,A=on?1:.15,q=(on?1:.5)*c.q
   const a=mix(c.a,A,still?1:1-exp(-dt*(on?3.2:2.2))),h=mix(c.g||0,hot?1:0,still?1:1-exp(-dt*8)),r=mix(c.r,q,still?1:1-exp(-dt*3));if(abs(a-c.a)+abs(h-(c.g||0))+abs(r-c.r)>.0015)go=true;c.a=a;c.g=h;c.r=r;c.reach=world.pitch*.98*(1+0*h)
   c.x=sx(c.hx);c.y=sy(c.hy);c.R=c.r*cam.k
  }
  for(const room of ROOMS){const to=(!narrowed||world.cells.some(c=>c.room===room&&c.on))&&!env.hot?1:0,v=mix(room.ink??1,to,still?1:1-exp(-dt*7));if(abs(v-(room.ink??1))>.002)go=true;room.ink=v}
  const big=small?min(W*.25,92):112
  for(const h of world.cells)if(h.g>.003){const R=max(h.R*1.12,big);h.R=mix(h.R,R,h.g);h.x=mix(h.x,clamp(h.x,rect[0]+h.R,rect[2]-h.R),h.g);h.y=mix(h.y,clamp(h.y,rect[1]+h.R,rect[3]-h.R),h.g);h.reach=max(h.reach,mix(h.reach,h.R*1.75/cam.k,h.g))
   for(const c of world.cells)if(c!==h){const dx=c.x-h.x,dy=c.y-h.y,d=hypot(dx,dy)||1,o=h.R+c.R+6-d;if(o>0){const k=o*h.g*(1-c.g);c.x+=dx/d*k;c.y+=dy/d*k}}}
  return go
 },
 at(x,y){const l=world.cells;return l.find(c=>c.g>.4&&hypot(c.x-x,c.y-y)<c.R)||l.find(c=>(c.on||!narrowed)&&hypot(c.x-x,c.y-y)<c.R*1.12)||l.find(c=>hypot(c.x-x,c.y-y)<c.R)},
 spot:c=>({x:c.x,y:c.y,r:c.R*.97}),
 draw(G,env){
  g=G;const z=env.z;field(env);const far=z>.97
  if(!far)CUTS.forEach(([lv,ink],i)=>{const d=i<3?1.5:small?2.2:3;g.fillStyle=i<3?'rgba(4,40,54,.22)':'rgba(40,40,10,.24)';contour(lv,d*.7,d);g.fill();contour(lv,0,0);g.fillStyle=ink;g.fill();if(i===3){g.strokeStyle='#fffbe9';g.lineWidth=small?1:1.4;g.lineJoin='round'}})
  // 題材の名前は、島の下の海に書く
  const list=[...world.cells].sort((a,b)=>(a.g||0)-(b.g||0)||a.a-b.a)
  for(const c of list){const r=c.R;if(r<1||c.x<-r||c.x>W+r||c.y<-r||c.y>H+r)continue;const wet=clamp((c.a-.15)/.5)
   g.save();g.globalAlpha=mix(.3,1,wet);if(wet>.5){g.fillStyle='rgba(40,40,10,.3)';g.beginPath();g.arc(c.x+1.5,c.y+(small?2.4:3.4),r,0,2*PI);g.fill()}
   g.fillStyle=c.bg;g.beginPath();g.arc(c.x,c.y,r,0,2*PI);g.fill();if(r>5){g.clip();env.figure(c,c.x,c.y,c.img?r*1.01:r*.99)}g.restore()}
  if(z<.5){
   // 見出しと一言の下は、いつも深い海にしておく
   g.globalAlpha=1-z*2;const sea=(y0,y1,a,b)=>{const q=g.createLinearGradient(0,y0,0,y1);q.addColorStop(0,a);q.addColorStop(.72,a);q.addColorStop(1,b);g.fillStyle=q;g.fillRect(0,min(y0,y1),W,abs(y1-y0))};sea(0,rect[1]+6,'#14596b','#14596b00');sea(H,H-36,'#14596b','#14596b00');g.globalAlpha=1
   for(const n of names){const a=(n.room.ink??1)*(1-z*2),f=(small?13:18)*min(1.5,sqrt(cam.k)),X=sx(n.x),Y=sy(n.y);if(a<.02||Y<rect[1]||Y>rect[3]+14)continue
   g.globalAlpha=a;g.font=`700 ${f}px ${LOOK.font}`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=small?4:5;g.strokeStyle='#14596b';g.strokeText(n.room.name,X,Y);g.fillStyle='#fffaea';g.fillText(n.room.name,X,Y)}}
  for(const c of list)if(c.tag>0)env.card(c,c.x,c.y,c.R,c.tag)
 }}
const LOOK={wall:'#14596b',font:'"Shippori Mincho","Hiragino Mincho ProN","Yu Mincho",serif',card:'#fffaea',cardInk:'#153840',round:2,hint:'山を押すと、作品へ。引くと地図が動き、回すと近づく。',hintTouch:'触れると題名、もう一度押すと作品へ。'}
Shell(world,LOOK)
}
