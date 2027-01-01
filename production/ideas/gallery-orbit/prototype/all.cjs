const fs=require('fs')
const {chromium}=require('playwright');
(async()=>{
 const ch=(await import('@sparticuz/chromium')).default
 const b=await chromium.launch({executablePath:await ch.executablePath(),args:['--no-sandbox','--disable-gpu','--enable-unsafe-swiftshader']})
 const dir=process.argv[2]||'./out'
 const works=JSON.parse(fs.readFileSync(dir+'/index.html','utf8').match(/const catalog=(.*)/)[1]).slice(0,70)
 const p=await b.newPage({viewport:{width:375,height:812},hasTouch:true})
 await p.route('**/*',r=>{let x=new URL(r.request().url()).pathname;return r.fulfill({path:dir+x+(x.endsWith('/')?'index.html':'')}).catch(()=>r.abort())})
 await p.goto('http://127.0.0.1:8313')
 await p.emulateMedia({reducedMotion:'reduce'})
 p.on('pageerror',e=>console.log('error',e.message.slice(0,120)))
 for(const [i,w] of works.entries()){
  await p.evaluate(i=>enter(i),i)
  try{
   await p.waitForFunction(()=>depth===1,null,{timeout:6500})
   console.log(i,w.id,await p.evaluate(()=>workFrame.contentDocument.querySelector('[data-example]').childElementCount))
  }catch(e){console.log('FAIL',i,w.id);process.exitCode=1}
  await p.evaluate(()=>retreat())
  await p.waitForFunction(()=>!workFrame,null,{timeout:3000})
 }
 await b.close()
})().catch(e=>{console.log(e);process.exit(1)})
