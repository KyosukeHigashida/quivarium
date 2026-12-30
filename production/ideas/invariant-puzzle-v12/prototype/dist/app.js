'use strict'
const $=id=>document.getElementById(id)
const say=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s}
const pick=a=>a[Math.floor(Math.random()*a.length)]
const TABS=[['swap','入れかえる'],['why','二枚の札'],['judge','見ぬく']]
let found=false;try{found=localStorage.getItem('invariant-door')==='1'}catch{}
const template=$('stage').cloneNode(true)
let board
function button(text,fn,{main=false,disabled=false}={}){const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;b.disabled=disabled;if(main)b.className='main';return b}
const actions=(...list)=>$('actions').replaceChildren(...list.filter(Boolean))
function help(q,a){$('help').hidden=!q;$('help').open=false;$('help').firstElementChild.textContent=q||'';$('help').lastElementChild.textContent=a||''}


/* ---- 遊ぶ: 必ずそろう盤 ---- */
const SHAPES=[[2,2,[3,5,6]],[3,2,[4,8,13,18]],[3,3,[4,7,11,16,22,28]],[4,4,[12,26,45,80]]]
let lastArt=0
const play={
 shape:2,level:[0,0,0,0],wins:[],done:false,round:0,
 enter(given){
  board.lift=false;board.strings=false;board.ontap=null
  say('title','絵をそろえよう');say('lead','空きの隣の駒を、押すかすべらせて動かします。どの盤も、必ずそろいます。')
  help('','')
  this.shapes();this.deal(given)
 },
 shapes(){
  $('shapes').replaceChildren(...SHAPES.map(([w,h],i)=>{const b=button(w+' × '+h,()=>{this.shape=i;this.shapes();this.deal()});b.setAttribute('aria-pressed',i===this.shape);return b}))
 },
 deal(given){
  halt();const [w,h,steps]=SHAPES[this.shape],k=steps[Math.min(this.level[this.shape],steps.length-1)]
  let a=given,path=[]
  if(!a)for(let t=0;t<900;t++){
   const m=Model.mix(w,h,w*h>9?k:k+2*Math.floor(t/60)+(t%60>20?Math.floor(Math.random()*30):0));a=m.board;path=m.path
   if(w*h>9?!Model.solved(a):Math.abs(Model.distance(w,h,a)-k)<=1&&!Model.solved(a))break
  }
  this.done=false;this.moves=0;this.art=(this.round++)%6
  board.door=null;board.set(w,h,a,{art:this.art,trail:path});board.lock(false)
  say('message',given?'裏から持ち帰った盤。自分の手でそろえてみよう。':this.wins.length?'つぎの絵は、もう少し混ざっています。':'あと少しで、絵がつながります。');this.side()
 },
 side(){
  const {w,h}=board,s=this.wins.slice(-3)
  $('extra').innerHTML='<div class="goal"><svg viewBox="0 0 '+w*S+' '+h*S+'" role="img" aria-label="完成した絵">'+artwork(this.art,w,h)+'</svg><p>完成した絵</p>'+('<div class="shelf" role="img" aria-label="そろえた絵 '+this.wins.length+' 枚">'+s.map(([w,h,k])=>'<svg viewBox="0 0 '+w*S+' '+h*S+'">'+artwork(k,w,h)+'</svg>').join('')+'<i></i>'.repeat(3-s.length)+'</div>')+'</div>'
  if(this.done)actions(board.door&&button('扉の向こうへ',board.door,{main:true}),button('つぎの盤',()=>this.deal(),{main:!board.door}))
  else actions(button('ヒント',()=>this.hint()),button('ほかの盤',()=>this.deal()))
 },
 hint(){
  const i=board.n<=9?Model.best(board.w,board.h,board.a):board.trail.at(-1)
  if(i>=0){board.hinted=i;board.draw()}
 },
 moved(){
  if(!Model.solved(board.a)||this.done)return
  this.done=true;lastArt=this.art;this.level[this.shape]++;this.wins.push([board.w,board.h,this.art])
  // 三枚そろえると、最後の一枚が扉になる
  if(this.wins.length>=3||found){board.door=()=>cross(true);found=true;$('gate').hidden=false;try{localStorage.setItem('invariant-door','1')}catch{}}
  board.locked=true;board.refresh();board.finish()
  say('message',board.door?'そろった！　……最後の一枚が、開いている。':'そろった！');this.side()
 }
}

