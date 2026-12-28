'use strict';
(()=>{
 const modal=$('#study'),slider=$('#distance'),choices=all('#study .choose button');
 const models=new Map(),canvases=all('#study canvas');
 const size=192;
 const cache=[[],[]],figures=all('#study figure');
 const names=[['丸めた紙','平らな紙'],['とんがり帽子','球面'],['波打つ紙','滑らかな鞍形']];
 let mode,model,views=[],spin=.65,hold,resumeMain,auto=0;
 let offset=0,angle=0,wanted=26,sharp,draw=[],pending=0,circles,turning=false;
 function geometry(point){
  const points=[];
  for(let i=0;i<size;i++){
   let line=[];
   for(let j=0;j<=40;j++)line.push(point(i,j/40));
   points.push(line)
  }
  return {point,points}
 }
 // Cache a full mesh and a smaller one for active rotation. The canvas
 // itself stays the same size, so the layout and input coordinates stay put.
 function layer(index,fast){
  const n=fast?96:size,steps=fast?10:40,w=fast?300:600,h=w*.85;
  const key=fast?1:0;
  if(!cache[index][key]){
   const sheet=document.createElement('canvas');sheet.width=w;sheet.height=h;
   const ctx=sheet.getContext('2d');
   const nodes=Array.from({length:n+1},()=>Array.from({length:steps+1},()=>new Float64Array(6)));
   const array=()=>new Float32Array(w*h);
   cache[index][key]={n,steps,w,h,nodes,sheet,ctx,depths:array(),radii:array(),turns:array(),image:ctx.createImageData(w,h)}
  }
  return cache[index][key]
 }
 function build(view,canvas,index,fast){
  const g=canvas.getContext('2d');
  const {n,steps,w,h,nodes,sheet,ctx,depths,radii,turns,image}=layer(index,fast);
  const pixels=image.data;pixels.fill(0);depths.fill(-3);
  // The steepest spherical normal is k radians from vertical. Keep the
  // whole cap front-facing, even at 105 degrees of angular deficit.
  const tilt=mode===0?0:mode===1?(index?Math.min(.42,.60*(Math.PI/2-model.k)):.4):.30;
  const c=cs(spin),s=sn(spin),snE=cs(tilt),csE=sn(tilt);
  function project3([x,y,z]){
   const yy=s*x+c*y;
   return [c*x-s*y,yy*snE-z*csE,yy*csE+z*snE]
  }
  let y0=1,y1=-1,xmax=0;
  for(let i=0;i<=n;i++){
   const col=view.points[(i%n)*size/n];
   for(let j=0;j<=steps;j++){
    const [x,y,z]=col[j*40/steps],p=nodes[i][j],yy=s*x+c*y;
    p[0]=c*x-s*y;p[1]=yy*snE-z*csE;p[2]=yy*csE+z*snE;
    p[3]=j/steps;p[4]=i/n;
    y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]);xmax=Math.max(xmax,abs(p[0]))
   }
  }
  const k=Math.min(.46*w/xmax,.88*h/(y1-y0)),cy=h/2-k*(y1+y0)/2;
  function projectXY(x,y,z){return [w*.5+x*k,cy+y*k,z]}
  for(let i=0;i<=n;i++)for(let j=0;j<=steps;j++){
   const b=nodes[i][Math.min(steps,j+1)],q=nodes[i][Math.max(0,j-1)],l=nodes[(i+n-1)%n][j||1],r=nodes[(i+1)%n][j||1];
   const X=b[0]-q[0],Y=b[1]-q[1],Z=b[2]-q[2],dx=r[0]-l[0],dy=r[1]-l[1],dz=r[2]-l[2];
   const nx=Y*dz-Z*dy,ny=Z*dx-X*dz,nz=X*dy-Y*dx;
   nodes[i][j][5]=.69+.38*(-.53*nx-.41*ny+.74*nz)/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1)
  }
  for(const col of nodes)for(const p of col){p[0]=w*.5+p[0]*k;p[1]=cy+p[1]*k}
  function paint(a,b,c){
   const u=b[0]-a[0],v=b[1]-a[1],U=c[0]-a[0],V=c[1]-a[1],det=u*V-v*U;
   if(abs(det)<1e-7)return;
   const xmin=Math.floor(Math.min(a[0],b[0],c[0])),xmax=Math.ceil(Math.max(a[0],b[0],c[0]));
   const ymin=Math.floor(Math.min(a[1],b[1],c[1])),ymax=Math.ceil(Math.max(a[1],b[1],c[1]));
   for(let y=ymin;y<=ymax;y++)for(let x=xmin;x<=xmax;x++){
    let t=((x-a[0])*V-(y-a[1])*U)/det,j=(u*(y-a[1])-v*(x-a[0]))/det,q=1-t-j;
    if(q<-.000001||j<-.000001||t<-.000001)continue;
    const h=y*w+x,z=q*a[2]+t*b[2]+j*c[2];if(z<depths[h])continue;
    depths[h]=z;
    let R=q*a[3]+t*b[3]+j*c[3],A=q*a[4]+t*b[4]+j*c[4],L=q*a[5]+t*b[5]+j*c[5];
    radii[h]=R;
    turns[h]=R>0?(q*a[3]*a[4]+t*b[3]*b[4]+j*c[3]*c[4])/R:0;
    const grid=Math.min(abs(R*8-Math.round(R*8))/.044,abs(A*24-Math.round(A*24))*R/.022);
    L*=1-.28*clamp(1-grid);
    let wedge=index===0&&mode===2&&A>tau/model.target;
    pixels[4*h]=L*(wedge?238:255);pixels[4*h+1]=L*(wedge?105:246);pixels[4*h+2]=L*(wedge?70:219);pixels[4*h+3]=255
   }
  }
  for(let i=0;i<n;i++){
   const a=nodes[i],b=nodes[i+1];
   for(let j=1;j<=steps;j++){paint(a[j-1],b[j-1],a[j]);paint(a[j],b[j-1],b[j])}
  }
  ctx.putImageData(image,0,0);
  const project=p=>projectXY(...project3(p));
  const origin=project([0,0,0]);
  let needle;
  function coords(e){
   const box=canvas.getBoundingClientRect();
   return [(e.clientX-box.left)*w/box.width,(e.clientY-box.top)*h/box.height]
  }
  function grip(e){
   const [x,y]=coords(e),dx=needle[0]-x,dy=needle[1]-y;
   return Math.hypot(dx,dy)<w*7/canvas.clientWidth?[dx,dy]:null
  }
  function pick(e,delta){
   const pos=coords(e),x=Math.round(pos[0]+(delta?.[0]||0)),y=Math.round(pos[1]+(delta?.[1]||0));
   if(x<0||x>=w||y<0||y>=h)return;
   const at=y*w+x;
   if(depths[at]===-3)return;
   return [radii[at],index===0&&mode?sharp.bearing(turns[at]):turns[at]*tau]
  }
  function render({points,pin}){
   const scale=w/canvas.clientWidth;
   g.save();g.scale(canvas.width/w,canvas.height/h);g.clearRect(0,0,w,h);g.drawImage(sheet,0,0);
   let prev=project(points.at(-1));
   g.lineCap='round';g.strokeStyle='#0b385b';
   // Every chosen projection is single-valued, including the spherical rim.
   needle=project(pin);let span=0;
   for(const point of points){
    const p=project(point);span=Math.max(span,abs(p[0]-needle[0]),abs(p[1]-needle[1]));
    g.beginPath();g.moveTo(prev[0],prev[1]);g.lineTo(p[0],p[1]);
    g.lineWidth=scale*(1.35+1.45*abs(sn(Math.atan2(p[1]-prev[1],p[0]-prev[0])-.6)));g.stroke();
    prev=p
   }
   function dot([x,y],radius,fill,stroke='#fff6dd'){
    g.beginPath();g.arc(x,y,radius*scale,0,tau);
    g.fillStyle=fill;g.fill();g.lineWidth=1.3*scale;g.strokeStyle=stroke;g.stroke()
   }
   if(!index&&mode&&offset>0){
    const touching=Paper.relation(+slider.value/100,offset)===0;
    const [x,y]=origin,dx=needle[0]-x,dy=needle[1]-y;
    const side=dx>0?-1:1;
    const tx=clamp(x+side*35*scale,18*scale,w-18*scale),ty=clamp(y+(dy>0?-21:21)*scale,11*scale,h-11*scale);
    g.beginPath();g.moveTo(x,y);g.lineTo(tx,ty);g.lineWidth=1.2*scale;g.strokeStyle='#553923';g.stroke();
    g.fillStyle=touching?'#ffcf79':'#153c3b';
    g.beginPath();g.roundRect(tx-16*scale,ty-9*scale,32*scale,18*scale,4*scale);g.fill();
    g.textAlign='center';g.textBaseline='middle';g.font='500 '+11*scale+'px sans-serif';
    g.fillStyle=touching?'#133b3e':'#fff3d5';g.fillText('頂点',tx,ty);
    if(touching)dot(origin,6.3,'#ffcb62','#70411e');
    dot(origin,2.6,'#3f3228')
   }
   dot(needle,clamp(span/scale*.35,2.35,5.3),'#ca4825');
   g.restore()
  }
  return {pick,grip,render}
 }
 // Match initial directions, accounting for the nonuniform relation between
 // developed arc length and azimuth of a folded paper with excess angle.
 function paperChart(mode,D,T){
  const fn=shape(mode,D,1),lo=mode===1?D/2:0;
  const ray=f=>fn(lo+T*f);
  function bearing(f){const [x,y]=ray(f);return Math.atan2(y,x)}
  const start=bearing(0);
  function position(a){
   const target=((a-start)%tau+tau)%tau;
   let l=0,h=1;
   for(let j=0;j<24;j++){
    const t=(l+h)/2,delta=bearing(t)-start;
    if((delta<0?delta+tau:delta)<target)l=t;else h=t
   }
   return (l+h)/2
  }
  const point=(f,r)=>ray((f%1+1)%1).map(x=>x*r);
  function circle(a,s,r){
   const f=position(a),disk=Paper.disk(mode,D,r,s),points=[];
   for(let i=0;i<size;i++){
    const [q,t]=disk.at(i/size);points.push(point(f+t/T,q))
   }
   return {points,pin:point(f,s),length:disk.length}
  }
  return {bearing,circle,point}
 }
 function flatChart(bend){
  const point=(i,r)=>roll(bend,r,i*tau/size);
  function circle(a,s,r){
   const disk=Paper.disk(0,0,r,s);
   const points=Array.from({length:size},(_,i)=>{
    const [q,t]=disk.at(i/size);return roll(bend,q,a+t)
   });
   return {points,pin:roll(bend,s,a),length:disk.length}
  }
  return {point,circle}
 }
 const labels=all('#study strong'),verdict=all('#verdict span'),shift=$('#shift');
 let geometryKey='',keyXY=null;
 function refresh(){
  const limit=100-Math.round(offset*100);
  slider.value=Math.min(wanted,limit);
  const rr=Number(slider.value)/100;
  slider.style.setProperty('--t',(slider.value-5)*100/95+'%');
  change($('#study output'),rr.toFixed(2));
  change($('#offset'),'中央からの距離　'+offset.toFixed(2));
  slider.setAttribute('aria-valuetext','半径 '+rr.toFixed(2));
  change($('#study .track span'),wanted>limit?'縁で制限':'半径');
  change(shift,offset?'中央に戻す':wanted>=50?'半径を0.26に':'針を動かす');
  const edge=Paper.relation(rr,offset),cut=mode===1;
  const key=[mode,deg,offset,angle,rr].join('/');
  if(key!==geometryKey){
   circles=[sharp.circle(angle,offset,rr),mode?Surfaces.circle(model,angle,offset,rr):model.circle(angle,offset,rr)];
   geometryKey=key
  }
  figures[0].classList.toggle('atVertex',mode!==0&&edge===0);
  circles.forEach((circle,i)=>{
   draw[i].render(circle);
   const percent=circle.length*100/(tau*rr);
   change(labels[i],mode===0||(!i&&edge<=0)?'100%':percent.toFixed(abs(percent-100)<.01?3:2)+'%')
  });
  let lines;
  const describe=mode===1?'正の曲率':'負の曲率';
  change($('#study #guide span'),!mode?'曲げるだけで、一周は変わる？':edge<0?'左は頂点だけ。右は全体に'+describe+'。':'どこで一周が平面と同じになる？');
  if(!mode)lines=['丸めても、一周の長さは同じ。','広げれば、どこもぴたりと机につきます。'];
  else if(rr===1)lines=['外の縁は、左右とも同じ長さ。','小さな円でも同じでしょうか。'];
  else if(edge>0)lines=[cut?'左は紙を抜いたので、一周が短い。':'左は紙を足したので、一周が長い。',offset?'頂点が円の外に出るまで動かそう。':'頂点から離れると、どうなる？'];
  else if(edge===0)lines=['頂点に触れた。左はちょうど 100%！',cut?'球面の一周は、まだ短い。':'鞍形の一周は、まだ長い。'];
  else lines=['左の円の内側は、平らに広がる。',cut?'球面はどこでも、一周が短い。':'鞍形はどこでも、一周が長い。'];
  verdict.forEach((e,i)=>change(e,lines[i]))
 }
 function reproject(fast=false){
  turning=fast;draw=views.map((v,i)=>build(v,canvases[i],i,fast));refresh()
 }
 function stop(){cancelAnimationFrame(auto);cancelAnimationFrame(pending);pending=auto=0}
 function choose(i){
  stop();hold=null;mode=i;
  const key=mode+'-'+deg,D=deg*tau/360;
  if(!models.has(key)){
   const model=mode?Surfaces.model(mode===1?-1:1,D,size):flatChart(0);
   const sharp=mode?paperChart(mode,D,model.target):flatChart(1.56);
   models.set(key,{model,sharp,views:[geometry(mode?(j,r)=>sharp.point(j/size,r):sharp.point),geometry(model.point)]});
   if(models.size>4)models.delete(models.keys().next().value)
  }
  ({model,views,sharp}=models.get(key));
  choices.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
  all('#study figcaption').forEach((el,j)=>{
   change(el,names[i][j]);canvases[j].setAttribute('aria-label',names[i][j]+'の針を動かす')
  });
  change($('#study h2'),i?'尖りと丸み':'丸めた紙と平らな紙');

  change($('#why'),i?'左の紙は、頂点を含まない部分を小さく切り出せば、机にぴたりと広がります。曲率は頂点の一点に集まっています。右は、どこを小さく切り出しても、伸ばしたり縮めたりせずには平らにできません。':'紙を丸めても、紙に沿って測る長さは変わりません。元に戻せば同じ円が描かれています。このように平らに広げられる面のガウス曲率は 0 です。');
  change($('#surfaceNote'),[
   '上から見た線の形が違っても、紙の上を歩くアリが測る円周はどちらも 2πr です。',
   '右は半径 R の球面の一部です。どの点でも曲率は 1/R² で、面に沿って測った半径 r の円周は 2πR sin(r/R) です。',
   '右は双曲放物面 z = b(x² − y²)/2 の一部です。曲率は −b² / (1 + b²(x² + y²))² で、どの点でも負です。針から面に沿ってまっすぐ進む道を各方向に数値計算し、同じ距離の点を結んで円周を近似しています。'
  ][mode]);
  reproject()
 }
 function place(s,a,viaKeys=false){
  if(!viaKeys)keyXY=null;
  offset=s<.025?0:Math.min(.94,Paper.tick(s));
  if(offset)angle=a;
  refresh()
 }
 // Move at fixed radius. Pause at tangency long enough to see the
 // ink pass the vertex. A manual gesture cancels the whole sequence.
 function travel(target,delay=0){
  stop();const start=offset,rr=wanted/100;
  if(reduced){place(target,angle);return}
  const pauseAtVertex=mode&&target>rr&&start<rr;
  let t0;
  function tick(t){
   t0??=t;
   const ms=t-t0-delay;
   let v;
   if(ms<0)v=start;
   else if(!pauseAtVertex)v=start+(target-start)*smooth(ms/850);
   else if(ms<1450)v=start+(rr-start)*smooth(ms/1450);
   else if(ms<2950)v=rr;
   else v=rr+(target-rr)*smooth((ms-2950)/1250);
   place(v,angle);
   if(ms<(pauseAtVertex?4200:850))auto=requestAnimationFrame(tick)
  }
  auto=requestAnimationFrame(tick)
 }
 function demo(){
  if(offset)return travel(0);
  if(wanted>=50){wanted=26;refresh()}
  travel(Math.min(.56,1-wanted/100))
 }
 shift.onclick=demo;
 choices.forEach((e,i)=>e.onclick=()=>choose(i));
 slider.onpointerdown=stop;
 slider.oninput=()=>{stop();wanted=Math.min(+slider.value,100-Math.round(offset*100));refresh()};
 $('#smoothOpen').onclick=()=>{
  resumeMain=playing;seek(p);modal.showModal();modal.scrollTop=0;
  offset=Paper.tick(slide);keyXY=null;spin=.56;wanted=Math.round(100*r);
  angle=-spin;choose(m);
  if(offset){angle=m?sharp.bearing(bearing):bearing*tau;refresh()}
  else if(!reduced&&wanted<50)travel(Math.min(.56,1-wanted/100),1500)
 };
 canvases.forEach((canvas,i)=>{
  canvas.onpointerdown=e=>{
   if(hold||e.button!==0)return;
   stop();const delta=draw[i].grip(e),point=draw[i].pick(e);
   hold={x:e.clientX,spin,id:e.pointerId,move:!!(delta||point),delta};
   canvas.setPointerCapture(e.pointerId);
   if(!delta&&point)place(...point)
  };
  canvas.onpointermove=e=>{
   if(!hold||hold.id!==e.pointerId)return;
   if(hold.move){
    const point=draw[i].pick(e,hold.delta);
    if(point){hold.point=point;if(!pending)pending=requestAnimationFrame(()=>{pending=0;if(hold)place(...hold.point)})}
   }else{
    keyXY=null;spin=hold.spin+(e.clientX-hold.x)*3/canvas.clientWidth;
    if(!pending)pending=requestAnimationFrame(()=>{pending=0;reproject(true)})
   }
  };
  canvas.onpointercancel=canvas.onpointerup=canvas.onlostpointercapture=e=>{
   if(hold?.id!==e.pointerId)return;
   const flush=!!pending;stop();
   if(hold.move){if(flush&&hold.point)place(...hold.point)}
   else if(flush||turning)reproject();
   hold=null
  };
  canvas.onkeydown=e=>{
   const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
   if(!dir&&e.key!=='Home')return;
   e.preventDefault();stop();
   if(!dir)return place(0,angle);
   // Keep exact key steps in the tangent plane. Rounding a polar radius
   // after each step would accumulate a direction-dependent drift.
   const [px,py]=keyXY||[offset*cs(angle+spin),offset*sn(angle+spin)];
   const x=px+dir[0]*.04,y=py+dir[1]*.04,s=Math.hypot(x,y);
   keyXY=s<.025||s>.94?null:[x,y];
   place(s,Math.atan2(y,x)-spin,true)
  }
 });
 new ResizeObserver(()=>{if(modal.open&&draw.length)refresh()}).observe(canvases[0]);
 $('#study .close').onclick=()=>modal.close();
 modal.onclose=()=>{stop();hold=null;if(resumeMain)run(false)};
})();
