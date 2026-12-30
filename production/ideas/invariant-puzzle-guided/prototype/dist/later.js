'use strict'
const Later=(()=>{
 const lessons=[
 ['三枚を回す','ここからは 3 × 3 の盤。空きを一周させると、三枚はどう動くだろう。','なぜ三枚を回すの？','空きが元の席に戻るので、同じ操作を続けて使えます。逆に回せば、三枚は反対の席へ進みます。次は、離れた駒をこの一周に参加させます。'],
 ['離れた一枚を運ぶ','駒を中央へ運び、右下を一周して、来た道を戻ります。動いたままなのは、どの駒だろう。','なぜほかの駒は戻る？','一周の直前、中央・下・右に赤と青の三枚が集まります。一周で変わるのは、この三席だけ。帰りは行きの動きを逆順にたどるので、ほかの駒は元の席に戻ります。'],
 ['一枚ずつ帰す','青い二席を借りて、駒を一枚ずつ自分の席へ。先に帰した駒は、崩れないだろうか。','どの駒も帰せる？','どの席も、6 と 8 の席と一緒に回せます。まず目当ての駒を青い席へ移し、次に、帰したい席と青い二席で回します。向きを選べば必ず帰せて、ほかの席は元通りです。'],
 ['残る二枚は、どちら？','3 × 3 では、完成形も一つ余ります。見るのは、はじめの並びが完成形と同じかどうか。','なぜ、同じなら必ず解ける？','空きを右下へ戻し、六枚を一枚ずつ帰すと、残るのは 6 と 8 だけです。順番どおりなら輪は九つ、逆なら二枚が一つの輪になって八つ。偶数か奇数かは動かしても変わらないので、はじめが完成形と同じなら、逆になることはありません。']
 ]
 let guess=null,taken=null,route7=null
 let k,s,x,at,limit,frame,prev,playing,variant,base,back,board,hold
 const xy=i=>[86+i%3*144,86+Math.floor(i/3)*144]
 function stop(){cancelAnimationFrame(frame);playing=false}
 function buttons(){
  const layer=$('choose');layer.replaceChildren()
  for(const i of Solve.goal){const b=document.createElement('button');b.dataset.idx=i;b.disabled=true;layer.append(b)}
 }
 function load(auto){
  stop();pull=null;at=0;guess=null;$('hint').textContent=''
  if(k===5){
   s=Solve.demo(4,back)
  }else if(k===6)s=Solve.demo(x)
  else if(k===7)s=Solve.plan(board,x)
  else s=Solve.plan(variant?swap(base,base.indexOf(0),base.indexOf(1)):base)
  limit=s.states.length-1
  if(taken&&!variant){s=taken;limit=s.states.length-1;at=limit}
  $('step').disabled=!limit
  $('scrub').max=limit||1;$('scrub').disabled=!limit
  $('run').disabled=!limit
  buttons()
  const parts=$('parts');parts.replaceChildren()
  function add(name,click){const b=document.createElement('button');b.textContent=name;b.onclick=click;parts.append(b)}
  if(k===8)for(const choice of [false,true])add(choice?'1 と 2 を交換した並び':'元の並び',()=>{variant=choice;load(false)})
  else for(const p of s.parts)add(p.name,()=>{at=p.from;play(p.to)})
  if(k===8)$('versus').innerHTML=compare(s.states[0],'はじめ')
  $('versus').hidden=k!==8
  parts.hidden=k===5||k===7&&!limit
  if(auto&&limit)play(k===5?1:s.parts[0].to);else paint()
 }
 function play(to=limit){
  stop();if(at>=to)at=0
  if(reduced){at=to;paint();return}
  playing=true;prev=performance.now();hold=at===0?230:0
  function tick(now){
   const dt=Math.min(80,now-prev);prev=now
   if(hold>0)hold-=dt
   else{
    const old=at
    at=Math.min(to,at+dt/(k===5?740:k===6?540:k===7?380:245))
    const boundary=s.parts.find(p=>old<p.to&&at>=p.to)
    if(boundary){at=boundary.to;hold=k<7?800:360}
    if(at>=to)stop()
    paint()
   }
   if(playing)frame=requestAnimationFrame(tick)
  }
  paint();frame=requestAnimationFrame(tick)
 }
 function paint(){
  const j=Math.floor(at),a=s.states[j],b=s.states[j+1]||a,u=ease(at-j),end=at===limit,now=u<.5?a:b,strings=net(a,b,at-j)
  const pi=Math.max(0,s.parts.findIndex(p=>p.to>=at)),part=s.parts[pi],focus=k===8?end?-1:part?.x:x
  let g='',tiles='',faces=''
  const trio=[focus,5,7],z0=a.indexOf(8),hole=b.indexOf(8)
  const still=!playing&&!pull,next1=at<limit?s.states[Math.min(limit,j+1)].indexOf(8):-1
  for(const i of Solve.goal){
   const [cx,cy]=xy(i),active=k<7?trio.includes(i):[5,7].includes(i)
   g+='<rect x="'+(cx-72)+'" y="'+(cy-72)+'" width="144" height="144" fill="'+(active?'#e1e5f1':i%2?'#deded7':'#eeede7')+'"/>'
   if(i===8)continue
   const start=xy(a.indexOf(i)),dest=xy(b.indexOf(i)),pt=start.map((v,h)=>lerp(v,dest[h],u))
   const [xx,yy]=pt,hot=focus===i,accent=hot?red:k<7&&[5,7].includes(i)?blue:ink
   const selectable=k===6&&Solve.targets.includes(i)&&i!==4||k===7&&Solve.targets.includes(i)&&board[i]!==i
   tiles+='<g transform="translate('+xx+' '+yy+')"><rect x="-69" y="-69" width="138" height="138" fill="#fffffc" stroke="'+(hot?red:'#b9bbb2')+'" stroke-width="'+(hot?1.6:1)+'"/>'
   faces+=dot(pt,23,accent)+label(pt,i+1,24,paper)
   if(selectable&&!playing&&at===0)tiles+='<path d="M-10 37H10" stroke="'+accent+'" stroke-width="2"/>'
   if(still&&Number.isInteger(at)&&a[next1]===i){
    const w=Math.atan2(Math.floor(z0/3)-Math.floor(next1/3),z0%3-next1%3)*180/Math.PI
    tiles+='<path transform="rotate('+w+')" d="M51 -9L60 0L51 9" fill="none" stroke="'+blue+'" stroke-width="2"/>'
   }
   tiles+='</g>'
  }
  let overlay=''
  for(let i=0;i<8;i++){
   const [cx,cy]=xy(i)
   const fixed=k>=7&&[5,7].includes(i)
   if(fixed)overlay+='<rect x="'+(cx-68)+'" y="'+(cy-68)+'" width="136" height="136" fill="none" stroke="'+blue+'"/>'
   overlay+=label([cx-49,cy-49],i+1,17,fixed?blue:'#686960')
  }
  if(k<=6&&!end){
   // Each segment leaves the vacancy's trail. The return erases it in reverse.
   const n=s.parts[0].to,route=(from,to,f,c)=>{
    const pts=[]
    for(let h=from;h<=to;h++){
     const p=xy(s.states[h].indexOf(8))
     if(h>f){if(pts.length)pts.push(p.map((v,l)=>lerp(pts.at(-1)[l],v,f-h+1)));break}
     pts.push(p)
    }
    return pts.length>1?'<path d="'+line(pts)+'" fill="none" stroke="'+c+'" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round"/>':''
   }
   if(k===6)overlay+=route(0,n,Math.min(at,n,limit-at),'#777970')
   const h=k===6?n:0
   if(at>=h&&at<=h+4)overlay+=route(h,h+4,at,red)
  }
  const z=xy(a.indexOf(8)).map((v,l)=>lerp(v,xy(b.indexOf(8))[l],u))
  document.querySelector('#machine svg').innerHTML=g+tiles+overlay+strings(focus,trio,end)+faces+dot(z,5,blue)
  const r=$('scrub');r.value=at;r.style.setProperty('--at',(limit?100*at/limit:0)+'%')
  set('run',playing?'停止':end?'再生':at?'再開':'開始')
  const title=k===8?end?'残ったのは、6 と 8 の二席。':'まず、ほかの六枚を帰す。':k===7&&!limit?'六枚とも帰った。':part?.name||''
  set('status',title)
  const n=s.parts[0]?.to,good=Solve.sign(s.states[0])===1
  let result='',hint=''
  $('step').hidden=k===5
  $('alt').hidden=k===8&&end
  const next=s.parts.find(p=>p.to>at),checkpoint=s.parts.filter(p=>p.to<=at).at(-1)?.to||0
  let advance=''
  if(k===5){
   for(const btn of $('choose').children)btn.disabled=true
   result=end?'5・6・8 の紐が、一つの輪になった。':''
   hint=end?'逆向きに回すと、同じ三枚が反対へ進む。':'矢じりのついた駒を、空きへすべらせよう。'
   advance='次の一手'
  }else if(k===6){
   result=end?'つながったのは '+(x+1)+'・6・8 だけ。':''
   hint=end?'ほかの駒は、どれも自分の席で小さな輪に戻った。別の駒でも試そう。':at>=limit-n?'来た道を逆にたどると、ほかの駒が自分の席へ帰っていく。':at>=n?'三枚が集まった。ここで右下を一周。':'下線の駒を押すと、運ぶ駒を選べる。'
   advance=next?.name
   for(const btn of $('choose').children){
    const v=now[+btn.dataset.idx]
    btn.disabled=playing||!Solve.targets.includes(v)||v===4
    btn.setAttribute('aria-label',v===8?'空き':(v+1)+' を運ぶ')
    btn.onclick=()=>{x=v;load(true)}
   }
  }else if(k===7){
   const done=Solve.targets.filter(i=>s.states[checkpoint][i]===i).length
   const seat=limit?s.states[checkpoint].indexOf(x)+1:0
   result='帰った駒　'+done+' / 6 枚'
   hint=!limit?'残るのは青い二席。':end?(x+1)+' が帰った。先に帰った駒も、席を守っている。':checkpoint?'駒 '+(x+1)+' は青い '+seat+' の席。次は '+(x+1)+' の席へ。':s.parts.length===1?'青い席から '+(x+1)+' を自分の席へ。':'下線の駒を押して選ぼう。まず青い席に移す。'
   advance=end?'次の一枚へ':next?.name
   for(const btn of $('choose').children){
    const i=+btn.dataset.idx,v=board[i],dest=checkpoint>0&&i===x
    btn.disabled=playing||end||(at===0?!Solve.targets.includes(v)||v===i:!dest)
    btn.onclick=()=>{if(at===0){x=v;load(true)}else play(next.to)}
   }
  }else{
   const right=good?'順番どおり':'二枚が逆'
   result=end?right+'。輪は'+(good?'九つ。':'八つ。'):'はじめは、完成形と'+(good?'同じ。':'違う。')
   hint=end?(good?'完成形と同じ並びから始めたので、必ずここに着く。':'6 と 8 が一つの輪になったまま。はじめから完成形と違っていた。'):guess===null?'最後に残る二枚を予想して、確かめよう。':'予想は「'+(guess?'順番どおり':'二枚が逆')+'」。六枚を帰して確かめよう。'
   advance='六枚を帰す'
   for(const b of $('choose').children)b.disabled=true
   for(const b of $('decision').children)b.setAttribute('aria-pressed',guess!==null&&guess===(b.dataset.good==='true'))
  }
  if(!playing&&!pull||!$('hint').textContent||k<8&&Number.isInteger(at)){set('outcome',result);set('hint',hint)}
  // Whatever the chapter, the marked tile can be dragged or pressed.
  for(const btn of $('choose').children){
   const i=+btn.dataset.idx,grip=!playing&&i===next1&&(pull||Number.isInteger(at))
   btn.classList.toggle('grip',grip)
   if(grip&&btn.disabled){btn.disabled=false;btn.setAttribute('aria-label',(a[i]+1)+' を動かす');btn.onclick=one}
  }
  $('forward').hidden=playing
  Array.from($('parts').children).forEach((v,i)=>v.setAttribute('aria-pressed',k===8?i===+variant:i===pi))
  set('alt',k===5?back?'元の向き':'逆に回す':k===6?'帰りだけ見る':k===7?'最初から':'結果だけ見る')
  const proceed=k===7?!!limit:!end
  set('forward',playing?'ここで止める':proceed?advance+'　→':['運搬へ　→','整列へ　→','最後の二席へ　→','自由実験へ　→'][k-5])
 }
 // The same strings as in the first half, drawn on the smaller cells of this board.
 function net(a,b,f){
  const z=a.indexOf(8),i=b.indexOf(8),info=motion(a,z,i===z?(z%3<2?z+1:z-1):i,i===z?0:.15+.7*f,1,true)
  return (focus,trio,end)=>{
   let back='',front='',ends=''
   const pair=k===8&&end&&a[5]!==5
   for(const m of info){
    const {v,home}=m,self=m.d<1,mark=pair&&[5,7].includes(v)
    const c=v===8?blue:mark||k<8&&v===focus?red:k<7&&trio.includes(v)?blue:ink
    const strong=mark||k===8||k<7&&trio.includes(v)||k===7&&v===focus
    const q=rope(m,56),d=line(q),o=strong?1:self?.3:.42
    const g='<path d="'+d+'" fill="none" stroke="'+paper+'" stroke-width="5"/><path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+(strong?1.9:1.3)+'"/>'
    if(strong)front+='<g opacity="'+o+'">'+g+'</g>';else back+='<g opacity="'+o+'">'+g+'</g>'
    if(!self){
     const e=q.find(p=>Math.hypot(p[0]-home[0],p[1]-home[1])>=(info[8].d<1&&v===8?0:37))||home
     ends+=group(strong?1:.5,dot(e,6.5,paper,c,2.3))
    }
   }
   return '<g class="strings" transform="translate(4.667 4.667) scale(.66667)">'+back+front+ends+'</g>'
  }
 }
 let pull=null
 const layer=document.getElementById('choose'),unease=p=>.5-Math.sin(Math.asin(1-2*clamp(p))/3)
 layer.addEventListener('pointerdown',e=>{
  if(playing||pull||e.button!==0||!e.isPrimary||at>=limit||!Number.isInteger(at))return
  const btn=e.target.closest('.grip');if(!btn)return
  const from=+btn.dataset.idx,z=s.states[at].indexOf(8),w=layer.getBoundingClientRect().width/3
  pull={id:e.pointerId,x:e.clientX,y:e.clientY,dx:(z%3-from%3)*w,dy:(Math.floor(z/3)-Math.floor(from/3))*w,w,at,p:0,moved:false}
 })
 layer.addEventListener('pointermove',e=>{
  if(!pull||e.pointerId!==pull.id)return
  const x=e.clientX-pull.x,y=e.clientY-pull.y
  if(!pull.moved){if(Math.hypot(x,y)<(e.pointerType==='touch'?9:5))return;pull.moved=true;layer.setPointerCapture(e.pointerId)}
  pull.p=clamp((x*pull.dx+y*pull.dy)/(pull.w*pull.w))
  at=pull.at+Math.min(.999,unease(pull.p));paint()
 })
 let swallow=false
 function drop(e){
  const d=pull
  // Touch first releases its implicit capture on the pressed button.
  if(!d||e.pointerId!==d.id||e.type==='lostpointercapture'&&e.target!==layer)return
  pull=null
  if(!d.moved)return
  swallow=true;setTimeout(()=>swallow=false)
  if(e.type==='pointerup'&&d.p>=.44)play(d.at+1)
  else{at=d.at;paint()}
 }
 for(const n of ['pointerup','pointercancel','lostpointercapture'])layer.addEventListener(n,drop)
 layer.addEventListener('click',e=>{if(swallow)e.stopPropagation()},true)
 function one(){
  if(at===limit)at=0
  play(Math.floor(at)+1)
 }
 function choices(){
  const row=$('decision');row.replaceChildren();row.hidden=k!==8
  if(k!==8)return
  for(const good of [true,false]){
   const button=document.createElement('button')
   button.dataset.good=good
   let g=pairs(good?9:8,0,10,12)
   for(let i=0;i<2;i++)g+=dot([108+25*i,20],11,ink)+label([108+25*i,20],good?6+i*2:8-i*2,13,paper)
   button.innerHTML='<svg viewBox="0 0 146 40" aria-hidden="true">'+g+'</svg>'+(good?'順番どおり・輪 9':'二枚が逆・輪 8')
   button.onclick=()=>{guess=good;paint()}
   row.append(button)
  }
 }
 function init(stage,input){
  k=stage;taken=input?.done||null;variant=back=false;base=taken?Solve.seed:input||Solve.seed;if(k===7)route7={states:[base],parts:[]};board=base;x=k===5?4:k===6?1:Solve.targets.find(i=>board[i]!==i)
  ;['topic','intro','why','reason'].forEach((id,i)=>set(id,lessons[k-5][i]))
  document.querySelector('#second details').open=false
  choices();$('step').onclick=one
  $('again').onclick=()=>{stop();at=0;paint()}
  $('run').onclick=()=>{if(playing){stop();paint()}else play(k===8?limit:s.parts.find(p=>p.to>(at===limit?0:at)).to)}
  $('scrub').oninput=e=>{stop();at=+e.target.value;paint()}
  $('alt').onclick=()=>{
   if(k===5){back=!back;load(false)}
   if(k===6){at=s.parts[2].from;play()}
   if(k===7)init(7)
   if(k===8){stop();at=limit;paint()}
  }
  $('forward').onclick=()=>{
   if(playing){stop();paint();return}
   if(at<limit){
    if(k===5)one()
    else play(k===8?limit:s.parts.find(p=>p.to>at).to)
    return
   }
   if(k===7){
    if(!limit){enter(8,true,{done:route7});return}
    const offset=route7.states.length-1
    route7.states.push(...s.states.slice(1))
    route7.parts.push(...s.parts.map(p=>({...p,from:p.from+offset,to:p.to+offset})))
    board=s.board;x=Solve.targets.find(i=>board[i]!==i);load(false);return
   }
   enter(k===8?4:k+1)
  }
  load(false)
 }
 return {enter:init,stop}
})()
