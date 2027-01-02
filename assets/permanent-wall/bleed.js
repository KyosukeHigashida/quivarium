// 時計や操作ボタンの後ろまで絵を届かせる (iPhone・iPad)。
// iOS のブラウザは、固定した要素を見える範囲で切り落とすが、ページに置いた中身はボタンの後ろにも描く。
// そこでページを見える範囲より上下に少し長くし、長くした分だけ送った位置で止めておく。
(()=>{
 const root=document.documentElement,always=document.currentScript.dataset.always!==undefined,ios=CSS.supports('-webkit-touch-callout','none')
 const bleed=globalThis.bleed={above:0,below:0,get height(){return innerHeight+this.above+this.below}}
 if(!ios||window!==parent)return
 const hold=()=>{if(Math.abs(scrollY-bleed.above)>.5)scrollTo(0,bleed.above)}
 function fit(){
  const on=always||root.classList.contains('wall'),tall=innerWidth>innerHeight?Math.min(screen.width,screen.height):Math.max(screen.width,screen.height),gap=on?Math.max(0,tall-innerHeight):0
  bleed.above=Math.min(gap,70);bleed.below=Math.min(gap,140)
  for(const [k,v] of [['above',bleed.above],['below',bleed.below],['full',bleed.height]])gap?root.style.setProperty('--'+k,v+'px'):root.style.removeProperty('--'+k)
  if(document.body&&(gap||scrollY&&on))hold()
 }
 history.scrollRestoration='manual'
 fit();addEventListener('resize',fit);addEventListener('scroll',()=>{if(bleed.above)hold()},{passive:true})
 for(const e of ['DOMContentLoaded','load','pageshow'])addEventListener(e,()=>{if(bleed.above)hold()})
})()
