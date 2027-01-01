'use strict'
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
function choose(n,k){
  if(k<0||k>n)return 0
  let ans=1
  for(let i=1;i<=Math.min(k,n-k);i++) ans=ans*(n+1-i)/i
  return ans
}
function distribution(n){
  // From the centre out, avoiding overflow at n=1024.
  const p=Array(n+1).fill(0), m=n/2
  p[m]=1
  for(let i=m;i>0;i--)p[n-i+1]=p[i-1]=p[i]*i/(n-i+1)
  const sum=p.reduce((a,b)=>a+b,0)
  return p.map(x=>x/sum)
}
function route(bits){
  let k=0
  return [0,...bits.map(b=>k+=b)]
}
function toss(n=10,rng=Math.random){return Array.from({length:n},()=>Number(rng()<.5))}
function toBin(k){
  const bits=Array.from({length:10},(_,i)=>Number(i<k))
  for(let i=9;i>0;i--){let j=Math.floor(Math.random()*(i+1));[bits[i],bits[j]]=[bits[j],bits[i]]}
  return bits
}
function edges(k){
  const list=[]
  for(let r=0;r<10;r++)for(let j=0;j<=r;j++)for(let b=0;b<2;b++){
    const weight=choose(r,j)*choose(9-r,k-j-b)
    if(weight)list.push([r,j,b,weight/choose(10,k)])
  }
  return list
}
const phi=(x,m=0,s=1)=>Math.exp(-.5*((x-m)/s)**2)/s/Math.sqrt(2*Math.PI)
function normalized(a){const sum=a.reduce((a,b)=>a+b,0)||1;return a.map(x=>x*1024/sum)}
if(typeof module!=='undefined')module.exports={choose,distribution,route,edges,normalized,toBin,toss,phi}

// 32 independent choices per trial. Geometry and histogram read the same path.
const ROWS=32, BINS=ROWS+1, LIMIT=10000
const law32=distribution(ROWS)
const timeAt=n=>n===0?0:2.4+3.45*Math.log1p((n-1)/1.45)
const flight=n=>.208+2.192/Math.pow(n,.6)
const startAt=n=>timeAt(n)-flight(n)
function reached(time,when=timeAt){
 let a=0,b=LIMIT+1
 while(a+1<b){
  const i=(a+b)>>1
  if(when(i)<=time)a=i
  else b=i
 }
 return a
}
function path32(rng=Math.random){
 const a=new Uint8Array(BINS)
 for(let i=1;i<=ROWS;i++)a[i]=a[i-1]+Number(rng()<.5)
 return a
}
function pathTo(k,rng=Math.random){
 const a=new Uint8Array(BINS)
 for(let i=1;i<=ROWS;i++)a[i]=a[i-1]+Number(rng()<(k-a[i-1])/(BINS-i))
 return a
}
// Running the clock backwards withdraws exactly the paths added going forward.
// Seeking ahead samples each missing path once, never by fitting a target curve.
class Trial {
 constructor(rng=Math.random){
  this.rng=rng
  this.paths=[null]
  this.counts=new Uint16Array(BINS)
  this.n=0
  this.seen=0
  this.time=0
 }
 setCount(n){
  while(this.n<n)this.counts[this.paths[++this.n][ROWS]]++
  while(this.n>n)this.counts[this.paths[this.n--][ROWS]]--
 }
 seek(time){
  this.time=clamp(time,0,timeAt(LIMIT))
  const launched=reached(this.time,startAt)
  while(this.paths.length<=launched)this.paths.push(path32(this.rng))
  this.setCount(reached(this.time))
  this.seen=Math.max(this.seen,this.n)
 }
}
if(typeof module!=='undefined')Object.assign(module.exports,{ROWS,BINS,LIMIT,law32,Trial,path32,pathTo,reached,timeAt,startAt,flight})

// Integrate the standard normal density on short intervals with Simpson's rule.
// Beyond 9 standard deviations the omitted mass is below 3e-19 per tail.
function intervalMass(a,b,m=0,s=1){
 const l=clamp((Math.min(a,b)-m)/s,-9,9),r=clamp((Math.max(a,b)-m)/s,-9,9)
 const n=2*Math.ceil((r-l)*20+1),h=(r-l)/n
 let v=phi(l)+phi(r)
 for(let i=1;i<n;i++)v+=(i%2?4:2)*phi(l+h*i)
 return clamp(v*h/3,0,1)
}
if(typeof module!=='undefined')module.exports.intervalMass=intervalMass