/* ---- 裏・入れかえる: 一回ごとに、そろう・そろわないが入れかわる ---- */
const swapping={
 enter(){
  halt();this.count=0;this.record={};this.auto=false
  $('shapes').replaceChildren();board.lift=true;board.strings=false;board.ontap=null
  board.set(3,3,Model.goal(9),{art:lastArt});board.lock(false)
  say('title','裏では、駒をつまめる');say('lead','二枚を順に押すか、重ねて入れかえよう。隣から空きへは、駒、空きの順に押しても動かせます。')
  say('message','まずは一回、好きな二枚を入れかえよう。')
  help('自分ではそろえられないときは？','「おまかせ」を押すと、いちばん短い道ですべらせます。どうしてもそろわない盤では、7 と 8 が逆の盤を目指します。')
  this.show()
 },
 show(){
  const n=Math.max(4,this.count);let h=''
  for(let i=Math.max(1,n-7);i<=n;i++){const r=this.record[i];h+='<li class="'+(i===this.count?'now':'')+'"><b>'+(r===undefined?'':r?'○':'×')+'</b><span>'+i+'</span></li>'}
  $('extra').innerHTML='<div class="tally"><p>入れかえた回数と、そろったかどうか</p><ol>'+h+'</ol></div>'
  const odd=this.record[this.count]===false
  actions(button('おまかせでそろえる',()=>this.solve(),{main:!!this.count&&!odd,disabled:!this.count||Model.solved(board.a)||odd}),
   odd&&button('残す二枚を選ぶ',()=>this.choose(),{main:true}),
   odd&&button('二枚の札へ',()=>open('why')),
   button('はじめから',()=>this.enter()))
 },
 choose(){
  board.picked=-1
  board.ontap=i=>{
   const v=board.a[i]
   if(v===8)return
   if(board.picked<0||board.picked===v){
    board.picked=board.picked===v?-1:v;board.draw()
    say('message',board.picked<0?'逆に残す二枚を押そう。':(v+1)+' と、もう一枚は？')
    return
   }
   const path=Model.remaining(board.a,board.picked,v)
   this.release();this.solve(path)
  }
  board.refresh();board.draw()
  say('message','逆に残す二枚を押そう。')
  actions(button('選ぶのをやめる',()=>{this.release();this.result()}))
 },
 release(){
  board.ontap=null;board.picked=-1;board.refresh();board.draw()
 },
 result(){
  const ok=Model.solved(board.a);this.record[this.count]=ok
  if(ok)board.finish()
  const pair=board.a.flatMap((v,i)=>i===v?[]:[i+1])
  say('message',ok?'そろった！　もう一回入れかえたら？':pair.join(' と ')+' が逆。残る二枚を変えてみよう。すべらせて消せるか、札で調べよう。')
  this.show()
 },
 async solve(path){
  const t=halt();this.auto=true;board.el.classList.remove('done')
  for(const b of $('actions').children)b.disabled=true
  say('message','すべらせています。')
  await board.play(t,path)
  if(!t.stop){this.auto=false;this.result()}
 },
 moved({type,before,after}){
  if(this.auto)return
  board.el.classList.remove('done')
  if(type==='lift'){this.count++;this.tried=false;say('message','すべらせるだけで、元の絵に戻せる？　自分で試しても、おまかせでもいい。');this.show()}
  if(type==='slide'){delete this.record[this.count];this.show()}
  if(this.count&&Model.solved(after.a))this.result()
 }
}

