const fs=require('fs')
const {chromium}=require('playwright');
(async()=>{
 const ch=(await import('@sparticuz/chromium')).default
 const b=await chromium.launch({executablePath:await ch.executablePath(),args:['--no-sandbox','--disable-gpu','--enable-unsafe-swiftshader']})
 const dir=process.argv[2]||'./out'
 const works=JSON.parse(fs.readFileSync(dir+'/genkyo.html','utf8').match(/const catalog=(.*)/)[1]).slice(0,70)
 const p=await b.newPage({viewport:{width:375,height:812},hasTouch:true})
 await p.route('**/*',r=>{let x=new URL(r.request().url()).pathname;return r.fulfill({path:dir+x+(x.endsWith('/')?'index.html':'')}).catch(()=>r.abort())})
 await p.goto('http://127.0.0.1:8313')
 await p.emulateMedia({reducedMotion:'reduce'})
 p.on('pageerror',e=>{process.exitCode=1;console.error(e.message)})
 const v=p.frames().find(f=>f.url().endsWith('genkyo.html'))
 await p.locator('#dive').click()
 await v.waitForFunction(()=>!covered)
 for(const [i,w] of works.entries()){
  await v.evaluate(i=>enter(i),i)
  try{
   await v.waitForFunction(()=>depth===1,null,{timeout:6500})
   console.log(i,w.id,await v.evaluate(()=>workFrame.contentDocument.querySelector('[data-example]').childElementCount))
  }catch(e){console.log('FAIL',i,w.id);process.exitCode=1}
  await v.evaluate(()=>retreat())
  await v.waitForFunction(()=>!workFrame,null,{timeout:3000})
 }
 await b.close()
})().catch(e=>{console.log(e);process.exit(1)})
