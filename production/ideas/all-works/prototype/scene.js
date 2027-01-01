// 全作品の部屋。広さの望みを変えるだけで、ふくらむ、絞る、開く、のすべての動きが生まれる。
{
const canvas=document.querySelector('#wall'),g=canvas.getContext('2d',{alpha:false}),$=s=>document.querySelector(s)
const calm=matchMedia('(prefers-reduced-motion: reduce)'),coarse=matchMedia('(pointer: coarse)')
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,S=t=>(t=clamp(t),t*t*(3-2*t))
const {hypot,sqrt,PI,sin}=Math
const WALL='#fffdf8',FONT='"Zen Kaku Gothic New","Hiragino Sans","Yu Gothic",sans-serif'
const light=h=>{const [r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);return .3*r+.59*g+.11*b>.55}
const cells=ROOMS.flatMap((room,r)=>room.works.map(w=>({...w,room,r,pal:PALETTE[w.id],seed:0})))
// 育っていく図は、育ちきったところで止めておく
const POSE={'fibonacci-square-sum':8.5,'fibonacci-recurrence':8.2,'pascal-light':6,'radix-crystallization':4.5,'cascading-light':5,'rain-connect':6}
cells.forEach((c,i)=>{c.i=i;c.seed=POSE[c.id]??i*3.7+4;c.bg=c.pal[0];c.find=[/fibonacci/.test(c.id)?'フィボナッチ':'',/fourier/.test(c.id)?'フーリエ':'',c.title,c.line,c.room.name,c.id,...(c.tags||[])].join(' ').normalize('NFKC').toLowerCase()
 if(ART.includes(c.id)){c.img=new Image();c.img.onload=()=>{c.ok=true;stir(.5)};c.img.src='art/'+c.id+'.jpg'}})

/* ---------- 絵 ---------- */
// 影の図と同じ描き方 (pen) を、部屋の色で塗る
function picture(ctx,c,t,x,y,s){
 if(c.img){if(c.ok)ctx.drawImage(c.img,x-s,y-s,2*s,2*s);return}
 const [,line,dot,a,b,d,mark]=c.pal,r=s*.84,X=v=>x+v*r,Y=v=>y-v*r
 ctx.lineCap='round';const thin=.55/(ctx.getTransform().a||1)
 Figures[c.draw](t,{
  wire(x0,y0,_,x1,y1,__,w,red){ctx.strokeStyle=red?mark:line;ctx.lineWidth=Math.max(thin,w*r*2);ctx.beginPath();ctx.moveTo(X(x0),Y(y0));ctx.lineTo(X(x1),Y(y1));ctx.stroke()},
  bead(px,py,_,q,red){ctx.fillStyle=red?mark:dot;ctx.beginPath();ctx.arc(X(px),Y(py),Math.max(thin,q*r),0,2*PI);ctx.fill()},
  plate(q,_,ink,red){ctx.fillStyle=red?mark:ink>.7?a:ink>.3?b:d;ctx.beginPath();q.forEach((p,i)=>i?ctx.lineTo(X(p[0]),Y(p[1])):ctx.moveTo(X(p[0]),Y(p[1])));ctx.closePath();ctx.fill()}})
}
// 止まっている部屋の絵は、写しを持っておく
const still=(c,px)=>{const n=Math.min(640,Math.ceil(px/48)*48);if(c.copy&&c.copyPx===n)return c.copy
 const a=c.copy||document.createElement('canvas');a.width=a.height=n;const k=a.getContext('2d');k.scale(n/2,n/2);k.translate(1,1);picture(k,c,c.clock,0,0,1);c.copy=a;c.copyPx=n;budget--;return a}
let budget=0

/* ---------- 広さ ---------- */
let W,H,dpr,ratio=2,rect,t=0,last=0,hot=null,chosen=null,phase='wall',since=0,zoom=0,ready=false,frameEl=null
let theme=null,words=[],hits=cells
function layout(first){
 W=innerWidth;H=innerHeight;dpr=Math.min(devicePixelRatio||1,ratio,sqrt(4.2e6/(W*H)));canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr)
 const top=$('header').getBoundingClientRect().height,m=W<600?5:10,foot=28+parseFloat(getComputedStyle($('#note')).paddingBottom)-7,old=rect
 rect=[m,top,W-m,H-foot]
 if(first)settle();else{homes();stir(1);for(const c of cells){c.x=mix(rect[0],rect[2],(c.x-old[0])/(old[2]-old[0]));c.y=mix(rect[1],rect[3],(c.y-old[1])/(old[3]-old[1]))}}
}
const colour=h=>{const [r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m,l=(M+m)/2;let u=d?(M===r?(g-b)/d+6:M===g?(b-r)/d+2:(r-g)/d+4)%6/6:0;return {hue:(u+.06)%1,l,grey:d<.07}}
let order='',travel=0
function homes(){ // 並べ方ごとの行き先
 const [x0,y0,x1,y1]=rect,w=x1-x0,h=y1-y0,n=cells.length,put=(c,u,v)=>c.home=[x0+w*u,y0+h*v]
 if(!order)return themeHomes()
 const cols=Math.max(1,Math.round(sqrt(n*w/h)))
 if(order==='date'){const rows=Math.ceil(n/cols);[...cells].sort((a,b)=>b.date.localeCompare(a.date)||a.i-b.i).forEach((c,i)=>{const q=Math.floor(i/cols),m=q===rows-1?n-q*cols:cols;put(c,(i%cols+.5+(q%2?.15:-.15))/m,(q+.5)/rows)});return}
 // 色: 横に色あい、縦に明るさ。スマホでは縦に色あい
 const tall=h>w,lanes=tall?Math.ceil(n/cols):cols,per=Math.ceil(n/lanes),list=cells.map(c=>({c,...colour(c.bg)})).sort((a,b)=>(a.grey-b.grey)||a.hue-b.hue)
 for(let k=0;k<lanes;k++){const from=Math.round(k*n/lanes),lane=list.slice(from,Math.round((k+1)*n/lanes)).sort((a,b)=>b.l-a.l);lane.forEach((o,i)=>{const u=(k+.5)/lanes,v=(i+.5+(k%2?.15:-.15))/lane.length;tall?put(o.c,v,u):put(o.c,u,v)})}
}
function settle(){homes();for(const c of cells){[c.x,c.y]=c.home;c.w=0;c.clock=c.seed}wish(0);for(const c of cells)c.want=c.goal;for(let i=0;i<70;i++)Cells.relax(cells,rect,.7)}
function themeHomes(){ // 同じテーマの部屋が隣り合うところから始める
 const [x0,y0,x1,y1]=rect,w=x1-x0,h=y1-y0,rows=Math.max(1,Math.round(sqrt(ROOMS.length*h/w*.9))),total=cells.length,lines=Array.from({length:rows},()=>[]);let n=0
 for(const room of ROOMS){lines[Math.min(rows-1,Math.floor((n+room.works.length/2)/total*rows))].push(room);n+=room.works.length}
 let y=y0;lines.forEach((line,k)=>{const count=line.reduce((a,r)=>a+r.works.length,0),H0=h*count/total;let x=x0;if(k%2)line.reverse()
  for(const room of line){const W0=w*room.works.length/count,mine=cells.filter(c=>c.room===room),cols=Math.max(1,Math.round(sqrt(mine.length*W0/H0))),rs=Math.ceil(mine.length/cols)
   mine.forEach((c,i)=>{c.home=[x+W0*(i%cols+.5+(Math.floor(i/cols)%2?.2:-.2))/cols,y+H0*(Math.floor(i/cols)+.5)/rs]});x+=W0}
  y+=H0})
}
function wish(dt){
 const all=(rect[2]-rect[0])*(rect[3]-rect[1]),narrowed=hits.length&&hits.length<cells.length,each=all/cells.length
 const speck=Math.min(each*.24,all*.16/Math.max(1,cells.length-hits.length))
 const swell=hot&&phase==='wall'?Math.max(Math.min(all*.20,W<600?25000:62000),all/Math.max(1,hits.length)*1.25):0
 let sum=0
 for(const c of cells){const on=!narrowed||hits.includes(c)
  let v=on?1:0
  if(c===hot&&swell)v=0;c.share=v;sum+=v;c.on=on}
 const specks=narrowed?cells.reduce((a,c)=>a+(!c.on&&!(c===hot&&swell)?speck:0),0):0,room=all-specks-swell
 const k=calm.matches?1:1-Math.exp(-dt*(phase==='enter'?4:6))
 for(const c of cells){c.goal=c===hot&&swell?swell:c.share?room*c.share/sum:speck;if(dt)c.want+=(c.goal-c.want)*k
  c.px=c.py=0
  if(dt&&travel>0&&c!==hot){const q=(1-Math.exp(-dt*3))*Math.min(1,travel)
   if(!narrowed){c.px=(c.home[0]-c.x)*q;c.py=(c.home[1]-c.y)*q}
   else if(c.on){c.px=((rect[0]+rect[2])/2-c.x)*q*.35;c.py=((rect[1]+rect[3])/2-c.y)*q*.35}}
  if(narrowed&&!c.on&&c!==hot&&dt){ // 合わない部屋は、いちばん近い端へ流れていく
   const d=[c.x-rect[0],rect[2]-c.x,c.y-rect[1],rect[3]-c.y],e=d.indexOf(Math.min(...d)),f=Math.min(240*dt,d[e]*.12);if(e<2)c.px=e?f:-f;else c.py=e>2?f:-f}
  if(c===hot&&dt&&c.pin){c.px=(c.pin[0]-c.x)*.14;c.py=(c.pin[1]-c.y)*.14}}
}
let busy=3
const stir=s=>{busy=Math.max(busy,s)}
function focus(c){if(hot===c)return;hot=c;stir(2.2);if(c)c.pin=[c.cx,c.cy]}

/* ---------- 描く ---------- */
function outline(ctx,p,gap,round){ // 境目を少し空け、角を丸める
 const n=p.length,q=[]
 const e=p.map((a,i)=>{const b=p[(i+1)%n],l=hypot(b[0]-a[0],b[1]-a[1])||1e-6,nx=-(b[1]-a[1])/l,ny=(b[0]-a[0])/l;return [nx,ny,nx*a[0]+ny*a[1]+gap,l]}).filter(v=>v[3]>.8)
 let poly=p.map(v=>[v[0],v[1],0])
 for(const [nx,ny,c] of e){const out=[];let a=poly.at(-1),da=c-a[0]*nx-a[1]*ny;for(const b of poly){const db=c-b[0]*nx-b[1]*ny
   if((da>0)!==(db>0)){const k=da/(da-db);out.push([a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k])}if(db<=0)out.push(b);a=b;da=db}poly=out;if(!poly.length)return false}
 const m=poly.length;if(m<3)return false
 ctx.beginPath();for(let i=0;i<m;i++){const a=poly[(i+m-1)%m],b=poly[i],c=poly[(i+1)%m],l=hypot(a[0]-b[0],a[1]-b[1]),r=hypot(c[0]-b[0],c[1]-b[1]),u=Math.min(.5,round/(l||1)),v=Math.min(.5,round/(r||1))
  const s=[b[0]+(a[0]-b[0])*u,b[1]+(a[1]-b[1])*u];i?ctx.lineTo(...s):ctx.moveTo(...s);ctx.quadraticCurveTo(b[0],b[1],b[0]+(c[0]-b[0])*v,b[1]+(c[1]-b[1])*v)}
 ctx.closePath();return true
}
function wrap(ctx,text,w){const out=[];let s='';for(const ch of text){if(s&&ctx.measureText(s+ch).width>w&&!'、。？！）ー'.includes(ch)){out.push(s);s=ch}else s+=ch}out.push(s);return out}
function draw(){
 tick++
 g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle=WALL;g.fillRect(0,0,W,H)
 const z=S(zoom),order=chosen?[...cells.filter(c=>c!==chosen),chosen]:cells
 budget=6
 for(const c of order){if(c.area<12)continue
  let k=1,ox=0,oy=0
  if(chosen){ // 選んだ部屋へ寄っていく。ほかの部屋は画面の外へ出る
   const r=inner(chosen),Z=hypot(W,H)/2/r*1.25;k=Math.exp(Math.log(Z)*z);const px=mix(chosen.cx,W/2,z),py=mix(chosen.cy,H/2,z);ox=px-chosen.cx*k;oy=py-chosen.cy*k
   if(c!==chosen&&z>.97)continue}
  g.save();g.transform(k,0,0,k,ox,oy)
  const big=sqrt(c.area),gap=W<600?1.5:2.5
  if(!outline(g,c.poly,gap/k,Math.min(18,big*.16))){g.restore();continue}
  g.fillStyle=c.bg;g.fill()
  let s=c.img?Math.max(...c.poly.map(p=>Math.max(Math.abs(p[0]-c.cx),Math.abs(p[1]-c.cy)))):Math.min(big*.53,inner(c)*1.12)
  if(big>26){g.clip()
   const live=c===hot||c===chosen,n=c.named||0;let y=c.cy;if(n){label(c,big);if(!c.img){const top=Math.min(...c.poly.map(p=>p[1]))+gap,bottom=c.cy+c.ly;y=mix(c.cy,(top+bottom)/2,n);s=mix(s,Math.min(s,(bottom-top)/2*1.12),n)}}
   if(chosen===c){y=c.cy+(y-c.cy)/k;s/=mix(1,Math.max(1,k*s/(Math.min(W,H)*.46)),z)}
   if(c.img){if(c.ok)g.drawImage(c.img,c.cx-s,y-s,2*s,2*s)}
   else if(live)picture(g,c,c.clock,c.cx,y,s)
   else{const px=2*s*dpr,q=c.copy&&budget<=0?c.copy:still(c,px);g.drawImage(q,c.cx-s,y-s,2*s,2*s)}
   if(n>.02&&z<.5)title(c,n*(1-z*2))}
  g.restore()}
}
const inner=c=>{let r=1e9;const p=c.poly,n=p.length;for(let i=0;i<n;i++){const a=p[i],b=p[(i+1)%n],l=hypot(b[0]-a[0],b[1]-a[1]);if(l>1)r=Math.min(r,((b[0]-a[0])*(c.cy-a[1])-(b[1]-a[1])*(c.cx-a[0]))/l)}return Math.max(4,r)}
// 題名と問いを、部屋の形に収まるいちばん下の場所に置く
function chord(p,y){let a=1e9,b=-1e9;for(let i=0,n=p.length;i<n;i++){const u=p[i],v=p[(i+1)%n];if((u[1]<=y)!==(v[1]<=y)){const x=u[0]+(v[0]-u[0])*(y-u[1])/(v[1]-u[1]);a=Math.min(a,x);b=Math.max(b,x)}}return [a,b]}
function place(c,big){
 const ys=c.poly.map(p=>p[1]),top=Math.min(...ys),low=Math.max(...ys),f=clamp(big*.072,13.5,23),sub=big>215?clamp(big*.05,13,15):0
 g.font=`700 ${f}px ${FONT}`;const full=g.measureText(c.title).width;let best=null
 for(let y=low-f*.55;y>c.cy;y-=5){
  let a=-1e9,b=1e9,h=f*1.35,T,Q=[]
  for(let k=0;k<2;k++){a=-1e9;b=1e9;for(let i=0;i<=4;i++){const [u,v]=chord(c.poly,y-h*i/4);a=Math.max(a,u);b=Math.min(b,v)}const w=b-a-f*1.5;if(w<f*4){T=null;break}
   g.font=`700 ${f}px ${FONT}`;T=wrap(g,c.title,w);if(sub){g.font=`500 ${sub}px ${FONT}`;Q=wrap(g,c.line,w)}h=T.length*f*1.35+(sub?Q.length*sub*1.5+4:0)}
  if(!T)continue
  const o={f,sub,T,Q,h,x:(a+b)/2-c.cx,y:y-h-c.cy},cost=T.length*1.2+Q.length*.7+(c.cy+big*.55-y)/big*6;if(!best||cost<best.cost)best={...o,cost}
 }
 return best||{f,sub:0,T:wrap(g,c.title,Math.max(f*4,big*.7)),Q:[],h:f*1.35,x:0,y:big*.25}
}
let tick=0
function label(c,big){ // 部屋の形が変わったときだけ置き直し、位置はなめらかに移す
 if(!c.lab||Math.abs(big/c.labBig-1)>.04||(busy&&(tick+c.i)%6===0)){c.lab=place(c,big);c.labBig=big}
 const k=c.lx===undefined||c.named<.05?1:.3;c.lx=mix(c.lx??0,c.lab.x,k);c.ly=mix(c.ly??0,c.lab.y,k);return c.lab
}
function title(c,a){
 const l=c.lab,x=c.cx+c.lx;let y=c.cy+c.ly;g.globalAlpha=a;g.textAlign='center';g.textBaseline='middle'
 const rows=[...l.T.map(s=>[s,l.f,700,l.f*1.35]),...l.Q.map(s=>[s,l.sub,500,l.sub*1.5])]
 rows.forEach(([s,f,w,h],i)=>{if(i===l.T.length)y+=4;if(c.img){g.font=`${w} ${f}px ${FONT}`;const W0=g.measureText(s).width+f*.9;g.fillStyle=c.bg;g.beginPath();g.roundRect(x-W0/2,y-1,W0,h+2,6);g.fill()}y+=h})
 y=c.cy+c.ly;g.fillStyle=light(c.bg)?'#1d1b1a':'#fffaf0'
 rows.forEach(([s,f,w,h],i)=>{if(i===l.T.length)y+=4;g.font=`${w} ${f}px ${FONT}`;g.fillText(s,x,y+h/2);y+=h});g.globalAlpha=1
}

/* ---------- 時間 ---------- */
function advance(dt){
 t+=dt;since+=dt;busy=Math.max(0,busy-dt);travel=Math.max(0,travel-dt)
 if((phase==='wall'&&busy)||(phase!=='wall'&&zoom<.9)){wish(dt);const n=calm.matches?8:1;for(let i=0;i<n;i++)Cells.relax(cells,rect,calm.matches?.6:1-Math.exp(-dt*22))}
 for(const c of cells){const big=sqrt(c.area),want=c===hot||big>(W<600?118:150)?1:0;c.named=clamp((c.named||0)+(want&&big>92?1:-1)*dt*5);if(c===hot||c===chosen)c.clock+=dt*(calm.matches?0:1)}
 if(phase==='enter'){
  const d=calm.matches?.2:1.25;zoom=Math.min(1,zoom+dt/d)
  if(zoom===1&&(ready||since>10)&&!frameEl.classList.contains('on')){frameEl.classList.add('on');$('#bar').classList.add('on');$('#bar').inert=false;since=0;phase='open'}
 }else if(phase==='open'){if(since>.6){phase='inside';tell('in')}}
 else if(phase==='leave'){zoom=Math.max(0,zoom-dt/(calm.matches?.2:.9));if(!zoom){phase='wall';chosen=null;document.body.classList.remove('entering')}}
}
const tell=m=>{try{parent!==self&&parent.postMessage({allWorks:m},'*')}catch{}}
function enter(c){
 if(phase!=='wall')return
 focus(c);chosen=c;phase='enter';since=0;zoom=0;ready=false;document.body.classList.add('entering');$('#q').blur()
 const f=document.createElement('iframe');frameEl=f;f.title=c.title;f.allow='fullscreen; autoplay';$('#where').textContent=c.title
 f.onload=()=>{let n=0;const look=()=>{if(frameEl!==f)return
   let done=true;try{const d=f.contentDocument;done=!d||!!d.documentElement.dataset.mounted;if(d&&!f.dataset.key){f.dataset.key=1;f.contentWindow.addEventListener('keydown',e=>{if(e.key==='Escape'&&!d.fullscreenElement)leave()})}}catch{}
   if(done||n++>160)setTimeout(()=>ready=true,80);else setTimeout(look,60)};look()}
 f.src='works/'+c.id+'/index.html?embedded=1';$('#door').append(f)
}
function leave(){
 if(!frameEl||phase==='leave'||phase==='wall')return
 const f=frameEl;frameEl=null;phase='leave';tell('out');f.classList.remove('on');$('#bar').classList.remove('on');$('#bar').inert=true;setTimeout(()=>f.remove(),480);play()
}
$('#back').onclick=leave;addEventListener('keydown',e=>{if(e.key==='Escape'){if(frameEl)leave();else reset()}})

/* ---------- 触る ---------- */
const at=(x,y)=>cells.find(c=>Cells.inside(c.poly,x,y))
let press=null
canvas.onpointermove=e=>{if(phase!=='wall')return
 if(e.pointerType==='mouse'||press?.id===e.pointerId){if(press&&hypot(e.clientX-press.x,e.clientY-press.y)>9)press.moved=true
  if(e.pointerType==='mouse'||press.moved){const c=at(e.clientX,e.clientY);if(c||e.pointerType==='mouse')focus(c||null)}}}
canvas.onpointerdown=e=>{if(phase!=='wall'||press)return;canvas.setPointerCapture(e.pointerId);$('#q').blur();const c=at(e.clientX,e.clientY);press={id:e.pointerId,x:e.clientX,y:e.clientY,c,was:hot===c&&c.named>.6,mouse:e.pointerType==='mouse'};if(c)focus(c)}
canvas.onpointerup=canvas.onpointercancel=e=>{if(press?.id!==e.pointerId)return;const p=press;press=null;if(e.type!=='pointerup'||p.moved)return
 // 指では、一度目でふくらんで題名が出る。題名がもう見えている部屋は、一度で開く
 if(!p.c)focus(null);else if(p.mouse||p.was)enter(p.c)}
document.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&phase==='wall'&&!press)focus(null)})
canvas.oncontextmenu=e=>e.preventDefault()
canvas.addEventListener('touchstart',e=>{if(e.cancelable)e.preventDefault()},{passive:false})

