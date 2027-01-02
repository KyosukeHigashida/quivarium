// 章と文章と操作。文章はここだけにある。
const stage=$('#stage'),slot=$('#slot')
let ch=0,st='',busy=false,run=0,jobs=[],paused=false,hist=[],touched=false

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
// 場面を変えるときは、いちど暗くする。光や船を逆向きに動かさない。
async function swap(fn){await tween(.2,f=>{S.dimmer=f});S.cut=null;fn();S.inkAt=-9;sync();await tween(.25,f=>{S.dimmer=1-f});S.dimmer=0}
const rewind=()=>S.tm>1e-6?swap(()=>{S.tm=0}):null
async function look(z){
 if(S.q===z)return
 S.moving=true;eyes();const a=S.q;await tween(1.75,f=>{S.q=mix(a,z,f)});S.q=z;S.moving=false;S.inkAt=now();eyes();await wait(.3)
}
const quake=()=>{S.shakeAt=now()}

// ── 場面
// 文章の約束
//  1. 見出しと説明で、ひとつの内容。次にすることは、次の札に分ける。
//  2. 「何が」「どこから見て」を省かない。見る場所は「基地から見ると」「船から見ると」に統一する。
//  3. まだ画面に出ていないものの名前を、先に使わない。
//  4. ボタンは、押すと何が起きるかを書く。文章は、押すまで変わらない。
//  5. 事件の札は、だれが何に困っているかを書く。図は「図」、向きは画面を見ている人の「左右」。
// kind: case=事件, look=しらべる, solved=わかった。cut=大写しのピコ
const ends={race:3,up:6,star:6,sync:5.4}
const spark=r=>[...r.foot.slice(0,2),9],flyer=r=>[...r.p(0,.5,1.5).slice(0,2),8]
const fly=(z,end,next,rate)=>async()=>{await rewind();await look(z);await playTo(end,rate);show(next)}
const go=id=>()=>show(id)
const B=(mood,line)=>({where:'base',mood,line}),F=(mood,line)=>({where:'ship',mood,line})
const alarm=(...a)=>Object.assign(a,{alarm:true})
const scenes=[
{name:'宇宙基地と宇宙船',start:'see',
 set:()=>({names:true,cw:1,cruise:-4}),
 see:{title:'宇宙基地のそばを、宇宙船が通る。',body:'ここは、小さな星の上の宇宙基地。あなたは窓ぎわで、通りすぎる船をながめている。',go:[['だれがいるの？',go('pico')]]},
 pico:{title:'ピコは、ふたごのロボット。',body:'基地に1台、船に1台。同じ時計と、同じものさしを持っている。これまで、ふたりの答えが食いちがったことは一度もない。',go:[['もし、食いちがったら？',go('rule')]]},
 rule:{title:'答えがちがえば、故障とみなす。',body:'食いちがうのは、どちらかが故障したから。故障したピコは、分解される。それが、基地のきまりだ。',cut:[F('cry','分解だけは\nいやだ〜！')],go:[['船のピコに会いにいく',async()=>{S.cut=null;S.names=false;S.bx=-S.cruise;S.bw=1;await look(1);open(1)}]]}},

{name:'船は、走ってる？',start:'case',
 set:()=>({q:1,bw:1,bx:9}),
 async intro(){await wait(.7);await tween(.22,f=>{S.shade=f});S.shade=1;quake();await wait(.5)},
 case:{kind:'case',title:'窓が、とつぜん閉まった！',body:'船は、光の8割の速さで走っていたはず。けれど窓が閉まると、まだ走っているのか、もう止まったのか、わからない。',cut:[F('panic','ねえ、いま\n走ってる!?')],go:[['見分ける方法を考える',go('idea')]]},
 idea:{kind:'look',title:'光を飛ばせば、わかるかも。',body:'止まっている船と走っている船で、光の動きがちがえば見分けられる。前にとったふたつの記録を、見くらべてみよう。',go:[['止まっていた日の記録を見る',async()=>{await swap(()=>{Object.assign(S,{shade:0,run:0,bx:1.6,show:'up',pace:true,tm:0})});show('stopped')}]]},
 stopped:{kind:'look',title:'記録1：止まっている船',body:'水色の光が、真上の鏡へ行って、はね返って戻ってくる。何秒かかるだろう。',target:spark,go:[['光を飛ばす',fly(1,6,'six')]]},
 six:{kind:'look',title:'止まっている船では、6秒だった。',body:'光は、まっすぐ上がって、まっすぐ戻ってきた。',go:[['走っていた日の記録を見る',async()=>{await swap(()=>{Object.assign(S,{run:1,bx:9,tm:0})});show('moving')}]]},
 moving:{kind:'look',title:'記録2：走っている船',body:'窓の外を、星と基地が流れていく。船の速さは、光の速さの8割。',target:spark,go:[['光を飛ばす',fly(1,6,'same')]]},
 same:{kind:'look',title:'走っている船でも、6秒だった。',body:'光はやっぱり、まっすぐ上がって、まっすぐ戻る。止まっている船と、何も変わらない。',go:[['窓の閉まった船に戻る',async()=>{await swap(()=>{const hidden=Math.random()<.6;Object.assign(S,{shade:1,pace:false,tm:0,hidden,run:hidden?1:0,bx:hidden?9:1.6})});show('quiz')}]]},
 quiz:{kind:'look',title:'この船は今、走っている？',body:'窓は閉まったまま。船の中で光を飛ばして、確かめてみよう。',slot:'time',target:spark,go:[['走っている',()=>answer('走っている')],['止まっている',()=>answer('止まっている')],['わからない',()=>answer('')]]},
 told:{kind:'look',title:()=>S.guess?'光を見ても、見分けられない。':'そう、光を見てもわからない。',body:()=>'窓を開けると、船は'+(S.hidden?'走っていた':'止まっていた')+'。けれど、走っていても止まっていても、船の中の光は同じように動く。',go:[['つまり？',async()=>{await swap(()=>{Object.assign(S,{run:1,bx:9,show:'',tm:0})});show('solved')}]]},
 solved:{kind:'solved',title:'船の中では、見分けられない。',body:'まっすぐ同じ速さで走る船の中は、止まっている船の中と同じ。「動いているのは外のほうだ」と考えてもいい。',say:{ship:'外が流れてるみたい'},go:[['次の章へ',()=>open(2)]]}},

{name:'光とかけっこ',start:'ready',
 set:()=>({show:'race'}),
 ready:{kind:'look',title:'船のピコが、光を追いかける。',body:'今度は光を、上ではなく、船と同じ右向きに飛ばす。船の速さは光の8割。あと少しで追いつけそうだ。',say:{ship:'つかまえるぞ！'},target:flyer,go:[['光と船を、同時に出発させる',fly(0,3,'lead',1.3)]]},
 lead:{kind:'look',title:'基地から見ると、差は1目盛り。',body:'5秒たつと、光は5目盛り、船は4目盛り進んだ。光のほうが少し速いので、1目盛りだけ先にいる。',slot:'time',go:[['船のピコには、どう見える？',go('ask')]]},
 ask:{kind:'look',title:'光も、ゆっくり離れるはず？',body:'時速100キロの車を時速80キロで追いかけると、前の車は時速20キロでゆっくり離れて見える。光も同じだろうか。',go:[['船に乗って、たしかめる',async()=>{await rewind();await look(1);await playTo(3,1.1);show('case')}]]},
 case:{kind:'case',title:'光が、少しも遅くならない！',body:'たった3秒で、光は3目盛りも先へ行ってしまった。船は全力で追いかけているのに。',cut:[F('panic','なんで!?\n全力なのに！')],go:[['もう一度、光をよく見る',async()=>{await swap(()=>{S.tm=0});await playTo(3,.9);show('chased')}]]},
 chased:{kind:'look',title:'船から見ても、1秒に1目盛り。',body:'基地から見たときも、光は1秒に1目盛り進んだ。車とちがって、光は追いかけても、ゆっくりには見えない。',slot:'time',go:[['つまり？',go('solved')]]},
 solved:{kind:'solved',title:'光の速さは、だれから見ても同じ。',body:'基地から見ても、走る船から見ても、変わらない。これは、たくさんの実験で確かめられた自然のきまり。',go:[['次の章へ',()=>open(3)]]}},

{name:'食いちがった時計',start:'ready',
 set:()=>({show:'up'}),
 ready:{kind:'look',title:'ふたりで、同じ光の時間をはかる。',body:'光が船の上の鏡まで行って、戻ってくるまでは何秒か。基地のピコは基地の時計で、船のピコは船の時計ではかる。',target:spark,go:[['光を飛ばす',fly(0,6,'case',1.9)]]},
 case:{kind:'case',title:'はじめて、答えが食いちがった！',body:'同じ光をはかったのに、基地のピコは10秒、船のピコは6秒。どちらかの時計が、こわれたのだろうか。',cut:alarm(B('shock','10秒だよ！'),F('cry','6秒だもん！')),go:[['分解される前に、しらべる',async()=>{await swap(()=>{Object.assign(S,{split:true,tm:0})});show('twin')}]]},
 twin:{kind:'look',title:'ふたつの窓で、同じ光を見る。',body:'上の窓は基地から見た光、下の窓は船から見た光。光の通り道を見くらべよう。',go:[['光を飛ばす',async()=>{await rewind();await playTo(6,1.5);show('long')}]]},
 long:{kind:'look',title:'上の道はななめ、下はまっすぐ。',body:'基地から見ると、光が飛んでいるあいだに、船も右へ進む。だから光の道はななめになり、そのぶん長くなる。',slot:'time',go:[['道の長さをくらべる',go('count')]]},
 count:{kind:'look',title:'上の道は10秒、下の道は6秒。',body:'点の数字は、光が出てからの秒数。光の速さはだれから見ても同じだから、<b>長い道ほど、時間がかかる。</b>',slot:'time',go:[['船の速さを変えてみる',async()=>{await swap(()=>{Object.assign(S,{bare:true,loop:true,tm:0,lt:0})});show('speed')}]]},
 speed:{kind:'look',title:'船が速いと、光の道はどうなる？',body:'<b>つまみで船の速さを変えて、</b>上の窓の光を見よう。見やすいように船の壁を消して、上下の鏡だけを残した。',slot:'speed',gate:true,go:[['つまり？',async()=>{await swap(()=>{Object.assign(S,{split:false,bare:false,loop:false,course:.8,run:1,tm:6})});show('solved')}]]},
 solved:{kind:'solved',title:'走る船の時間は、ゆっくり進む。',body:'船が速いほど、基地から見た光の道は長くなり、時間がかかる。時計は正常だった。船のピコには、いつもどおり。',say:{base:'こわれてない！',ship:'よかった〜！'},go:[['次の章へ',()=>open(4)]]}},

{name:'同時って、いつ？',start:'ready',
 set:()=>({q:1,show:'sync'}),
 ready:{kind:'look',title:'ふたつのランプが、点火の合図。',body:'船のまん中から、左右のランプへ光を飛ばす。ふたつが<b>同時に</b>ついたら、新しいエンジンに点火する。',target:spark,go:[['光を飛ばす',fly(1,3,'both',1.2)]]},
 both:{kind:'look',title:'船から見ると、同時についた。',body:'船のまん中から左右のランプまでは、同じ長さ。だから、ふたつの光は同時に届いた。',say:{ship:'同時！点火するよ！'},go:[['基地のピコにも確かめる',async()=>{await rewind();await look(0);await playTo(.66,.7);quake();show('case')}]]},
 case:{kind:'case',title:'基地から見ると、同時じゃない！',body:'ついたのは、左のランプだけ。右のランプは、まだ暗い。それなのに船のピコは、もう点火しようとしている。',cut:alarm(B('panic','だめ〜！ まだ\n片方だけだよ！')),go:[['右のランプがつくまで見る',async()=>{S.cut=null;await playTo(5.4,4);show('why')}]]},
 why:{kind:'look',title:'右のランプは、光から逃げていた。',body:'基地から見ると、船は右へ走る。<b>左のランプは光に近づき、右のランプは光から遠ざかる。</b>だから、左が先につく。',slot:'time',go:[['基地と船をならべて見る',async()=>{await swap(()=>{Object.assign(S,{split:true,tm:0})});await playTo(5.4,1.9);show('solved')}]]},
 solved:{kind:'solved',title:'「同時」は、見る場所でちがう。',body:'上の窓は基地から見た船で、左のランプが先につく。下の窓は船から見た船で、左右が同時につく。どちらも見まちがいではない。',slot:'time',go:[['次の章へ',()=>open(5)]]}},

{name:'縮んだ船',start:'ready',
 set:()=>({course:0,near:1,cw:1,cruise:-.3,anchor:true,thrust:0,frameOn:1,pace:true}),
 ready:{kind:'look',title:'止まっている船を、点線で囲んだ。',body:'点線は、止まっている船の大きさ。ここから光の8割の速さまで、いっきに加速する。',go:[['全速力で発進！',async()=>{await dash(0,.8);show('short')}]]},
 short:{kind:'look',title:'船の長さが、6割に縮んだ。',body:'高さは変わらない。進む向きの長さだけが縮んでいる。',go:[['もっと速くする',async()=>{await dash(.8,.95);show('case')}]]},
 case:{kind:'case',title:'船が、ぺちゃんこになっていく！',body:'光の9割5分の速さになると、船の長さは、もとの3割になった。中にいるピコは、無事だろうか。',cut:[B('panic','つぶれちゃう！\nにげて〜！')],go:[['船の中へ、助けにいく',async()=>{await swap(()=>{Object.assign(S,{...plain,q:1,bw:1,bx:6})});show('inside')}]]},
 inside:{kind:'look',title:'船の中は、いつもどおり。',body:'船から見ると、船もピコも縮んでいない。では、なぜ基地からは短く見えたのだろう。',say:{ship:'え、なにが？'},go:[['光を使って、しらべる',async()=>{await swap(()=>{Object.assign(S,{show:'star',bw:0})});show('two')}]]},
 two:{kind:'look',title:'ふたつの光を、同時に飛ばす。',body:'水色の光は上の鏡へ、桃色の光は横の鏡へ。ふたつが<b>同時に戻ってくると、まん中の星がつく。</b>',target:spark,go:[['ふたつの光を飛ばす',fly(1,6,'lit')]]},
 lit:{kind:'look',title:'船の中で、星がついた。',body:'船から見ると、上の鏡までと横の鏡までは、同じ長さ。だから、ふたつの光は同時に戻ってきた。',slot:'time',go:[['基地からも、星を見る',async()=>{await rewind();await look(0);await playTo(6,2.4);show('one')}]]},
 one:{kind:'look',title:'基地から見ても、星はついた。',body:'星がついたのは、ほんとうに起きたこと。船から見たらついて、基地から見たらつかない、ということはない。',slot:'time',go:[['もし、船が縮まなかったら？',async()=>{await swap(()=>{S.tm=0;S.width=3});show('maybe')}]]},
 maybe:{kind:'look',title:'もしも、船が縮まなかったら？',body:'止まっているときと同じ長さのまま走る、「もしもの船」を考える。この船でも、星はつくだろうか。',target:spark,go:[['もしもの船で、光を飛ばす',fly(0,6,'dark',1.9)]]},
 dark:{kind:'case',title:'もしもの船では、星がつかない！',body:'水色の光は戻ったのに、桃色の光は、まだ右の鏡を追いかけている。これでは、ふたつの光は同時に戻れない。',cut:[B('shock','ほんとうの\n話とちがう！')],go:[['もしもの船の、どこがちがう？',go('which')]]},
 which:{kind:'look',title:'星をつけるには、どこを変える？',body:'もしもの船には、ほんとうの船とちがう所がひとつある。どれだろう。',go:[['光の速さ',go('noC')],['船の高さ',go('noH')],['船の長さ',go('fit')]]},
 noC:{kind:'look',title:'光の速さは、変えられない。',body:'光の速さは、だれから見ても同じ。光とのかけっこで、確かめたとおりだ。',go:[['ほかを選びなおす',go('which')]]},
 noH:{kind:'look',title:'船の高さは、変わらない。',body:'走ると低くなるのなら、すれちがうときに高さを比べれば、どちらが走っているか決まってしまう。それはできないはずだ。',go:[['ほかを選びなおす',go('which')]]},
 fit:{kind:'look',title:'もしもの船の、長さを変えよう。',body:'<b>つまみを動かして、</b>船を短くしてみよう。星がつくのは、どの長さだろう。',slot:'width',go:[]},
 found:{kind:'look',title:'6割の長さで、星がついた！',body:'星がつくのは、この長さだけ。ほんとうの船と、ぴったり同じだ。<b>光の速さが同じだから、走る船は短くなるしかない。</b>',slot:'time',go:[['船から、基地も見てみる',async()=>{await swap(()=>{Object.assign(S,{...plain,q:1,bw:1,bx:0,run:0,bz:1,baseGhost:true,pace:true})});show('beside')}]]},
 beside:{kind:'look',title:'今度は、船から基地を見る。',body:'点線は、船が止まっているときに見える基地の大きさ。ここから船を走らせると、基地はどう見えるだろう。',go:[['船を走らせる',async()=>{quake();await tween(2.2,f=>{S.run=f});S.run=1;await wait(.7);show('mutual')}]]},
 mutual:{kind:'case',title:'船から見ると、基地が縮んだ！',body:'船から見ると、動いているのは基地のほう。だから今度は、基地の長さが6割になった。',cut:[F('shock','つぶれてるの\nそっちじゃん！')],go:[['ほんとうの長さは、どっち？',go('solved')]]},
 solved:{kind:'solved',title:'動いて見えるほうが、短くなる。',body:'どちらから見た長さも、正しい。長さをはかるには、両端の場所を<b>同時に</b>調べる。その「同時」が、見る場所でちがうからだ。',go:[['最後の章へ',()=>open(6)]]}},

{name:'ピコの報告書',start:'ready',
 set:()=>({show:'chart'}),
 ready:{kind:'look',title:'故障ではないと、図で伝えよう。',body:'左右のランプへ光を飛ばした船を、1秒ごとにかいていく。横が場所、縦が時間。上にある船ほど、あとの時刻だ。',go:[['1秒後の船をかく',async()=>{await tween(1.1,f=>{S.rows=f});S.rows=1;show('first')}]]},
 first:{kind:'look',title:'1秒後、左のランプがついた。',body:'船は、少し右へ進んだ。水色の光は左のランプに届いたが、桃色の光は、右のランプまでまだ遠い。',go:[['つづきをかく',async()=>{await tween(7,f=>{S.rows=1+8*f});S.rows=9;show('nine')}]]},
 nine:{kind:'look',title:'9秒後、右のランプがついた。',body:'船は右へ進むので、上へ行くほど右にずれていく。桃色の光は、逃げる右のランプに、9秒かかって追いついた。',go:[['船のピコも、図をかく',async()=>{await tween(3.2,f=>{S.duo=f});S.duo=1;show('both')}]]},
 both:{kind:'look',title:'船のピコの図では、どちらも3秒。',body:'船から見ると、船は動かない。だから船はまっすぐ上にならび、左右のランプは同じ時刻につく。',go:[['ふたりの図を、提出する',go('solved')]]},
 solved:{kind:'solved',title:'見る場所が、ちがうだけだった。',body:'船も、光も、ランプも同じもの。それでも、時間も、同時も、長さも、見る場所で変わる。ふたりとも、正しくはかっていた。',go:[['結果を聞く',async()=>{await swap(()=>{Object.assign(S,{...plain})});show('end')}]]},
 end:{title:'分解は、とりやめ！',body:'基地のきまりは、こう書きかえられた。「答えが食いちがったら、まず、どこから見たのかを聞くこと。」',cut:[B('smile','やったー！'),F('smile','やったー！')],go:[['解説を読む',()=>{$('#more').scrollIntoView({behavior:calm?'auto':'smooth'})}],['最初から見る',()=>open(0)]]}}
]
async function answer(x){S.guess=x;await rewind();await tween(.8,f=>{S.shade=1-f});S.shade=0;show('told')}
// 急加速。船の右端をそろえたまま縮む。
async function dash(a,b){
 const pan=S.pan;quake();await tween(3,f=>{S.course=mix(a,b,f);S.rush=mix(a?1:0,1,Math.min(1,f*2));S.thrust=mix(a?1.6:0,a?2.6:1.6,f);S.pan=pan+(a?.15:.5)*f});S.course=b;await wait(.9)
}
async function fitted(){S.width=1.8;await rewind();await playTo(6,2.2);show('found')}

