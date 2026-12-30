// CHROME を使う場合は executablePath に渡す。既定では playwright の Chromium。
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright')
const url='file://'+path.join(__dirname,'dist/index.html')
const phone={viewport:{width:375,height:812},hasTouch:true,isMobile:true}
async function open(b,o){const p=await(await b.newContext(o)).newPage();p.setDefaultTimeout(6000);p.on('pageerror',e=>{throw e});await p.goto(url);return p}
const go=async(p,k)=>{await p.evaluate(k=>{enter(k);scrollTo(0,0)},k);await p.waitForTimeout(120)}
async function swipe(p,x,y,dx,dy){
 const c=await p.context().newCDPSession(p),send=(type,touchPoints)=>c.send('Input.dispatchTouchEvent',{type,touchPoints})
 await send('touchStart',[{x,y}])
 for(let i=1;i<=10;i++){await send('touchMove',[{x:x+dx*i/10,y:y+dy*i/10}]);await p.waitForTimeout(16)}
 await send('touchEnd',[]);await p.waitForTimeout(700)
}
const jobs={
 async touch(b){
  const p=await open(b,phone)
  for(const k of [9,1,2,3,4]){
   await go(p,k);if(k===1)await p.waitForTimeout(2600)
   const before=await p.evaluate(()=>state().join()),r=await p.locator('#hit').boundingBox(),n=await p.evaluate(()=>side)
   // 左下(または右下の左)の駒を右の空きへ
   await swipe(p,r.x+r.width*(n===2?.25:.5),r.y+r.height*(n===2?.75:.83),r.width/n,0)
   assert.notEqual(await p.evaluate(()=>state().join()),before,'drag '+k)
   if(k!==1){await go(p,k);const q=await p.locator('#hit').boundingBox();await swipe(p,q.x+q.width*.2,q.y+q.height*.4,0,-70);assert(await p.evaluate(()=>scrollY)>30,'scroll '+k)}
  }
  for(const k of [5,6,7,8]){
   await go(p,k);const g=await p.locator('#choose .grip').boundingBox()
   const w=g.width,r=await p.locator('#choose').boundingBox()
   const col=Math.round((g.x-r.x)/w),down=col===2
   const move=down?[0,w]:[w,0]
   await swipe(p,g.x+w/2,g.y+w/2,...move);assert.equal(+await p.evaluate(()=>document.getElementById('scrub').value),1,'drag '+k)
   await go(p,k);await swipe(p,g.x+w/2,g.y+w/2,move[0]*.25,move[1]*.25);assert.equal(+await p.evaluate(()=>document.getElementById('scrub').value),0,'snap back '+k)
   await swipe(p,r.x+w/2,r.y+w/2,0,-70);assert(await p.evaluate(()=>scrollY)>30,'scroll '+k)
  }
  return 'ドラッグと縦スクロール'
 },
 async quiet(b){
  const p=await open(b,{viewport:{width:1280,height:800}}),out={}
  const watch=()=>p.evaluate(()=>{window.log=[];window.obs?.disconnect();obs=new MutationObserver(m=>{for(const x of m)log.push(x.target.id)});for(const i of ['phase','note','status','outcome','hint','title','lead'])obs.observe(document.getElementById(i),{childList:true})})
  await go(p,8);await p.evaluate(()=>document.getElementById('forward').click());await p.waitForTimeout(300);await watch()
  await p.waitForTimeout(4000);out[8]=await p.evaluate(()=>log.length)
  await go(p,3);await p.click('#action');await p.waitForTimeout(100);await watch();await p.waitForTimeout(4000);out[3]=await p.evaluate(()=>log.length)
  await go(p,4);await p.click('#walk');await p.waitForTimeout(60);await watch();await p.waitForTimeout(2500);out[4]=await p.evaluate(()=>log.length)
  assert.deepEqual(out,{3:0,4:0,8:0});return '再生中に変わる文字 0'
 },
 async all12(b){
  const p=await open(b,phone)
  await p.evaluate(async()=>{let prev=-1;for(let i=0;i<12;i++){const a=state(),z=a.indexOf(3),n=ids.filter(j=>adj(z,j)&&j!==prev)[0];prev=z;manual(n);while(t<1||running)await new Promise(r=>setTimeout(r,20))}})
  assert.equal(await p.evaluate(()=>phase.textContent),'たどり着ける並びは、これで全部。')
  assert.equal(await p.evaluate(()=>state().join()+circle.some(c=>c.join()===goal.join())),'2,1,0,3false')
  for(let k=0;k<10;k++){await go(p,k);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'width '+k)}
  await go(p,9);assert.equal(await p.evaluate(()=>getComputedStyle(document.getElementById('machine')).userSelect+getComputedStyle(document.querySelector('#story p')).userSelect),'noneauto')
  return '12通り・幅・文字選択'
 },
 async last(b){
  const p=await open(b,{viewport:{width:1280,height:800}})
  const n=await p.evaluate(()=>{let bad=0;for(let r=0;r<300;r++){enter(4);prepare(3);const a=[0,1,2,3,4,5,6,7,8];for(let i=8;i;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
   enter(8,true,a);const same=document.getElementById('outcome').textContent.includes('同じ')
   document.getElementById('alt').click();const ok=document.getElementById('outcome').textContent.startsWith('順番')
   if(same!==ok||same!==matches(a))bad++;if(document.querySelectorAll('.strings path').length!==18)bad++}return bad})
  assert.equal(n,0);return '⑧ 任意の300配置で予告と結果が一致'
 },
 async fuzz(b){
  const p=await open(b,phone)
  const r=await p.evaluate(async()=>{const bad=[];let n=0;const end=Date.now()+25000
   while(Date.now()<end){const v=[...document.querySelectorAll('button,summary')].filter(e=>e.offsetParent&&!e.disabled),e=v[Math.floor(Math.random()*v.length)],name=page+' '+(e.getAttribute('aria-label')||e.textContent);e.click();n++
    if(n%3===0)await new Promise(r=>setTimeout(r,Math.random()*300))
    if((page<5||page===9)&&[...state()].sort().join()!==ids.join())bad.push('perm '+name)
    if(page>=2&&page<5||page===9)for(let i=1;i<records.length;i++)if(ids.filter(q=>records[i][q]!==records[i-1][q]).length!==2)bad.push('jump '+name)
   }return{n,bad:[...new Set(bad)].slice(0,9)}})
  assert.deepEqual(r.bad,[]);return '無作為 '+r.n+' 回'
 }
}
;(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME});let fail=0
 await Promise.all(Object.entries(jobs).map(async([k,f])=>{try{console.log('ok',k,await f(b))}catch(e){fail=1;console.log('NG',k,e.message.slice(0,300))}}))
 await b.close();process.exit(fail)})()
