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
