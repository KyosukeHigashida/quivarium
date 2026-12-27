import assert from "node:assert/strict";
import { checkPublicNavigation } from "./public-navigation.mjs";

// Standalone checks on the stress branch only. Reuse the meter reader and
// assertion from the tested scenario, without rerunning unrelated controls.
async function exerciseMeters(browser, base, width) {
 const page = await browser.newPage({viewport:{width,height:960},reducedMotion:"reduce"});
 try {
 await page.goto(base+"works/pleated-geodesics/");
 const work = page.locator('[data-ready="true"][data-example="pleated-geodesics"]');
 await work.waitFor();
 assert.equal(await work.locator('.p-still').count(),0,'WebGL 2 required for the stress check');
 const pedal=work.locator('[aria-label="アクセル"]');
 const trip=(reset=false)=>work.evaluate(async (root,reset)=>{
  if(reset){
   // reset marks the scene dirty. Read the first frame after tick updates the drums,
   // before the car has time to drive away again. The scenario deadline still applies.
   const buttons=root.querySelectorAll('[data-reset]');
   if(buttons.length!==1)throw Error('Expected exactly one reset button');
   buttons[0].click();
   await new Promise(requestAnimationFrame);
  }
  return [...root.querySelectorAll('.d-drums')].map(d=>[...d.querySelectorAll('b')].reverse().reduce((sum,b,i)=>{
   const t=-parseFloat(b.style.transform.slice(11))*11/100;return sum+(i?Math.floor(t+.02):t)*10**i},0));
 },reset);

 async function verifyReset(left,right) {
 const [newLeft,newRight]=await trip(true);
 assert.ok(newLeft<left&&newRight<right,`リセット前 ${left},${right} m → 初回描画 ${newLeft},${newRight} m`);

 }
 for(let i=1;i<=21;i++){
   await pedal.scrollIntoViewIfNeeded();
   const p=await pedal.boundingBox();
   await page.mouse.click(p.x+p.width/2,p.y+p.height*.3);
   const deadline=Date.now()+5000;
   let [left,right]=await trip();
   while(left<=1 && Date.now()<deadline){
     await page.evaluate(()=>new Promise(requestAnimationFrame));
     [left,right]=await trip();
   }
   assert.ok(left>1&&Math.abs(left-right)<.02);
   if(i<=20){
     await verifyReset(left,right);
     assert.deepEqual(await trip(),[0,0]);
   }else{
     // Suppress one click in this isolated page, never touch the source.
     await work.evaluate(root=>root.addEventListener("click",e=>e.stopImmediatePropagation(),{once:true,capture:true}));
     await assert.rejects(verifyReset(left,right),{name:'AssertionError',message:/リセット前/});
     console.log("PASS controls",width,"20/20 both zero, ignored reset correctly rejected");
   }
 }
 } finally { await page.close(); }
}

export async function stress(browser,base){
 for (const width of [1360,390]) await exerciseMeters(browser,base,width);
 for(let i=1;i<=20;i++){
   await checkPublicNavigation(browser,base,375);
   console.log("PASS normal navigation + forced failure + retry",i,"/ 20");
 }
}
