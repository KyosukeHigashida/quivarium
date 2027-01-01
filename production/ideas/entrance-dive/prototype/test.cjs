// 潜る・浮かぶを二往復し、ラベル、影の原郷への受け渡し、例外の有無を確かめる。
// 実行: node test.cjs (Playwright と Chromium が必要)
const http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert')
const {chromium}=require('playwright')
const root=path.join(__dirname,'dist'),types={'.html':'text/html; charset=utf-8','.js':'text/javascript'}
const server=http.createServer((q,r)=>{
 const file=path.join(root,q.url.split('?')[0].replace(/\/$/,'/index.html'))
 if(!file.startsWith(root)||!fs.existsSync(file)){r.writeHead(404);return r.end()}
 r.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(r)
})
server.listen(0,'127.0.0.1',async()=>{
 const browser=await chromium.launch()
 try{
  for(const [width,height] of [[390,844],[1280,800]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.goto(`http://127.0.0.1:${server.address().port}/`)
   const door=page.locator('#dive'),surface=page.locator('canvas').first()
   const at=async(label,interactive)=>{
    await page.waitForFunction(([label,interactive])=>{
     const b=document.querySelector('#dive')
     return b.innerText.trim()===label&&!b.inert&&+b.style.opacity===1&&document.querySelector('iframe').inert!==interactive
    },[label,interactive],{timeout:20000})
   }
   await page.waitForTimeout(1200)
   const y=(await door.boundingBox()).y
   for(let i=0;i<2;i++){
    await door.click();await at('浮かぶ',true)
    assert.equal(await surface.evaluate(e=>e.style.visibility),'hidden')
    assert(Math.abs((await door.boundingBox()).y-y)<1,'潜ると浮かぶは同じ高さ')
    await door.click();await at('潜る',false)
    assert.equal(await surface.evaluate(e=>e.style.visibility),'visible')
   }
   assert.deepEqual(errors,[]);console.log(`${width}x${height} ok`);await page.close()
  }
 }finally{await browser.close();server.close()}
})
