'use strict'
const Later=(()=>{
 const lessons=[
 ['一周で三枚が動く。','空きを右下の四マスで一周させよう。空きが帰っても、三枚は隣の席に移る。','反対向きに回すと？','同じ道を逆にたどると、三枚も反対向きに動きます。一周を二度続けるのと同じです。'],
 ['三枚だけを回す。','赤い駒を中央へ。右下を一周したら、運んだ道だけを巻き戻す。ほかの駒の印を追おう。','なぜほかの駒は戻る？','運搬が終わると、中央・下・右に赤と青の三枚が集まります。一周で変わるのはこの三席だけ。帰り道は行きの各スライドを逆順にたどるので、ほかの席には元の駒が戻ります。赤にする場所を変えて試せます。'],
 ['一枚ずつ帰す。','ずれた番号を選ぼう。6 と 8 の席を使って、選んだ駒を自分の席へ戻す。','先にそろえた駒は？','⑥で選ぶのは駒のいる「席」です。まずその席と 6・8 の席で三枚を回し、駒を 6 か 8 の席へ。次は帰したい席と 6・8 で向きを選んで回します。ほかの席は毎回元に戻るので、そろえた駒は最後まで守れます。'],
 ['最後に残る、二枚。','空きを右下へ戻し、⑦を繰り返す。最後の二席がそろうか、最初の余りで予想しよう。','なぜ一致すれば必ず解ける？','3 × 3 の完成形は空きが白で輪が九つ。輪に、空きが黒なら 1、白なら 0 を足すと奇数です。一手ごとに両方の偶奇が反転し、和の偶奇は不変。空きを右下に戻してから⑦で六席をそろえると、残るのは 6 と 8。逆なら輪は八つで偶数。初めに奇数なら逆にはなれず、必ず完成します。ここでは完成と同じ奇数を ＋1、偶数を −1 と呼びます。']
 ]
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
  stop();at=0
  if(k===5){
   s=Solve.demo(4);if(back)s.states.reverse()
  }else if(k===6)s=Solve.demo(x)
  else if(k===7)s=Solve.plan(board,x)
  else s=Solve.plan(variant?swap(base,base.indexOf(0),base.indexOf(1)):base)
  limit=s.states.length-1
  $('scrub').max=limit||1;$('scrub').disabled=!limit
  $('run').disabled=!limit
  buttons()
  const parts=$('parts');parts.replaceChildren()
  function add(name,click){const b=document.createElement('button');b.textContent=name;b.onclick=click;parts.append(b)}
  if(k===8)for(const choice of [false,true])add(choice?'1 と 2 を交換':'元の配置',()=>{variant=choice;load(false)})
  else for(const p of s.parts)add(p.name,()=>{at=p.from;play(p.to)})
  if(k===7&&!limit)add('もう一度',()=>init(7))
  if(auto&&!reduced&&limit)play();else paint()
 }
 function play(to=limit){
  stop();if(at>=to)at=0
  playing=true;prev=performance.now();hold=at===0?460:0
  function tick(now){
   const dt=Math.min(80,now-prev);prev=now
   if(hold>0)hold-=dt
   else{
    const old=at
    at=Math.min(to,at+dt/(k===5?650:k===6?425:k===7?205:Math.max(64,Math.min(160,10500/limit))))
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
   const [xx,yy]=pt,hot=focus===i,accent=hot?red:[5,7].includes(i)?blue:ink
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
   overlay+=label([cx-49,cy-49],i+1,17,'#686960')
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
  if(k===5){
   result=end?'空きは元通り。三枚だけが移った。':'空きの道を赤い線でたどる。'
   hint='小さな番号が元の席。右下の四マスを押すと、一周を再生します。'
  }else if(k===6){
   result='元の席を離れた、ほかの駒　'+away+' 枚'
   hint=end?'変わったのは '+(x+1)+'・8・6 の三枚だけ。別の番号でも試そう。':at>=limit-n?'灰色の道を消しながら戻る。印も消えていく。':at>=n?'三枚が集まった。ここで⑤の一周。':'1・2・3・4・7 のどれかを押して運ぶ。小さな輪は一時的に離れた駒。'
  }else if(k===7){
   result='そろった席　'+Solve.targets.filter(i=>now[i]===i).length+' / 6'
   hint=!limit?'六席がそろった。最後の二席を見よう。':end?(x+1)+' が戻った。先にそろえた席も元通り。':'下線のある駒を押すと、その一枚を帰します。'
  }else{
   const initial=s.states[0],chip=initial.indexOf(8)%2
   let rings=0,seen=new Set()
   for(let i of Solve.goal)if(!seen.has(i)){rings++;while(!seen.has(i)){seen.add(i);i=initial[i]}}
   result='初めの輪 '+rings+' ＋ '+(chip?'黒 1':'白 0')+'　'+(good?'奇数（＋1）':'偶数（−1）')
   hint=end?good?'完成。輪は九つ。6 と 8 が逆なら八つになり、初めの奇数と合いません。':'6 と 8 だけが逆。輪は八つ。どんな手順でも奇数の九つには届きません。':'完成形は輪が九つ、空きは白。合計が奇数なら、最後の二枚も必ずそろう。'
  }
  set('outcome',result);set('hint',hint)
  Array.from($('parts').children).forEach((v,i)=>v.setAttribute('aria-pressed',k===8?i===+variant:i===pi))
  set('alt',k===5?back?'元の向き':'逆向きに一周':k===6?'逆再生だけ見る':k===7?'初めの配置へ':'最後の二枚へ')
  set('forward',k===7&&limit?end?'次の一枚へ　→':'一枚を帰す':k===8?'自由実験へ　→':['運搬へ　→','整列へ　→','最後の二枚へ　→'][k-5])
  if(k===6)for(const btn of $('choose').children){const v=now[+btn.dataset.idx];btn.disabled=!Solve.targets.includes(v)||v===4;btn.setAttribute('aria-label',v===8?'空き':(v+1)+' を運ぶ');btn.onclick=()=>{x=v;load(true)}}
  if(k===7)for(const btn of $('choose').children)btn.disabled=at!==0||playing||!Solve.targets.includes(board[+btn.dataset.idx])||board[+btn.dataset.idx]===+btn.dataset.idx
 }
 function init(stage,input){
  k=stage;variant=back=false;base=input||Solve.seed;board=base;x=k===5?4:k===6?1:Solve.targets.find(i=>board[i]!==i)
  ;['topic','intro','why','reason'].forEach((id,i)=>set(id,lessons[k-5][i]))
  document.querySelector('#second details').open=false
  $('again').onclick=()=>{stop();at=0;paint()}
  $('run').onclick=()=>{if(playing){stop();paint()}else play()}
  $('scrub').oninput=e=>{stop();at=+e.target.value;paint()}
  $('alt').onclick=()=>{
   if(k===5){back=!back;load(true)}
   if(k===6){at=s.parts[2].from;play()}
   if(k===7)init(7)
   if(k===8){stop();at=limit;paint()}
  }
  $('forward').onclick=()=>{
   if(k===7&&limit){
    if(at<limit){play();return}
    board=s.board;x=Solve.targets.find(i=>board[i]!==i);load(false);return
   }
   enter(k===8?4:k+1)
  }
  load(k===5||k===6)
 }
 return {enter:init,stop}
})()
