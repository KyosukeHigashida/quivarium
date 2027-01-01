// 曲水とつなぐための追記。上の「影の原郷 音の版 v9」のコードは変更していない。
{
 let covered=true,even=false,half=false,leaving=false,arrived=0,quiet=0,pull=0,lastWheel=0
 const post=m=>parent.postMessage({from:'genkyo',...m},'*')
 // 全景の軌道の位置。曲水の砂紋と魚が、ここへ向かって形を変える。
 function geometry(){
  const s=metrics(-1),unit=s*(portrait?.81:1.02)
  const x=W/2+shift(-1)*s
  post({type:'geometry',cx:x-s*.69,cy,unit,portrait,t,
   red:[x-s*(portrait?1.10:2.42),cy-s*.07],
   tiers:tiers.map(({r,points})=>({r,points:points.map(p=>[p[0],p[3]])}))})
 }
 const animateV9=animate
 animate=now=>{
  if(covered){last=now;return}
  // 元は毎秒20〜30こまに抑えてある。軽くした分、画面の更新のたびに描いて滑らかにする。
  const before=last;if(!paused&&(even=!even||!half))dirty=true
  animateV9(now)
  if(last!==before){post({type:'time',t});pace(now-before)}
  if(leaving&&!anim){leaving=false;post({type:'surface'})}
 }
 const once=()=>{anim=null;panel=0;focus=0;recenter(-1);draw();geometry();post({type:'time',t})}
 const chrome=on=>{for(const e of document.querySelectorAll('header,footer')){e.style.transition='opacity .7s';e.style.opacity=on?1:0;e.inert=!on}}
 addEventListener('message',e=>{
  if(e.source!==parent)return
  const m=e.data||{}
  if(m.type==='cover'){covered=true;leaving=false;chrome(false);if(z===-1&&!panel&&!anim){geometry();post({type:'time',t})}else once()}
  if(m.type==='leave'){leaving=true;dirty=true;if(z!==-1||panel)travel(-1,0,0)}
  if(m.type==='room'){$('footer').style.bottom=m.room+'px';size();if(covered)once();else{geometry();dirty=true}}
  if(m.type==='arrive'){covered=false;chrome(true);arrived=performance.now();pull=0;dirty=true}
 })
 // 全景からさらに遠ざかると水面へ戻る。潜ったときの勢いでは戻らない。
 addEventListener('wheel',e=>{
  const now=performance.now(),gap=now-lastWheel;lastWheel=now
  if(gap>350&&!quiet){quiet=z<-.995&&now-arrived>500;pull=0}
  if(z>-.995||e.deltaY<0||gap>1200)pull=0
  if(z>-.995)quiet=false
  if(quiet&&e.deltaY>0){pull+=e.deltaY*(e.deltaMode?20:1);if(pull>180){quiet=false;post({type:'surface'})}}
 },{passive:true,capture:true})
 let spread=0
 c.addEventListener('pointermove',()=>{
  if(pointers.size<2){spread=0;return}
  const l=pair()[2]
  if(!spread||z>-.995)spread=l
  else if(l<spread*.62){spread=0;pointers.clear();post({type:'surface'})}
 })
 addEventListener('resize',()=>requestAnimationFrame(()=>{if(covered)once();else geometry()}))
 // ここから軽量化。見た目は同じまま、描き方だけを差し替える。
 // 1. ぼかした灯りは、毎回グラデーションを作らず、一度作った絵を貼る。
 let skip=false
 const glows=new Map()
 halo=(x,y,r,col)=>{
  if(skip)return
  if(warp){const a=warp(x,y),b=warp(x,y+r);r=Math.hypot(a[0]-b[0],a[1]-b[1]);[x,y]=a}
  let s=glows.get(col)
  if(!s){s=document.createElement('canvas');s.width=s.height=128;const q=s.getContext('2d'),h=q.createRadialGradient(64,64,0,64,64,64);h.addColorStop(0,col);h.addColorStop(1,'rgba(255,128,103,0)');q.fillStyle=h;q.fillRect(0,0,128,128);if(glows.size>60)glows.clear();glows.set(col,s)}
  g.drawImage(s,x-r,y-r,2*r,2*r)
 }
 // 2. 全景では、星空の下に隠れて見えない部分を描かない。
 const lineV9=line,dotV9=dot,universeV9=universe
 line=(...a)=>{if(!skip)lineV9(...a)};dot=(...a)=>{if(!skip)dotV9(...a)}
 universe=()=>{skip=z<=-.9999;try{universeV9()}finally{skip=false}}
 // 3. 軌道の千あまりの灯りは、同じ色と近い明るさのものをまとめて描く。
 const LEVELS=10
 horizon=(depth,s,cx,cy0)=>{
  skip=false
  if(depth<=0)return
  const d=S(depth),unit=s*(portrait?.81:1.02),m=Math.max(W,H)
  g.save();g.globalAlpha=d
  const sky=g.createLinearGradient(0,0,W,H)
  sky.addColorStop(0,'#64344e');sky.addColorStop(.36,'#2b1839');sky.addColorStop(.8,'#151328');sky.addColorStop(1,'#080b1b')
  g.fillStyle=sky;g.fillRect(0,0,W,H)
  halo(cx,cy0,m*.44,'#a0535a80');halo(cx-m*.19,cy0-m*.093,m*.4,'#f8954938')
  g.globalCompositeOperation='lighter'
  const stars=Array.from({length:4},()=>new Path2D())
  for(const [u,v,k] of dust){const p=stars[Math.min(3,k*4|0)],x=(u*W+t*.21*k)%W,y=v*H,r=k*.92;p.moveTo(x+r,y);p.arc(x,y,r,0,tau)}
  stars.forEach((p,i)=>{g.fillStyle='rgba(243,207,168,'+(.12+.43*(i+.5)/4)+')';g.fill(p)})
  g.translate(cx,cy0);g.rotate((portrait?-1.16:-.32)+.035*sin(.037*t))
  // 画面の外の灯りは計算だけで捨てる。
  const reach=Math.hypot(Math.max(cx,W-cx),Math.max(cy0,H-cy0))+unit*2
  for(let i=0;i<tiers.length;i++){
   const {r,points}=tiers[i],rad=unit*r,tilt=.49+.024*sin(i*2),lift=(i%3-1)*.42*unit,hue=i%3===1?'#c5b7ff':'#ffc48c'
   if(rad*tilt>reach)continue
   g.save();g.translate(0,lift);g.rotate(.018*sin(i*3+t*.023));g.strokeStyle=hue
   const thin=new Path2D()
   for(let j=0;j<5;j++){
    const R=rad+unit*(j-2)*.11
    if(j===2){g.beginPath();g.ellipse(0,0,R,R*tilt,0,0,tau);g.lineWidth=.95;g.globalAlpha=d*.28;g.stroke()}
    else{thin.moveTo(R,0);thin.ellipse(0,0,R,R*tilt,0,0,tau)}
   }
   g.lineWidth=.52;g.globalAlpha=d*.13;g.stroke(thin)
   const spin=t*(i%2?.018:-.012)/Math.sqrt(r/9)+i*.45,facets=[],lights=[],spokes=[]
   for(const [a,h,l,k] of points){
    const u=cos(a+spin),v=sin(a+spin),x=u*rad,y=v*rad*tilt
    if(x*x+y*y>reach*reach)continue
    const alpha=(.56+.32*v)*d*(.78+.22*sin(t*.45+13*l))*(.12+.68*k),n=Math.min(LEVELS-1,alpha*LEVELS|0)
    if(i%3===0||k>.54){
     const t1=unit*(.20+h*.58),t2=unit*(.16+l*.53),bx=-v*t1,by=u*t1*tilt,p=facets[n]??=new Path2D()
     p.moveTo(x,y);p.lineTo(x+bx,y+by);p.lineTo(x+bx,y+by-t2);p.lineTo(x,y-t2);p.closePath()
    }
    if(k>.89){g.globalAlpha=alpha;halo(x,y,Math.max(4,unit*.41),'#ff91519a')}
    const q=.42+1.22*k*k,p=lights[n]??=new Path2D();p.moveTo(x+q,y);p.arc(x,y,q,0,tau)
    if(l>.66){const p=spokes[n]??=new Path2D();p.moveTo(x,y);p.lineTo(x+unit*u*.26,y+unit*v*.26*tilt)}
   }
   for(let n=0;n<LEVELS;n++){
    g.globalAlpha=(n+.5)/LEVELS
    if(facets[n]){g.fillStyle=i%3===1?'#9188fa37':'#fb945338';g.fill(facets[n]);g.lineWidth=.58;g.stroke(facets[n])}
    if(lights[n]){g.fillStyle=hue;g.fill(lights[n])}
    if(spokes[n]){g.lineWidth=.55;g.stroke(spokes[n])}
   }
   g.restore()
  }
  g.lineWidth=.75
  for(let j=0;j<5;j++){
   g.globalAlpha=d*.14;g.strokeStyle=j%2?'#f7bda5':'#a897ff'
   g.beginPath();g.ellipse(0,0,unit*(32+j*.3),unit*(10+j*.32),.87,-.23,Math.PI*1.5);g.stroke()
  }
  g.restore()
 }
 // 4. それでも追いつかない端末では、線の細かさを少し落として動きを優先する。
 const native=devicePixelRatio;let cap=2,slow=0,seen=0
 Object.defineProperty(window,'devicePixelRatio',{configurable:true,get:()=>Math.min(cap,native)})
 function pace(gap){
  if(paused||gap>400||performance.now()-arrived<400){slow=seen=0;return}
  seen++;if(gap>(half?50:26))slow++
  if(seen<16)return
  if(slow>9&&!pointers.size&&!anim){if(cap>1.5&&native>1.5){cap=1.5;size();draw()}else if(!half)half=true;else if(cap>1.25&&native>1.25){cap=1.25;size();draw()}}
  slow=seen=0
 }
 chrome(false);once();post({type:'ready'})
}
