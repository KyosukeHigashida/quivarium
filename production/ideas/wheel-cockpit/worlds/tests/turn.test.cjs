// 外から見る形を、指でどの向きにも回せるか。
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const tail='return {active,name,start,fit,aboard,advance,render,ui,url,help,modal,free}',file=fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8');
assert.ok(file.includes(tail));
const html=file.replace(tail,'window.T={get eye(){return eye},s,free,dot,norm};'+tail);
(async()=>{
 const b=await chromium.launch();
 for(const key of ['klein','rp','torus']){
  const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'}),p=await c.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('http://w.test/**',r=>r.fulfill({contentType:'text/html',body:html}));await p.goto('http://w.test/?world='+key);await p.waitForTimeout(500);
  await p.tap('#mirrorBar');await p.locator('#views button').nth(key==='torus'?1:2).tap();await p.waitForTimeout(500);
  assert.ok(await p.evaluate(()=>T.free()));
  const s=await c.newCDPSession(p),send=(type,x,y)=>s.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
  const drag=async(dx,dy)=>{await send('touchStart',195,330);for(let i=1;i<=10;i++)await send('touchMove',195+dx*i/10,330+dy*i/10);await send('touchEnd');await p.waitForTimeout(120)};
  const look=()=>p.evaluate(()=>{const {R,U,Z}=T.eye;return {R,U,Z,off:Math.max(...[[R,U],[U,Z],[R,Z]].map(([a,b])=>Math.abs(T.dot(a,b))),...[R,U,Z].map(a=>Math.abs(T.norm(a)-1)))}});
  const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),first=await look();
  // 縦に半回転させると、極で止まらず、上下が逆の見え方まで回る。
  const half=Math.PI*390/4.2/2;await drag(0,half);const mid=await look();await drag(0,half);const down=await look();
  assert.ok(dot(first.Z,down.Z)<-.99&&dot(first.U,down.U)<-.99,key+' 縦の半回転 '+dot(first.Z,down.Z));
  // 下へ引くと、手前の面が下へ動く。
  assert.ok(dot(first.Z,mid.U)>.98,key+' 指についてくる');
  await drag(150,-90);await drag(-170,60);const last=await look();assert.ok(last.off<1e-9,key+' 直交');
  await p.locator('#views button').nth(1).tap();await p.waitForTimeout(200);assert.equal(await p.evaluate(()=>!!T.s.spin),false,'見方を選び直すと元の向き');
  assert.deepEqual(errors,[]);await c.close();console.log(key+' OK')
 }
 await b.close();console.log('視点の試験 合格')
})().catch(e=>{console.error(e);process.exit(1)});
