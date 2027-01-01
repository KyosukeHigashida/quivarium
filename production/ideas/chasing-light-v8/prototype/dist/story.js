// 章と文章と操作。文章はここだけにある。
// 各場面: title=見出し, body=一言, go=ボタン, slot=つまみ, target=絵の中で光る所, grab=つかめる所
const stage=$('#stage'),grab=$('#grab'),slot=$('#slot')
let ch=0,st='',busy=false,run=0,jobs=[],paused=false,drag=null,hidden=true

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
// 文章の約束
//  1. 見出しと説明で、ひとつの内容。次にすることは、次の札に分ける。
//  2. 「何が」「どこから見て」を省かない。見る場所は「基地から見ると」「船から見ると」に統一する。
//  3. まだ画面に出ていないものの名前を、先に使わない。
//  4. ボタンは、押すと何が起きるかを書く。文章は、押すまで変わらない。
// kind: case=事件, look=しらべる, solved=わかった
const ends={race:3,up:6,star:6,sync:5.4}
const spark=r=>[...r.foot.slice(0,2),22],flyer=r=>[...r.p(0,.5,1.5).slice(0,2),20]
const fly=(z,end,next,rate)=>async()=>{await look(z);await rewind();await playTo(end,rate);show(next)}
const go=id=>()=>show(id)
const scenes=[
{name:'宇宙基地と宇宙船',start:'see',view:0,
 async set(){S.show='';S.names=true;S.cw=1;S.cruise=-4},
 see:{kind:'',title:'宇宙基地のそばを、宇宙船が通る。',body:'ここは、小さな星の上の宇宙基地。あなたは窓ぎわで、通りすぎる船をながめている。',go:[['だれがいるの？',go('pico')]]},
 pico:{kind:'',title:'ロボットのピコは、ふたりでひとり。',body:'体はふたつ、心はひとつ。基地のピコと船のピコは、いつも同じことを考えている。……はずだった。',
  target:r=>[r.p(0,1.5)[0],r.p(0,1.5)[1],r.far*2.5],go:[['船のピコに会いにいく',async()=>{S.names=false;S.bx=-S.cruise;await look(1);open(1)}]]}},

{name:'動いているのは、どっち？',start:'case',view:1,
 async set(){S.show='';S.bw=1;S.run=1;S.cw=1;S.pace=false},
 case:{kind:'case',title:'ふたりのピコの、話が合わない。',body:'基地のピコは「船が動いている」と言う。船のピコは「基地が動いている」と言う。心はひとつのはずなのに。',say:{base:'動いてるのは船！',ship:'動いてるのは基地！'},
  go:[['まず、船を止めてみる',async()=>{const b=S.bx;await tween(1.6,f=>{S.run=1-f;S.bx=mix(b,1.6,f)});S.run=0;S.show='up';S.pace=true;show('stopped')}]]},
 stopped:{kind:'look',title:'止まった船の中で、光を飛ばす。',body:'青い光が、ま上の鏡へ行って、はね返って戻ってくる。何秒かかるだろう。',target:spark,go:[['光を飛ばす',fly(1,6,'six')]]},
 six:{kind:'look',title:'止まった船では、6秒だった。',body:'光は、まっすぐ上がって、まっすぐ戻ってきた。',go:[['次は、船を走らせる',async()=>{await rewind();await tween(1.4,f=>{S.run=f});S.run=1;show('moving')}]]},
 moving:{kind:'look',title:'船が、走りだした。',body:'窓の外を、星と基地が流れていく。船の速さは、光の速さの8割。',go:[['さっきと同じ光を飛ばす',fly(1,6,'same')]]},
 same:{kind:'look',title:'走る船でも、6秒だった。',body:'船の中から見ると、光はやっぱり、まっすぐ上がって戻ってくる。船が止まっていても走っていても、同じ。',go:[['ピコからの挑戦を受ける',async()=>{S.pace=false;await to('shade',1,.8);hidden=Math.random()<.5;S.run=hidden?1:0;if(!hidden)S.bx=1.6;await rewind();show('quiz')}]]},
 quiz:{kind:'look',title:'この船は今、走っている？',body:'窓を閉めて、船を止めたか走らせたかを、ないしょにした。船の中で光を飛ばして、当てられるかな。',slot:'time',target:spark,go:[['走っている',()=>answer('走っている')],['止まっている',()=>answer('止まっている')],['わからない',()=>answer('')]]},
 told:{kind:'look',title:()=>guess?'窓を開けるまで、わからない。':'そう、船の中ではわからない。',body:()=>'窓を開けたら、船は'+(hidden?'走っていた':'止まっていた')+'。でも、どちらでも光は6秒で戻る。船の中に、手がかりはない。',go:[['ふたりのピコの話に戻る',async()=>{S.run=1;if(S.bx<-8||S.bx>10)S.bx=9;S.show='';show('solved')}]]},
 solved:{kind:'solved',title:'動いているのは、どちらとも言える。',body:'基地から見れば、船が動く。船から見れば、基地が動く。どちらが本当に動いているかは、決められない。',say:{base:'船が動いてる',ship:'基地が動いてる'},go:[['次の事件へ',()=>open(2)]]}},

{name:'光とかけっこ',start:'case',view:0,
 async set(){S.show='race'},
 case:{kind:'case',title:'船のピコが、光とかけっこする。',body:'船の速さは、光の速さの8割。青い光と同時にスタートして、追いかける。',say:{ship:'つかまえるぞ！'},target:flyer,go:[['スタート',fly(0,3,'lead',1.3)]]},
 lead:{kind:'look',title:'基地から見ると、光が少し前にいる。',body:'5秒で、光は5目盛り、船は4目盛り進んだ。光は、船を少しずつ引き離していく。',slot:'time',go:[['船から見たら、どうなる？',go('ask')]]},
 ask:{kind:'look',title:'船から見ると、光はどう逃げる？',body:'車で車を追いかけると、前の車はゆっくり離れていくように見える。光も同じだろうか。',go:[['ゆっくり',()=>chase()],['いつもの速さ',()=>chase()]]},
 chased:{kind:'look',title:'船から見ても、いつもの速さ。',body:'3秒で、3目盛り。光は1秒に1目盛り進む。船の速さで追いかけても、少しも遅くならなかった。',slot:'time',go:[['つまり？',go('solved')]]},
 solved:{kind:'solved',title:'光の速さは、だれから見ても同じ。',body:'基地から見ても、走る船から見ても、変わらない。これは、たくさんの実験で確かめられた自然のきまり。',go:[['次の事件へ',()=>open(3)]]}},

{name:'ずれた時間',start:'ready',view:0,
 async set(){S.show='up'},
 ready:{kind:'look',title:'ふたりのピコが、いっしょに数える。',body:'光が船の上の鏡へ行って戻るまで、何秒か。基地のピコは基地の時計で、船のピコは船の時計で数える。',target:spark,go:[['光を飛ばす',fly(0,6,'case',1.5)]]},
 case:{kind:'case',title:'数が、合わない。',body:'同じ光を見ていたのに、基地の時計は10秒、船の時計は6秒。どちらの時計も、こわれていない。',say:{base:'10秒だよ',ship:'6秒だよ'},go:[['船の中で、光の道をしらべる',async()=>{await rewind();await look(1);await playTo(6);show('straight')}]]},
 straight:{kind:'look',title:'船から見ると、光の道はまっすぐ。',body:'光は、1秒ごとに足あとを残す。上の鏡まで行って戻る道は、足あと6つ分だった。',slot:'time',go:[['基地からも、光の道を見る',async()=>{await rewind();await look(0);show('pull')}]]},
 pull:{kind:'look',title:'船を、右へ引っぱろう。',body:'<b>↔ をつかんで</b>、船を進める。船の中の光は、どんな足あとを残すだろう。',grab:'ship',go:[['自動で進める',async()=>{await look(0);await playTo(6);show('long')}]]},
 long:{kind:'look',title:'基地から見ると、光の道はななめ。',body:'光が飛んでいるあいだに、船が前へ進むから。ななめの道は長くて、足あと10こ分になった。',slot:'time',go:[['長い道なら、光は急ぐ？',go('hurry')]]},
 hurry:{kind:'look',title:'光は、急がない。',body:'光の速さは、だれから見ても同じ。だから<b>長い道を行く光には、長い時間がかかる。</b>',go:[['船の速さを変えてみる',async()=>{await look(0);await rewind(6);show('speed')}]]},
 speed:{kind:'look',title:'船が速いほど、光の道は長い。',body:'つまみで船の速さを変えて、ふたつの時計を見比べよう。',slot:'speed',go:[['つまり？',async()=>{await to('course',.8,.5);show('solved')}]]},
 solved:{kind:'solved',title:'走る船の時間は、ゆっくり進む。',body:'基地で10秒たつあいだに、船では6秒。基地から見ると、時計もピコもゆっくり動く。船のピコには、いつもどおり。',go:[['次の事件へ',()=>open(4)]]}},

{name:'同時って、いつ？',start:'ready',view:1,
 async set(){S.show='sync'},
 ready:{kind:'look',title:'船の前と後ろに、ランプがある。',body:'船のまん中から、前と後ろへ光を飛ばす。光が届いたランプから、明かりがつく。',target:spark,go:[['光を飛ばす',fly(1,3,'both',1.2)]]},
 both:{kind:'look',title:'船から見ると、同時についた。',body:'まん中から前のランプまでと、後ろのランプまで。船から見ると、同じ長さだから。',say:{ship:'同時だ！'},slot:'time',go:[['基地のピコにも聞く',async()=>{await rewind();await look(0);await playTo(.66,.7);show('case')}]]},
 case:{kind:'case',title:'基地から見ると、後ろが先。',body:'後ろのランプだけがついた。前のランプは、まだ暗い。同じランプを見ているのに、船のピコと話が合わない。',say:{base:'後ろが先だよ！'},go:[['前のランプがつくまで見る',async()=>{await look(0);await playTo(5.4,2);show('why')}]]},
 why:{kind:'look',title:'前のランプは、光から逃げていた。',body:'基地から見ると、船は前へ走る。<b>後ろのランプは光に近づき、前のランプは光から遠ざかる。</b>だから、後ろが先につく。',slot:'time',go:[['どちらが正しい？',go('solved')]]},
 solved:{kind:'solved',title:'「同時」は、見る場所でちがう。',body:'船から見れば、同時。基地から見れば、後ろが先。どちらが動いているかは決められないから、どちらも正しい。',slot:'time',go:[['次の事件へ',()=>open(5)]]}},

{name:'縮んだ船',start:'ready',view:0,
 async set(){S.show='';if(!S.wide)await to('wide',1,.4);S.cruise=-4;S.cw=1;const c=S.course;await tween(.9,f=>{S.course=mix(c,0,f);S.cruise=mix(-4,-3.4,f)});await to('frameOn',1,.4)},
 ready:{kind:'look',title:'止まった船に、点線を合わせた。',body:'基地の窓から見た、止まっている船の大きさ。このまま船を走らせて、点線と見比べてみよう。',target:r=>[r.p(0,1.5)[0],r.p(0,1.5)[1],r.far*2],go:[['船を走らせる',async()=>{const a=S.cruise;await tween(3.2,f=>{S.course=.8*f;S.cruise=mix(a,2,f*f)});show('case')}]]},
 case:{kind:'case',title:'走りだした船が、縮んだ！',body:'船も、船のピコも、進む向きにだけ短くなった。高さは変わらない。',say:{base:'ほそい！',ship:'ふつうだよ？'},go:[['船の中を見にいく',async()=>{S.bx=-S.cruise;S.bw=1;S.frameOn=0;await look(1);show('inside')}]]},
 inside:{kind:'look',title:'船の中は、いつもどおり。',body:'船から見ると、船もピコも縮んでいない。では、基地から見ると短いのは、なぜだろう。',go:[['光を使って、しらべる',async()=>{S.show='star';const b=S.bw;await tween(.5,f=>{S.bw=mix(b,0,f)});S.cw=0;show('two')}]]},
 two:{kind:'look',title:'ふたつの光を、同時に飛ばす。',body:'青い光は上の鏡へ、桃色の光は前の鏡へ。ふたつの光が<b>同時に戻ると、まん中の星がつく。</b>',target:spark,go:[['ふたつの光を飛ばす',fly(1,6,'lit')]]},
 lit:{kind:'look',title:'星が、ついた。',body:'船から見ると、上の鏡も前の鏡も同じ遠さ。だから、ふたつの光は同時に戻ってきた。',slot:'time',go:[['基地からも、星を見る',async()=>{await look(0);show('one')}]]},
 one:{kind:'look',title:'基地から見ても、星はついた。',body:'星は、ひとつしかない。船でついた星が、基地から見るとついていない、ということはない。',slot:'time',go:[['もし、船が縮まなかったら？',async()=>{await rewind();S.width=3;show('maybe')}]]},
 maybe:{kind:'look',title:'点線は、縮まない「もしもの船」。',body:'ほんものの船はうすくして、点線の船で考える。走っても長さが変わらないとしたら、星はつくだろうか。',target:spark,go:[['もしもの船で、光を飛ばす',fly(0,6,'dark')]]},
 dark:{kind:'case',title:'もしもの船では、星がつかない。',body:'青い光は戻ったのに、桃色の光は、まだ前の鏡を追いかけている。ほんとうは、ついたはずの星なのに。',say:{base:'話がちがう！'},go:[['もしもの船の、どこがちがう？',go('which')]]},
 which:{kind:'look',title:'星をつけるには、どこを変える？',body:'もしもの船の、どれかひとつがまちがっている。あやしいものを選ぼう。',go:[['光の速さ',go('noC')],['船の高さ',go('noH')],['船の長さ',go('fit')]]},
 noC:{kind:'look',title:'光の速さは、変えられない。',body:'光の速さは、だれから見ても同じ。光とのかけっこで、確かめたとおり。',go:[['ほかを選びなおす',go('which')]]},
 noH:{kind:'look',title:'船の高さは、変わらない。',body:'走る側だけ低くなるなら、すれちがって背を比べれば、どちらが動いているか決まってしまう。それはできないはず。',go:[['ほかを選びなおす',go('which')]]},
 fit:{kind:'look',title:'もしもの船の、長さを変えよう。',body:'<b>↔ をつかんで</b>、前の鏡を動かす。星がつく長さは、どこだろう。',grab:'mirror',slot:'width',go:[]},
 found:{kind:'look',title:'点線が、ほんものの船に重なった。',body:'星がつく長さは、ここだけ。<b>光の速さが同じで、星がひとつなら、走る船は短いしかない。</b>',slot:'time',go:[['船から、基地を見る',async()=>{S.width=null;await rewind();S.show='';S.run=1;S.bx=6;S.bw=1;S.baseGhost=true;await look(1);show('mutual')}]]},
 mutual:{kind:'case',title:'船から見ると、基地が縮んでいる！',body:'点線が、止まっているときの基地の大きさ。船から見れば、動いているのは基地のほうだから。',say:{ship:'そっちがほそい！'},go:[['どちらが正しい？',go('solved')]]},
 solved:{kind:'solved',title:'動いて見えるほうが、短くなる。',body:'長さをはかるには、前と後ろの場所を<b>同時に</b>しるす。その「同時」が見る場所でちがうから、長さもちがう。どちらも正しい。',go:[['ふたりの話を、1枚の絵にする',()=>open(6)]]}},

{name:'1枚の絵',start:'ready',view:0,
 async set(){S.show='chart';S.fold=S.stack=S.tilt=S.nowB=0;S.now=null;S.marks=S.grid=false},
 ready:{kind:'look',title:'窓の景色を、下から積みあげる。',body:'前と後ろのランプへ光を飛ばした、あの船。基地の窓の景色を、1秒に1枚ずつ、上へ上へと重ねていく。',go:[['積みはじめる',async()=>{
  await to('fold',1,1.3);await tween(6.5,f=>{S.stack=f});S.stack=1;S.grid=true;await wait(.2);show('read')}]]},
 read:{kind:'look',title:'上へ行くほど、あとのできごと。',body:'横の線は、1秒ごとの船。船が右へ走るので、帯もななめになった。桃色の線は、まん中から出た光の道。',go:[['どちらのランプが先についた？',async()=>{S.marks=true;S.now=0;show('now')}]]},
 now:{kind:'look',title:'「基地のいま」を、上へ動かそう。',body:'<b>↕ をつかんで</b>、上へ。同じ高さにあるものは、基地から見て同時。線が先に触れるのは、どちらのランプ？',grab:'now',slot:'now',go:[]},
 order:{kind:'look',title:'線は、後ろのランプに先に触れた。',body:'だから基地から見ると、後ろが先で、前があと。',go:[['船のピコは「同時」と言っていた',async()=>{const a=S.now;S.tilt=0;await tween(.6,f=>{S.now=mix(a,5,f);S.nowB=f});S.now=null;show('tilt')}]]},
 tilt:{kind:'look',title:'「船のいま」は、どんな線？',body:'船から見ると、ふたつのランプは同時。<b>↕ をつかんで</b>線を傾けて、両方のランプに触れさせよう。',grab:'tilt',slot:'tilt',go:[]},
 found:{kind:'look',title:'「船のいま」は、傾いていた。',body:'基地から描いた絵の中では、船にとっての「同時」は、ななめの線になる。',go:[['船から見た絵に描きかえる',async()=>{eyes();await tween(2.6,f=>{S.q=f});S.q=1;show('redraw')}]]},
 redraw:{kind:'look',title:'船から見た絵では、水平になった。',body:'今度は、基地の1秒ごとの線がななめ。桃色の光の道だけは、どちらの絵でも同じ傾きのまま。',go:[['つまり？',go('solved')]]},
 solved:{kind:'solved',title:'できごとは同じ。切り方がちがう。',body:'ランプがついたことは、どちらのピコにも本当。「いま」の線の傾きがちがうから、時間も、同時も、長さもちがって見えた。',say:{},go:[['はじめの窓へ戻る',()=>open(0)]]}}
]
let guess=''
async function answer(x){guess=x;await rewind();await to('shade',0,.8);show('told')}
async function chase(){await rewind();await look(1);await playTo(3,1.1);show('chased')}
async function fitted(){ // 見つけた長さで、はじめから通して見せる
 S.width=1.8;await rewind();await playTo(6);show('found')
}

