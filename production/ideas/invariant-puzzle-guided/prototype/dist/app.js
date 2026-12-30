'use strict'
const $=id=>document.getElementById(id),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const set=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s}
const TRY=9,late=k=>k>=5&&k<TRY,order=[TRY,0,1,2,3]
const copy={
 [TRY]:['試す','あと少しなのに','駒を空きへすべらせて、真ん中の完成図と同じ並びにしてみよう。','まわりの点は何？','点の一つ一つが、駒の並び方です。動かすたびに隣の点へ移り、見た並びの点が黒くなります。赤い点が、いまの並びです。'],
 0:['輪','二つの点を入れかえると','盤をいったん隠して、紐だけを見ます。赤と青を入れかえると、輪はいくつになるだろう。','右上の輪が変わらないのは？','赤と青の点で紐を開き、相手の端とつなぎます。別々の輪なら二本がつながって一つに、同じ輪なら二つに分かれます。切っていない輪は、そのままです。'],
 1:['一手','一手で、輪はどうなる？','どの駒も、同じ番号の席と紐で結ばれています。駒をすべらせて、輪を見ていよう。','紐は何を結んでいる？','隅の小さい番号が席、丸の中の番号が駒です。駒から同じ番号の席へ紐をたどり、そこにいる駒から、また次の席へ。出発点に戻ると一つの輪です。空きにも、右下に自分の席があります。'],
 2:['足あと','空きは、どの色に着く？','空きが着いたマスの色を、一歩ずつ積みます。白にいるとき、何歩進んでいるだろう。','偶数歩なら必ず右下？','二歩で左上にも行けます。右下と左上は、どちらも白です。白と黒は必ず交互に来るので、白にいれば偶数歩、黒にいれば奇数歩です。'],
 3:['比べる','なぜ、そろわない？','輪の数に、空きが黒なら 1 を足します。二つずつ組にすると、余りは出るだろうか。','なぜ、歩数のかわりに色を見る？','白にいれば偶数歩、黒にいれば奇数歩でした。だから歩数を覚えていなくても、空きの色を見れば足ります。一手動かすと、輪は一つ増えるか減り、空きの色も必ず変わります。二つの変化を合わせると 2 か 0。偶数か奇数かは、いつまでも同じです。'],
 4:['自由実験','自由実験','好きな並びを作って、完成形と比べよう。','完成できるか、どう見分ける？','輪の数に、空きが黒なら 1 を足します。その数が偶数か奇数かを、完成形と比べます。同じなら必ずそろい、違えば決してそろいません。「1 と 2 を交換」は、すべらせるだけではできない特別な入れかえです。']
}
const lessonStart=[2,1,0,3]
let inspecting=false,found=[],focusRing=-1,ringKey='',previousMeter=null
const ink='#21231f',paper='#f9f8f3',blue='#224fc5',red='#d34025',colors=[ink,ink,red,blue]
const pt=p=>p.map(x=>Math.round(x*100)/100).join(' '),line=q=>'M'+q.map(pt).join('L')
const dot=([x,y],r,c,stroke='none',w=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="'+w+'"/>'
const label=([x,y],s,sz,c=ink)=>'<text text-anchor="middle" x="'+x+'" y="'+(y+sz*.35)+'" font-size="'+sz+'" font-weight="500" fill="'+c+'">'+s+'</text>'
const group=(o,g)=>'<g opacity="'+o+'">'+g+'</g>'
const ns='http://www.w3.org/2000/svg',paths=[]
function prepare(n){
 configure(n)
 colors.length=0
 for(const i of ids)colors.push(i===lastCell?blue:i===(n===2?0:lastCell-1)?red:ink)
 paths.length=0;$('threads').replaceChildren()
 document.querySelector('#stage svg').setAttribute('viewBox','0 0 '+extent+' '+extent)
 $('hit').style.gridTemplateRows=$('hit').style.gridTemplateColumns='repeat('+side+',1fr)'
 for(const v of ids){
 let p=document.createElementNS(ns,'path')
 p.id='line'+v;p.setAttribute('stroke',colors[v]);p.setAttribute('fill','none');p.setAttribute('stroke-linecap','round');p.setAttribute('stroke-linejoin','round')
 $('threads').append(p);paths.push(p)
}
// Cut out just the lower stroke at a crossing. Grid lines remain visible in the gap.
$('defs').innerHTML=ids.slice(0,lastCell).map(i=>'<mask id="gap'+i+'" maskUnits="userSpaceOnUse" x="0" y="0" width="676" height="676"><rect width="676" height="676" fill="white"/><g id="cuts'+i+'"></g></mask>').join('')
for(let v=0;v<lastCell;v++)paths[v].setAttribute('mask','url(#gap'+v+')')
}
prepare(2)
function crossings(coords){
 const bounds=coords.map(pts=>{
  let l=Infinity,r=-Infinity,b=-Infinity,t=Infinity
  for(let k=0;k<pts.length;k+=4){
   const x=pts[k][0],y=pts[k][1]
   l=Math.min(l,x);r=Math.max(r,x);b=Math.max(b,y);t=Math.min(t,y)
  }
  return {l,r,b,t}
 })
 for(let i=0;i<lastCell;i++){
  const a=coords[i];let holes=''
  if(a)for(let j=i+1;j<=lastCell;j++){
   const b=coords[j];if(!b)continue
   const A=bounds[i],B=bounds[j]
   if(A.r<B.l||B.r<A.l||A.b<B.t||B.b<A.t)continue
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
let page=TRY,move,t,records,queue=[],running=false,waiting=0,raf=0,last=0,autoloop=false,bridge=false,glowKey='',hitKey='',pending=false,histKey=''
let entry=lessonStart,drag=null,settle=null,manualSpeed=false
const guided=()=>page===1&&bridge
const settled=()=>t===1||t===0&&!running&&page!==1
const landed=()=>t>=.85&&!bridge,opened=()=>!bridge&&t>.15&&!landed(),state=()=>landed()?move.b:move.a
function make(a,i,j=a.indexOf(lastCell),type='slide'){
 if(type==='slide'&&!adj(i,j))throw Error('Illegal move')
 return {a,b:swap(a,i,j),i,j,type}
}
function trace(a,coords){
 const show=!reduced&&page!==2&&page!==TRY&&!bridge&&(inspecting?focusRing>=0:t===1)
 const key=show?page+':'+a.join('')+move.i+move.j+':'+focusRing:''
 if(key===glowKey)return
 glowKey=key;let html=''
 if(show)for(const c of cycles(a)){
  if(inspecting?!c.includes(focusRing):!c.includes(move.i)&&!c.includes(move.j))continue
  const first=inspecting?c.indexOf(focusRing):0
  const order=c.slice(first).concat(c.slice(0,first))
  const [ox,oy]=coords[a[order[0]]].at(-1)
  const d=line(order.flatMap(i=>coords[a[i]].slice().reverse()).map(([x,y])=>[x-ox,y-oy]))+'Z'
  html+='<g><animateMotion dur="'+(1.45+.36*c.length)+'s" repeatCount="1" fill="freeze" begin="indefinite" path="'+d+'"/>'+dot([ox,oy],inspecting?8:5.3,ink,paper,1.7)+'</g>'
 }
 $('trace').innerHTML=html
 if(html){for(let el of $('trace').querySelectorAll('animateMotion')){el.addEventListener('endEvent',()=>el.parentNode?.remove(),{once:true});el.beginElement()}}
}
function scene(){
 const {a,b,i,j}=move,trail=page===2||page===TRY
 const slide=1,show=bridge?ease((t-.1)/.76):page===0?0:1,top=show
 const anim=bridge?0:t,sliding=page>0&&!bridge&&move.type!=='special',info=motion(a,i,j,anim,slide,sliding),coords=[],extra=34*(1-slide)
 let grid='',pins='',marks=''
 for(const k of ids){
  const [x,y]=P(k,slide),alpha=k<2?top:show,shade=dark(k)
  if(alpha&&!trail&&k!==lastCell){
   marks+=group(alpha,label([x-74,y-74],tile[k],side===3?26:22,page>=3&&shade&&state().indexOf(lastCell)===k?paper:'#686960'))
  }
  if(page>=2&&page<=4&&shade)grid+='<rect x="'+(x-104)+'" y="'+(y-104)+'" width="208" height="208" fill="#62645f"/>'
 }
 if(side===3){
  grid+='<path d="M14 230H662 M14 446H662 M230 14V662 M446 14V662" stroke="#c5c6be" fill="none"/>'
 }else if(show>0){
  let y=P(2,slide)[1]
  grid+=group(show,'<path d="M14 '+(y-108)+'H446M230 '+(y-108)+'v216" stroke="#c5c6be" fill="none" stroke-width="1"/>')
  grid+=group(top,'<path d="M230 14V230" stroke="#c5c6be" fill="none" stroke-width="1"/>')
 }
 let tiles=''
 const reveal=show
 if(page>0)for(const {v,end,moving} of info){
  if(v===lastCell)continue
  const [x,y]=end,focus=moving&&!bridge?Math.sin(Math.PI*t):0
  const opacity=reveal
  tiles+=group(opacity,'<rect x="'+(x-104)+'" y="'+(y-104)+'" width="208" height="208" fill="'+'#fffffc'+'" fill-opacity="'+(trail?.94:.96)+'" stroke="'+(focus>.1?colors[v]:'#b9bbb2')+'" stroke-width="'+(1.2+focus*1.7)+'"/>')
 }
 $('tiles').innerHTML=tiles
 if(trail){
  for(const {v,end} of info)if(v!==lastCell)pins+=dot(end,26,ink)+label(end,tile[v],27,paper)
 }
 for(let m of info){
  let {v,moving}=m,el=paths[v],alpha=trail?0:1
  if(!moving)alpha*=page===0&&v===1?.37:1-.32*Math.sin(Math.PI*anim)**2
  if(inspecting){
   const selected=found.find(c=>c.includes(v))
   alpha=selected?(selected.includes(focusRing)?1:.4):.72
   el.setAttribute('stroke',selected&&selected.includes(focusRing)?red:ink)
  }else el.setAttribute('stroke',colors[v])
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
   let alpha=show,opacity=page===0&&v===1?.37:1,r=10+(side===3?24:16)*alpha
   const blank=v===lastCell
   const mark=blank?dot(end,11-4*alpha,blue):dot(end,r,inspecting?found.find(c=>c.includes(focusRing)&&c.includes(v))?red:ink:colors[v])+group(ease((alpha-.55)/.45),label(end,tile[v],side===3?35:27,paper))
   pins+=group(opacity,mark)
  }
  // Show the fixed end where its own thread emerges from under a tile.
  for(let {v,home} of info){
   const alpha=show
   if(!coords[v])continue
   const space=Math.min(...info.map(q=>Math.hypot(q.end[0]-home[0],q.end[1]-home[1])))
   const open=ease(space/34),offset=alpha*(state().indexOf(lastCell)===v?0:side===3?34:26)*(1-open)
   const strand=coords[v]
   let p=home
   for(let k=1;offset>0&&k<strand.length;k++){
    const q=strand[k],length=Math.hypot(q[0]-home[0],q[1]-home[1])
    if(length>=offset){p=home.map((x,j)=>lerp(x,q[j],offset/length));break}
   }
   ends+=group(Math.max(alpha,ease((space-11)/19)),dot(p,5.4+2.6*open,paper,colors[v],2.3))
  }
  pins+=ends
 }
 $('grid').innerHTML=grid;$('pins').innerHTML=marks+pins
 trace(state(),coords);ui()
}
function meter(list,rest){
 const {black,white,total}=steps(list)
 const grew=previousMeter!==null&&total===previousMeter+1
 previousMeter=total
 const cap=Math.max(4,Math.ceil(Math.max(black,white)/4)*4)
 const stack=(n,cls,active)=>{
  const shown=n-Math.max(0,Math.max(black,white)-12),h=100/Math.min(12,cap)
  const blocks=Array.from({length:shown},(_,i)=>'<i class="'+(grew&&active&&i===shown-1?'drop':'')+'" style="height:'+h+'%"></i>').join('')
  return '<div aria-hidden="true" class="pile '+cls+'">'+blocks+'</div>'
 }
 const lastDark=dark(list.at(-1).indexOf(lastCell))
 $('gauge').innerHTML='<div class="stacks">'+stack(black,'black',lastDark)+stack(white,'white',!lastDark)+'</div><div class="sum"></div>'
}
function ringUI(a,n){
 const key=[a.join(),inspecting,found.length,focusRing,settled(),running].join('/')
 if(key===ringKey)return
 ringKey=key
 const cs=cycles(a),items=inspecting?found:cs
 const cap=ids.length
 $('solveFree').hidden=side!==3||inspecting
 $('solveFree').disabled=!settled()||running
 set('inspect',inspecting?'駒を動かす':'輪を数える')
 set('title',inspecting?'輪を数える':'自由実験')
 $('tools').hidden=inspecting
 set('lead',inspecting?'駒を押して、一つの輪をたどろう。':copy[4][2])
 for(const b of $('sizes').children)b.setAttribute('aria-pressed',+b.dataset.n===side)
 const row=$('loops');row.replaceChildren()
 for(const [k,c] of items.entries()){
  const b=document.createElement('button')
  b.setAttribute('aria-label',(k+1)+'番目の輪をたどる')
  b.setAttribute('aria-pressed',c.includes(focusRing))
  b.disabled=!settled()||running
  b.onclick=()=>{if(!inspecting)toggleCount();pick(c[0])}
  b.innerHTML='<i></i>';row.append(b)
 }
 const c=found.find(x=>x.includes(focusRing))
 set('route',c?c.concat(c[0]).map(i=>tile[a[i]]).join(' → '):inspecting?'どの駒からでも始められます。':'')
 $('compare').innerHTML='<div class="target" style="--side:'+side+'">'+ids.map(v=>'<i>'+(v===lastCell?'':tile[v])+'</i>').join('')+'</div>'
 $('rings').hidden=!inspecting
 $('balance').innerHTML=compare(a)
}
function pick(i){
 const c=cycles(state()).find(x=>x.includes(i))
 const k=c.indexOf(i)
 const pos=found.findIndex(x=>x.includes(i))
 found[pos<0?found.length:pos]=c.slice(k).concat(c.slice(0,k))
 focusRing=i;glowKey='';ringKey='';scene()
}
function toggleCount(){
 if(!settled())return
 clear();inspecting=!inspecting;found=[];focusRing=-1;hitKey='';glowKey='';ringKey='';scene()
}
function history(){
 const list=landed()?records.concat([move.b]):records,key=page+':'+list.length+':'+list.at(-1).join('')
 if(key!==histKey){histKey=key;meter(list)}
 if(resting())$('gauge').lastElementChild.innerHTML='<strong>'+(list.length-1)+' 歩</strong>'
}
// Text changes only while the board is at rest. Pictures carry the motion.
const resting=()=>settled()&&!running&&!waiting&&!queue.length&&!drag
// Rings and one square for a dark vacancy, paired in columns. An odd one stands out.
function pairs(rings,black,x,y,gap=17,r=5.6){
 const total=rings+black;let g=''
 for(let i=0;i<total;i++){
  const p=[x+(i>>1)*gap,y+(i%2)*gap],odd=total%2&&i===total-1,c=odd?red:ink
  if(odd)p[1]+=gap/2
  g+=i<rings?dot(p,r,'none',c,odd?2.2:1.5):'<rect x="'+(p[0]-r)+'" y="'+(p[1]-r)+'" width="'+2*r+'" height="'+2*r+'" fill="'+c+'"/>'
 }
 return g
}
const chip=a=>+dark(a.indexOf(lastCell)),matches=a=>(count(a)+chip(a)-ids.length)%2===0
function compare(a,name='いま'){
 const w=Math.ceil(ids.length/2)*17
 return '<svg class="pairs" viewBox="0 0 300 58" role="img" aria-label="'+name+'の並びは、完成形と'+(matches(a)?'同じ':'違う')+'">'
 +label([17,8],name,12)+pairs(count(a),chip(a),14,27)
 +'<path d="M'+(w+30)+' 2V56" stroke="#c9c9c0"/>'+label([w+59,8],'完成',12)+pairs(ids.length,0,w+52,27)+'</svg>'
}
// The twelve boards within reach form one circle. The finished board is not on it.
let circle=[],goalArt=''
function around(){
 circle=[lessonStart.slice()]
 for(let i=0;i<11;i++){
  const a=circle.at(-1),z=a.indexOf(3)
  circle.push(goal.filter(j=>adj(z,j)).map(j=>swap(a,z,j)).find(b=>!circle.some(c=>c.join()===b.join())))
 }
 for(let i=0;i<4;i++){
  const x=74+(i%2)*32,y=74+(i>>1)*32
  goalArt+='<rect x="'+x+'" y="'+y+'" width="30" height="30" fill="'+(i<3?'#fffffc':'none')+'" stroke="#b9bbb2"/>'+(i<3?label([x+15,y+15],i+1,16):'')
 }
}
let orbitKey=''
function orbit(){
 const list=landed()?records.concat([move.b]):records,seen=new Set(list.map(a=>a.join())),now=state().join(),key=seen.size+now
 if(orbitKey!==key||!$('balance').firstChild){
  orbitKey=key
  let g=goalArt
  circle.forEach((a,i)=>{
   const w=i*Math.PI/6-Math.PI/2,p=[105+82*Math.cos(w),105+82*Math.sin(w)],k=a.join()
   g+=dot(p,k===now?8:6,k===now?red:seen.has(k)?ink:paper,k===now?red:ink,1.4)
  })
  $('balance').innerHTML='<svg class="orbit" viewBox="0 0 210 210" role="img" aria-label="完成図と、これまでに見た並び">'+g+'</svg>'
 }
 return seen.size
}
function controls(){
 const lock=!settled()||!!waiting&&(page===1||page===4),now=state(),z=now.indexOf(lastCell)
 const toggle=running?'停止':'再開',key=[page,lock,t===0,t===1,now.join(''),toggle,!!waiting].join('/')
 if(hitKey===key)return
 hitKey=key
 const layer=$('hit');layer.replaceChildren()
 function add(label,fn,disabled=false){
  let btn=document.createElement('button');btn.setAttribute('aria-label',label);btn.disabled=disabled;btn.onclick=fn;btn.dataset.cell=layer.children.length;layer.append(btn)
 }
 if(page===4){
  $('undo').disabled=lock||inspecting||records.length===1&&!landed()
  $('swap').disabled=lock||inspecting
  $('walk').disabled=inspecting
  set('walk',running?'停止':waiting||t>0&&t<1?'再開':'空きを一周')
  $('inspect').disabled=lock
  $('seek').disabled=$('play').disabled=inspecting
 }
 $('hit').classList.toggle('busy',lock)
 if(lock&&page>=1)add('移動中',()=>{},true)
 else if(lock)add(toggle+'する',pausePlay)
 else if(page===0)add('二つの点を入れ替える',action)
 else for(let i of ids){
  if(inspecting){add(tile[now[i]]+' の輪をたどる',()=>pick(i));continue}
  const enabled=adj(z,i)&&(!guided()||now[i]===0)
  add(tile[now[i]]+(enabled?' を動かす':''),()=>manual(i),!enabled)
 }
 set('play',running?'停止':t===0?'開始':t===1&&!waiting?'再生':'再開')
 set('action',page===1?'1 と 2 を特別に交換':'空きを一周')
 if(page===1){
  $('action').hidden=true
  $('next').hidden=bridge||lock
  set('next','足あとへ　→')
  return
 }
 $('action').hidden=page!==3
 $('action').disabled=lock&&page===3
}
function ui(){
 const a=state(),n=count(a),p=a.indexOf(lastCell),k=records.length-1+(landed()?1:0)
 let phase='',note=''
 if(page===TRY){
  const seen=orbit(),home=a.join()===lessonStart.join()
  phase=seen===12?'たどり着ける並びは、これで全部。':k===0?'逆なのは、1 と 3 だけ。':home?'最初の並びに戻ってきた。':k<6?'そろいそう？':'まだ、そろわない。'
  note=seen===12?'十二通りの中に、完成図はなかった。なぜだろう。':k===0?'空きの隣の駒を、すべらせるか押してみよう。':'動かすと、まわりの点が一つずつ黒くなる。'
 }else if(bridge){
  phase='赤い 1 を空きへすべらせよう。'
  note='青い点が空き。駒が紐の端を運びます。'
 }else if(page===0||page===1){
  const before=count(move.a),after=count(move.b),same=after>before
  phase=landed()?(same?'一つの輪が二つに分かれた。　＋1':'二つの輪が一つにつながった。　−1'):same?'赤と青は、同じ輪の上。':'赤と青は、別々の輪の上。'
  note=landed()?'輪の合計　'+before+' → '+after:page===0?'図を押して、入れかえよう。':'輪の合計　'+before
  if(page===0)for(const btn of $('examples').children)btn.setAttribute('aria-pressed',+btn.dataset.same===+same)
 }else if(page===4){
  const same=matches(a)
  ringUI(a,n)
  phase=inspecting?'数えた輪　'+found.length+' 個':n===ids.length?'完成。':same?'完成形と同じ。':'完成形と違う。'
  note=inspecting?(found.length===n?'すべての輪をたどりました。':'まだたどっていない駒か、空きを押そう。'):n===ids.length?'すべての駒と空きが、自分の席に戻りました。':same?'この並びは、必ずそろえられます。':'この並びは、何手動かしてもそろいません。'
 }else if(page===2){
  history()
  phase=k===0?'右下の白から出発。':dark(p)?'黒に着いた。':'白に着いた。'
  note=k===0?'駒を空きへすべらせて、空きを歩かせよう。':dark(p)?'黒が一つ多いので、奇数歩。':'白と黒が同じ数なので、偶数歩。'
 }else{
  balance()
  phase=k===0?'いまは一つ余る。完成形は余らない。':'動かしても、一つ余ったまま。'
  note=k===0?'何手か動かせば、余りは消えるだろうか。':'輪が一つ増えるか減ると、空きの色も変わる。完成形とは違うままなので、そろわない。'
 }
 // Hold wording through a move. Introductory pages change once, on landing.
 if(resting()||page<2||inspecting||!$('phase').textContent){set('phase',phase);set('note',note)}
 const range=$('seek')
 range.value=Math.round(t*1000);range.style.setProperty('--at',t*100+'%')
 range.setAttribute('aria-valuetext',Math.round(t*100)+'%')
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
 if(m===undefined&&autoloop)m=page===0?2:(a.indexOf(lastCell)===3?2:3)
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
 if(now<last){raf=requestAnimationFrame(frame);return}
 let dt=Math.min(240,Math.max(0,now-last));last=now
 if(waiting>0){
  waiting-=dt
  if(waiting<=0){waiting=0;if(pending){handoff(move.b);return}advance();if(!running)return}
 }else{
  const length=manualSpeed?475:page===4?(move.type==='special'?870:690):bridge?2450:page===0?3350:page===1?1950:page===2?780:1380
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
 clear();inspecting=false;found=[];focusRing=-1;ringKey='';previousMeter=null
 if(k!==4&&side!==2)prepare(2)
 if(side===2)start.splice(0,4,...(k===4?[1,0,2,3]:lessonStart))
 document.body.dataset.page=k
 for(const name of ['solveFree','sizes','tools','rings','inspect'])$(name).hidden=k!==4
 $('seek').disabled=$('play').disabled=false
 $('compare').replaceChildren()
 page=k;histKey='';orbitKey='';$('phase').textContent='';glowKey='!';records=[start.slice()];$('balance').innerHTML='';$('gauge').innerHTML=''
 let c=copy[k]
 $('free').hidden=k!==3;$('next').hidden=k===3||k===4
 set('title',c[1]);set('lead',c[2]);set('summary',c[3]);set('more',c[4]);document.querySelector('details').open=false
 set('next',(k===TRY?'なぜ？　':'')+copy[k===TRY?0:(k+1)%4][0]+'へ　→')
 document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-current',+b.dataset.page===k))
 $('examples').replaceChildren()
 if(k===0)for(const same of [0,1]){
  const b=document.createElement('button')
  b.textContent=same?'同じ輪を開く':'別々の輪を開く';b.dataset.same=same
  b.onclick=()=>{clear();setMove(make(same?swap(start,2,3):start.slice(),2,3));begin()}
  $('examples').append(b)
 }
 if(k===2)for(let n of [2,4,6]){let btn=document.createElement('button');btn.textContent={2:'2手で往復',4:'4手で一周',6:'6手で遠回り'}[n];btn.onclick=()=>{for(let q of $('examples').children)q.setAttribute('aria-pressed',q===btn);route(n,true)};$('examples').append(btn)}
}
function handoff(a){
 chapter(1);entry=a
 autoloop=false
 setMove({a,b:a,i:2,j:3,type:'reveal'});begin()
}
function enter(k,demo=true,input=null){
 Later.stop()
 document.body.dataset.half=k===4?'free':late(k)?'two':'one'
 set('part',k===4?'自由実験':late(k)?'Ⅱ　完成形と同じなら、なぜ解ける？':'Ⅰ　なぜ、そろわない？')

 $('first').hidden=late(k);$('second').hidden=!late(k)
 $('balance').replaceChildren()
 if(late(k)){
  clear();if(side!==3)prepare(3);page=k;document.body.dataset.page=k
  document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-current',+b.dataset.page===k))
  Later.enter(k,input);return
 }
 if(k===4){
  const path=page===3&&demo?records.map(a=>a.slice()):null,prev=move,done=landed()
  chapter(4)
  if(path){records=path;move=prev;t=done?1:0;bridge=false;scene()}
  else setMove(make(start.slice(),lastCell-1))
  return
 }
 if(k===2&&page===1&&demo){
  chapter(2);setMove(make(start.slice(),2));return
 }
 if(k===3&&page===2&&demo){
  const path=records,previous=move,progress=landed()?1:0
  chapter(3);records=path
  move=previous;t=progress;bridge=false;hitKey='';scene()
  return
 }
 if(k===1&&page===0&&move&&demo){
  set('part','Ⅰ　なぜ、そろわない？')
  if(t>0&&t<1){queue=[];autoloop=false;pending=true;begin()}
  else handoff(state())
  return
 }
 chapter(k)
 if(k===0)setMove(make(start.slice(),2,3))
 if(k===1){handoff(demo||entry.length!==4?lessonStart.slice():entry.slice());return}
 if(k>=2)setMove(make(start.slice(),2))

}
function manual(i){
 for(let q of $('examples').children)q.removeAttribute('aria-pressed')
 let a=state()
 if(page===1&&!settled()||t>0&&t<1||!adj(a.indexOf(lastCell),i))return
 clear();if(t===1&&page>=2)records.push(a)
 if(guided()&&a[i]!==0)return
 const type=guided()?(bridge?'first':'back'):'slide'
 manualSpeed=type==='slide'
 setMove(make(a,i,a.indexOf(lastCell),type));begin()
}
function route(n,restart=false){
 const a=restart?start.slice():state()
 clear()
 if(restart)records=[start.slice()]
 else if(t===1)records.push(a)
 queue=tour(a.indexOf(lastCell),n)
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
 if(inspecting||page===0||drag||e.button!==0||!e.isPrimary)return
 const r=hit.getBoundingClientRect(),i=Math.floor((e.clientX-r.left)*side/r.width)+side*Math.floor((e.clientY-r.top)*side/r.height)
 if(settle&&!settle.ok){
  const d=settle;stop();settle=null
  if(i===d.i){
   drag={...d,id:e.pointerId,x:e.clientX,y:e.clientY,base:ease((t-.15)/.7)}
   drag.progress=drag.base;hit.setPointerCapture(e.pointerId);return
  }
  restoreDrag(d);scene()
 }
 if(!settled()||running||waiting){
  if(!running&&!waiting&&!settle&&t>0&&t<1)return
  if(page===1&&!bridge&&running)return
  clear();t=bridge||t>=.5?1:0;hitKey='';scene()
 }
 const a=state(),j=a.indexOf(lastCell)
 if(!adj(i,j)||guided()&&a[i]!==0)return
 const [x,y]=P(i),[xx,yy]=P(j)
 drag={id:e.pointerId,i,j,a,old:move,oldT:t,records,dx:xx-x,dy:yy-y,x:e.clientX,y:e.clientY,scale:extent/hit.getBoundingClientRect().width,progress:0}
 if(waiting){stop();waiting=0;queue=[]}
 hit.setPointerCapture(e.pointerId)
})
hit.addEventListener('pointermove',e=>{
 const d=drag
 if(!d||d.id!==e.pointerId)return
 const x=e.clientX-d.x,y=e.clientY-d.y
 if(!d.started&&Math.hypot(x,y)<(e.pointerType==='touch'?9:5))return
 if(!d.started){
  d.started=true
  for(const q of $('examples').children)q.removeAttribute('aria-pressed')
  const type=guided()?(bridge?'first':'back'):'slide'
  stop();queue=[];waiting=0
  if(t===1&&page>=2)records=records.concat([d.a])
  move=make(d.a,d.i,d.j,type);bridge=false;hitKey=''
 }
 d.progress=clamp((d.base||0)+(x*d.dx+y*d.dy)*d.scale/(216*216))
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
hit.addEventListener('click',e=>{if(!inspecting&&page>0&&e.detail&&hit.children.length===ids.length)e.stopPropagation()},true)
for(const k of [TRY,0,1,2,3,5,6,7,8,4]){
 const b=document.createElement('button'),name=!late(k)?copy[k][0]:['一周','運搬','整列','最後'][k-5]
 const num=k===TRY?0:k<4?k+1:k
 b.dataset.page=k;b.innerHTML=k===4?name:'<span>0'+num+'</span><em>'+name+'</em>'
 b.setAttribute('aria-label',k===4?name:num+' '+name)
 b.onclick=()=>enter(k);document.querySelector('nav').append(b)
}
$('seek').oninput=e=>{settle=null;stop();t=+e.target.value/1000;waiting=t===1&&(queue.length||autoloop||pending)?320:0;scene()}
$('play').onclick=pausePlay
$('next').onclick=()=>enter(page===TRY?0:(page+1)%4)
$('action').onclick=action
$('reset').onclick=()=>{const mode=inspecting;enter(page,false);if(mode)toggleCount()}
$('inspect').onclick=toggleCount
for(const b of $('sizes').children)b.onclick=()=>{
 const mode=inspecting
 if(side===+b.dataset.n)return
 clear();prepare(+b.dataset.n);enter(4,false)
 if(mode)toggleCount()
}
$('walk').onclick=()=>{
 if(running){pausePlay();set('walk','再開');return}
 if(t>0&&t<1||waiting){begin();return}
 route(4)
}
$('swap').onclick=()=>{
 const a=state()
 clear();if(landed())records.push(a)
 setMove(make(a,a.indexOf(0),a.indexOf(1),'special'));begin()
}
$('undo').onclick=()=>{
 const path=records.slice()
 if(!landed())path.pop()
 if(!path.length)return
 clear();histKey='';ringKey='';hitKey=''
 records=path
 if(path.length===1){setMove(make(path[0],lastCell-1));return}
 const b=records.pop(),a=records.at(-1),diff=ids.filter(i=>a[i]!==b[i])
 move={a,b,i:diff[0],j:diff[1],type:a.indexOf(lastCell)===b.indexOf(lastCell)?'special':'slide'}
 t=1;bridge=false;scene()
}
$('free').onclick=()=>enter(5)
$('solveFree').onclick=()=>enter(8,true,state().slice())
function openView(){
 const k=({'#try':TRY,'#rings':0,'#turn':5,'#carry':6,'#place':7,'#last':8,'#tiles':1,'#steps':2,'#proof':3,'#free':4,'#count':4})[location.hash]??TRY
 if(k===4&&page===4){
  if(inspecting!==(location.hash==='#count')){
   if(!settled()){clear();t=landed()?1:0;scene()}
   toggleCount()
  }
  return
 }
 enter(k)
 if(location.hash==='#count')toggleCount()
}
addEventListener('hashchange',openView)
around()
openView()
let stripKey=''
function balance(){
 const list=landed()?records.concat([move.b]):records,key=list.length+':'+list.at(-1).join('')
 if(key===stripKey&&$('balance').firstChild)return
 stripKey=key
 const keep=7,from=Math.max(0,list.length-keep),w=37;let g=''
 list.slice(from).forEach((a,i)=>{
  const last=i+from===list.length-1
  g+='<g opacity="'+(last?1:.5)+'">'+pairs(count(a),chip(a),13+i*w,30,14,4.7)+'</g>'
  if(last)g+=label([20+i*w,9],'いま',12)
 })
 $('balance').innerHTML='<svg class="pairs" viewBox="0 0 340 58" role="img" aria-label="一手ごとの余りと、完成形">'+g+'<path d="M282 2V56" stroke="#c9c9c0"/>'+label([312,9],'完成',12)+pairs(4,0,305,30,14,4.7)+'</svg>'
}
