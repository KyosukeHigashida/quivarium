import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {observeInteraction} from './interaction-quality.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
for(let [width,height] of [[375,740],[1366,768],[320,568],[844,390]]){
 let p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'})
 let errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto(new URL('dist/twelve.html',import.meta.url).href)
 const ev=f=>p.evaluate(f),button=s=>p.locator(s).tap({timeout:5000}),go=async()=>{let before=await ev(()=>step);await button("#next");assert.equal(await ev(()=>step),before+1)}
 const where=async(i=0)=>p.evaluate(i=>{let r=cv.getBoundingClientRect();return add([r.x,r.y],handle[i].q)},i)
 const drag=async(from,to,n=10)=>{await p.mouse.move(...from);await p.mouse.down();await p.mouse.move(...to,{steps:n});await p.mouse.up()}
 let ends=await ev(()=>{let P=panels[0],{x,y}=cv.getBoundingClientRect();return [[1,1],[-1,-1],[1,-1],[-1,1]].map(([u,v])=>add(add(P.o,[x,y]),[u*(P.w/2-2),v*(P.h/2-2)]))})
 const report=await observeInteraction(p,async()=>{for(let q of ends){await drag(await where(),q);let r=await where();assert(Math.hypot(q[0]-r[0],q[1]-r[1])<3)}})
 console.log(width,report.inputToRafMs,report.review)
 await go();await button('#alt');assert(await ev(()=>len(points[0])===0&&flags.includes('無限遠直線')))
 await button('#reset');await go();await button('#action');await go();await button('#action');await button('#alt')
 assert(await ev(()=>Math.abs(dot(join(...points),points[2])+join(...points)[2])<1e-8))
 await go();let a=await where(),b=await where(1)
 await drag(a.map((x,i)=>mixValue(x,b[i],.32)),a.map((x,i)=>mixValue(x,b[i],.96)),20)
 await drag(a,[a[0]+25,a[1]+20])
 assert(await ev(()=>{let l=join(...points);return marks.length>0&&[...marks.map(u=>lerp(points[0],points[1],u)),points[2]].every(q=>Math.abs(dot(l,q)+l[2])<1e-7)}))
 await go();await button('#action');assert.equal(await ev(()=>overlay),1);await go()
 await ev(()=>{move(0,[-1.2,0]);marks=[];move(0,[1.2,0]);draw()})
 assert.equal(await ev(()=>marks.length),2)
 await go()
 await ev(()=>{for(let i=0;i<120;i++)orbit(prevAngle+Math.PI/60);draw()})
 assert(await ev(()=>trace.every(Boolean)))
 await go();await button('#action');assert.equal(await ev(()=>ratio),1)
 await go();await button('#action');await button('#action');await button('#action');await go()
 for(let j=1;j<=3;j++){await button('#action');assert.equal(await ev(()=>reveal),j)}
 await go();await button('#action')
 assert(await ev(()=>step===12&&ratio===1))
 assert(await ev(()=>{for(let j=0;j<120;j++){
 let as=seeds.slice();as[0]+=j*.05
 let {X,l}=polygon(as)
 if(X.some(x=>Math.abs(dot(x,l)+x[2]*l[2])>1e-7))return false
 }return true}))
 for(let i=1;i<=12;i++)assert(await p.evaluate(i=>{enter(i);return document.documentElement.scrollWidth<=innerWidth},i))
 assert.deepEqual(errors,[]);await p.close()
}
await browser.close()
function mixValue(x,y,k){return x+(y-x)*k}
