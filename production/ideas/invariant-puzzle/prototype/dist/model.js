'use strict'
const ids=[0,1,2,3],goal=ids.slice(),start=[1,0,2,3],tile=['1','2','3','空'],pos=['左上','右上','左下','右下']
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x)),lerp=(a,b,u)=>a+(b-a)*u,adj=(i,j)=>[1,2].includes(i^j)
const swap=(a,i,j)=>{let b=a.slice();[b[i],b[j]]=[a[j],a[i]];return b}
function cycles(a){
 const seen=new Set(),result=[]
 for(let i of ids)if(!seen.has(i)){let c=[];while(!seen.has(i)){c.push(i);seen.add(i);i=a[i]}result.push(c)}
 return result
}
const count=a=>cycles(a).length
const P=(i,reveal=1)=>[122+(i%2)*216,122+(i>>1)*216-(i>=2?108*(1-reveal):0)]
function motion(a,i,j,t,reveal=1,sliding=false){
 if(a[i]===j&&a[j]===i)return motion(swap(a,i,j),i,j,1-t,reveal,sliding)
 const b=swap(a,i,j),u=ease((t-.15)/.7)
 return ids.map(v=>{
  const origin=a.indexOf(v),dest=b.indexOf(v),p=P(origin,reveal),q=P(dest,reveal),home=P(v,reveal)
  const moving=origin!==dest,dx=q[0]-p[0],dy=q[1]-p[1],bend=sliding?(v===3?68:0):41,lift=Math.sin(Math.PI*u)*bend
  let end=[p[0]+u*dx-lift*dy/216,p[1]+u*dy+lift*dx/216]
  const X=end[0]-home[0],Y=end[1]-home[1],d=Math.hypot(X,Y)
  const selfAngle=v===2?0:Math.PI,tilt=Math.atan(Math.PI*bend/216)
  let angle=d>1e-6?Math.atan2(Y,X):selfAngle
  if(moving&&d<1e-6){
   const out=origin===v,dir=Math.atan2(out?dy:-dy,out?dx:-dx)+(out?tilt:-tilt)
   angle=selfAngle+Math.atan2(Math.sin(dir-selfAngle),Math.cos(dir-selfAngle))*ease((out?t:1-t)/.15)
  }
  // Keep paired arcs generous. Leave extra separation at vertices of longer cycles.
  const long=board=>board[board[v]]!==v
  const narrow=lerp(+long(a),+long(b),u)
  return {v,home,end,angle,d,moving,narrow}
 })
}
// A single circular arc, including its full-circle limit when the two ends meet.
function rope({home,end,angle,d,narrow=0},steps=70,extra=0){
 const wide=Math.max(41,84-.35*d)-19*ease((d-216)/85)
 const h=extra+lerp(wide,Math.max(13,19-6*ease((d-216)/85)),narrow*ease(d/180)),r=h/2+d*d/(8*h),phi=2*Math.atan2(2*h,d)
 let cos=Math.cos(angle),sin=Math.sin(angle),pts=[home]
 for(let k=1;k<steps;k++){
  const f=(2*k/steps-1)*phi,x=d/2+r*Math.sin(f),y=h-r+r*Math.cos(f)
  pts.push([home[0]+x*cos-y*sin,home[1]+x*sin+y*cos])
 }
 pts.push(end);return pts
}
function tour(p,n){
 const order=[3,2,0,1],k=order.indexOf(p)
 const around=Array.from({length:4},(_,i)=>order[(k+i+1)%4])
 return n===2?[around[0],p]:n===4?around:[around[0],p,...around]
}
if(typeof module!=='undefined')module.exports={ids,goal,start,adj,swap,count,cycles,motion,rope,tour}

function steps(boards){
 let black=0,white=0
 for(let i=1;i<boards.length;i++){
  if([1,2].includes(boards[i].indexOf(3)))black++
  else white++
 }
 return {white,black,total:boards.length-1}
}
if(typeof module!=='undefined')module.exports.steps=steps
