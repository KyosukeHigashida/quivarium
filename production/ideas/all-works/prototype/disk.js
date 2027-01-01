// 果てのない円盤。作品を双曲平面にひまわりの種の順で置き、いちばん近い作品ごとに色を分ける (ポアンカレの円盤)。
// 円盤の中では、縁までの道のりは無限に長い。だから作品が何点になっても、縁の先に席が続く。
{
const {sin,cos,PI,hypot,sqrt,min,max,abs,exp,acosh,tanh,cosh}=Math,mix=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>min(b,max(a,x))
const GOLD=PI*(3-sqrt(5)),EACH=.5,SPARE=120,BIG='"Dela Gothic One","Zen Kaku Gothic New","Hiragino Sans",sans-serif'
// 円盤を自分自身に移す動き z -> (u z + v) / (v* z + u*)
const go=([ux,uy,vx,vy],x,y)=>{const a=ux*x-uy*y+vx,b=ux*y+uy*x+vy,c=vx*x+vy*y+ux,d=vx*y-vy*x-uy,q=c*c+d*d;return [(a*c+b*d)/q,(b*c-a*d)/q]}
const slide=(x,y)=>{const k=1/sqrt(max(1e-9,1-x*x-y*y));return [k,0,x*k,y*k]}
const then=(b,a)=>{ // a のあとに b
 const [p,q,r,s]=b,[u,v,x,y]=a,o=[p*u-q*v+r*x+s*y, p*v+q*u-r*y+s*x, p*x-q*y+r*u+s*v, p*y+q*x-r*v+s*u],k=1/sqrt(max(1e-9,o[0]**2+o[1]**2-o[2]**2-o[3]**2));return o.map(t=>t*k)}
const ORIGIN={b:[0,0]}
let rect,W,H,small,X,Y,R,view=[1,0,0,0],goal=null,vel=[0,0],all=[],dirty=true,g,narrowed=false,hits=[],held=false,cap=null,capA=0,order=[]
const px=c=>[X+R*c.p[0],Y+R*c.p[1]]
function seats(){ // 合う作品から順に、真ん中の席へ
 const on=narrowed?hits:world.cells,off=narrowed?world.cells.filter(c=>!c.on):[],spare=all.filter(c=>c.spare),a=narrowed?clamp(14/max(1,on.length),EACH,2.3):EACH
 let sum=0;order=[...on,...off,...spare];order.forEach((c,i)=>{const s=c.spare?EACH:c.on||!narrowed?a:.34;const mid=i?sum+s/2-a/2:0;sum+=s;const r=tanh(acosh(1+mid/(2*PI))/2),t=i*GOLD-PI/2;c.to=[r*cos(t),r*sin(t)]});dirty=true
}
function tiles(){ // クラインの円盤では、いちばん近い作品の境目がまっすぐになる
 for(const c of all){const q=1-c.b[0]**2-c.b[1]**2;c.h=[2*c.b[0]/q,2*c.b[1]/q,(1+c.b[0]**2+c.b[1]**2)/q]}
 const rim=tanh(.62)
 for(const c of all){const [x,y,t]=c.h,m=slide(...c.b);let p=[];for(let i=0;i<14;i++){const a=i/14*2*PI,z=go(m,rim*cos(a),rim*sin(a)),k=2/(1+z[0]**2+z[1]**2);p.push([z[0]*k,z[1]*k])}
  const near=all.map(o=>[t*o.h[2]-x*o.h[0]-y*o.h[1],o]).filter(o=>o[0]<5.5&&o[1]!==c).sort((a,b)=>a[0]-b[0])
  for(const [,o] of near){const nx=x-o.h[0],ny=y-o.h[1],d=t-o.h[2],out=[],n=p.length;let a=p[n-1],da=a[0]*nx+a[1]*ny-d;for(const b of p){const db=b[0]*nx+b[1]*ny-d;if((da<0)!==(db<0)){const k=da/(da-db);out.push([a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k])}if(db>=0)out.push(b);a=b;da=db}p=out;if(p.length<3)break}
  const fine=[];p.forEach((a,i)=>{const b=p[(i+1)%p.length],n=4;for(let k=0;k<n;k++){const u=mix(a[0],b[0],k/n),v=mix(a[1],b[1],k/n),q=1+sqrt(max(0,1-u*u-v*v));fine.push([u/q,v/q])}});c.edge=fine}
}
const world={drag:true,
 layout(r,w,h,first){rect=r;W=w;H=h;small=w<700;const hh=r[3]-r[1],ww=r[2]-r[0]
  if(small){R=min(ww/2+2,hh*.36);X=w/2;Y=r[1]+R+max(4,(hh-2*R-150)*.35)}else{R=min(hh/2,ww*.32);X=r[2]-R-max(0,(ww*.66-2*R)*.4);Y=r[1]+hh/2}
  if(!all.length){all=[...this.cells,...Array.from({length:SPARE},()=>({spare:true}))];seats();for(const c of all)c.b=[...c.to];this.place()}
  for(const c of this.cells)c.capW=0},
 filter(h,n){hits=h;narrowed=n;seats();goal=ORIGIN;vel=[0,0]},
 place(){if(dirty){tiles()}for(const c of all){c.p=go(view,...c.b);c.q=c.edge.map(e=>go(view,...e));let r=9;for(const e of c.q)r=min(r,hypot(e[0]-c.p[0],e[1]-c.p[1]));c.r=r}},
 grab(){held=true;vel=[0,0]},
 drop(moved){held=false;if(!moved)vel=[0,0]},
 bring(c){goal=c},enter(c){goal=c;vel=[0,0]},focus(c){if(c&&matchMedia('(pointer: coarse)').matches)goal=c},
 move(x,y,dx,dy,down){if(!down)return;goal=null;const f=(u,v)=>{let a=(u-X)/R,b=(v-Y)/R,l=hypot(a,b);if(l>.9){a*=.9/l;b*=.9/l}return [a,b]},p=f(x-dx,y-dy),q=f(x,y);view=then(then(slide(...q),slide(-p[0],-p[1])),view);vel=[mix(vel[0],dx/R*60,.35),mix(vel[1],dy/R*60,.35)]},
 step(dt,env){
  let moving=held;const still=env.calm();let shift=false
  for(const c of all){const m=slide(-c.b[0],-c.b[1]),d=go(m,...c.to),l=hypot(...d);if(l<.0008){if(l){c.b=[...c.to];shift=true}continue}shift=moving=true;const k=still?1:1-exp(-dt*3.6);c.b=go(slide(...c.b),d[0]*k,d[1]*k)}
  if(shift)dirty=true
  if(!held&&!goal&&hypot(...vel)>.02){view=then(slide(clamp(vel[0]*dt/2,-.2,.2),clamp(vel[1]*dt/2,-.2,.2)),view);const k=exp(-dt*2.6);vel=[vel[0]*k,vel[1]*k];moving=true}
  if(goal){const p=go(view,...goal.b),l=hypot(...p),k=still?1:1-exp(-dt*(env.chosen?7:4.5));if(l<.002&&!env.chosen&&!shift)goal=null;if(l>1e-4){view=then(slide(-p[0]*k,-p[1]*k),view);moving=true}}
  this.place();dirty=false
  // 真ん中から作品がなくなったら、いちばん近い作品まで転がって戻る
  let mid=null;for(const c of all)if(!mid||hypot(...c.p)<hypot(...mid.p))mid=c
  let work=null;for(const c of world.cells)if((!narrowed||c.on)&&(!work||hypot(...c.p)<hypot(...work.p)))work=c
  if(!held&&!goal&&!shift&&hypot(...vel)<=.12&&(mid.spare||(narrowed&&!mid.on)))goal=work
  const want=env.hot||work,quiet=held||hypot(...vel)>.35&&!env.hot;if(cap!==want||quiet){capA=max(0,capA-dt*7);if(!capA&&!quiet)cap=want;moving=true}else if(capA<1){capA=min(1,capA+dt*5);moving=true}
  for(const c of world.cells){const t=c===env.hot?1:0,v=mix(c.g||0,t,still?1:1-exp(-dt*10));if(abs(v-(c.g||0))>.002)moving=true;c.g=v}
  return moving
 },
 at(x,y){const a=(x-X)/R,b=(y-Y)/R;if(a*a+b*b>1)return null;return world.cells.find(c=>{let inn=false;const q=c.q;for(let i=0,j=q.length-1;i<q.length;j=i++)if((q[i][1]>b)!==(q[j][1]>b)&&a<(q[j][0]-q[i][0])*(b-q[i][1])/(q[j][1]-q[i][1])+q[i][0])inn=!inn;return inn})},
 spot:c=>({x:X+R*c.p[0],y:Y+R*c.p[1],r:max(3,c.r*R*.92)}),
 draw(G,env){
  g=G;const z=env.z,k=env.chosen?env.k:1,path=c=>{g.beginPath();c.q.forEach((e,i)=>i?g.lineTo(X+R*e[0],Y+R*e[1]):g.moveTo(X+R*e[0],Y+R*e[1]));g.closePath()}
  if(z<.97){g.fillStyle='#0d0a08';g.beginPath();g.arc(X,Y,R,0,2*PI);g.fill()
   g.lineJoin='round'
   for(const c of all)if(c.spare&&c.r*R>.9){path(c);g.fillStyle='#211812';g.fill();g.strokeStyle='#7d5a2b';g.lineWidth=clamp(c.r*R*.06,.3,1.2);g.stroke()}}
  const list=[...world.cells].sort((a,b)=>(a.g||0)-(b.g||0)||(a===env.chosen?1:0))
  for(const c of list){const r=c.r*R;if(r<.8||(z>.97&&c!==env.chosen))continue;const x=X+R*c.p[0],y=Y+R*c.p[1];g.save();path(c);g.fillStyle=c.bg;g.fill()
   if(r>4){g.clip();let far=r;if(c.img)for(const e of c.q)far=max(far,hypot(e[0]-c.p[0],e[1]-c.p[1])*R);env.figure(c,x,y,c.img?far:r*1.12)}g.restore()
   if(narrowed&&!c.on&&z<.5){path(c);g.fillStyle='rgba(13,10,8,.5)';g.fill()}
   path(c);g.strokeStyle='#16100c';g.lineWidth=clamp(r*.085,.5,5);g.stroke()
   if(c.g>.02&&z<.9){g.globalAlpha=c.g*(1-z);g.strokeStyle='#ffc861';g.lineWidth=clamp(r*.1,2,4)/k;g.stroke();g.globalAlpha=1}}
  if(z<.9){g.strokeStyle='#c8924a';g.lineWidth=small?1.5:2.5;g.beginPath();g.arc(X,Y,R,0,2*PI);g.stroke()}
  if(cap&&capA>0&&z<.4)caption(cap,capA*(1-z*2.5))
 }}
// 題名は円盤の外に大きく置く
function caption(c,a){
 const w=small?rect[2]-rect[0]-20:X-R-rect[0]-46,f=small?23:clamp(w*.115,24,42),q=small?15:16.5,F='"Zen Kaku Gothic New","Hiragino Sans",sans-serif'
 const wrap=s=>{const o=[];let t='';for(const ch of s){if(t&&g.measureText(t+ch).width>w&&!'、。？！）ー'.includes(ch)){o.push(t);t=ch}else t+=ch}o.push(t);return o}
 if(c.capW!==w){g.font=`400 ${f}px ${BIG}`;const T=wrap(c.title);g.font=`500 ${q}px ${F}`;c.cap=[T,wrap(c.line)];c.capW=w}
 const [T,Q]=c.cap,x=small?W/2:rect[0]+6,h=T.length*f*1.34+12+Q.length*q*1.7;let y=small?Y+R+12:max(rect[1]+20,Y-h/2)
 g.globalAlpha=clamp(a);g.textAlign=small?'center':'left';g.textBaseline='middle';g.fillStyle='#f7ecd2';g.font=`400 ${f}px ${BIG}`;for(const s of T){g.fillText(s,x,y+f*.67);y+=f*1.34}y+=12
 g.fillStyle='#e3d3b2';g.font=`500 ${q}px ${F}`;for(const s of Q){g.fillText(s,x,y+q*.85);y+=q*1.7}g.globalAlpha=1
}
world.fonts=()=>document.fonts.load(`400 30px "Dela Gothic One"`,world.cells.map(c=>c.title).join('')).then(()=>{for(const c of world.cells)c.capW=0;Wall.wake()},()=>{})
Shell(world,{wall:'#16120f',font:'"Zen Kaku Gothic New","Hiragino Sans",sans-serif',card:'#fff',cardInk:'#000',hint:'引くと転がる。押すと、作品へ。',hintTouch:'引くと転がる。触れて、もう一度押すと作品へ。'})
}
