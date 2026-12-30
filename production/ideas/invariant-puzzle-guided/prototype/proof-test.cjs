const assert=require('node:assert/strict'),S=require('./dist/solve.js')
for(const x of S.targets){
 const d=S.demo(x),end=d.board
 for(const k of S.goal)assert.equal(end[k],k===x?5:k===5?7:k===7?x:k)
 for(const y of S.targets){
  const a=S.plan(end,y).board
  assert.equal(a[y],y)
  for(const j of S.targets)if(end[j]===j)assert.equal(a[j],j)
 }
}
let ok=0,bad=0,max=0
const a=S.goal.slice()
function check(k){
 if(k===9){
  const s=S.plan(a),end=s.board,good=S.sign(a)===1
  for(let j=0;j<9;j++)assert.equal(end[j],!good&&[5,7].includes(j)?12-j:j)
  if(good)ok++;else bad++
  max=Math.max(max,s.states.length-1)
  return
 }
 for(let j=k;j<9;j++){
  ;[a[j],a[k]]=[a[k],a[j]];check(k+1);[a[j],a[k]]=[a[k],a[j]]
 }
}
check(0);assert.equal(ok,181440);assert.equal(bad,ok)
console.log({ok,bad,max})
for(const x of S.targets){
 const left=S.demo(x,true),right=S.demo(x)
 assert.deepEqual(left.states[0],right.states[0])
 assert.notDeepEqual(left.board,right.board)
 for(const i of S.goal)assert.equal(left.board[right.board[i]],i)
}
