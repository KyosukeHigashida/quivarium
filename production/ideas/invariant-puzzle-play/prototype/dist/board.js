'use strict'
// 盤の絵と手ざわり。駒はすべらせるか、(許されていれば)つまんで別の駒に重ねる。
const S=100
const FRONT={INK:'#22231f',RED:'#d34025',BLUE:'#224fc5',PAPER:'#f9f8f3',GOLD:'#e5a93c',SKY:'#a9bdf0',hole:'#e9e7df',mark:'#d34025',light:'#ecebe3',dark:'#6b6e68',tile:'#fffefa',edge:'#a9aba3',blank:'#224fc5'}
// 裏の盤は、表の絵を裏返した色
const BACK={INK:'#f1eee2',RED:'#5fc3b4',BLUE:'#e9a860',PAPER:'#1b1c25',GOLD:'#4b5fa8',SKY:'#7a4a66',hole:'#0a0b0f',mark:'#ffcf6b',light:'#b9b7ab',dark:'#3c3e49',tile:'#1b1c25',edge:'#6f7180',blank:'#ffcf6b'}
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)},mix=(a,b,u)=>a+(b-a)*u
const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches
function artwork(kind,w,h,look=FRONT){
 const {INK,RED,BLUE,PAPER,GOLD,SKY}=look
 const X=w*S,Y=h*S,R=Math.hypot(X,Y);let g=''
 if(kind===0){
  const c=[PAPER,BLUE,PAPER,RED,GOLD,PAPER,INK,PAPER,BLUE,SKY],n=11
  g='<rect width="'+X+'" height="'+Y+'" fill="'+SKY+'"/>'
  for(let i=n;i>0;i--)g+='<circle cx="'+X*.6+'" cy="'+Y*.42+'" r="'+R*.72*i/n+'" fill="'+c[i%c.length]+'"/>'
 }else if(kind===1){
  g='<rect width="'+X+'" height="'+Y+'" fill="'+PAPER+'"/><circle cx="'+X*.7+'" cy="'+Y*.27+'" r="'+Y*.17+'" fill="'+RED+'"/>'
  const c=[SKY,BLUE,GOLD,INK]
  c.forEach((f,i)=>{let d='M0 '+Y;for(let x=0;x<=X;x+=4)d+='L'+x+' '+(Y*(.42+.15*i)+Y*.075*Math.sin(x/X*7+i*1.9));g+='<path d="'+d+'L'+X+' '+Y+'Z" fill="'+f+'"/>'})
 }else if(kind===2){
  g='<rect width="'+X+'" height="'+Y+'" fill="'+INK+'"/>'
  for(let i=0;i<12;i++)g+='<ellipse cx="'+X/2+'" cy="'+(Y/2-Math.min(X,Y)*.27)+'" rx="'+Math.min(X,Y)*.085+'" ry="'+Math.min(X,Y)*.215+'" fill="'+[GOLD,RED,PAPER][i%3]+'" transform="rotate('+i*30+' '+X/2+' '+Y/2+')"/>'
  g+='<circle cx="'+X/2+'" cy="'+Y/2+'" r="'+Math.min(X,Y)*.09+'" fill="'+SKY+'"/>'
 }else if(kind===3){
  g='<rect width="'+X+'" height="'+Y+'" fill="'+SKY+'"/><circle cx="'+X*.27+'" cy="'+Y*.26+'" r="'+Y*.13+'" fill="'+PAPER+'"/>'
  ;[[.1,.86,.5,GOLD],[.52,.98,.33,RED],[.0,.45,.62,BLUE],[.4,.8,.66,INK]].forEach(([a,b,t,c])=>{const m=(a+b)/2;g+='<path d="M'+X*a+' '+Y+'L'+X*m+' '+Y*t+'L'+X*b+' '+Y+'Z" fill="'+c+'"/><path d="M'+X*mix(a,m,.72)+' '+Y*mix(1,t,.72)+'L'+X*m+' '+Y*t+'L'+X*mix(b,m,.72)+' '+Y*mix(1,t,.72)+'L'+X*m+' '+Y*mix(1,t,.62)+'Z" fill="'+PAPER+'"/>'})
 }else if(kind===4){
  g='<rect width="'+X+'" height="'+Y+'" fill="'+BLUE+'"/>'
  const c=[GOLD,PAPER,RED,INK,SKY,PAPER,GOLD],n=16
  for(let k=0;k<n;k++){let d='M'+X*.44+' '+Y*.56;for(let i=0;i<=18;i++){const t=i/18,w0=k*2*Math.PI/n+t*2.3;d+='L'+(X*.44+R*.9*t*Math.cos(w0))+' '+(Y*.56+R*.9*t*Math.sin(w0))}for(let i=18;i>=0;i--){const t=i/18,w0=(k+.62)*2*Math.PI/n+t*2.3;d+='L'+(X*.44+R*.9*t*Math.cos(w0))+' '+(Y*.56+R*.9*t*Math.sin(w0))}g+='<path d="'+d+'Z" fill="'+c[k%c.length]+'"/>'}
  g+='<circle cx="'+X*.44+'" cy="'+Y*.56+'" r="'+Y*.09+'" fill="'+INK+'"/>'
 }else{
  g='<rect width="'+X+'" height="'+Y+'" fill="'+GOLD+'"/>'
  for(let i=0;i<9;i++){const y=Y*(i+.5)/8;let d='M-20 '+y;for(let x=0;x<=X+20;x+=5)d+='L'+x+' '+(y+Y*.055*Math.sin(x/X*9+i*.8)*(1+Math.cos(x/X*3)));g+='<path d="'+d+'" fill="none" stroke="'+[PAPER,BLUE,RED][i%3]+'" stroke-width="'+Y*.052+'"/>'}
 }
 return g
}
// 席から駒までの紐。重なっていれば小さな輪、離れれば弓なり。
function cord(home,end){
 const dx=end[0]-home[0],dy=end[1]-home[1],d=Math.hypot(dx,dy)
 const h=d<95?mix(50,17,ease(d/95)):mix(17,30,ease((d-95)/190)),r=h/2+d*d/(8*h),phi=2*Math.atan2(2*h,d)
 let angle=Math.PI
 if(d>.01){const to=Math.atan2(dy,dx);angle=Math.PI+Math.atan2(Math.sin(to-Math.PI),Math.cos(to-Math.PI))*ease(d/42)}
 const c=Math.cos(angle),s=Math.sin(angle),n=40,q=[]
 for(let k=0;k<=n;k++){const f=(2*k/n-1)*phi,x=d/2+r*Math.sin(f),y=h-r+r*Math.cos(f);q.push([home[0]+x*c-y*s,home[1]+x*s+y*c])}
 // 紐の向きをならした分だけ、終点を駒へ寄せる
 const ex=end[0]-q[n][0],ey=end[1]-q[n][1]
 return q.map(([x,y],k)=>[x+ex*k/n,y+ey*k/n])
}
let serial=0
class Board{
 constructor(el,{onmove=()=>{},ontap=null}={}){
  this.el=el;this.onmove=onmove;this.ontap=ontap;this.id='b'+serial++;this.lift=false;this.locked=false;this.strings=false;this.picked=-1;this.lit=null;this.door=null;this.look=FRONT
  el.innerHTML='<svg aria-hidden="true"></svg><div class="cells"></div>'
  this.svg=el.firstChild;this.cells=el.lastChild
  const c=this.cells
  c.addEventListener('pointerdown',e=>this.down(e));c.addEventListener('pointermove',e=>this.move(e))
  for(const n of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(n,e=>this.up(e))
  c.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(e.detail===0)this.tap(+b.dataset.at)})
 }
 // look: 'art' 絵 / 'plain' 無地に丸い番号
 set(w,h,a,{art=0,look='art',trail=[]}={}){
  const {INK,PAPER,BLUE,light,dark,hole,tile,edge,blank}=this.look
  this.w=w;this.h=h;this.a=a.slice();this.n=w*h;this.kind=look;this.trail=trail.slice();this.open=false;this.picked=-1;this.hinted=-1;this.drag=null;this.lit=null
  const id=this.id,pic=artwork(art,w,h,this.look);let cells='',tiles='',tops=''
  for(let i=0;i<this.n;i++){
   const x=i%w*S,y=Math.floor(i/w)*S,black=look==='plain'&&Model.shade(w,i,this.n)
   cells+='<rect x="'+(x+1)+'" y="'+(y+1)+'" width="98" height="98" fill="'+(black?dark:look==='plain'?light:hole)+'"/>'
  }
  for(let v=0;v<this.n;v++){
   const x=v%w*S,y=Math.floor(v/w)*S,last=v===this.n-1
   tiles+='<g class="tile" data-v="'+v+'"'+(last?' opacity="0"':'')+'>'+(last&&look==='art'?'<g class="beyond" opacity="0"><rect x="1.5" y="1.5" width="97" height="97" rx="3" fill="'+BACK.hole+'"/>'+[40,30,21,13,6].map((q,k)=>'<circle cx="55" cy="50" r="'+q+'" fill="none" stroke="'+[BACK.SKY,BACK.GOLD,BACK.RED,BACK.BLUE,BACK.mark][k]+'" stroke-width="'+(1.2+k*.45)+'"/>').join('')+'</g>':'')+'<g class="leaf">'+(look==='art'
    ?'<g clip-path="url(#'+id+'c)"><g transform="translate('+-x+' '+-y+')">'+pic+'</g></g>'+(last?'':'<circle cx="17" cy="17" r="12.5" fill="'+(this.look===BACK?INK:PAPER)+'"/><text x="17" y="22.2" font-size="15" fill="'+(this.look===BACK?PAPER:INK)+'">'+(v+1)+'</text>')
    :last?'':'<rect x="10" y="10" width="80" height="80" rx="5" fill="'+tile+'" stroke="'+edge+'"/>')+'</g></g>'
   tops+='<g class="top" data-v="'+v+'">'+(look==='plain'?last?'<circle cx="50" cy="50" r="6" fill="'+blank+'"/>':'<circle class="disc" cx="50" cy="50" r="17" fill="'+INK+'"/><text x="50" y="56.6" font-size="19" fill="'+PAPER+'">'+(v+1)+'</text>':'')+'</g>'
  }
  this.svg.setAttribute('viewBox','-2 -2 '+(w*S+4)+' '+(h*S+4))
  this.svg.innerHTML='<defs><clipPath id="'+id+'c"><rect x="1.5" y="1.5" width="97" height="97" rx="3"/></clipPath></defs><g>'+cells+'</g><g class="tiles">'+tiles+'</g><g class="hint"></g><g class="cords"></g><g class="tops">'+tops+'</g>'
  const q=s=>[...this.svg.querySelectorAll(s)]
  this.tiles=q('.tile');this.tops=q('.top');this.cordLayer=q('.cords')[0];this.hintLayer=q('.hint')[0]
  this.p=this.a.map(()=>[0,0]);this.tween=[]
  this.a.forEach((v,i)=>{this.p[v]=this.at(i)})
  this.el.style.setProperty('--w',w);this.el.style.setProperty('--h',h);this.el.classList.remove('done')
  this.cells.innerHTML='';for(let i=0;i<this.n;i++){const b=document.createElement('button');b.type='button';b.dataset.at=i;this.cells.append(b)}
  this.refresh();this.draw()
 }
 at(i){return [i%this.w*S,Math.floor(i/this.w)*S]}
 refresh(){
  const z=Model.hole(this.a)
  for(const b of this.cells.children){
   const i=+b.dataset.at,can=i!==z&&Model.near(this.w,i,z)
   b.classList.toggle('grab',!this.locked&&!this.ontap&&(can||this.lift&&i!==z))
   b.setAttribute('aria-label',i===z?'空き':(this.a[i]+1)+(this.ontap?' の輪を数える':can?' を空きへすべらせる':this.lift?' をつまむ':''))
   const row=this.kind==='art'&&!this.lift&&i!==z&&this.between(i).length>0,door=this.open&&i===this.n-1
   b.classList.toggle('door',door);if(door)b.setAttribute('aria-label','扉の向こうへ')
   b.disabled=!door&&(this.locked||!this.ontap&&!(can||row||this.lift&&i!==z))
  }
 }
 draw(){
  const {INK,PAPER,BLUE,mark,blank}=this.look
  const dragged=this.drag?.v
  for(let v=0;v<this.n;v++){
   const [x,y]=this.p[v],up=v===dragged&&this.lift||v===this.picked,t='translate('+x+' '+y+')'+(up?' translate(50 50) scale(1.07) translate(-50 -50)':'')
   this.tiles[v].setAttribute('transform',t);this.tops[v].setAttribute('transform',t);this.tiles[v].classList.toggle('up',up)
  }
  const h=this.hinted>=0&&!this.drag?this.a[this.hinted]:-1
  if(h>=0){
   const [x,y]=this.p[h],z=this.at(Model.hole(this.a)),r=Math.atan2(z[1]-y,z[0]-x)*180/Math.PI
   this.hintLayer.innerHTML='<g transform="translate('+(x+50)+' '+(y+50)+')"><rect x="-47" y="-47" width="94" height="94" rx="3" fill="none" stroke="'+mark+'" stroke-width="4"/><g transform="rotate('+r+')"><circle cx="34" r="13" fill="'+mark+'"/><path d="M28 0H40M35 -5L40 0L35 5" stroke="'+PAPER+'" stroke-width="2.4" fill="none"/></g></g>'
  }else if(this.hintLayer.firstChild)this.hintLayer.innerHTML=''
  let s=''
  if(this.strings){
   for(let v=0;v<this.n;v++){
    const o=this.at(v),home=[o[0]+50,o[1]+50],e=[this.p[v][0]+50,this.p[v][1]+50],q=cord(home,e),d='M'+q.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')
    const c=this.lit?.[v]??(v===this.n-1?blank:INK),far=Math.hypot(home[0]-e[0],home[1]-e[1])
    s+='<path d="'+d+'" stroke="'+PAPER+'" stroke-width="5.5"/><path d="'+d+'" stroke="'+c+'" stroke-width="2.4"/>'
    if(far>30){const k=q.find(p=>Math.hypot(p[0]-home[0],p[1]-home[1])>22)||home;s+='<circle cx="'+k[0]+'" cy="'+k[1]+'" r="3.6" fill="'+PAPER+'" stroke="'+c+'" stroke-width="1.8"/>'}
   }
  }
  if(s||this.cordLayer.firstChild)this.cordLayer.innerHTML=s
 }
 go(v,to,ms){this.tween[v]={from:this.p[v].slice(),to,t:performance.now(),ms:quiet?1:ms};if(!this.raf)this.raf=requestAnimationFrame(t=>this.frame(t))}
 frame(now){
  this.raf=0;let more=false
  this.tween.forEach((w,v)=>{if(!w)return;const u=(now-w.t)/w.ms,k=ease(u);this.p[v]=[mix(w.from[0],w.to[0],k),mix(w.from[1],w.to[1],k)];if(u>=1){this.p[v]=w.to;delete this.tween[v]}else more=true})
  this.draw()
  if(more)this.raf=requestAnimationFrame(t=>this.frame(t))
  else{const f=this.landed;this.landed=null;f?.()}
 }
 change(i,j,type,ms=type==='slide'?170:340){
  this.el.classList.remove('done')
  if(type==='slide'){if(this.trail.at(-1)===i)this.trail.pop();else this.trail.push(j)}
  const v=this.a[i],u=this.a[j];this.a=Model.swap(this.a,i,j);this.picked=-1;this.hinted=-1
  this.go(v,this.at(j),ms);this.go(u,this.at(i),ms);this.refresh()
  this.landed=()=>this.onmove(type)
 }
 // 同じ列か行なら、空きまでの駒をまとめて押せる
 between(i){
  const z=Model.hole(this.a),w=this.w,step=Math.floor(i/w)===Math.floor(z/w)?Math.sign(i-z):i%w===z%w?w*Math.sign(i-z):0,q=[]
  if(step)for(let k=z+step;;k+=step){q.push(k);if(k===i)break}
  return q
 }
 slide(i,ms){const z=Model.hole(this.a);if(!Model.near(this.w,i,z))return false;this.change(i,z,'slide',ms);return true}
 tap(i){
  if(this.open&&i===this.n-1){this.door();return}
  if(this.locked)return
  if(this.ontap){this.ontap(i);return}
  const z=Model.hole(this.a)
  if(this.picked>=0){const j=this.a.indexOf(this.picked);if(i!==j&&i!==z)this.change(j,i,'lift');else{this.picked=-1;this.draw()}return}
  if(this.slide(i))return
  if(!this.lift&&this.kind==='art'){for(const k of this.between(i))this.slide(k);return}
  if(this.lift&&i!==z){this.picked=this.a[i];this.draw()}
 }
 down(e){
  const b=e.target.closest('button');if(!b||this.locked&&!b.classList.contains('door')||this.drag||e.button!==0||!e.isPrimary)return
  const i=+b.dataset.at,z=Model.hole(this.a)
  this.drag={id:e.pointerId,i,v:this.a[i],x:e.clientX,y:e.clientY,moved:false,z,can:!this.locked&&!this.ontap&&i!==z&&(this.lift||Model.near(this.w,i,z)),k:this.w*S/this.cells.getBoundingClientRect().width}
 }
 move(e){
  const d=this.drag;if(!d||d.id!==e.pointerId||!d.can)return
  let x=(e.clientX-d.x)*d.k,y=(e.clientY-d.y)*d.k
  if(!d.moved){if(Math.hypot(x,y)<(e.pointerType==='touch'?11:6))return;d.moved=true;this.picked=-1;this.hinted=-1;this.cells.setPointerCapture(e.pointerId);const n=this.tiles[d.v];n.parentNode.append(n);this.tops[d.v].parentNode.append(this.tops[d.v])}
  const o=this.at(d.i)
  if(!this.lift){const q=this.at(d.z),ux=(q[0]-o[0])/S,uy=(q[1]-o[1])/S,p=Math.max(0,Math.min(S,x*ux+y*uy));x=ux*p;y=uy*p;d.p=p}
  else{x=Math.max(-o[0]-30,Math.min(this.w*S-o[0]-70,x));y=Math.max(-o[1]-30,Math.min(this.h*S-o[1]-70,y))}
  delete this.tween[d.v];this.p[d.v]=[o[0]+x,o[1]+y];this.draw()
 }
 up(e){
  const d=this.drag;if(!d||d.id!==e.pointerId||e.type==='lostpointercapture'&&e.target!==this.cells)return
  this.drag=null
  if(!d.moved){if(e.type==='pointerup')this.tap(d.i);return}
  const [x,y]=this.p[d.v],back=()=>this.go(d.v,this.at(d.i),160)
  if(e.type!=='pointerup')return back()
  if(!this.lift)return d.p>42?this.change(d.i,d.z,'slide',120):back()
  const c=Math.round(x/S),r=Math.round(y/S),j=r*this.w+c
  if(j===d.i)return back()
  if(j===d.z)return Model.near(this.w,d.i,d.z)?this.change(d.i,j,'slide',120):back()
  this.change(d.i,j,'lift',220)
 }
 lock(on){this.locked=on;this.refresh()}
 // そろうと最後の一枚が現れる。door があれば、その一枚が扉になって開く
 finish(){
  this.el.classList.add('done');if(!this.door)return
  const tile=this.tiles[this.n-1],leaf=tile.querySelector('.leaf'),t0=performance.now()+(quiet?0:900),me=this.a
  const swing=now=>{
   if(this.a!==me||!this.el.classList.contains('done'))return
   const u=quiet?1:ease((now-t0)/1100)
   if(u>0){tile.querySelector('.beyond').setAttribute('opacity',1);leaf.setAttribute('transform','matrix('+mix(1,.3,u)+' '+mix(0,.17,u)+' 0 1 0 0)')}
   if(u<1)requestAnimationFrame(swing);else{this.open=true;this.refresh()}
  }
  requestAnimationFrame(swing)
 }
 // 自動でそろえる。着いたら resolve
 step(i){return new Promise(r=>{this.change(i,Model.hole(this.a),'slide',quiet?1:125);this.landed=r})}
 async play(token,wander=0){
  this.lock(true)
  for(let k=0;k<wander&&!token.stop;k++){const c=Model.neighbours(this.w,this.a).filter(i=>i!==this.trail.at(-1));await this.step(c[k%c.length])}
  for(;;){
   const i=Model.best(this.w,this.h,this.a);if(i<0||token.stop)break
   await this.step(i)
  }
  if(!token.stop)this.lock(false)
 }
}
