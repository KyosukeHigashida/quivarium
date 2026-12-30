'use strict'
const Later=(()=>{
 const lessons=[
 ['三枚を回す','空きが一周すると、三枚が一席ずつずれる。','なぜ三枚を回すの？','空きが元の席に戻れば、同じ操作を続けて使えます。逆回りなら反対の席へ。次は、離れた駒をこの一周に参加させます。'],
 ['離れた一枚を運ぶ','行き道だけを巻き戻すと、三枚の移動が残る。','なぜほかの駒は戻る？','一周の直前、中央・下・右に赤と青の三枚が集まります。一周で変わるのはこの三席だけ。帰りは行きのスライドを逆順にたどるので、ほかの席には元の駒が戻ります。'],
 ['一枚ずつ帰す','二席を借りれば、そろえた席を崩さずに済む。','どの駒も帰せる？','⑥で、どの一席も 6・8 の席と一緒に回せます。目当ての駒をまず青い席へ。次に、帰したい席と青い二席で回します。向きを選べば必ず帰せます。各操作の終わりには、ほかの席は元通りです。'],
 ['残る二席はどちら？','最後の二枚が逆なら、輪は一つ少ない。','なぜ余りが同じなら解ける？','空きを右下へ戻し、⑦で六席をそろえます。残るのは 6 と 8。順に並べば輪は九つ、逆なら二枚で一つの輪を作り、全部で八つです。どちらも空きは白。④で見たように余りは変わらないので、初めの余りが完成と同じなら必ず九つになります。完成と同じ余りを ＋1、違う余りを −1 と呼びます。']
 ]
 let guess=null,taken=null,route7=null
 let k,s,x,at,limit,frame,prev,playing,variant,base,back,board,hold
 const xy=i=>[86+i%3*144,86+Math.floor(i/3)*144]
 function stop(){cancelAnimationFrame(frame);playing=false}
 function buttons(){
  const layer=$('choose');layer.replaceChildren();if(k===8)return
  for(const i of Solve.goal){
   const b=document.createElement('button'),v=board[i]
   b.disabled=k===6?!Solve.targets.includes(i)||i===4:k===7?!Solve.targets.includes(v)||v===i:k===5?![4,5,7,8].includes(i):true
   b.setAttribute('aria-label',k===7?(v+1)+' を帰す':k===6?(i+1)+' を運ぶ':'一周を再生 '+(i+1))
   b.onclick=()=>{if(k===6)x=i;if(k===7)x=v;load(true)}
   b.dataset.idx=i;layer.append(b)
  }
 }
 function load(auto){
  stop();at=0;guess=null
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
  if(k===8)for(const choice of [false,true])add(choice?'1 と 2 を交換した問題':'元の問題',()=>{variant=choice;load(false)})
  else for(const p of s.parts)add(p.name,()=>{at=p.from;play(p.to)})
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
  const j=Math.floor(at),a=s.states[j],b=s.states[j+1]||a,u=ease(at-j),end=at===limit,now=u<.5?a:b
  const pi=Math.max(0,s.parts.findIndex(p=>p.to>=at)),part=s.parts[pi],focus=k===8?end?-1:part?.x:x
  let g='',tiles='',faces='',away=0
  const trio=[focus,5,7]
  for(const i of Solve.goal){
   const [cx,cy]=xy(i),active=k<7?trio.includes(i):[5,7].includes(i)
   g+='<rect x="'+(cx-72)+'" y="'+(cy-72)+'" width="144" height="144" fill="'+(active?'#e1e5f1':i%2?'#deded7':'#eeede7')+'"/>'
   if(i===8)continue
   const start=xy(a.indexOf(i)),dest=xy(b.indexOf(i)),pt=start.map((v,h)=>lerp(v,dest[h],u))
   const [xx,yy]=pt,hot=focus===i,accent=hot?red:k<7&&[5,7].includes(i)?blue:ink
   const diff=now[i]!==i
   if(diff&&!trio.includes(i))away++
   const selectable=k===6&&Solve.targets.includes(i)&&i!==4||k===7&&Solve.targets.includes(i)&&board[i]!==i
   tiles+='<g transform="translate('+xx+' '+yy+')"><rect x="-69" y="-69" width="138" height="138" fill="#fffffc" stroke="'+(hot?red:'#b9bbb2')+'" stroke-width="'+(hot?1.6:1)+'"/>'
   faces+=dot(pt,23,accent)+label(pt,i+1,24,paper)
   if(selectable&&!playing&&at===0)tiles+='<path d="M-10 37H10" stroke="'+accent+'" stroke-width="2"/>'
   if(k===6&&!trio.includes(i)){
    const opacity=clamp(Math.hypot(xx-cx,yy-cy)/110)
    tiles+=group(opacity,dot([49,-49],6,'none',ink,2))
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
  if(k<=6){
   // Each segment leaves the vacancy's trail. The return erases it in reverse.
   const n=s.parts[0].to,route=(from,to,f,c)=>{
    const pts=[]
    for(let h=from;h<=to;h++){
     const p=xy(s.states[h].indexOf(8))
     if(h>f){if(pts.length)pts.push(p.map((v,l)=>lerp(pts.at(-1)[l],v,f-h+1)));break}
     pts.push(p)
    }
    return pts.length>1?'<path d="'+line(pts)+'" fill="none" stroke="'+c+'" stroke-width="2" stroke-linejoin="round"/>':''
   }
   if(k===6)overlay+=route(0,n,Math.min(at,n,limit-at),'#777970')
   const h=k===6?n:0
   if(at>=h&&at<=h+4)overlay+=route(h,h+4,at,red)
   if(end){
    for(const v of trio){
     const p=xy(v),q=xy(a.indexOf(v)),dx=q[0]-p[0],dy=q[1]-p[1],d=Math.hypot(dx,dy)
     overlay+='<g transform="translate('+pt(p)+') rotate('+Math.atan2(dy,dx)*180/Math.PI+')"><path d="M26 0 Q'+d/2+' -31 '+(d-26)+' -6 l-10 -8 m10 8 l-13 3" fill="none" stroke="'+(v===focus?red:blue)+'" stroke-width="2"/></g>'
    }
   }
  }
  const z=xy(a.indexOf(8)).map((v,l)=>lerp(v,xy(b.indexOf(8))[l],u))
  document.querySelector('#machine svg').innerHTML=g+tiles+overlay+faces+dot(z,5,blue)
  const r=$('scrub');r.value=at;r.style.setProperty('--at',(limit?100*at/limit:0)+'%')
  set('run',playing?'停止':end?'再生':at?'再開':'開始')
  set('status',(part?.name||'整列済み')+'　'+j+' / '+limit+' 手')
  const n=s.parts[0]?.to,good=Solve.sign(s.states[0])===1
  let result='',hint=''
  if(k===8&&end)set('status','最後の二席　'+limit+' 手')
  if(k===7&&!limit)set('status','整列完了')
  $('step').hidden=k===5
  $('alt').hidden=k===8&&end
  const next=s.parts.find(p=>p.to>at),checkpoint=s.parts.filter(p=>p.to<=at).at(-1)?.to||0
  let advance=''
  if(k===5){
   const nextCell=s.states[Math.min(limit,j+1)].indexOf(8)
   const number=a[nextCell]
   result=end?'空きは元通り。5・6・8 は一席ずつ移動。':'次は '+(number+1)+' を空きへ。'
   hint=end?'逆向きに回すと、同じ三枚が反対へ進む。':'下線の駒を押して、一手ずつ進めよう。'
   advance='次の一手'
   for(const btn of $('choose').children){
    const i=+btn.dataset.idx
    btn.disabled=playing||end||i!==nextCell
    btn.setAttribute('aria-label',now[i]===8?'空き':(now[i]+1)+' を動かす')
    btn.onclick=one
   }
   if(!end&&!playing){
    const p=xy(nextCell)
    document.querySelector('#machine svg').insertAdjacentHTML('beforeend','<path d="M'+p[0]+' '+(p[1]+34)+'h-12h24" stroke="'+ink+'"/>')
   }
  }else if(k===6){
   result='元の席を離れたほかの駒　'+away+' 枚'
   hint=end?'動いたのは '+(x+1)+'・8・6 だけ。別の駒でも試そう。':at>=limit-n?'行き道を消すたびに、印のある駒が帰る。':at>=n?'三枚が集まった。ここで⑤の一周。':'赤い駒を中央へ。席を離れたほかの駒に印がつく。'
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
   result='そろった席　'+done+' / 6'
   hint=!limit?'六席がそろった。残るのは青い二席。':end?(x+1)+' が帰った。先にそろえた席は元通り。':checkpoint?'駒 '+(x+1)+' は青い '+seat+' の席。次は '+(x+1)+' の席へ。':s.parts.length===1?'青い席から '+(x+1)+' を自分の席へ。':'下線の駒を選ぼう。まず青い席に移す。'
   advance=end?'次の一枚へ':next?.name
   for(const btn of $('choose').children){
    const i=+btn.dataset.idx,v=board[i],dest=checkpoint>0&&i===x
    btn.disabled=playing||end||(at===0?!Solve.targets.includes(v)||v===i:!dest)
    btn.onclick=()=>{if(at===0){x=v;load(true)}else play(next.to)}
   }
  }else{
   const initial=s.states[0],chip=initial.indexOf(8)%2
   let rings=0,seen=new Set()
   for(let i of Solve.goal)if(!seen.has(i)){rings++;while(!seen.has(i)){seen.add(i);i=initial[i]}}
   result='初めの輪 '+rings+' ＋ '+(chip?'黒 1':'白 0')+'　'+(good?'一つ余る':'余りなし')
   if(!end)set('status','六席をそろえる　'+j+' / '+limit+' 手')
   hint=guess!==null?(guess===good?'初めと同じ余り。':'その並びでは余りが変わってしまう。')+(good?'九つの輪で完成。':'八つの輪で二枚が逆。'):end?good?'九つの輪で完成。一つ余る。':'6 と 8 が一つの輪になり、全体で八つ。':'空きは最後に白へ。初めと余りが同じ並びを選ぼう。'
   advance='六席をそろえる'
   for(const b of $('decision').children)b.setAttribute('aria-pressed',guess!==null&&guess===(b.dataset.good==='true'))
  }
  set('outcome',result);set('hint',hint)
  $('forward').hidden=playing
  Array.from($('parts').children).forEach((v,i)=>v.setAttribute('aria-pressed',k===8?i===+variant:i===pi))
  set('alt',k===5?back?'元の向き':'逆回りを試す':k===6?'帰りだけ見る':k===7?'初めの配置へ':'最後の二席へ')
  const proceed=k===7?!!limit:!end
  set('forward',playing?'ここで止める':proceed?advance+'　→':['運搬へ　→','整列へ　→','最後の二席へ　→','自由実験へ　→'][k-5])
 }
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
   let g=''
   for(let i=0;i<(good?9:8);i++)g+=dot([12+Math.floor(i/2)*17,13+i%2*16],5.7,'none',i===8?red:ink,1.4)
   for(let i=0;i<2;i++)g+=dot([103+25*i,21],11,ink)+label([103+25*i,21],good?6+i*2:8-i*2,13,paper)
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
