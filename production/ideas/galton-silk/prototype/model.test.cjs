const assert=require('node:assert/strict')
const {choose,distribution,route,edges,normalized,toBin,phi}=require('./dist/model.js')
let bins=Array(11).fill(0)
for(let i=0;i<1024;i++){
 const bits=Array.from({length:10},(_,j)=>(i>>j)&1)
 const k=route(bits)[10]
 bins[k]++
 assert.equal(route(bits.reverse())[10],k)
 bits[0]^=1
 assert.equal(Math.abs(route(bits)[10]-k),1)
}
assert.deepEqual(bins,[1,10,45,120,210,252,210,120,45,10,1])
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10)
bins.forEach((v,k)=>{
 assert.equal(v,choose(10,k))
 assert.equal(route(toBin(k))[10],k)
 for(let r=0;r<10;r++)near(edges(k).filter(x=>x[0]===r).reduce((a,x)=>a+x[3],0),1)
})
near(normalized([2,4,4]).reduce((a,b)=>a+b),1024)
for(const n of [4,8,10,16,32,64,128,256,512,1024]){
 const law=distribution(n)
 near(law.reduce((a,b)=>a+b),1)
 for(let m of [-2,0,2])for(let s of [.6,1,1.65]){
  const loc=k=>m+s*(2*k-n)/Math.sqrt(n)
  const width=2*s/Math.sqrt(n)
  law.forEach((p,k)=>{
   const density=p/(2*(s/Math.sqrt(n)))
   near(density*width,p)
   if(n===10)near(density*width,bins[k]/1024)
  })
  near(law.reduce((a,p,k)=>a+p*loc(k),0),m)
  near(law.reduce((a,p,k)=>a+p*(loc(k)-m)**2,0),s*s)
 }
 if(n===1024)assert.ok(Math.abs(law[n/2]*16-phi(0))<.0001)
}
console.log('PASS: 1024 paths, 11 bins, network weights, 10 depths, location / scale')

const {ROWS,BINS,LIMIT,law32,Trial,path32,pathTo,reached,startAt,timeAt,flight}=require('./dist/model.js')
for(let k=0;k<BINS;k++){
 near(law32[k],choose(32,k)/2**32)
 assert.equal(pathTo(k)[32],k)
}
for(let i=1;i<=LIMIT;i++){
 assert.equal(reached(timeAt(i)),i)
 assert.equal(reached(timeAt(i)-1e-6),i-1)
 assert.equal(reached(startAt(i),startAt),i)
 near(startAt(i)+flight(i),timeAt(i))
}
assert.ok(startAt(2)>timeAt(1))
assert.ok(timeAt(20)>11&&timeAt(20)<12)
let seed=475,calls=0
const run=new Trial(()=>{calls++;seed=seed*48271%2147483647;return seed/2147483647})
run.seek(timeAt(LIMIT))
assert.equal(calls,32*LIMIT)
const final=Array.from(run.counts)
for(let n of [1,10,20,100,9999,17,0,412,10000]){
 run.seek(timeAt(n))
 const oracle=Array(33).fill(0)
 for(const path of run.paths.slice(1,n+1)){
  for(let j=1;j<=32;j++)assert.ok([0,1].includes(path[j]-path[j-1]))
  oracle[path[32]]++
 }
 assert.deepEqual(Array.from(run.counts),oracle)
}
assert.equal(calls,32*LIMIT)
assert.deepEqual(Array.from(run.counts),final)
for(const q of [0,1]){
 const extreme=new Trial(()=>q?0:.99)
 extreme.seek(timeAt(20));assert.equal(extreme.counts[q*32],20)
}
console.log('PASS: 32 rows, all 10k landing times, path replay, extreme samples retained')
const {intervalMass}=require('./dist/model.js')
for(const [l,r,m,s,p] of [[-1,1,0,1,.682689492137],[1,-1,0,1,.682689492137],[.8,3.2,2,.6,.9544997361],[-20,0,0,1,.5],[0,0,2,.6,0],[-7,7,0,.6,1]]){
 assert.ok(Math.abs(intervalMass(l,r,m,s)-p)<1e-8)
}
for(let n=1;n<=10;n++)for(let k=0;k<=n;k++)assert.equal(choose(n,k),choose(n-1,k-1)+choose(n-1,k))
console.log('PASS: interval probabilities and every Pascal sum')
const {pairFrame}=require('./dist/align.js')
for(const [w,h] of [[339,387],[669,576],[290,225]]){
 for(let step=0;step<=300;step++){
  const t=step/100, [a,b]=[4,16].map(n=>pairFrame(n,t,w,h))
  if(t===0)assert.equal(a.pitch,b.pitch)
  if(t>=1)assert.equal(a.x,b.x)
  if(t>=2)assert.ok(Math.abs(a.unit-b.unit)<1e-8)
  if(t===3)assert.equal(a.floor,b.floor)
  for(const [n,f] of [[4,a],[16,b]]){
   const area=distribution(n).reduce((sum,p)=>sum+f.pitch*p*f.area/f.pitch,0)
   assert.ok(Math.abs(area-a.area)<1e-7)
   assert.ok(f.floor-distribution(n)[n/2]*f.area/f.pitch>0)
   assert.ok(f.x-(n+1)*f.pitch/2>=0&&f.x+(n+1)*f.pitch/2<=w)
  }
 }
}
console.log('PASS: common count scale, aligned centres, spread, area and bounds across 301 frames')
