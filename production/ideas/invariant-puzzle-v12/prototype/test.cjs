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
