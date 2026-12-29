import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
const dir=process.env.CAPTURES||'shots';mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--disable-dev-shm-usage']})
const errors=[]
const wanted=process.argv.slice(2).map(Number)
const ids=wanted.length?wanted:Array.from({length:30},(_,i)=>i+1)
async function series(width,height){
const touch=width<600,p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1})
p.setDefaultTimeout(6500)
p.on('pageerror',e=>{errors.push(e.message);console.error('ERROR',width,e.message)})
const session=await p.context().newCDPSession(p)
await p.goto(pathToFileURL('index.html').href)
let box,click=async l=>{await l[touch?'tap':'click']();await p.waitForTimeout(90)},btn=s=>click((s==='はじめから'?p:p.locator('#ui')).getByRole('button',{name:s,exact:true})),st=()=>p.locator('#status').innerText()
async function drag(a,b,end=a,f=b){
 let {x,y,width:w,height:h}=box;x+=w*a;y+=h*b;let dx=w*(end-a),dy=h*(f-b)
 if(touch){
 const fire=(type,a,b)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:a,y:b}]})
 await fire('touchStart',x,y);if(dx||dy)for(let i=1;i<=5;i++)await fire('touchMove',x+dx*i/5,y+dy*i/5);await fire('touchEnd',0,0)
 }else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx,y+dy,{steps:5});await p.mouse.up()}
 await p.waitForTimeout(105)
}
for(let i of ids)try{
 await click(p.locator('#browse'));await click(p.locator('[data-i="'+(i-1)+'"]'))
 await p.waitForFunction(i=>Number(document.querySelector('#num').textContent)===i,i)
 await p.waitForTimeout(220);box=await p.locator('canvas').boundingBox()
 const {width:w,height:h}=box
 assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth+1))
 const before=await st(),controls=await p.locator('#ui button').allTextContents()
 await p.screenshot({path:dir+'/'+width+'-'+String(i).padStart(2,'0')+'.png',scale:'css'})
 const actions=await import('./actions.mjs')
 await actions.default({i,drag,btn,p,click,touch,w,h,controls,st})
 await p.waitForTimeout(250)
 console.log(width,i,controls.join(' '),before,'=>',await st())
 await click(p.locator('summary'));assert(await p.locator('#essay').isVisible());await btn('はじめから');await p.evaluate(()=>scrollTo(0,0))
}catch(e){console.error('FAIL',width,i,e.message.slice(0,180));errors.push([width,i]);await p.goto(pathToFileURL('index.html').href)}
await p.close()
}
await Promise.all([series(375,812),series(1280,860)])
await browser.close()
assert.equal(errors.length,0,JSON.stringify(errors))
