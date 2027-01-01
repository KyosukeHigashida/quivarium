// Browser regression for linked focus after integer→residue and long-distance row jumps.
// Usage: PREVIEW_URL=http://127.0.0.1:8000/ node focus-paint.scenario.mjs
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=process.env.PREVIEW_URL;
if(!url)throw Error('PREVIEW_URL required');
const browser=await chromium.launch({headless:true});
try {
  for(const [width,height] of [[320,568],[375,812],[390,844],[1280,830]]){
    const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',deviceScaleFactor:2});
    await page.goto(url);
    await page.waitForSelector('body[data-ready=true]');
    await page.locator('#enter').click();
    // A direct same-task read distinguishes a stale Canvas bitmap from a lagging capture.
    const result=await page.evaluate(()=>{
      const c=document.querySelector('#field'),ctx=c.getContext('2d');
      function mark(n,k){
        const w=c.clientWidth,h=c.clientHeight,pad=12;
        const x=pad+(w-2*pad)*(.5+(k-n/2)/256),y=pad+(h-2*pad)*(n+.5)/256;
        const px=Math.round(x*c.width/w),py=Math.round(y*c.height/h);
        const data=ctx.getImageData(px-2,py-2,5,5).data;
        for(let i=0;i<data.length;i+=4)if(data[i]>150&&data[i+1]<130&&data[i+2]<110&&data[i+3]>180)return true;
        return false;
      }
      const initial=mark(2,1);
      document.querySelector('#after').click();
      const jump={label:document.querySelector('#coord').textContent,newMark:mark(128,64),oldMark:mark(2,1)};
      document.querySelector('#home').click();
      const reset=mark(128,64);
      return {initial,jump,reset};
    });
    assert.equal(result.initial,true,'initial selected focus');
    assert.equal(result.jump.label,'第128段・第64列');
    assert.equal(result.jump.newMark,true,'new focus in same event task');
    assert.equal(result.jump.oldMark,false,'old focus left behind');
    assert.equal(result.reset,true,'reset focus');
    console.log(width,height,result);
    await page.close();
  }
} finally {await browser.close()}