/* ---- なぜ: 二枚の札 ---- */
// names=false のあいだは、札が何を見ているかを伏せておく
function showCards(a,{open=true,names=true,was=''}={}){
 const c=board.state,n=c.count
 if(!$('cards').firstChild)$('cards').innerHTML=['loops','hole'].map(k=>'<div class="card" data-k="'+k+'"><div class="turn"><i class="back">裏</i><i class="front">表</i><i class="shut">？</i></div><p></p></div>').join('')
 for(const el of $('cards').children){
  const k=el.dataset.k;el.dataset.side=open?c[k]?'front':'back':'shut'
  if(board.busy)continue
  el.lastElementChild.innerHTML=!names?'<b>'+(k==='loops'?'左の札':'右の札')+'</b>':k==='loops'?'<b>輪の数</b><span>'+(open?was+n+' 個・'+(n%2?'奇数':'偶数'):'いくつ？')+'</span>':'<b>空きのマス</b><span>'+(open?was+(c[k]?'明るい':'暗い'):'どちら？')+'</span>'
 }
}
const why={
 enter(){
  halt();this.seen={};this.inside=false;this.last=null;$('shapes').replaceChildren()
  board.lift=true;board.strings=false;board.ontap=null;board.set(3,3,Model.goal(9),{art:lastArt});board.lock(false)
  say('title','盤についた、二枚の札');say('lead','駒を押して、次に空きか別の駒を押そう。二枚の札はどうなる？')
  say('message','まず、8 を空きへすべらせよう。');help('','')
  board.hinted=7;board.draw();showCards(board.a,{names:false});this.show()
 },
 show(){
  const row=(k,name,text)=>'<li class="'+(this.seen[k]?'on':'')+'"><span>'+name+'</span><b>'+(this.seen[k]?text:'？')+'</b></li>'
  $('extra').innerHTML='<ul class="rules">'+row('slide','すべらせる','二枚とも返る')+row('lift','つまんで入れかえる','左の札だけ返る')+'</ul>'
  const all=this.seen.slide&&this.seen.lift
  actions(all&&!this.inside&&button('札のしくみをのぞく',()=>this.look(),{main:true}),all&&button('見ぬいてみる　→',()=>open('judge'),{main:this.inside}),button('そろった盤に戻す',()=>this.back()))
 },
 look(){
  const old=board.svg.cloneNode(true)
  this.inside=true;board.strings=true;this.redraw(board.a)
  if(!quiet){
   old.querySelector('defs').remove();old.classList.add('fading')
   board.el.append(old)
   old.animate([{opacity:1},{opacity:0}],{duration:520}).finished.then(()=>old.remove())
  }
  say('title','札が見ているもの');say('lead','駒と、帰る席とを紐で結びました。紐をたどって一周すると、一つの輪。左の札は輪の数を、右の札は空きのいるマスの明るさを見ています。')
  say('message','もう一度、駒を動かして、輪と札をいっしょに見てみよう。')
  help('なぜ、輪の数が変わるの？','二枚を入れかえると、二本の紐の端が入れかわります。別々の輪どうしなら、つながって一つ減ります。同じ輪の中なら、分かれて一つ増えます。すべらせるのは、駒と空きの入れかえ。空きの帰る席は右下。金色の紐で結んであります。')
  scrollTo(0,0);this.show()
 },
 redraw(a){board.set(3,3,a,{look:this.inside?'plain':'art',art:lastArt});board.lock(false);showCards(board.a,{names:this.inside});this.last=board.a.slice()},
 back(){this.redraw(Model.goal(9));say('message','二枚とも「表」。ここから好きに動かしてみよう。')},
 moved({type,before,after}){
  const x=before.count,y=after.count
  this.last=board.a.slice();this.seen[type]=(this.seen[type]||0)+1;showCards(board.a,{names:this.inside});this.show()
  const c=after,same=c.loops===c.hole
  if(this.inside)say('message','輪が '+x+' 個から '+y+' 個になって、左の札が返った。'+(type==='slide'?'駒と空きが交代。空きは'+(c.hole?'明るい':'暗い')+'マスへ移って、右の札も返った。':'空きは動いていないので、右の札はそのまま。'))
  else if(this.seen.slide&&this.seen.lift)say('message',same?'札は同じ向き。すべらせるだけで、そろった盤まで行ける。':'札がばらばら。すべらせると必ず二枚いっしょに返るので、「二枚とも表」にはもう戻れない。')
  else if(type==='slide')say('message',this.seen.slide<3?'二枚いっしょに返った。もう何手か、すべらせてみよう。':'何度すべらせても、いつもいっしょ。こんどは、つまんで入れかえてみよう。')
  else say('message','左の札だけが返った。ここから、すべらせてみよう。')
 }
}

