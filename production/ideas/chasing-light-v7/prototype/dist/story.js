// 章と文章と操作。文章はここだけにある。
// 各場面: title=見出し, body=一言, go=ボタン, slot=つまみ, target=絵の中で光る所, grab=つかめる所
const stage=$('#stage'),grab=$('#grab'),slot=$('#slot')
let ch=0,st='',busy=false,run=0,jobs=[],paused=false,drag=null,round=0,hidden=true

// ── 時間のかかる動き。章を移ると run が変わり、古い動きは捨てられる。
function tween(sec,fn){return new Promise(done=>jobs.push({run,at:0,sec:calm?.05:sec,fn,done}))}
const wait=sec=>tween(sec,()=>{})
function playTo(end,rate=1.68){return new Promise(done=>jobs.push({run,end,rate,done}))}
function tick(dt){
 jobs=jobs.filter(j=>j.run===run)
 for(const j of [...jobs]){
  if(j.fn){j.at=Math.min(j.sec,j.at+dt);j.fn(ease(j.at/j.sec));if(j.at<j.sec)continue}
  else{if(paused)continue;S.tm=Math.min(j.end,S.tm+dt*j.rate*the().k);sync();if(S.tm<j.end-1e-7)continue}
  jobs.splice(jobs.indexOf(j),1);j.done()
 }
}
const to=(key,n,sec=.6)=>{const a=S[key];return a===n?null:tween(sec,f=>{S[key]=mix(a,n,f)})}
async function rewind(n=0){if(Math.abs(S.tm-n)>1e-6)await to('tm',n,.3+.09*Math.abs(S.tm-n));S.inkAt=-9}
async function look(z){
 if(S.q===z)return
 S.moving=true;eyes();const a=S.q;await tween(1.75,f=>{S.q=mix(a,z,f)});S.q=z;S.moving=false;S.inkAt=now();eyes();await wait(.3)
}