// 行が言葉の途中で切れないように、文節の境目にだけ改行できる印を入れる
function gather(html){
 const cuts=new Set();let n=0;for(const x of phrases(html.replace(/<[^>]*>/g,'')))cuts.add(n+=x.length)
 let out='',i=0;for(const x of html.split(/(<[^>]*>)/)){if(x[0]==='<'){out+=x;continue}for(const ch of x){out+=ch;if(cuts.has(++i))out+='<wbr>'}}return out
}
// ── 場面の切り替え
function scene(){return scenes[ch][st]}
const val=x=>typeof x==='function'?x():x
function show(id){st=id;touched=false;render()}
async function open(n){
 const c=scenes[n];run++;jobs=[];busy=true;paused=false;S.moving=false;S.dimmer=0;lock()
 S.doorText=[n?`第${n}章`:'はじまり',c.name];const from=S.doors;await tween(.4,f=>{S.doors=mix(from,1,f)});S.doors=1
 Object.assign(S,plain,{say:{}},c.set());S.inkAt=-9;ch=n;show(c.start);await wait(.75)
 await tween(.45,f=>{S.doors=1-f});S.doors=0
 if(c.intro)await c.intro()
 busy=false;render()
}
function act(fn){
 if(busy)return;const mine=run;busy=true;lock()
 Promise.resolve(fn()).then(()=>{if(mine===run){busy=false;render()}})
}
// ひとつ前の札へ。動いている途中なら、その動きを始めた札へ戻る。
async function back(){
 const here=!busy;if(here&&hist.length<2||!hist.length)return
 if(here)hist.pop();const to=hist.at(-1)
 run++;jobs=[];busy=true;paused=false;lock()
 const d=S.doors;if(d)await tween(.2,f=>{S.doors=d*(1-f)})
 await swap(()=>{Object.assign(S,to.S,{moving:false,doors:0});ch=to.ch;show(to.st)})
 busy=false;render()
}
function lock(){for(const b of $('#actions').children)b.disabled=true;S.target=null;S.say={};eyes()}
function render(){
 const s=scene();if(!s)return
 const tag=$('#tag');tag.className=s.kind||'';tag.textContent={case:'事件',look:'しらべる',solved:'わかった'}[s.kind]||'';$('#chapter').textContent=(ch?ch+'章　':'')+scenes[ch].name
 $('#title').innerHTML=gather(val(s.title));$('#body').innerHTML=gather(val(s.body))
 $('#actions').replaceChildren(...s.go.map(([name,fn])=>{const b=document.createElement('button');b.textContent=name;b.onclick=()=>act(fn);b.disabled=busy||s.gate&&!touched;if(s.go.length===1)b.className='solo';return b}))
 S.say=busy?{}:s.say||{};S.crew=ch===1&&st==='idea'
 if(!busy){
  if(s.cut&&!S.cut){S.cutAt=now();if(s.kind==='case')quake()}
  S.cut=s.cut||null;S.target=s.target||null
  const last=hist.at(-1);if(!last||last.ch!==ch||last.st!==st)hist.push({ch,st,S:{...S}});if(hist.length>150)hist.shift()
 }else if(!s.cut)S.cut=null
 $('#back').hidden=hist.length<2;setSlot(s.slot);eyes()
}
// ── つまみ
const slots={
 time:{label:'時間',min:0,max:1000,get:()=>S.tm/ends[S.show]*1000,set:n=>{S.tm=ends[S.show]*n/1000}},
 speed:{label:'船の速さ',min:0,max:90,get:()=>S.course*100,set:n=>{S.course=n/100;if(!touched&&Math.abs(S.course-.8)>.12){touched=true;for(const b of $('#actions').children)b.disabled=false}}},
 width:{label:'船の長さ',min:120,max:330,get:()=>(S.width??1.8)*100,set:n=>setWidth(n/100),end:()=>{if(S.width===1.8)act(fitted)}}}
