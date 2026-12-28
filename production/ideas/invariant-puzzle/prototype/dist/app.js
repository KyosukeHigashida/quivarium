'use strict'
const $=id=>document.getElementById(id),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const set=(id,t)=>{if($(id).textContent!==t)$(id).textContent=t}
const copy=[
 ['紐','二つの輪を、一つに。','金色の玉を外し、隣の穴に留めます。白い光は、どこまで進めるでしょう。','玉をタップしてつなぎ替える','なぜ輪が一つ増減する？','別々の輪を一か所ずつ開き、相手の端につなぐと、両方を通って戻る一つの輪になります。一つの輪を二か所で開いてつなぎ替えると、二本がそれぞれ閉じます。ほかの輪はそのままです。'],
 ['タイル','紐の端を運ぶのは、駒。','玉に数字がついて駒に。紐の反対側は、その駒の正しい場所に固定されています。','空きの隣の駒をタップ','どこからどこまでが一つの輪？','金の縁の駒から同じ色の紐をたどると、駒の帰る場所に着きます。そこにある駒からまた出発して、元の駒に戻れば一周です。正しい場所にいる駒は、自分だけで輪を作ります。'],
 ['足あと','右下に戻れるのは何手目？','空きは明るいマスから出発。引き返したり、遠回りしたりして、通る色を比べよう。','隣の駒をタップして空きを動かす','偶数手なら必ず右下？','二手で左上にも行けます。明るいマスへ戻るには偶数手かかり、右下はそのうちの一つです。'],
 ['証明','なぜ、あと二枚がそろわない？','1と2を入れ替えた盤から出発。完成には、空きが右下にあり、輪が四つ必要です。','駒を動かして、右下に戻った列を見る','どんな遠回りでも言える理由','一手で空きは隣の色に移り、輪は一つ増えるか減ります。だから明るいマスでは必ず奇数個、濃いマスでは必ず偶数個です。右下は明るいマス。そこに空きがある限り、輪が四つにはなりません。']
]
const inks=['#efb4cd','#aebeff','#ff9265','#73e4c9'],ivory='#fff6dc',gold='#ffd47b',deep='#0c302d'
const round=n=>Math.round(n*100)/100,point=p=>p.map(round).join(' ')
const circ=([x,y],r,f,c='none',w=1,extra='')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'" stroke="'+c+'" stroke-width="'+w+'" '+extra+'/>'
const text=(x,y,t,sz=18,col=ivory)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="'+sz+'" font-weight="600" fill="'+col+'">'+t+'</text>'
const path=(d,c,w,extra='')=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" fill="none" '+extra+'/>'
const group=(opacity,content)=>'<g opacity="'+opacity+'">'+content+'</g>'
const S='http://www.w3.org/2000/svg',lines=[]
for(let v of ids){
 let g=document.createElementNS(S,'g');g.id='cord'+v
 g.innerHTML=path('',deep,12)+path('','#081d1b',9)+path('',inks[v],7)+path('','#ffffff75',1.9,'stroke-dasharray="2 6"')
 $('threads').append(g);lines.push(g)
}
let page=0,move,t,records,queue=[],running=false,waiting=0,raf=0,last=0,autoloop=false,bridge=false,glowKey='',hitKey='',pending=false
const state=()=>t===1?move.b:move.a
function make(a,i,j=a.indexOf(3),type='slide'){
 if(type==='slide'&&!adj(i,j))throw Error('Illegal move')
 return {a,b:swap(a,i,j),i,j,type}
}
function light(a,coords,show){
 let key=show?page+':'+a.join(''):''
 if(key===glowKey)return
 glowKey=key;let out=''
 if(show&&!reduced)for(let c of cycles(a)){
  if(page===0&&c[0]<2)continue
  let pts=[]
  for(let i of c)pts.push(...coords[a[i]].slice().reverse())
  let d='M'+pts.map(point).join('L')+'Z'
  out+='<g><animateMotion dur="'+(1.75+.46*c.length)+'s" repeatCount="indefinite" path="'+d+'"/>'+circ([0,0],10,'#ffffff33')+circ([0,0],5,'white',deep,1.2)+'</g>'
 }
 $('glow').innerHTML=out
}
function face(p,v,alpha){
 let [x,y]=p,r=13+alpha*16,blank=v===3
 let edge=blank&&alpha>.3?'stroke-dasharray="5 4"':''
 return circ([x,y+3],r+2,'#051b1b80')+circ(p,r,'url(#brass)',deep,1.6)+circ(p,r-3,'#f6c76a',alpha?inks[v]:'#926524',2,edge)+
 group(alpha,circ(p,Math.min(r-4,23),deep)+circ(p,Math.min(r-5,21),blank?deep:ivory,inks[v],1.5,edge)+text(x,y+8,tile[v],blank?20:24,blank?ivory:deep))+
 group(1-alpha,circ([x-3,y-4],3.4,'#fff5bd'))
}
function scene(){
 const {a,b,i,j,type}=move,now=state(),isTrail=page===2
 const slide=bridge?ease((t-.24)/.67):page===0?0:1,show=bridge?ease((t-.03)/.39):page===0?0:1,top=bridge?ease((t-.52)/.45):show
 const zoom=1+.26*(1-slide);for(const id of ['threads','hardware','glow'])$(id).setAttribute('transform','translate(230 230) scale('+zoom+') translate(-230 -230)');
 const anim=bridge?0:t,undone=anim>.15&&anim<.85,info=motion(a,i,j,anim,slide)
 let grid='',metal='',tips='',coords=[],track=''
 for(let k of ids){
  let [x,y]=P(k,slide),alpha=k<2?top:show,dark=k===1||k===2
  if(alpha){
   grid+=group(alpha,'<rect x="'+(x-105)+'" y="'+(y-105)+'" width="210" height="210" rx="15" fill="'+(page>=2?(dark?'#15443f':'#537a6d'):'#204e46')+'" stroke="#ffffff10"/>')
   if(!isTrail)tips+=group(alpha,circ([x-77,y-77],16,deep,inks[k],1.8)+text(x-77,y-71,tile[k],16,inks[k]))
  }
 }
 if(isTrail){
  for(let m of info){
   const u=ease((t-.15)/.7),p=P(a.indexOf(m.v)),q=P(b.indexOf(m.v))
   m.end=p.map((v,i)=>lerp(v,q[i],u))
   m.labelOffset=lerp(p[0]<230?-45:45,q[0]<230?-45:45,u)
  }
  const ps=records.map(b=>P(b.indexOf(3)))
  if(t===1)ps.push(P(i));else ps.push(info[3].end)
  track=path('M'+ps.map(point).join('L'),gold,5,'stroke-dasharray="2 11"')+circ(P(3),38,'none',gold,2)+text(338,410,'出発点',18,gold)
 }
 for(let m of info){
  let {v,end,home,moving}=m,alpha=v<2?top:show,l=lines[v]
  let opacity=isTrail?0:v<2?top:1
  if(!moving)opacity*=1-.53*Math.sin(Math.PI*anim)**2
  l.setAttribute('opacity',opacity)
  if(!opacity)continue
  let pts=rope(m);coords[v]=pts
  let d='M'+pts.map(point).join('L')
  if(l.dataset.d!==d){for(let el of l.children)el.setAttribute('d',d);l.dataset.d=d}
  let socket=v===i||v===j
  let clearance=Math.min(...info.map(q=>Math.hypot(q.end[0]-home[0],q.end[1]-home[1])))
  metal+=group((v<2?top:1)*ease((clearance-9)/32),circ(home,18,deep,socket&&undone?ivory:inks[v],3)+circ(home,13,deep,inks[v],1.6)+group(alpha,text(home[0],home[1]+6,tile[v],16,inks[v])))
 }
 for(let m of info){
  let {v,end,home,moving}=m,alpha=v<2?top:show
  if(isTrail){
   let p=end
   if(v===3)metal+=circ(p,28,gold,deep,3)+text(p[0],p[1]+8,'空',22,deep)
   else metal+=text(p[0]+m.labelOffset,p[1]-39,tile[v],31,'#daeadb')
   continue
  }
  let tag=face(end,v,alpha)
  if(undone&&moving&&alpha>0&&Math.min(...ids.map(k=>Math.hypot(P(k,slide)[0]-end[0],P(k,slide)[1]-end[1])))>34){
   // A glass window in a raised counter keeps strands below it visible.
   let distance=100
   for(const q of info)if(q!==m)for(const p of coords[q.v]){
    if(Math.hypot(p[0]-q.home[0],p[1]-q.home[1])>34)distance=Math.min(distance,Math.hypot(p[0]-end[0],p[1]-end[1]))
   }
   const fade=ease((40-distance)/16)*ease((Math.min(...ids.map(k=>Math.hypot(P(k,slide)[0]-end[0],P(k,slide)[1]-end[1])))-34)/20)
   if(fade>0)tag=group(1-fade,tag)+group(fade,circ(end,27,'#123c3833',gold,2)+text(end[0],end[1]+7,tile[v],20,ivory))
  }
  metal+=group(v<2?top:1,tag)
 }
 if(page===0&&!bridge)tips+=text(230,49,undone?'紐の端を交換中':count(now)===4?'二つの輪':'一つの輪',23)+text(230,423,reduced?'金の玉でつながる':'白い光が輪を一周します',17,'#b6d7c9')
 $('grid').innerHTML=grid+track;$('hardware').innerHTML=metal;$('tips').innerHTML=tips
 light(now,coords,!isTrail&&(!bridge||t===1)&&(t===0||t===1))
 ui()
}
let histKey=''
function historyTable(){
 const list=records.concat(t===1?[move.b]:[]),num=list.length-1,keep=page===2?7:5
 let key=page+':'+num+':'+list.slice(-keep).map(a=>a.join('')).join()
 if(key===histKey)return
 histKey=key
 let data=list.slice(-keep),k0=list.length-data.length
 let rows=page===2?['手','空き']:['手','空き','輪']
 $('history').innerHTML='<table aria-label="一手ごとの記録"><tbody>'+rows.map((title,r)=>'<tr><th>'+title+'</th>'+data.map((a,k)=>{
 let p=a.indexOf(3),back=p===3&&k+k0>0,kind=page===2&&r===1?([1,2].includes(p)?'dark':'light'):back?'home':''
 return '<td class="'+kind+(k===data.length-1?' current':'')+'">'+[k+k0,pos[p],count(a)+'個'][r]+'</td>'
 }).join('')+'</tr>').join('')+'</tbody></table>'
}
function controls(){
 let partial=t>0&&t<1,lock=(bridge&&t<1)||partial,now=state(),z=now.indexOf(3)
 let toggle=running?'停止':'再開',key=[page,lock,t===0,t===1,now.join(''),toggle].join('/')
 if(hitKey===key)return
 hitKey=key
 let layer=$('hit');layer.replaceChildren()
 function add(label,fn,disabled=false){
  let btn=document.createElement('button');btn.setAttribute('aria-label',label);btn.disabled=disabled;btn.onclick=fn;layer.append(btn)
 }
 if(lock)add(toggle+'する',pausePlay)
 else if(page===0)add('二つの玉を入れ替える',action)
 else for(let i of ids)add(tile[now[i]]+(adj(z,i)?' を動かす':''),()=>manual(i),!adj(z,i))
 set('play',running?'停止':t===0?'開始':t===1&&!waiting?'再生':'再開')
 set('action',page===1?'実演を見る':'4手進む')
 $('action').hidden=page===2||page===0;set('hint',lock?'盤をタップで'+toggle:page===3?'空きの隣をタップ':copy[page][3])
 $('action').disabled=lock&&page===3; 
}
function ui(){
 const a=state(),{type}=move,n=count(a),opening=t>.15&&t<.85,k=records.length-1+(t===1?1:0)
 let phase='',stat='',note=''
 if(bridge&&t<1){
  phase=t<.4?'玉に「3」と「空」が現れる':'同じ紐が、盤の下段へ'
  stat='さっきの玉が、パズルの駒になる。'
  note='紐の反対の端は、盤の穴に留めたままです。'
 }else if(page<2||page===3){
  phase=t<=.15?'金の玉を二つ外す':t<.36?'① 穴は盤に残る':t<.69?'② 紐の端を交換する':t<.85?'③ 隣の穴に留める':count(move.b)<count(move.a)?'二つの輪が一つに':'一つの輪が二つに'
  if(page===0){
   stat=opening?'玉と穴が離れた':(t>=.85?count(move.b):n)-2+' 個の輪'
   note='紐が交差しても、そこではつながりません。金の玉から、次の紐へ進めます。'
  }else if(page===1){
   if(bridge)phase=n===4?'完成形。四つとも自分に戻る輪。':'下の二枚が、さっきの一つの輪。'
   if(type==='special')phase='問題を作る特別な交換　1 と 2'
   if(type==='restore')phase=t===1?'完成形。四つとも自分に戻る輪。':'まず「3」を戻して完成形へ'
   const pair=move.i>=2&&move.j>=2&&move.a.slice(2).every(v=>v>=2)
   let section=bridge?'':pair?'下段':type==='special'?'上段':''
   let change=count(move.b)-count(move.a)
   stat=opening?'二か所を開いています':(section?section+' '+(change<0?'2 → 1':'1 → 2')+'　｜　':'')+'全体 '+(t>=.85?count(move.b):n)+' 個'
   if(t===0||bridge)stat=n===4?'完成形　自分に戻る輪が四つ':'盤全体で '+n+' 個の輪'
   note=type==='special'?'上の二枚だけを入れ替えて、解きたい問題を作ります。':n===4&&(t===0||bridge)?'左上の小さな刻印が帰る場所。どの駒も自分の場所にいます。':type==='restore'?'正しい位置の駒には、小さな輪が一つずつできます。':'各マスの左上が帰る場所。白い光を追うと、同じ輪にいる駒が分かります。'
  }
 }
 if(page>=2){
  historyTable()
  const p=a.indexOf(3)
  if(page===2){
   phase=t>0&&t<1?'隣の色へ一歩':k===0?'右下から出発':p===3?'右下に戻った！':'空きは'+pos[p]
   stat=t>0&&t<1?'第 '+(k+1)+' 手　'+pos[move.j]+' → '+pos[move.i]:k+' 手目　'+(k%2?'奇数・濃いマス':'偶数・明るいマス')
   note='一歩ごとに色が変わるので、右下へ戻れるのは偶数手だけ。'
  }else{
   phase=t>0&&t<1?'第 '+(k+1)+' 手　つなぎ替え中':p===3?(k?'右下に戻った。':'出発点。')+'輪は '+n+' 個':'空きは'+pos[p]+'、輪は '+n+' 個'
   stat='目標　右下に空き ＋ 輪が四つ'
   note='緑の列が右下に戻った手。戻るには偶数手必要です。輪は三つから一手ごとに一つ増減するので、偶数手後は必ず奇数個です。'
  }
 }
 if(page===1&&t===1&&n===4){stat='完成形　輪は全部で 4 個';note='どの駒も自分の穴に戻っています。'}
 if(reduced&&page===1&&note.includes('白い光'))note='駒と同じ色の紐をたどり、次の駒へ。元に戻るまでが一つの輪です。'
 if(page===3&&records.length===1&&t<1)note='空きが右下に戻った列を緑で示します。輪はいくつ残るでしょう。'
 set('phase',phase);set('stat',stat);set('note',note)
 $('seek').value=Math.round(t*1000);$('seek').setAttribute('aria-valuetext',phase+' '+Math.round(t*100)+'%')
 controls()
}
function stop(){cancelAnimationFrame(raf);running=false}
function clear(){stop();queue=[];autoloop=false;waiting=0;pending=false}
function setMove(m){move=m;t=0;bridge=m.type==='reveal';waiting=0;hitKey='';scene()}
function begin(){
 stop();running=true;last=performance.now();controls();raf=requestAnimationFrame(frame)
}
function pausePlay(){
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
 else if(m==='restore')setMove(make(a,3,2,'restore'))
 else setMove(page===0?make(a,2,3):make(a,m))
}
function frame(now){
 if(!running)return
 let dt=Math.min(240,Math.max(0,now-last));last=now
 if(waiting>0){
  waiting-=dt
  if(waiting<=0){waiting=0;if(pending){handoff(move.b);return}advance();if(!running)return}
 }else{
  let length=bridge?2450:page===0?3350:page===1?3450:page===2?780:1380
  t=Math.min(1,t+dt/(reduced?120:pending?930:length))
  if(t===1){
   if(pending||queue.length||autoloop)waiting=pending?120:bridge?1320:move.type==='special'?1550:page<2?2450:450
   else running=false
  }
  scene()
 }
 if(running)raf=requestAnimationFrame(frame)
}
function chapter(k){
 clear();page=k;histKey='';glowKey='!';records=[start];$('history').innerHTML=''
 let c=copy[k]
 if(k===3)$('reset').before($('action'));else $('next').before($('action'))
 set('title',c[1]);set('lead',reduced&&k===0?'金色の玉を外し、隣の穴に留めます。輪の数を見てみよう。':c[2]);set('summary',c[4]);set('more',c[5]);document.querySelector('details').open=false
 set('next',k===3?'紐に戻る ↺':'次へ　'+copy[k+1][0]+' →')
 document.querySelectorAll('nav button').forEach((b,i)=>b.setAttribute('aria-current',i===k))
 $('examples').replaceChildren()
 if(k===2)for(let n of [2,4,6]){let btn=document.createElement('button');btn.textContent={2:'2手で往復',4:'4手で一周',6:'6手で遠回り'}[n];btn.onclick=()=>route(n,true);$('examples').append(btn)}
}
function handoff(a){
 chapter(1);let joined=a[2]===3
 queue=joined?['restore','special',2]:['special',2]
 autoloop=!reduced
 setMove({a,b:a,i:2,j:3,type:'reveal'});begin()
}
function enter(k,demo=true){
 if(k===1&&page===0&&move&&demo){
  if(t>0&&t<1){queue=[];autoloop=false;pending=true;begin();set('next','盤を表示中…')}
  else handoff(state())
  return
 }
 chapter(k)
 if(k===0)setMove(make(goal,2,3))
 if(k===1){
  if(demo){handoff(goal);return}
  setMove(make(start,2))
 }
 if(k>=2)setMove(make(start,2))
 if(!demo||reduced)return
 if(k===0)autoloop=true
 else queue=k===2?[3,...tour(3,4),...tour(3,6)]:[0,1,3]
 begin()
}
function manual(i){
 let a=state()
 if(t>0&&t<1||!adj(a.indexOf(3),i))return
 clear();if(t===1&&page>=2)records.push(a)
 setMove(make(a,i));begin()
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
 if(page===1){handoff(goal);return}
 if(t>0&&t<1){pausePlay();return}
 if(page===0){let a=state();clear();setMove(make(a,2,3));begin()}
 else route(4)
}
for(let k of ids){
 let b=document.createElement('button');b.innerHTML='<b>0'+(k+1)+'</b>'+copy[k][0];b.onclick=()=>enter(k);document.querySelector('nav').append(b)
}
$('seek').oninput=e=>{stop();t=+e.target.value/1000;waiting=t===1&&(queue.length||autoloop||pending)?320:0;scene()}
$('play').onclick=pausePlay
$('again').onclick=()=>{stop();waiting=0;t=0;scene();begin()}
$('next').onclick=()=>enter((page+1)%4)
$('action').onclick=action
$('reset').onclick=()=>enter(page,false)
enter(location.hash==='#tiles'?1:0)