// ── 場面
const ends={race:3,up:6,star:6,sync:5.4}
const scenes=[
{name:'窓辺',start:'see',
 async set(){S.show='';S.names=true;S.cw=1;S.course=.8;S.cruise=-4},view:0,
 see:{title:'窓の外を、Bの船が走っていく。',body:'ここは宇宙基地。窓の前に<b>A</b>、船に<b>B</b>。ふたりの目を借りて、同じできごとを見比べよう。',
  target:r=>[r.p(0,1.5)[0],r.p(0,1.5)[1],r.far*2.5],go:[['Bの船に乗る',async()=>{S.names=false;S.bx=-S.cruise;await look(1);open(1,false)}]]}},

{name:'どっちが動いてる？',start:'drift',view:1,
 async set(){S.show='';S.bw=1;S.run=1;round=0;S.cw=1},
 drift:{title:'Bには、基地が動いて見える。',body:'船はゆれず、音もしない。動いているのは、どっちだろう？',go:[['窓を閉めて、船の中で調べる',shut]]},
 closed:{title:'船は走っている？　止まっている？',body:'外は見えない。ボールを投げて、落ち方で見破ろう。',target:()=>S.ball.px?[S.ball.px[0],S.ball.px[1],24]:[-99,0,1],go:[['ボールを投げる',toss]]},
 guess:{title:'まっすぐ上がって、手に戻った。',body:'船は走っている？　止まっている？',go:[['走っている',()=>reveal(1)],['止まっている',()=>reveal(0)]]},
 ran:{title:'船は、走っていた。',body:()=>round<2?'走る電車の中でも、物はふつうに落ちる。もう一度、見破れるかな？':'止まった船でも走る船でも、ボールの動きは同じだった。',go:()=>round<2?[['もう一度、窓を閉める',shut]]:[['見破る方法は？',()=>show('law')]]},
 stood:{title:'船は、止まっていた。',body:()=>round<2?'ボールの動きだけで決められた？　もう一度やってみよう。':'走る船でも止まった船でも、ボールの動きは同じだった。',go:()=>round<2?[['もう一度、窓を閉める',shut]]:[['見破る方法は？',()=>show('law')]]},
 law:{title:'中からは、見破れない。',body:'<b>まっすぐ同じ速さで走る船では、何をしても、止まった船と同じことが起きる。</b>ひとつめの手がかり。',go:[['では、光なら？',()=>open(2)]]}},

{name:'光を追いかける',start:'ready',view:0,
 async set(){S.show='race'},
 ready:{title:'Bが、光を追いかける。',body:'船とボールと光が、同時にスタート。船もボールも、光の8割の速さで飛ぶ。',target:(r)=>[...r.p(0,0,1.5).slice(0,2),18],go:[['スタート',async()=>{await look(0);await rewind();await playTo(3,1.4);show('lead')}]]},
 lead:{title:'光は、じわじわ引き離す。',body:'Aには、ボールが船と並んで見える。ではBの目で見ると、光はどう逃げていく？',slot:'time',go:[['ゆっくり',()=>chase('slow')],['いつもの速さ',()=>chase('same')]]},
 chased:{title:'光は、いつもの速さで逃げた。',body:'ボールは止まって見えるのに。<b>追いかけても、光の速さは変わらない。</b>ふたつめの手がかり。',slot:'time',go:[['すると、何が起きる？',()=>open(3)]]}},

{name:'時間',start:'ready',view:1,
 async set(){S.show='up'},
 ready:{title:'光を、天井の鏡へ。',body:'鏡ではね返り、まっすぐ戻ってくる。Bの時計で何目盛り？',target:(r)=>[...r.foot.slice(0,2),20],go:[['光を放つ',async()=>{await look(1);await rewind();await playTo(6);show('straight')}]]},
 straight:{title:'Bの時計で、6目盛り。',body:'同じ光を、窓の外のAが見ていた。光はどんな道を通っただろう？',slot:'time',go:[['Aの目で見る',async()=>{await rewind();await look(0);show('pull')}]]},
 pull:{title:'船を、右へ引っぱろう。',body:'船が進めば、時間も進む。光の道を追いかけて。',grab:'ship',go:[['自動で進める',async()=>{await look(0);await playTo(6);show('long')}]]},
 long:{title:'Aには、ななめの長い道。',body:'光の速さはだれにも同じ。<b>長い道には、長い時間がかかる。</b>Aの時計は10、Bの時計は6。',slot:'time',go:[['船の速さを変えてみる',async()=>{await look(0);await rewind(6);show('speed')}]]},
 speed:{title:'速い船ほど、道が長い。',body:'光の道がのびると、AとBの時計の差もひらく。つまみを動かして見比べよう。',slot:'speed',go:[['Bの腕時計も、ゆっくり？',async()=>{await to('course',.8,.5);show('watch')}]]},
 watch:{title:'ゆっくりなのは、光だけ？',body:'Bは腕時計もしている。光の往復が6目盛りのあいだに、腕時計はいくつ進む？',go:[['腕時計も6',()=>show('all')],['腕時計は10',()=>show('caught')]]},
 caught:{title:'それだと、見破れてしまう。',body:'窓を閉めていても、<b>光と時計のずれ</b>で「走っている」とわかる。見破れないはずだった。',go:[['考えなおす',()=>show('watch')]]},
 all:{title:'時計も、心臓も、いっしょに。',body:'ずれれば見破れてしまうから、すべてがそろう。<b>光の道がのびたぶん、時間がのびる。</b>',go:[['次は、前と後ろへ光を放つ',()=>open(4)]]}},

{name:'同時',start:'ready',view:1,
 async set(){S.show='sync'},
 ready:{title:'船のまん中から、前と後ろへ。',body:'光が届くと、壁のランプが灯る。どちらが先に灯るかな？',target:(r)=>[...r.foot.slice(0,2),20],go:[['光を放つ',async()=>{await look(1);await rewind();await playTo(3,1.2);show('both')}]]},
 both:{title:'ふたつ同時に、灯った。',body:'Bには、前も後ろも同じ距離。では、Aの目で見ると？',slot:'time',go:[['同時',syncA],['後ろが先',syncA],['前が先',syncA]]},
 rear:{title:'後ろが、先に灯った。',body:'<b>後ろの壁は光を迎えにいき、前の壁は光から逃げる。</b>前の光は、まだ追いかけている。',go:[['前に届くまで見る',async()=>{await look(0);await playTo(5.4,2.2);show('differ')}]]},
 differ:{title:'「同時」は、ふたりで違う。',body:'動いているのがどちらか、だれにも決められない。だから<b>Aの順番も、Bの同時も正しい。</b>',slot:'time',go:[['長さも、ふたりで違う？',()=>open(5)]]}},

{name:'長さ',start:'ready',view:1,
 async set(){S.show='star';if(!S.wide)await to('wide',1,.5)},
 ready:{title:'ふたつの光で、星を灯す。',body:'上と前へ、光を同時に放つ。<b>いっしょに戻ったときだけ</b>、まん中の星が灯る。',target:(r)=>[...r.foot.slice(0,2),24],go:[['光を放つ',async()=>{await look(1);await rewind();await playTo(6);show('lit')}]]},
 lit:{title:'星が、灯った。',body:'上の鏡も前の鏡も、Bには同じ距離。Aの目で見ても、この星は灯る？',slot:'time',go:[['灯る',()=>show('one')],['灯らない',()=>show('nope')]]},
 nope:{title:'灯った星は、消せない。',body:'星はひとつ。Bの前で灯ったのに「Aには一度も灯らなかった」とはならない。',go:[['Aの目で確かめる',test3]]},
 one:{title:'そう、星はひとつ。',body:'Bの前で灯ったなら、Aの記録でも灯るはず。光の道をたどって確かめよう。',go:[['Aの目で確かめる',test3]]},
 dark:{title:'おかしい。星が灯らない。',body:'船の長さはBが測ったまま、と考えた。すると前の光がまだ戻らない。<b>まちがっているのは？</b>',go:[['光の速さ',()=>show('noC')],['船の高さ',()=>show('noH')],['船の長さ',()=>show('fit')]]},
 noC:{title:'光の速さは、変えられない。',body:'追いかけても、光の速さはだれにも同じだった。疑うなら、ほかのもの。',go:[['船の高さ',()=>show('noH')],['船の長さ',()=>show('fit')]]},
 noH:{title:'高さが変わると、見破れる。',body:'走る側だけ低くなるなら、すれ違って背を比べれば、どちらが走っているか決まってしまう。',go:[['光の速さ',()=>show('noC')],['船の長さ',()=>show('fit')]]},
 fit:{title:'残ったのは、長さ。',body:'<b>↔ をつかんで</b>、Aの記録でも星が灯る長さを探そう。',grab:'mirror',slot:'width',go:[]},
 found:{title:'船が短ければ、星は灯る。',body:'船は作りかえていない。<b>光の速さが同じで、星がひとつなら、Aが測る船は短い。</b>',slot:'time',go:[['Bから見ると？',async()=>{S.width=null;S.ghost=0;await rewind();S.show='';S.run=1;S.bx=6;S.bw=1;S.baseGhost=true;await look(1);show('mutual')}]]},
 mutual:{title:'Bには、基地が縮んでいる。',body:'Bにとって動いているのは、Aの基地のほう。ほんとうに短いのは、どっち？',go:[['Aの基地',()=>show('cut')],['Bの船',()=>show('cut')],['どちらとも',()=>show('cut')]]},
 cut:{title:'どちらも、ほんとうに短い。',body:'長さは、前と後ろの場所を同時に記録して測る。<b>その「同時」が違うから、長さも違う。</b>',go:[['ふたつの「同時」を、1枚の絵に',()=>open(6)]]}},

{name:'裏側',start:'ready',view:0,
 async set(){S.show='chart';S.fold=S.stack=S.tilt=S.nowB=0;S.now=null;S.marks=S.grid=false},
 ready:{title:'窓の景色を、積んでいく。',body:'前と後ろへ光を放った、あの船。Aの窓の景色を1秒に1枚ずつ、<b>あとのものほど上へ</b>重ねる。',go:[['積みはじめる',async()=>{
  await to('fold',1,1.3);await tween(6.5,f=>{S.stack=f});S.stack=1;S.grid=true;await wait(.2);show('read')}]]},
 read:{title:'右上がりの帯が、走る船。',body:'金の線は光。<b>1秒で1マス進むから、いつも45度。</b>壁にぶつかった所でランプが灯る。',go:[['先に灯ったのは？',async()=>{S.marks=true;S.now=0;show('now')}]]},
 now:{title:'「いま」の線を、上げていこう。',body:'<b>↕ をつかんで</b>上へ。同じ高さは、Aの同じ時刻。線が先に触れるランプは？',grab:'now',slot:'now',go:[]},
 order:{title:'後ろが先、前があと。',body:'Aの「いま」は水平な線。ではBの「いま」は？　Bには、<b>ふたつのランプが同時</b>だった。',go:[['Bの「いま」を引く',async()=>{const a=S.now;S.tilt=0;await tween(.6,f=>{S.now=mix(a,5,f);S.nowB=f});S.now=null;show('tilt')}]]},
 tilt:{title:'1本の線で、両方のランプへ。',body:'<b>↕ をつかんで</b>傾けよう。両方に触れたら、それがBの「いま」。',grab:'tilt',slot:'tilt',go:[]},
 found:{title:'Bの「いま」は、傾いている。',body:'この絵は、Aの目で描いたもの。Bの目に替えたら、どの線がどう動く？',go:[['Bの目に替える',async()=>{eyes();await tween(2.6,f=>{S.q=f});S.q=1;show('end')}]]},
 end:{title:'できごとは同じ。切り方が違う。',body:'Bの「いま」が水平になり、Aの1枚1枚が傾いた。<b>光の45度だけは、変わらない。</b>',go:[['はじめの窓へ',()=>open(0)]]}}
]

