import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--disable-dev-shm-usage']})
for(let [width,height] of [[375,812],[1280,860]]){
const touch=width<600,p=await b.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1})
let errors=[];p.on('pageerror',e=>{errors.push(e);console.error(e)})
const session=await p.context().newCDPSession(p)
await p.goto(pathToFileURL(process.argv[2]||'index.html').href)
let box,click=async l=>{await l[touch?'tap':'click']({timeout:3000});await p.waitForTimeout(160)},btn=s=>click(p.getByRole('button',{name:s,exact:true})),st=()=>p.locator('#status').innerText()
async function drag(x,y,dx=0,dy=0){
 x+=box.x;y+=box.y
 if(touch){
 const fire=(type,a,b)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:a,y:b}]})
 await fire('touchStart',x,y);for(let i=1;i<=6;i++)await fire('touchMove',x+dx*i/6,y+dy*i/6);await fire('touchEnd',0,0)
 }else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx,y+dy,{steps:6});await p.mouse.up()}
 await p.waitForTimeout(180)
}
for(let i of [1,2,3,4,5]){
 await click(p.locator('nav button').nth(i-1));await p.waitForTimeout(250);box=await p.locator('canvas').boundingBox()
 const {width:w,height:h}=box
 console.log(width,i,w,h,await st())
 await p.screenshot({path:'/tmp/w'+width+'-'+i+'.png',scale:'css'})
 assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
 if(i===1){await drag(w*.26,h*.46,50,-5);await p.waitForTimeout(2830);console.log(await st());assert.match(await st(),/同時/);await btn('円弧');await p.waitForTimeout(3400);console.log(await st());assert.match(await st(),/差/);await btn('停止');await btn('再生')}
 if(i===2){await drag(w*.3,h*.4,83,12);let s=await st();await btn('一段細かくする');assert.match(await p.locator('#ui').innerText(),/4/);await drag(w*.4,h-34,44,0);assert.notEqual(s,await st());await btn('再生')}
 if(i===3){await drag(w/2,h*(touch?.32:.25),0,90);assert.match(await st(),/0本/);await btn('接する位置');assert.match(await st(),/1本/);await drag(w*.3,h*.8,40,-50)}
 if(i===4){await drag(w*(touch?.42:.46),h*.48);assert.match(await st(),/あと一つ/);await btn('道を隠す');await btn('混ぜる');await btn('戻す')}
 if(i===5){await btn('あと一面');await drag(w/2-1.5*Math.min(w/6,76),3+1.5*Math.min(60,h*.145));await p.waitForTimeout(1050);console.log(await st());assert.match(await st(),/ぴったり/);await btn('ふつう')}
 await click(p.locator('summary'));assert(await p.locator('#essay').isVisible());await btn('はじめから');await p.evaluate(()=>scrollTo(0,0))
}
assert.equal(errors.length,0);await p.close()
}
await b.close()
