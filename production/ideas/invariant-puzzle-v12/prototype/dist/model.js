'use strict'
// 盤 a[席] = 駒。いちばん大きい番号が空き。席も駒も 0 から数える。
const Model=(()=>{
 const goal=n=>Array.from({length:n},(_,i)=>i)
 const swap=(a,i,j)=>{const b=a.slice();[b[i],b[j]]=[a[j],a[i]];return b}
 const near=(w,i,j)=>Math.abs(i%w-j%w)+Math.abs(Math.floor(i/w)-Math.floor(j/w))===1
 const hole=a=>a.indexOf(a.length-1)
 const neighbours=(w,a)=>a.map((_,i)=>i).filter(i=>near(w,i,hole(a)))
 const solved=a=>a.every((v,i)=>v===i)
 function loops(a){
  const seen=new Set(),out=[]
  for(let i=0;i<a.length;i++)if(!seen.has(i)){const c=[];let k=i;while(!seen.has(k)){seen.add(k);c.push(k);k=a[k]}out.push(c)}
  return out
 }
 // 二枚の札。どちらも、完成した盤のとき表(true)。
 const shade=(w,i,n)=>(i%w+Math.floor(i/w)+(n-1)%w+Math.floor((n-1)/w))%2 // 右下を白(0)とする
 const cards=(w,a)=>({loops:(a.length-loops(a).length)%2===0,hole:shade(w,hole(a),a.length)===0})
 const solvable=(w,a)=>{const c=cards(w,a);return c.loops===c.hole}

 // 九マスまでの盤は、完成形と「最後の二枚が逆」の盤からの手数を全部調べておく。
 const tables={}
 function rank(a){
  let r=0
  for(let i=0;i<a.length;i++){let c=0;for(let j=i+1;j<a.length;j++)if(a[j]<a[i])c++;r=r*(a.length-i)+c}
  return r
 }
 function table(w,h){
  const key=w+'x'+h,n=w*h
  if(tables[key])return tables[key]
  if(n>9)return null
  let f=1;for(let i=2;i<=n;i++)f*=i
  const d=new Uint8Array(f).fill(255)
  let list=[goal(n),swap(goal(n),n-3,n-2)]
  for(const a of list)d[rank(a)]=0
  for(let k=1;list.length;k++){
   const next=[]
   for(const a of list){
    const z=hole(a)
    for(const i of [z-1,z+1,z-w,z+w])if(i>=0&&i<n&&near(w,i,z)){const b=swap(a,i,z),r=rank(b);if(d[r]===255){d[r]=k;next.push(b)}}
   }
   list=next
  }
  return tables[key]=d
 }
 const distance=(w,h,a)=>table(w,h)[rank(a)]
 // 次にすべらせる駒の席。着いていれば -1
 function best(w,h,a){
  const k=distance(w,h,a);if(!k)return -1
  return neighbours(w,a).find(i=>distance(w,h,swap(a,i,hole(a)))===k-1)
 }
 // 完成形からすべらせて作るので、必ずそろう。path は戻り道。
 function mix(w,h,moves,random=Math.random){
  let a=goal(w*h),last=-1;const path=[]
  for(let k=0;k<moves;k++){
   const z=hole(a),c=neighbours(w,a).filter(i=>i!==last),i=c[Math.floor(random()*c.length)]
   a=swap(a,i,z);path.push(z);last=z
  }
  return {board:a,path}
 }
 // Relabel two pieces so the requested destination reads as the identity.
 function remaining(a,x,y){
  if(![x,y].every(v=>Number.isInteger(v)&&v>=0&&v<8)||x===y||solvable(3,a))throw Error('invalid pair')
  let b=a.map(v=>v===x?y:v===y?x:v)
  const path=[]
  while(!solved(b)){
   const i=best(3,3,b)
   path.push(i);b=swap(b,i,hole(b))
  }
  return path
 }
 return {remaining,goal,swap,near,hole,neighbours,solved,loops,shade,cards,solvable,table,distance,best,mix}
})()
if(typeof module!=='undefined')module.exports=Model