async function shut(){
 S.ball=null;await to('shade',1,.7);round++;if(round===1)hidden=Math.random()<.5;else hidden=!hidden
 S.run=hidden?1:0;if(!hidden)S.bx=1.2
 S.ball={x:-.42,y:.35};show('closed')
}
async function toss(){const p=tween(1.5,()=>{});jobs.at(-1).toss=true;await p;await wait(.15);show('guess')}
async function reveal(){
 if(hidden)S.bx=9
 await to('shade',0,.8);S.ball=null;show(hidden?'ran':'stood')
}
async function chase(){await rewind();await look(1);await playTo(3,1.2);show('chased')}
async function syncA(){await rewind();await look(0);await playTo(.6,.9);show('rear')}
async function test3(){await rewind();await look(0);if(S.width===null){const s={a:REST*.6};await tween(.6,f=>{S.width=mix(s.a,REST,f)})}await playTo(6);show('dark')}
async function fitted(){ // 見つけた長さで、はじめから通して見せる
 S.width=1.8;await rewind();await playTo(6);S.width=null;await to('ghost',1,.5);show('found')
}

// ── 場面の切り替え
function scene(){return scenes[ch][st]}
const val=x=>typeof x==='function'?x():x
function show(id){st=id;render()}
async function open(n,reset=true){
 run++;jobs=[];busy=true;paused=false;drag=null;S.moving=false
 const c=scenes[n],a={q:S.q,tm:S.tm,fold:S.fold};lock();dotsOn(n)
 S.target=null;S.names=false;S.ball=null;S.ghost=0;S.baseGhost=false;S.width=null;S.course=.8
 if(S.q>0&&S.q<1)S.q=Math.round(S.q)
 if(a.fold){if(S.q)S.q=1;await to('fold',0,.6)}
 if(S.shade)await to('shade',0,.5)
 await rewind()
 if(n!==0&&S.cw&&S.q===0){const from=S.cruise;await tween(.8,f=>{S.cruise=mix(from,-4,f)});S.cw=0}
 if(n!==1&&S.bw&&S.q===0)S.bw=0
 S.run=1;if(n!==5&&S.wide)await to('wide',0,.3)
 if(n===1&&S.q===0)S.bx=9
 S.show=n===6?'':S.show
 if(n<2)S.show=''
 await look(c.view)
 if(S.bw&&n!==1){const b=S.bw;await tween(.5,f=>{S.bw=mix(b,0,f)})}
 if(n!==0&&n!==1)S.cw=0
 if(n===0&&reset){const from=S.cw?S.cruise:-4;S.cruise=from}
 await c.set();ch=n;busy=false;show(c.start)
}
function act(fn){
 if(busy)return;const mine=run;busy=true;lock()
 Promise.resolve(fn()).then(()=>{if(mine===run){busy=false;render()}})
}
function lock(){for(const b of $('#actions').children)b.disabled=true;grab.hidden=true;S.target=null;eyes()}
function render(){
 const s=scene();if(!s)return
 $('#title').textContent=val(s.title);$('#body').innerHTML=val(s.body)
 const go=val(s.go)
 $('#actions').replaceChildren(...go.map(([name,fn])=>{const b=document.createElement('button');b.textContent=name;b.onclick=()=>act(fn);b.disabled=busy;if(go.length===1)b.className='solo';return b}))
 S.target=busy?null:s.target||null;grab.hidden=busy||!s.grab
 if(s.grab)grab.setAttribute('aria-label',{ship:'船を左右に動かす',mirror:'前の鏡を左右に動かす',now:'いまの線を上下に動かす',tilt:'線の傾きを変える'}[s.grab]),grab.textContent=s.grab==='now'||s.grab==='tilt'?'↕':'↔'
 setSlot(s.slot);eyes();$('#why').disabled=false
}
// ── つまみ
const slots={
 time:{label:'時間',min:0,max:1000,get:()=>S.tm/ends[S.show]*1000,set:n=>{S.tm=ends[S.show]*n/1000}},
 speed:{label:'船の速さ',min:0,max:90,get:()=>S.course*100,set:n=>{S.course=n/100}},
 width:{label:'長さ',min:120,max:330,get:()=>(S.width??1.8)*100,set:n=>setWidth(n/100),end:()=>{if(S.width===1.8)act(fitted)}},
 now:{label:'いま',min:0,max:100,get:()=>S.now*10,set:n=>setNow(n/10),end:()=>{if(S.now>=9)show('order')}},
 tilt:{label:'傾き',min:0,max:100,get:()=>S.tilt*100,set:n=>setTilt(n/100),end:()=>{if(S.tilt===.8)show('found')}}}
