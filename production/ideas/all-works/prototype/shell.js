// 三つの案に共通の部分: 作品の絵、さがす、文字の一覧、作品への出入り、時間。
// 案ごとの世界 (world) は次を持つ。
//   layout(rect,W,H,first) 置く / filter(hits,narrowed) 絞る / step(dt,env) 進めて、動いていれば true / draw(g,env) 描く
//   at(x,y) その場所の作品 / spot(c) 作品の中心と内側の半径 {x,y,r} / move(x,y,dx,dy,pressed) なぞる、引く / drop() 指を離す / wheel(x,y,d)
globalThis.Shell=function(world,look){
const $=s=>document.querySelector(s),canvas=$('#wall'),g=canvas.getContext('2d',{alpha:false})
const calm=matchMedia('(prefers-reduced-motion: reduce)'),coarse=matchMedia('(pointer: coarse)')
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,S=t=>(t=clamp(t),t*t*(3-2*t)),{hypot,PI}=Math
document.body.insertAdjacentHTML('beforeend',`<header><h1>全作品</h1><div id="themes" role="group" aria-label="題材で絞る"></div><button id="index">文字の一覧</button><div id="find" role="search"><input type="search" id="q" placeholder="作品をさがす" aria-label="作品をさがす" autocomplete="off" enterkeyhint="search"><button id="clear" aria-label="絞り込みをやめる">✕</button></div></header>
<p id="note" role="status"></p><nav id="names" aria-label="作品"></nav>
<dialog id="sheet" aria-labelledby="st"><div id="head"><h2 id="st">文字の一覧</h2><button id="close">閉じる</button></div><div id="list"></div></dialog>
<div id="door"></div><div id="bar" inert><button id="back">‹ 全作品へ</button><span id="where"></span></div>`)
const cells=world.cells=ROOMS.flatMap((room,r)=>room.works.map(w=>({...w,room,r,pal:PALETTE[w.id]})))
const POSE={'fibonacci-square-sum':8.5,'fibonacci-recurrence':8.2,'pascal-light':6,'radix-crystallization':4.5,'cascading-light':5,'rain-connect':6}
cells.forEach((c,i)=>{c.i=i;c.clock=POSE[c.id]??i*3.7+4;c.bg=c.pal[0];c.find=[/fibonacci/.test(c.id)?'フィボナッチ':'',/fourier/.test(c.id)?'フーリエ':'',c.title,c.line,c.room.name,c.id,...(c.tags||[])].join(' ').normalize('NFKC').toLowerCase()
 if(ART.includes(c.id)){c.img=new Image();c.img.onload=()=>{c.ok=true;wake()};c.img.src='art/'+c.id+'.jpg'}})

/* ---------- 絵 ---------- */
function picture(ctx,c,t,x,y,s){
 const [,line,dot,a,b,d,mark]=c.pal,r=s*.84,X=v=>x+v*r,Y=v=>y-v*r,m=ctx.getTransform()
 ctx.lineCap='round';const thin=.55/(hypot(m.c,m.d)||1)
 Figures[c.draw](t,{
  wire(x0,y0,_,x1,y1,__,w,red){ctx.strokeStyle=red?mark:line;ctx.lineWidth=Math.max(thin,w*r*2);ctx.beginPath();ctx.moveTo(X(x0),Y(y0));ctx.lineTo(X(x1),Y(y1));ctx.stroke()},
  bead(px,py,_,q,red){ctx.fillStyle=red?mark:dot;ctx.beginPath();ctx.arc(X(px),Y(py),Math.max(thin,q*r),0,2*PI);ctx.fill()},
  plate(q,_,ink,red){ctx.fillStyle=red?mark:ink>.7?a:ink>.3?b:d;ctx.beginPath();q.forEach((p,i)=>i?ctx.lineTo(X(p[0]),Y(p[1])):ctx.moveTo(X(p[0]),Y(p[1])));ctx.closePath();ctx.fill()}})
}
let budget=0
function still(c,px){const n=Math.min(640,Math.max(48,Math.ceil(px/48)*48));if(c.copy&&(c.copyPx===n||budget<=0))return c.copy
 const a=c.copy||document.createElement('canvas');a.width=a.height=n;const k=a.getContext('2d');k.scale(n/2,n/2);k.translate(1,1);picture(k,c,c.clock,0,0,1);c.copy=a;c.copyPx=n;budget--;return a}
// 作品の絵を (x,y) に、半径 s で描く。触っている作品だけは動く
const env={g,hot:null,chosen:null,z:0,t:0,calm:()=>calm.matches,
 figure(c,x,y,s){
  if(c===env.chosen)s/=mix(1,Math.max(1,env.k*s/(Math.min(W,H)*.46)),env.z)
  if(c.img){if(c.ok)g.drawImage(c.img,x-s,y-s,2*s,2*s)}
  else if(c===env.hot||c===env.chosen)picture(g,c,c.clock,x,y,s)
  else g.drawImage(still(c,2*s*dpr),x-s,y-s,2*s,2*s)},
 // 題名と問いの札。画面からはみ出さず、絵にも重ならない側に置く
 card(c,x,y,r,a){
  if(a<.02||env.z>.5)return;const f=17,q=14,w=Math.min(300,W-24),F=look.font,pad=13
  if(c.cardW!==w){g.font=`700 ${f}px ${F}`;const T=wrap(c.title,w-2*pad),tw=Math.max(...T.map(s=>g.measureText(s).width));g.font=`500 ${q}px ${F}`;const Q=wrap(c.line,w-2*pad);c.card={T,Q,w:Math.max(tw,...Q.map(s=>g.measureText(s).width))+2*pad,h:T.length*24+Q.length*21+18};c.cardW=w}
  const k=c.card,top=rect[1],low=H-30;let bx=clamp(x-k.w/2,10,W-k.w-10),by=y+r+10
  if(by+k.h>low){by=y-r-10-k.h;if(by<top){by=clamp(y-k.h/2,top,low-k.h);bx=x+r+10+k.w<W-8?x+r+10:Math.max(8,x-r-10-k.w)}}
  c.cardBox=[bx,by,k.w,k.h];g.globalAlpha=a*(1-env.z*2);g.fillStyle=look.card;g.beginPath();g.roundRect(bx,by,k.w,k.h,look.round??4);g.fill();g.fillStyle=look.cardInk;g.textAlign='left';g.textBaseline='middle'
  let u=by+9;g.font=`700 ${f}px ${F}`;for(const s of k.T){g.fillText(s,bx+pad,u+12);u+=24}g.font=`500 ${q}px ${F}`;for(const s of k.Q){g.fillText(s,bx+pad,u+11);u+=21}g.globalAlpha=1}}
function wrap(text,w){const out=[];let s='';for(const ch of text){if(s&&g.measureText(s+ch).width>w&&!'、。？！）ー'.includes(ch)){out.push(s);s=ch}else s+=ch}out.push(s);return out}

/* ---------- 画面 ---------- */
let W,H,dpr,ratio=2,rect,last=0,phase='wall',since=0,ready=false,frameEl=null,theme=null,words=[],hits=cells,awake=1
const wake=(s=1)=>{awake=Math.max(awake,s);if(!handle)play()}
function layout(first){
 W=innerWidth;H=innerHeight;dpr=Math.min(devicePixelRatio||1,ratio,Math.sqrt(4.2e6/(W*H)));canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);env.dpr=dpr;env.W=W;env.H=H
 const m=W<600?6:14;rect=[m,$('header').getBoundingClientRect().height,W-m,H-30];world.layout(rect,W,H,first,env)
}
function focus(c){if(env.hot===c)return;env.hot=c;document.body.classList.toggle('held',!!c);world.focus?.(c);wake()}
function draw(){
 budget=6;g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle=look.wall;g.fillRect(0,0,W,H)
 if(env.chosen){const p=world.spot(env.chosen),z=env.z,Z=hypot(W,H)/2/p.r*1.25,k=env.k=Math.exp(Math.log(Z)*z),x=mix(p.x,W/2,z),y=mix(p.y,H/2,z);g.transform(k,0,0,k,x-p.x*k,y-p.y*k)}
 world.draw(g,env)
}
function advance(dt){
 env.t+=dt;since+=dt;awake=Math.max(0,awake-dt);let moving=world.step(dt,env)||awake>0
 for(const c of cells){const v=clamp((c.tag||0)+(c===env.hot&&!env.chosen?1:-1)*dt*6);if(v!==c.tag){if(v>0&&v<1)moving=true;c.tag=v}if(c===env.hot||c===env.chosen){c.clock+=calm.matches?0:dt;moving=true}}
 if(phase==='enter'){env.z=S(raw=Math.min(1,raw+dt/(calm.matches?.2:1.25)));moving=true
  if(raw===1&&(ready||since>10)&&!frameEl.classList.contains('on')){frameEl.classList.add('on');$('#bar').classList.add('on');$('#bar').inert=false;since=0;phase='open'}
 }else if(phase==='open'){moving=true;if(since>.6){phase='inside';tell('in')}}
 else if(phase==='leave'){moving=true;env.z=S(raw=Math.max(0,raw-dt/(calm.matches?.2:.9)));if(!raw){phase='wall';env.chosen=null;document.body.classList.remove('entering')}}
 return moving
}
let raw=0
const tell=m=>{try{parent!==self&&parent.postMessage({allWorks:m},'*')}catch{}}
function enter(c){
 if(phase!=='wall')return
 env.hot=c;env.chosen=c;env.k=1;phase='enter';since=0;raw=0;ready=false;document.body.classList.add('entering');$('#q').blur();world.enter?.(c);wake()
 const f=document.createElement('iframe');frameEl=f;f.title=c.title;f.allow='fullscreen; autoplay';$('#where').textContent=c.title
 f.onload=()=>{let n=0;const see=()=>{if(frameEl!==f)return
   let done=true;try{const d=f.contentDocument;done=!d||!!d.documentElement.dataset.mounted;if(d&&!f.dataset.key){f.dataset.key=1;f.contentWindow.addEventListener('keydown',e=>{if(e.key==='Escape'&&!d.fullscreenElement)leave()})}}catch{}
   if(done||n++>160)setTimeout(()=>ready=true,80);else setTimeout(see,60)};see()}
 f.src='works/'+c.id+'/index.html?embedded=1';$('#door').append(f)
}
function leave(){
 if(!frameEl||phase==='leave'||phase==='wall')return
 const f=frameEl;frameEl=null;phase='leave';tell('out');f.classList.remove('on');$('#bar').classList.remove('on');$('#bar').inert=true;setTimeout(()=>f.remove(),480);play()
}
$('#back').onclick=leave;addEventListener('keydown',e=>{if(e.key==='Escape'&&!sheet.open){if(frameEl)leave();else reset()}})

