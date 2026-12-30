import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {observeInteraction} from './interaction-quality.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
for(let [width,height] of [[375,740],[1366,768],[320,568],[844,390]]){
 let p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'})
 let errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto(new URL('dist/index.html',import.meta.url).href)
 const ev=f=>p.evaluate(f),click=s=>p.locator(s).click({timeout:5000})
 async function check(n){
 let r=await ev(()=>[step,document.body.innerText.includes('NaN'),document.documentElement.scrollWidth>innerWidth,document.querySelector('#go').getBoundingClientRect().bottom>innerHeight+.1])
 assert.deepEqual(r,[n,false,false,false],width+' '+r.join(' '));assert.deepEqual(errors,[])
 }
 async function go(n){await click('#go');await check(n)}
 const where=async(i=0)=>p.evaluate(i=>{let r=cv.getBoundingClientRect();return add([r.x,r.y],i==='edge'?box.R:handle[i].q)},i)
 const drag=async(from,to,n=10)=>{await p.mouse.move(...from);await p.mouse.down();await p.mouse.move(...to,{steps:n});await p.mouse.up()}
 await check(1)
 let ends=await ev(()=>{let P=panels[0],{x,y}=cv.getBoundingClientRect();return [[1,1],[-1,-1],[1,-1],[-1,1]].map(([u,v])=>add(add(P.o,[x,y]),[u*(P.w/2-2),v*(P.h/2-2)]))})
 for(let q of ends){await drag(await where(),q);let r=await where();assert(Math.hypot(q[0]-r[0],q[1]-r[1])<3)}
 await click('#reset');await go(2);await go(3)
 const report=await observeInteraction(p,async()=>{
 let a=await where('edge')
 await drag(a,[a[0]-50,a[1]],16);await check(3)
 await drag(await where('edge'),a,16);await check(3)
 })
 console.log(width,report.inputToRafMs,report.review)
 await go(3);assert(await ev(()=>cut===1));await go(4)
 let r=await where('edge'),dx=await ev(()=>box.O[0]+box.S-box.R[0])
 await drag(r,[r[0]+dx,r[1]],15)
 assert(await ev(()=>near(len(points[0]),1)&&dist(panels[0].o,panels[1].o)<.1&&near(dist(box.R,box.O),dist(box.B,box.O))))
 await go(5);await go(5);await go(5);assert(await ev(()=>marks.length>=3&&marks.every(q=>near(len(q),1))))
 await go(6);assert(await ev(()=>go.disabled));await p.tap('canvas');await go(6);await go(6);assert(await ev(()=>trace.every(Boolean)))
 await go(7);await go(7);await go(8);await go(8);assert(await ev(()=>aligned()))
 await go(9);await go(9);assert(await ev(()=>marks.length>3))
 await go(10);await go(10);assert(await ev(()=>ratio===1))
 for(let i=0;i<3;i++)await go(10)
 await go(11)
 for(let j=1;j<=3;j++){await go(11);assert.equal(await ev(()=>reveal),j)}
 await go(12);for(let j=1;j<=4;j++){await go(12);assert.equal(await ev(()=>ratio),j/4)}
 assert(await ev(()=>ratio===1))
 assert(await ev(()=>{for(let j=0;j<120;j++){
 let as=seeds.slice();as[0]+=j*.05
 let {X,l}=polygon(as)
 if(X.some(x=>Math.abs(dot(x,l)+x[2]*l[2])>1e-7))return false
 }return true}))
 await click('#help');await click('#close');await click('#chap');await click('#pages button:first-of-type');await check(1)
 await p.close()
}
await browser.close()
