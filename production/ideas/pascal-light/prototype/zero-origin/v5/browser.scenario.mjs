// Run with Playwright installed: node --test v5/browser.scenario.mjs
// Optional PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH overrides the installed Chromium.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';

const root=fileURLToPath(new URL('./dist/',import.meta.url));
const server=createServer(async(req,res)=>{
  try{
    const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const path=resolve(root,'.'+(name==='/'?'/index.html':name));
    if(!path.startsWith(resolve(root)+sep))throw Error('path');
    res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'})[extname(path)]??'application/octet-stream');
    res.end(await readFile(path));
  }catch{res.statusCode=404;res.end('Not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{browser=await chromium.launch({
  headless:true,
  executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined,
  args:['--no-sandbox']
})}catch(e){server.close();throw e}
const url='http://127.0.0.1:'+server.address().port+'/';
const dimensions=[
  {width:1363,height:936,dpr:1,touch:false},
  {width:375,height:812,dpr:2,touch:true},
  {width:390,height:844,dpr:3,touch:true}
];
const snap=()=>{const c=document.querySelector('#field'),r=c.getBoundingClientRect();return{
  rect:[r.x,r.y,r.width,r.height],bitmap:[c.width,c.height],
  wave:Number(document.body.dataset.waveFront??document.body.dataset.dyedRows??0),
  phase:document.body.dataset.transition,scroll:scrollY
}};
const same=(before,after)=>{for(let i=0;i<4;i++)assert.ok(Math.abs(before.rect[i]-after.rect[i])<=1,
  'main canvas jumped: '+JSON.stringify({before,after}));assert.deepEqual(after.bitmap,before.bitmap)};

for(const {width,height,dpr,touch} of dimensions)test(`continuity ${width}×${height}@${dpr}`,{timeout:40000},async()=>{
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,hasTouch:touch,isMobile:touch});
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const action=sel=>touch?page.locator(sel).tap():page.locator(sel).click();
  try{
    await page.goto(url);
    await page.waitForFunction(()=>document.body.dataset.ready==='true');
    const initial=await page.evaluate(snap);
    assert.ok(initial.rect[2]>=Math.min(width-50,height*.65),'artwork too small');
    // Sample the actual paint surface on each browser frame, including the end handoff.
    await page.evaluate(()=>{
      window.__continuity=[];
      const c=document.querySelector('#field');const g=c.getContext('2d');
      let painted=false,lastPixels=null,finished=false;
      function tick(){
        const b=document.body.dataset,r=c.getBoundingClientRect(),front=Number(b.waveFront??b.dyedRows??0);
        const item={rect:[r.x,r.y,r.width,r.height],bitmap:[c.width,c.height],wave:front,phase:b.transition,scroll:scrollY};
        if(!painted&&b.transition==='wave'&&front>1.02&&front<1.35){
          // The first fully dyed tile is the only near-opaque green area yet.
          const pixels=g.getImageData(0,0,c.width,c.height).data;let l=c.width,t=c.height,rr=-1,bb=-1;
          for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
            const i=(y*c.width+x)*4;
            if(Math.abs(pixels[i]-19)<=4&&Math.abs(pixels[i+1]-92)<=4&&Math.abs(pixels[i+2]-88)<=4&&pixels[i+3]>=210){
              l=Math.min(l,x);rr=Math.max(rr,x);t=Math.min(t,y);bb=Math.max(bb,y);
            }
          }
          if(rr>=0){item.tile=[rr-l+1,bb-t+1];painted=true}
        }
        if(b.transition==='wave'&&front>254){
          lastPixels=g.getImageData(0,0,c.width,c.height).data;
        }else if(!finished&&b.transition==='idle'&&lastPixels){
          const after=g.getImageData(0,0,c.width,c.height).data;let changes=0;
          for(let i=0;i<after.length;i+=4){
            if(Math.abs(after[i]-lastPixels[i])+Math.abs(after[i+1]-lastPixels[i+1])+Math.abs(after[i+2]-lastPixels[i+2])+Math.abs(after[i+3]-lastPixels[i+3])>20)changes++;
          }
          item.terminalPixelChange=changes/(c.width*c.height);finished=true;
        }
        window.__continuity.push(item);
        if(window.__continuity.length<900)requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
    await action('#remainders');
    await page.waitForFunction(()=>document.body.dataset.transition==='idle'&&document.body.dataset.dyedRows==='256');
    const finished=await page.evaluate(snap);same(initial,finished);
    await page.waitForFunction(()=>window.__continuity.some(f=>f.terminalPixelChange!==undefined));
    const frames=await page.evaluate(()=>window.__continuity);
    const moving=frames.filter(f=>f.phase==='wave');
    assert.ok(moving.length>=10,'not enough observed animation frames');
    assert.ok(moving.some(f=>f.wave>5&&f.wave<240),'middle propagation missing');
    for(const f of moving)same(initial,f);
    const terminal=frames.find(f=>f.terminalPixelChange!==undefined)?.terminalPixelChange;
    assert.ok(terminal<.015,'terminal paint discontinuity: '+terminal);
    const tile=moving.find(f=>f.tile)?.tile;
    assert.ok(tile&&Math.abs(tile[0]-tile[1])<=2,'first colored tile is not square: '+JSON.stringify(tile));

    // No leftover old modulus after quick successive choices.
    await action('[data-p="5"]');
    await action('[data-p="2"]');
    await action('[data-p="3"]');
    await page.waitForFunction(()=>document.body.dataset.rebuild==='idle');
    assert.equal(await page.locator('[data-p="3"]').getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('#divisor').textContent(),'3');
    // Reverse, change direction again before completion, and settle back to addition.
    await page.evaluate(()=>scrollTo(0,0));
    await action('#integers'); await action('#remainders'); await action('#integers');
    await page.waitForFunction(()=>document.body.dataset.transition==='idle'&&!document.querySelector('#intro').hidden);
    assert.equal(await page.locator('#integers').getAttribute('aria-pressed'),'true');
    same(initial,await page.evaluate(snap));
    assert.deepEqual(errors,[]);
  }finally{await ctx.close()}
});

test('reduced motion keeps the same stage without a wave',{timeout:15000},async()=>{
  const ctx=await browser.newContext({viewport:{width:375,height:812},reducedMotion:'reduce'});
  const page=await ctx.newPage();
  try{
    await page.goto(url);await page.waitForFunction(()=>document.body.dataset.ready==='true');
    const before=await page.evaluate(snap);await page.locator('#remainders').click();
    await page.waitForFunction(()=>document.body.dataset.transition==='idle'&&!document.querySelector('#new').hidden);
    same(before,await page.evaluate(snap));
    await page.locator('#integers').click();same(before,await page.evaluate(snap));
  }finally{await ctx.close()}
});

test.after(async()=>{await browser.close();await new Promise(r=>server.close(r))});
