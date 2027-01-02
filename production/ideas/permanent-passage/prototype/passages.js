// 入口から常設展への遷移の別案。mode 1: 波紋がひらく、2: 魚の影が作品になる、3: 赤い点へ
// 今の案 (群れが題字になる) は depart.js の depart。どれも同じ形で、毎フレーム呼ぶ関数を返す。
const S=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)},PAPER='#f8f6f0',RED='#be391d'
const hand=o=>{try{sessionStorage.setItem('permanent-arrival',JSON.stringify({at:Date.now(),...o}))}catch{}}
const put=(g,path,f)=>{g.save();g.translate(f.x,f.y);g.rotate(f.d);g.scale(f.len,f.len);g.fillStyle=f.red?'#d64019':'#1a211f';g.fill(path);g.restore()}
export const passage=(mode,o)=>[,ripple,shadows,dot][mode](o)

// 1. 押した場所に雫が落ち、輪の内側から水面がひらいて、下にあった影の壁が見える。魚は輪に押されて逃げる
function ripple({scene,school,W,H,D,origin}){
 const [x,y]=origin,full=Math.hypot(Math.max(x,W-x),Math.max(y,H-y))+70
 hand({mode:1,x,y})
 const f=document.createElement('iframe');f.title='常設展';f.src='permanent.html'
 f.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;z-index:5;clip-path:circle(0px at 0 0);pointer-events:none'
 const top=document.createElement('canvas'),c=top.getContext('2d')
 top.width=W*D;top.height=H*D;top.style.cssText=`position:fixed;inset:0;width:${W}px;height:${H}px;z-index:6;pointer-events:none`
 document.body.append(f,top)
 let start=0,open=0,over=false
 return now=>{
  if(over)return
  start||=now;const t=(now-start)/1000
  if(!open&&t>.5&&f.contentWindow?.permanentWall){open=now;f.contentWindow.permanentWall.begin()}
  const k=open?Math.min(1,(now-open)/1750):0,R=full*(k*k*(2.2-1.2*k))
  const c0=(g,r,a,w,s)=>{if(r<=0||a<=0)return;g.globalAlpha=a;g.lineWidth=w;g.strokeStyle=s;g.beginPath();g.arc(x,y,r,0,7);g.stroke();g.globalAlpha=1}
  const g=scene()
  const wake=150*Math.min(1,t*1.4)
  for(const q of school()){
   const dx=q.x-x,dy=q.y-y,r=Math.hypot(dx,dy)||1,edge=R+6,push=r<edge+70&&(k>0||t>.2)?(k>0?edge+70*Math.pow(Math.min(1,r/(edge+70)),2)+14:r):r
   if(push>r){q.x=x+dx/r*push;q.y=y+dy/r*push;const a=Math.atan2(dy,dx),e=S((push-r)/40);q.d+=Math.atan2(Math.sin(a-q.d),Math.cos(a-q.d))*e}
   put(g,o_path,q)
  }
  // 輪: ひらく縁の外に三重の波、ひらく前は小さな波紋
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,top.width,top.height);c.setTransform(D,0,0,D,0,0)
  const fade=1-S((k-.75)/.25)
  for(let i=0;i<4;i++){
   const r=k>0?R+[0,9,23,43][i]:wake*(1-i*.23)-4,a=(k>0?[.95,.7,.45,.25][i]:.6*(1-i*.2)*S(t*3))*fade
   c0(c,r,a,1.1,'#fffdf4');c0(c,r+1.6,a*.8,.8,'#8d8062')
  }
  f.style.clipPath=`circle(${R}px at ${x}px ${y}px)`
  if(k===1){over=true;f.style.clipPath='';f.style.pointerEvents='';top.remove();f.contentWindow.focus()
   // 枠の中のロゴは入口へ戻す (本番では、作品と同じように住所を常設展に変える)
   f.contentDocument.addEventListener('click',e=>{if(e.target.closest?.('a.wordmark')){e.preventDefault();location.reload()}},true)}
 }
}

// 2. 砂の線が消え、群れは泳いだまま壁に映る影になり、ほどけて作品の影を結ぶ (続きは wall.js)
function shadows({scene,school,W,H,origin,done}){
 let start=0,sent=false
 const n=v=>Math.round(v*100)/100
 return now=>{
  start||=now;const t=(now-start)/1000,g=scene()
  const R=Math.hypot(W,H)*1.5*S(t/.95)
  if(R>1){const r=g.createRadialGradient(...origin,R*.68,...origin,R+1);r.addColorStop(0,PAPER);r.addColorStop(1,PAPER+'00');g.fillStyle=r;g.fillRect(0,0,W,H)}
  const fish=school(),red=fish.find(f=>f.red);for(const f of fish)put(g,o_path,f)
  if(t<1)return
  // 次のページが開くまで泳ぎ続け、最後の位置を渡す
  hand({mode:2,lamp:red?[red.x,red.y]:[W/2,H/2],fish:fish.map(f=>[n(f.x),n(f.y),n(f.d),n(f.len),f.red?1:0])})
  if(!sent){sent=true;done()}
 }
}

// 3. 「常設展」の前の赤い点がふくらみ、群れを吸い込みながら画面を満たす。赤が灯りに縮む
function dot({scene,school,W,H,point,done}){
 const [x,y]=point,full=Math.hypot(Math.max(x,W-x),Math.max(y,H-y))+12
 let start=0,sent=false
 return now=>{
  start||=now;const t=(now-start)/1000,g=scene(),u=Math.max(0,Math.min(1,(t-.16)/.94))
  const R=t<.16?3.5*(1-.45*Math.sin(t/.16*Math.PI)):3.5+(full-3.5)*u*u*u*(1.6-.6*u)
  if(!sent)for(const f of school()){
   const dx=f.x-x,dy=f.y-y,r=Math.hypot(dx,dy),k=S((t-.05-r/full*.25)/.85),a=Math.atan2(dy,dx)+k*k*1.5,q=r*(1-k*k)
   const nx=x+Math.cos(a)*q,ny=y+Math.sin(a)*q,to=a+Math.PI-.7;f.d+=Math.atan2(Math.sin(to-f.d),Math.cos(to-f.d))*S(k*5)
   f.x=nx;f.y=ny;put(g,o_path,f)
  }
  g.fillStyle=RED;g.beginPath();g.arc(x,y,R,0,7);g.fill()
  if(u===1&&!sent){sent=true;hand({mode:3,fish:[]});done()}
 }
}
let o_path;export const use=path=>{o_path=path}
