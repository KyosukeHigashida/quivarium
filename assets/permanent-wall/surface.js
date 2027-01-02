// 入口の水面と常設展の壁を、大きな波紋でつなぐ。曲水をタップしたときの波を大きくしたもので、
// 「常設展」の赤い点から広がって壁に変わり、戻るときは壁のロゴから広がって水面に変わる。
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
 guest.style.cssText=`position:absolute;inset:0;width:100%;height:var(--full,100%);border:0;background:none;z-index:${own==='wall'?0:5};visibility:hidden;pointer-events:none`
 guest.addEventListener('load',share);document.body.append(guest)
}
function move(to){
 busy=true;invite()
 const opening=to==='wall',html=document.documentElement,shade=own==='wall'?document.querySelector('#wall'):guest
 const quiet=on=>(own==='wall'?html:guest.contentDocument?.querySelector('#wall')&&guest.contentDocument.documentElement)?.classList?.toggle('crossing',on) // 渡る間は壁の見出しを隠す
 let start=0,open=0,x,y,full,scale,tall
 const done=()=>{
  const {E,W}=api();at=to;busy=false;W.hole(null);E.hole(null)
  if(opening){E.sleep(true);quiet(false);if(own==='wall')guest.style.visibility='hidden'}
  else{W.freeze();shade.style.visibility='hidden';if(own==='wall')html.classList.add('away')}
  tint()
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
   open=now;share();[x,y]=(opening?E:W).origin();tall=globalThis.bleed?.height??innerHeight;full=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,tall-y))
   scale=Math.max(.8,Math.min(1.6,Math.min(innerWidth,innerHeight)/620)) // 波長と幅。広い画面では大きな波にする
   W.sand(...E.paper);quiet(true);E.chrome(!opening);E.sleep(false);W.hole([x,y,0,[opening?1:-1,86*scale,62*scale,0]])
   html.classList.remove('away');guest.style.visibility=shade.style.visibility=''
   if(opening){E.ring();W.rise(x,y)}else W.sink()
  }
  if(open){
   // 立ち上がりはゆっくり、そのあとは水の波のようにほぼ一定の速さで、画面の外まで抜ける
   const s=(now-open)/1000,w=62*scale,k=clamp((s-.12)/1.9),R=(full+w*2.4)*(k<.3?1.961*k*k:.1765+(k-.3)*1.1765)
   W.hole([x,y,R,[opening?1:-1,86*scale,w,S(s*2.2)]]);E.hole(opening?[x,y,R+w*2*S(R/w)]:null)
   if(k>.5)tint(to)
   if(k===1){done();return}
  }
  requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
const COLOR={entrance:'#f1eee4',wall:'#0d090c'}
// 画面の端の帯 (時計や操作ボタンの後ろ) も、いま見えているページの色にする
function tint(color=at){
 color=COLOR[color]??color;let m=document.querySelector('meta[name=theme-color]');if(!m){m=document.createElement('meta');m.name='theme-color';document.head.append(m)}
 if(m.content!==color)m.content=color;document.documentElement.style.background=color;if(own==='entrance')document.body.style.background=color
}
// 枠の中では端の余白が分からないので、親が測って渡す
function share(){
 const s=document.createElement('i');s.style.cssText='position:fixed;visibility:hidden;padding:var(--top-edge) 0 var(--bottom-edge)';document.body.append(s)
 const c=getComputedStyle(s),r=guest?.contentDocument?.documentElement;r?.style.setProperty('--top-edge',c.paddingTop);r?.style.setProperty('--bottom-edge',c.paddingBottom);r?.style.setProperty('--below',(globalThis.bleed?.below??0)+'px');s.remove();if(at==='entrance')api().W?.refresh?.()
}
if(!box){
 if(own==='entrance'||ready())tint()
 addEventListener('resize',share)
 if(ready())setTimeout(()=>{if(ready()&&!busy)invite()},own==='wall'?5000:900)
 globalThis.water={go,tint,get at(){return at},get busy(){return busy}}
 addEventListener('popstate',()=>{
  const to=wanted()
  // 作品から「戻る」で壁を飛び越えて入口まで来てしまったら、壁に留まる (iOS のブラウザは履歴を飛ばすことがある)
  if(!busy&&to==='entrance'&&own===to&&at==='wall'&&['enter','inside'].includes(api().W?.state.phase)){history.forward();return}
  pushed=to!==own;if(!busy&&to!==at)ready()||guest?move(to):location.reload()})
}
// 入口の「常設展」と壁のロゴは波紋で渡る。枠の中のほかのリンクは、ページごと移る
document.addEventListener('click',e=>{
 const a=e.target.closest?.('a[href]');if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.target)return
 const to=a.href.split('#')[0]===page.wall?'wall':a.href===page.entrance?'entrance':null,w=(box??globalThis).water
 if(to&&to!==own&&ready()){e.preventDefault();if(!w.busy)w.go(to)}
 else if(box){e.preventDefault();parent.location.assign(a.href)}
})
