// Run: serve dist over HTTP; PREVIEW_URL=http://127.0.0.1:8000/ node browser.scenario.mjs
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=process.env.PREVIEW_URL;
if(!url)throw Error('PREVIEW_URL required');
const browser=await chromium.launch({headless:true});
try{
 for(const [width,height] of [[320,568],[375,812],[390,844],[430,932],[812,375],[1280,830]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(url);await page.waitForSelector('body[data-ready=true]');
  assert.equal(await page.locator('#integer-sum').innerText(),'1 ＋ 1 ＝ 2');
  await page.locator('#enter').click();
  assert.equal(await page.locator('#coord').innerText(),'第2段・第1列');
  assert.equal(await page.locator('#value').innerText(),'0');
  assert.match(await page.locator('#number-bridge').innerText(),/1＋1＝2 → 2で割った余り 0/);
  await page.locator('#fresh').click();
  assert.equal(await page.locator('#kind').innerText(),'足して生まれた0');
  await page.locator('#after').click();
  assert.equal(await page.locator('#coord').innerText(),'第128段・第64列');
  await page.locator('#below').click();
  assert.equal(await page.locator('#kind').innerText(),'0が受け継がれた');
  const canvas=page.locator('#lens'),before=await canvas.boundingBox();
  await canvas.press('ArrowLeft');
  assert.equal(await page.locator('#coord').innerText(),'第129段・第63列');
  const after=await canvas.boundingBox();assert.ok(Math.abs(before.y-after.y)<1);
  for(const selector of ['#field','#strip','#lens','#fresh','#kind']){
   assert.equal(await page.locator(selector).evaluate(e=>getComputedStyle(e).userSelect),'none');
  }
  assert.equal(await page.locator('.explanation p').first().evaluate(e=>getComputedStyle(e).userSelect),'text');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.locator('#integers').click();await page.locator('#remainders').click();
  assert.equal(await page.locator('#coord').innerText(),'第129段・第63列');
  assert.deepEqual(errors,[]);
  console.log(width,height,'pass');
  await page.close();
 }
}finally{await browser.close()}
