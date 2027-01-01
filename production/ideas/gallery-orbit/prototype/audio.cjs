const fs=require('fs')
const {chromium}=require('playwright');
(async()=>{
 const ch=(await import('@sparticuz/chromium')).default
 const b=await chromium.launch({executablePath:await ch.executablePath(),args:['--no-sandbox','--disable-gpu','--enable-unsafe-swiftshader']})
 const dir=process.argv[2]||'./out'
 const works=JSON.parse(fs.readFileSync(dir+'/index.html','utf8').match(/const catalog=(.*)/)[1]).slice(0,70)
 const p=await b.newPage({viewport:{width:375,height:812},hasTouch:true})
 await p.route('**/*',r=>{let x=new URL(r.request().url()).pathname;return r.fulfill({path:dir+x+(x.endsWith('/')?'index.html':'')}).catch(()=>r.abort())})

 await p.addInitScript(()=>{
  const f=AudioContext.prototype.createGain
  AudioContext.prototype.createGain=function(){let g=f.call(this);window.masterTest??=g;return g}
 })
 await p.goto('http://127.0.0.1:8313/#0')
 await p.locator('#sound').click()
 await p.waitForFunction(()=>window.masterTest?.gain.value>.8,null,{timeout:12000})
 const measure=()=>p.evaluate(()=>new Promise(resolve=>{
  const a=[]
  let k=setInterval(()=>{a.push(+masterTest.gain.value.toFixed(2));if(a.length>=12){clearInterval(k);resolve(a)}},90)
 }))
 await p.locator('#entry').click()
 const fadeOut=await measure();console.log(fadeOut)
 await p.waitForFunction(()=>depth===1)
 await p.locator('#retreat').click()
 const fadeIn=await measure();console.log(fadeIn)
 if(fadeOut.at(-1)>.01||fadeIn.at(-1)<.78||!fadeOut.some(x=>x>.01&&x<.8)||!fadeIn.some(x=>x>.01&&x<.8))throw Error('Check master envelope')
 await b.close()
})().catch(e=>{console.log(e);process.exit(1)})