/* ---------- 触る ---------- */
const tagged=(x,y)=>{const c=env.hot,b=c&&c.tag>.6&&c.cardBox;return b&&x>b[0]&&x<b[0]+b[2]&&y>b[1]&&y<b[1]+b[3]?c:null}
const at=(x,y)=>tagged(x,y)||world.at(x,y)
const down=new Map();let press=null,pinch=0
canvas.onpointermove=e=>{if(phase!=='wall')return;const x=e.clientX,y=e.clientY,o=down.get(e.pointerId)
 if(!o){if(e.pointerType==='mouse'){world.move?.(x,y,e.movementX,e.movementY,false);focus(at(x,y)||null);canvas.style.cursor=env.hot?'pointer':world.drag?'grab':'';wake()}return}
 const dx=x-o[0],dy=y-o[1];o[0]=x;o[1]=y
 if(down.size===2){const [a,b]=[...down.values()],d=hypot(a[0]-b[0],a[1]-b[1]);if(pinch)world.wheel?.((a[0]+b[0])/2,(a[1]+b[1])/2,d/pinch);pinch=d;wake();return}
 if(press&&!press.moved&&hypot(x-press.x,y-press.y)>9){press.moved=true;if(world.drag)focus(null)}
 if(press?.moved){if(!world.drag&&e.pointerType!=='mouse'){const c=world.at(x,y);if(c)focus(c)}world.move?.(x,y,dx,dy,true);wake()}}
