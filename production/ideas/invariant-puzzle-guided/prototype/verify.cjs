const assert=require('node:assert/strict')
const {start,goal,adj,swap,count,motion,rope,tour}=require('./dist/model.js')
let moves=0,reachable=new Set(),pending=[start],checked=0,min=Infinity
while(pending.length){
 const a=pending.pop(),j=a.indexOf(3)
 if(reachable.has(a.join()))continue
 reachable.add(a.join())
 assert.equal(count(a)%2,[0,3].includes(j)?1:0)
 for(let i=0;i<4;i++)if(adj(i,j)){
  const b=swap(a,i,j);pending.push(b)
  assert.equal(Math.abs(count(a)-count(b)),1)
  moves++
  for(let k=0;k<=100;k++){
   const cs=motion(a,i,j,k/100)
   for(let c of cs){
    const pts=rope(c)
    assert.deepEqual(pts[0],c.home)
    if(k===0||k===100){
     const index=(k===0?a:b).indexOf(c.v)
     assert(Math.hypot(c.end[0]-cs[index].home[0],c.end[1]-cs[index].home[1])<1e-6)
    }
    for(const [x,y] of pts){
     min=Math.min(min,x,y,460-x,460-y)
     if(k===0||k===100)for(const other of cs)if(other!==c&&Math.hypot(x-c.home[0],y-c.home[1])>32)assert(Math.hypot(x-other.end[0],y-other.end[1])>30)
    }
    checked++
   }
  }
 }
}
assert.equal(reachable.size,12);assert.equal(moves,24);assert(min>10)
for(const a of [goal,swap(goal,2,3)]){
 const begin=motion(a,2,3,0,0)
 for(let k=0;k<=100;k++){
  let now=motion(a,2,3,0,k/100)
  for(let v of [2,3])rope(now[v]).forEach(([x,y],l)=>{let [X,Y]=rope(begin[v])[l];assert(Math.abs(x-X)+Math.abs(y-Y-108*k/100)<1e-6)})
 }
}
for(let i=0;i<4;i++)for(let n of [2,4,6]){
 let p=i,r=tour(i,n);assert.equal(r.length,n)
 for(let q of r){assert(adj(p,q));p=q}
 assert.equal(p,i)
}
console.log({moves,checked,min})
// Check both sides of the parity obstruction, including the introductory board.
let boards=0,edges=0
function visit(a,rest){
 if(rest.length){for(const v of rest)visit([...a,v],rest.filter(x=>x!==v));return}
 boards++
 const j=a.indexOf(3)
 for(const i of goal)if(adj(i,j)){
  const b=swap(a,i,j)
  assert.equal(Math.abs(count(a)-count(b)),1)
  const end=motion(a,i,j,1),next=motion(b,j,i,0)
  for(const v of goal){
   const xs=rope(end[v]),ys=rope(next[v])
   xs.forEach(([x,y],k)=>{
    assert(Math.hypot(x-ys[k][0],y-ys[k][1])<1e-6)
    assert(Math.min(x,y,460-x,460-y)>10)
   })
  }
  edges++
 }
}
visit([],goal)
assert.equal(boards,24);assert.equal(edges,48)
console.log({boards,edges})
const {steps}=require('./dist/model.js')
let states=0
function walk(path){
 const {black,white,total}=steps(path),a=path.at(-1),j=a.indexOf(3)
 states++
 assert.equal(black+white,path.length-1)
 assert.equal(black-white,total%2)
 assert.equal(count(a)%2,1-total%2)
 if(total===10)return
 for(const i of goal)if(adj(i,j)){
  const b=swap(a,i,j)
  for(const t of [.15,.3,.5,.7,.85]){
   const m=motion(a,i,j,t,1,true)[a[i]]
   const axis=i%2===j%2?0:1
   assert.equal(m.end[axis],i%2===j%2?122+216*(i%2):122+216*(i>>1))
  }
  walk([...path,b])
 }
}
walk([start]);console.log({states})
