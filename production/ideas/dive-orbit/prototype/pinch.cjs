const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const ch=(await import('@sparticuz/chromium')).default
 const b=await chromium.launch({executablePath:await ch.executablePath(),args:['--no-sandbox','--disable-gpu','--enable-unsafe-swiftshader']})
 const dir=process.argv[2]||'./dist'
 for(const width of [390,1280]){
 const p=await b.newPage({viewport:{width,height:width===390?844:800},hasTouch:true})
 p.setDefaultTimeout(13000)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.message,e.stack.slice(0,230))})
 await p.route('**/*',r=>{let x=new URL(r.request().url()).pathname;return r.fulfill({path:dir+x+(x.endsWith('/')?'index.html':'')}).catch(()=>r.abort())})
 await p.goto('http://127.0.0.1:8313')
 const v=p.frames().find(f=>f.url().endsWith('genkyo.html')),button=p.locator('#dive')
 const snap=i=>p.screenshot({path:'/tmp/dive'+width+'-'+i+'.jpg'})
 const water=()=>p.waitForFunction(()=>!document.querySelector('#dive').inert&&document.querySelector('#dive').textContent.trim()==='潜る'&&document.querySelector('#veil').style.opacity==='0')
 const below=()=>v.waitForFunction(()=>!covered)
 await v.waitForFunction(()=>covered&&z===-1)
const c=await p.context().newCDPSession(p)
const report=async()=>console.log(width,await v.evaluate(()=>[panel,focus,z,depth,workIndex,goal]))
const touch=(type,r)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:r?[{x:width/2-r,y:403,id:1},{x:width/2+r,y:403,id:2}]:[]})
const pinch=async(a,b)=>{await touch("touchStart",a);for(let i=1;i<=5;i++)await touch("touchMove",a+(b-a)*i/5);await touch('touchEnd');await p.waitForTimeout(1050);await report()}
await pinch(27,182)
await below();console.log(width,'arrived');await p.waitForTimeout(400)
await v.locator('#all').click();await v.locator('#list button').nth(10).click();await v.waitForFunction(()=>z===2&&!anim)
await pinch(37,166);await v.waitForFunction(()=>depth===1)
await pinch(166,37);await v.waitForFunction(()=>!workFrame)
await v.locator('#stops button').first().click();await v.waitForFunction(()=>!anim)
await pinch(166,37);await water();console.log(width,'returned',errors)
assert.deepEqual(errors,[]);await p.close()}await b.close()})().catch(e=>{console.log(e);process.exit(1)})
