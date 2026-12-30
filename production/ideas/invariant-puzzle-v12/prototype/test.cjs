// 全配置で、札の判定と実際に到達できるかを照合する。
const assert=require('node:assert/strict'),M=require('./dist/model.js')
for(const [w,h] of [[2,2],[3,2],[3,3]]){
 const n=w*h,a=M.goal(n);let ok=0,bad=0,far=0;M.table(w,h)
 // 到達できる盤を完成形だけから調べる(判定とは独立)
 const reach=new Set([a.join()]);let q=[a]
 while(q.length){const next=[];for(const b of q)for(const i of M.neighbours(w,b)){const c=M.swap(b,i,M.hole(b)),k=c.join();if(!reach.has(k)){reach.add(k);next.push(c)}}q=next}
 const visit=(b,k)=>{
  if(k===n){
   const s=M.solvable(w,b);assert.equal(s,reach.has(b.join()));s?ok++:bad++
   const d=M.distance(w,h,b);assert(d<255);if(s)far=Math.max(far,d);if(d)assert(M.best(w,h,b)>=0)
   const c=M.cards(w,b),z=M.hole(b)
   for(const i of M.neighbours(w,b)){const e=M.cards(w,M.swap(b,i,z));assert(e.loops!==c.loops&&e.hole!==c.hole)}
   const t=[0,1].map(v=>b.indexOf(v)),e=M.cards(w,M.swap(b,...t));assert(e.loops!==c.loops&&e.hole===c.hole)
   return
  }
  for(let i=k;i<n;i++){const c=b.slice();[c[k],c[i]]=[c[i],c[k]];visit(c,k+1)}
 }
 visit(a,0);assert.equal(ok,bad);console.log(w+'x'+h,{ok,bad,far})
}
for(let i=0;i<200;i++){const {board,path}=M.mix(4,4,40);let b=board;for(const p of path.slice().reverse())b=M.swap(b,p,M.hole(b));assert(M.solved(b));assert(M.solvable(4,board))}
console.log('4x4 戻り道 200')
// Independent search in the odd component. Tile renaming is a graph
// isomorphism fixing the blank. Each of the 28 targets has the same radius.
const odd='012345768',d=new Map([[odd,0]]),q=[odd]
for(const s of q){
 const z=s.indexOf('8')
 for(let i=0;i<9;i++){
  if(Math.abs(i%3-z%3)+Math.abs((i/3|0)-(z/3|0))!==1)continue
  const a=[...s];[a[i],a[z]]=[a[z],a[i]]
  const k=a.join('')
  if(!d.has(k)){q.push(k);d.set(k,d.get(s)+1)}
 }
}
assert.equal(q.length,181440);assert.equal(d.get(q.at(-1)),31)
function travel(a,steps){
 for(const i of steps){
  const z=a.indexOf(8)
  assert.equal(Math.abs(i%3-z%3)+Math.abs((i/3|0)-(z/3|0)),1)
  a=a.slice();[a[i],a[z]]=[8,a[i]]
 }
 return a
}
const lengths=[]
for(let i=0;i<8;i++)for(let j=i+1;j<8;j++){
 const t=[0,1,2,3,4,5,6,7,8];[t[i],t[j]]=[j,i]
 const start=[...odd].map(Number),path=M.remaining(start,i,j)
 assert.deepEqual(travel(start,path),t)
 assert.equal(path.length,d.get(t.join('')))
 assert.equal(M.remaining(t,i,j).length,0)
 if(path.length)lengths.push(path.length)
 // map the farthest source by a relabeling sending the base target to t
 const far=[...q.at(-1)].map(x=>t[odd.indexOf(x)])
 const long=M.remaining(far,i,j);assert.equal(long.length,31);assert.deepEqual(travel(far,long),t)
}
assert.equal(lengths.length,27);assert.equal(Math.min(...lengths),8);assert.equal(Math.max(...lengths),26)
console.log('28 targets, radius 31, nonzero distances 8–26')
