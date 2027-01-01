// 三つの案の点検。node check-views.cjs <画像の出力先>  (画面のフォルダを自分で配信する)
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),out=process.argv[2]||'/tmp'
const t={'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg','.css':'text/css','.json':'application/json'};let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'ok ':'NG ',n,x)}
const s=http.createServer((q,r)=>{const f=path.join(__dirname,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':t[path.extname(f)]||'application/octet-stream'});r.end(b)})}).listen(0,async()=>{
const U='http://127.0.0.1:'+s.address().port+'/',b=await chromium.launch()
const state=p=>p.evaluate(()=>Wall.state),spot=(p,id)=>p.evaluate(id=>{const s=Wall.world.spot(Wall.cells.find(c=>c.id===id));return [s.x,s.y]},id),inside=p=>p.waitForFunction(()=>Wall.state.phase==='inside',null,{timeout:20000})
const one=async v=>{
 const er=[],p=await b.newPage({viewport:{width:1280,height:756}});p.on('pageerror',e=>er.push(e.message));p.on('response',r=>r.status()>399&&er.push(r.url()))
 await p.goto(U+v+'.html');await p.waitForTimeout(2500);ok(v+' 51作',await p.evaluate(()=>Wall.cells.length)===51)
 await p.fill('#q','フィボナッチ');ok(v+' 言葉で絞る',(await state(p)).hits>=2&&(await state(p)).hits<10);await p.reload();await p.waitForTimeout(600);ok(v+' URLで戻る',(await state(p)).hits<10)
 await p.fill('#q','ぞうさん');ok(v+' 見つからない',(await p.textContent('#note')).includes('見つかりません'));await p.click('#clear');await p.waitForTimeout(2500)
 await p.mouse.move(...await spot(p,'hanoi'));await p.waitForTimeout(500);ok(v+' 重ねると題名',(await state(p)).hot==='hanoi')
 await p.mouse.click(...await spot(p,'hanoi'));for(const i of [1,2]){await p.waitForTimeout(400);await p.screenshot({path:`${out}/${v}-in${i}.png`})}
 await inside(p);ok(v+' 開く',await p.locator('#door iframe.on').count()===1);await p.waitForTimeout(300);await p.screenshot({path:`${out}/${v}-in3.png`});await p.click('#back');await p.waitForTimeout(1800);ok(v+' 戻る',(await state(p)).phase==='wall'&&!await p.locator('iframe').count())
 await p.click('#index');ok(v+' 文字の一覧',await p.locator('#list button').count()===51);await p.click('#close')
 await p.evaluate(()=>document.querySelectorAll('#names button')[30].focus());await p.waitForTimeout(300);ok(v+' キーボード',await p.evaluate(()=>Wall.state.hot===Wall.cells[30].id))
 await p.evaluate(()=>{document.activeElement.blur()});await p.mouse.click(640,752).catch(()=>{});await p.waitForTimeout(12000);ok(v+' 触らなければ止まる',(await state(p)).still,JSON.stringify(await state(p)));await p.close()
 const c=await b.newContext({viewport:{width:390,height:740},hasTouch:true,isMobile:true,deviceScaleFactor:2}),m=await c.newPage();m.on('pageerror',e=>er.push(e.message));await m.goto(U+v+'.html');await m.waitForTimeout(3000)
 await m.touchscreen.tap(...await spot(m,'torus-threads'));await m.waitForTimeout(1500);ok(v+' 一度目で題名',(await state(m)).hot==='torus-threads'&&(await state(m)).phase==='wall');await m.touchscreen.tap(...await spot(m,'torus-threads'));await inside(m);ok(v+' 二度目で開く',true);await m.click('#back');await m.waitForTimeout(1500)
 await m.setViewportSize({width:844,height:346});await m.waitForTimeout(2500);await m.screenshot({path:`${out}/${v}-land.png`});ok(v+' エラーなし',!er.length,er.join(' '));await c.close()}
await Promise.all(['mobile','isles','disk'].map(one))
const p=await b.newPage({viewport:{width:390,height:780}}),er=[];p.on('pageerror',e=>er.push(e.message));await p.goto(U+'index.html#isles');await p.waitForTimeout(2500);await p.screenshot({path:out+'/index.png'})
const f=()=>p.frames().find(f=>/(rooms|mobile|isles|disk)\.html/.test(f.url()));ok('切り替え 直接の行き先',/isles/.test(f().url()));for(const n of ['モビール','円盤','色の部屋']){await p.click('text='+n);await p.waitForTimeout(900);ok('切り替え '+n,await f().evaluate(()=>Wall.cells.length)===51)}
await f().evaluate(()=>Wall.enter(3));await f().waitForFunction(()=>Wall.state.phase==='inside',null,{timeout:20000});await p.waitForTimeout(300);ok('開くと帯が隠れる',await p.evaluate(()=>document.body.classList.contains('in')));await p.screenshot({path:out+'/index-in.png'});await f().click('#back');await p.waitForTimeout(1500);ok('戻ると帯が出る',await p.evaluate(()=>!document.body.classList.contains('in')));await p.screenshot({path:out+'/index-rooms.png'});ok('切り替え エラーなし',!er.length,er.join())
await b.close();process.exit(bad?1:0)})