canvas.onpointerdown=e=>{if(phase!=='wall')return;canvas.setPointerCapture(e.pointerId);$('#q').blur();down.set(e.pointerId,[e.clientX,e.clientY]);pinch=0;if(down.size>1){if(press)press.moved=true;return}
 const c=at(e.clientX,e.clientY);world.grab?.();press={id:e.pointerId,x:e.clientX,y:e.clientY,c,was:env.hot===c&&c?.tag>.5,mouse:e.pointerType==='mouse'}}
canvas.onpointerup=canvas.onpointercancel=e=>{down.delete(e.pointerId);pinch=0;if(press?.id!==e.pointerId)return;const p=press;press=null;world.drop?.(p.moved);wake();if(e.type!=='pointerup'||p.moved)return
 // 指では、一度目で題名が出て、二度目で開く
 if(!p.c)focus(null);else if(p.mouse||p.was)enter(p.c);else focus(p.c)}
document.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&phase==='wall'&&!press)focus(null)})
canvas.addEventListener('wheel',e=>{e.preventDefault();if(phase==='wall'&&world.wheel){world.wheel(e.clientX,e.clientY,Math.exp(-e.deltaY*(e.deltaMode?.03:.0022)));wake()}},{passive:false})
canvas.oncontextmenu=e=>e.preventDefault()
canvas.addEventListener('touchstart',e=>{if(e.cancelable)e.preventDefault()},{passive:false})

