const assert=require('node:assert/strict')
const {configure,dark,adj,count,cycles,steps,swap,tour,goal}=require('./dist/model.js')
for(const n of [2,3]){
 configure(n)
 let a=goal.slice(),N=0,M=0
 const parity=b=>(count(b)+Number(dark(b.indexOf(b.length-1))))%2
 function visit(i){
  if(i<a.length){
   for(let j=i;j<a.length;j++){
    ;[a[i],a[j]]=[a[j],a[i]]
    visit(i+1)
    ;[a[i],a[j]]=[a[j],a[i]]
   }
   return
  }
  N++
  const z=a.indexOf(a.length-1),p=parity(a)
  let inv=0
  for(let j=0;j<a.length;j++)for(let k=0;k<j;k++)if(a[k]>a[j]&&k!==z)inv++
  assert.equal(p^parity(goal),(inv+(n===2&&z<2?1:0))%2)
  assert.equal(cycles(a).flat().length,a.length)
  for(let j=0;j<a.length;j++)if(adj(z,j)){
   const b=swap(a,z,j)
   assert.equal(parity(b),p)
   assert.equal(Math.abs(count(a)-count(b)),1)
   M++
  }
 }
 visit(0)
 for(const z of goal){
  let board=swap(goal,z,goal.length-1),k=z
  const path=[board]
  for(const j of tour(z,4)){
   assert(adj(k,j))
   board=swap(board,k,j);path.push(board);k=j
  }
  assert.equal(k,z);assert.deepEqual(steps(path),{black:2,white:2,total:4})
  path.push(swap(board,board.indexOf(0),board.indexOf(1)))
  assert.equal(steps(path).total,4)
 }
 console.log({n,N,M})
}
