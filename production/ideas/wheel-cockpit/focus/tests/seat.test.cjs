// 運転席の透視投影。実行: node tests/seat.test.cjs
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const html=fs.readFileSync(path.resolve(__dirname,'../dist/index.html'),'utf8');
const probe=`
const renderCar=racer;
let testPoses=[];
racer=options=>{if(options.pen===gx)testPoses.push(options);return renderCar(options)};
window.inspectSeat=()=>{
 play=false;
 // 一台ごとのカメラ座標、左右のタイヤ接地点、車輪の位相を実描画と照合。
 const all=[],before=[s.dist,s.l,s.r],place=s.cars[0].site;
 const render=gl.render;gl.render=()=>{}; // 景色だけは車種ごとに描き直さない
 try{
  for(const {index,old,b} of bays){
   testPoses=[];b.click();
   if(testPoses.length!==1)throw Error('車体の描画数 '+testPoses.length);
   const o=testPoses[0],cam=W.seat,pts=s.cars[0].now.tires;
   if(!o.lens||model!==index||showOld!==old||o.dist[0]!==s.l||o.dist[1]!==s.r)throw Error('車種または距離');
   const project=q=>{
    const d=V(q,cam.p,-1),k=cam.f/dot(cam.Z,d);
    return [300+k*dot(cam.R,d),222-k*dot(cam.U,d)]
   };
   const check=(a,b)=>{if(!(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-6))throw Error('投影位置')};
   for(let i=0;i<2;i++)check(o.feet[i],project(pts[i]));
   const f=s.cars[0].now;
   check(o.lens.at(.3,.2,1.5),project(V(V(V(f.p,f.T,.3*w),f.side,.2*w),f.N,1.5*w)));
   const pixels=gx.getImageData(0,0,glass.width,Math.floor(glass.height*.82)).data;
   let ink=0,hash=0;
   for(let i=3;i<pixels.length;i+=4)if(pixels[i]){ink++;hash=(hash*31+i+pixels[i-3])>>>0}
   if(ink<80)throw Error('車が見えない '+index);
   all.push(hash)
  }
  if(s.cars[0].site!==place||[s.dist,s.l,s.r].some((x,i)=>x!==before[i]))throw Error('乗り換えで走行状態が変化');
  for(const yaw of [-2.55,-1.1,1.1,2.55,0]){seat.yaw=yaw;draw()}
  return new Set(all).size
 }finally{gl.render=render;draw()}
};`;
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{
  for(const [width,height] of [[375,812],[812,375],[1280,760]]){
   const p=await b.newPage({viewport:{width,height},hasTouch:width<900,isMobile:width<900}),errors=[];
   p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});p.setDefaultTimeout(30000);
   await p.route('http://seat.test/**',r=>r.fulfill({contentType:'text/html',body:html.replace(/\}\)\(\);\s*<\/script>/,probe+'})();</script>')}));
   await p.goto('http://seat.test/');
   await p.waitForFunction(()=>document.querySelector('#cab')?.dataset.drawn>1);
   await p.locator('#carBtn').click();
   assert.equal(await p.evaluate(()=>window.inspectSeat()),12);
   await p.locator('#shut').click();
   await p.locator('#mirrorBar').click();await p.locator('#seatBtn').click();
   assert.equal(await p.locator('#bays button[aria-pressed=true]').count(),1);
   assert.ok(await p.evaluate(()=>innerWidth>=document.documentElement.scrollWidth));
   assert.deepEqual(errors,[]);await p.close();console.log(width+'px OK')
  }
 }finally{await b.close()}
})();