// ── 場面の切り替え
function scene(){return scenes[ch][st]}
const val=x=>typeof x==='function'?x():x
function show(id){st=id;render()}
async function open(n){
 run++;jobs=[];busy=true;paused=false;drag=null;S.moving=false
 const c=scenes[n];lock();dotsOn(n)
 Object.assign(S,{names:false,baseGhost:false,width:null,frameOn:0,pace:false,say:{}})
 if(S.q>0&&S.q<1)S.q=Math.round(S.q)
 if(S.fold){if(S.q)S.q=1;await to('fold',0,.6)}
 if(S.shade)await to('shade',0,.5)
 await rewind();S.show=''
 if(S.course!==.8)await to('course',.8,.4)
 if(n!==5&&S.wide)await to('wide',0,.3)
 if(n>1&&S.cw&&S.q===0){const from=S.cruise;await tween(.8,f=>{S.cruise=mix(from,-4,f)});S.cw=0}
 if(n!==1&&S.bw&&S.q===0)S.bw=0
 S.run=1;if(n===1&&S.q===0)S.bx=6
 await look(c.view)
 if(S.bw&&n!==1){const b=S.bw;await tween(.5,f=>{S.bw=mix(b,0,f)})}
 if(n>1)S.cw=0
 await c.set();ch=n;busy=false;show(c.start)
}
function act(fn){
 if(busy)return;const mine=run;busy=true;lock()
 Promise.resolve(fn()).then(()=>{if(mine===run){busy=false;render()}})
}
function lock(){for(const b of $('#actions').children)b.disabled=true;grab.hidden=true;S.target=null;S.say={};eyes()}
function render(){
 const s=scene();if(!s)return
 const tag=$('#tag');tag.className=s.kind;tag.textContent={case:'事件',look:'しらべる',solved:'わかった'}[s.kind]||'';$('#chapter').textContent=scenes[ch].name;S.say=busy?{}:s.say||{}
 $('#title').textContent=val(s.title);$('#body').innerHTML=val(s.body)
 const go=val(s.go)
 $('#actions').replaceChildren(...go.map(([name,fn])=>{const b=document.createElement('button');b.textContent=name;b.onclick=()=>act(fn);b.disabled=busy;if(go.length===1)b.className='solo';return b}))
 S.crew=ch===1&&st==='case';S.target=busy?null:s.target||null;grab.hidden=busy||!s.grab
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
 if(kind==='ship'){[x,y]=r.p(m.l*1.45,1.6)}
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
const free=['2chased','2solved','3long','3hurry','3solved','4why','4solved','6redraw','6solved']
function eyes(){
 for(const [id,z] of [['#eyeA',0],['#eyeB',1]]){
  const b=$(id);b.classList.toggle('on',S.moving?false:S.q===z);b.setAttribute('aria-pressed',S.q===z)
  b.disabled=busy||!free.includes(ch+st)
  b.onclick=()=>{if(S.q!==z)act(ch===6?async()=>{const a=S.q;await tween(1.6,f=>{S.q=mix(a,z,f)});S.q=z}:()=>look(z))}
 }
}
function portraits(){
 for(const [id,where] of [['#eyeA','base'],['#eyeB','ship']])$(id+' canvas').getContext('2d').drawImage(picoSprite(where,'',false),0,0)
}
// ── 章の点と解説
const notes=[
 ['基地と船',['宇宙基地は、小さな星の上にあります。宇宙船は、光の8割の速さでまっすぐ走ります。','これは頭の中の実験です。ほんとうの船はこんなに速く走れませんし、光は1秒で地球を7周半もします。光がゆっくり飛んで見えるように、とても大きな船を考えています。','船の窓は反対側にあるので、船に乗ると左右が逆に見えます。']],
 ['動いているのは、どっち？',['となりの電車が動いたとき、自分の電車が動いたと思ったことはありませんか。','ゆれずにまっすぐ、同じ速さで走る乗り物の中では、飲み物の注ぎ方も、物の落ち方も、止まっているときと同じです。中にいるだけでは、走っているかどうかはわかりません。']],
 ['光とかけっこ',['車で追いかけると、前の車はゆっくり離れていくように見えます。同じ速さで走れば、止まって見えます。','光はちがいます。どんなに速く追いかけても、いつもの速さで逃げていきます。ふしぎですが、たくさんの実験で確かめられています。']],
 ['ずれた時間',['足あとは、光が1秒ごとに残したものです。まっすぐな道には6つ分、ななめの道には10こ分あります。','光の速さはだれから見ても同じなので、道が長いほど時間がかかります。だから基地の時計は10秒、船の時計は6秒になりました。','船の中では、光も時計もピコも、いつもどおりです。船の時計だけがずれていたら、船の中にいても走っているとわかってしまいます。']],
 ['同時って、いつ？',['ボールを投げると、近づいてくる人には早く届き、逃げていく人にはなかなか届きません。','基地から見ると、船の後ろのランプは光に近づき、前のランプは光から逃げます。だから後ろが先につきます。船から見ると、ランプは動きません。だから同時です。']],
 ['縮んだ船',['まん中の星は、ふたつの光が同時に戻ったときだけつきます。星がついたことは、基地から見ても船から見ても本当です。','走る船が短くなければ、基地から見た光の動きと、星がついたことの、つじつまが合いません。光の8割の速さなら、長さは6割になります。','船は押しつぶされたのではありません。乗っているピコには、いつもの船です。']],
 ['1枚の絵',['横は場所、上下は時刻です。下が先で、上があと。','基地にとって同時のできごとは、水平な線の上に並びます。船にとって同時のできごとは、ななめの線の上に並びます。','同じ絵を、水平に切るか、ななめに切るか。それが、基地と船のちがいです。']]]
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
 if(S.bw&&S.run){S.bx-=dt*2.6*S.run;S.flow+=dt*S.run;if(S.bx<-24)S.bx=24}
 draw(at);placeGrab()
}
function loop(ms){
 const dt=Math.min(.1,(ms-before)/1000);before=ms
 if(!document.hidden&&!dialog.open&&stage.getBoundingClientRect().bottom>0)step(dt,ms/1000)
 requestAnimationFrame(loop)
}
resize();portraits();new ResizeObserver(resize).observe(glass)
dotsOn(0);S.names=true;S.cruise=-4;st='see';render();requestAnimationFrame(loop)
