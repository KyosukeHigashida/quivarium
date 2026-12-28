// node tests/atlas.test.cjs — test-only instrumentation injected into the single-file build.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const h=fs.readFileSync(path.resolve(__dirname,'../dist/index.html'),'utf8');
const probe=String.raw`
window.skyTest={advance,car,step,frame,get s(){return s},get key(){return key},get D(){return D},play(x){play=x},distance(d){
 play=true;steer(0);advance(d/rapid());s.age+=d/rapid();draw();play=false;dirty=true
},test(){
 const results={};
 for(let k of ['sphere','rp','klein','torus','shell','twin','hills','flat']){
  change(k);duet=!paired();restart(true);
  let c=s.cars[0],o=c.now,other=s.cars[1];
  const exact=key==='hills'?7:key==='flat'?3:paired()?45:circ();
  let events=[],prev=null;
  for(let i=0;i<480;i++){
   advance(exact/(480*rapid()));
   if(paired()){
    const where=c.q.pipe?'tube':c.q.b;
    if(prev!==where)events.push([where,s.dist.toFixed(2),c.q.sign]);
    prev=where
   }
  }
  const dist=key==='hills'?L*acosh(cosh(c.q.v)*cosh(other.q.v)*cosh(c.q.u-other.q.u)-sinh(c.q.v)*sinh(other.q.v)):0;
  results[k]={returns:c.returns,flip:D.lap?.flip,events,
   length:D.lap?.len,other:other?.returns,divider:dist,meeting:other?Math.min(gap(c.now.p,other.now.p),quotient()?gap(twinPoint(c.now.p),other.now.p):Infinity):0,
   error:quotient()?gap(twinPoint(c.now.tires[0]),o.tires[1]):gap(c.now.tires[0],o.tires[0])};
  if(quotient()){advance((exact+.009)/rapid());results[k].twice=[c.returns,D.lap?.flip]}
  if(key==='klein'){
   alternate=true;duet=false;restart(true);advance((circ()+1e-6)/rapid());results.meridian=D.lap?.flip;
  }
  if(key==='shell'){
   inverted=true;restart(true);advance(24/rapid());results.reverse=[D.crossed,s.cars[0].q.sign]
  }
 }
 for(const k of ['flat','sphere','torus','hills','rp','klein']){
  change(k);duet=false;restart(true);bridge();advance(2/rapid());const inside=!!s.cars[0].q.pipe;
  seatCamera(0);draw();advance(3/rapid());seatCamera(0);draw();
  results[k].port=[!!D.link,D.crossed,inside,!!s.cars[0].q.pipe]
 }
 change('hills');duet=true;restart(true);
 s.cars[0].q.h=1.18;s.cars[1].q.h=1.285;
 for(let i=0;i<300;i++)advance(.08/rapid());
 results.long=sep(s.cars[0].q,s.cars[1].q);
 seatCamera(0);draw();
 change('rp');return results
}};
`;
const html=h.replace('return {active,name,start,fit,aboard,advance,render,ui,url,help,modal,free}',probe+'return {active,name,start,fit,aboard,advance,render,ui,url,help,modal}');
(async()=>{
 const browser=await chromium.launch();
 try{
  for(let [width,height] of [[375,812],[320,620],[812,375],[1280,760]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:width<900,isMobile:width<900}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000);
   await p.route('http://atlas.test/**',r=>r.fulfill({contentType:'text/html',body:html}));
   await p.goto('http://atlas.test/'+(width===375?'?world=rp':'#skyrp-05B'));
   await p.waitForFunction(()=>document.querySelector('#cab').dataset.drawn>1);
   assert.equal(await p.evaluate(()=>skyTest.key),'rp');
   if(width===375){
    const out=await p.evaluate(()=>skyTest.test());console.log(JSON.stringify(out));
    for(const k of ['sphere','torus','rp','klein']){
     assert.ok(out[k].error<.0001,k);assert.equal(out[k].returns,1,k);
     assert.equal(out[k].flip,k==='klein'||k==='rp',k)
    }
    for(const k of ['flat','sphere','torus','hills','rp','klein'])assert.deepEqual(out[k].port,[true,2,true,false],k);
    for(const k of ['rp','klein'])assert.deepEqual(out[k].twice,[2,true]);
    assert.ok(out.klein.meeting<.0001);assert.equal(out.klein.other,1);assert.equal(out.meridian,false);
    assert.ok(out.twin.events.length>=5&&out.shell.events.length>=5);
    assert.equal(out.reverse[1],-1);
    const expected=2*3.4*Math.asinh(Math.sinh(7/3.4)*Math.sin(.105/2));
    assert.ok(Math.abs(out.hills.divider-expected)<.0001);
    assert.ok(Math.abs(out.long-2*3.4*Math.asinh(Math.sinh(24/3.4)*Math.sin(.105/2)))<.0001, 'lateral drive');
   }
   const tap=async sel=>{if(width<900)await p.locator(sel).tap();else await p.locator(sel).click()};
   const choose=async k=>{await tap('#worldButton');await tap('[data-dest='+k+']');await p.waitForFunction(k=>land.dataset.place===k,k)};
   await p.evaluate(()=>{skyTest.distance(15.8);skyTest.play(true)});
   await tap('#toBrane');await p.locator('#trace').waitFor();assert.match(await p.locator('#atTitle').innerText(),/一本/);
   await p.locator('#trace').evaluate(e=>{e.value=740;e.dispatchEvent(new Event('input'))});
   assert.match(await p.locator('#whichEdge').innerText(),/右の轍/);
   await tap('[data-do=leave]');await tap('#mirrorBar');await tap('#seatBtn');
   await choose('hills');await tap('#toBrane');await p.locator('#toBrane').filter({hasText:'ひだを寄せる'}).waitFor();
   await tap('#look');await tap('[data-do=pair]');assert.equal(await p.evaluate(()=>skyTest.s.cars.length),2);
   await tap('#carBtn');assert.equal(await p.locator('#bays button').count(),12);
   await p.locator('#bays button').nth(6).click();await tap('#shut');
   for(const id of ['sphere','flat','torus','twin','shell','klein','rp']){
    await choose(id);
    if(id==='shell'){await tap('#toBrane');await tap('[data-do=reverse]')}
    if(id==='twin'){await tap('#toBrane');await tap('#atClose')}
    if(id==='klein'){await tap('#look');await tap('[data-do=pair]')}
    await tap('#mirrorBar');await tap('#seatBtn');
   }
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await tap('#play');await tap('#again');
   if(width===375){
    await tap('#toBrane');await tap('[data-do=watch]');
    await p.evaluate(()=>skyTest.distance(15.8));await p.locator('#thread').waitFor();
    await tap('[data-do=leave]');await p.goto('http://atlas.test/?world=hills');
    await p.waitForFunction(()=>land.dataset.place==='hills');
    await tap('#look');await tap('[data-do=bridge]');await p.evaluate(()=>skyTest.distance(2));
    assert.equal(await p.evaluate(()=>land.dataset.layer),'pipe');
    await p.evaluate(()=>skyTest.distance(3));assert.equal(await p.evaluate(()=>land.dataset.crossed),'2')
   }
   assert.deepEqual(errors,[]);console.log(width+'px OK');await p.close()
  }
 }finally{await browser.close()}
})();

