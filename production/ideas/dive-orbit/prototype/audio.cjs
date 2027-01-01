const fs=require('fs')
const {chromium}=require('playwright');
(async()=>{
 const ch=(await import('@sparticuz/chromium')).default
 const b=await chromium.launch({executablePath:await ch.executablePath(),args:['--no-sandbox','--disable-gpu','--enable-unsafe-swiftshader']})
 const dir=process.argv[2]||'./out'
 const works=JSON.parse(fs.readFileSync(dir+'/genkyo.html','utf8').match(/const catalog=(.*)/)[1]).slice(0,70)
 const p=await b.newPage({viewport:{width:375,height:812},hasTouch:true})
 await p.route('**/*',r=>{let x=new URL(r.request().url()).pathname;return r.fulfill({path:dir+x+(x.endsWith('/')?'index.html':'')}).catch(()=>r.abort())})

 await p.addInitScript(()=>{
  const f=AudioContext.prototype.createGain
  AudioContext.prototype.createGain=function(){let g=f.call(this);window.masterTest??=g;return g}
 })
 await p.goto('http://127.0.0.1:8313/#0')
 const v=p.frames().find(f=>f.url().endsWith('genkyo.html'))
 await p.emulateMedia({reducedMotion:'reduce'})
 await p.locator('#dive').click()
 await v.waitForFunction(()=>!covered)
 await v.locator('#sound').click()
 await v.locator('#all').click()
 await v.locator('#list button').first().click()
 await v.waitForFunction(()=>z===2&&!anim)
 await v.waitForFunction(()=>window.masterTest?.gain.value>.8,null,{timeout:12000})
 const measure=()=>v.evaluate(()=>new Promise(resolve=>{
  const a=[]
  let k=setInterval(()=>{a.push(+masterTest.gain.value.toFixed(2));if(a.length>=12){clearInterval(k);resolve(a)}},90)
 }))
 await v.locator('#entry').click()
 const fadeOut=await measure();console.log(fadeOut)
 await v.waitForFunction(()=>depth===1)
 await v.locator('#retreat').click()
 const fadeIn=await measure();console.log(fadeIn)
 if(fadeOut.at(-1)>.01||fadeIn.at(-1)<.78||!fadeOut.some(x=>x>.01&&x<.8)||!fadeIn.some(x=>x>.01&&x<.8))throw Error('Check master envelope')
 await p.locator('#dive').click()
 console.log('surface',await measure())
 await v.waitForFunction(()=>covered)
 await p.waitForTimeout(800)
 await p.locator('#dive').click()
 await v.waitForFunction(()=>!covered)
 console.log('dive',await measure())
 await b.close()
})().catch(e=>{console.log(e);process.exit(1)})
