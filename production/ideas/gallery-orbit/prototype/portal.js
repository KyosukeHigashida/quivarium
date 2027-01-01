// One same-origin work at a time. The camera and its audio clock stay in the parent.
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const door=$('#door'),exitBar=$('#exitBar'),exitName=$('#exitName'),pull=$('#pull')
let workFrame=null,depth=0,goal=0,loaded=false,waitId,releaseId,doorTime=0,workIndex=-1
const chromeParts=[$('header'),$('footer'),$('#entry')]
function renderDepth(p){
 depth=p
 const reveal=S(p)
 const front=S((p-.43)/.57)
 const light=$('#light')
 light.hidden=p===0||p===1
 light.style.opacity=sin(Math.PI*p)**2
 light.style.transform='scale('+(.7+p)+')'
 c.style.transform='scale('+(1+.38*p)+')'
 c.style.opacity=1-S(p/.5)
 for(const el of chromeParts){
  el.style.opacity=1-S(p*3)
  el.inert=p>.01
 }
 door.style.opacity=front
 door.style.transform='scale('+(.76+.24*reveal)+')'
 door.style.pointerEvents=p===1?'auto':'none'
 exitBar.style.opacity=S((p-.45)/.55)
 pull.value=p
}
function advanceDoor(now){
 if(!workFrame)return
 const target=loaded?goal:Math.min(.14,goal)
 const dt=clamp(now-doorTime,0,45)
 doorTime=now
 const next=reduce.matches?target:depth+clamp(target-depth,-dt/820,dt/820)
 if(next!==depth)renderDepth(next)
 if(depth===0&&!goal){
  clearTimeout(waitId);clearTimeout(releaseId)
  workFrame.remove();workFrame=null;workIndex=-1
  door.hidden=exitBar.hidden=true
  dirty=true;last=now
  c.style.transform=c.style.opacity=''
  $('#entry').focus({preventScroll:true})
 }
}
function aim(p){
 if(!workFrame)return
 goal=clamp(p)
 clearTimeout(releaseId)
 if(goal>0&&goal<1)releaseId=setTimeout(()=>aim(goal>=.5?1:0),190)
 audioFocus(goal)
}
function retreat(){aim(0)}
function failWork(frame){
 if(workFrame!==frame)return
 retreat()
 const notice=$('#notice')
 notice.hidden=false
 setTimeout(()=>notice.hidden=true,4500)
}
function wheelBack(e,strip=false){
 if(!workFrame||e.deltaY===0)return
 const inside=e.target?.closest?.('[data-example]')
 if(!strip&&!e.ctrlKey&&(!inside||e.defaultPrevented||e.target.closest("input,select,textarea")||e.view?.scrollY>8))return
 if(depth===1&&e.deltaY<0&&!e.ctrlKey&&!strip)return
 e.preventDefault()
 aim(goal-e.deltaY*(e.deltaMode?.09:e.ctrlKey?.026:.0055))
}
function bindPinch(doc){
 const gap=ts=>Math.hypot(ts[0].clientX-ts[1].clientX,ts[0].clientY-ts[1].clientY)
 let start=0,initial=0
 const opts={capture:true,passive:false}
 doc.addEventListener('touchstart',e=>{
  if(e.touches.length!==2)return
  start=gap(e.touches);initial=goal
 },opts)
 doc.addEventListener('touchmove',e=>{
  if(!start||e.touches.length!==2)return
  const diff=Math.log(gap(e.touches)/start)
  if(initial===1&&diff>-.04)return
  e.preventDefault();e.stopPropagation()
  aim(initial+diff*1.7)
  clearTimeout(releaseId)
 },opts)
 const end=()=>{if(start){start=0;aim(goal<.64?0:1)}}
 doc.addEventListener('touchend',end,true)
 doc.addEventListener('touchcancel',end,true)
}
function enter(i,progress=1){
 if(workFrame){aim(progress);return}
 clearSlide()
 const item=catalog[i]
 if(!item.id){leave(item.url,i);return}
 cancelTap();anim=null;focus=i%3;panel=Math.floor(i/3)
 recenter(2);draw()
 const frame=document.createElement('iframe')
 workFrame=frame;workIndex=i;loaded=false;doorTime=performance.now()
 frame.title=item.title;frame.allow='fullscreen; autoplay'
 exitName.textContent=item.title+'　…'
 door.hidden=exitBar.hidden=false
 renderDepth(0);aim(progress)
 waitId=setTimeout(()=>failWork(frame),15000)
 frame.onload=()=>{
  if(frame!==workFrame)return
  const doc=frame.contentDocument
  if(!doc||!doc.querySelector('[data-example]'))return failWork(frame)
  const win=frame.contentWindow
  win.addEventListener('wheel',e=>wheelBack(e),{passive:false})
  win.addEventListener('keydown',e=>{if(e.key==='Escape'&&!doc.fullscreenElement)retreat()})
  bindPinch(doc)
  doc.addEventListener('click',e=>{
   const a=e.target.closest('a')
   if(!a||a.origin!==location.origin)return
   if(a.pathname==='/'||a.classList.contains('back')){e.preventDefault();retreat()}
   else if(a.pathname!==win.location.pathname){a.target='_blank';a.rel='noopener'}
  },true)
  function check(){
   if(workFrame!==frame)return
   if(doc.querySelector('#work-error:not([hidden])'))return failWork(frame)
   if(!doc.documentElement.dataset.mounted){setTimeout(check,50);return}
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(workFrame!==frame)return
    clearTimeout(waitId);loaded=true;exitName.textContent=item.title
   }))
  }
  check()
 }
 frame.src=item.url+'?embedded=1'
 door.append(frame)
}
$('#retreat').onclick=retreat
exitBar.addEventListener('wheel',e=>wheelBack(e,true),{passive:false})
bindPinch(exitBar)
pull.oninput=()=>{aim(+pull.value);clearTimeout(releaseId)}
pull.onchange=()=>aim(+pull.value<.65?0:1)
function zoomTo(value){
 if(value>2){
  if(!workFrame)enter(panel*3+(z<1.7?focus:nearest()),value-2)
  else aim(value-2)
 }else if(workFrame)retreat()
 else recenter(value)
}
function zoomBy(ratio,x,y){
 if(workFrame){aim(goal+Math.log(ratio)*1.7);return}
 const k=metrics(z)*ratio
 if(k>near&&ratio>1&&z>=1.98){
  const gain=Math.log(k/near)*1.7
  enter(panel*3+nearest(),gain>.45?1:clamp(gain));return
 }
 at(distance(k),x,y)
}
