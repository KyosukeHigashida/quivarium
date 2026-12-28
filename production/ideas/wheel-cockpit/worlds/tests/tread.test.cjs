// 車ごとの轍。実行: node tests/tread.test.cjs
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const html=require('node:fs').readFileSync(require('node:path').resolve(__dirname,'../dist/index.html'),'utf8');
const probe=`
window.kinds=()=>bays.map(q=>{const t=treadOf(q.index,q.old);return {name:t.name,left:JSON.stringify(t.parts[0].flat().map(a=>a.pts)),right:JSON.stringify(t.parts[1].flat().map(a=>a.pts)),base:t.base}});
// 車を止めたまま乗り換えて、轍の描かれる画面だけが変わることを見る。
window.ride=i=>{play=false;const q=bays[i];choose(q.index,q.old);draw();return $('chosen').textContent};`;
(async()=>{
 const b=await chromium.launch();
 try{
  await Promise.all(['sphere','klein','branes'].map(async world=>{
   const p=await b.newPage({viewport:{width:375,height:812},isMobile:true,hasTouch:true}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('http://tread.test/**',r=>r.fulfill({contentType:'text/html',body:html.replace(/\}\)\(\);\s*<\/script>/,probe+'})();</script>')}));
   await p.goto('http://tread.test/?world='+world);await p.waitForTimeout(1500);
   const kinds=await p.evaluate(()=>window.kinds());
   assert.equal(kinds.length,12);assert.equal(new Set(kinds.map(q=>q.name)).size,12);
   assert.equal(new Set(kinds.flatMap(q=>[q.left,q.right])).size,24,'十二台の左右がすべて違う形');
   for(const q of kinds){assert.ok(!q.name.includes('原案'));assert.notEqual(q.base[0],q.base[1])}
   for(let i=0;i<12;i++)assert.equal(await p.evaluate(i=>window.ride(i),i),kinds[i].name);
   assert.deepEqual(errors,[]);await p.close();console.log(world+' OK')
  }))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
