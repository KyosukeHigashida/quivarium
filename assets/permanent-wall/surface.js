// 入口の水面と常設展の壁を、一つの波紋でつなぐ。「常設展」の赤い点から水面がひらいて壁が見え、
// 戻るときは同じ点へ閉じて、灯りが赤い点に、魚が川に帰る。
// 先に開いたページが親になり、もう片方を枠で重ねる。住所と履歴は親のものを使う。
const own=document.querySelector('#wall')?'wall':'entrance',page={entrance:new URL('../../',import.meta.url).href,wall:new URL('../../permanent.html',import.meta.url).href}
let box=null;try{box=window.frameElement?.dataset.water!==undefined?parent:null}catch{}
const still=matchMedia('(prefers-reduced-motion:reduce)'),clamp=x=>Math.max(0,Math.min(1,x)),S=x=>{x=clamp(x);return x*x*(3-2*x)}
const capable=box||own==='wall'||(()=>{try{const gl=document.createElement('canvas').getContext('webgl2');gl?.getExtension('WEBGL_lose_context')?.loseContext();return !!gl}catch{return false}})()
export const ready=()=>!!(capable&&!still.matches&&(own==='entrance'||document.documentElement.classList.contains('wall')))
if(capable&&!box&&own==='entrance')for(const url of ['wall.js','figures.js','wall.css','shippori-mincho.woff2','../../permanent.html'])fetch(new URL(url,import.meta.url)).catch(()=>{}) // 壁の部品を先に読んでおく

const titles={[own]:document.title}
let at=own,guest=null,busy=false,pushed=false,track=true
const api=()=>({E:own==='entrance'?globalThis.entrance:guest?.contentWindow?.entrance,W:own==='wall'?globalThis.permanentWall:guest?.contentWindow?.permanentWall})
const wanted=()=>history.state?.work||/\/permanent\.html$/.test(location.pathname)?'wall':'entrance'
function go(to){
 if(busy||to===at)return
 if(to===own&&pushed){history.back();return}
 if(to!==own)try{
  if(own==='entrance'&&!document.querySelector('base')){const b=document.createElement('base');b.href=page.entrance;document.head.prepend(b)} // 住所が変わっても、部品は元の場所から読む
  history.pushState({pane:to},'',page[to]);pushed=true
 }catch{track=false}
 move(to)
}
function move(to){
 busy=true
 if(!guest){
  guest=document.createElement('iframe');guest.dataset.water='';guest.src=page[own==='wall'?'entrance':'wall'];guest.title=own==='wall'?'Quivarium の入口':'常設展';guest.allow='fullscreen; autoplay'
  guest.style.cssText=`position:fixed;inset:0;width:100%;height:100%;border:0;background:none;z-index:${own==='wall'?0:5};pointer-events:none;clip-path:${own==='wall'?'none':'circle(0px)'}`
  document.body.append(guest)
 }
 const rings=document.createElement('canvas'),c=rings.getContext('2d'),D=Math.min(2,devicePixelRatio||1),opening=to==='wall'
 rings.width=innerWidth*D;rings.height=innerHeight*D;rings.style.cssText=`position:fixed;inset:0;width:${innerWidth}px;height:${innerHeight}px;z-index:6;pointer-events:none`
 document.body.append(rings)
 const shade=own==='wall'?document.querySelector('#wall'):guest,html=document.documentElement
 let start=0,open=0
 const quiet=on=>(own==='wall'?html:guest?.contentDocument?.querySelector('#wall')&&guest.contentDocument.documentElement)?.classList?.toggle('crossing',on) // 渡る間は壁の見出しを隠す
 quiet(true)
 const done=()=>{
  const {E,W}=api();rings.remove();at=to;busy=false
  if(opening){
   shade.style.clipPath=shade.style.visibility='';E.hole(null);E.sleep(true)
   if(own==='wall'){html.classList.remove('crossing','away');guest.remove();guest=null}
   else{quiet(false);guest.style.pointerEvents='';titles.wall=guest.contentDocument.title}
   W.route();W.focus()
  }else{
   E.hole(null);E.chrome(true);E.ring()
   if(own==='entrance'){guest.remove();guest=null;E.focus()}
   else{shade.style.clipPath='';shade.style.visibility='hidden';html.classList.add('away');W.freeze();guest.style.pointerEvents='';titles.entrance=guest.contentDocument.title;guest.contentWindow.focus();E.focus()}
  }
  if(!history.state?.work)document.title=titles[to]
  if(track&&wanted()!==at)move(wanted()) // 動いている間に「戻る」が押されていたら、そちらへ
 }
 const frame=now=>{
  start||=now;const t=(now-start)/1000,{E,W}=api()
  if(t>8&&!open){location.assign(page[to]);return} // 用意ができなければ、普通のページ移動にする
  if(W&&!open)quiet(true)
  if(E&&t<.4){E.chrome(false);E.sleep(false)}
  const o=E?.origin()
  if(!open&&E&&W?.lettered&&t>(opening?.45:.1)){
   open=now;E.chrome(false);E.sleep(false)
   if(own==='wall'&&opening){shade.style.visibility='';html.classList.remove('away')}
   if(opening)W.rise(...o);else W.sink(...o)
  }
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,rings.width,rings.height);c.setTransform(D,0,0,D,0,0)
  if(o){
   const [x,y]=o,full=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))+60
   const k=open?clamp((now-open-(opening?0:250))/(opening?1750:1650)):0,u=opening?k:1-k
   const R=!open?(opening?0:full):full*(opening?u*u*(2.2-1.2*u):Math.pow(u,1.7)*(1.25-.25*u))
   if(open){shade.style.clipPath=`circle(${R}px at ${x}px ${y}px)`;E.hole([x,y,R])}
   const fade=S((1-R/full)*5)*S(t*3),wake=150*Math.min(1,t*1.4)
   if(open||opening)for(let i=0;i<4;i++){
    const r=open?R+[0,9,23,43][i]*(opening?1:Math.min(1,.25+R/120)):wake*(1-i*.23)-4,a=(open?[.95,.7,.45,.25][i]:.6*(1-i*.2))*fade
    if(r<=0||a<=0)continue
    for(const [q,w,s,m] of [[0,1.1,'#fffdf4',1],[1.6,.8,'#8d8062',.8]]){c.globalAlpha=a*m;c.lineWidth=w;c.strokeStyle=s;c.beginPath();c.arc(x,y,r+q,0,7);c.stroke()}
   }
   if(k===1){done();return}
  }
  requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
if(!box){
 globalThis.water={go,get at(){return at},get busy(){return busy}}
 addEventListener('popstate',()=>{const to=wanted();pushed=to!==own;if(!busy&&to!==at)ready()||guest?move(to):location.reload()})
}
// 入口の「常設展」と壁のロゴは波紋で渡る。枠の中のほかのリンクは、ページごと移る
document.addEventListener('click',e=>{
 const a=e.target.closest?.('a[href]');if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.target)return
 const to=a.href.split('#')[0]===page.wall?'wall':a.href===page.entrance?'entrance':null,w=(box??globalThis).water
 if(to&&to!==own&&ready()){e.preventDefault();if(!w.busy)w.go(to)}
 else if(box){e.preventDefault();parent.location.assign(a.href)}
})
