// 計器と残光。実行: node tests/finish.test.cjs
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const html=require('node:fs').readFileSync(require('node:path').resolve(__dirname,'../dist/index.html'),'utf8');
const probe=`
window.inspectFinish=()=>{
 const g=$('bulk').getContext('webgl2'),plate=$('plate').firstChild;
 const gradients=[...document.querySelectorAll('linearGradient,radialGradient')].map(n=>n.id);
 const measure=(v,x=0,running=true)=>{
  go(v);steer(x);play=running;seatCamera(0);draw();dashboardDraw();
  const program=g.getParameter(g.CURRENT_PROGRAM);
  const vector=g.getUniform(program,g.getUniformLocation(program,'uTrail'));
  const len=Math.hypot(...vector);
  if(len>0&&dot(vector,s.cars[0].now.T)<len*.9999)throw Error('進行方向');
  return {len,values:[$('v0').textContent,$('v1').textContent],
   needles:['needleG','needle0','needle1'].map(k=>!!$(k).getAttribute('d'))}
 };
 const stop=measure(0),half=measure(TOP/2),fast=measure(TOP),turn=measure(TOP,.2),pause=measure(TOP,0,false);
 return {stop,half,fast,turn,pause,unique:new Set(gradients).size===gradients.length&&gradients.length>0,
  same:!!plate&&plate===$('plate').firstChild,error:g.getError()}
};`;
(async()=>{
 const b=await chromium.launch();
 try{
  for(const reducedMotion of ['no-preference','reduce']){
   const p=await b.newPage({viewport:{width:375,height:812},isMobile:true,hasTouch:true,reducedMotion});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.route('http://finish.test/**',r=>r.fulfill({contentType:'text/html',
    body:html.replace(/\}\)\(\);\s*<\/script>/,probe+'})();</script>')}));
   await p.goto('http://finish.test/');
   await p.waitForFunction(()=>document.querySelector('#cab')?.dataset.drawn>=1);
   const a=await p.evaluate(()=>window.inspectFinish());
   assert.equal(a.error,0);assert.ok(a.unique&&a.same);
   assert.equal(a.stop.len,0);assert.equal(a.pause.len,0);
   if(reducedMotion==='reduce')assert.equal(a.fast.len,0);
   else assert.ok(a.fast.len>2*a.half.len&&a.half.len>0);
   assert.deepEqual(a.fast.values,['300','300']);
   assert.deepEqual(a.fast.needles,[true,false,false]);
   assert.deepEqual(a.turn.needles,[false,true,true]);
   assert.deepEqual(errors,[]);await p.close();console.log(reducedMotion+' OK')
  }
 }finally{await b.close()}
})();
