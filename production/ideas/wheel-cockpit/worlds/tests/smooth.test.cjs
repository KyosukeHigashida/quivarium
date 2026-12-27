// 筒とひだを通るときの滑らかさ、貼り合わせの対応、切り替えの操作を調べる。
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('assert');
const file=path.join(__dirname,'../dist/index.html'),html=fs.readFileSync(file,'utf8'),tail='return {active,name,start,fit,aboard,advance,render,ui,url,help,modal}';
const probe=String.raw`window.smoothness=(k,sec,off)=>{change(k);duet=k==='hills';restart(true);play=true;if(off)step(s.cars[0].q,.4,off);
 let a,turn=0,view=0,jump=0,crossed=0,layer=s.cars[0].q.b;const ang=(x,y)=>deg(acos(clamp(dot(x,y),-1,1)));
 for(let i=0;i<sec*60;i++){advance(1/60);s.age+=1/60;seatCamera(1/60);const q=s.cars[0].q,n=s.cars[0].now,b={N:n.N,p:n.p,Z:W.seat.Z,U:W.seat.U,lean:D.lean};
  if(!q.pipe&&q.b!==layer){layer=q.b;crossed++}
  if(a){view=max(view,ang(a.Z,b.Z),ang(a.U,b.U));if(k==='hills')turn=max(turn,deg(abs(a.lean-b.lean)));else{turn=max(turn,ang(a.N,b.N));jump=max(jump,gap(a.p,b.p))}}a=b}
 return {turn,view,jump,crossed}};
window.gluing=k=>{change(k);restart(true);let same=0,open=0;for(let i=0;i<400;i++){const u=i*2.4,v=k==='rp'?asin(2*(i+.5)/400-1):i*1.7,x=raise(k==='rp'?mul(ball(u,v),radius(0)):tor(u,v,radius(0)),0);same=max(same,gap(warp(x,1),warp(twinPoint(x),1)));open=max(open,gap(warp(x,0),mul(x,shrink())),gap(warp(x,1e-6),warp(x,0)))}return {same,open}};
window.folds=()=>{change('hills');duet=true;restart(true);let e=0;for(let i=0;i<300;i++){advance(1/60)}const a=s.cars[0].q,b=s.cars[1].q,d=sep(a,b);moveFolds({u:a.u,v:.3,h:.2});return abs(sep(a,b)-d)};
window.glueNow=()=>D.glue;`;
(async()=>{
 const b=await chromium.launch(),p=await b.newPage({viewport:{width:390,height:844}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('http://w.test/**',r=>r.fulfill({contentType:'text/html',body:html.replace(tail,probe+tail)}));
 await p.goto('http://w.test/?world=rp');await p.waitForFunction(()=>window.gluing);
 for(const [k,off] of [['shell',0],['shell',.12],['twin',0],['twin',.1]]){
  const r=await p.evaluate(([k,off])=>smoothness(k,8,off),[k,off]);console.log(k,off,r);
  assert.ok(r.crossed>=1,'筒を抜ける');assert.ok(r.turn<3.6&&r.view<3.2&&r.jump<.03,'筒の途中で跳ねない')
 }
 const f=await p.evaluate(()=>smoothness('hills',30));console.log('hills',f);assert.ok(f.turn<3&&f.view<2);
 assert.ok(await p.evaluate(()=>folds())<1e-6,'ひだを移しても間隔は同じ');
 for(const k of ['rp','klein']){const r=await p.evaluate(k=>gluing(k),k);console.log(k,r);assert.ok(r.same<1e-6&&r.open<1e-4)}
 for(const k of ['rp','klein']){
  await p.goto('http://w.test/?world='+k);await p.waitForTimeout(600);assert.equal(await p.evaluate(()=>glueNow()),0);
  await p.locator('#dive').click();await p.waitForFunction(()=>glueNow()===1,null,{timeout:15000});
  await p.locator('#dive').click();await p.waitForFunction(()=>glueNow()===0,null,{timeout:15000});
  await p.locator('#mirrorBar').click();assert.ok(!await p.locator('#dive').isVisible());await p.waitForFunction(()=>glueNow()===1,null,{timeout:20000});
  await p.locator('#views button').nth(1).click();await p.waitForFunction(()=>glueNow()===0,null,{timeout:20000})
 }
 for(const k of ['rp','klein']){
  await p.goto('http://w.test/?world='+k);await p.waitForTimeout(500);await p.locator('#look').click();await p.locator('#cosmo summary').first().click();await p.locator('[data-sun]').fill('850');
  if(k==='klein'){const f=await p.locator('[data-figure=bottle]').evaluate(c=>[c.figure.miss,c.figure.gap]);assert.ok(f[0]<1e-9&&f[1]>.5,'交わりの輪で色が離れている')}
 }
 await p.goto('http://w.test/?world=sphere');await p.waitForTimeout(400);assert.ok(!await p.locator('#dive').isVisible());
 assert.deepEqual(errors,[]);await b.close();console.log('滑らかさと貼り合わせの試験 合格')
})().catch(e=>{console.error(e);process.exit(1)});