/* ---- 見ぬく: 当ててから、おまかせで確かめる ---- */
const HUES=['#ff8f73','#8fb0ff','#6fd6b4','#d79bff','#f48fb8','#9fdcf0','#c6d86c','#ffffff','#c9a27a'],GOLDEN='#ffcf6b'
const judge={
 streak:[],round:0,
 enter(){
  $('shapes').replaceChildren();board.lift=false;board.strings=true
  say('title','この盤は、そろう？');say('lead','勘でも、数えてもかまいません。駒を押すと輪に色がつきます。空きの金色の輪も、一つと数えます。')
  help('','')
  this.deal()
 },
 deal(){
  halt();this.round++;this.answer=null;this.found=[]
  // 一回めはそろわない盤、二回めはそろう盤。そのあとは、どちらか
  const swaps=this.round<3?this.round:1+Math.floor(Math.random()*(this.round>3?4:2)),slides=this.round===2?1: this.round>1?Math.floor(Math.random()*(this.round>3?14:4)):0
  let a
  do{a=Model.goal(9);for(let i=0;i<swaps;i++){const p=Math.floor(Math.random()*8),q=(p+1+Math.floor(Math.random()*7))%8;a=Model.swap(a,p,q)}
   let last=-1;for(let i=0;i<slides;i++){const z=Model.hole(a),j=pick(Model.neighbours(3,a).filter(x=>x!==last));a=Model.swap(a,z,j);last=z}
  }while(!Model.distance(3,3,a))
  this.start=a;board.ontap=i=>this.count(i);board.set(3,3,a,{look:'plain'});board.lock(false);showCards(a,{open:false})
  say('message','すべらせるだけで、そろうと思う？');this.show()
 },
 show(){
  $('extra').innerHTML=(this.answer!==null||!this.found.length?'':'<div class="found"><span>見つけた輪</span>'+this.found.map((_,i)=>'<i style="border-color:'+(_.some(q=>board.a[q]===8)?GOLDEN:HUES[i])+'"></i>').join('')+'</div>')+(this.streak.length?'<p class="score">これまでの正解　'+this.streak.filter(Boolean).length+' / '+this.streak.length+'</p>':'')
  if(this.answer===null)actions(button('そろう',()=>this.guess(true),{main:true}),button('そろわない',()=>this.guess(false),{main:true}))
 },
 count(i){
  if(this.answer!==null)return
  const c=Model.loops(board.a).find(c=>c.includes(i));if(!this.found.some(f=>f.includes(i)))this.found.push(c)
  const lit={};this.found.forEach((f,k)=>f.forEach(p=>lit[board.a[p]]=f.some(q=>board.a[q]===8)?GOLDEN:HUES[k]));board.lit=lit;board.draw();board.trace(i)
  if(this.found.flat().length===9){showCards(this.start);say('message','札が開いた。さて、そろう？')}
  this.show()
 },
 async guess(g){
  const t=halt(),truth=Model.solvable(3,this.start);this.answer=g;board.ontap=null;board.lit=null
  showCards(this.start,{});say('message','すべらせて、確かめよう。');actions()
  board.lock(true);this.pending=true
  await new Promise(r=>setTimeout(r,1050));if(t.stop)return
  await this.run(t,truth,g)
 },
 async run(t,truth,g){
  board.busy=true;$('cards').classList.add('busy')
  await board.play(t);if(t.stop)return
  board.busy=false;this.pending=false;$('cards').classList.remove('busy');showCards(board.a)
  board.lock(true);if(truth)board.finish()
  const right=g===truth;this.streak.push(right);this.show()
  say('message',(right?'当たり！　':'はずれ。　')+(truth?'はじめの札は同じ向き。だから、そろった。':'はじめの札はばらばら。だから、7 と 8 が逆のまま残った。'))
  actions(button('つぎの盤',()=>{board.ontap=null;this.deal()},{main:true}),truth&&button('表へ持ち帰って、自分でそろえる',()=>{play.shape=2;cross(false,this.start)}))
 },
 moved(){showCards(board.a)}
}
const stages={play,swap:swapping,why,judge}
function open(name,given){
 if(name===tab&&!given)return
 halt();if(board)board.cancel()
 tab=name;const back=name!=='play'
 let scene=scenes.get(name)
 const fresh=!scene||!!given
 if(fresh){
  const el=template.cloneNode(true)
  scene={el,board:new Board(el.querySelector('#board'),{onmove:r=>stages[name].moved(r)})}
  scenes.set(name,scene)
 }
 $('stage').replaceWith(scene.el);board=scene.board
 document.documentElement.classList.toggle('ura',back);document.body.dataset.tab=name
 board.look=back?BACK:FRONT
 say('name',back?'不変量パズル':'スライドパズル');$('story').hidden=!back
 $('cards').hidden=name!=='why'&&name!=='judge';$('key').hidden=name!=='judge'
 $('gate').hidden=!back&&!found;say('gate',back?'表へもどる':'裏へ')
 document.querySelector('nav').hidden=!back
 for(const b of document.querySelector('nav').children)b.setAttribute('aria-current',b.dataset.tab===name)
 if(fresh)stages[name].enter(given)
 else if(name==='judge'&&judge.pending)judge.run(job,Model.solvable(3,judge.start),judge.answer)
 else if(name==='swap'&&swapping.auto){swapping.auto=false;board.lock(false);delete swapping.record[swapping.count];say('message','途中の盤から、もう一度試そう。');swapping.show()}
 if(back&&board.kind==='art'&&board.art!==lastArt){
  const done=board.el.classList.contains('done')
  board.set(3,3,board.a,{art:lastArt})
  if(done)board.finish()
 }
 if(back&&!mini.a)small()
 scrollTo(0,0);history.replaceState?.(null,'','#'+name)
}
// 扉をくぐる。最後の一枚のあったところから、もう一つの世界が広がる
let crossing=false
function cross(inward,given){
 if(crossing)return
 halt()
 const go=()=>open(inward?'swap':'play',given)
 if(quiet){go();return}
 crossing=true;document.querySelector('main').inert=true;const v=$('veil'),r=(inward&&tab==='play'?board.cells.lastElementChild:$('gate')).getBoundingClientRect(),at=' at '+(r.x+r.width/2)+'px '+(r.y+r.height/2)+'px)'
 v.style.transition='none';v.style.opacity=1;v.style.background=inward?'#14151c':'#f9f8f3';v.style.clipPath='circle(0px'+at;v.hidden=false;v.getBoundingClientRect()
 v.style.transition='';v.style.clipPath='circle(150vmax'+at
 setTimeout(()=>{go();v.style.opacity=0},880);setTimeout(()=>{v.hidden=true;crossing=false;document.querySelector('main').inert=false},1300)
}
$('gate').onclick=()=>cross(tab==='play')
for(const [k,name] of TABS){const b=button(name,()=>open(k));b.dataset.tab=k;document.querySelector('nav').append(b)}
addEventListener('keydown',e=>{
 const k={ArrowLeft:1,ArrowRight:-1,ArrowUp:board.w,ArrowDown:-board.w}[e.key]
 if(!k||board.locked||board.ontap||!e.target.closest?.('#board'))return
 e.preventDefault();const z=Model.hole(board.a),i=z+k;if(i>=0&&i<board.n)board.slide(i)
})
// 解説の小さな盤
const mini=new Board($('mini'));mini.look=BACK
function small(){mini.set(3,3,Model.goal(9),{look:'plain'});mini.strings=true;mini.lock(true);mini.draw()}
$('turn').onclick=async()=>{$('turn').disabled=true;for(const i of [7,4,5,8])await new Promise(r=>{mini.change(i,Model.hole(mini.a),'slide',420);mini.landed=r});$('turn').disabled=false}
const first=location.hash.slice(1);open(stages[first]?first:'play')