function setWidth(x){x=clamp(x,1.2,3.3);S.width=Math.abs(x-1.8)<.06?1.8:x}
let slotName=''
function setSlot(name){
 if(slotName===name&&name)return sync()
 slotName=name;slot.replaceChildren();if(!name)return
 const d=slots[name],i=document.createElement('input');Object.assign(i,{type:'range',min:d.min,max:d.max,step:1});i.setAttribute('aria-label',d.label)
 i.oninput=()=>{if(name==='time'){if(busy&&!paused)playBtn();}else if(busy)return;d.set(+i.value);S.inkAt=-9}
 if(d.end)i.onchange=()=>{if(!busy)d.end()}
 if(name==='time'){const b=document.createElement('button');b.id='play';b.innerHTML='<svg viewBox="0 0 8 8" shape-rendering="crispEdges"><path class="go" d="M1 0h2v1h1v1h1v1h1v2h-1v1h-1v1h-1v1h-2z"/><path class="rest" d="M1 1h2v6h-2zM5 1h2v6h-2z"/></svg>';b.onclick=playBtn;slot.append(b,i)}else slot.append(d.label,i)
 sync()
}
function playBtn(){
 if(busy){if(jobs.some(j=>j.end)){paused=!paused;sync()}return}
 const end=ends[S.show]
 act(async()=>{if(S.tm>=end-1e-6)await rewind();await playTo(end)})
}
function sync(){
 const i=slot.querySelector('input'),b=$('#play');if(i&&slotName&&(document.activeElement!==i||busy))i.value=slots[slotName].get()
 if(b){const on=busy&&!paused&&jobs.some(j=>j.end);b.className=on?'on':'';b.setAttribute('aria-label',on?'一時停止':'再生')}
}
art.onclick=e=>{
 if(busy||!S.target)return
 const b=art.getBoundingClientRect(),[x,y,R]=S.target(rig(S.q,the()),the())
 if(Math.hypot((e.clientX-b.left)/pix-x,(e.clientY-b.top)/pix-y)<R+10)$('#actions').firstChild?.click()
}
// ── 見る場所。答えが先に見えないよう、比べ終えた場面でだけ自由に行き来できる。
const free=['2chased','4why']
function eyes(){
 for(const [id,z] of [['#eyeA',0],['#eyeB',1]]){
  const b=$(id),both=S.split||S.duo;b.classList.toggle('on',S.moving?false:both||S.q===z);b.setAttribute('aria-pressed',both||S.q===z)
  b.disabled=busy||!free.includes(ch+st);b.onclick=()=>{if(S.q!==z)act(()=>look(z))}
 }
}
for(const [id,where] of [['#eyeA','base'],['#eyeB','ship']])$(id+' canvas').getContext('2d').drawImage(picoFar(where,false),0,0)
// ── 解説ともくじ
const notes=[
 ['基地と船',['宇宙基地は、小さな星の上にあります。宇宙船は、光の8割の速さでまっすぐ走ります。','これは頭の中の実験です。ほんとうの船はこんなに速く走れませんし、光は1秒で地球を7周半もします。光がゆっくり飛んで見えるように、とても大きな船を考えています。','船の窓は反対側にあるので、船に乗ると左右が逆に見えます。']],
 ['船は、走ってる？',['となりの電車が動いたとき、自分の電車が動いたと思ったことはありませんか。','ゆれずにまっすぐ、同じ速さで走る乗り物の中では、飲み物の注ぎ方も、物の落ち方も、止まっているときと同じです。中にいるだけでは、走っているかどうかはわかりません。']],
 ['光とかけっこ',['車で追いかけると、前の車はゆっくり離れていくように見えます。同じ速さで走れば、止まって見えます。','光はちがいます。どんなに速く追いかけても、いつもの速さで逃げていきます。ふしぎですが、たくさんの実験で確かめられています。']],
 ['食いちがった時計',['光の道についた点は、1秒ごとの光の場所です。まっすぐな道は6秒分、ななめの道は10秒分あります。','光の速さはだれから見ても同じなので、道が長いほど時間がかかります。だから基地の時計は10秒、船の時計は6秒になりました。','船の中では、光も時計もピコも、いつもどおりです。']],
 ['同時って、いつ？',['ボールを投げると、近づいてくる人には早く届き、逃げていく人にはなかなか届きません。','基地から見ると、左のランプは光に近づき、右のランプは光から逃げます。だから左が先につきます。船から見ると、ランプは動きません。だから同時です。']],
 ['縮んだ船',['まん中の星は、ふたつの光が同時に戻ったときだけつきます。星がついたことは、基地から見ても船から見ても本当です。','走る船が短くなければ、基地から見た光の動きと、星がついたことの、つじつまが合いません。光の8割の速さなら、長さは6割になります。','船は押しつぶされたのではありません。乗っているピコには、いつもの船です。']],
 ['ピコの報告書',['図の横は場所、縦は時間です。下が先で、上があと。水色と桃色の線は、左と右へ進んだ光です。','基地の図では、船が右へ進むので、船の位置が右へずれていきます。船の図では、船はいつも同じ場所にいます。','ふたつのランプは、船の図では同じ高さ、基地の図ではちがう高さでつきます。「同時」が見る場所でちがうことが、図ではこう見えます。']]]
