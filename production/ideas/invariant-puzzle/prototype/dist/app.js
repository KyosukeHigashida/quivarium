'use strict'
const $=id=>document.getElementById(id),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const set=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s}
const copy=[
 ['紐','輪はいくつになる？','ふたつの点を入れ替える。線をたどって、どこで元に戻るか見てみよう。','なぜ一つ増えたり、減ったりする？','別々の輪を一か所ずつ開いて相手の端とつなぐと、両方を回って戻る一つの輪に。同じ輪を二か所で開くと、二本がそれぞれ閉じます。線が交差するだけの場所では、乗り換えません。'],
 ['タイル','点が、駒になる。','駒を空きへすべらせる。紐の片端は駒と動き、白い端は元のマスに残る。','線のたどり方','小さな数字はそのマスに帰る駒の番号です。駒から線をたどり、帰る場所にある別の駒へ。そこからまた線をたどって、最初の駒に戻れば一周です。空きも一枚の駒として数えます。'],
 ['足あと','何手で戻れる？','右下の白から出発。空きが着いたマスを、黒と白に分けて数えよう。','偶数手なら必ず右下？','二手で左上に行くこともできます。明るいマスに戻るのは偶数手。右下は、そのうちの一つです。'],
 ['証明','あと二枚が、そろわない。','完成すると、空きも含めて全員が自分の場所で一つずつ輪を作る。合わせて四つ。','どんな遠回りでも言える理由','最初は輪が三つ。一手で一つ増えるか減るため、輪の数は奇数と偶数を交互に行き来します。空きが右下に戻るのは偶数手後なので、輪は必ず奇数個。完成形の四つには届きません。']
]
const ink='#21231f',paper='#f9f8f3',blue='#224fc5',red='#d34025',colors=[ink,ink,red,blue]
const pt=p=>p.map(x=>Math.round(x*100)/100).join(' '),line=q=>'M'+q.map(pt).join('L')
const dot=([x,y],r,c,stroke='none',w=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="'+w+'"/>'
const label=([x,y],s,sz,c=ink)=>'<text text-anchor="middle" x="'+x+'" y="'+(y+sz*.35)+'" font-size="'+sz+'" font-weight="500" fill="'+c+'">'+s+'</text>'
const group=(o,g)=>'<g opacity="'+o+'">'+g+'</g>'
const ns='http://www.w3.org/2000/svg',paths=[]
for(const v of ids){
 let p=document.createElementNS(ns,'path')
 p.id='line'+v;p.setAttribute('stroke',colors[v]);p.setAttribute('fill','none');p.setAttribute('stroke-linecap','round');p.setAttribute('stroke-linejoin','round')
 $('threads').append(p);paths.push(p)
}
// Cut out just the lower stroke at a crossing. Grid lines remain visible in the gap.
$('defs').innerHTML=ids.slice(0,3).map(i=>'<mask id="gap'+i+'" maskUnits="userSpaceOnUse" x="0" y="0" width="460" height="460"><rect width="460" height="460" fill="white"/><g id="cuts'+i+'"></g></mask>').join('')
for(let v=0;v<3;v++)paths[v].setAttribute('mask','url(#gap'+v+')')
function crossings(coords){
 for(let i=0;i<3;i++){
  const a=coords[i];let holes=''
  if(a)for(let j=i+1;j<4;j++){
   const b=coords[j];if(!b)continue
   for(let k=0;k<88;k+=4){
    const [x,y]=a[k],dx=a[k+4][0]-x,dy=a[k+4][1]-y
    for(let m=0;m<88;m+=4){
     const u=b[m][0]-x,v=b[m][1]-y,s=b[m+4][0]-b[m][0],r=b[m+4][1]-b[m][1],det=dx*r-dy*s
     if(Math.abs(det)<1e-6)continue
     const f=(u*r-v*s)/det,g=(u*dy-v*dx)/det
     if(f>=0&&f<1&&g>=0&&g<1){
      let p=[x+dx*f,y+dy*f],sep=Math.min(...[a[0],a[88],b[0],b[88]].map(q=>Math.hypot(p[0]-q[0],p[1]-q[1])))
      if(sep>12)holes+=dot(p,7*ease((sep-12)/9),'black')
     }
    }
   }
  }
  let cut=$('cuts'+i);if(cut.dataset.key!==holes){cut.innerHTML=holes;cut.dataset.key=holes}
 }
}
let page=0,move,t,records,queue=[],running=false,waiting=0,raf=0,last=0,autoloop=false,bridge=false,glowKey='',hitKey='',pending=false,histKey=''
let entry=goal,drag=null,settle=null,manualSpeed=false
const guided=()=>page===1&&(bridge||move.type==='first'||move.type==='back'&&t<1)
const settled=()=>t===1||t===0&&!running&&page!==1
const landed=()=>t>=.85&&!bridge,opened=()=>!bridge&&t>.15&&!landed(),state=()=>landed()?move.b:move.a
function make(a,i,j=a.indexOf(3),type='slide'){
 if(type==='slide'&&!adj(i,j))throw Error('Illegal move')
 return {a,b:swap(a,i,j),i,j,type}
}
function trace(a,coords){
 const show=!reduced&&page!==2&&!bridge&&t===1
 const key=show?page+':'+a.join('')+move.i+move.j:''
 if(key===glowKey)return
 glowKey=key;let html=''
 if(show)for(const c of cycles(a)){
  if(!c.includes(move.i)&&!c.includes(move.j))continue
  const d=line(c.flatMap(i=>coords[a[i]].slice().reverse()))+'Z'
  html+='<g><animateMotion dur="'+(1.45+.36*c.length)+'s" repeatCount="1" fill="freeze" begin="indefinite" path="'+d+'"/>'+dot([0,0],5.3,ink,paper,1.7)+'</g>'
 }
 $('trace').innerHTML=html
 if(html){for(let el of $('trace').querySelectorAll('animateMotion')){el.addEventListener('endEvent',()=>el.parentNode?.remove(),{once:true});el.beginElement()}}
}
function scene(){
 const {a,b,i,j}=move,trail=page===2
 const slide=bridge?ease((t-.24)/.67):page===0?0:1,show=bridge?ease((t-.03)/.39):page===0?0:1,top=(bridge?ease((t-.52)/.45):show)*(move.type==='back' ? .16+.84*ease((t-.86)/.14) : guided() ? .16 : 1)
 const anim=bridge?0:t,sliding=page>0&&!bridge&&move.type!=='special',info=motion(a,i,j,anim,slide,sliding),coords=[],extra=34*(1-slide)
 let grid='',pins='',marks=''
 for(const k of ids){
  const [x,y]=P(k,slide),alpha=k<2?top:show,shade=k===1||k===2
  if(alpha&&!trail){
   const active=info[k].moving&&!bridge?Math.sin(Math.PI*t)**2:0
   marks+=group(alpha,label([x+(k%2?75:-75),y+(k<2?-60:60)],tile[k],18+6*active,page===3&&shade&&state().indexOf(3)===k?paper:active>.1||k>=2?colors[k]:'#646660'))
  }
  if(page>=2&&shade)grid+='<rect x="'+(x-108)+'" y="'+(y-108)+'" width="216" height="216" fill="#787b77"/>'
 }
 if(show>0){
  let y=P(2,slide)[1]
  grid+=group(show,'<path d="M14 '+(y-108)+'H446M230 '+(y-108)+'v216" stroke="#c5c6be" fill="none" stroke-width="1"/>')
  grid+=group(top,'<path d="M230 14V230" stroke="#c5c6be" fill="none" stroke-width="1"/>')
 }
 let tiles=''
 const reveal=bridge?ease((t-.52)/.47):show
 if(page>0)for(const {v,end,moving} of info){
  if(v===3)continue
  const [x,y]=end,focus=moving&&!bridge?Math.sin(Math.PI*t):0
  const opacity=(v<2?top:1)*reveal
  tiles+=group(opacity,'<rect x="'+(x-99)+'" y="'+(y-99)+'" width="198" height="198" fill="'+(trail?'#faf9f5':'#fffffd')+'" fill-opacity="'+(trail?.92:.76)+'" stroke="'+(focus>.1?colors[v]:'#a4a69e')+'" stroke-width="'+(1.2+focus*1.7)+'"/>')
 }
 $('tiles').innerHTML=tiles
 if(trail){
  for(const {v,end} of info)if(v!==3)pins+=label(end,tile[v],42)
  const blank=info[3].end,opacity=1-Math.sin(Math.PI*ease((t-.15)/.7))**2
  pins+=group(opacity,dot(blank,24,blue)+label(blank,'空',18,paper))
 }
 for(let m of info){
  let {v,moving}=m,el=paths[v],alpha=trail?0:v<2?top:1
  if(!moving)alpha*=1-.66*Math.sin(Math.PI*anim)**2
  el.setAttribute('opacity',alpha)
  let d=''
  if(alpha){coords[v]=rope(m,88,extra);d=line(coords[v])}
  if(el.getAttribute('d')!==d)el.setAttribute('d',d)
  el.setAttribute('stroke-width',3.6+1.35*(1-slide))
 }
 crossings(coords)
 const z=1+.093*(1-slide)
 for(let id of ['threads','trace','pins'])$(id).setAttribute('transform','translate(230 230) scale('+z+') translate(-230 -230)')
 if(!trail){
  let ends=''
  for(let {v,end,moving} of info){
   let alpha=show,opacity=v<2?top:1,r=11+12*alpha
   const blank=v===3
   pins+=group(opacity,dot(end,r,colors[v])+group(ease((alpha-.55)/.45),label(end,tile[v],blank?18:22,paper)))
  }
  // Show the fixed end where its own thread emerges from under a tile.
  for(let {v,home} of info){
   const alpha=show
   if(!coords[v])continue
   const space=Math.min(...info.map(q=>Math.hypot(q.end[0]-home[0],q.end[1]-home[1])))
   const open=ease(space/34),offset=alpha*23*(1-open)
   const strand=coords[v]
   let p=home
   for(let k=1;offset>0&&k<strand.length;k++){
    const q=strand[k],length=Math.hypot(q[0]-home[0],q[1]-home[1])
    if(length>=offset){p=home.map((x,j)=>lerp(x,q[j],offset/length));break}
   }
   ends+=group((v<2?top:1)*Math.max(alpha,ease((space-11)/19)),dot(p,5.4+2.6*open,paper,colors[v],2.3))
  }
  pins+=ends
 }
 $('grid').innerHTML=grid;$('pins').innerHTML=marks+pins
 trace(state(),coords);ui()
}
function meter(list){
 const {black,white,total}=steps(list),cols=Math.max(5,Math.ceil(black/5)*5)
 const row=(name,n,cls)=>'<div class="meterRow '+cls+'"><span>'+name+'</span><div class="track" style="--cols:'+cols+'"><i style="width:'+100*n/cols+'%;--unit:'+(n>40?100:n?100/n:0)+'%"></i></div><b>'+n+'</b></div>'
 $('gauge').innerHTML='<div class="meter">'+row('黒',black,'dark')+row('白',white,'light')+'</div><div class="sum">黒 '+black+' ＋ 白 '+white+' ＝ <strong>'+total+' 歩</strong></div>'
}
function historyTable(){
 const list=landed()?records.concat([move.b]):records,num=list.length-1,keep=page===2?7:5
 let key=page+':'+num+':'+list.slice(-keep).map(a=>a.join('')).join()
 if(key===histKey)return
 histKey=key
 meter(list)
 if(page===2)return
 const data=list.slice(-keep),k0=list.length-data.length,rows=page===2?['手','空き']:['手','空き','輪']
 $('history').innerHTML='<table aria-label="一手ごとの記録">'+rows.map((title,r)=>'<tr><th scope="row">'+title+'</th>'+data.map((a,k)=>{
 const p=a.indexOf(3),kind=[1,2].includes(p)?'shade':''
 return '<td class="'+kind+(k===data.length-1?' current':'')+'">'+[k+k0,pos[p],count(a)][r]+'</td>'
 }).join('')+'</tr>').join('')+'</table>'
}
function controls(){
 const lock=!settled()||!!waiting&&page===1,now=state(),z=now.indexOf(3)
 const toggle=running?'停止':'再開',key=[page,lock,t===0,t===1,now.join(''),toggle,!!waiting].join('/')
 if(hitKey===key)return
 hitKey=key
 const layer=$('hit');layer.replaceChildren()
 function add(label,fn,disabled=false){
  let btn=document.createElement('button');btn.setAttribute('aria-label',label);btn.disabled=disabled;btn.onclick=fn;btn.dataset.cell=layer.children.length;layer.append(btn)
 }
 if(lock&&page>=1)add('移動中',()=>{},true)
 else if(lock)add(toggle+'する',pausePlay)
 else if(page===0)add('二つの点を入れ替える',action)
 else for(let i of ids){
  const enabled=adj(z,i)&&(!guided()||now[i]===2)
  add(tile[now[i]]+(enabled?' を動かす':''),()=>manual(i),!enabled)
 }
 set('play',running?'停止':t===0?'開始':t===1&&!waiting?'再生':'再開')
 set('action',page===1?'1 と 2 を特別に交換':'4手進む')
 if(page===1){
  $('action').disabled=false
  $('next').hidden=guided()||lock
  $('action').hidden=guided()||lock||move.type==='special'||move.type==='restore'||!now.every((v,i)=>v===i||i>=2&&v>=2)
  if(!$('action').hidden)$('next').hidden=true
  set('next',now.join()===start.join()?'足あとへ　→':'問題の初めから足あとへ　→')
  return
 }
 $('action').hidden=page===2||page===0
 $('action').disabled=lock&&page===3
}
function ui(){
 const a=state(),n=count(a),p=a.indexOf(3),k=records.length-1+(landed()?1:0)
 let phase='',note=''
 if(bridge){
  if(t<1)phase=t<.45?'点が駒に変わる':'同じ線が、そのまま下の二マスへ'
  else{
   phase='赤い 3 を空きへすべらせよう'
   note='下の輪は'+(n===4?'二つ。':'一つ。')+'タップでも動かせます。'
  }
 }else if(page===0){
  phase=opened()?'白い端を残し、色のついた点が動く':landed()?(n===3?'輪　2 → 1':'輪　1 → 2'):running?'点が離れるところを見よう':'点をタップしてつなぎ替える'
 }else if(page===1){
  const {i,j,type}=move
  const before=count(move.a),lesson=type==='first'||type==='back'
  const delta='輪 '+(before-(lesson?2:0))+' 個 → '+(n-(lesson?2:0))+' 個'
  const done=t===1
  phase=done?(lesson?'下の':'')+delta:opened()?'白い端は残り、駒がもう片端を運ぶ':'輪 '+(before-(lesson?2:0))+' 個'
  if(type==='special'){
   phase=done?'特別な交換　'+delta:'特別な交換　1 と 2'
   note=done?'この配置から、すべらせるだけで四つの輪に戻せる？':'ここだけ空きを使わず、問題を作ります。'
  }else if(type==='restore'){
   phase=done?'輪 3 個 → 4 個':'まず 3 を元の場所へ'
   note='次に、問題を作るため 1 と 2 を交換します。'
  }else if(lesson){
   if(done)note=type==='first'?'もう一度 3 を動かして、元の形に戻そう。':'上の二つも合わせて輪は '+n+' 個。次は 1 と 2 を特別に交換。'
   else note='①と同じ二本の紐。白い端はどこに残る？'
  }else if(done)note=n>before?'同じ輪を二か所で開くと、二つに分かれる。':'別々の輪を一か所ずつ開くと、一つにつながる。'
  else note='小さな数字は、その駒が帰る場所。'
 }else{
  historyTable()
  if(page===2){
   phase=opened()?pos[move.j]+' → '+pos[move.i]:k===0?'右下から、0 歩で出発':pos[p]+'の'+(k%2?'黒に到着':'白に到着')
   note=k===0?'出発点は数えません。隣の駒をすべらせよう。':k%2?'黒が一つ多い。次は必ず白に着きます。':(p===3?'右下に戻った。':'左上も白。')+'黒と白が対になるので偶数歩です。'
  }else{
   phase=opened()?'つなぎ替え中':k===0?'出発　輪は三つ':p===3?'右下に戻った。輪は '+n+' 個。':pos[p]+'　輪は '+n+' 個'
   note='右下に戻るのは必ず偶数歩。輪は三つから一歩ごとに一つ増減し、偶数歩では必ず奇数個。四つにはなりません。'
  }
 }
 if(page===1&&t===1&&!bridge&&n===4&&move.type!=='first'&&move.type!=='restore')note='全員が元の場所に戻ると、空きも含めて四つの輪。'
 if(page===2&&opened())note='空きが着いた色に、一歩を加えます。'
 set('phase',phase);set('note',note)
 const range=$('seek')
 range.value=Math.round(t*1000);range.style.setProperty('--at',t*100+'%')
 range.setAttribute('aria-valuetext',phase+' '+Math.round(t*100)+'%')
 controls()
}
function stop(){cancelAnimationFrame(raf);running=false}
function clear(){stop();drag=null;settle=null;manualSpeed=false;queue=[];autoloop=false;waiting=0;pending=false}
function setMove(m){move=m;t=0;bridge=m.type==='reveal';waiting=0;hitKey='';scene()}
function begin(){
 stop();running=true;last=performance.now();controls();raf=requestAnimationFrame(frame)
}
function pausePlay(){
 settle=null
 if(running){stop();controls();return}
 if(t===1&&!waiting){t=0;scene()}
 begin()
}
function advance(){
 const a=move.b

 if(page>=2)records.push(a)
 let m=queue.shift()
 if(m===undefined&&autoloop)m=page===0?2:(a.indexOf(3)===3?2:3)
 if(m===undefined){stop();controls();return}
 if(m==='special')setMove(make(a,0,1,'special'))

 else setMove(page===0?make(a,2,3):make(a,m))
}
function frame(now){
 if(!running)return
 if(settle){
  const d=settle,u=clamp((now-d.time)/d.ms)
  t=lerp(d.from,d.ok?1:0,ease(u))
  if(u===1){
   settle=null;stop()
   if(!d.ok)restoreDrag(d)
  }
  scene()
  if(running)raf=requestAnimationFrame(frame)
  return
 }
 let dt=Math.min(240,Math.max(0,now-last));last=now
 if(waiting>0){
  waiting-=dt
  if(waiting<=0){waiting=0;if(pending){handoff(move.b);return}advance();if(!running)return}
 }else{
  const length=manualSpeed?520:bridge?2450:page===0?3350:page===1?(guided()?2950:1950):page===2?780:1380
  t=Math.min(1,t+dt/(reduced?120:pending?930:length))
  if(t===1){
   if(pending||queue.length||autoloop)waiting=pending?120:page<2?2450:450
   else running=false
  }
  scene()
 }
 if(running)raf=requestAnimationFrame(frame)
}
function chapter(k){
 clear();page=k;histKey='';glowKey='!';records=[start];$('history').innerHTML='';$('gauge').innerHTML=''
 let c=copy[k]
 $('free').hidden=k!==3;$('next').hidden=k===3
 set('title',c[1]);set('lead',c[2]);set('summary',c[3]);set('more',c[4]);document.querySelector('details').open=false
 set('next',copy[(k+1)%4][0]+'へ　→')
 document.querySelectorAll('nav button').forEach((b,i)=>b.setAttribute('aria-current',i===k))
 $('examples').replaceChildren()
 if(k===2)for(let n of [2,4,6]){let btn=document.createElement('button');btn.textContent={2:'2手で往復',4:'4手で一周',6:'6手で遠回り'}[n];btn.onclick=()=>{for(let q of $('examples').children)q.setAttribute('aria-pressed',q===btn);route(n,true)};$('examples').append(btn)}
}
function handoff(a){
 chapter(1);entry=a
 autoloop=false
 setMove({a,b:a,i:2,j:3,type:'reveal'});begin()
}
function enter(k,demo=true){
 if(k===2&&page===1&&demo){
  chapter(2);setMove(make(start,2));return
 }
 if(k===3&&page===2&&demo){
  const path=records,previous=move,progress=landed()?1:0
  chapter(3);records=path
  move=previous;t=progress;bridge=false;hitKey='';scene()
  return
 }
 if(k===1&&page===0&&move&&demo){
  if(t>0&&t<1){queue=[];autoloop=false;pending=true;begin()}
  else handoff(state())
  return
 }
 chapter(k)
 if(k===0)setMove(make(goal,2,3))
 if(k===1){handoff(demo?goal.slice():entry.slice());return}
 if(k>=2)setMove(make(start,2))
 if(!demo||reduced)return
 if(k===0)autoloop=true
 else queue=k===2?[3]:[0,1,3]
 begin()
}
function manual(i){
 for(let q of $('examples').children)q.removeAttribute('aria-pressed')
 let a=state()
 if(page===1&&!settled()||t>0&&t<1||!adj(a.indexOf(3),i))return
 clear();if(t===1&&page>=2)records.push(a)
 if(guided()&&a[i]!==2)return
 const type=guided()?(bridge?'first':'back'):'slide'
 manualSpeed=type==='slide'
 setMove(make(a,i,a.indexOf(3),type));begin()
}
function route(n,restart=false){
 const a=restart?start:state()
 clear()
 if(restart)records=[start]
 else if(t===1)records.push(a)
 queue=tour(a.indexOf(3),n)
 setMove(make(a,queue.shift()));begin()
}
function action(){
 if(page===1){
  const a=state()
  clear()
  if(a[2]===3){queue=['special'];setMove(make(a,3,2,'restore'))}
  else setMove(make(a,0,1,'special'))
  begin();return
 }
 if(t>0&&t<1){pausePlay();return}
 if(page===0){let a=state();clear();setMove(make(a,2,3));begin()}
 else route(4)
}
// Keep a pointer capture on the persistent grid while the buttons are rebuilt.
const hit=$('hit')
function restoreDrag(d){
 move=d.old;t=d.oldT;bridge=move.type==='reveal';records=d.records
 histKey='';hitKey=''
}
hit.addEventListener('pointerdown',e=>{
 if(page===0||drag||settle||e.button!==0||!e.isPrimary||e.target.disabled||hit.children.length!==4)return
 const i=Number(e.target.dataset.cell),a=state(),j=a.indexOf(3)
 if(!adj(i,j)||guided()&&a[i]!==2)return
 const [x,y]=P(i),[xx,yy]=P(j)
 drag={id:e.pointerId,i,j,a,old:move,oldT:t,records,dx:xx-x,dy:yy-y,x:e.clientX,y:e.clientY,scale:460/hit.getBoundingClientRect().width,progress:0}
 if(waiting){stop();waiting=0;queue=[]}
 hit.setPointerCapture(e.pointerId)
})
hit.addEventListener('pointermove',e=>{
 const d=drag
 if(!d||d.id!==e.pointerId)return
 const x=e.clientX-d.x,y=e.clientY-d.y
 if(!d.started&&Math.hypot(x,y)<5)return
 if(!d.started){
  d.started=true
  for(const q of $('examples').children)q.removeAttribute('aria-pressed')
  const type=guided()?(bridge?'first':'back'):'slide'
  stop();queue=[];waiting=0
  if(t===1&&page>=2)records=records.concat([d.a])
  move=make(d.a,d.i,d.j,type);bridge=false;hitKey=''
 }
 d.progress=clamp((x*d.dx+y*d.dy)*d.scale/(216*216))
 // Invert smoothstep so the tile tracks the pointer exactly.
 t=Math.min(.849,.15+.7*(.5-Math.sin(Math.asin(1-2*d.progress)/3)))
 scene()
})
function release(e){
 const d=drag
 if(!d||d.id!==e.pointerId)return
 drag=null
 if(!d.started){if(e.type==='pointerup')manual(d.i);return}
 settle={...d,ok:e.type==='pointerup'&&d.progress>=.44,from:t,time:performance.now(),ms:reduced?1:175}
 begin()
}
for(const name of ['pointerup','pointercancel','lostpointercapture'])hit.addEventListener(name,release)
hit.addEventListener('click',e=>{if(page>0&&e.detail&&hit.children.length===4)e.stopPropagation()},true)
for(let k of ids){
 let b=document.createElement('button');b.innerHTML='<span>0'+(k+1)+'</span>'+copy[k][0];b.onclick=()=>enter(k);document.querySelector('nav').append(b)
}
$('seek').oninput=e=>{settle=null;stop();t=+e.target.value/1000;waiting=t===1&&(queue.length||autoloop||pending)?320:0;scene()}
$('play').onclick=pausePlay
$('next').onclick=()=>enter((page+1)%4)
$('action').onclick=action
$('reset').onclick=()=>enter(page,false)
enter(({'#tiles':1,'#steps':2,'#proof':3})[location.hash]||0)
