const {chromium}=require('playwright');
(async()=>{const ch=(await import('@sparticuz/chromium')).default;let b=await chromium.launch({executablePath:await ch.executablePath(),args:['--no-sandbox','--disable-gpu']});
for(let width of [375,1280]){
console.log('launch');let p=await b.newPage({viewport:{width,height:800},hasTouch:true});const errors=[];p.on("pageerror",e=>{errors.push(e.message);console.error(e.message)})
console.log('page');await p.route('**/*',r=>{let x=new URL(r.request().url()).pathname;return r.fulfill({path:'' + process.argv[2] + ''+x+(x.endsWith('/')?'index.html':'')}).catch(()=>r.abort())});await p.goto('http://127.0.0.1:8313');console.log('nav');await p.waitForTimeout(450)
p.setDefaultTimeout(8000)
const c=await p.context().newCDPSession(p)
const report=async()=>console.log(width,await p.evaluate(()=>[panel,focus,z,depth,workIndex,goal]))
const touch=(type,r)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:r?[{x:width/2-r,y:403,id:1},{x:width/2+r,y:403,id:2}]:[]})
const pinch=async(a,b)=>{await touch("touchStart",a);for(let i=1;i<=5;i++)await touch("touchMove",a+(b-a)*i/5);await touch('touchEnd');await p.waitForTimeout(1250);await report()}
await p.locator('#all').click();await p.locator('#list button').nth(10).click();await p.waitForFunction(()=>z===2&&!anim);await report()
await pinch(42,144);await p.waitForFunction(()=>workIndex===10&&depth===1)
await pinch(144,42);await p.waitForFunction(()=>!workFrame&&panel*3+focus===10)
if(await p.evaluate(()=>!!workFrame)){await p.locator('#retreat').click();await p.waitForFunction(()=>!workFrame)}
await p.mouse.move(width/2+75,400);await p.mouse.down();await p.mouse.move(width/2-80,400,{steps:5});await p.mouse.up();await p.waitForTimeout(1400);await report()
await p.locator('#entry').click();await p.waitForFunction(()=>depth===1);await report();await p.locator('#retreat').click();await p.waitForFunction(()=>!workFrame);await report()
await p.close()}await b.close()})().catch(e=>{console.log(e);process.exit(1)})
