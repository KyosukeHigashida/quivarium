const {chromium}=require('playwright');
(async()=>{const ch=(await import('@sparticuz/chromium')).default;let b=await chromium.launch({executablePath:await ch.executablePath(),args:['--no-sandbox','--disable-gpu']});
for(let width of [375,1280]){
console.log('launch');let p=await b.newPage({viewport:{width,height:800},hasTouch:true});p.on('pageerror',e=>console.log(e.message))
console.log('page');await p.route('**/*',r=>{let x=new URL(r.request().url()).pathname;return r.fulfill({path:'' + process.argv[2] + ''+x+(x.endsWith('/')?'index.html':'')}).catch(()=>r.abort())});await p.goto('http://127.0.0.1:8313');console.log('nav');await p.waitForTimeout(450)
const {observeInteraction}=await import(require('node:url').pathToFileURL(process.argv[3]+'/tests/interaction-quality.mjs'))
const assert=require('node:assert/strict')
assert.equal(await p.evaluate(()=>new Set(catalog.slice(0,70).map(w=>w.id)).size),70)
for(let i=0;i<2;i++)console.log(width,await observeInteraction(p,async()=>{
 await p.mouse.move(width/2,400);await p.mouse.down();await p.mouse.move(width/2+55,420,{steps:8});await p.mouse.up()
}))
await p.evaluate(()=>{c.dispatchEvent(new PointerEvent("pointercancel",{pointerId:1}))})
assert.equal(await p.evaluate(()=>pointers.size),0)
let snap=async i=>{await p.screenshot({path:'/tmp/s'+width+i+'.jpg'})};await snap(0)
await p.locator('#all').click({timeout:1500});await p.locator('#list button').nth(10).click();await p.waitForTimeout(1800);await snap(1)
console.log(await p.locator('#entry').innerText(),await p.evaluate(()=>[panel,focus,z,atlas.naturalWidth]))
await p.locator('#entry').click({timeout:1500});await p.waitForTimeout(350);console.log(p.url(),await p.locator('.back').innerText());await p.locator('.back').click();await p.waitForTimeout(350);console.log(p.url(),await p.locator('#entry').innerText())
assert.equal(await p.evaluate(()=>panel*3+focus),10)
await p.locator('#garden').click();await p.getByText('← 影の原郷へ').click();await p.waitForTimeout(500)
assert.equal(await p.evaluate(()=>panel*3+focus),10)
await p.close()}await b.close()})().catch(e=>{console.log(e.message.slice(-500));process.exit(1)})
