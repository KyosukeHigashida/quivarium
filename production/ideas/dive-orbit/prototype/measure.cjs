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
 await p.addInitScript(()=>{
 window.samples=[];let previous
 window.start=()=>{window.samples=[];previous=performance.now()}
 function sample(time){
  if(previous&&time>previous){window.samples.push(time-previous);previous=time}
  requestAnimationFrame(sample)
 }
 requestAnimationFrame(sample)
 window.stats=()=>{let times=window.samples.sort((a,b)=>a-b);return [times.length,Math.round(times[Math.floor(times.length*.95)]),Math.round(times.at(-1)),times.filter(t=>t>100).length]}
 })
 await p.goto('http://127.0.0.1:8313')

 const v=p.frames().find(f=>f.url().endsWith('genkyo.html'))||p.mainFrame()
 const integrated=v!==p.mainFrame()
 if(integrated){
 await p.waitForTimeout(400)
 await p.evaluate(()=>{start();document.querySelector('#dive').click()})
 await v.waitForFunction(()=>!covered)
 console.log('dive',width,await p.evaluate(()=>stats()))
 }else await v.evaluate(()=>{recenter(-1)})
 await p.waitForTimeout(500)
 const {observeInteraction}=await import(require('node:url').pathToFileURL(process.argv[3]+'/tests/interaction-quality.mjs'))
 await v.evaluate(()=>start())
 const r=await observeInteraction(v,async()=>{
 await p.mouse.move(width/2,400);await p.mouse.down();await p.mouse.move(width/2+55,420,{steps:12});await p.mouse.up()
 })
 assert.ok(r.inputToRafMs.count>0);console.log(width,integrated,r)
 assert.deepEqual(errors,[]);await p.close()
 }
 await b.close()
})().catch(e=>{console.log(e);process.exit(1)})
