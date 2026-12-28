const HIGH=4.9,BACK=4.1,ch=5,terrainKey=9,hall={hidden:true},locked=false,seat={},W={};
// 走る道。道のり STEP ごとに位置と向きを覚え、轍と横木はその記録から描く。
const STEP=.03,view=$('view'),c=view.getContext('2d');
let speeds=[160,160],s={t:0,l:0,r:0},play=!reduce,mode=0,old=false,pick=0,trail=[],pos={x:0,y:0,h:0,d:0},cam={},size=[0,0],dpr=1,last=0,sleeping=false;
const kappa=()=>-($('steer').value/100)*2.1;
function advance(ds){
 const k=kappa(),h=pos.h+k*ds/2;pos={x:pos.x+ds*cos(h),y:pos.y+ds*sin(h),h:pos.h+k*ds,d:pos.d+ds,straight:abs(k)<.02};
 s.l+=ds*(1-k*w);s.r+=ds*(1+k*w)
}
// 記録の区切りをまたぐときは、ちょうど STEP の倍数で一度止める。間隔がそろい、曲がり角でも模様が崩れない。
let marks=0;
function travel(ds){
 const end=pos.d+ds;
 while(end-pos.d>1e-9){
  const next=(marks+1)*STEP,go=min(end,next);advance(go-pos.d);
  if(go===next){pos.d=next;marks++;trail.push(pos);if(trail.length>520)trail.shift()}
 }
}
function ahead(){
 const k=kappa(),out=[pos];let q=pos;
 for(let i=0;i<90;i++){const h=q.h+k*STEP;q={x:q.x+STEP*cos(h),y:q.y+STEP*sin(h),h:q.h+k*STEP,d:q.d+STEP,straight:abs(k)<.02};out.push(q)}
 return out
}
function aim(dt){
 const e=k=>cam.h===undefined||!dt?1:1-exp(-dt*k);
 const dh=pos.h-(cam.h??pos.h);cam.h=(cam.h??pos.h)+dh*e(7);cam.m=mix(cam.m??mode,mode,e(4));
 const m=smooth(clamp(cam.m)),hi=mix(HIGH,10.5,m)*w,back=mix(BACK,10.5,m)*w,wide=size[0]/size[1]*444;
 const T=[cos(cam.h),sin(cam.h),0],N=[0,0,1],side=[-sin(cam.h),cos(cam.h),0];
 const down=mix(.46+.05*clamp((wide-250)/420),.70,m),Z=V(mul(T,cos(down)),N,-sin(down)),R=mul(side,-1),U=cross(R,Z);
 W.view={p:V(V([pos.x,pos.y,0],T,-back),N,hi),R,U,Z,f:mix(300*clamp(wide/800,.72,.95),520*clamp(wide/560,.62,1),m)};
}
const seen=p=>{const q=W.view,a=p[0]-q.p[0],b=p[1]-q.p[1],h=p[2]-q.p[2],z=a*q.Z[0]+b*q.Z[1]+h*q.Z[2],k=q.f/max(z,.012);return [300+k*(a*q.R[0]+b*q.R[1]+h*q.R[2]),222-k*(a*q.U[0]+b*q.U[1]+h*q.U[2]),z]};
// 道のり d、左へ v の点。
function place(list,d,v){
 const i=clamp(floor((d-list[0].d)/STEP),0,list.length-1),a=list[i],b=list[i+1]||a,t=b===a?0:clamp((d-a.d)/(b.d-a.d)),h=mix(a.h,b.h,t);
 return [mix(a.x,b.x,t)-v*w*sin(h),mix(a.y,b.y,t)+v*w*cos(h),0]
}
const NEAR=.03;
function strip(list,from,to,v,half,color,alpha){
 // 遠くでも途切れない帯。
 const a=[],b=[];for(let d=from;;d=min(to,d+STEP)){const p=seen(place(list,d,v+half)),q=seen(place(list,d,v-half));if(p[2]>NEAR&&q[2]>NEAR){a.push(p);b.push(q)}if(d>=to)break}
 if(a.length<2)return;c.globalAlpha=alpha;c.fillStyle=color;c.beginPath();for(const p of a)c.lineTo(p[0],p[1]);for(const p of b.reverse())c.lineTo(p[0],p[1]);c.fill()
}
function motif(list,design,j,cell,from,to){
 const o=j?-1:1,origin=cell*.15,mid=seen(place(list,clamp(origin+.075,from,to),o));if(mid[2]<-.1)return;
 const unitPx=W.view.f*w/max(mid[2],.05),detail=clamp((unitPx*HW-1.7)/2.2);if(detail<=0)return;
 for(const q of design.parts[j][((cell%design.n)+design.n)%design.n]){
  c.beginPath();let on=false,z=1e9,any=false,sum=0,n=0;
  for(const [u,v] of q.pts){
   const d=origin+u*w;if(d>to||d<from){on=false;if(q.width)continue;}
   const p=seen(place(list,clamp(d,from,to),o+v));if(p[2]<NEAR){if(!q.width){any=false;break}on=false;continue}
   if(on)c.lineTo(p[0],p[1]);else c.moveTo(p[0],p[1]);on=true;any=true;sum+=p[2];n++
  }
  if(!any)continue;c.globalAlpha=q.a*detail;
  if(q.width){c.strokeStyle=q.c;c.lineWidth=max(.7,q.width*w*W.view.f/(sum/n));c.stroke()}else{c.fillStyle=q.c;c.fill()}
 }
}
function rungs(list,from,to,alpha){
 for(let n=ceil(from/.15);n*.15<=to;n++){
  const d=n*.15,a=seen(place(list,d,.68)),b=seen(place(list,d,-.68));if(min(a[2],b[2])<NEAR)continue;
  const i=clamp(floor((d-list[0].d)/STEP),0,list.length-1),gold=list[i].straight;
  c.globalAlpha=alpha*clamp((4.6-a[2])/1.6)*(gold?.92:.4);if(c.globalAlpha<.01)continue;
  c.strokeStyle=gold?'#f7c95f':'#cfe9e6';c.lineWidth=clamp((gold?.06:.04)*w*W.view.f/a[2],.8,9);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()
 }
}
function ground(){
 const G=.6,q=W.view,cx=round(pos.x/G),cy=round(pos.y/G),n=11;c.strokeStyle='#2a7f86';c.lineWidth=1;
 for(const axis of [0,1])for(let i=-n;i<=n;i++){
  c.beginPath();let on=false,far=0;
  for(let k=-n*2;k<=n*2;k++){const u=(axis?cx:cy)*G+i*G,t=(axis?cy:cx)*G+k*G/2,p=seen(axis?[u,t,0]:[t,u,0]);if(p[2]<NEAR){on=false;continue}on?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]);on=true}
  c.globalAlpha=.34*(1-abs(i)/(n+1));c.stroke()
 }
}
function sky(hy){
 const g=c.createLinearGradient(0,0,0,444);g.addColorStop(0,'#07121d');g.addColorStop(clamp(hy/444),'#0e3340');g.addColorStop(clamp(hy/444+.05),'#081f29');g.addColorStop(1,'#050f16');
 c.globalAlpha=1;c.fillStyle=g;c.fillRect(-900,0,2400,444);
 c.fillStyle='#e9f6ff';for(let i=0;i<70;i++){const a=((i*2.399+cam.h)%TAU+TAU)%TAU-PI,x=300+a*330,y=hy-6-((i*67)%101)/101*hy;c.globalAlpha=.25+.5*((i*37)%10)/10;c.fillRect(x,y,1.4,1.4)}
}
function facingLens(){
 const f={p:[pos.x,pos.y,0],T:[cos(pos.h),sin(pos.h),0],side:[-sin(pos.h),cos(pos.h),0],N:[0,0,1]};
 onboardCar(c,{f})
}
function draw(){
 const k=size[1]/444,d=pos.d,design=old?present:designs[pick],run=trail.concat(pos);
 c.setTransform(dpr*k,0,0,dpr*k,dpr*(size[0]/2-300*k),0);c.lineCap='round';c.lineJoin='round';
 sky(clamp(222-W.view.f*Math.tan(asin(-W.view.Z[2])),-60,440));
 ground();
 const next=ahead(),end=next[next.length-1].d,start=run[0].d;
 rungs(next,d,end,.42);for(const j of [0,1])strip(next,d,end,j?-1:1,.03,design.base[j],.36);
 rungs(run,start,d,1);
 for(const j of [0,1])strip(run,start,d,j?-1:1,old?.045:HW,design.base[j],old?1:.17);
 if(!old){
  // 遠くでは模様を畳み、色の帯だけにする。
  for(const j of [0,1]){const z=q=>seen(place(run,q,0))[2],limit=W.view.f*w*HW/3.2;let a=null;for(let q=start;q<d;q+=.15)if(z(q)>limit){a??=q}else if(a!==null){strip(run,a,q,j?-1:1,HW*.7,design.base[j],.85);a=null}}
  for(let n=floor(start/.15)+1;n*.15<=d;n++)for(const j of [0,1])motif(run,design,j,n,start,d)
 }
 c.globalAlpha=1;[model,showOld]=[designs[pick].car[1]?designs[pick].car[0]*3:designs[pick].car[0],!!designs[pick].car[1]];
 facingLens()
}
function fit(){const r=$('stage').getBoundingClientRect();dpr=min(2,devicePixelRatio||1);if(size[0]!==r.width||size[1]!==r.height){size=[r.width,r.height];view.width=round(r.width*dpr);view.height=round(r.height*dpr)}}
function steer(){const k=kappa(),v=+$('speed').value;speeds=[v*(1-k*w),v*(1+k*w)]}
let dirty=true;
function tick(now){
 const dt=min(.05,(now-last)/1000);last=now;
 if(!document.hidden&&!sleeping&&(play||dirty||abs((cam.m??0)-mode)>.002)){
  steer();if(play)travel($('speed').value/100*dt);
  aim(reduce?0:dt);draw();dirty=false
 }
 requestAnimationFrame(tick)
}
// 札: 車を後ろ上から、その下に轍を真上から。上が進む向き、左が左の輪。
function card(cv,d){
 const g=cv.getContext('2d'),r=2;cv.width=220;cv.height=400;g.setTransform(r,0,0,r,0,0);
 const u=33,cx=55,top=83;g.lineCap=g.lineJoin='round';
 for(let n=0;n<2;n++){g.strokeStyle='#f7c95f';g.globalAlpha=.75;g.lineWidth=1.4;const y=top+n*CELL*u+3;g.beginPath();g.moveTo(cx-u*.66,y);g.lineTo(cx+u*.66,y);g.stroke()}
 for(const j of [0,1])for(let k=0;k<2;k++)for(const q of d.parts[j][(1-k+4)%d.n]){
  g.globalAlpha=q.a;g.beginPath();for(const [a,v] of q.pts)g.lineTo(cx+(j?1:-1)*u-v*u,top+3+(k*CELL+CELL-a)*u);
  if(q.width){g.strokeStyle=q.c;g.lineWidth=max(.8,q.width*u);g.stroke()}else{g.fillStyle=q.c;g.fill()}
 }
 g.globalAlpha=1;
 const b=.42,a=PI/2-.16,T=[cos(a),-sin(a)*sin(b),-sin(a)*cos(b)],Q=[-sin(a),-cos(a)*sin(b),-cos(a)*cos(b)],N=[0,-cos(b),sin(b)];
 [model,showOld]=[d.car[1]?d.car[0]*3:d.car[0],!!d.car[1]];racer({T,L:Q,N,p:[cx,77],g:u*.72,dist:[.05,.05],link:true,pen:g})
}
function choose(i,move){
 pick=i;const d=designs[i];$('name').textContent=d.name;$('l').textContent=d.left;$('r').textContent=d.right;$('lc').style.background=d.base[0];$('rc').style.background=d.base[1];
 [...$('cars').children].forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));
 if(move)$('cars').scrollTo({left:$('cars').children[i].offsetLeft-$('cars').clientWidth/2+62,behavior:reduce?'auto':'smooth'});
 dirty=true
}
designs.forEach((d,i)=>{const b=document.createElement('button');b.type='button';b.innerHTML='<canvas aria-hidden="true"></canvas><span>'+d.name.replace('（','<br>（')+'</span>';b.onclick=()=>choose(i,true);$('cars').append(b);card(b.firstChild,d)});
$('views').onclick=e=>{const b=e.target.closest('button');if(!b)return;mode=+b.dataset.v;for(const q of $('views').children)q.setAttribute('aria-pressed',String(q===b));dirty=true};
$('old').onclick=()=>{old=!old;$('old').setAttribute('aria-pressed',String(old));dirty=true};
$('run').onclick=()=>{play=!play;$('run').textContent=play?'停止':'走る'};if(!play)$('run').textContent='走る';
$('steer').oninput=$('speed').oninput=()=>dirty=true;
new ResizeObserver(()=>{fit();dirty=true}).observe($('stage'));
new IntersectionObserver(l=>sleeping=!l[0].isIntersecting).observe($('stage'));
// 選んだ車を見せる前に、少しだけ道をつけておく。
trail.push(pos);steer();travel(9);
fit();choose(0);requestAnimationFrame(t=>{last=t;tick(t)});