/* ---------- さがす ---------- */
function narrow(){
 hits=cells.filter(c=>(!theme||c.room===theme)&&words.every(w=>c.find.includes(w)));env.hot=null;document.body.classList.remove('held')
 const some=!!theme||words.length>0;document.body.classList.toggle('narrowed',some)
 try{const u=new URLSearchParams();if(theme)u.set('theme',theme.name);if(words.length)u.set('q',$('#q').value.trim());const q=u.toString();history.replaceState(null,'',location.pathname+(q?'?'+q:''))}catch{}
 $('#note').textContent=!some?(coarse.matches?look.hintTouch:look.hint):hits.length?hits.length+'作品':'見つかりませんでした。言葉を短くすると、見つかるかもしれません。'
 for(const b of $('#themes').children)b.setAttribute('aria-pressed',b.room===theme)
 for(const a of document.querySelectorAll('#names button,#list button'))a.hidden=!hits.includes(a.cell)
 for(const h of document.querySelectorAll('#list h3'))h.hidden=!hits.some(c=>c.room===h.room)
 for(const c of cells)c.on=hits.includes(c);if(W)world.filter(hits,some&&hits.length>0&&hits.length<cells.length,env);wake(2)
}
function reset(){theme=null;words=[];$('#q').value='';narrow()}
const split=()=>words=$('#q').value.normalize('NFKC').toLowerCase().split(/\s+/).filter(Boolean)
for(const room of ROOMS){const b=document.createElement('button');b.textContent=room.name;b.room=room;b.onclick=()=>{theme=theme===room?null:room;narrow()};$('#themes').append(b)}
$('#q').oninput=()=>{split();narrow()}
$('#q').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){if(hits.length===1)enter(hits[0]);else $('#q').blur()}}
$('#clear').onclick=reset
for(const c of cells){const b=document.createElement('button');b.textContent=c.title+'。'+c.line;b.cell=c;b.onfocus=()=>{focus(c);world.bring?.(c)};b.onclick=()=>enter(c);$('#names').append(b)}
const sheet=$('#sheet')
for(const room of ROOMS){const h=document.createElement('h3');h.textContent=room.name;h.room=room;$('#list').append(h);for(const c of cells.filter(c=>c.room===room)){const b=document.createElement('button'),s=document.createElement('small');b.textContent=c.title;s.textContent=c.line;b.append(s);b.cell=c;b.onclick=()=>{sheet.close();enter(c)};$('#list').append(b)}}
$('#index').onclick=()=>sheet.showModal();$('#close').onclick=()=>sheet.close();sheet.onclick=e=>{if(e.target===sheet)sheet.close()}
{const u=new URLSearchParams(location.search);theme=ROOMS.find(r=>r.name===u.get('theme'))||null;$('#q').value=u.get('q')||'';split()}

/* ---------- 回す ---------- */
let handle=0,slow=0
function loop(now){const gap=Math.max(0,now-last);last=now
 if(gap>28&&gap<200)slow++;else slow=Math.max(0,slow-1);if(slow>50&&ratio>1){ratio=Math.max(1,ratio-.4);slow=-60;layout()}
 const moving=advance(Math.min(.05,gap/1000||0));draw();handle=moving&&phase!=='inside'?requestAnimationFrame(loop):0}
function play(){cancelAnimationFrame(handle);handle=0;if(!document.hidden){last=performance.now();handle=requestAnimationFrame(loop)}}
document.addEventListener('visibilitychange',()=>{if(phase!=='inside')play()})
let size='';addEventListener('resize',()=>{const s=innerWidth+'x'+innerHeight;if(s===size)return;size=s;layout();phase==='inside'?draw():wake()})
narrow();layout(true);world.filter(hits,document.body.classList.contains('narrowed')&&hits.length>0&&hits.length<cells.length,env)
coarse.addEventListener?.('change',narrow);document.fonts?.load(`700 20px ${look.font}`,cells.map(c=>c.title).join('')).then(()=>{for(const c of cells)c.cardW=0;world.fonts?.();wake()},()=>{})
globalThis.Wall={cells,wake,world,env,enter:i=>enter(cells[i]),leave,freeze(){cancelAnimationFrame(handle);handle=1},run(s){for(let i=0;i<s*60;i++)advance(1/60);draw()},get state(){return {phase,zoom:raw,ready,hot:env.hot?.id,hits:hits.length,ratio,still:!handle}}}
play()
}
