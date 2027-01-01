// 全7章を実ブラウザで通す。node browser-test.cjs [幅] [高さ] [章の番号] [画像の保存先]
// 例外、文字のはみ出し、場面の到達を検査する。Playwright が要る。
const path=require('path'),fs=require('fs')
const {chromium}=require('playwright');const vw=+(process.argv[2]||390),vh=+(process.argv[3]||780),only=process.argv[4]||'',out=process.argv[5];let bad=0
if(out)fs.mkdirSync(out,{recursive:true})
const plan={0:[0,0],1:[0,0,0,0,0,2,0],2:[0,0,0,0],3:[0,0,0,'ship',0,0,0],4:[0,0,0,0],5:[0,0,0,0,0,0,0,0,1,0,2,'mirror',0,0],6:[0,0,'now',0,'tilt',0,0]};
(async()=>{const b=await chromium.launch();await Promise.all(Object.entries(plan).filter(([c])=>!only||only.includes(c)).map(async([c,acts])=>{
 const p=await b.newPage({viewport:{width:vw,height:vh}});p.on('pageerror',e=>{bad++;console.log('ERR',c,e.message)});
 await p.goto('file://'+path.join(__dirname,'dist/index.html'));await p.waitForTimeout(400);
 if(c!='0'){await p.locator('#dots button').nth(+c).click()}
 const settle=async()=>{await p.waitForTimeout(120);await p.waitForFunction(()=>!busy,null,{timeout:40000});await p.waitForTimeout(450)};
 await settle();let i=0;const shot=async()=>{const s=await p.evaluate(()=>{const e=document.querySelector('#body'),a=document.querySelector('article');return [ch,st,document.querySelector('#title').textContent,a.scrollHeight>a.clientHeight+1?'OVERFLOW':'',document.documentElement.scrollWidth>innerWidth?'XOVER':'']});if(s[3]||s[4])bad++;console.log(s.join(' | '));if(out)await p.screenshot({path:`${out}/${c}${String(i++).padStart(2,'0')}-${s[1]}.png`})};
 await shot();
 for(const a of acts){
  if(typeof a=='string'){const g=await p.locator('#grab').boundingBox();const x=g.x+g.width/2,y=g.y+g.height/2;await p.mouse.move(x,y);await p.mouse.down();
   const d=await p.evaluate(k=>{const u=Math.min(W*.8/11.6,H*.72/10.2),f=rig(0,the()).far;return {ship:[9*f,0],mirror:[-1.2*f,0],now:[0,-10*u],tilt:[0,-.8*6.4*u]}[k]},a);
   await p.mouse.move(x+d[0]*.5,y+d[1]*.5,{steps:4});await p.waitForTimeout(150);await shot();await p.mouse.move(x+d[0],y+d[1],{steps:4});await p.mouse.up()}
  else await p.locator('#actions button').nth(a).click({timeout:5000});
  await settle();await shot()}
 const last={0:'case',1:'solved',2:'solved',3:'solved',4:'solved',5:'solved',6:'solved'}[c],got=await p.evaluate(()=>st);if(got!==last){bad++;console.log('NG',c,got)}await p.close()}));await b.close();console.log(bad?bad+' problems':'all passed');process.exitCode=bad?1:0})()
