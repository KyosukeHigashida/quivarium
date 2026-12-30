import {createRequire} from "node:module";const {chromium}=createRequire(import.meta.url)("playwright")
import {observeInteraction} from './interaction-quality.mjs'
import assert from 'node:assert/strict'
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']})
for(let width of [375,1200]){
let p=await b.newPage({viewport:{width,height:width===375?740:850},hasTouch:true})
p.on('pageerror',e=>{throw e})
await p.goto(new URL('dist/index.html',import.meta.url).href)
await p.waitForTimeout(1300)
for(let i=0;i<3;i++){
await p.locator('nav button').nth(i).tap()
let q=await p.locator('g').nth(i).boundingBox(),x=q.x+q.width/2,y=q.y+q.height/2
let result=await observeInteraction(p,async()=>{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+45,y+16,{steps:12});await p.mouse.move(x,y,{steps:12});await p.mouse.up()},{marker:'g[data-i="0"]'})
console.log(width,i,result.inputToRafMs,result.review)
for(let v of [0,450,730,1000,700,0]){
await p.locator('input').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input'))},v)
if(i===2&&v===1000)assert(await p.evaluate(()=>[...document.querySelectorAll('line')].every(l=>{let [x,y,X,Y]=['x1','y1','x2','y2'].map(k=>+l.getAttribute(k)),[a,b]=mul(pt((A+B)/2),R/Math.cos((B-A)/2));return Math.abs((a-x)*(Y-y)-(b-y)*(X-x))<1e-6})))
if(v===730||v===1000||v===0)await p.screenshot({path:'/tmp/'+width+'-'+i+'-'+v+'.png'})
}
await p.click('#play');await p.waitForTimeout(120);assert(await p.evaluate(()=>t>0))
}
await p.close()}
await b.close()
