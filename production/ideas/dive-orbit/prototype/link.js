// Runs inside the gallery. Its artwork, scale functions and input handlers remain authoritative.
let covered=true,returning=false,arrival=0,loopId=0
const post=m=>parent.postMessage({from:'genkyo',...m},location.origin)
function geometry(){
 const s=metrics(-1),x=W/2+shift(-1)*s
 post({type:'geometry',cx:x-s*.69,cy:centerY,unit:s*(portrait?.81:1.02),portrait,t,
  red:[x-s*(portrait?1.10:2.42),centerY-s*.07],
  tiers:tiers.map(({r,points})=>({r,points:points.map(p=>[p[0],p[3]])}))})
}
function chromeVisible(on){
 for(const el of document.querySelectorAll('header,footer')){
  el.style.opacity=on?'1':'0';el.inert=!on
 }
}
function freeze(){
 covered=true;returning=false;clearTimeout(timer);cancelAnimationFrame(loopId);loopId=0
 cancelTap();clearSlide();anim=null;pointers.clear();down=swipe=drag=null
 chromeVisible(false);panel=focus=0;recenter(-1)
 draw();dirty=false;geometry();post({type:'time',t})
}
function requestSurface(){
 if(covered||returning||workFrame||menu.open)return
 cancelTap();pointers.clear();down=swipe=drag=null
 returning=true;audioFocus(1)
 if(z!==-1||panel||ox||oy||anim)travel(-1,0,0)
 dirty=true
}
function finishSurface(){
 freeze();post({type:'surface'})
}
function wake(){
 if(!covered&&!loopId&&!document.hidden)loopId=requestAnimationFrame(frame)
}
function relayBusy(){
 post({type:'busy',value:!!workFrame||menu.open})
}
menu.addEventListener('close',relayBusy)
new MutationObserver(relayBusy).observe(menu,{attributes:true,attributeFilter:['open']})
let pullAway=0,lastRoll=0,eligible=false
window.addEventListener('wheel',e=>{
 if(covered||returning||workFrame||menu.open||e.target!==c)return
 const now=performance.now()
 if(now-lastRoll>280){pullAway=0;eligible=z<=-.999&&now-arrival>500}
 lastRoll=now
 if(e.deltaY<0||z>-.999){eligible=false;pullAway=0}
 if(!eligible)return
 e.preventDefault();e.stopImmediatePropagation()
 pullAway+=e.deltaY*(e.deltaMode?20:1)
 if(pullAway>=155)requestSurface()
},{passive:false,capture:true})
let gap=0
c.addEventListener('pointerdown',()=>{if(pointers.size===2)gap=z<=-.999?pair()[2]:0})
c.addEventListener('pointermove',()=>{
 if(!gap||pointers.size!==2||z>-.999){gap=0;return}
 if(pair()[2]<gap*.63){gap=0;requestSurface()}
})
for(const name of ['pointerup','pointercancel'])c.addEventListener(name,()=>gap=0)
addEventListener('message',e=>{
 if(e.source!==parent||e.origin!==location.origin)return
 const m=e.data||{}
 if(m.type==='probe'&&connected)post({type:'ready'})
 if(m.type==='room'){
  $('footer').style.bottom=m.room+'px';size()
  if(covered)freeze();else geometry()
 }
 if(m.type==='arrive'&&covered){
  covered=false;returning=false;arrival=last=performance.now();dirty=true
  eligible=false;chromeVisible(true);audioFocus(0);wake()
 }
 if(m.type==='leave')requestSurface()
})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()})
function adjust(){
 if(covered){size();freeze()}
 else {size();geometry();dirty=true}
}
onresize=adjust
if(window.ResizeObserver){
 const observer=new ResizeObserver(adjust)
 observer.observe($('header'));observer.observe($('footer'))
}
// Paint the correct print atlas before the first reveal. No repeated draws underwater.
let connected=false
function announce(){
 if(connected)return
 connected=true;freeze();post({type:'ready'})
}
if(atlas.complete)announce()
else {
 atlas.addEventListener('load',announce,{once:true})
 atlas.addEventListener('error',announce,{once:true})
 setTimeout(announce,2500)
}
atlas.addEventListener('load',()=>{if(covered&&connected&&dirty)freeze()})
// Keep the last trip back to the surface interrupt-free.
for(const event of ['pointerdown','wheel','keydown','click','input']){
 addEventListener(event,e=>{
  if(!returning)return
  e.preventDefault();e.stopImmediatePropagation()
 },{capture:true,passive:false})
}
