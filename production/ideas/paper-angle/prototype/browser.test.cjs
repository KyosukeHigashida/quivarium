// Run with Playwright installed, passing the URL of the served dist directory.
const { chromium }=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const [width,height] of [[375,812],[390,844],[430,932],[812,375],[1280,800]]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
   const errors=[];page.on('pageerror',e=>errors.push(e));
   await page.goto(process.argv[2]);
   const next=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
   const cv=page.locator('main canvas'),output=page.locator('#amount output');
   for(let i=0;i<3;i++)for(let j=0;j<3;j++){
    await page.locator('nav button').nth(i).tap();await page.locator('#modes button').nth(j).tap();await next();
    let panel=page.locator('#panel'),y=(await panel.boundingBox()).y;
    const seek=page.locator('#progress');
    await seek.press('Home');await seek.press('PageUp');await next();
    assert(Math.abs((await panel.boundingBox()).y-y)<1.1);
    await seek.press('End');await next();
    assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth&&document.body.scrollHeight<=innerHeight+1));
    const b=await cv.boundingBox(),x=b.x+b.width*.32,cy=b.y+b.height*.5;
    await page.mouse.move(x,cy);await page.mouse.down();
    await page.mouse.move(x+b.width*.25,cy,{steps:12});await page.mouse.up();
    if(i===2)assert.equal(await page.locator('.row.hot').count(),1);
   }
   await cv.press('w');await next();
   assert(await page.locator('#recenter').isEnabled());
   await page.locator('#recenter').tap();await next();
   assert(await page.locator('#recenter').isDisabled());
   await page.locator('#reset').tap();
   await page.locator('#advance').tap();await page.locator('#advance').tap();await next();
   for(let i=0;i<6;i++)await page.locator('#less').tap();
   for(let i=0;i<3;i++)await cv.press('w');
   await next();
   assert.match(await page.locator('#caption').innerText(),/触れた/);
   await page.locator('#recenter').tap();
   await page.locator('#smoothOpen').tap();await next();
   assert.equal(await page.locator('#distance').inputValue(),'12');
   for(const choice of await page.locator('.choose button').all()){
    await choice.tap();
    const radius=page.locator('#distance'),values=page.locator('#study strong');
    const surfaces=page.locator('#study canvas'),left=surfaces.first(),right=surfaces.last();
    await right.press('Home');await next();
    await radius.press('End');await next();
    assert.equal(await values.first().innerText(),await values.last().innerText());
    await radius.press('Home');await next();
    if((await choice.innerText())==='曲げる'){
     assert.equal(await values.first().innerText(),'100%');
     await right.press('ArrowRight');await next();
     assert.equal(await values.last().innerText(),'100%');
     continue
    }
    assert.notEqual(await values.first().innerText(),await values.last().innerText());
    for(const val of [25,26]){
     await right.press('Home');
     await radius.fill(String(val));
     for(let i=0;i<5;i++)await right.press('ArrowRight');
     for(let i=0;i<4;i++)await right.press('ArrowDown');
     await radius.fill('26');await next();
     assert.match(await page.locator('#offset').innerText(),/0\.26/);
     assert.equal(await values.first().innerText(),'100%');
    }
    await right.press('Home');await radius.press('Home');await next();
    const sign=(await choice.innerText()).includes('切')?-1:1;
    const ratio=async()=>parseFloat(await values.last().innerText());
    const atOrigin=await ratio();
    for(const panel of [right,left]){
     await panel.scrollIntoViewIfNeeded();
     const box=await panel.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
     await page.mouse.move(x,y);await page.mouse.down();
     await page.mouse.move(x+box.width*.2,y,{steps:8});await page.mouse.up();await next();
     assert.equal(await values.first().innerText(),'100%');
     assert(((await ratio())-100)*sign>0);
     if(sign<0)assert.equal(await ratio(),atOrigin);
     await panel.press('Home');await next();
     assert.notEqual(await values.first().innerText(),'100%');
     assert.equal(await ratio(),atOrigin);
    }
    await page.locator('#shift').tap();await next();
    assert.equal(await values.first().innerText(),'100%');
    await page.locator('#shift').tap();await next();
    assert.notEqual(await values.first().innerText(),'100%')
   }
   await page.locator('#study .close').tap();await next();
   const before=await output.innerText();await page.locator('#less').tap();assert.notEqual(before,await output.innerText());
   await page.locator('#reset').tap();await next();assert.equal(await output.innerText(),'75°');
   // Reproduce the formerly hidden ink on the far rim of the 105° sphere.
   await page.locator('#modes button').nth(1).tap();
   await page.locator('#more').tap();await page.locator('#more').tap();
   await page.locator('nav button').last().tap();
   await page.locator('#smoothOpen').tap();await next();
   const surfaces=page.locator('#study canvas');
   for(let i=0;i<23;i++)await surfaces.first().press('ArrowUp');
   await next();
   assert.match(await page.locator('#offset').innerText(),/0\.92/);
   const sphere=surfaces.last();
   await sphere.scrollIntoViewIfNeeded();
   const pt=await sphere.evaluate(el=>{
    const {width:w,height:h}=el,px=el.getContext('2d').getImageData(0,0,w,h).data;
    let n=0,x=0,y=0,ink=0;
    for(let i=0;i<w*h;i++){
     const [a,b,c,d]=px.subarray(4*i,4*i+4);
     if(d>160&&a<40&&c>70&&b<85&&c>b+20)ink++;
     if(d>160&&a>165&&b<100&&c<75){x+=i%w;y+=Math.floor(i/w);n++}
    }
    return {x:x/n/w,y:y/n/h,ink,n}
   });
   assert(pt.ink>10&&pt.n>6,JSON.stringify(pt));
   const box=await sphere.boundingBox();
   await page.touchscreen.tap(box.x+pt.x*box.width,box.y+pt.y*box.height);await next();
   assert.match(await page.locator('#offset').innerText(),/0\.92/);
   assert.deepEqual(errors,[]);await page.close()
  }
 }finally{await browser.close()}
})()