function setWidth(x){x=clamp(x,1.2,3.3);S.width=Math.abs(x-1.8)<.06?1.8:x}
function setNow(x){S.now=clamp(x,0,10)}
function setTilt(x){x=clamp(x,0,1);S.tilt=Math.abs(x-.8)<.035?.8:x}
let slotName=''
function setSlot(name){
 if(slotName===name&&name)return sync()
 slotName=name;slot.replaceChildren();if(!name)return
 const d=slots[name],i=document.createElement('input');Object.assign(i,{type:'range',min:d.min,max:d.max,step:1});i.setAttribute('aria-label',d.label)
 i.oninput=()=>{if(name==='time'){if(busy&&!paused)playBtn();}else if(busy)return;d.set(+i.value);S.inkAt=-9}
 if(d.end)i.onchange=()=>{if(!busy)d.end()}
 if(name==='time'){const b=document.createElement('button');b.id='play';b.onclick=playBtn;slot.append(b,i)}else slot.append(d.label,i)
 sync()
}
function playBtn(){
 if(busy){if(jobs.some(j=>j.end)){paused=!paused;sync()}return}
 const end=ends[S.show]
 act(async()=>{if(S.tm>=end-1e-6)await rewind();await playTo(end)})
}
function sync(){
 const i=slot.querySelector('input'),b=$('#play');if(i&&slotName&&document.activeElement!==i||i&&busy)i.value=slots[slotName].get()
 if(b){const on=busy&&!paused&&jobs.some(j=>j.end);b.textContent=on?'Ⅱ':'▶';b.setAttribute('aria-label',on?'一時停止':'再生')}
}
// ── 絵の中でつかむ
function placeGrab(){
 if(grab.hidden)return
 const kind=scene().grab,m=the(),r=rig(S.q,m);let x,y
 if(kind==='ship'){[x,y]=r.p(0,1.6);}
 if(kind==='mirror'){[x,y]=r.p(m.l,1.9);x+=0}
 if(kind==='now'){x=W*.86;y=S.nowY??H*.8}
 if(kind==='tilt'){[x,y]=S.tiltAt||[W*.8,H*.5];x-=26}
 grab.style.transform=`translate(${clamp(x,28,W-28)}px,${clamp(y,28,H-28)}px)`
}
grab.onpointerdown=e=>{
 if(busy)return;grab.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,tm:S.tm,width:S.width,now:S.now,tilt:S.tilt,far:rig(S.q,the()).far};e.preventDefault()
}
grab.onpointermove=e=>{
 if(!drag||busy)return
 const kind=scene().grab,dx=e.clientX-drag.x,dy=e.clientY-drag.y,u=Math.min(W*.8/11.6,H*.72/10.2)
 if(kind==='ship'){S.tm=clamp(drag.tm+dx/drag.far/S.course*.6,0,6);if(S.tm>5.94){S.tm=6;drag=null;show('long')}}
 if(kind==='mirror')setWidth(drag.width+dx/drag.far)
 if(kind==='now')setNow(drag.now-dy/u)
 if(kind==='tilt')setTilt(drag.tilt-dy/(6.4*u))
 S.inkAt=-9;sync()
}
grab.onpointerup=grab.onpointercancel=()=>{if(!drag)return;drag=null;const s=scene();if(s.slot&&slots[s.slot].end)slots[s.slot].end()}
grab.onkeydown=e=>{
 const d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];if(!d||busy)return;e.preventDefault()
 const kind=scene().grab
 if(kind==='ship'){S.tm=clamp(S.tm+d*.2,0,6);if(S.tm>=6)show('long')}
 if(kind==='mirror'){setWidth(S.width+d*.1);slots.width.end()}
 if(kind==='now'){setNow(S.now+d*.5);slots.now.end()}
 if(kind==='tilt'){setTilt(S.tilt+d*.05);slots.tilt.end()}
 sync()
}
glass.onclick=e=>{
 if(busy||!S.target)return
 const b=glass.getBoundingClientRect(),[x,y,R]=S.target(rig(S.q,the()),the())
 if(Math.hypot(e.clientX-b.left-x,e.clientY-b.top-y)<Math.max(R,34)+10)$('#actions').firstChild?.click()
}
// ── ふたりの目。予想の前に答えが見えないよう、比べ終えた場面でだけ自由に行き来できる。
const free=['2chased','3long','3all','4differ','5found','5cut','6end']
function eyes(){
 for(const [id,z] of [['#eyeA',0],['#eyeB',1]]){
  const b=$(id);b.classList.toggle('on',S.moving?false:S.q===z);b.setAttribute('aria-pressed',S.q===z)
  b.disabled=busy||!free.includes(ch+st)
  b.onclick=()=>{if(S.q!==z)act(ch===6?async()=>{const a=S.q;await tween(1.6,f=>{S.q=mix(a,z,f)});S.q=z}:()=>look(z))}
 }
}
function portraits(){
 const W0=w,H0=h
 for(const [id,B] of [['#eyeA',false],['#eyeB',true]]){
  const c=$(id+' canvas').getContext('2d');D=c;w=46;h=175/.76;c.save();c.translate(0,-(h+1)+72);person(B,0);c.restore()
 }
 w=W0;h=H0;D=P
}
// ── 章の点と解説
const notes=[
 ['ふたりの目',['Aは宇宙基地の窓辺にいます。Bは、光の8割の速さでまっすぐ飛ぶ船の中です。','同じできごとを、Aの時計と物差しで記録するか、Bの時計と物差しで記録するか。この作品では、それを「Aの目」「Bの目」と呼んでいます。Bの席は船の向こう側にあるので、左右が逆に見えます。']],
 ['どっちが動いてる？',['となりの電車が動き出したとき、自分の電車が動いたと感じたことはありませんか。','ゆれずにまっすぐ、同じ速さで進む乗り物の中では、物の落ち方も、飲み物の注ぎ方も、止まっているときと同じです。だから窓を閉めると、走っているかどうかはわかりません。']],
 ['光を追いかける',['走る人と並んで走れば、その人は止まって見えます。赤いボールがそうです。','光は違います。どんなに速く追いかけても、いつもの速さで逃げていきます。ふしぎですが、たくさんの実験で確かめられてきた、自然のきまりです。']],
 ['時間',['四角い目盛りは、光が1秒で進む道のりです。まっすぐな道には6つ、ななめの道には10こ並びます。','光の速さは、だれにも同じ。だから目盛りが多い道には、そのぶん長い時間がかかります。Bの6秒のあいだに、Aでは10秒たっています。']],
 ['同時',['ボールを投げ合うとき、走ってくる人には早く届き、逃げる人にはなかなか届きません。','Aから見ると、船の後ろの壁は光へ近づき、前の壁は光から逃げます。だから後ろのランプが先に灯ります。Bから見ると壁は動かないので、同時です。']],
 ['長さ',['まん中の星は、ふたつの光がいっしょに戻ったときだけ灯ります。星が灯ったことは、AにもBにも本当です。','光の速さを変えずに、Aの記録でも星を灯すには、船が短くなければなりません。Aの測る船は、もとの6割の長さです。','ここまでの場面でも、Aの窓から見た船は、はじめから短く描いてありました。']],
 ['裏側',['横は場所、縦は時刻。下が先、上があとです。1本の水平な線の上が、Aにとっての「いま」です。','Bの「いま」は、傾いた線になります。同じ絵を、水平に切るか、傾けて切るか。「同時」や「長さ」が人によって違うのは、切り方が違うからです。']]]