/* ---------- さがす ---------- */
const hint=()=>coarse.matches?'触れると、ふくらむ。もう一度押すと、作品へ。':'気になる絵を押すと、作品へ。'
function narrow(){
 hits=cells.filter(c=>(!theme||c.room===theme)&&words.every(w=>c.find.includes(w)));focus(null);travel=2.6;stir(5)
 const some=!!theme||words.length>0;document.body.classList.toggle('narrowed',some)
 try{const u=new URLSearchParams();if(theme)u.set('theme',theme.name);if(words.length)u.set('q',$('#q').value.trim());if(order)u.set('order',order);const q=u.toString();history.replaceState(null,'',location.pathname+(q?'?'+q:''))}catch{}
 $('#note').textContent=!some?hint():hits.length?hits.length+'作品':'見つかりませんでした。言葉を短くすると、見つかるかもしれません。'
 for(const b of $('#themes').children)b.setAttribute('aria-pressed',b.room===theme)
 for(const a of document.querySelectorAll('#names button,#list button'))a.hidden=!hits.includes(a.cell)
 for(const h of document.querySelectorAll('#list h3'))h.hidden=!hits.some(c=>c.room===h.room)
}
function reset(){theme=null;words=[];$('#q').value='';narrow()}
for(const room of ROOMS){const b=document.createElement('button');b.textContent=room.name;b.room=room;b.onclick=()=>{theme=theme===room?null:room;narrow()};$('#themes').append(b)}
$('#q').oninput=()=>{words=$('#q').value.normalize('NFKC').toLowerCase().split(/\s+/).filter(Boolean);narrow()}
$('#q').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){if(hits.length===1)enter(hits[0]);else $('#q').blur()}}
$('#clear').onclick=reset
for(const c of cells){const b=document.createElement('button');b.textContent=c.title+'。'+c.line;b.cell=c;b.onfocus=()=>focus(c);b.onclick=()=>enter(c);$('#names').append(b)}

