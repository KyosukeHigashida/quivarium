'use strict'
// Counts are drawn on the same scale first. The area of a column is always
// its probability times one common screen factor for both distributions.
function pairFrame(n,t,w,h){
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
 const center=smooth(t),scale=smooth(t-1),overlay=smooth(t-2)
 const spread=Math.sqrt(n)/2,raw=w/19,end=w/10.8,base=h-52
 const x=w/2+(n/2-8)*raw*(1-center)
 const pitch=raw+(end/spread-raw)*scale
 const area=raw*h*.76*(1-overlay)+end*(base-h*.525-6)/.4*overlay
 const floor=(n===4?h*.385:h*.835)*(1-overlay)+base*overlay
 return {x,pitch,floor,unit:pitch*spread,area,overlay}
}
if(typeof module!=='undefined')module.exports={pairFrame}
let comparing=false,progress=0,destination=0
const comparisonText=[
 ['どっちの山が<br>広い？','同じ箱幅で比べよう。棒の面積が入る確率。','中心をそろえる'],
 ['中心をそろえると？','金から緑までが広がり。上は右1回分、下は2回分。','広がりをそろえる'],
 ['高さも<br>重なるかな？','上の棒を横に広げ、面積を保つぶん低くした。','山を重ねる'],
 ['てっぺんが、<br>ほぼ重なった。','中央の棒は、幅も入る確率もほぼ半分。だから高さが近い。','16段から続ける']
]
function comparisonUI(){
 const i=Math.floor(progress), [title,hint,action]=comparisonText[i]
 const key=i+'/'+figures+'/'+(progress===0)
 if($('#alignPanel').dataset.step!==key){
  $('#alignPanel').dataset.step=key
  $('h1').innerHTML=title;writeLead(hint)
  $('#alignStep').textContent=action
  $('#priorStep').textContent=progress>0?'ひとつ戻す':'盤に戻る'
  $('#alignRead').textContent=i===3?'中央の確率　4段 37.50%　16段 19.64%':'広がり　4段は右1回分　16段は右2回分'
 }
 $('#align').value=Math.round(progress*100)
 $('#align').setAttribute('aria-valuetext',['右の回数','中心が一致','広がりも一致','重ねた山'][i])
 cv.setAttribute('aria-label','4段と16段の比較。'+hint+' 左右キーで進む、戻る。')
 $('#alignStep').setAttribute('aria-disabled',String(destination!==progress))
 $('#motion').hidden=$('#next').hidden=$('#caption').hidden=$('#axis').hidden=true
 dirty=true
}
function setComparison(t,instant=false){
 destination=clamp(t,0,3)
 if(instant||reduced||paused)progress=destination
 comparisonUI()
}
function enterComparison(){
 growing=false;comparing=true
 $('#depthPanel').hidden=true;$('#alignPanel').hidden=false
 $('#alignPanel').removeAttribute('data-step')
 setComparison(0,true)
 $('#alignStep').focus({preventScroll:true})
}
function exitComparison(continueFrom16=false){
 comparing=false;$('#depthPanel').hidden=false;$('#alignPanel').hidden=true
 if(continueFrom16){
  targetZ=0;inspectBar=8;depthN=16;prevN=16;previousBar=8
  barSelected=showLine=false;lineFade=0;pairTween=transition=1
  $('#depth').value=depths.indexOf(16)
  example=null
 }
 status();depth(true)
 $(continueFrom16?'#grow':'#pair').focus({preventScroll:true})
}
function animateComparison(dt){
 if(progress===destination||pointer?.action==='align')return
 const d=destination-progress
 progress+=Math.sign(d)*Math.min(Math.abs(d),dt/.98)
 if(Math.abs(destination-progress)<1e-6)progress=destination
 comparisonUI()
}
function bindCompare(){
 $('#pair').onclick=enterComparison
 $('#align').oninput=e=>setComparison(+e.target.value/100,true)
 $('#priorStep').onclick=()=>progress===0?exitComparison():setComparison(Math.ceil(progress)-1)
 $('#alignStep').onclick=()=>{
  if(destination!==progress)return
  if(progress===3)exitComparison(true)
  else setComparison(Math.floor(progress)+1)
 }
 $('#spreadHelp').onclick=()=>{
  $('dialog').showModal();chapter(2)
  const note=$('#spreadNote');note.open=true;note.scrollIntoView({block:'start'})
 }
}
function drawComparison(){
 const a=pairFrame(4,progress,W,H),b=pairFrame(16,progress,W,H),u=a.overlay
 const guide=(x,y,v,c)=>{if(y>=v)return;ctx.save();ctx.setLineDash([3,5]);line(x,y,x,v,c,1.25);ctx.restore()}
 guide(b.x,a.floor+30,b.floor,gold+'99')
 guide(b.x+b.unit,a.floor+30,b.floor,mint+'99')
 for(const [n,f] of [[16,b],[4,a]]){
  const {x,pitch,floor,area,unit}=f, law=laws[depths.indexOf(n)]
  const height=k=>area*law[k]/pitch
  const peak=floor-height(n/2)
  const fill=ctx.createLinearGradient(0,peak,0,floor)
  fill.addColorStop(0,n===4?'#efcb86a6':'#94e7d4bb');fill.addColorStop(1,n===4?'#ae73282e':'#288c8333')
  ctx.save()
  line(5,floor,W-5,floor,'#d6ddc899')
  for(let k=0;k<=n;k++){
   const l=x+(k-n/2-.5)*pitch,y=floor-height(k)
   ctx.globalAlpha=n===4?1-u*.91:1
   ctx.fillStyle=fill;ctx.fillRect(l,y,pitch,height(k))
   ctx.globalAlpha=n===4?1-u*.92:1
   line(l,y,l,floor,'#072b2ba6',1)
   ctx.globalAlpha=1
   if(n===16)line(l,y,l+pitch,y,mint,1.2)
  }
  if(n===4){
   ctx.beginPath()
   for(let k=0;k<=4;k++){
    const l=x+(k-2.5)*pitch,y=floor-height(k)
    ctx.lineTo(l,y);ctx.lineTo(l+pitch,y)
   }
   stroke(gold,1.8)
  }
  ctx.globalAlpha=Math.max(0,1-5*u)
  if(n===4&&progress<.9){
   ctx.save()
   ctx.globalAlpha=clamp(1-progress/.75,0,1)
   const lx=W*.57, ly=peak+H*.115
   line(x+pitch*.46,ly,lx-8,ly,gold+'88')
   label('中央は16通り中6通り',lx,ly,gold,W<375?11:14,'left')
   ctx.restore()
  }
  const margin=W<430?10:18
  label(n+'段',margin,floor-H*.29,n===4?gold:mint,15,'left')
  ctx.restore()
  if(u<.2){
   ctx.save();ctx.globalAlpha=Math.max(0,1-5*u)
   label('右'+n/2+'回',x-7,floor+19,gold,13,'right')
   label('右'+(n/2+Math.sqrt(n)/2)+'回',x+unit+7,floor+19,mint,13,'left')
   ctx.restore()
  }
  ctx.save()
  if(n===4)ctx.globalAlpha=Math.max(0,1-5*u)
  for(const [pos,c] of [[x,gold],[x+unit,mint]]){
   line(pos,floor,pos,floor+12,c,1.3);dot(pos,floor+16,3.2,c)
  }
  line(x,floor+16,x+unit,floor+16,mint,1.6)
  ctx.restore()
 }
 if(u>0){
  ctx.save();ctx.globalAlpha=u
  const y=H*.28
  line(mid-76,y,mid-53,y,gold,2);label('4段',mid-44,y,gold,15,'left')
  line(mid+16,y,mid+39,y,mint,2);label('16段',mid+48,y,mint,15,'left')
  ctx.restore()
 }
}