const dialog=$('#note'),toc=$('#toc')
$('#why').onclick=()=>{
 const [t,ps]=notes[ch];$('#dt').textContent=t;$('#sheet').replaceChildren(...ps.map(x=>{const p=document.createElement('p');p.innerHTML=gather(x);return p}));dialog.showModal()
}
$('#index').onclick=()=>{[...$('#list').children].forEach((b,i)=>b.setAttribute('aria-current',i===ch));toc.showModal()}
scenes.forEach((c,i)=>{const b=document.createElement('button');b.textContent=(i?i+'章　':'はじめ　')+c.name;b.onclick=()=>{toc.close();open(i)};$('#list').append(b)})
for(const d of [dialog,toc]){d.querySelector('.close').onclick=()=>d.close();d.onclick=e=>{if(e.target===d)d.close()}}
$('#back').onclick=back

for(const p of document.querySelectorAll('#more p'))if(!p.querySelector('math'))p.innerHTML=gather(p.innerHTML)

// ── 毎フレーム
let before=0
function step(dt,at){
 tick(dt)
 if(S.cw&&S.q===0&&ch===0&&!busy){S.cruise+=dt*2.1;const edge=W/2/rig(0,the()).far+3;if(S.cruise>edge)S.cruise=-edge}
 S.flow+=dt*(S.near?S.rush:S.run*S.course/.8)
 if(S.bw&&S.run&&!S.bz){S.bx-=dt*2.6*S.run;if(S.bx<-24)S.bx=24}
 if(S.loop&&!busy){ // 光をくり返し飛ばす。光の速さはいつも同じ
  const T=6/the(0).k;S.lt+=dt*2.6;if(S.lt>T+2.2)S.lt=0
  S.tm=Math.min(6,S.lt*the(0).k);S.dimmer=Math.max(clamp((S.lt-T-1.6)/.6),clamp(1-S.lt/.6))
 }
 draw(at)
}
function loop(ms){
 const dt=Math.min(.1,(ms-before)/1000);before=ms
 if(!document.hidden&&!dialog.open&&!toc.open&&stage.getBoundingClientRect().bottom>0)step(dt,ms/1000)
 requestAnimationFrame(loop)
}
resize();new ResizeObserver(resize).observe(stage)
Object.assign(S,scenes[0].set());st='see';render();requestAnimationFrame(loop)
