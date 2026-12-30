import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
for(let [width,height] of [[375,740],[1366,768],[320,568],[844,390]]){
 let p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'})
 let errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto(new URL('dist/index.html',import.meta.url).href)
 let test=await p.evaluate(()=>{
 let ok=[],steps=[]
 for(let j=0;j<38;j++){
  steps.push(step)
  if(!points.every(q=>q.every(Number.isFinite))||go.getBoundingClientRect().right>innerWidth+1||go.getBoundingClientRect().bottom>innerHeight+.1)throw Error('Bounds '+step)
  if(step===12&&ratio===1)break
  if(step===6&&!verified){
   ok.push(go.disabled&&!document.body.innerText.includes('円'))
   let P=panels[0];slide({mode:'guess',P},screen(P,mul(vec(ray),.8)));draw()
   ok.push(near(guess,.8))
  }
  if(step===6&&trace.every(Boolean)){
   for(let a of [.25,1,2,4]){
    area.value=a;area.oninput()
    let r=len(points[0])
    ok.push(near(r*r,a)&&near(dist(box.O,box.R)/box.scale,r)&&near(dist(box.O,box.B)/box.scale,r))
   }
  }
  go.click()
 }
 ok.push(new Set(steps).size===12&&ratio===1)
 enter(3)
 for(let r of [.2,.35,1,1.06,2,5]){
  change(0,[r,0]);draw()
  ok.push(near(dist(box.O,box.R)*dist(box.O,box.B)/box.scale**2,1))
 }
 enter(4);change(0,[1.06,0]);draw()
 ok.push(dist(panels[0].o,panels[1].o)<eps&&dist(screen(panels[0],points[0]),screen(panels[1],foot(points[0])))>2)
 enter(3);let d={...pickup(box.R),q:box.R};slide(d,add(box.R,[-149,0]));draw();ok.push(!document.body.innerText.includes('NaN')&&len(points[0])>0)
 enter(4);d={...pickup(box.R),q:box.R};slide(d,add(box.O,[box.S,0]));draw()
 ok.push(near(len(points[0]),1)&&near(dist(box.B,box.O),dist(box.R,box.O))&&dist(panels[0].o,panels[1].o)<eps)
 enter(7);place(mul(points[0],-.9));points[1][0]+=.08;draw()
 for(let i=7;i<=9;i++){
 let Q=aff(dual(join(...points)));ok.push(inside(panels[1],screen(panels[1],Q)))
 if(i===8)go.click()
 if(i!==9)go.click()
 }
 enter(7);place(mul(points[0],-1));draw()
 ok.push(go.textContent==='交点を近くに戻す')
 go.click();ok.push(step===7&&Math.abs(join(...points)[2])>eps)
 enter(11);angles.splice(3,3,Math.PI/2,0,-Math.PI/4);reveal=2;draw()
 ok.push(panels[0].s>Math.min(W,Ht)/7&&(!detail||polygon(angles).X.slice(0,2).every(x=>inside(detail,screen(detail,aff(x))))))
 enter(11);angles[3]=angles[0]+Math.PI-.04;reveal=3;draw()
 let z=panels[0].s;go.click();ok.push(wide&&(detail!==null||panels[0].s<=z))
 let xs=[0,.2,.62,.9,1].map(k=>{ratio=k;draw();return seek.getBoundingClientRect().left})
 ok.push(Math.max(...xs)-Math.min(...xs)<.6)
 return {ok,steps,xs}
 })
 console.log(width,JSON.stringify(test));assert(test.ok.every(Boolean));assert.deepEqual(errors,[])
 let client=await p.context().newCDPSession(p)
 await p.evaluate(()=>enter(10))
 const send=(type,ps)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:ps.map(([x,y],id)=>({x,y,id}))})
 let [x,y]=await p.evaluate(()=>{let p=panels[0],r=cv.getBoundingClientRect();return add([r.x,r.y],screen(p,[0,-1]))})
 await send('touchStart',[[x,y]]);await send('touchMove',[[x,y-40]]);await send('touchEnd',[])
 await send('touchStart',[[x,y],[x+32,y]]);await send('touchMove',[[x-30,y],[x+60,y]]);await send('touchEnd',[])
 assert(await p.evaluate(()=>count===3&&zoom>1))
 await p.close()
}
await browser.close()
