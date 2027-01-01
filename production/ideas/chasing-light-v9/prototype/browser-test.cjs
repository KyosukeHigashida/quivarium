// 全7章を実ブラウザで通す。node browser-test.cjs [幅] [高さ] [章の番号] [画像の保存先]
// 例外、文字のはみ出し、場面の到達、「ひとつ前」を検査する。Playwright が要る。
const path=require('path'),fs=require('fs')
const {chromium}=require('playwright');const vw=+(process.argv[2]||390),vh=+(process.argv[3]||780),only=process.argv[4]||'',out=process.argv[5];let bad=0
if(out)fs.mkdirSync(out,{recursive:true})
// 数字は押すボタン、speed/width はつまみ
const plan={0:[0,0,0],1:[0,0,0,0,0,0,2,0],2:[0,0,0,0,0],3:[0,0,0,0,0,'speed',0],4:[0,0,0,0],5:[0,0,0,0,0,0,0,0,0,1,0,2,'width',0,0,0],6:[0,0,0,0,0]}
const last={0:'case',1:'solved',2:'solved',3:'solved',4:'solved',5:'solved',6:'end'};
(async()=>{const b=await chromium.launch();await Promise.all(Object.entries(plan).filter(([c])=>!only||only.includes(c)).map(async([c,acts])=>{
 const p=await b.newPage({viewport:{width:vw,height:vh}});p.on('pageerror',e=>{bad++;console.log('ERR',c,e.message)})
 await p.goto('file://'+path.join(__dirname,'dist/index.html'));await p.waitForTimeout(300)
 if(c!='0')await p.evaluate(n=>{open(n)},+c)
 const settle=async()=>{await p.waitForTimeout(100);await p.waitForFunction(()=>!busy,null,{timeout:40000});await p.waitForTimeout(450)}
 const now=()=>p.evaluate(()=>ch+st)
 await settle();let i=0
 const shot=async()=>{const s=await p.evaluate(()=>{const a=document.querySelector('article'),y=e=>e.getBoundingClientRect(),body=y(document.querySelector('#body')),next=y(document.querySelector(slotName?'#slot':'#actions')),t=y(document.querySelector('#top'))
   return [ch,st,document.querySelector('#title').textContent,a.scrollHeight>a.clientHeight+1||body.bottom>next.top+1||document.documentElement.scrollWidth>innerWidth||[...document.querySelectorAll('#actions button')].some(b=>b.scrollWidth>b.clientWidth+1)?'OVERFLOW':''].join(' | ')})
  if(s.includes('OVERFLOW'))bad++;console.log(s);if(out)await p.locator('main').screenshot({path:`${out}/${c}${String(i).padStart(2,'0')}-${s.split(' | ')[1]}.png`});i++}
 await shot()
 for(const a of acts){
  const was=await now()
  if(typeof a==='string'){
   if(a==='speed'&&!await p.locator('#actions button').isDisabled()){bad++;console.log('NG つまみの前に進める')}
   for(const v of a==='speed'?[30]:[250,180]){await p.evaluate(v=>{const i=document.querySelector('#slot input');i.value=v;i.dispatchEvent(new Event('input'))},v);await p.waitForTimeout(700);await shot()}
   if(a==='width')await p.evaluate(()=>document.querySelector('#slot input').dispatchEvent(new Event('change')))
   await settle();if(a==='width')await shot()
  }else{
   await p.locator('#actions button').nth(a).click({timeout:5000});await settle();await shot()
   if(c==='2'&&i===4){const at=await now();await p.click('#back');await settle();if(await now()!==was){bad++;console.log('NG ひとつ前',was,await now())}await p.locator('#actions button').nth(a).click();await settle();if(await now()!==at){bad++;console.log('NG 進み直し')}}
  }}
 const got=await p.evaluate(()=>st);if(got!==last[c]){bad++;console.log('NG',c,got)}await p.close()}));await b.close();console.log(bad?bad+' problems':'all passed');process.exitCode=bad?1:0})()
