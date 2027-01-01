// ハノイの塔 (円盤4枚・棒3本) の81通りの並べ方と、その影。
// 並べ方 s=[小..大] の各成分は棒の番号 0,1,2。壁の影 T は s の一次式、奥行きの係数 u も s の一次式。
// 原形の点 P = L0 + (T-L0)/u は、3^4 個の頂点をもつ8次元の形 (三角形4つの積) の中心投影になる。
(function(root){
const N=4,tau=Math.PI*2
const states=[]
for(let n=0;n<3**N;n++)states.push(Array.from({length:N},(_,j)=>Math.floor(n/3**j)%3))
const index=s=>s.reduce((a,p,j)=>a+p*3**j,0)
function moves(s){
 const out=[]
 for(let a=0;a<3;a++){
  const d=s.indexOf(a);if(d<0)continue
  for(let b=0;b<3;b++){
   if(b===a)continue
   const top=s.indexOf(b)
   if(top<0||top>d){const r=[...s];r[d]=b;out.push({to:index(r),disk:d})}
  }
 }
 return out
}
const next=states.map(moves)
const edges=next.flatMap((list,i)=>list.filter(m=>i<m.to).map(m=>({a:i,b:m.to,disk:m.disk})))
const corner=[[-1,-1/Math.sqrt(3)],[0,2/Math.sqrt(3)],[1,-1/Math.sqrt(3)]]
// 壁の図。中心 0、底辺の半分の長さ 1。
const figure=states.map(s=>[0,1].map(k=>s.reduce((a,p,j)=>a+2**j*corner[p][k]/15,0)))
// 円盤ごとの奥行きの付き方。turn をゆっくり変えても影は変わらない。
const reach=[.22,.27,.32,.34],mean=2.4,turn0=[.4,2.1,4.4,1.1],pace=[.21,-.16,.12,-.085]
function depth(t){
 const w=reach.map((r,j)=>[0,1,2].map(p=>r*Math.cos(turn0[j]+pace[j]*t+p*tau/3)))
 return states.map(s=>s.reduce((a,p,j)=>a+w[j][p],mean))
}
// home: 影が結ぶ灯りの位置 [x,y,z]。target: 壁の点 [x,y]。
const lift=(home,target,u)=>[home[0]+(target[0]-home[0])/u,home[1]+(target[1]-home[1])/u,home[2]*(1-1/u)]
// 灯り lamp から点 P を通る光が壁 z=0 に届く場所。
function cast(lamp,P){const k=lamp[2]/(lamp[2]-P[2]);return [lamp[0]+(P[0]-lamp[0])*k,lamp[1]+(P[1]-lamp[1])*k]}
function route(from,to){
 const back=new Map([[to,-1]]),queue=[to]
 for(const q of queue){if(q===from)break;for(const m of next[q])if(!back.has(m.to)){back.set(m.to,q);queue.push(m.to)}}
 const path=[];for(let q=from;q!==-1;q=back.get(q))path.push(q)
 return path
}
const api={N,states,index,next,edges,figure,depth,lift,cast,route,mean}
if(typeof module!=='undefined')module.exports=api;else root.Model=api
})(globalThis)
