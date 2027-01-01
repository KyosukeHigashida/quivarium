const M=require('./model.js'),assert=require('node:assert/strict')
assert.equal(M.states.length,81);assert.equal(M.edges.length,120)
const home=[-3.1,-.9,3.6],T=M.figure.map(([x,y])=>[1.2+1.5*x,1.5*y])
const near=(a,b,e=1e-9)=>a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<e,a+' / '+b))
let spread=0
for(const t of [0,7,50,400]){
 const u=M.depth(t),P=T.map((q,i)=>M.lift(home,q,u[i]))
 // 灯りが home にあれば、原形がどう変わっても影は同じ
 P.forEach((p,i)=>{near(M.cast(home,p),T[i]);assert.ok(p[2]>0&&p[2]<home[2])})
 // 灯りをずらした影のずれは 1-u 倍。針金の中点の影も針金の影の上にある
 const d=[.7,-.4],lamp=[home[0]+d[0],home[1]+d[1],home[2]]
 P.forEach((p,i)=>near(M.cast(lamp,p),T[i].map((v,k)=>v+d[k]*(1-u[i]))))
 for(const e of M.edges){
  const a=M.cast(lamp,P[e.a]),b=M.cast(lamp,P[e.b]),m=M.cast(lamp,P[e.a].map((v,k)=>(v+P[e.b][k])/2))
  assert.ok(Math.abs((b[0]-a[0])*(m[1]-a[1])-(b[1]-a[1])*(m[0]-a[0]))<1e-9)
 }
 spread=Math.max(spread,Math.max(...u)-Math.min(...u))
}
assert.ok(spread>.9)
// 81点はすべて別の場所に映る。一手の線の長さは円盤の大きさで決まる
assert.equal(new Set(M.figure.map(p=>p.map(v=>v.toFixed(6)).join())).size,81)
// 両端は15手、どの一手も規則どおり
const c=p=>M.index([p,p,p,p])
assert.equal(M.route(c(0),c(2)).length,16)
for(const e of M.edges){const a=M.states[e.a],b=M.states[e.b],j=e.disk
 assert.ok(a.every((p,i)=>i===j?p!==b[i]:p===b[i]));for(let i=0;i<j;i++)assert.ok(a[i]!==a[j]&&a[i]!==b[j])}
for(const e of M.edges){const a=M.figure[e.a],b=M.figure[e.b];assert.ok(Math.abs(Math.hypot(a[0]-b[0],a[1]-b[1])-2**e.disk*2/15)<1e-9)}
console.log("ok",spread)
