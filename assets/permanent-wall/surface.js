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
// もう片方のページは、手の空いたときに重ねて用意し、あとは使い回す。渡る瞬間に読み込みで止まらないため
function invite(){
 if(guest)return
 guest=document.createElement('iframe');guest.dataset.water='';guest.src=page[own==='wall'?'entrance':'wall'];guest.title=own==='wall'?'Quivarium の入口':'常設展';guest.allow='fullscreen; autoplay'
 guest.style.cssText=`position:fixed;inset:0;width:100%;height:100%;border:0;background:none;z-index:${own==='wall'?0:5};visibility:hidden;pointer-events:none`
 document.body.append(guest)
}
function move(to){
 busy=true;invite()
 const opening=to==='wall',html=document.documentElement,shade=own==='wall'?document.querySelector('#wall'):guest
 const quiet=on=>(own==='wall'?html:guest.contentDocument?.querySelector('#wall')&&guest.contentDocument.documentElement)?.classList?.toggle('crossing',on) // 渡る間は壁の見出しを隠す
 let start=0,open=0,x,y,full
 const done=()=>{
  const {E,W}=api();at=to;busy=false;W.hole(null);E.hole(null)
  if(opening){E.sleep(true);quiet(false);if(own==='wall')guest.style.visibility='hidden'}
  else{W.freeze();E.chrome(true);E.ring();shade.style.visibility='hidden';if(own==='wall')html.classList.add('away')}
  const top=own!==to;guest.style.pointerEvents=top?'':'none'
  if(top){titles[to]=guest.contentDocument.title;guest.contentWindow.focus()}
  if(opening)W.route();(opening?W:E).focus()
  if(!history.state?.work)document.title=titles[to]
  if(track&&wanted()!==at)move(wanted()) // 動いている間に「戻る」が押されていたら、そちらへ
 }
 const frame=now=>{
  start||=now;const t=(now-start)/1000,{E,W}=api()
  if(t>8&&!open){location.assign(page[to]);return} // 用意ができなければ、普通のページ移動にする
  if(!open&&E&&W?.prepared){
   open=now;[x,y]=E.origin();full=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))+60
   quiet(true);E.chrome(false);E.sleep(false);W.hole([x,y,opening?0:full,[0,0,0,0],[0,0,0,0]])
   html.classList.remove('away');guest.style.visibility=shade.style.visibility=''
   if(opening)W.rise(x,y);else W.sink(x,y)
  }
  if(open){
   // 開く前に小さな輪が広がり、そこから水面がひらく。閉じるときは逆に、輪が点へ集まる
   const s=(now-open)/1000,k=clamp((s-(opening?.32:.2))/1.7),u=opening?k:1-k
   const R=full*(opening?u*u*(2.2-1.2*u):Math.pow(u,1.7)*(1.25-.25*u)),near=opening?Math.min(1,s/.32):1
   const fade=S((1-R/full)*5)*S(s*6),spread=opening?near:Math.min(1,.25+R/120)
   W.hole([x,y,R,[0,9,23,43].map((d,i)=>Math.max(R+d*spread,opening?near*[7,18,32,49][i]:0)),[.95,.7,.45,.25].map(a=>a*fade)]);E.hole([x,y,R])
   if(k===1){done();return}
  }
  requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
if(!box){
 if(ready())setTimeout(()=>{if(ready()&&!busy)invite()},own==='wall'?5000:900)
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
