'use strict'
// Paths list positions of the vacancy, including its initial square.
const Solve=(()=>{
 const goal=[0,1,2,3,4,5,6,7,8],targets=[0,1,2,3,4,6],p=7,q=5
 const prep=['965214569652369','9652369','9632569','9854789','9',null,'9874589']
 const read=s=>Array.from(s,x=>Number(x)-1)
 const turn=read('98569')
 function loop(x){
  const path=read(prep[x])
  return [...path,...turn.slice(1),...path.slice().reverse().slice(1)]
 }
 function sign(a){
  const z=a.indexOf(8),seen=new Set()
  let n=0
  for(const i of goal)if(!seen.has(i)){
   n++;let j=i
   while(!seen.has(j)){seen.add(j);j=a[j]}
  }
  return (n+z)%2===1?1:-1
 }
 function build(input){
  let a=input.slice(),z=a.indexOf(8)
  const states=[a],parts=[]
  function add(path,name,x=-1){
   if(z!==path[0])throw Error('disconnected path')
   if(path.length<2)return
   const from=states.length-1
   for(const i of path.slice(1)){
    if(Math.abs(i%3-z%3)+Math.abs(Math.floor(i/3)-Math.floor(z/3))!==1)throw Error('not adjacent')
    a=a.slice();a[z]=a[i];a[i]=8;z=i;states.push(a)
   }
   parts.push({name,from,to:states.length-1,x})
  }
  function home(){
   const path=[z];let k=z
   while(k!==8){k+=k%3===2?3:1;path.push(k)}
   add(path,'空きを右下へ')
  }
  function place(x){
   if(a[x]===x)return
   const at=a.indexOf(x)
   if(at!==p&&at!==q)add(loop(at),'駒 '+(x+1)+' を取り出す',x)
   const path=loop(x)
   add(a[p]===x?path.reverse():path,'駒 '+(x+1)+' を戻す',x)
  }
  return {states,parts,add,home,place,get board(){return a}}
 }
 function plan(input,x=null){
  const s=build(input);s.home()
  for(const k of x===null?targets:[x])s.place(k)
  return s
 }
 function demo(x,reverse=false){
  const s=build(goal),path=read(prep[x])
  s.add(path,'中央へ運ぶ')
  s.add(reverse?turn.slice().reverse():turn,'右下を一周')
  s.add(path.reverse(),'来た道を戻る')
  return s
 }
 const seed=build(goal)
 for(const k of [1,3,4])seed.add(loop(k),'')
 return {goal,targets,p,q,sign,plan,demo,loop,seed:seed.board}
})()
if(typeof module!=='undefined')module.exports=Solve
