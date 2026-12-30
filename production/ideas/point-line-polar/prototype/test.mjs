import {createRequire} from "node:module"
import {observeInteraction} from "./interaction-quality.mjs"
import assert from "node:assert/strict"
const {chromium}=createRequire(import.meta.url)("playwright")
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
for(const [width,height] of [[375,740],[1280,800],[320,568],[844,390]]){
 const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'})
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.goto(new URL("dist/index.html#3",import.meta.url).href)
 assert(await page.evaluate(()=>act===2&&!running&&shown.length===0))
 assert(await page.evaluate(()=>{
  for(let i=0;i<=120;i++){let as=seed.slice();as[3]+=.12*Math.sin(i*.15)
   const g=six(as)
   if(!safe(g))return false
   if(g.X.some(u=>Math.abs(g.L.reduce((v,x,j)=>v+x*u[j],0))>1e-8||Math.abs(u[0]*g.Q[0]+u[1]*g.Q[1]-u[2])>1e-8))return false
  }
  return samples.every(p=>Math.abs(length2(p)-1)<1e-8)
 }))
 const time=async v=>page.locator('input').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input'))},v)
 const point=async()=>page.evaluate(()=>{let r=cv.getBoundingClientRect();return add(handles[0].q,[r.x,r.y])})
 for(let i=0;i<4;i++){
  await page.locator('nav button').nth(i).tap()
  await time(1000)
  if(i===2){assert.equal(await page.evaluate(()=>shown.length),180);await time(300);assert.equal(await page.evaluate(()=>shown.length),1);await time(1000);await page.locator('#special').tap();assert.equal(await page.evaluate(()=>shown.length),0)}
  let [x,y]=await point()
  let metrics=await observeInteraction(page,async()=>{
   await page.mouse.move(x,y);await page.mouse.down()
   await page.mouse.move(x+30,y+14,{steps:9});await page.mouse.move(x-23,y-18,{steps:9})
   await page.mouse.move(x,y,{steps:5});await page.mouse.up()
  })
  console.log(width,i,metrics.inputToRafMs.p95,metrics.review,metrics.inputToRafMs.max,metrics.frameMs.max)
  assert(await page.evaluate(()=>!drag&&manualMode))
  if(i===2){
   await page.evaluate(()=>{marks=[];manual=[.68,0];change(0,[1.3,0]);change(0,[.7,0])})
   assert.equal(await page.evaluate(()=>marks.length),1)
   let [a,b]=await point()
   const client=await page.context().newCDPSession(page)
   for(let [type,d] of [['touchStart',0],['touchMove',35],['touchCancel',0]])await client.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchCancel'?[]:[{x:a+d,y:b+2}]})
   assert(await page.evaluate(()=>!drag&&manual[0]>.7))
  }
  await page.locator('#reset').tap()
  await page.locator('#play').tap();await page.waitForTimeout(125);await page.locator('#play').tap()
  assert(await page.evaluate(()=>t>0&&!running))
  await page.locator('#special').tap();await time(450);await time(0)
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 }
 assert.deepEqual(errors,[])
 await page.close()
}
await browser.close()
