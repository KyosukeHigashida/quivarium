// 入口から常設展へ。魚の群れが「常設展」の字に泳ぎ集まり、赤い一匹が灯りになる場所へ着く。
// 最後の絵の魚と字の位置を sessionStorage で渡し、arrive.js と wall.js が同じ絵から続ける。
const SERIF='"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif',PAPER='#f8f6f0',WORD=[...'常設展'],LINE=1.22
const clamp=x=>Math.max(0,Math.min(1,x)),S=x=>{x=clamp(x);return x*x*(3-2*x)},still=matchMedia('(prefers-reduced-motion:reduce)')
const at=name=>new URL(name,import.meta.url).href
// 壁の部品を先に読んでおく。影を描けない端末では何もしない
const capable=(()=>{try{const gl=document.createElement('canvas').getContext('webgl2');gl?.getExtension('WEBGL_lose_context')?.loseContext();return !!gl}catch{return false}})()
let face='';
if(capable){
 new FontFace('Shippori Mincho Wall',`url("${at('shippori-mincho.woff2')}")`,{weight:'500'}).load().then(f=>{document.fonts.add(f);face='"Shippori Mincho Wall",'}).catch(()=>{})
 for(const url of ['wall.js','figures.js','wall.css','arrive.js','../../permanent.html'].map(at))fetch(url).catch(()=>{})
}
export const ready=()=>capable&&!still.matches

// 字の線の上に n 匹ぶんの居場所を、なるべく均等に取る。向きはその場の線の向き
function places(n,x0,y0,size){
 const k=72/size,w=90,h=Math.round(72*LINE*3),a=document.createElement('canvas'),c=a.getContext('2d',{willReadFrequently:true})
 a.width=w;a.height=h;c.font=`500 72px ${face}${SERIF}`;c.textAlign='center';c.textBaseline='middle'
 WORD.forEach((s,i)=>c.fillText(s,w/2,72*LINE*(i+.5)))
 const d=c.getImageData(0,0,w,h).data,on=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&d[(y*w+x)*4+3]>110,dots=[]
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(on(x,y))dots.push({x,y,far:1e9})
 const out=[];let next=dots[0]
 while(next&&out.length<n){
  out.push(next);let best=null
  for(const p of dots){const q=(p.x-next.x)**2+(p.y-next.y)**2;if(q<p.far)p.far=q;if(!best||p.far>best.far)best=p}
  next=best
 }
 return out.map(({x,y})=>{
  let m=0,X=0,Y=0,xx=0,yy=0,xy=0
  for(let j=-6;j<=6;j++)for(let i=-6;i<=6;i++)if(i*i+j*j<37&&on(x+i,y+j)){m++;X+=i;Y+=j;xx+=i*i;yy+=j*j;xy+=i*j}
  xx-=X*X/m;yy-=Y*Y/m;xy-=X*Y/m
  return {x:x0+(x-w/2)/k,y:y0+(y-h/2)/k,d:.5*Math.atan2(2*xy,xx-yy)}
 })
}

// fish: 画面の px での {x,y,d,len,red}。origin: 押した場所。戻り値を毎フレーム呼ぶ
export function depart({g,paper,path,W,H,D,fish,origin,done}){
 const size=Math.min(W*.36,H*.235),cx=W/2,cy=H*(H>W?.44:.46),lamp=[cx,cy+size*(LINE*1.5+.24)]
 const school=fish.filter(f=>!f.red),spots=places(school.length,cx,cy,size),free=new Set(spots)
 // 上の魚は上の字へ。川の順を保ったまま、近い居場所へ向かう
 const paths=school.sort((a,b)=>a.y-b.y).map((f,i)=>{
  const row=(i/school.length-.5)*size*LINE*3+cy;let to=null,best=1e9
  for(const s of free){const q=Math.hypot(s.x-f.x,(s.y-f.y)*.5)+Math.abs(s.y-row)*2;if(q<best){best=q;to=s}}
  free.delete(to);return course(f,to??{x:cx,y:cy,d:0},.10+.42*((i*.618)%1),size*.125*Math.min(1.15,Math.sqrt(260/school.length))*(.85+.3*((i*.377)%1)))
 })
 const red=fish.find(f=>f.red);if(red)paths.push(course(red,{x:lamp[0],y:lamp[1],d:-Math.PI/2},.35,size*.13))
 let start=0,sent=false
 return now=>{
  start||=now;const t=(now-start)/1000
  g.setTransform(1,0,0,1,0,0);g.drawImage(paper,0,0);g.setTransform(D,0,0,D,0,0)
  // 押した場所から、砂の線がならされて白い紙になる
  const R=Math.hypot(W,H)*1.5*S(t/1.5)
  if(R>1){const r=g.createRadialGradient(...origin,R*.68,...origin,R+1);r.addColorStop(0,PAPER);r.addColorStop(1,PAPER+'00');g.fillStyle=r;g.fillRect(0,0,W,H)}
  const ink=S((t-1.45)/.45)
  if(ink>0)word(g,cx,cy,size,ink)
  const now2=paths.map(f=>f(t));for(const f of now2)draw(g,path,f)
  if(t>1.95&&!sent){
   sent=true;const n=v=>Math.round(v*100)/100
   try{sessionStorage.setItem('permanent-arrival',JSON.stringify({at:Date.now(),x:cx,y:cy,size,lamp,fish:now2.map(f=>[n(f.x),n(f.y),n(f.d),n(f.len),f.red?1:0])}))}catch{}
   done()
  }
 }
}
// 今の向きから泳ぎ出し、着く先の線の向きで止まる曲線
function course(f,to,wait,len){
 const far=Math.hypot(to.x-f.x,to.y-f.y),pull=Math.min(far*1.3,420)+20
 const turn=Math.cos(to.d-Math.atan2(to.y-f.y,to.x-f.x))<0?Math.PI:0,end=to.d+turn
 const a=[Math.cos(f.d)*pull,Math.sin(f.d)*pull],b=[Math.cos(end)*pull*.8,Math.sin(end)*pull*.8]
 return t=>{
  const u=S((t-wait)/1.3)*.9+.1*clamp((t-wait)/1.3),v=1-u
  const p=(s,e,m,n)=>(1+2*u)*v*v*s+u*v*v*m+u*u*(3-2*u)*e-u*u*v*n
  const q=(s,e,m,n)=>6*u*v*(e-s)+v*(1-3*u)*m+u*(3*u-2)*n
  return {x:p(f.x,to.x,a[0],b[0]),y:p(f.y,to.y,a[1],b[1]),d:Math.atan2(q(f.y,to.y,a[1],b[1]),q(f.x,to.x,a[0],b[0])),len:f.len+(len-f.len)*u,red:f.red}
 }
}
function word(g,x,y,size,ink){
 g.save();g.globalAlpha=ink;g.fillStyle='#3d3c3a';g.font=`500 ${size}px ${face}${SERIF}`;g.textAlign='center';g.textBaseline='middle'
 WORD.forEach((s,i)=>g.fillText(s,x,y+size*LINE*(i-1)));g.restore()
}
function draw(g,path,f){g.save();g.translate(f.x,f.y);g.rotate(f.d);g.scale(f.len,f.len);g.fillStyle=f.red?'#d64019':'#1a211f';g.fill(path);g.restore()}
