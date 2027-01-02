import {clamp,layout,turn,sweep} from './floor.js';
const $=id=>document.getElementById(id),canvas=$('sea'),ctx=canvas.getContext('2d',{alpha:false});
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
const floor=document.createElement('canvas');
let cached='';
function draw(){
  if(!W||!H)return;
  const zoom=proof?.zoom??0,angle=proof?.amount??0;
  view=layout(W,H,r,zoom);
  const {p,q,u,v,I,J,size,pivot,edges}=view;
  ctx.setTransform(dpr,0,0,dpr,0,0);

  ctx.lineJoin='round';ctx.lineCap='round';
  const seam=Math.min(2.5,Math.max(1.55,size*.012));
  const key=proof&&zoom===1?[W,H,dpr,r].join(':'):'';
  if(key&&key===cached)ctx.drawImage(floor,0,0,W,H);
  else{
  ctx.fillStyle=line;ctx.fillRect(0,0,W,H);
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
    ctx.fillStyle='rgba(4,32,45,'+(.38*zoom)+')';ctx.fillRect(0,0,W,H);
    ctx.strokeStyle='#ffdb7e';ctx.lineWidth=seam*2;
    ctx.stroke(paths[0]);ctx.stroke(paths[1]);
  }
  cached=key;
  if(key){
    floor.width=canvas.width;floor.height=canvas.height;
    floor.getContext('2d').drawImage(canvas,0,0);
  }
  }
  const tile=proof?turn(p,pivot,angle):p;
  const red=ctx.createLinearGradient(tile[0][0],tile[0][1],tile[2][0],tile[2][1]);
  red.addColorStop(0,'#c7422d');red.addColorStop(1,'#f77a49');
  const face=polygon(tile);
  ctx.fillStyle=red;ctx.fill(face);ctx.strokeStyle='#fff4d6';ctx.lineWidth=seam*1.4;ctx.stroke(face);
  if(proof){
    const [cx,cy]=pivot,[x,y]=p[1],start=Math.atan2(y-cy,x-cx),radius=Math.hypot(x-cx,y-cy);
    ctx.save();ctx.globalAlpha=zoom;
    ctx.beginPath();ctx.arc(cx,cy,radius,start,start+Math.PI);
    ctx.strokeStyle='#fef2ba';ctx.setLineDash([1,6]);ctx.lineWidth=2;ctx.stroke();ctx.setLineDash([]);
    ctx.beginPath();ctx.arc(cx,cy,radius,start,start+angle*Math.PI);
    ctx.strokeStyle='#ffcd55';ctx.lineWidth=2.6;ctx.stroke();
    for(const a of [p[1],q[1]])dot(...a,9,ink,'#ffe290',2);
    ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(...tile[1]);ctx.strokeStyle='#fff0bc';ctx.lineWidth=1.6;ctx.stroke();
    ctx.restore();
    dot(...pivot,7,ink,line,2);dot(...pivot,2.7,'#ffd573');
    dot(...tile[1],drag?14:12,'#ffd25a',ink,2.25);
    dot(...tile[1],3.6,ink);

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
    // Keep the shrinking horizontal edge visible inside the handle.
    const open=smooth((27-size*(1-r))/13),radius=drag?16:14;
    ctx.save();ctx.globalAlpha=1-open;
    dot(x,y+2,radius+2,'#18282855');
    dot(x,y,radius,'#ffd25a',ink,2.25);
    ctx.fillStyle=ink;
    for(const s of [-1,1]){
      ctx.beginPath();ctx.moveTo(x+s*9,y);ctx.lineTo(x+s*3,y-4);ctx.lineTo(x+s*3,y+4);ctx.fill();
    }
    ctx.restore();
    if(open){
      ctx.save();ctx.globalAlpha=open;
      ctx.beginPath();ctx.arc(x,y,radius,.38,2*Math.PI-.38);
      ctx.strokeStyle=ink;ctx.lineWidth=6;ctx.stroke();
      ctx.strokeStyle='#ffd25a';ctx.lineWidth=3;ctx.stroke();
      dot(x,y,3,'#ffd25a',ink,1);
      if(x+6<p[0][0]&&x+15>=p[0][0])dot(...p[0],2.3,line,'#86331f',1);
      ctx.restore();
    }
  }
  const tag=proof?'proof'+edges+proof.playing+(proof.back?'back':angle===1?'end':'turn'):edges!==5?String(edges):r<.32?'left':r>.68?'right':'5';
  if(info!==tag){
    info=tag;
    $('hint').textContent=proof?'弧をタップ、または金の点を引こう。':'金の点を左右に引き、「半回転」を押そう。';
    canvas.dataset.turn=String(!!proof);
    canvas.setAttribute('aria-label',proof?'写しの回転角。左右キーで調整、HomeとEndで両端へ':'タイルの変形。左右キーで移動、HomeとEndで両端へ');
    canvas.setAttribute('aria-valuemax',proof?'180':'100');
    if(!proof)$('shape').textContent=edges+'つの角';
    $('observation').textContent=proof?(proof.back?'変形に戻ります。':angle===1?'隣の一枚に重なった。':proof.playing?'朱色の写しを追おう。':angle===0?'元の位置です。':'角と輪郭を見比べよう。'):edges===3?'二辺が消えて、正三角形に。':edges===4?'一辺が消えて、正方形に。':tag==='left'?'左へ引くと、二辺が縮む。':tag==='right'?'右へ引くと、一辺が縮む。':'端で消える辺はどれ？';
    choices.forEach((b,i)=>b.setAttribute('aria-pressed',[3,5,4][i]===edges));
    $('flip').setAttribute('aria-pressed',!!proof);
    $('flip').lastElementChild.textContent=proof?'変形へ':'半回転';
  }
  if(proof){
    const degrees=angle===1?180:Math.min(179,Math.round(angle*180));
    if(canvas.getAttribute('aria-valuenow')!==String(degrees))canvas.setAttribute('aria-valuenow',degrees);
    const label='写しの回転角 '+degrees+'°';
    if(canvas.getAttribute('aria-valuetext')!==label){
      canvas.setAttribute('aria-valuetext',label);$('shape').textContent=label;
    }
    sync();return;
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
  const playing=run||proof?.playing;
  const text=playing?'一時停止':proof?(proof.back?'戻る':proof.amount===1||proof.to===0&&proof.amount>0?'逆に回す':'回す'):'自動再生';
  if($('play').getAttribute('aria-label')===text)return;
  $('play').setAttribute('aria-label',text);$('play').lastElementChild.textContent=text;
  $('symbol').setAttribute('d',playing?'M4 2H7V16H4ZM11 2H14V16H11Z':'M4 2L16 9L4 16Z');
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
      const delay=480*(1-proof.fromZoom);
      proof.zoom=proof.fromZoom+(1-proof.fromZoom)*smooth(t/(delay||1));
      const progress=smooth((t-delay)/(360+1860*Math.abs(proof.to-proof.fromAngle)));
      proof.amount=proof.fromAngle+(proof.to-proof.fromAngle)*progress;
      if(progress===1){proof.amount=proof.to;proof.playing=false}
    }else{
      proof.amount=proof.fromAngle*(1-smooth(t/680));
      proof.zoom=proof.fromZoom*(1-smooth((t-680)/400));
      if(t>=1080){const target=proof.target;proof=null;sync();if(target!=null){go(target);return}}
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
  if(!rollback&&proof&&d.proof&&proof.amount!==d.proof.amount){
    if(proof.amount>.988)proof.amount=1;
    if(proof.amount<.012)proof.amount=0;
  }
  if(rollback){r=d.r;direction=d.direction;run=d.run;anim=d.anim;proof=d.proof;hold=d.hold;sync();schedule()}
  draw();
}
function go(to){
  endDrag(false);
  if(proof&&!reduced.matches){
    if(!proof.back)flip();
    proof.target=to;
    proof.playing=true;sync();schedule();return;
  }
  pause();proof=null;sync();
  if(reduced.matches||Math.abs(to-r)<.001)r=to;
  else anim={from:r,to,elapsed:0,duration:300+Math.abs(to-r)*550};
  draw();schedule();
}
function rotate(to){
  const amount=proof?.amount??0,zoom=proof?.zoom??0;
  proof=reduced.matches?{amount:to,zoom:1,playing:false}:
    {playing:true,amount,zoom,fromAngle:amount,fromZoom:zoom,to,elapsed:0};
}
function flip(){
  endDrag(false);pause();
  if(!proof){
    rotate(1);
  }else if(reduced.matches)proof=null;
  else if(proof.back)rotate(1);
  else proof={back:true,playing:true,elapsed:0,fromAngle:proof.amount,fromZoom:proof.zoom,zoom:proof.zoom,amount:proof.amount};
  sync();draw();schedule();
}
$('flip').onclick=flip;
$('play').onclick=()=>{
  if(proof){
    endDrag(false);pause();
    if(proof.playing)proof.playing=false;
    else if(proof.back)proof.playing=true;
    else rotate(proof.amount===1||proof.to===0&&proof.amount>0?0:1);
    draw();schedule();return;
  }
  if(run){pause();return}
  endDrag(false);pause();proof=null;
  if(r===0||r===1)direction=r===0?1:-1;
  run=true;sync();draw();schedule();
};
choices.forEach(b=>b.onclick=()=>go(+b.dataset.to));
function begin(e,live){
  if(e.button!==0||!e.isPrimary||drag)return;
  const previousProof=proof;
  if(proof&&proof.zoom<1){
    // Finish framing before measuring an angle around the shared midpoint.
    proof={...proof,zoom:1,fromZoom:1,elapsed:0,back:false,fromAngle:0,to:1};draw();
  }
  drag={id:e.pointerId,r,run,anim,proof:previousProof,hold,x:e.clientX,direction,scale:proof?layout(W,H,r).size:view.size};
  pause();
  if(proof){
    drag.bounds=canvas.getBoundingClientRect();
    proof={amount:proof.amount,zoom:proof.zoom,playing:false};
    drag.v=vector(e);
    if(drag.v){
      const start=view.p[1].map((x,i)=>x-view.pivot[i]), radius=Math.hypot(...start);
      const a=sweep(start,drag.v);
      if(Math.abs(Math.hypot(...drag.v)-radius)<25){
        const t=a<-.5?a+2:a;
        if(t>-.07&&t<1.07&&Math.abs(t-proof.amount)*Math.PI*radius>12)
          proof.amount=t<.025?0:t>.975?1:clamp(t);
      }
    }
  }
  if(live)canvas.setPointerCapture(e.pointerId);draw();
}
canvas.onpointerdown=e=>begin(e,true);
function vector(e){
  const {left,top}=drag.bounds;
  const v=[e.clientX-left-view.pivot[0],e.clientY-top-view.pivot[1]];
  return Math.hypot(...v)>15?v:null;
}
function move(e){
  if(e.pointerId!==drag?.id)return;
  if(proof){
    const v=vector(e);
    if(v&&drag.v){
      const amount=clamp(proof.amount+sweep(drag.v,v));
      if(amount!==proof.amount){proof.amount=amount;draw()}
    }
    drag.v=v;return;
  }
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
  if(proof){
    const delta={Home:0,End:1,ArrowLeft:proof.amount-1/36,ArrowRight:proof.amount+1/36,ArrowUp:proof.amount+1/36,ArrowDown:proof.amount-1/36};
    if(!Object.hasOwn(delta,e.key))return;
    e.preventDefault();endDrag(false);pause();
    proof={amount:clamp(Math.round(delta[e.key]*180)/180),zoom:1,playing:false};draw();return;
  }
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
reduced.addEventListener('change',()=>{if(reduced.matches){endDrag(true);pause();proof=null;sync();draw()}});
new ResizeObserver(resize).observe(canvas);
resize();sync();
for(const event of window.takeFirstGesture()){
  if(event.type==='pointerdown')begin(event,false);
  else if(event.type)canvas['on'+event.type](event);
  else event.button.click();
}
schedule();canvas.dataset.ready='true';