const sheet=$('#sheet')
for(const room of ROOMS){const h=document.createElement('h3');h.textContent=room.name;h.room=room;$('#list').append(h);for(const c of cells.filter(c=>c.room===room)){const b=document.createElement('button'),s=document.createElement('small');b.textContent=c.title;s.textContent=c.line;b.append(s);b.cell=c;b.onclick=()=>{sheet.close();enter(c)};$('#list').append(b)}}
$('#index').onclick=()=>sheet.showModal();$('#close').onclick=()=>sheet.close();sheet.onclick=e=>{if(e.target===sheet)sheet.close()}
$('#order').onchange=()=>{order=$('#order').value;homes();narrow()}
{const u=new URLSearchParams(location.search);theme=ROOMS.find(r=>r.name===u.get('theme'))||null;$('#q').value=u.get('q')||'';words=$('#q').value.normalize('NFKC').toLowerCase().split(/\s+/).filter(Boolean);order=['date','color'].includes(u.get('order'))?u.get('order'):'';$('#order').value=order}

/* ---------- 回す ---------- */
let handle=0,slow=0,fresh=30
function loop(now){const gap=Math.max(0,now-last);last=now; // 読み込み直後は、時刻が戻って見えることがある
 if(gap>28&&gap<200)slow++;else slow=Math.max(0,slow-1);if(slow>50&&ratio>1){ratio=Math.max(1,ratio-.4);slow=-60;layout()}
 const quiet=phase==='wall'&&!busy&&!hot&&!cells.some(c=>c.named>0&&c.named<1);advance(Math.min(.05,gap/1000||0));if(!quiet||fresh>0){draw();fresh=quiet?fresh-1:30}if(phase!=='inside')handle=requestAnimationFrame(loop)}
const play=()=>{cancelAnimationFrame(handle);if(!document.hidden){last=performance.now();handle=requestAnimationFrame(loop)}}
document.addEventListener('visibilitychange',()=>{if(phase!=='inside')play()})
let size='';addEventListener('resize',()=>{const s=innerWidth+'x'+innerHeight;if(s===size)return;size=s;layout();if(phase==='inside')draw()})
layout(true);narrow();if(hits.length===cells.length)travel=0;coarse.addEventListener?.('change',narrow)
document.fonts?.load('700 20px "Zen Kaku Gothic New"',cells.map(c=>c.title).join('')).then(()=>{for(const c of cells)c.lab=null},()=>{})
globalThis.Wall={cells,enter:i=>enter(cells[i]),leave,freeze(){cancelAnimationFrame(handle)},run(s){for(let i=0;i<s*60;i++)advance(1/60);draw()},get state(){return {phase,zoom,ready,hot:hot?.id,hits:hits.length,ratio}}}
play()
}