function dotsOn(n){[...$('#dots').children].forEach((b,i)=>{b.className=i===n?'on':'';b.setAttribute('aria-current',i===n?'step':'false')})}
scenes.forEach((c,i)=>{const b=document.createElement('button');b.setAttribute('aria-label',c.name);b.title=c.name;b.onclick=()=>open(i);$('#dots').append(b)})
const dialog=$('dialog')
$('#why').onclick=()=>{
 const [t,ps]=notes[ch];$('#dt').textContent=t;$('#sheet').replaceChildren(...ps.map(x=>{const p=document.createElement('p');p.textContent=x;return p}));dialog.showModal()
}
$('#close').onclick=()=>dialog.close();dialog.onclick=e=>{if(e.target===dialog)dialog.close()}

// ── 毎フレーム
let before=0
function step(dt,at){
 tick(dt)
 if(S.cw&&S.q===0&&ch===0&&!busy){S.cruise+=dt*2.1;const edge=W/2/rig(0,the()).far+3;if(S.cruise>edge)S.cruise=-edge}
 if(S.bw&&S.run){S.bx-=dt*2.6;if(S.bx<-24)S.bx=24}
 if(S.ball){const j=jobs.find(j=>j.toss);S.ball.y=.35+(j?10*(j.at/j.sec)*(1-j.at/j.sec):0)}
 draw(at);placeGrab()
}
function loop(ms){
 const dt=Math.min(.1,(ms-before)/1000);before=ms
 if(!document.hidden&&!dialog.open&&stage.getBoundingClientRect().bottom>0)step(dt,ms/1000)
 requestAnimationFrame(loop)
}
resize();portraits();new ResizeObserver(resize).observe(glass)
dotsOn(0);S.names=true;S.cruise=-4;st='see';render();requestAnimationFrame(loop)
