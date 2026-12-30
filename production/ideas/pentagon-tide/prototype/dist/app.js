import {clamp,layout,turn} from './floor.js';
const $=id=>document.getElementById(id),canvas=$('sea'),ctx=canvas.getContext('2d');
const choices=[...document.querySelectorAll('[data-to]')];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const ink='#133943', line='#f4f2df';
const blue=['#1d596b','#236778','#21576a','#184758','#266578','#1c4c61'];
const green=['#85bcb1','#9bcdc0','#72b0a9','#81bdb7','#b2d6c5','#67aaa6'];
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
let W,H,dpr,r=.46,direction=1,run=!reduced.matches,hold=0,anim=null,proof=null,drag=null,raf=0,last=0,view,info='';
const cycle=4200;
function polygon(points){
  const path=new Path2D();
  for(const [x,y] of points)path.lineTo(x,y);
  path.closePath();return path;
}
function dot(x,y,r,fill,stroke,width=1){
  ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=fill;ctx.fill();
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
}
function draw(){
  if(!W||!H)return;
  const zoom=proof?.zoom??0,angle=proof?.amount??0;
  view=layout(W,H,r,zoom);
  const {p,q,u,v,I,J,size,pivot,edges}=view;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,W,H);
  ctx.lineJoin='round';ctx.lineCap='round';
  const seam=Math.min(2.5,Math.max(1.55,size*.012));
  const paths=[polygon(p),polygon(q)],grid=new Path2D();
  const bounds=paths.map((_,i)=>{
    const poly=i?q:p, xs=poly.map(a=>a[0]),ys=poly.map(a=>a[1]);
    return [-Math.max(...xs)-seam,W-Math.min(...xs)+seam,-Math.max(...ys)-seam,H-Math.min(...ys)+seam];
  });
  for(let i=I[0];i<=I[1];i++)for(let j=J[0];j<=J[1];j++){
    const x=i*u[0]+j*v[0],y=i*u[1]+j*v[1];
    const index=((i*7+j*11)%6+6)%6;

    for(let k=0;k<2;k++){
      const [x0,x1,y0,y1]=bounds[k];
      if(x<x0||x>x1||y<y0||y>y1)continue;
      ctx.setTransform(dpr,0,0,dpr,dpr*x,dpr*y);
      const local=paths[k];
      ctx.fillStyle=k?green[(index+2)%6]:blue[index];
      ctx.fill(local);
      grid.addPath(local,{e:x,f:y});
    }
  }
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const wash=ctx.createLinearGradient(0,0,W*.7,H);wash.addColorStop(0,'#f3ffe817');wash.addColorStop(1,'#001e361d');
  ctx.fillStyle=wash;ctx.fillRect(0,0,W,H);
  ctx.strokeStyle=line;ctx.lineWidth=seam;ctx.stroke(grid);
  if(proof){
    ctx.strokeStyle='#ffdb7e';ctx.lineWidth=seam*2;
    ctx.stroke(paths[0]);ctx.stroke(paths[1]);
  }
  const tile=proof?turn(p,pivot,angle):p;
  const red=ctx.createLinearGradient(tile[0][0],tile[0][1],tile[2][0],tile[2][1]);
  red.addColorStop(0,'#c7422d');red.addColorStop(1,'#f77a49');
  const face=polygon(tile);
  ctx.fillStyle=red;ctx.fill(face);ctx.strokeStyle='#fff4d6';ctx.lineWidth=seam*1.4;ctx.stroke(face);
  if(proof){
    dot(...pivot,7,ink,line,2);dot(...pivot,2.7,'#ffd573');
  }else{
    const [x,y]=p[1];
    ctx.beginPath();ctx.moveTo(p[0][0]-size,y);ctx.lineTo(p[0][0],y);
    ctx.setLineDash([2,5]);ctx.lineWidth=2;ctx.strokeStyle='#fff1ba';ctx.stroke();ctx.setLineDash([]);
    ctx.lineWidth=4;ctx.strokeStyle='#ffcd55';
    ctx.globalAlpha=smooth((Math.abs(r-.5)-.04)/.21);
    for(const i of (r<.5?[2,4]:[0])){
      ctx.beginPath();ctx.moveTo(...p[i]);ctx.lineTo(...p[(i+1)%5]);ctx.stroke();
    }
    ctx.globalAlpha=1;
    for(let i=0;i<5;i++){
      const [a,b]=p[i];
      if(Math.hypot(x-a,y-b)>15&&!p.slice(0,i).some(([s,t])=>Math.hypot(s-a,t-b)<7))dot(a,b,3.3,line,'#86331f',1);
    }
    dot(x,y+2,drag?18:16,'#18282855');
    dot(x,y,drag?16:14,'#ffd25a',ink,2.25);
    ctx.fillStyle=ink;
    for(const s of [-1,1]){
      ctx.beginPath();ctx.moveTo(x+s*9,y);ctx.lineTo(x+s*3,y-4);ctx.lineTo(x+s*3,y+4);ctx.fill();
    }
  }
  const tag=proof?'proof':edges!==5?String(edges):r<.32?'left':r>.68?'right':'5';
  if(info!==tag){
    info=tag;
    document.querySelector('.intro p').textContent=proof?'金の輪郭を目印に、朱色の一枚を追おう。':'金の点を左右に引いて、朱色の一枚を追おう。';
    $('shape').textContent=proof?'半回転':edges+'つの角';
    $('observation').textContent=proof?'辺の中点を軸に、隣へ。':edges===3?'二辺が消えて、正三角形に。':edges===4?'一辺が消えて、正方形に。':tag==='left'?'左へ引くと、二辺が縮む。':tag==='right'?'右へ引くと、一辺が縮む。':'端で消える辺はどれ？';
    choices.forEach((b,i)=>b.setAttribute('aria-pressed',[3,5,4][i]===edges));
    $('flip').setAttribute('aria-pressed',!!proof);
    $('flip').lastElementChild.textContent=proof?'戻す':'半回転';
  }
  const pct=String(edges===5?Math.max(1,Math.min(99,Math.round(100*r))):100*r);
  if(canvas.getAttribute('aria-valuenow')!==pct)canvas.setAttribute('aria-valuenow',pct);
  const label=edges===3?'正三角形':edges===4?'正方形':'五角形 '+pct+'%';
  if(canvas.getAttribute('aria-valuetext')!==label)canvas.setAttribute('aria-valuetext',label);
}
function resize(){
  const b=canvas.getBoundingClientRect();W=b.width;H=b.height;
  dpr=Math.min(2,devicePixelRatio||1);
  canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
  draw();
}
function sync(){
  const text=run?'一時停止':'自動再生';
  $('play').setAttribute('aria-label',text);$('play').lastElementChild.textContent=text;
  $('symbol').setAttribute('d',run?'M4 2H7V16H4ZM11 2H14V16H11Z':'M4 2L16 9L4 16Z');
}
function schedule(){
  if(!raf&&!document.hidden&&(run||anim||proof?.playing))raf=requestAnimationFrame(tick);
}
function tick(now){
  raf=0;
  // Finite transitions follow elapsed visible time even on throttled displays.
  const elapsed=last?Math.max(0,now-last):0;last=now;
  const dt=run?Math.min(100,elapsed):elapsed;
  if(proof?.playing){
    const t=proof.elapsed+=dt;
    if(!proof.back){
      proof.zoom=smooth(t/480);
      proof.amount=smooth((t-580)/1150);
      if(t>=1730)proof.playing=false;
    }else{
      proof.amount=proof.fromAngle*(1-smooth(t/680));
      proof.zoom=proof.fromZoom*(1-smooth((t-680)/400));
      if(t>=1080)proof=null;
    }
  }else if(anim){
    const t=(anim.elapsed+=dt)/anim.duration;
    r=clamp(anim.from+(anim.to-anim.from)*smooth(t));
    if(t>=1){r=anim.to;anim=null}
  }else if(run){
    if(hold>0){hold-=dt;schedule();return}
    else{
      r=clamp(r+direction*dt/cycle);
      if(r===0||r===1){direction*=-1;hold=1150}
    }
  }
  draw();schedule();
}
function pause(){
  run=false;anim=null;hold=0;last=0;
  if(raf)cancelAnimationFrame(raf);raf=0;sync();
}
function endDrag(rollback){
  if(!drag)return;
  const d=drag;drag=null;
  if(canvas.hasPointerCapture(d.id))canvas.releasePointerCapture(d.id);
  if(rollback){r=d.r;direction=d.direction;run=d.run;anim=d.anim;proof=d.proof;hold=d.hold;sync();schedule()}
  draw();
}
function go(to){
  endDrag(false);pause();proof=null;
  if(reduced.matches||Math.abs(to-r)<.001)r=to;
  else anim={from:r,to,elapsed:0,duration:300+Math.abs(to-r)*550};
  draw();schedule();
}
function flip(){
  endDrag(false);pause();
  if(!proof){
    proof=reduced.matches?{playing:false,amount:1,zoom:1}:{playing:true,amount:0,zoom:0,elapsed:0};
  }else if(reduced.matches||proof.back)proof=null;
  else proof={back:true,playing:true,elapsed:0,fromAngle:proof.amount,fromZoom:proof.zoom,zoom:proof.zoom,amount:proof.amount};
  draw();schedule();
}
$('flip').onclick=flip;
$('play').onclick=()=>{
  if(run){pause();return}
  endDrag(false);pause();proof=null;
  if(r===0||r===1)direction=r===0?1:-1;
  run=true;sync();draw();schedule();
};
choices.forEach(b=>b.onclick=()=>go(+b.dataset.to));
function begin(e,live){
  if(e.button!==0||!e.isPrimary||drag)return;
  drag={id:e.pointerId,r,run,anim,proof,hold,x:e.clientX,direction,scale:proof?layout(W,H,r).size:view.size};
  pause();proof=null;
  if(live)canvas.setPointerCapture(e.pointerId);draw();
}
canvas.onpointerdown=e=>begin(e,true);
function move(e){
  if(e.pointerId!==drag?.id)return;
  const delta=(e.clientX-drag.x)/drag.scale;
  if(Math.abs(delta)>.01)direction=Math.sign(delta);
  const next=clamp(drag.r+delta);
  if(next!==r){r=next;draw()}
}
canvas.onpointermove=move;
canvas.onpointerup=e=>{if(e.pointerId===drag?.id){move(e);endDrag(false)}};
canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(e.pointerId===drag?.id)endDrag(true)};
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onkeydown=e=>{
  if(e.key==='Escape'){endDrag(true);return}
  if(e.key===' '){e.preventDefault();$('play').click();return}
  const keys={Home:0,End:1,ArrowLeft:r-.025,ArrowRight:r+.025,ArrowDown:r-.025,ArrowUp:r+.025};
  if(!(e.key in keys))return;
  e.preventDefault();endDrag(false);pause();proof=null;
  r=clamp(Math.round(keys[e.key]*1e5)/1e5);draw();
};
addEventListener('blur',()=>endDrag(true));
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){endDrag(true);cancelAnimationFrame(raf);raf=0}
  else{last=0;schedule()}
});
reduced.addEventListener('change',()=>{if(reduced.matches){endDrag(true);pause();proof=null;draw()}});
new ResizeObserver(resize).observe(canvas);
resize();sync();
for(const event of window.takeFirstGesture()){
  if(event.type==='pointerdown')begin(event,false);
  else if(event.type)canvas['on'+event.type](event);
  else event.button.click();
}
schedule();canvas.dataset.ready='true';
