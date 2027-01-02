import {splitAngle,separationMeters,ball,boy,bottle,ring,lap,PACE,RUNG} from '../model.js';
import {membraneSampler} from './pace.js';

const $=id=>document.getElementById(id),art=$('art'),panel=$('controls');
const {sin,cos,asin,acos,atan2,abs,sqrt,hypot,min,max,PI,round,exp}=Math,TAU=2*PI;
const A='#005967',B='#b63c1e',I='#142f37',G='#8c5816',P='#f6f4ee',M='#436267',WH='#fffef9';
const reduce=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const clamp=(x,l=0,h=1)=>min(h,max(l,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t),F=x=>+x.toFixed(2),deg=x=>x*180/PI,rad=x=>x*PI/180;
// 三つ組は毎コマ何万回も計算するので、配列の関数を通さずに直に書く。
const V=(a,b,t=1)=>a.length===3?[a[0]+t*b[0],a[1]+t*b[1],a[2]+t*b[2]]:a.map((x,i)=>x+t*b[i]),mul=(a,t)=>a.length===3?[a[0]*t,a[1]*t,a[2]*t]:a.map(x=>x*t),dot=(a,b)=>a.length===3?a[0]*b[0]+a[1]*b[1]+a[2]*b[2]:a.reduce((s,x,i)=>s+x*b[i],0),norm=a=>a.length===3?Math.sqrt(a[0]*a[0]+a[1]*a[1]+a[2]*a[2]):hypot(...a),unit=a=>mul(a,1/(norm(a)||1)),cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
const turn=(v,k,a)=>V(V(mul(v,cos(a)),cross(k,v),sin(a)),k,dot(k,v)*(1-cos(a)));
const NS='http://www.w3.org/2000/svg';
const line=(x,y,u,v,col=I,w=1,o=1,extra='')=>'<path d="M'+F(x)+' '+F(y)+'L'+F(u)+' '+F(v)+'" stroke="'+col+'" stroke-width="'+w+'" opacity="'+o+'" fill="none" '+extra+'/>';
const pt=(p,r=4,c=I,o=1,extra='')=>'<circle cx="'+F(p[0])+'" cy="'+F(p[1])+'" r="'+r+'" fill="'+c+'" opacity="'+o+'" '+extra+'/>';
const box=(x,y,w,h,c,r=0,o=1,extra='')=>'<rect x="'+F(x)+'" y="'+F(y)+'" width="'+F(w)+'" height="'+F(h)+'" rx="'+r+'" fill="'+c+'" opacity="'+o+'" '+extra+'/>';
const txt=(x,y,s,size=17,col=M,anchor='middle',ext='')=>'<text x="'+F(x)+'" y="'+F(y)+'" fill="'+col+'" text-anchor="'+anchor+'" font-size="'+size+'" '+ext+'>'+s+'</text>';
function path(pts,col=I,w=1,o=1,dash='',fill='none'){if(!pts.length)return '';return '<path d="M'+pts.map(p=>F(p[0])+','+F(p[1])).join('L')+'" fill="'+fill+'" stroke="'+col+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round" opacity="'+o+'" '+(dash?'stroke-dasharray="'+dash+'"':'')+'/>'}
const samples=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i)),series=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const group=(a,s)=>'<g transform="'+a+'">'+s+'</g>';
const pos=(p,theta,s)=>group('translate('+F(p[0])+' '+F(p[1])+') rotate('+F(theta)+')',s);
const set=(id,s)=>{const e=$(id);if(e&&e.textContent!==s)e.textContent=s};
const WIDTH=.087, X=.8,Y=.51,Z=sqrt(1-X*X-Y*Y),GC=atan2(Y,Z);
function roadModel(b){
 const lat=asin(Y*cos(b)-Z*sin(b)),a=atan2(X,Y*sin(b)+Z*cos(b));
 function frame(t,d=0){
  const l=lat+d,f=(2*t-1)*a;
  return [cos(l)*sin(f),sin(l)*cos(b)+cos(l)*cos(f)*sin(b),-sin(l)*sin(b)+cos(l)*cos(f)*cos(b)];
 }
 const len=d=>2*a*cos(lat+d);
 return {frame,left:len(WIDTH),right:len(-WIDTH),mid:len(0)};
}
// Unit sphere. The two paths have offsets +w and -w from the centre.
function sphereStep(q,L,R,dt){
 const v=(L+R)/(2*cos(WIDTH)),yaw=(R-L)/(2*sin(WIDTH));
 const axis=V(mul(q.n,v),q.p,yaw),a=norm(axis)*dt;
 if(a<1e-11)return q;
 const k=unit(axis),p=unit(turn(q.p,k,a)),t=unit(turn(q.t,k,a));
 return {p,t,n:unit(cross(p,t))};
}
function offset(q,w){return V(mul(q.p,cos(w)),q.n,sin(w))}
function planeStep(q,L,R,dt){
 const a=(R-L)*dt/(2*WIDTH),s=(L+R)*dt/2*(abs(a)<1e-8?1:sin(a/2)/(a/2));
 return {x:q.x+s*cos(q.h+a/2),y:q.y+s*sin(q.h+a/2),h:q.h+a}
}
// 説明書の書き出し。一段目は予備知識なしで読める話、二段目はしくみ、三段目は式。段の区切りは見出しの言葉だけで示し、本文では説明しない。
const leads=[
 ['曲がる道は、外側ほど長い','運動場のトラックでは、外側を走る人ほど長く走る。車輪も同じ。外側の輪がたくさん進むから、車は曲がる。左右が同じだけ進めば、まっすぐになる。'],
 ['曲がっていないのに、曲がって見える','丸い地球の上をまっすぐ歩いても、遠い宇宙から見れば、足あとは弧を描く。曲がっているのは歩き方ではなく、地面のほう。'],
 ['地図の横線は、まっすぐな道ではない','北極のすぐそばで、北極をぐるりと囲む小さな円を歩くところを思い浮かべてみる。ずっと曲がり続けることになる。赤道を除けば、緯線はどれも、そういう曲がった道。'],
 ['手を離せば、一周して帰ってくる','丸い地面では、まっすぐ進み続けると、裏側を通って元の場所に戻る。どこから、どちらへ走り出しても同じ。'],
 ['曲がらなかった二人が、また出会う','別々の方向へ歩き出した二人。どちらも一度も曲がらないのに、球の反対側で顔を合わせる。平らな地面では起こらない。丸い地面が、二人を引き合わせる。'],
 ['決まりは「曲がらない」だけ','丘でも、輪の形でも、車がしているのは左右の輪を同じ速さで回すこと。それだけなのに、地面が変わると、道はまるで違う模様を描く。']
];
const more=(lead,rest)=>'<h2>'+lead[0]+'</h2><p class="lead">'+lead[1]+'</p><details class="more"><summary>もっと知りたい人へ</summary><div>'+rest+'</div></details>';
const chapters=[
['平面','二つの車輪、一本の道','同じ大きさの二つの車輪。ハンドルとアクセルで、好きな道を描こう。','左右の車輪','轍の内側と外側','片側の輪の模様に注目しましょう。同じ印が元の位置に戻ると一回転です。ハンドルを右に切ると、左の車輪が速く回り、車は右に曲がります。左側が大回りするからです。途中でハンドルを逆に切れば、最後に左右の走行距離がそろっても、道には曲がった跡が残ります。','平面での旋回','同じ半径の車輪が滑らず、進行方向に直交する軸の両端にあるとします。車輪間の幅を 2w、左右の速さを vₗ, vᵣ とすると、左向きの旋回角速度は','ω = (vᵣ − vₗ) / (2w)','速さは前進を正として測ります。左右の速さがどの瞬間にも等しければ、向きは変わりません。</p><p>この車では、ハンドルの角度が道の曲がり具合 c を、アクセルが中央の速さ v を決めます。左右の車輪の速さは v(1 + c) と v(1 − c)。旋回の速さも v に比例するので、ハンドルの角度が同じなら、速く走ってもゆっくり走っても同じ形の道になります。'],
['曲面','走りながら、地面を丸める','今の運転のまま地面を丸くする。青緑と朱色の轍は、どんな形になるだろう。','同じ車輪で走る','何が変わったのか','ハンドルをまっすぐにしてから、地面の丸みを変えてみてください。同じ操作の履歴を、新しい地面で再現します。外から見た轍はしだいに弓なりになります。地面の上で左か右へ向きを変える操作は、一度もしていません。','曲率を変える方法','半径の異なる球面を、同じ接点・同じ接線方向で比較しています。丸み k は半径の逆数です。固定した前進距離 s に対し、接平面方向と法線方向の変位は','sin(ks) / k　,　(cos(ks) − 1) / k','k が 0 に近づくと変位は (s, 0) に近づきます。平面の紙を伸び縮みなしで球に貼り付けているわけではありません。'],
['見かけ','緯線を走り抜ける','金の門は同じ緯度に並んでいる。ハンドルをまっすぐにすると、全部くぐれるだろうか。','道を選ぶ','見かけと手応え','金の門を結ぶ道は緯線です。上から球を見下ろすと、小さな円になります。北側にある左の車輪が通る円は、右側の円より小さくなります。下の図で、左右の距離が一致するまで道を持ち上げると、中央の道は球の中心を通る平面で切った円の一部になります。この円を大円と呼びます。走行画面では、車の中心が門の幅を前向きに通過すると、その門に色がつきます。十か所すべてを通ると次の一周が始まります。','この比較で合計を使える理由','ここで動かせる道は、球を平面で切った円の弧に限っています。一つの道の中では、左右の速さの比がずっと一定です。左右の総距離が等しければ、どの小区間でも左右が一致します。','Lₗ / Lᵣ = cos(λ + δ) / cos(λ − δ)','道を水平にするよう球を回し直したときの緯度を λ、車体の半幅に対応する中心角を δ としています。'],
['直進','手を離して、反対側へ','好きなところまで曲がったら、ハンドルから手を離そう。その瞬間の向きのまま、球の反対側へ走り抜ける。','手を離す実験','左右の速さをそろえる','手を離すとハンドルが中央に戻り、左右の車輪の速さがそろいます。位置も向きも、そろった瞬間のものを引き継ぎます。金色の線は、その地点と進行方向で決まる大円です。門に引き寄せる力はなく、車は左右の速さだけで走ります。左右の模様がずれたままでも、そろった瞬間から左右は同じ角度ずつ回ります。この道を鏡に映して左右を入れ替えても、道も進む向きも変わりません。左に曲がるなら、同じ道が右にも曲がることになる。だから、この道に左右への曲がりはありません。','球面で左右の速さを比べる','球面に沿う理想的な二輪車を考えます。左右の測定点は進行方向に直交する大円に沿って中心から等距離にあり、滑りません。半幅がつくる角を δ、球の半径を R、中央の速さを v、左への旋回角速度を ω とすると','vₗ,ᵣ = v cos δ ∓ Rω sin δ','実物の剛体の接触や摩擦は省略しています。左右が同じ速さなら ω = 0。球の中心に向かう曲がりは残ります。'],
['再会','別々の方へ、まっすぐに','同じ場所から同時に出発する。変えるのは最初の向きだけ。二台とも、左右の車輪の速さはそろえたまま。','直進する二台','近づくために、どちらが曲がった？','出発した場所を南極と呼んでみます。北へ向かう道は、どれも経線です。最初は隣の経線から遠ざかり、赤道を過ぎると、今度は自然に近づいていきます。</p><p>「出発方向を増やす」で道を並べてみてください。どの道も球の中心を通る平面で切った大円です。その平面は出発点を通るので、必ず真裏の点も通ります。そこまでの長さはどの道でも大円の半周。二台の速さが同じだから、同じ時刻に着きます。</p><p>走っている二台には、近づくための合図も、舵を切る瞬間もありません。再会した場所は、出発した場所からいちばん遠い点です。','二台の間隔を計算する','半径 R の球面で、出発の開き角を α、各車の進んだ距離を Rs とします。中心から見た二台の単位位置ベクトルの差の長さは 2 sin s · sin(α/2)。これを球面に沿った短い弧の長さに直すと','d = 2R arcsin(sin s · sin(α/2))','0 ≤ s ≤ π。半径 100 m の球面では半周が約 314.2 m。平面の同じ道のりでは d = 2Rs sin(α/2) です。速さの値は各車の中心で測り、衝突は考えません。'],
['試走','地面を替えて、また走る','曲面を選び、指で回して眺めよう。ハンドルを切れば旋回し、手を離せばその向きのまま直進する。','曲面の試走','どこでも半周で会えるだろうか','「花の連なり」では、真上から見ると縦横 340 m ごとに同じ花が現れます。ひだの根元や先端には、鞍のように反る場所と、丘やくぼみのように丸まる場所が混じります。地形が繰り返しても、進路が繰り返すとは限りません。</p><p>「ひだの帯」は横に 290 m ごとに同じ形が続きます。帯の中心線から離れると、折り目が深くなります。ほとんどの場所が、馬の鞍のように、縦と横で逆向きに反っています。</p><p>「一輪」は、中心から離れるほど、ひと回りの長さが急に伸びる面です。平らな紙よりも縁が余るので、波打ってひだになります。描いている輪は等間隔です。面には端があるので、車輪が縁を越える手前で停車します。</p><p>「宇宙」の格子は、星の近くでなめらかにくぼむ仮想の地面です。出発点の近くでは、環のある惑星、恒星、ブラックホールの順に深くなります。ハンドルをまっすぐにすると、車はその地面をまっすぐ進みます。くぼみを消して再出発し、轍の形を比べてみましょう。実際の時空のゆがみや天体の引力、事象の地平面は再現していません。</p><p>「二台で出発」では、さっき選んだ開き角を使います。「一輪」以外の面で、球面で再会した道のりを走ると、二台の通った場所に金の印がつきます。その先も走行は続きます。円柱では最初の再会でいったん止まります。ほかの曲面でも同じところに着くでしょうか。</p><p>円柱では、筒の軸に対して左右対称に出発します。筒を切り開いてみると、二台は平らな紙の上を別々の方向にまっすぐ進みます。横のずれが円周一つ分になると、巻き戻した筒の上でちょうど重なります。球面と違って、出発角によって再会までの道のりが変わります。</p><p>鞍と波の丘は、視界の先まで続きます。裏側の車と地面は、手前の曲面越しに透かして表示します。点線は裏側の轍です。「近くで追う」では、地面の傾きに合わせて視点が動きます。二台で運転するときは同じアクセルが両方に伝わります。','試走場の二輪車と測地線','ここでは小さな車を想定し、左右の速度をその場所の接平面で測るモデルにします。左右の平均が前進速度、差を車幅 2w で割ったものが、地面に沿って運んだ向きからの旋回角速度です。','v = (vₗ + vᵣ) / 2　　ω = (vᵣ − vₗ) / (2w)','「花の連なり」の一周期を切り取り、上下と左右の辺をそれぞれ貼るとトーラスになります。ガウス・ボンネの定理から、この一区画でガウス曲率を面積に沿って積分すると 0。鞍のように負の曲率をもつ場所があれば、どこかに正の曲率をもつ場所も必要です。「ひだの帯」は一方向だけに周期をもたせることで、この制約を外しています。帯のガウス曲率は一部の線上で 0、それ以外では負です。</p><p>「一輪」は双曲平面の一部です。進路は、曲率が −1/(66 m)² の双曲平面で計算します。立体は 16 枚のアムスラー曲面の断片をつないだ離散近似で、つなぎ目の二階微分の一致は仮定していません。ハンドルがまっすぐなら ω = 0。各曲面に沿って進行方向を平行移動し、数値積分で測地線をたどります。車の絵と轍の幅は視認性のための表示です。円柱の半径は 79 m、出発角 α で直進したとき最初の再会までの距離は π × 79 / sin(α/2) m です。']
];
const pick=(id,words)=>'<div class="pick" id="'+id+'">'+words.map((w,i)=>'<button type="button" data-v="'+i+'">'+w+'</button>').join('')+'</div>';
const control=(id,label,l,h,value,step=1)=>'<div class="set"><label for="'+id+'">'+label+'</label><output id="'+id+'Out"></output></div><input type="range" id="'+id+'" min="'+l+'" max="'+h+'" step="'+step+'" value="'+value+'">';
const meters='<svg id="meters" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 96" role="img" aria-label="左右の車輪の走行距離"></svg>';
function select(id,v){for(const b of $(id).children)b.setAttribute('aria-pressed',String(+b.dataset.v===v))}
function bindPick(id,fn){$(id).onclick=e=>{let b=e.target.closest('button');if(b){fn(+b.dataset.v);draw()}}}
function input(id,fn){$(id).oninput=e=>{fn(+e.target.value);draw()}}
function announce(v){set('notice',v)}
function putHeading(){
 let [name,title,intro,label,article,body,summary,why,eq,tail]=chapters[ch];
 set('title',title);set('intro',intro);set('label',label);
 $('notes').innerHTML=more(leads[ch],'<h3>'+article+'</h3><p>'+body+'</p><details><summary>式で確かめたい人へ</summary><div><h3>'+summary+'</h3><p>'+why+'</p><p class="eq">'+eq+'</p><p>'+tail+'</p></div></details>');
 art.setAttribute('aria-label',title+'。'+intro);
 for(let b of $('nav').children)b.setAttribute('aria-current',String(+b.dataset.v===ch));
 $('prev').disabled=ch===0;
}
// One graphic vocabulary in both renderers. Basis components: right, down, toward the eye.
// Coordinates are in half axle lengths. Each rim turns by its own odometer reading.
const objects=[
 ['三つ葉結び','一本の線','朱の粒を目で追うと、結び目の三つのふくらみを順に巡る。','#172b32','#ba7c1f','#dd4b28',.024],
 ['あやとり','直線の束','左右の輪を直線で結んだ。片輪を遅くすると、糸の束が絞られ、また開く。','#123244','#0e7691','#b95734',.02],
 ['円の不在','残された弧','車軸と円周の大半を消した。離れた弧と点が動くと、二つの輪が見えてくる。','#131f24','#d64729','#d19c36',.018],
 ['子午環','傾いた天球儀','傾いた軸に三つの環を通した。進むほど、環の重なりがほどけていく。','#103b3b','#b88335','#f0c879',.105],
 ['金環蝕','光と影','黒い天体が金の円盤を横切る。輪の中では小さな月がめぐる。','#162435','#ca8b31','#ffd07a',.083],
 ['星の秤','宙に吊るす','青い星図に支えられた細い腕が、二つの星を異なる周期で運ぶ。','#183253','#b6833c','#efd89a',.098],
 ['雲の階','翡翠の石段','緑青を帯びた段を上ると、赤い玉が一つ。輪には四つの角渦を刻んだ。','#153f3c','#32816e','#e0af57',.16],
 ['太陽の門','ふたつの壁','向かい合う赤土の壁を切り欠き、中央に小さな太陽が通る隙間を残した。','#562c2b','#bd5031','#f5c267',.162],
 ['逆さの遺跡','浮かぶ積層','宙に浮いた石の層が少しずつ逆向きにずれる。金の隙間が開いては閉じる。','#1c3037','#54666a','#c3903f',.14]
];
// 夜の地面で、暗い色の細い線だけを少し明るくする。場面によっては変えない。
const dusk=[,,,'#23645f','#3b5a80','#3a608f','#23655f','#87463f','#4f7480'];
const names=['一筆の結び目','星を測る環','雨乞いの祭壇'],codes=['05','01','02'];
let model=0;
const tireR=.88,RC=TAU*WIDTH*tireR;
// 車庫・外観・運転席で同じ造形を使う。運転席だけ各頂点を透視投影する。
function variation({p,T,L,N,g,feet,dist,team=null,link=true,svg=false,pen=ctx,which=model,lens=null}){
 let out='';
 const k=which,[,,,dark,base,light,thick]=objects[k],milk='#fffbee',gold='#e9b34b',coal='#181f23',body=team||base;
 const lean=L[2]<0?-1:1,phase=(dist[0]+dist[1])*PI/RC;
 const at=lens?lens.at:(x,y,h,o=p)=>[o[0]+g*(T[0]*x+L[0]*y+N[0]*h),o[1]+g*(T[1]*x+L[1]*y+N[1]*h)];
 // 車の色は、運転席・外・車庫のどこでも同じ。細い線だけでできた車は、夜の地面で見えるよう明るい線にする。
 // 小さく描くときは、線の太さの下限も下げて形をつぶさない。
 const slim=clamp(g/24,.5,1);
 // 目のある向き。車体の座標(前・左・上)で、c から見て目に近い側を正とする。
 const toEye=c=>lens?unit(V(lens.eye,c,-1)):[T[2],L[2],N[2]];
 const above=lens?lens.eye[2]>1.5:N[2]>=0;
 let knotInk=false;
 const paint=(pts,color,width=0,opacity=1)=>{
  if(svg){out+=path(pts,width?color:'none',width,opacity,'',width?'none':color);return}
  if((k===1||k===2||k===0&&!knotInk)&&ch===5&&(terrainKey===5||terrainKey===9)&&hall.hidden){
   if(color===dark)color='#f2fcf4';
   else if(color==='#cf482d'||color==='#d64729')color='#ff936b';
   else if(color==='#0e7691')color='#76f4de';
   if(width)width=max(width,1.18*slim)
  }else if(k>2&&width&&color===dark&&ch===5&&(terrainKey===5||terrainKey===9)&&hall.hidden)color=dusk[k];
  else if(!lens&&ch===5&&hall.hidden&&width&&k<=2&&color===(team||dark)){
   width=max(width,1.38)
  }
  if(lens){
   if(!lens.path(pen,pts,!!width))return;
   if(width)width*=lens.scale(pts[pts.length>>1])/g
  }else{pen.beginPath();for(let a of pts)pen.lineTo(a[0],a[1])}
  pen.globalAlpha=opacity;
  if(width){pen.strokeStyle=color;pen.lineWidth=width;pen.stroke()}
  else{pen.fillStyle=color;pen.closePath();pen.fill()}
 };
 if(!svg){pen.save();pen.setLineDash([]);pen.lineJoin='round';pen.lineCap='round'}
 const linework=(pts,c,w=.03,a=1)=>paint(pts,c,max(.68*slim,g*w),a);
 const ring=(f,n=g>26?80:28)=>samples(n,t=>f(TAU*t));
 const bead=(o,r,col,a=1)=>lens?lens.bead(o,r,col,a,paint):paint(ring(t=>[o[0]+g*r*cos(t),o[1]+g*r*sin(t)],r>.1?64:24),col,0,a);
 const map3=pts=>pts.map(([x,y,z])=>at(x,y,z));
 const wire=(pts,c,w,a)=>linework(map3(pts),c,w,a),face=(pts,c,a)=>paint(map3(pts),c,0,a);
 const orbit=(f,c,w,a)=>linework(ring(f),c,w,a);
 // 輪や線を、中心の球より奥の部分と手前の部分に分ける。front(点) が正なら手前。
 const run=(f,n=g>26?72:36)=>samples(n,t=>f(t));
 const part=(pts,front,near,styles)=>{
  const runs=[];let now=null,last=null;
  for(const q of pts){
   const d=front(q),on=near?d>=0:d<0;
   if(last){
    const was=near?last.d>=0:last.d<0;
    if(on!==was){const m=V(mul(last.q,d),q,-last.d).map(x=>x/(d-last.d));if(on)runs.push(now=[m]);else{now.push(m);now=null}}
   }else if(on)runs.push(now=[]);
   if(on)now.push(q);last={q,d}
  }
  for(const [c,w] of styles)for(const r of runs)if(r.length>1)wire(r,c,w)
 };
 const facing3=c=>{const e=toEye(c);return q=>dot(V(q,c,-1),e)};
 const sides=[1,-1],sole=i=>feet?feet[i]:at(0,sides[i],0);
 const shade=(o,a,b,v)=>paint(ring(t=>at(a*sin(t),b*cos(t),0,o),24),dark,0,v);
 shade(p,1.29,.56,k<=2?.025:.084);
 for(let i of [0,1]){shade(sole(i),.73,thick+.13,.115);shade(sole(i),.32,thick+.065,.26)}
 const front=lean>0?0:1;
 const phi=i=>dist[i]%RC*TAU/RC;
 const circle=(i,a,r=.88)=>at(r*sin(a),0,.88+r*cos(a),sole(i));
 const dotat=(x,y,z,r,c)=>bead(at(x,y,z),r,c);
 const red='#cf482d',brass='#d4a147',blue='#2f817d';
 function wheel(i){
  const o=sole(i),a=phi(i),y=(lens?-sides[i]:lean)*thick,view=lens?lens.rim:atan2(T[2],N[2]);
  const q=(t,r=.88,h=y)=>at(r*sin(t),h,.88+r*cos(t),o);
  const hoop=(r,c,w=.024,h=y,alpha=1)=>orbit(t=>q(t,r,h),c,w,alpha);
  const arc=(l,u,r,c,w=.035)=>linework(samples(g>30?32:14,t=>q(mix(l,u,t),r)),c,w);
  const disk=(r,c)=>paint(ring(t=>q(t,r)),c);
  const ticks=(n,r,h,c,w=.023)=>{for(let j=0;j<n;j++){let t=a+j*TAU/n;linework([q(t,r),q(t,h)],c,w)}};
  const strip=(l,u,c)=>{
   const edge=h=>samples(24,t=>q(view+PI*(t-.5),.88,h));
   paint(edge(l).concat(edge(u).reverse()),c)
  };
  const gem=(t,r,w,c)=>bead(q(t,r),w,c);
  const inlay=(t,pts,c,w=0)=>paint(pts.map(([x,z])=>q(t+atan2(x,z),hypot(x,z))),c,w*g);
  if(k>=3){
   hoop(.86,dark,.045,-y);strip(-y,y,dark);strip(-y*.67,-y*.47,light);
   strip(-y*.31,y*.54,team||(k===7?'#9e422f':k===6?'#27675b':base));
   for(let j=0;j<8;j++){
    const t=a+j*PI/4;
    if(cos(t-view)>0){const e=j?y:y*max(.3,1-.041/thick);linework([q(t,.88,-e),q(t,.88,e)],j?dark:milk,j?.027:.082)}
   }
  }
  switch(k){
   case 0:{
    hoop(.855,team||dark,.05);linework([q(a,.85),q(a+PI,.85)],base,.025);
    arc(a+.9,a+2.85,.746,base,.022);gem(a,.85,.081,red);gem(a+PI,.85,.052,dark);break
   }
   case 1:{
    hoop(.855,team||dark,.041);arc(a+.28,a+1.68,.854,light,.056);
    gem(a,.854,.083,red);gem(a+PI,.854,.051,dark);break
   }
   case 2:{
    // No hub, axle or complete circle. These marks share the angular velocity of a rim.
    let t=a;
    arc(t+.22,t+1.43,.805,team||dark,.149);
    arc(t+2.25,t+3.89,.868,team||dark,.027);
    arc(t+4.29,t+4.93,.831,i?base:light,.095);
    gem(t+1.88,.837,.078,i?light:base);
    gem(t+5.61,.83,.071,dark);
    for(let j=0;j<4;j++)gem(t+3.99+j*.067,.858,.016,dark);
    break
   }
   case 3:{
    hoop(.799,dark,.156);hoop(.871,base,.041);hoop(.718,light,.029);
    ticks(g>30?40:10,.769,.837,light,.014);ticks(10,.704,.87,light,.026);
    for(let j=0;j<5;j++){
     let b=a+j*TAU/5;
     linework([q(b,.1),q(b+.48,.47),q(b,.72)],dark,.046);
     linework([q(b,.1),q(b-.48,.47),q(b,.72)],base,.023)
    }
    hoop(.47,base,.035);disk(.178,dark);hoop(.146,light,.021);gem(a,.765,.073,milk);break
   }
   case 4:{
    disk(.88,dark);hoop(.843,light,.031);hoop(.646,base,.014);
    arc(a-.73,a+.74,.736,body,.144);
    for(let j=0;j<9;j++)gem(a+1.07+j*.51,.739,.027,light);
    const curve=ring(t=>q(a+.64*sin(t),.351+.26*cos(t)));
    paint(curve,light);
    paint(ring(t=>q(a+.57*sin(t)+.25,.307+.243*cos(t))),dark);
    hoop(.195,base,.026);gem(a+PI,.74,.065,light);break
   }
   case 5:{
    disk(.866,dark);hoop(.845,light,.041);hoop(.782,base,.017);
    const nodes=[0,.53,1.83,2.54,3.1,3.69,5.07].map((b,j)=>q(a+b,[.69,.367,.64,.44,.658,.325,.607][j]));
    linework(nodes,light,.022);linework([nodes[5],nodes[1],nodes[3]],light,.016);
    nodes.forEach((p,j)=>bead(p,j%3===0?.068:.038,j%2?milk:light));
    for(let j=0;j<13;j++)gem(a+j*2.4,.2+.52*((j*.65)%1),.014,milk);
    break
   }
   case 6:{
    disk(.873,dark);hoop(.789,base,.105);hoop(.865,light,.029);hoop(.697,light,.03);
    for(let j=0;j<4;j++){
     const b=a+PI*j/2;
     inlay(b,[[.08,.128],[.08,.606],[-.233,.606],[-.294,.545],[-.294,.266],[-.067,.266],[-.067,.454],[-.157,.454]],light,.065)
    }
    ticks(12,.74,.84,dark,.044);disk(.165,dark);break
   }
   case 7:{
    hoop(.796,dark,.147);hoop(.819,body,.078);hoop(.705,light,.042);
    for(let j=0;j<8;j++){
     let t=a+j*PI/4;
     inlay(t,[[-.22,.67],[.22,.67],[.22,.53],[.14,.53],[.14,.41],[.075,.41],[.075,.275],[-.075,.275],[-.075,.41],[-.14,.41],[-.14,.53],[-.22,.53]],j%2?body:dark);
     gem(t,.594,.038,light)
    }
    disk(.302,dark);hoop(.254,light,.024);ticks(8,.76,.867,light,.022);break
   }
   case 8:{
    disk(.878,dark);hoop(.827,light,.037);ticks(6,.75,.88,light,.045);
    for(let j=0;j<3;j++){
     const t=a+j*TAU/3;
     inlay(t,[[0,.742],[-.59,-.31],[0,-.033]],base);
     inlay(t,[[0,.74],[.59,-.31],[0,-.033]],'#304855');
    }
    const triangle=(r,c,w)=>linework(samples(3,(_,j)=>q(a+TAU*j/3,r)),c,w);
    triangle(.716,light,.035);triangle(.46,dark,.045);
    gem(a,.72,.063,milk);disk(.139,dark);break
   }
  }
  if(k>=3){if(team)hoop(.802,team,.104);arc(a-.14,a+.135,.85,milk,.052)}
  if(k!==2&&k!==1){disk(k===0?.058:.086,brass);disk(.032,dark)}
 }
 wheel(1-front);if(lens)wheel(front);
 // 車軸は車輪の内側の面まで。手前の半分は台座の横から出るので、台座のあとに描く。
 const axle=(j,from=0)=>{
  const bar=[at(0,sides[j]*from,.88),at(0,-sides[j]*thick,.88,sole(j))];
  linework(bar,dark,k===0?.05:.14);linework(bar,brass,k===0?.022:.058)
 };
 if(k!==1&&k!==2){axle(1-front);if(lens||k===0)axle(front)}
 const nearAxle=b=>{if(!lens)axle(front,b)};

 function slab(x,y,z,a,b,h,top,c,d,t=0){
  const [ex,ey,ez]=lens?V(lens.eye,[x,y,z],-1):[T[2],L[2],N[2]],u=ex*cos(t)+ey*sin(t),v=ey*cos(t)-ex*sin(t);
  const X=u>0?a:-a,Y=v>0?b:-b,Z=ez>0?h:0;
  function side(points,shade){
   const f=points.map(([i,j,l])=>at(x+i*cos(t)-j*sin(t),y+j*cos(t)+i*sin(t),z+l));
   paint(f,shade);linework([...f,f[0]],shade,.008)
  }
  if(!lens||abs(u)>a)side([[X,-b,0],[X,b,0],[X,b,h],[X,-b,h]],d);
  if(!lens||abs(v)>b)side([[-a,Y,0],[a,Y,0],[a,Y,h],[-a,Y,h]],c);
  if(!lens||ez>h||ez<0)side([[-a,-b,Z],[a,-b,Z],[a,b,Z],[-a,b,Z]],top)
 }
 const axial=(a,b,c,w)=>wire([a,b],c,w);
 // 積み重ねは、上から見るときは下から、下から見るときは上から描く。
 const pile=list=>{for(const f of above?list:list.slice().reverse())f()};
 let after=null;
 const along=(f,c,w)=>linework(samples(g>28?64:28,f),c,w);
 const pi=PI;
 switch(k){
 case 0:{
  knotInk=true;
  // A single closed trefoil. Near strands cover the gaps where the line crosses itself.
  const knot=t=>[.492*(sin(t)+2*sin(2*t)),.612*sin(3*t),1.927-.389*(cos(t)-2*cos(2*t))];
  const project=t=>at(...knot(t));
  const pieces=g>26?66:32;
  const ribbons=Array.from({length:pieces},(_,i)=>{
   const t=TAU*(i+.5)/pieces,[x,y,z]=knot(t);
   return {depth:x*T[2]+y*L[2]+z*N[2],line:samples(5,u=>project(t+(u-.5)*TAU/pieces)),w:.06+.029*cos(3*t+.25)}
  }).sort((a,b)=>a.depth-b.depth);
  for(let r of ribbons)linework(r.line,milk,r.w+.058);
  for(let r of ribbons)linework(r.line,team||dark,r.w);
  // Overpass masks are restricted to actual crossings of non-neighbouring arcs.
  const det=(u,v)=>u[0]*v[1]-u[1]*v[0];
  if(g>6){
   const nodes=samples(pieces,t=>project(t*TAU));
   const pathZ=t=>{let [x,y,z]=knot(t);return x*T[2]+y*L[2]+z*N[2]};
   for(let i=0;i<pieces;i++)for(let j=i+4;j<pieces&&j-i<pieces-3;j++){
    let a=nodes[i],b=nodes[j];
    if(abs(a[0]-b[0])+abs(a[1]-b[1])>g*1.16)continue;
    let v=V(nodes[i+1],a,-1),w=V(nodes[j+1],b,-1),d=det(v,w);
    if(abs(d)<1e-7)continue;
    let delta=V(b,a,-1),x=det(delta,w)/d,y=det(delta,v)/d;
    if(x<0||x>=1||y<0||y>=1)continue;
    const t1=(i+x)*TAU/pieces,t2=(j+y)*TAU/pieces,t=pathZ(t1)>pathZ(t2)?t1:t2;
    const width=.06+.029*cos(3*t+.25);
    linework(samples(10,s=>project(t+.121*(s-.5))),milk,width+.065);
    linework(samples(14,s=>project(t+.212*(s-.5))),team||dark,width)
   }
  }
  for(let i=0;i<3;i++){
   const t=phase*.301+TAU*i/3;
   const r=i?.067:.127,o=project(t),e=toEye(knot(t));
   bead(o,r,i?body:red);
   // 玉より手前を通る所は、結び目を上から描き直す。
   const over=samples(pieces-1,(_,j)=>TAU*(j+.5)/pieces).filter(u=>abs(atan2(sin(u-t),cos(u-t)))>.3&&dot(V(knot(u),knot(t),-1),e)>0&&hypot(project(u)[0]-o[0],project(u)[1]-o[1])<(lens?lens.scale(o):g)*(r+.12));
   const strand=(u,c,pad)=>linework(samples(5,x=>project(u+(x-.5)*TAU/pieces)),c,.06+.029*cos(3*u+.25)+pad);
   for(const u of over)strand(u,milk,.058);for(const u of over)strand(u,team||dark,0)
  }
  knotInk=false;
  break
 }
 case 1:{
  // Chords of two equal circles. With a relative twist d, the waist is r |cos(d/2)|.
  const n=g>29?37:19,twist=139*PI/180;
  const end=(j,t)=>circle(j,t+phi(j)+(j?twist:0),.85);
  const layer=Array.from({length:n},(_,j)=>{
   const t=TAU*j/n;
   const depth=t=>sin(t)*T[2]+cos(t)*N[2];
   return {j,a:end(0,t),b:end(1,t),z:depth(t+phi(0))+depth(t+phi(1)+twist)}
  }).sort((a,b)=>a.z-b.z);
  // 端の玉も、糸と同じ奥行きの順に置く。
  for(let j of [0,1]){const t=phi(j)+(j?twist:0);layer.push({ball:end(j,0),z:2*(sin(t)*T[2]+cos(t)*N[2])+.02})}
  layer.sort((a,b)=>a.z-b.z);
  for(let {a,b,j,z,ball} of layer)if(ball)bead(ball,.063,red);else linework([a,b],team||(j===0?red:j<n*.28?light:base),j===0?.041:.016,j===0?.98:.67+.13*z);
  break
 }
 case 2:{
  // Three marks in the space where an axle would be.
  const h=1.826+.21*cos(phase*.5);
  axial([-.92,-.14,h-.15],[.92,.14,h+.15],team||dark,.028);
  dotat(.57,.06,h+.78,.223,team||red);
  dotat(-.83,-.12,h-.136,.06,light);
  break
 }
 case 3:{
  slab(0,0,.67,.46,.284,.225,base,dark,'#7b5527');nearAxle(.284);
  const arm=.403;
  const pole=[sin(arm),0,cos(arm)],eq=[cos(arm),0,-sin(arm)];
  const center=[0,0,1.916],point=(a,b,c)=>V(V(V(center,eq,a),pole,b),[0,1,0],c);
  const axis=r=>point(0,r,0);
  const level=(r,b)=>point(r*cos(b),0,r*sin(b));
  const mer=(r,b)=>run(t=>point(r*sin(TAU*t)*cos(b),r*cos(TAU*t),r*sin(TAU*t)*sin(b)));
  const rot=phase*.206,front=facing3(center),spot=level(1.159,rot);
  // 奥の半分は外の環から、球をはさんで、手前の半分は内の環から描く。
  const meridians=[[mer(1.004,.083),[[dark,.077]],mer(.986,.083)],[mer(.87,rot),[[base,.058]]],[mer(.71,rot+1.57),[[dark,.034]]]];
  const outer=(near,keep=()=>true)=>{
   const pick=q=>keep(q)?front(q):near?-1:1;
   part(run(t=>level(1.159,TAU*t)),pick,near,[[dark,.052]]);part(run(t=>level(1.038,TAU*t)),pick,near,[[base,.038]]);
   for(let i=0;i<32;i++){const t=i*PI/16,a=level(i%4?1.096:1.026,t);if(pick(a)>=0===near)wire([a,level(1.142,t)],dark,.018)}
   if(pick(spot)>=0===near)bead(at(...spot),.089,red)
  };
  const rings=near=>{
   for(const [pts,styles,edge] of near?meridians.slice().reverse():meridians){part(pts,front,near,styles);if(edge)part(edge,front,near,[[light,.018]])}
   const s=front(axis(1))>=0===near?1:-1;
   axial(axis(.2*s),axis(s>0?1.16:-1.14),dark,.065);if(s>0)bead(at(...axis(1.16)),.083,red)
  };
  outer(false);rings(false);
  bead(at(...center),.227,body);bead(at(...point(.043,.054,0)),.115,light);
  rings(true);outer(true);
  // 車輪より高い所で張り出す環は、手前の車輪の上に重なる。
  if(above)after=()=>outer(true,q=>q[1]*lean>1-thick);
  break
 }
 case 4:{
  // 前後を向いて立つ金の円盤を、二枚の黒い円盤がはさんで滑る。どちら側から見ても蝕になる。
  const a=phase*.264,z=1.987,s=toEye([0,0,z])[0]>=0?1:-1;
  slab(0,0,.802,.172,.116,.36,base,dark,dark);nearAxle(.116);
  const coin=(x,y,h,r,face,rim,wide)=>{
   for(let i=0;i<=4;i++){const o=ring(t=>at(x+s*wide*(i/4-.5),y+r*sin(t),h+r*cos(t)));paint(o,i<4?rim:face);if(i<4)linework(o,rim,wide/3)}
  };
  const hoop=run(t=>[1.077*cos(TAU*t),.285*sin(TAU*t),z+1.077*sin(TAU*t)]),path=t=>[1.22*cos(t),1.03*sin(t),z-.45*cos(t)],trail=run(t=>path(TAU*t)),moon=path(a);
  const front=q=>q[0]*s,veil=[.175*cos(a),z+.12*sin(2*a)];
  const round=(near,keep=()=>true)=>{
   const pick=q=>keep(q)?front(q):near?-1:1;
   part(trail,pick,near,[['#3d6286',.03]]);if(pick(moon)>=0===near)bead(at(...moon),.072,red)
  };
  round(false);part(hoop,front,false,[[body,.022]]);
  coin(-s*.085,...veil,.735,dark,'#0d1724',.05);
  coin(0,0,z,.905,light,base,.1);
  // 面のふちに細い影を入れて、厚みを見せる。
  linework(ring(t=>at(s*.05,.87*sin(t),z+.87*cos(t))),base,.02);
  coin(s*.085,...veil,.735,dark,'#0d1724',.05);
  part(hoop,front,true,[[body,.022]]);round(true);
  if(above)after=()=>round(true,q=>q[1]*lean>1-thick);
  break
 }
 case 5:{
  slab(0,0,.711,.28,.23,.314,light,dark,dark);nearAxle(.23);
  // 腕と星は、柱より奥か手前かで二度に分ける。
  const e=toEye([0,0,1.9]),front=q=>q[0]*e[0]+q[1]*e[1];
  const arms=[[1.46,.47,1.48,.123*phase,.184,blue],[1.12,.687,2.25,1.09-.194*phase,-.33,red]];
  const half=near=>{
   for(const [r,flat,h,a,tilt,star] of above?arms:arms.slice().reverse()){
    const pos=t=>[r*cos(t),r*flat*sin(t),h+tilt*cos(t)];
    part(run(t=>pos(TAU*t)),front,near,[[body,.026]]);
    const left=pos(a),right=pos(a+PI),mid=[0,0,h];
    if(front(left)>=0===near){axial(mid,left,dark,.034);dotat(...left,.19,star)}
    if(front(right)>=0===near){
     const low=V(right,[0,0,-.318]);
     axial(mid,right,dark,.034);axial(right,low,dark,.016);dotat(...low,.065,dark);dotat(...right,.121,body)
    }
   }
  };
  half(false);
  axial([0,0,.97],[0,0,2.918],dark,.052);dotat(0,0,1.9,.246,light);dotat(0,0,2.88,.113,dark);
  half(true);break
 }
 case 6:{
  const edge='#b38649',shade='#175650';
  // 飾りは、その面が見えるときだけ描く。
  const facade=lens?abs(lens.eye[1])>.7:abs(L[2])>.01,list=[];
  for(let i=0;i<5;i++){
   const a=1.215-.188*i,b=.675-.075*i,z=.669+i*.245;
   list.push(()=>slab(0,0,z,a,b,.218,base,dark,shade));
   if(!i)list.push(()=>nearAxle(b));
   list.push(()=>{if(facade)for(let j=-3+i;j<=3-i;j++)slab(j*.281,lean*b,z+.044,.043,.015,.096,edge,edge,dark)});
   list.push(()=>slab(0,0,z+.213,a+.019,b+.011,.039,'#4b9b83',edge,light))
  }
  // 前後の階段は、その斜面がこちらを向いているときに見える。奥の側から描く。
  const e=toEye([0,0,1.2]);
  for(const s of e[0]>0?[-1,1]:[1,-1])if(s*e[0]*.126+e[2]*.097>0)list.push(()=>{
   for(let j=0;j<10;j++)slab(s*(1.4-.0967*j),0,.632+j*.126,.062,.138,.125,light,dark,edge)
  });
  list.push(()=>slab(0,0,1.924,.278,.224,.168,light,dark,edge),()=>dotat(0,0,2.435,.292,team||red));
  pile(list);break
 }
 case 7:{
  // 左右に立つ二枚の壁の間を、前後に日が通る。運転席からは門の向こうに太陽が見える。
  const c=team||base,clay='#df7743',ochre='#943b26',near=toEye([0,0,1.78])[1]>=0?1:-1,W=.7;
  const wall=(s,rows)=>()=>{
   for(const [y,b,z,h] of above?rows:rows.slice().reverse()){
    slab(0,s*y*W,z,.247,b*W,h,clay,c,ochre);
    // 壁に埋めた金の帯は、横の面だけが見える。
    if(z===1.54)slab(0,s*y*W,z+.13,.25,b*W+.003,.09,clay,light,light)
   }
  };
  const low=[[.793,.357,.983,.267],[.869,.285,1.25,.29],[.935,.223,1.54,.39],[.869,.285,1.93,.29],[.793,.357,2.22,.29]],top=[[.671,.473,2.51,.248]];
  pile([()=>{slab(0,0,.684,.66,.8,.299,clay,dark,ochre);nearAxle(.8)},wall(-near,low),()=>{
   const rod=()=>axial([0,0,.962],[0,0,2.5],dark,.027),sun=()=>{dotat(0,0,1.78,.405,body);dotat(0,0,1.78,.33,light)};rod();sun()
  },wall(near,low),wall(-near,top),wall(near,top),()=>slab(0,0,2.758,.247,1.143*W,.167,clay,c,ochre),()=>{for(const s of [-near,near])slab(0,s*.982*W,2.925,.183,.162*W,.099,light,dark,ochre)}]);
  break
 }
 case 8:{
  const t=phase*.32,list=[()=>{slab(0,0,.812,.143,.225,.164,light,dark,light);nearAxle(.225)},()=>dotat(0,0,1.216,.138,team||blue)];
  for(let i=0;i<5;i++){
   const z=1.455+i*.259+.041*sin(t+i*.92),a=.257+.204*i,b=.174+.107*i,u=.208*sin(t+i*.85);
   list.push(()=>slab(0,0,z,a,b,.158,base,dark,'#2e474b',u),()=>slab(0,0,z+.154,a,b,.027,i===4?dark:light,'#a87530',light,u))
  }
  const h=2.682+.041*sin(t+3.68);
  list.push(()=>orbit(a=>at(.37*cos(a),.37*sin(a),h),light,.028),()=>dotat(0,0,h+.178,.152,team||blue));
  pile(list);break
 }
 }
 if(!lens){wheel(front);after?.()}
 if(!svg)pen.restore();
 return out
}
function specimen(idx,a,b,g,p,d,svg=false,pen=ctx,delta=0){
 const T=[cos(a),-sin(a)*sin(b),-sin(a)*cos(b)],L=[-sin(a),-cos(a)*sin(b),-cos(a)*cos(b)],N=[0,-cos(b),sin(b)];
 return racer({which:idx,T,L,N,p,g,dist:[d,d+delta],link:true,svg,pen})
}
const archived=(()=>{const objects=[
 ['星を測る環','古代天文器','二つの目盛り環が回ると、真鍮の天球儀の中を小さな星が巡る。','#154943','#be8136','#ffda82',.13],
 ['雨乞いの祭壇','架空の出土品','階段の頂に一粒の翡翠。石の輪に刻んだ角渦が地面をなぞる。','#653127','#c4653c','#58c3ab',.23],
 ['太陽の渡し舟','神話と祭具','細い金の舟に朱の太陽を載せた。足元では青い夜空が回り続ける。','#162d4b','#d14525','#edb64e',.12],
 ['赤と青の均衡','幾何学的抽象','赤い面と青い面の間に、黄の球を一つ。見る角度で色の重なりが変わる。','#15191b','#e43823','#184dba',.055],
 ['一筆の結び目','線の彫刻','二つの細い輪を、空中でねじれた一本の線で結ぶ。金の粒が回転の目印。','#19272a','#ab7427','#dfa22d',.026],
 ['欠けてゆく月','墨と箔','墨の円を丸く抜き、片側に金を残した。左右の速さを変えると、二つの月の向きがずれていく。','#262528','#af3425','#d7a241',.074],
 ['折り潮','紙の立体','折り目の向きだけで白い帆の陰影をつくる。車輪も扇のように折った。','#425871','#eb7051','#fafffa',.118],
 ['水脈','浮遊生物','半透明の傘から伸びた糸が、進んだ道のりに合わせてうねる。','#19536a','#399aa0','#80efe0',.11],
 ['種の眠り','植物標本','二輪の花が転がって、中央の葉の間で小さな種が揺れる。','#164b40','#b33350','#ffae67',.063],
 ['光の礼拝堂','ステンドグラス','二つの薔薇窓が回り、尖ったアーチの奥から宝石色の光がのぞく。','#242440','#5b49a2','#f6af50',.108]
];
const dusk=['#27705f','#8c4a3c'];
let model=0;
const tireR=.88,RC=TAU*WIDTH*tireR;
// 車庫・外観・運転席で同じ造形を使う。運転席だけ各頂点を透視投影する。
function racer({p,T,L,N,g,feet,dist,team=null,link=true,svg=false,pen=ctx,which=model,lens=null}){
 let out='';
 const k=which,[,,,dark,base,light,thick]=objects[k],milk='#fffbee',gold='#e9b34b',coal='#181f23',body=team||base;
 const lean=L[2]<0?-1:1,phase=(dist[0]+dist[1])*PI/RC;
 const at=lens?lens.at:(x,y,h,o=p)=>[o[0]+g*(T[0]*x+L[0]*y+N[0]*h),o[1]+g*(T[1]*x+L[1]*y+N[1]*h)];
 // 小さく描くときは、線の太さの下限も下げて形をつぶさない。
 const slim=clamp(g/24,.5,1);
 // 目のある向き。車体の座標(前・左・上)で、c から見て目に近い側を正とする。
 const toEye=c=>lens?unit(V(lens.eye,c,-1)):[T[2],L[2],N[2]];
 const above=lens?lens.eye[2]>1.5:N[2]>=0;
 const paint=(pts,color,width=0,opacity=1)=>{
  if(svg){out+=path(pts,width?color:'none',width,opacity,'',width?'none':color);return}
  if(k===4&&ch===5&&(terrainKey===5||terrainKey===9)&&hall.hidden){
   if(color===dark)color='#5fb4b4';
   else if(color==='#cf482d'||color==='#d64729')color='#ff936b';
   else if(color==='#0e7691')color='#76f4de';
   if(width)width=max(width,1.18*slim)
  }else if(k<2&&width&&color===dark&&ch===5&&(terrainKey===5||terrainKey===9)&&hall.hidden)color=dusk[k];
  else if(!lens&&ch===5&&hall.hidden&&width&&k<=2&&color===(team||dark)){
   width=max(width,1.38)
  }
  if(lens){
   if(!lens.path(pen,pts,!!width))return;
   if(width)width*=lens.scale(pts[pts.length>>1])/g
  }else{pen.beginPath();for(let a of pts)pen.lineTo(a[0],a[1])}
  pen.globalAlpha=opacity;
  if(width){pen.strokeStyle=color;pen.lineWidth=width;pen.stroke()}
  else{pen.fillStyle=color;pen.closePath();pen.fill()}
 };
 if(!svg){pen.save();pen.setLineDash([]);pen.lineJoin='round';pen.lineCap='round'}
 const linework=(pts,c,w=.03,a=1)=>paint(pts,c,max(.68*slim,g*w),a);
 const ring=(f,n=g>26?80:28)=>samples(n,t=>f(TAU*t));
 const bead=(o,r,col,a=1)=>lens?lens.bead(o,r,col,a,paint):paint(ring(t=>[o[0]+g*r*cos(t),o[1]+g*r*sin(t)],r>.23?56:18),col,0,a);
 const map3=pts=>pts.map(([x,y,z])=>at(x,y,z));
 const wire=(pts,c,w,a)=>linework(map3(pts),c,w,a),face=(pts,c,a)=>paint(map3(pts),c,0,a);
 const orbit=(f,c,w,a)=>linework(ring(f),c,w,a);
 // 輪や線を、中心の球より奥の部分と手前の部分に分ける。front(点) が正なら手前。
 const run=(f,n=g>26?72:36)=>samples(n,t=>f(t));
 const part=(pts,front,near,styles)=>{
  const runs=[];let now=null,last=null;
  for(const q of pts){
   const d=front(q),on=near?d>=0:d<0;
   if(last){
    const was=near?last.d>=0:last.d<0;
    if(on!==was){const m=V(mul(last.q,d),q,-last.d).map(x=>x/(d-last.d));if(on)runs.push(now=[m]);else{now.push(m);now=null}}
   }else if(on)runs.push(now=[]);
   if(on)now.push(q);last={q,d}
  }
  for(const [c,w] of styles)for(const r of runs)if(r.length>1)wire(r,c,w)
 };
 const facing3=c=>{const e=toEye(c);return q=>dot(V(q,c,-1),e)};
 const sides=[1,-1],sole=i=>feet?feet[i]:at(0,sides[i],0);
 const shade=(o,a,b,v)=>paint(ring(t=>at(a*sin(t),b*cos(t),0,o),24),dark,0,v);
 shade(p,1.29,.56,k===4?.04:.084);
 for(let i of [0,1]){shade(sole(i),.73,thick+.13,.115);shade(sole(i),.32,thick+.065,.26)}
 const glass=['#ea5852','#8d4679','#6556b4','#548fc6','#2faaa0','#efab54'];
 function wheel(i){
  const foot=sole(i),accent=team||(i?B:A),ang=dist[i]%RC*TAU/RC,sight=lens?lens.rim:atan2(T[2],N[2]);
  const y=thick*(lens?-sides[i]:lean);
  const q=(a,r=.88,b=y)=>at(r*sin(a),b,.88+r*cos(a),foot);
  const disk=(r,c,o=1)=>paint(ring(t=>q(t,r)),c,0,o);
  const hoop=(r,c,w,b=y,o=1)=>orbit(t=>q(t,r,b),c,w,o);
  const arc=(a,b,r,c,w)=>linework(samples(18,t=>q(mix(a,b,t),r)),c,w);
  const petal=(a,r,h,span,c,tilt=0,o=1)=>paint(ring(t=>q(a+tilt*cos(t)+span*sin(t),r+h*cos(t)),20),c,0,o);
  const ticks=(n,r,h,c,w=.026)=>{for(let j=0;j<n;j++){
   const a=ang+TAU*j/n;linework([q(a,r),q(a,h)],c,w)
  }};
  const strip=(a,b,c,o=1)=>{
   const edge=h=>samples(18,t=>q(sight+PI*(t-.5),.88,h));
   paint(edge(a).concat(edge(b).reverse()),c,0,o)
  };
  const segment=(a,b,r,u,c)=>paint(samples(10,t=>q(mix(a,b,t),r)).concat(samples(10,t=>q(mix(b,a,t),u))),c);
  const thin=k===4,rotor=k===3?(i?body:light):dark;
  if(!thin){
   hoop(.854,rotor,.053,-y);
   strip(-y,y,rotor,k===7?.44:1);
   strip(-y*.7,y*.34,team||[base,'#269080',light,rotor,dark,dark,'#bccbd1','#b3efe7',body,base][k],k===7?.52:.9);
   if(k!==3&&k!==5)strip(-y*.39,-y*.23,milk,.82)
  }
  const count=[12,8,4,2,1,1,16,6,9,8][k];
  for(let j=0;j<count;j++){
   const a=ang+TAU*j/count;
   if(cos(a-sight)<0)continue;
   linework([q(a,.88,-y),q(a,.88,y)],j?(k===6?dark:light):milk,j?.032:.078,j?.85:1);
  }
  switch(k){
   case 0:{
    hoop(.80,dark,.157);hoop(.872,base,.042);hoop(.716,light,.03);
    ticks(g>31?36:12,.75,.826,light,.019);ticks(6,.68,.87,light,.036);
    for(let j=0;j<6;j++){
     let a=ang+j*PI/3;
     linework([q(a,.15),q(a+.24,.48),q(a,.72)],dark,.063);
     linework([q(a,.15),q(a+.24,.48),q(a,.72)],base,.024)
    }
    hoop(.48,dark,.056);hoop(.48,light,.021);disk(.22,dark);hoop(.20,base,.049);
    bead(q(ang,.50),.095,milk);break
   }
   case 1:{
    disk(.88,dark);hoop(.80,body,.105);disk(.708,'#17675e');hoop(.701,light,.028);
    for(let j=0;j<4;j++){
     const a=ang+j*PI/2;
     const loc=(x,z)=>q(a+atan2(x,z),hypot(x,z));
     linework([[.10,.17],[.10,.62],[-.21,.57],[-.29,.44],[-.29,.26],[-.06,.26],[-.06,.423],[-.148,.423]].map(t=>loc(...t)),light,.070);
    }
    ticks(8,.734,.864,milk,.034);disk(.20,dark);break
   }
   case 2:{
    disk(.865,dark);hoop(.835,light,.055);hoop(.673,light,.022);
    for(let j=0;j<12;j++){
     let a=ang+j*PI/6;
     paint([q(a-.18,.28),q(a,.635),q(a+.17,.28)],j%2?'#507278':light)
    }
    disk(.302,light);disk(.242,body);bead(q(ang,.73),.076,milk);break
   }
   case 3:{
    const c=team||(i?base:light);
    disk(.88,c);segment(ang,ang+1.39,0,.88,i?dark:'#f6bc20');bead(q(ang+.7,.55),.131,milk);break
   }
   case 4:{
    hoop(.85,team||dark,.059);linework([q(ang,.848),q(ang+PI,.848)],dark,.032);
    linework([q(ang+.97,.85),q(ang,.0)],body,.037);disk(.09,dark);
    bead(q(ang,.85),.112,light);break
   }
   case 5:{
    // An eccentric circular aperture rotates in the ink disc.
    const inner=ring(t=>{
     const a=.392*sin(t)+.464*sin(ang),z=.392*cos(t)+.464*cos(ang);
     return q(atan2(a,z),hypot(a,z))
    });
    paint(ring(t=>q(t)).concat(inner.slice().reverse()),team||dark);
    linework(inner,light,.042);hoop(.865,dark,.036);
    arc(ang+1.93,ang+3.13,.85,light,.064);bead(q(ang-2.8,.63),.104,body);break
   }
   case 6:{
    disk(.88,'#c1d0d9');
    for(let j=0;j<16;j++){
     let a=ang+j*PI/8,b=a+PI/8;
     paint([q(a,.08),q(a,.876),q(b,.876),q(b+.28,.44)],j===0?body:j%2?milk:'#7e98a9');
     paint([q(a,.08),q(a+.28,.44),q(a,.876)],j%2?'#dce6e5':dark,.7)
    }
    hoop(.87,dark,.025);disk(.15,body);break
   }
   case 7:{
    disk(.866,'#99e0d7',.46);hoop(.86,dark,.042);hoop(.765,body,.042);
    for(let j=0;j<5;j++)petal(ang+j*TAU/5,.425,.312,.36,body,.36,.82);
    hoop(.39,milk,.032);disk(.218,dark);bead(q(ang,.74),.084,milk);break
   }
   case 8:{
    hoop(.86,dark,.038);
    for(let j=0;j<9;j++){
     let a=ang+j*TAU/9;
     petal(a,.501,.373,.345,j%3===0?light:body,.188,.96);
     linework([q(a-.16,.2),q(a+.06,.67)],milk,.024,.79)
    }
    disk(.235,dark);ticks(9,.135,.176,light,.034);break
   }
   case 9:{
    disk(.88,dark);hoop(.823,light,.042);
    for(let j=0;j<12;j++){
     let a=ang+j*TAU/12;
     paint([q(a,.246),q(a-.225,.60),q(a,.779),q(a+.225,.60)],glass[j%6]);
     linework([q(a,.31),q(a,.68)],milk,.018,.72)
    }
    hoop(.245,light,.049);disk(.16,base);break
   }
  }
  if(k!==4){disk(.102,gold);disk(.046,dark)}
  if(team)hoop(.811,team,.099);
  if(k!==4&&k!==8)arc(ang-.115,ang+.115,.852,milk,.061);
  if(k!==4&&k!==5)arc(ang+.19,ang+.62,.852,accent,.047)
 }
 const rear=L[2]>0?1:0;
 wheel(rear);if(lens)wheel(1-rear);
 // 車軸は車輪の内側の面まで。手前の半分は台座の横から出るので、台座のあとに描く。
 const axle=(j,from=0)=>{
  const bar=[at(0,sides[j]*from,.88),at(0,-sides[j]*thick,.88,sole(j))];
  linework(bar,dark,k===4?.077:.17);linework(bar,gold,k===4?.028:.058)
 };
 axle(rear);if(lens||k===4)axle(1-rear);
 const nearAxle=b=>{if(!lens)axle(1-rear,b)};
 const vertical=(x,z,r,c,y=0)=>paint(ring(t=>at(x+r*sin(t),y,z+r*cos(t))),c);
 const plane=(x,z,r,c)=>paint(ring(t=>at(x+r*sin(t),r*cos(t),z)),c);
 const block=(x,y,z,a,b,h,top,side,end)=>{
  const [ex,ey,ez]=lens?V(lens.eye,[x,y,z],-1):[T[2],L[2],N[2]],X=x+(ex>0?a:-a),Y=y+(ey>0?b:-b),Z=ez>0?z+h:z;
  if(!lens||abs(ex)>a)face([[X,y-b,z],[X,y+b,z],[X,y+b,z+h],[X,y-b,z+h]],end);
  if(!lens||abs(ey)>b)face([[x-a,Y,z],[x+a,Y,z],[x+a,Y,z+h],[x-a,Y,z+h]],side);
  if(!lens||ez>h||ez<0)face([[x-a,y-b,Z],[x+a,y-b,Z],[x+a,y+b,Z],[x-a,y+b,Z]],top)
 };
 const disc=(x,y,z,r,c)=>bead(at(x,y,z),r,c);
 const pile=list=>{for(const f of above?list:list.slice().reverse())f()};
 const along=(f,col,w,o=1)=>linework(samples(27,f),col,w,o);
 switch(k){
 case 0:{
  const a=phase*.22,C=[0,0,1.88],front=facing3(C);
  block(0,0,.7,.68,.40,.17,body,dark,dark);nearAxle(.4);
  const bow=t=>[1.12*sin(t),.74*cos(t),1.89-.34*sin(t)],star=bow(a);
  const outer=near=>{
   part(run(t=>bow(TAU*t)),front,near,[[dark,.06],[light,.031]]);
   if(front(star)>=0===near){bead(at(...star),.137,dark);bead(at(...star),.083,light)}
  };
  const rings=[[run(t=>[.90*cos(TAU*t),.08*cos(TAU*t),1.88+.9*sin(TAU*t)]),[[dark,.123],[body,.077]]],[run(t=>[.69*cos(TAU*t)*cos(a),.69*cos(TAU*t)*sin(a),1.88+.69*sin(TAU*t)]),[[dark,.087],[light,.045]]]];
  const inner=near=>{
   for(const [pts,styles] of near?rings.slice().reverse():rings)part(pts,front,near,styles);
   const e=[1.06,0,2.36],s=front(e)>=0===near?1:-1;
   wire([V(C,V(e,C,-1),.23*s),V(C,V(e,C,-1),s)],dark,.065);if(s>0)bead(at(...e),.087,'#b13d22')
  };
  // 球を支える低い環は、球より下にある。
  const cradle=()=>{for(const [c,w] of [[dark,.089],[light,.035]])orbit(t=>at(.81*cos(t),.58*sin(t),1.26+.33*cos(t)),c,w)};
  if(above)cradle();
  outer(false);inner(false);
  disc(...C,.273,body);disc(.03,0,1.94,.184,light);
  inner(true);outer(true);
  if(!above)cradle();
  break
 }
 case 1:{
  const sun='#f1ae5a',green='#194f47',e=toEye([0,0,1.4]),list=[];
  const facade=lens?abs(lens.eye[1])>.7:abs(L[2])>.01;
  for(let i=0;i<4;i++){
   const z=.67+.306*i,x=1.21-.225*i,b=.66-.084*i;
   list.push(()=>block(0,0,z,x,b,.27,body,dark,'#914332'));
   if(!i)list.push(()=>nearAxle(b));
   list.push(()=>{if(facade)for(let j=-3+i;j<=3-i;j++)block(.28*j,lean*b,z+.045,.068,.025,.095,sun,light,green)},
    ()=>block(0,0,z+.205,x+.038,b+.012,.092,sun,body,'#c37544'),
    ()=>block(0,0,z+.298,x-.024,b-.034,.006,['#8f4130','#ae4b31','#bc5537','#95422f'][i],body,dark))
  }
  if(-e[0]*.166+e[2]*.122>0)list.push(()=>{for(let j=6;j>=0;j--)block(-(1.32-.122*j),0,.68+j*.166,.091,.193,.16,'#ffcf78','#642e2c','#8b4332')});
  list.push(()=>block(0,0,1.89,.312,.21,.17,sun,green,dark));
  // 翡翠は八つの面をもつ粒。こちらを向いた面だけを描く。
  list.push(()=>{
   const o=[0,0,2.3],v=lens?lens.eye:null;
   for(const up of above?[-1,1]:[1,-1])for(const x of sides)for(const y of sides){
    const a=[.33*x,0,2.24],b=[0,.26*y,2.24],c=[0,0,up>0?2.71:2.0];let n=cross(V(b,a,-1),V(c,a,-1));if(dot(n,V(a,o,-1))<0)n=mul(n,-1);
    if(dot(n,lens?V(v,a,-1):e)>0)face([a,b,c],up>0?x*y>0?light:'#188877':x*y>0?green:'#123c38')
   }
  });
  pile(list);break
 }
 case 2:{
  const rail=(u,h,y)=>at(3.34*u-1.67,y,1.06+h+.97*Math.pow(2*u-1,4));
  for(let j of [-lean,lean]){
   const pts=samples(32,t=>rail(t,0,j*.245)).concat(samples(32,t=>rail(1-t,-.42*sin(t*PI),j*.245)));
   paint(pts,dark);linework(pts,light,.043);
   along(t=>rail(t,-.22*sin(t*PI),j*.245),body,.061)
  }
  wire([[0,0,.88],[0,0,2.06]],light,.108);
  disc(0,0,1.99,.702,dark);disc(0,0,1.99,.654,light);disc(0,0,1.99,.582,body);
  for(let i=0;i<11;i++){
   const a=PI*(i/10-.5);wire([[.74*sin(a),0,1.99+.74*cos(a)],[.824*sin(a),0,1.99+.824*cos(a)]],base,.038)
  }
  for(let j of sides)disc(1.67*j,0,2.04,.09,light);
  break
 }
 case 3:{
  block(-.47,0,.81,.079,.114,1.91,dark,dark,dark);
  block(.22,0,1.49,1.61,.087,.117,dark,dark,dark);
  block(.62,0,1.26,.46,.42,1.018,team||'#ed432a',team||'#e62f16','#a71f14');
  wire([[-1.24,0,1.55],[-1.24,0,2.03]],dark,.037);disc(-1.24,0,2.25,.279,'#f6bb12');
  disc(-.47,0,2.66,.114,dark);break
 }
 case 4:{
  // 二本の線・柱・二つの粒を細かく分け、奥から順に描く。
  const knot=t=>[1.57*cos(t),.58*sin(t*2),1.67+.911*sin(2*t+.44)],tall=t=>[.21*sin(t),.78*sin(2*t),1.67+1.05*cos(t)],e=toEye([0,0,1.67]),n=g>26?64:36,list=[];
  const put=(f,m,c,w)=>{for(let i=0;i<m;i++){const q=[0,1,2].map(j=>f((i+j/2)/m));list.push({z:dot(q[1],e),draw:()=>wire(q,c,w)})}};
  put(t=>knot(TAU*t),n,team||dark,.062);put(t=>tall(TAU*t),n,body,.032);put(t=>[0,0,.88+1.82*t],12,dark,.03);
  const a=phase*.3;
  for(const [t,r,c] of [[a,.142,light],[a+PI,.109,dark]])list.push({z:dot(knot(t),e)+.05,draw:()=>bead(at(...knot(t)),r,c)});
  for(const q of list.sort((a,b)=>a.z-b.z))q.draw();break
 }
 case 5:{
  block(0,0,.83,.248,.208,.907,dark,dark,dark);
  block(-.28,0,1.612,1.544,.305,.138,body,body,dark);
  block(.565,0,1.762,.059,.309,.034,light,light,light);
  plane(.32,1.83,.326,dark);
  disc(.32,0,2.414,.437,body);
  wire([[-1.14,0,1.72],[-1.14,0,2.42]],dark,.028);
  disc(-1.14,0,2.47,.117,light);break
 }
 case 6:{
  const o=[0,0,.88],nose=[1.55,0,1.36],mast=[-.39,0,3],aft=[-1.37,0,1.09];
  for(let j of [-lean,lean]){
   const fold=[-.43,.706*j,1.55],wing=[-1.72,.605*j,2.24],knee=[.74,j*.23,1.42];
   face([aft,wing,fold,o],dark);face([aft,wing,o],'#abc3c8');face([o,fold,mast],'#7f9eb0');
   face([mast,knee,fold],milk);face([mast,knee,[.62,j*.28,1.61]],body);
   face([o,knee,nose,fold],dark);face([aft,fold,nose],milk);face([aft,fold,o],'#acc2c8');
   wire([wing,aft,o,nose,knee,mast,fold],dark,.022)
  }break
 }
 case 7:{
  for(let j=-3;j<=3;j++){
   const tend=t=>at(.36-t*(2.02+.4*cos(j*4)),.135*j+.12*sin(t*8+phase+j),1.04+.11*j+t*(.34+.26*sin(phase*.69+7*t+j)));
   along(tend,j%2?dark:body,j%2?.035:.053,.86);
   bead(tend(1),.056,body)
  }
  const pulse=.065*sin(phase*.64);
  const dome=(t,a)=>at(.23+(.98+pulse)*cos(a)*sin(t),(.66+pulse)*sin(a)*sin(t),1.37+1.18*cos(t));
  disc(.23,0,1.5,.395,body);
  paint(ring(t=>at(.23+.896*sin(t),0,1.597+.862*cos(t))),light,0,.53);
  for(let j=0;j<12;j++){
   const a=j*TAU/12,b=(j+1)*TAU/12;
   let slice=x=>samples(14,t=>dome(t*1.77,x));
   paint(slice(a).concat(slice(b).reverse()),j%2?light:body, .52);
   linework(slice(a),dark,.021,.77);
   bead(dome(1.77,a),.064,light)
  }
  orbit(a=>dome(1.77,a),dark,.045);orbit(a=>dome(1.2,a),milk,.026,.8);
  disc(.25,0,2.32,.096,milk);break
 }
 case 8:{
  const a=sin(.65*phase)*.10;
  along(t=>at(.47*sin(t*3.9)+a*t,0,.88+1.7*t),dark,.065);
  for(let j=0;j<5;j++){
   const sign=j%2?1:-1,l=1.36-.12*j,h=1.05+.234*j;
   const edge=b=>samples(16,t=>at(.29+sign*l*t,-.38*sign*t+.22*b*sin(PI*t),h+(.39+.057*j)*t+.29*b*sin(PI*t)+t*a));
   paint(edge(1).concat(edge(-1).reverse()),j%2?'#53884f':dark);
   paint(edge(0).concat(edge(1).reverse()),j%2?'#96ad56':'#42805a');
   linework(edge(0),light,.023)
  }
  disc(-.32+a,0,2.69,.244,body);disc(-.30+a,0,2.78,.102,light);break
 }
 case 9:{
  block(0,0,.78,1.05,.341,.28,dark,dark,dark);
  for(let j of [-1,1,0]){
   const h=j?2.39:3.18,x=.69*j;
   const arch=[[x-.324,0,.91],[x-.324,0,h-.56],[x,0,h],[x+.324,0,h-.56],[x+.324,0,.91]];
   face(arch,glass[j+3],.89);wire(arch,dark,.091);
   for(let i of [-1,1]){
    const q=[x+.282*i,0,h-.57],z=[x,0,h-.97];
    face([[x,0,h-.12],q,z],i>0?glass[j+4]:glass[j+1]);
    wire([q,z,[x-.27*i,0,h-1.38]],dark,.05)
   }
   wire([[x,0,h-.1],[x,0,1]],dark,.039);disc(x,0,h,.078,light);
   for(let side of sides){
    const z=1.06;face([[x-.30,0,z],[x,.31*side,z],[x+.30,0,z],[x,0,z+.28]],glass[2+j+side],.94);
    wire([[x-.30,0,z],[x,.31*side,z],[x+.30,0,z]],gold,.026)
   }
  }
  for(let i of sides)wire([[1.31*i,0,.9],[.68*i,0,1.95],[0,0,2.43]],dark,.078);
  wire([[-1,lean*.34,1.01],[1,lean*.34,1.01]],light,.056);break
 }
 }
 if(!lens)wheel(1-rear);
 if(!svg)pen.restore();
 return out
}

 return racer})();
let showOld=false;
const TREAD=.25; // 轍の幅の半分。車の幅の半分を 1 とする。
// 外から見るときは車が小さいので、模様を少し広く、線を太くする。
const spread=()=>seated?1:1.2,bolder=()=>seated?1:1.4;
const rgb=q=>[1,3,5].map(i=>parseInt(q.slice(i,i+2),16)/255);
const treads=(()=>{
 // 車ごとの轍。左右それぞれを、横木一つ分(CELL)を単位にした部品の列で書く。
 // 座標は進む向きに u、左向きに v。どちらも車幅の半分を 1 とする。
 // 左は明るく冷たい色、右は赤や金。計器の左右の色と同じ側にそろえ、形も左右で変える。
 const CELL=.15/WIDTH;
 const seg=(n,f)=>samples(n,t=>f(t));
 const ring=(u,v,r,a=0,b=TAU,n=18)=>seg(n,t=>[u+r*cos(mix(a,b,t)),v+r*sin(mix(a,b,t))]);
 const L=(pts,c,width=.045,a=1)=>({pts,c,width,a}),S=(pts,c,a=1)=>({pts,c,width:0,a}),dotS=(u,v,r,c,a=1)=>S(ring(u,v,r,0,TAU,14),c,a);
 // 曲がり角でも道に沿うよう、長い辺を分けておく。
 const rect=(u,v,a,b)=>[...seg(6,t=>[mix(u,a,t),v]),...seg(6,t=>[mix(a,u,t),b])];
 const C=CELL,wave=(amp,turns,phase=0,n=22)=>seg(n,t=>[t*C,amp*sin(TAU*turns*t+phase)]);
 const star=(u,v,r,k=4,inner=.3)=>Array.from({length:2*k},(_,i)=>{const q=i%2?r*inner:r,a=i*PI/k;return [u+q*cos(a),v+q*sin(a)]}).concat([[u+r,v]]);
 const trefoil=(u,v,r)=>ringless(40,t=>[u+r*(sin(t)+2*sin(2*t))/3,v+r*(cos(t)-2*cos(2*t))/3]);
 function ringless(n,f){return samples(n,t=>f(TAU*t))}
 // 渦: 直角に折れながら内へ向かう。
 const fret=(u,v,r)=>[[-1,-1],[1,-1],[1,1],[-.5,1],[-.5,-.35],[.45,-.35],[.45,.4],[.05,.4]].map(([x,y])=>[u+r*x,v+r*y]);
 // 月の満ち欠け。a は光の側の縁のふくらみ。
 const crescent=(u,v,r,a)=>[...seg(14,t=>[u+r*cos(PI*t),v+r*sin(PI*t)]),...seg(14,t=>[u-r*cos(PI*t),v+a*r*sin(PI*t)])];

 const designs=[
 {name:'三つ葉結び',car:[0,0],base:['#3fc9b6','#ff6a48'],n:1,
  L:()=>[L([[0,0],[C*.5-.3,0]],'#fffbee',.07),L([[C*.5+.3,0],[C,0]],'#fffbee',.07),L(trefoil(C/2,0,.34),'#fffbee',.12),L(trefoil(C/2,0,.34),'#168f83',.052)],
  R:()=>[L(wave(.19,1),'#fff3dd',.13),L(wave(.19,1),'#e4472b',.075),dotS(C*.25,.19,.1,'#fff3dd'),dotS(C*.25,.19,.068,'#ff5a38')]},
 {name:'あやとり',car:[1,0],base:['#76f4de','#ff936b'],n:1,
  L:()=>[L([[0,.24],[C,.24]],'#76f4de',.035),L([[0,-.24],[C,-.24]],'#76f4de',.035),L([0,1,2,3,4].map(i=>[i*C/4,i%2?-.24:.24]),'#d9fff6',.045),...[0,1,2,3].map(i=>dotS(i*C/4,i%2?-.24:.24,.05,'#ffffff'))],
  R:()=>[L([0,1,2].map(i=>[i*C/2,i%2?-.25:.25]),'#ff936b',.07),L([0,1,2].map(i=>[i*C/2,i%2?.25:-.25]),'#ffbf9d',.07),dotS(C*.25,0,.065,'#fff1e4'),dotS(C*.75,0,.065,'#fff1e4')]},
 {name:'円の不在',car:[2,0],base:['#f4f0e4','#f0573a'],n:4,
  L:k=>[L(ring(C/2,0,.24,k*PI/2+.55,k*PI/2+TAU-.55,24),'#fffdf4',.085),dotS(C,0,.045,'#e6b448')],
  R:k=>[dotS(C/2,0,.2,'#f0573a'),dotS(C,0,.045,'#ffd07a')]},
 {name:'果てなき一筆',car:[0,1],base:['#3cc7bd','#f3b63f'],n:2,
  L:k=>{const h=t=>.22*cos(PI*t);return [S([...seg(14,t=>[t*C,h(t)]),...seg(14,t=>[(1-t)*C,-h(1-t)])],k%2?'#1d8d90':'#43d6c8'),L(seg(14,t=>[t*C,(k%2?-1:1)*h(t)]),'#eafff8',.035),L(seg(14,t=>[t*C,(k%2?1:-1)*h(t)]),'#eafff8',.035)]},
  R:()=>[L(seg(34,t=>[C*t-.3*sin(TAU*t),.2*cos(TAU*t)]),'#ffcf62',.065)]},
 {name:'子午環',car:[3,0],base:['#7ee0c5','#f2b34c'],n:1,
  L:()=>[-.24,0,.24].map((x,i)=>L(ringless(26,t=>[C/2+x+.27*cos(t)+.09*sin(t),.23*sin(t)]),['#7ee0c5','#eafff2','#4fb9a5'][i],.045)),
  R:()=>[L(seg(18,t=>[t*C,.24*sin(PI*t)]),'#ffcc70',.07),L(seg(18,t=>[t*C,-.24*sin(PI*t)]),'#e08a34',.07),dotS(C/2,0,.085,'#fff1c4')]},
 {name:'金環蝕',car:[4,0],base:['#c9dcf2','#ffbf4d'],n:4,
  L:k=>{const a=[-.55,.15,.95,.15][k%4],p=crescent(C/2,0,.23,a),flip=k%4===3;return [L(ring(C/2,0,.23),'#7c97b9',.022),S(flip?p.map(([u,v])=>[u,-v]):p,'#e8f1ff')]},
  R:()=>[dotS(C/2,0,.255,'#ffbf4d'),dotS(C/2+.03,.02,.185,'#04090e'),...[0,1,2,3,4,5,6,7].map(i=>{const a=(i+.5)*PI/4;return L([[C/2+.3*cos(a),.3*sin(a)],[C/2+.38*cos(a),.38*sin(a)]],'#ffe3a1',.03)})]},
 {name:'星の秤',car:[5,0],base:['#86c8ff','#ff7a55'],n:2,
  L:k=>[L([[0,0],[C,0]],'#5fa3dd',.028),...(k%2?[C/3]:[0,C*2/3]).map(u=>S(star(u,0,u||k%2?.2:.3),u||k%2?'#a9d8ff':'#ffffff'))],
  R:k=>[L([[0,-.17],[C,-.17]],'#b8823a',.03),L([[0,.17],[C,.17]],'#b8823a',.03),dotS(0,0,k%2?.12:.16,'#ff7a55'),...(k%2?[]:[L(ring(0,0,.24),'#ffd890',.045)])]},
 {name:'真鍮の天球',car:[1,1],base:['#5fd0b4','#e6a84c'],n:1,
  L:()=>[L([[0,.21],[C,.21]],'#5fd0b4',.06),...[0,1,2,3,4,5].map(i=>L([[i*C/6,.21],[i*C/6,i===0?-.25:i===3?-.06:.05]],i?'#a5ead5':'#ffffff',i?.04:.06))],
  R:()=>[L([[0,-.24],[C,-.24]],'#ffda82',.025),L([[0,.24],[C,.24]],'#ffda82',.025),dotS(C/2,0,.21,'#c9822f'),S(crescent(C/2,0,.21,-.25),'#ffda82'),dotS(C/2+.05,.09,.04,'#fffbe6')]},
 {name:'雲の階',car:[6,0],base:['#4fc09f','#f0b755'],n:1,
  L:()=>{const e=[];for(let i=0;i<3;i++){const x=i*C/3;e.push(S(rect(x,-.24,x+C/3-.03,-.08+i*.16),['#2f8f78','#45ad90','#69d1b1'][i]),L([[x,-.08+i*.16],[x+C/3-.03,-.08+i*.16]],'#eafff0',.035))}return e},
  R:()=>[...[.2,.5,.8].map((t,i)=>S([...ring(t*C,-.2,i===1?.3:.2,0,PI,14)],i===1?'#ffd486':'#e09e3c')),L([[0,-.21],[C,-.21]],'#fff0c5',.04),dotS(C,.08,.095,'#f4553a')]},
 {name:'太陽の門',car:[7,0],base:['#f0e2c4','#ff8246'],n:1,
  L:()=>[S(rect(.16,.1,C-.16,.26),'#f3e4c3'),S(rect(.16,-.26,C-.16,-.1),'#d9bd8d'),L([[0,0],[C,0]],'#a9f0e4',.03)],
  R:()=>[S(star(C/2,0,.31,8,.62),'#e8512f'),dotS(C/2,0,.15,'#ffd467'),L([[0,0],[C/2-.36,0]],'#e8512f',.04),L([[C/2+.36,0],[C,0]],'#e8512f',.04)]},
 {name:'逆さの遺跡',car:[8,0],base:['#c5dcdf','#e8b04c'],n:1,
  L:()=>[.25,.17,.09].map((h,i)=>S(rect(.12+i*.5,-h,.12+i*.5+.42,h),['#7fa0a8','#acc6ca','#eaf7f6'][i])),
  R:()=>[.25,.17,.09].map((h,i)=>L([...rect(C-.12-i*.5-.42,-h,C-.12-i*.5,h),[C-.12-i*.5-.42,-h]],['#d9952f','#f0b950','#ffe7a8'][i],.055))},
 {name:'雨呼びの石段',car:[2,1],base:['#58d3b1','#ee7a4e'],n:1,
  L:()=>{const e=[];for(let i=0;i<4;i++){const u=(i+.5)*C/4,v=i%2?.12:-.12;e.push(S(ringless(14,t=>{const r=.075*(1-cos(t))*.9,x=.17*cos(t),y=r*sin(t)*.95;return [u+x+.35*y,v+y-.35*x]}),i%2?'#a6f5da':'#4ccbaa'))}return e},
  R:()=>[L(fret(C/2,0,.25),'#ffd2b0',.115),L(fret(C/2,0,.25),'#d95a32',.065),L([[0,-.25],[C/2-.25,-.25]],'#ee7a4e',.05),L([[C/2+.25,-.25],[C,-.25]],'#ee7a4e',.05)]}
 ];
 for(const d of designs){
  d.parts=[d.L,d.R].map(f=>Array.from({length:d.n},(_,k)=>f(k)));d.light=d.base.map(rgb);
  for(const a of d.parts.flat(2))a.rgb=rgb(a.c)
 }
 return designs
})();
const treadOf=(i,old)=>treads.find(d=>old?d.car[1]&&d.car[0]===Math.floor(i/3):!d.car[1]&&d.car[0]===i),tread=()=>treadOf(model,showOld);
const cellOf=(q,j,n)=>q.parts[j][(n%q.n+q.n)%q.n];
function racer(opts){
 if(showOld&&opts.which==null)return archived({...opts,which:[4,0,1][Math.floor(model/3)]});
 return variation(opts)
}

function pathTracks(left,right,mid,color=false,marks=16){
 let g=path(left.concat([...right].reverse()),'none',0,.055,'',I);
 for(let i=0;i<=marks;i++){
  let j=round(i*(left.length-1)/marks);if(!left[j])continue;
  g+=line(...left[j],...right[j],I,i%4?1:1.5,.26)
 }
 return g+path(left,color||A,2.6)+path(right,color||B,2.6)+path(mid,I,1.2,.6)
}
// One ceramic glaze for the mesh, orthographic globe and two-car drawings.
const glaze=['#204e60','#306e7c','#5b989c','#90bfb9','#bfddd2','#f2f6e9'];
const nocturne=['#76f4de','#ff936b'],trackEdge='#fffdf1',nightEdge='#07232f';
const glazeLUT=new Float32Array(1024*3);
for(let i=0;i<1024;i++){
 const t=i*(glaze.length-1)/1023,k=min(glaze.length-2,Math.floor(t));
 for(let j=0;j<3;j++){
  const channel=h=>parseInt(glaze[h].slice(1+2*j,3+2*j),16);
  glazeLUT[i*3+j]=mix(channel(k),channel(k+1),t-k)
 }
}
// The key light stays above the viewer's left shoulder as a surface turns.
function lamp(eye,right,up){
 return eye.map((e,j)=>.754*e-.438*right[j]+.49*up[j])
}
function finishLight(f,lit){
 const d=lit*(f<0?-1:1);
 const d2=max(0,d)**2,d4=d2*d2;
 return clamp(.296+.28*abs(f)+.365*d+.053*d4*d4)
}
const ballStops=[[0,5],[.42,4],[.73,3],[.91,2],[1,1]];
const ballPaint='<defs><radialGradient id="porcelain" cx=".5" cy=".5" fx=".29" fy=".235" r=".51">'+ballStops.map(([offset,k])=>'<stop offset="'+offset+'" stop-color="'+glaze[k]+'"/>').join('')+'</radialGradient></defs>';
function globe(cx,cy,r,top=false){
 let g=ballPaint+pt([cx,cy],r,'url(#porcelain)',1,'stroke="'+glaze[1]+'" stroke-width="1"');
 for(let i=-8;i<=8;i++){
  let v=sin(i*PI/18);
  g+=path(samples(64,t=>[cx+r*v*sin(PI*t),cy-r*cos(PI*t)]),I,1,i===0?.22:.14);
  g+=line(cx-r*cos(i*PI/18),cy+r*v,cx+r*cos(i*PI/18),cy+r*v,I,1,i===0?.34:.12)
 }
 return g;
}
function compareArt(s){
 const m=roadModel(s.b),project=([x,y])=>[300+264*x,311-264*y];
 let g=globe(300,311,264),track=d=>samples(72,t=>project(m.frame(t,d)));
 g+=pathTracks(track(WIDTH),track(-WIDTH),track(0));
 for(let i=0;i<=1;i++){
  let p=project(m.frame(i));g+=pt(p,5,I)+txt(p[0]+(i?23:-23),p[1]+6,i?'B':'A',21,I);
 }
 const n=m.frame(s.t),t=unit(V(m.frame(s.t+.0001),m.frame(s.t-.0001),-1)),axis=v=>[v[0],-v[1],v[2]];
 g+=racer({p:project(n),T:axis(t),N:axis(n),L:axis(cross(n,t)),g:264*WIDTH,feet:[project(m.frame(s.t,WIDTH)),project(m.frame(s.t,-WIDTH))],dist:[s.t*m.left,s.t*m.right],link:abs(m.left-m.right)<1e-5,svg:true});
 const mid=project(m.frame(.5));
 g+=box(mid[0]-17,mid[1]-10,34,20,'#dba851',3,1,'stroke="#945f1e" stroke-width="1.5"');
 for(let j=-1;j<=1;j++)g+=line(mid[0]+j*6,mid[1]-5,mid[0]+j*6,mid[1]+5,'#784e18',1.5);
 for(let j of [-1,1])g+=path([[mid[0]-7,mid[1]+j*21],[mid[0],mid[1]+j*27],[mid[0]+7,mid[1]+j*21]],G,2);
 return g+pt(mid,43,'transparent',1,'class="handle"')
}
// Length unit 100 m. The two measurements are symmetric offsets of the moving frame.
const land=$('land'),ctx=land.getContext('2d'),w=WIDTH;
const START_SPEED=9;
let ch=0,s={},play=!reduce,speeds=[START_SPEED,START_SPEED],locked=false,dirty=true,angleView=0;
const originalLat=Math.atan(4/(64*Math.tan(w)));
function origin(k){
 if(k===0)return {x:0,y:0,h:ch===0?.39:0};
 const b=ch===2?originalLat:0;
 return {p:[0,sin(b),cos(b)],t:[1,0,0],n:[0,cos(b),-sin(b)]}
}
function toFrame(q,k){
 if(k)return q;
 return {p:[q.x,q.y,0],t:[cos(q.h),sin(q.h),0],n:[-sin(q.h),cos(q.h),0]}
}
function wheelStep(q,l,r,k){
 if(!k)return planeStep(q,l,r,1);
 const v=k*(l+r)/(2*cos(k*w)),yaw=k*(r-l)/(2*sin(k*w));
 const axis=V(mul(q.n,v),q.p,yaw),a=norm(axis);
 if(a<1e-11)return q;
 const u=mul(axis,1/a),p=unit(turn(q.p,u,a)),t=unit(turn(q.t,u,a));
 return {p,t,n:unit(cross(p,t))}
}
function offsetAt(q,k,d){
 return k?V(mul(q.p,cos(k*d)),q.n,sin(k*d)):V(q.p,q.n,d)
}
function worldStart(k){
 s.k=k;s.q=origin(k);s.trail=[];s.dist=0;s.yaw=0;
 s.l=s.r=0;s.trail.push({...toFrame(s.q,k),d:0});s.mark=null;
}
function step(l,r){
 const k=s.k;
 s.q=wheelStep(s.q,l,r,k);
 s.yaw+=k?k*(r-l)/(2*sin(k*w)):(r-l)/(2*w);
 s.dist+=(l+r)/2/cos(k*w);s.l+=l;s.r+=r;
 let f=toFrame(s.q,k);
 s.trail.push({...f,d:s.dist});
 if(s.trail.length>1350)s.trail.shift()
}
function roll(dt){
 const l=dt*speeds[0]/100,r=dt*speeds[1]/100;
 if(!l&&!r)return;
 if(ch===1){
  let h=s.history,last=h[h.length-1];
  if(last&&last.dt<.042&&abs(last.a-speeds[0])+abs(last.b-speeds[1])<1.5){
   const n=last.dt+dt;last.a=(last.a*last.dt+speeds[0]*dt)/n;last.b=(last.b*last.dt+speeds[1]*dt)/n;last.dt=n
  }
  else h.push({a:speeds[0],b:speeds[1],dt});
  if(h.length>2500)h.shift();
 }
 step(l,r);
 if(ch===2||ch===3)score();
}
function reshape(k){
 if(k===s.k)return;
 worldStart(k);
 for(const h of s.history)step(h.dt*h.a/100,h.dt*h.b/100);
}
function markFix(){
 if(s.fromLatitude){
   const h=cross([0,1,0],s.q.p);
   if(norm(h)>.015)s.yaw=atan2(dot(cross(unit(h),s.q.t),s.q.p),dot(unit(h),s.q.t))
 }
 s.mark={...toFrame(s.q,s.k),l:s.l,r:s.r,d:s.dist};
 s.flat=false;
 if(ch===3){s.fromLatitude=false;gates(false)}
}
function gates(latitude){
 s.gates=[];s.pass=0;s.loop=0;s.flash=0;
 const z=latitude?origin(1):s.q;
 s.anchor=z;
 for(let j=1;j<=10;j++){
   const axis=latitude?[0,1,0]:z.n,rotate=v=>turn(v,axis,j*TAU/10);
   s.gates.push({p:rotate(z.p),t:rotate(z.t),n:rotate(z.n),hit:false});
 }
 s.lastSide=s.gates.map(g=>dot(s.q.p,g.t))
}
function score(){
 if(!s.gates)return;
 s.gates.forEach((g,i)=>{
  let d=dot(s.q.p,g.t);
  if(s.lastSide[i]<0&&d>=0&&dot(s.q.p,g.p)>cos(.155)&&!g.hit){
    g.hit=true;s.pass++;s.flash=.52;s.lastGate=g;
    if(s.pass===10){s.loop++;s.pass=0;s.gates.forEach(a=>a.hit=false)}
  }
  s.lastSide[i]=d
 })
}
// A moving orthonormal projection frame. It never feeds back into the drive model.
function camera(){
 const k=s.k,q=toFrame(s.q,k),S=ch===1?211:ch===0?308:205;
 if(!k){
  const tilt=ch===0?.68:0;
  const basis=v=>[v[0],-cos(tilt)*v[1]-sin(tilt)*v[2],-sin(tilt)*v[1]+cos(tilt)*v[2]];
  return Object.assign(v=>[(ch===1?300:275)+S*(v[0]-q.p[0]),(ch===1?222:236)-S*cos(tilt)*(v[1]-q.p[1]),1],{basis,S})
 }
 const align=ch===3&&s.mark?smooth(s.look):0;
 let u=turn(q.t,q.p,-atan2(sin(s.yaw),cos(s.yaw))*(1-align));
 if(ch===2||s.fromLatitude){
  const h=cross([0,1,0],q.p);
  if(norm(h)>.015){u=unit(h)}
 }
 let theta=ch===2?0:smooth(s.tilt??1);
 let a=theta*mix(.34*k*k,.26,align),b=-theta*.38*k*k*(1-align);
 let left=V(mul(u,cos(a)),q.p,sin(a)),up0=cross(q.p,u);
 let z=cross(left,up0),up=V(mul(up0,cos(b)),z,sin(b));
 z=cross(left,up);
 const cx=300,cy=222;
 return Object.assign(p=>[cx+S*dot(left,p)/k,cy-S*dot(up,p)/k,dot(z,p)],{S,basis:v=>[dot(left,v),-dot(up,v),dot(z,v)]})
}
function stroke(points,color,width=1,alpha=1,dashes=[]){
 if(!points.length)return;
 let c=ctx;c.strokeStyle=color;c.globalAlpha=alpha;c.lineWidth=width;c.setLineDash(dashes);
 c.beginPath();c.moveTo(points[0][0],points[0][1]);
 for(let i=1;i<points.length;i++)c.lineTo(points[i][0],points[i][1]);
 c.stroke()
}
function polygon(ps,color,alpha=1){
 const c=ctx;c.fillStyle=color;c.globalAlpha=alpha;c.beginPath();ps.forEach(([x,y])=>c.lineTo(x,y));c.closePath();c.fill()
}
function words(x,y,v,color=M,align='left',size=18){
 if(seated)return;
 const c=ctx;c.textAlign=align;c.fillStyle=color;c.globalAlpha=1;c.font=size+'px "Hiragino Kaku Gothic ProN","Noto Sans CJK JP",sans-serif';
 if(ch===5||ch===2||ch===3){
  c.save();c.strokeStyle=ch===5&&(terrainKey===5||terrainKey===9)?nightEdge:trackEdge;c.lineWidth=3.2;c.lineJoin='round';c.globalAlpha=.93;c.strokeText(v,x,y);c.restore()
 }
 c.fillText(v,x,y)
}
function segments(points,back,col,width,opacity,dash=[]){
 let row=[];
 for(const p of points){
  if((p[2]<0)===back)row.push(p);
  else if(row.length){row.push(p);stroke(row,col,width,opacity,dash);row=[]}
 }
 if(row.length>1)stroke(row,col,width,opacity,dash)
}
function surface(proj){
 const c=ctx,k=s.k;
 if(!k){
  const wash=c.createRadialGradient(150,36,10,300,222,max(fieldWidth*.72,420));
  wash.addColorStop(0,glaze[5]);wash.addColorStop(.72,glaze[4]);wash.addColorStop(1,glaze[3]);
  c.fillStyle=wash;c.globalAlpha=1;c.fillRect(-overscan-fieldWidth,-444,3*fieldWidth,1332);
  const step=ch===1?.28:.29,base=toFrame(s.q,0).p,zoom=proj.S,sy=zoom*(ch===1?1:cos(.68)),ox=ch===1?300:275,oy=ch===1?222:236;
  let dx=base[0]%step,dy=base[1]%step;
  const reach=max(7,Math.ceil(fieldWidth/(2*step*zoom))+3);for(let i=-reach;i<=reach;i++){
   let x=ox+zoom*(i*step-dx),y=oy+sy*(i*step+dy);
   stroke([[x,0],[x,444]],I,.95,.115);stroke([[-overscan-2,y],[602+overscan,y]],I,.95,.115);
   for(let j=-5;j<=5;j++){let z=oy+sy*(j*step+dy);stroke([[x-2,z],[x+2,z]],I,1.2,.31)}
  }
  return
 }
 const r=(ch===1?211:205)/k;
 const g=c.createRadialGradient(300-r*.42,222-r*.53,0,300,222,r*1.02);
 for(const [offset,k] of ballStops)g.addColorStop(offset,glaze[k]);
 c.beginPath();c.arc(300,222,r,0,TAU);c.fillStyle=g;c.globalAlpha=1;c.fill();c.setLineDash([]);c.lineWidth=1.2;c.strokeStyle=glaze[1];c.stroke();
 c.save();c.clip();
 // Constant spacing in angular units, with denser subdivision as the radius grows.
 let num=10,n=2*num;
 if(k<.55){
  const frame=toFrame(s.q,k);
  let basePhi=asin(clamp(frame.p[1],-1,1)),baseLon=atan2(frame.p[0],frame.p[2]);
  const interval=.28*k;
  const grid=max(1,Math.floor(PI/interval)),div=PI/grid;
  const reach=Math.ceil(fieldWidth/110)+5;for(let j=-reach;j<=reach;j++){
    const ordinate=(round(basePhi/div)+j)*div,meridian=(round(baseLon/div)+j)*div;
    if(abs(ordinate)<PI/2)segments(samples(55,t=>{
      const lon=baseLon+(t-.5)*min(TAU,max(5,fieldWidth/175)*k/max(.1,cos(ordinate)));
      return proj([sin(lon)*cos(ordinate),sin(ordinate),cos(lon)*cos(ordinate)])
    }),false,I,1,.14);
    segments(samples(50,t=>{
      let lat=basePhi+(t-.5)*k*5;
      return proj([sin(meridian)*cos(lat),sin(lat),cos(meridian)*cos(lat)])
    }),false,I,1,.14)
  }
 }else{
  let count=100;
  for(let i=0;i<n;i++){
   const u=i*PI/n,m=u-PI/2;
   if(i){
    let lat=samples(count,t=>{let a=t*TAU;return proj([cos(m)*sin(a),sin(m),cos(m)*cos(a)])});
    segments(lat,false,I,i===num?1.6:.92,i===num?.26:.145)
   }
   let lon=samples(count,t=>{let a=t*TAU;return proj([sin(u)*sin(a),cos(a),cos(u)*sin(a)])});
   segments(lon,false,I,.9,.125)
  }
 }
 c.restore()
}
function tracks(proj){
 let c=ctx,k=s.k,l=[],r=[],mid=[],before=-Infinity,limit=ch===0?5.8:8.9;
 for(const q of s.trail){
  if(s.dist-q.d>limit)continue;
  if(q.d-before<.012&&q!==s.trail[s.trail.length-1])continue;
  before=q.d;
  let a=proj(offsetAt(q,k,w)),b=proj(offsetAt(q,k,-w)),m=proj(q.p);
  l.push(a);r.push(b);mid.push(m);
 }
 for(const back of [true,false]){
  let alpha=back?.37:1,prior=-1;
  for(let i=1;i<mid.length;i++){
   if((mid[i][2]<0)!==back)continue;
   if(!back)polygon([l[i-1],l[i],r[i],r[i-1]],'#31615f',.075);
   if(prior<0||hypot(mid[i][0]-mid[prior][0],mid[i][1]-mid[prior][1])>14){
     stroke([l[i],r[i]],I,1,.32*alpha);prior=i
   }
  }
  if(!back){segments(l,false,trackEdge,5,.85);segments(r,false,trackEdge,5,.85)}
  segments(l,back,A,back?1.5:3,alpha);segments(r,back,B,back?1.5:3,alpha);segments(mid,back,I,1.25,.68*alpha,back?[4,6]:[])
 }
 if(s.mark){
  let q=s.mark,a=proj(offsetAt(q,k,.128)),b=proj(offsetAt(q,k,-.128));
  stroke([a,b],G,4,a[2]>0?1:.38)
 }
}
function doorways(proj){
 if(!s.gates)return;
 const line=samples(160,t=>{
   let p=(ch===2||s.fromLatitude)?turn(s.anchor.p,[0,1,0],TAU*t):turn(s.anchor.p,s.anchor.n,TAU*t);
   return proj(p)
 });
 segments(line,true,G,1,.21,[4,8]);segments(line,false,G,1.7,.65,[5,7]);
 for(let d of s.gates){
   let p=proj(d.p),back=p[2]<0;
   let color=d.hit?A:'#ad6a10',op=back?.18:1;
   if(s.flash>0&&d===s.lastGate&&!back){
    stroke([proj(offsetAt(d,1,-.15)),proj(offsetAt(d,1,.15))],A,3,.9*s.flash/.52);
  }
  for(let side of [-1,1]){
    const v=offsetAt(d,1,.155*side),foot=proj(v),tip=proj(mul(v,1.084)),wing=proj(V(mul(v,1.056),d.t,-.059));
    stroke([foot,tip],color,2,op);
    polygon([tip,wing,proj(mul(v,1.033))],color,op);
    const footAt=(f,w)=>proj(V(offsetAt(d,1,w*side),d.t,f));
    polygon([footAt(-.063,.18),footAt(.002,.13),footAt(.035,.13),footAt(-.015,.18)],color,op);
    stroke([footAt(-.058,.174),footAt(.058,.174)],color,2.7,op)
   }
 }
}
function vehicle(proj){
 const q=toFrame(s.q,s.k),axis=proj.basis;
 racer({p:proj(q.p),T:axis(q.t),L:axis(q.n),N:axis(s.k?q.p:[0,0,1]),
 g:proj.S*w,feet:[w,-w].map(d=>proj(offsetAt(q,s.k,d))),dist:[s.l,s.r],link:speeds[0]===speeds[1]})
}
function renderLand(){
 const c=paper();c.lineCap='round';c.lineJoin='round';
 const proj=camera();
 const m=1+smooth(s.close)*(ch===0?1.38:2),p=proj(toFrame(s.q,s.k).p);
 c.save();c.translate(mix(p[0],300,s.close),mix(p[1],234,s.close));c.scale(m,m);c.translate(-p[0],-p[1]);
 surface(proj);doorways(proj);tracks(proj);vehicle(proj);c.restore();
 if(s.gates){
   words(10-overscan,30,'通過',M,'left',19);
   words(10-overscan,61,String(s.loop*10+s.pass),s.flash>0?G:I,'left',27);
   words(590+overscan,30,(ch===2||s.fromLatitude)?'緯線':'大円',G,'right',18);
   if(s.loop)words(588+overscan,425,s.loop+' 周分',A,'right',17);
 }
 if(ch===1)words(10-overscan,31,s.k?'半径 '+round(100/s.k)+' m':'平面');
 if(ch===0)words(14-overscan,32,'平面');
 if(s.mark&&ch===3&&s.look>.98)words(10-overscan,422,'赤道から見る',M,'left',16)
}
const capture=(e,ev)=>{try{e.setPointerCapture(ev.pointerId)}catch{}};
let prev=0,viewDrag=null;
const tickColor=[A,B];
// 運転の状態。v は車の中心の速さ (m/s)、x はハンドルの切れ角で -1(左) から 1(右)。
// 左右の輪の速さ speeds は、いつもこの二つから gear() で決める。
const TOP=60,FULL_TURN=120,BITE=.6,SOFT=1.6;
const helm={v:START_SPEED,gas:START_SPEED/TOP,x:0,shown:0,auto:false,grab:null,key:0,gasKey:0};
const bendOf=x=>BITE*Math.sign(x)*Math.pow(abs(x),SOFT);
const angleOf=c=>Math.sign(c)*Math.pow(abs(c)/BITE,1/SOFT);
function gear(){
 const c=locked?0:bendOf(helm.x);
 speeds=[helm.v*(1+c),helm.v*(1-c)]
}
// 作品側がハンドルを置く。auto の間は、手を触れるまでその角度を保つ。
function steer(c,auto=c!==0){helm.x=angleOf(c);helm.auto=auto;helm.key=0;gear()}
// すぐにこの速さで走る。アクセルもその深さに置く。
function go(v=32){helm.v=v;helm.gas=v/TOP;gear()}
function letGo(){
 helm.grab=null;helm.key=helm.gasKey=0;$('pedal')?.classList.remove('down');$('helm')?.classList.remove('held')
}
function takeOver(){
 s.example=null;
 helm.auto=false;play=true;dirty=true
}
// アクセルは踏んだ深さで止まり、その速さで走り続ける。
function throttle(gas){
 gas=clamp(gas);if(gas<.03)gas=0;
 if(s.atEdge&&gas)toggle();
 if(ch===4&&s.t>=1&&gas)s.t=0;
 if(s.example!=null){s.example=null;steer(0)}
 helm.gas=gas;if(gas)play=true;
 dirty=true
}
function driveTick(dt){
 const {v,x,shown}=helm;
 if(helm.gasKey)throttle(helm.gas+helm.gasKey*dt*.7);
 if(play){
  const goal=helm.gas*TOP;
  helm.v=abs(goal-v)<.08?goal:mix(v,goal,1-exp(-dt*2.4))
 }
 if(locked){helm.x=0;helm.auto=false}
 else if(helm.key)helm.x=clamp(x+helm.key*dt*1.5,-1,1);
 else if(!helm.grab&&!helm.auto&&x){helm.x=x*exp(-dt*8);if(abs(helm.x)<.012)helm.x=0}
 helm.shown=helm.grab||reduce?helm.x:abs(helm.x-shown)<.002?helm.x:mix(shown,helm.x,1-exp(-dt*16));
 if(helm.v!==v||helm.x!==x||helm.shown!==shown){gear();dirty=true}
 freeWheel()
}
function driveKey(e,down){
 const on=e.target===document.body||e.target===land||$('deck').contains(e.target);
 const k=e.key.length===1?e.key.toLowerCase():e.key,way=k==='ArrowLeft'||k==='a'?-1:k==='ArrowRight'||k==='d'?1:0,gas=k==='ArrowUp'||k==='w'?1:k==='ArrowDown'||k==='s'?-1:0;
 if(!way&&!gas||down&&(!on||e.shiftKey||e.ctrlKey||e.metaKey||e.altKey||!$('helm')))return false;
 if(gas){if(down)helm.gasKey=gas;else if(helm.gasKey===gas)helm.gasKey=0}
 else if(!down){if(helm.key===way)helm.key=0}
 else if(locked)refuse();
 else{takeOver();helm.key=way}
 if(down)e.preventDefault();
 return down
}
function refuse(){
 const h=$('helmBox');h.classList.remove('no');void h.offsetWidth;h.classList.add('no')
}
const arcPath=(r,a,b)=>{
 const p=t=>F(100+r*sin(rad(t)))+' '+F(100-r*cos(rad(t)));
 return abs(a-b)<.5?'':'M'+p(a)+'A'+r+' '+r+' 0 '+(abs(b-a)>180?1:0)+' '+(b>a?1:0)+' '+p(b)
};
// 計器の色。暗い盤の上では、走行画面の夜の轍と同じ明るい二色を使う。
const lampL='#6fe0cf',lampR='#ff8d66',lampG='#f0bd55';
const dialAt=v=>-128+256*min(100,v)/100;
// 金属の反射は固定の塗りで描く。操舵中はリム全体の変換だけを更新する。
function fittings(id){
 return `<defs>
 <linearGradient id="${id}Metal" x1="0%" y1="0%" x2="86%" y2="100%">
  <stop stop-color="#83532a"/><stop offset=".16" stop-color="#ffe9b0"/><stop offset=".37" stop-color="#d9a75a"/><stop offset=".54" stop-color="#996129"/><stop offset=".76" stop-color="#f2ca80"/><stop offset=".88" stop-color="#ffe6ac"/><stop offset="1" stop-color="#9f6e37"/>
 </linearGradient>
 <radialGradient id="${id}Face" cx=".35" cy=".16" r=".86">
  <stop stop-color="#285058"/><stop offset=".46" stop-color="#102e35"/><stop offset="1" stop-color="#061720"/>
 </radialGradient>
 <linearGradient id="${id}Ivory" x1="0" y1="0" x2=".25" y2="1">
  <stop stop-color="#fff8e6"/><stop offset=".48" stop-color="#efdfbe"/><stop offset=".9" stop-color="#c8a777"/><stop offset="1" stop-color="#fff2cf"/>
 </linearGradient></defs>`
}
function dashboard(){
 const scale=samples(24,(_,i)=>i*10-120).map(a=>'<path d="M100 2V'+(a%30?6:11)+'" transform="rotate('+a+' 100 100)"/>').join('');
 const spoke=series(3,i=>`<g transform="rotate(${i*120} 100 100)">
  <path class="spoke" d="M90 117L110 117 113 169Q100 174 87 169Z"/>
  <path d="M97 127H103L105 158Q100 161 95 158Z" fill="#12333b" stroke="#ffedbd" stroke-width="1.2"/>
 </g>`);
 const grip=series(3,i=>`<g transform="rotate(${i*120} 100 100)"><path d="M91 165Q100 167 109 165L111 183Q100 185 89 183Z" fill="url(#helmMetal)" stroke="#6f4a27"/><circle cx="100" cy="175" r="3.6" fill="#173339" stroke="#ffedbd"/></g>`);
 const ticks=samples(40,(_,i)=>'<path stroke-width="'+(i%8?i%2?1.2:1.9:3.2)+'" d="M100 15v'+(i%8?i%2?4:8:12)+'" transform="rotate('+F(dialAt(i*2.5))+' 100 100)"/>').join('');
 const marks=[20,40,60,80].map(v=>{const a=rad(dialAt(v));return txt(100+60*sin(a),106-60*cos(a),v*(ch===5&&terrainKey===WILD?PACE:1),19.5,'#f4e2b9')}).join('');
 const drum=i=>'<span class="odo" style="--tone:'+(i?lampR:lampL)+'">'+(i?'右':'左')+'<span class="drums" id="odo'+i+'">'+'<i><b>0<br>1<br>2<br>3<br>4<br>5<br>6<br>7<br>8<br>9<br>0</b></i>'.repeat(4)+'</span></span>';
 $('deck').innerHTML='<div id="dash">'+
 '<div id="helmBox"><svg id="helm" role="slider" tabindex="0" aria-label="ハンドル" aria-valuemin="-100" aria-valuemax="100" viewBox="0 0 200 200">'+fittings('helm')+'<g class="scale">'+scale+'</g><path id="bite"/>'+
 '<g id="rim"><circle cx="100" cy="100" r="96" fill="transparent"/>'+spoke+
 '<circle fill="none" stroke="url(#helmMetal)" stroke-width="21" cx="100" cy="100" r="74"/><circle class="ring" cx="100" cy="100" r="74"/><circle class="shine" cx="100" cy="100" r="79"/>'+grip+'<path fill="url(#helmMetal)" d="M93 16h14v20H93Z"/><path fill="#10313b" d="M96 17h8l-4 15Z"/></g></svg>'+
 '<span id="hub" aria-hidden="true"><svg viewBox="0 0 40 40"><path class="wheels" d="M8 11v18M32 11v18"/><path class="open" d="M8 20h24"/></svg></span></div>'+
 '<div id="cluster"><svg id="dial" viewBox="-9 0 218 200.56" role="img" aria-label="左右の車輪の速さを示す二本の針">'+fittings('dial')+
 '<circle cx="100" cy="100" r="99" fill="url(#dialMetal)" stroke="#654524" stroke-width="1.5"/><circle cx="100" cy="100" r="93" fill="url(#dialFace)" stroke="#4d341d" stroke-width="2"/><circle cx="100" cy="100" r="89" fill="none" stroke="#dbc089" stroke-width="1.1"/><path d="M58 129H142" stroke="#d6ae69" opacity=".7"/><g class="ticks">'+ticks+'</g>'+
 '<path id="wedge"/><path id="needle0" class="needle" fill="'+lampL+'"/><path id="needle1" class="needle" fill="'+lampR+'"/><path id="needleG" class="needle" fill="'+lampG+'"/><g stroke="#102932" stroke-width="3.5" paint-order="stroke" stroke-linejoin="round">'+marks+'</g><circle cx="100" cy="100" r="10" fill="url(#dialMetal)" stroke="#624322"/><circle cx="100" cy="100" r="4.5" fill="#143239" stroke="#ffedc2"/>'+
 '<text id="v0" x="74" y="154" fill="'+lampL+'"></text><text id="v1" x="126" y="154" fill="'+lampR+'"></text>'+txt(100,176,'m/s',14,'#e6ce9e')+'</svg>'+
 '<div id="odos" aria-hidden="true">'+drum(0)+drum(1)+'</div></div>'+
 '<div id="gas"><svg id="pedal" role="slider" tabindex="0" aria-orientation="vertical" aria-label="アクセル" aria-valuemin="0" aria-valuemax="'+TOP+'" viewBox="0 0 84 160">'+fittings('pedal')+'<rect x="3" y="2" width="78" height="156" rx="19" fill="url(#pedalMetal)"/><rect x="7" y="6" width="70" height="148" rx="15" fill="url(#pedalFace)" stroke="#432e19" stroke-width="2"/><path stroke="#030e15" stroke-width="9" d="M42 16V144"/><path stroke="#dbb36f" stroke-width="2" d="'+samples(12,(_,j)=>'M63 '+(20+j*10)+'h'+(j%3?5:8)).join('')+'"/><path id="depth"/><g id="plate"></g></svg></div></div>';
 const el=$('helm'),pedal=$('pedal'),both=ch>=4;
 const angle=e=>{const b=el.getBoundingClientRect();return deg(atan2(e.clientX-b.left-b.width/2,b.top+b.height/2-e.clientY))};
 el.onpointerdown=e=>{
  if(helm.grab||e.button)return;
  if(locked){refuse();return}
  capture(el,e);takeOver();helm.grab={id:e.pointerId,a:angle(e),turn:helm.x*FULL_TURN};el.classList.add('held')
 };
 el.onpointermove=e=>{
  const g=helm.grab;if(!g||g.id!==e.pointerId)return;
  const a=angle(e),d=((a-g.a+540)%360)-180;g.a=a;
  // 端を越えて回した分は溜めない。逆に回せばすぐ戻る。
  g.turn=clamp(g.turn+d,-FULL_TURN,FULL_TURN);
  helm.x=abs(g.turn)<3.5?0:g.turn/FULL_TURN;gear();dirty=true
 };
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{
  if(helm.grab?.id===e.pointerId){helm.grab=null;el.classList.remove('held');dirty=true}
 };
 // 踏み板をつかんで上へ押し込む。板の外に触れるとその深さへ、板を軽く叩くと一段深く。
 let foot=null;
 const depthAt=e=>{const b=pedal.getBoundingClientRect(),k=160/b.height;return clamp((122-(e.clientY-b.top)*k)/84)};
 pedal.onpointerdown=e=>{
  if(foot||e.button)return;
  capture(pedal,e);const d=depthAt(e),on=abs(d-helm.gas)<.36;
  foot={id:e.pointerId,y:e.clientY,from:on?helm.gas-d:0,on,moved:false};pedal.classList.add('down');
  if(!on)throttle(d)
 };
 pedal.onpointermove=e=>{
  if(foot?.id!==e.pointerId)return;
  if(abs(e.clientY-foot.y)>4)foot.moved=true;
  if(foot.moved)throttle(depthAt(e)+foot.from)
 };
 pedal.onpointerup=pedal.onpointercancel=pedal.onlostpointercapture=e=>{
  if(foot?.id!==e.pointerId)return;
  if(e.type==='pointerup'&&foot.on&&!foot.moved)throttle(helm.gas+.15);
  foot=null;pedal.classList.remove('down')
 };
 pedal.oncontextmenu=el.oncontextmenu=e=>e.preventDefault()
}
// 手を離すと左右の速さがそろう。そろった瞬間の向きを覚え、その先の大円に門を並べる。
function freeWheel(){
 if(ch!==3)return;
 const free=!helm.x&&!helm.grab&&!helm.key&&!helm.auto;
 if(free&&!s.mark){markFix();announce('左右の車輪の速さがそろいました。');dirty=true}
 else if(!free&&s.mark){s.mark=null;s.flat=false;s.look=0;dirty=true}
}
function dashboardDraw(){
 dashBeat++;
 const turnBy=helm.shown*FULL_TURN,el=$('helm'),fixed=ch===4||!!s.double,[l,r]=speeds,even=l===r;
 $('rim').setAttribute('transform','rotate('+F(turnBy)+' 100 100)');
 // 弧の色は、速く回っている外側の車輪の色。
 $('bite').setAttribute('d',arcPath(91,0,turnBy));$('bite').setAttribute('stroke',turnBy>0?lampL:lampR);
 // 二つの輪の速さを一つの文字盤で読む。針の開きが旋回、重なりが直進。
 const needle=(a,w,n)=>{const u=rad(a),x=sin(u),y=-cos(u),q=(d,k)=>F(100+x*d-y*k)+' '+F(100+y*d+x*k);return 'M'+q(-13,-w)+'L'+q(n,-.9)+'L'+q(n,.9)+'L'+q(-13,w)+'Z'};
 const a=dialAt(l),b=dialAt(r);
 $('needle0').setAttribute('d',even?'':needle(a,4,80));$('needle1').setAttribute('d',even?'':needle(b,4,80));
 $('needleG').setAttribute('d',even?needle(a,4.6,80):'');
 const arc=even?'':arcPath(72,a,b);
 $('wedge').setAttribute('d',arc?arc+'L100 100Z':'');$('wedge').setAttribute('fill',l>r?lampL:lampR);
 for(const i of [0,1]){
  const drum=$('odo'+i).parentElement;
  drum.classList.toggle('faster',speeds[i]>speeds[1-i]);
  drum.classList.toggle('aligned',speeds[i]===speeds[1-i]&&speeds[i]>0);
  set('v'+i,String(round(speeds[i]*(ch===5&&terrainKey===WILD?PACE:1))));
  if(play&&dashBeat%2)continue;
  const meters=100*(ch===4?PI*s.t:(i?s.r:s.l)||0),m=play?meters:round(meters),cells=$('odo'+i).children;
  // 下の桁が 9 から 0 へ回る間だけ、上の桁も一緒に回る。
  let turn=max(0,m)%10,rest=Math.floor(max(0,m)/10),carry=max(0,turn-9);
  for(let k=3;k>=0;k--){
   cells[k].firstChild.style.transform='translateY('+F(-turn*100/11)+'%)';
   const digit=rest%10;rest=Math.floor(rest/10);turn=digit+carry;carry=digit===9?carry:0
  }
 }
 const y=122-84*helm.gas;
 const token=[round(helm.x*100),locked,helm.gas,fixed].join();
 if(el.dataset.token===token)return;
 el.dataset.token=token;
 // ハンドル操作でペダルを作り直さない。
 if($('pedal').dataset.gas!==String(helm.gas)){
  const plate=$('plate');
  if(!plate.firstChild)plate.innerHTML='<rect x="16" y="-26" width="52" height="52" rx="10"/><path fill="url(#pedalFace)" stroke="#fae2a2" d="M25-21H59Q63-21 63-17V17Q63 21 59 21H25Q21 21 21 17V-17Q21-21 25-21Z"/><path d="M29-12H55M29-4H55M29 4H55M29 12H55" stroke="#edce8d" stroke-width="3" stroke-linecap="round"/>';
  plate.setAttribute('transform','translate(0 '+F(y)+')');
  $('depth').setAttribute('d',helm.gas?'M12 141V'+F(141-122*helm.gas):'');
  $('pedal').dataset.gas=String(helm.gas);
  $('pedal').setAttribute('aria-valuenow',round(helm.gas*TOP));$('pedal').setAttribute('aria-valuetext',helm.gas?'毎秒 '+round(helm.gas*TOP*(ch===5&&terrainKey===WILD?PACE:1))+' メートル':'踏んでいない')
 }
 const n=round(helm.x*FULL_TURN);
 el.setAttribute('aria-valuenow',round(helm.x*100));el.setAttribute('aria-valuetext',n?(n>0?'右':'左')+'へ '+abs(n)+' 度':'まっすぐ');
 el.setAttribute('aria-disabled',String(locked));
}
function compare(){
 $('notes').insertAdjacentHTML('beforeend','<div id="inspect"><h2>同じ二点を結んでみる</h2><svg id="mapdemo" viewBox="0 0 600 398"></svg><div>左 <span id="lc"></span>　右 <span id="rc"></span></div><input aria-label="道を持ち上げる" type="range" id="lift" min="0" max="1000" value="0"><button type="button" class="example" id="snap">左右が一致する道</button></div>');
 const el=$('mapdemo');
 const show=b=>{
  const q=roadModel(b);el.innerHTML=compareArt({b,t:.24});set('lc',(q.left*100).toFixed(1)+' m');set('rc',(q.right*100).toFixed(1)+' m');
  $('lift').value=1000*b/GC
 };
 input('lift',v=>show(GC*v/1000));$('snap').onclick=()=>show(GC);show(0);
 let down=false;
 const move=e=>{
  if(!down)return;
  let h=el.getBoundingClientRect(),y=(311-(e.clientY-h.top)*398/h.height)/264;
  let lo=0,hi=GC;
  for(let i=0;i<20;i++){let b=(hi+lo)/2;if(roadModel(b).frame(.5)[1]<y)lo=b;else hi=b}
  show(lo>.955*GC?GC:lo)
 };
 el.onpointerdown=e=>{capture(el,e);down=true;move(e)};el.onpointermove=move;el.onpointerup=el.onpointercancel=()=>down=false
}
function begin(i,reset=false){
 layoutDirty=true;$('zoom').hidden=i!==5;
 const previous=ch,old=s;ch=i;viewDrag=null;letGo();play=!reduce;
 // 膜宇宙の解説と画面の設定は、ほかの場面に持ち越さない。
 land.closest('main').dataset.land='';cosmoNotes(false);
 if(i<4)locked=false;
 // 緯線の門と同じ曲がり具合。左右 30 と 34 m/s の比にあたる。
 if(reset||i===0&&previous===5)steer(i===2||i===3?-1/16:i===0?1/16:0);
 else if(!helm.auto)steer(0);
 go(reset||helm.v<8?32:helm.v);
 if(i===2){locked=false;steer(0)}
 const continuing=i===3&&previous===2&&!reset;
 if(i===3&&previous!==3&&previous<4&&!continuing){locked=false;if(!helm.auto)steer(-1/16)}
 if(i>3)steer(0);
 gear();
 s={t:0,age:0,phase:0,flash:0,history:[],look:0,flat:false};
 s.close=+(i===0);s.detail=i===0;$('detail').hidden=i>=4;
 $('detail').onclick=()=>{s.detail=!s.detail;if(reduce)s.close=+s.detail;draw()};
 putHeading();land.closest('main').dataset.page=i;panel.innerHTML='';$('deck').innerHTML='';$('routes').innerHTML='';
 land.hidden=i===4;art.toggleAttribute('hidden',i!==4);art.style.touchAction='none';$('time').hidden=i!==4;
 land.style.touchAction='none';
 if(i===5)land.setAttribute('tabindex','0');else land.removeAttribute('tabindex');
 land.setAttribute('aria-label',i===5?'地面の上の二輪車。ドラッグか Shift と矢印キーで視点を回転':'車の走る地面と二本の轍');
 if(i<4){
  worldStart(i<2?0:1);
  dashboard();
  if(i===0){
   for(let j=0;j<95;j++)step(.015,.015);
   s.dist=s.l=s.r=0;s.trail.forEach(q=>q.d-=1.425);
   panel.innerHTML='<button class="example" id="example">ハンドルを右、左と同じだけ切る</button>';
   $('example').onclick=()=>{locked=false;worldStart(0);s.example=0;go();steer(0);play=true;dirty=true}
  }
  if(i===1){
   s.auto=!reduce;
   panel.innerHTML=control('bend','地面の丸み',0,100,0)+'<div class="row fine"><span>平面</span><span>球面</span></div>';
   input('bend',v=>{s.auto=false;reshape(v/100)});
   
  }
  if(i===2){
   gates(true);
   panel.innerHTML=pick('roads',['緯線に沿うハンドル','まっすぐ出発']);
   bindPick('roads',v=>{worldStart(1);s.look=0;s.flat=false;locked=false;gates(true);if(helm.v<8)go();steer(v?0:-1/16);play=true});
   compare()
  }
  if(i===3){
   if(continuing){
    Object.assign(s,{q:old.q,trail:old.trail,dist:old.dist,l:old.l,r:old.r,yaw:old.yaw,gates:old.gates,anchor:old.anchor,pass:old.pass,loop:old.loop,lastSide:old.lastSide,fromLatitude:true,tilt:0});
    const axis=cross([0,1,0],s.q.p);
    if(norm(axis)>.015)s.yaw=atan2(dot(cross(unit(axis),s.q.t),s.q.p),dot(unit(axis),s.q.t));
   }
   panel.innerHTML='<button type="button" id="align" class="example" hidden>道を赤道にして見る</button>'
  }
  if(i===3&&!helm.auto)freeWheel()
 }else if(i===4)pairInit();
 else rideInit();
 surfaceAtlas.ui();if(launched)syncPlace();if(!reset)window.scrollTo(0,0);
 draw()
}
// A route is specified by the angle of the initial tangent at the south pole.
let opening=78,terrainKey=0;
const radius=100;
function separation(t,degrees,flat=false){
 const m=sin(rad(degrees)/2);
 return 2*radius*(flat?PI*t*m:asin(clamp((t===1?0:sin(PI*t))*m)))
}
function pairInit(){
 locked=true;steer(0);dashboard();
 Object.assign(s,{angle:opening,flat:false,fan:false,reveal:0,phase:0,t:0,done:false});
 panel.innerHTML=pick('place',['球面','平面'])+
 '<div id="distance"><span>二台の間隔</span><strong id="gap"></strong><span id="trend"></span></div>'+
 '<svg id="history" viewBox="0 0 344 66" role="img" aria-label="出発から今までの二台の間隔"></svg>'+
 control('spread','出発方向の開き',15,180,s.angle)+
 '<button id="many" class="example">出発方向を増やす</button>';
 bindPick('place',i=>{if(s.flat!==!!i){play=false;s.compared=true;s.flat=!!i;s.fan=false;s.reveal=0}});
 input('spread',v=>{s.angle=opening=v});
 $('many').onclick=()=>{s.fan=!s.fan;if(reduce)s.reveal=+s.fan;draw()};
 $('time').setAttribute('aria-label','二台を同じだけ進める');
}
function pairPicture(){
 const t=s.t,z=PI*t,u=rad(s.angle)/2,fan=smooth(s.reveal);
 const R=168,cx=300,cy=222;
 const sp=(h,b)=>[cx+R*sin(h)*sin(b),cy+R*cos(h)];
 // Fixed longitudinal section. Gold joins the two centres by a shorter great-circle arc.
 const flatScale=min(316/(.05+cos(u)),256/sin(u));
 const flatP=(h,b)=>[300+flatScale*h/PI*sin(b),368-flatScale*h/PI*cos(b)];
 const view=s.flat?flatP:sp,begin=view(0,0),end=view(PI,0);
 let g='';
 if(!s.flat){
  g+=ballPaint+pt([cx,cy],R,'url(#porcelain)',1,'stroke="'+glaze[1]+'" stroke-width="1"');
  for(let j=-8;j<=8;j++){
   let a=j*PI/18;
   g+=path(samples(48,i=>sp(PI*i,a)),I,.92,.14);
   g+=line(cx-R*cos(a),cy+R*sin(a),cx+R*cos(a),cy+R*sin(a),I,j?1:1.3,j?.13:.27);
  }
  if(fan>0){
   g+='<g opacity="'+fan+'">';
   for(let j=-8;j<=8;j++){
    const a=j*PI/18;if(abs(abs(a)-u)<.05)continue;
    const p=sp(z,a);
    g+=path(samples(58,i=>sp(PI*i,a)),I,1.1,.41,'4 6');
    g+=path(samples(58,i=>sp(z*i,a)),I,1.45,.59);
    if(t>.04&&t<.96)g+=line(p[0]-3,p[1],p[0]+3,p[1],I,3,.8)
   }
   g+='</g>'
  }
 }else{
  const width=max(600,fieldWidth),extent=Math.ceil(width/86);
  g+='<defs><radialGradient id="flatWash" cx=".36" cy=".25" r=".82"><stop stop-color="'+glaze[5]+'"/><stop offset=".79" stop-color="'+glaze[4]+'"/><stop offset="1" stop-color="'+glaze[3]+'"/></radialGradient></defs>';
  g+=box(300-width/2,0,width,444,'url(#flatWash)');
  for(let i=-extent;i<=extent;i++)g+=line(300+i*43,0,300+i*43,444,I,1,.115);
  for(let j=0;j<11;j++)g+=line(300-width/2,22+41*j,300+width/2,22+41*j,I,1,.115);
 }
 const ends=[view(z,-u),view(z,u)],gap=separation(t,s.angle,s.flat);
 if(t>.015&&gap>2){
  if(s.flat)g+=line(...ends[0],...ends[1],G,2.1,.94,'stroke-dasharray="6 4"');
  else{
   const f=gap/200,c=hypot(cos(z),sin(z)*cos(u));
   const y=c<1e-9?0:cos(z)/c;
   g+=path(samples(60,h=>{const b=f*(2*h-1);return [cx+R*sin(b),cy+R*y*cos(b)]}),G,2.3,.93,'6 4')
  }
 }
 for(let i of [0,1]){
   const b=i?u:-u,color=i?B:A;
   const row=samples(106,h=>view(z*h,b));
   g+=path(row,trackEdge,6.3,.86)+path(row,color,3.7,.99);
   for(let j=1;j<20&&j/20<t;j++){
    let h=j*PI/20,a=view(h,b),v=unit(V(view(h+.002,b),a,-1)),n=[-v[1],v[0]];
    g+=line(...V(a,n,-4.6),...V(a,n,4.6),color,1.45,.8)
   }
 }
 const near=!s.flat&&t===1;
 g+=pt(begin,3,I);
 const overlap=abs(ends[1][0]-ends[0][0])<66;
 if(overlap)g+='<defs><clipPath id="car0"><rect width="300" height="444"/></clipPath><clipPath id="car1"><rect x="300" width="300" height="444"/></clipPath></defs>';
 for(let i of [0,1]){
   const b=i?u:-u,color=i?B:A,p=ends[i];
   const N=s.flat?[0,0,1]:[sin(z)*sin(b),cos(z),sin(z)*cos(b)];
   const T=s.flat?[sin(b),-cos(b),0]:[cos(z)*sin(b),-sin(z),cos(z)*cos(b)];
   const L=cross(T,N),d=s.flat?z:z*cos(WIDTH);
   const mark=racer({p,T,L,N,g:s.flat?14:R*WIDTH,team:color,dist:[d,d],svg:true});
   g+=overlap?'<g clip-path="url(#car'+i+')">'+mark+'</g>':mark;
   const tag=clamp(p[0]+(i?1:-1)*42,14,586);
   g+=txt(tag,p[1]+N[1]*12+6,i?'B':'A',20,color,'middle','stroke="'+trackEdge+'" stroke-width="3.1" stroke-linejoin="round" paint-order="stroke"')
 }
 if(s.flat)g+=txt(300,416,'出発',18,I);
 else g+=line(begin[0]+8,begin[1]+4,423,begin[1]+4,I,1,.42)+txt(433,begin[1]+10,'出発',18,I,'start');
 if(!s.flat){
   if(near){
    g+=pt(end,3,G);
    g+=line(354,end[1],420,end[1],G,1.5,.87)+txt(430,end[1]+7,'再会',22,G,'start')
   }else if(s.fan||s.done){
    g+=pt(end,4,G)+txt(425,end[1]+5,'反対側',18,G,'start')
   }
 }
 return g+txt(13,31,s.flat?'平面':'球面',20,I,'start')
}
function gapGraph(){
 const d=separation(s.t,s.angle,s.flat),h=s.compared||s.flat?separation(1,s.angle,true):separation(.5,s.angle);
 const curve=t=>[9+326*t,52-44*separation(t,s.angle,s.flat)/h];
 let q=curve(s.t),points=samples(120,x=>curve(x*s.t));
 let g=line(9,52,335,52,I,1,.25)+line(172,5,172,55,I,1,.32,'stroke-dasharray="3 4"');
 if(s.compared){
  g+=path(samples(100,x=>[9+326*x,52-44*separation(x,s.angle,!s.flat)/h]),M,1.5,.67,'3 4');
 }
 g+=path([[9,52],...points,[q[0],52]],'none',0,.11,'',G)+path(points,G,2.3)+line(q[0],q[1],q[0],52,G,1.45,.8)+pt(q,3.5,G);
 $('history').innerHTML=g;
 set('gap',d.toFixed(1)+' m');
 set('trend',s.t===0?'出発':s.flat?'離れる':s.t===1?'再会':abs(s.t-.5)<.018?'最大':s.t<.5?'離れる':'近づく');
}
function pairDisplay(){
 const t=s.t;
 art.innerHTML=pairPicture();gapGraph();
 select('place',+s.flat);
 $('time').value=round(1000*t);
 set('spreadOut',s.angle+'°');dashboardDraw();
 set('many',s.fan?'二台に戻す':'出発方向を増やす');
 $('many').hidden=s.flat;$('many').setAttribute('aria-pressed',String(s.fan));
 set('label','二台ともまっすぐ');set('badge','旋回なし');
 set('progress','各 '+(PI*t*100).toFixed(1)+' m');
 set('task',s.flat?'同じ角度で、同じだけ走った。':t===1?'二台とも、出発点の真裏に着いた。':t<.5?'二台はどこまで離れるだろう。':'どちらも一度も舵を切っていない。');
 set('feedback',s.flat?'平面では間隔が広がり続ける。グラフの点線は球面での間隔。':s.fan?'出発点を南極と呼べば、すべての道が経線になる。北極までの長さも同じ。':s.compared?'グラフの点線は平面、金の線は球面での間隔。時刻のバーで二台を動かそう。':t===1?'出発角を動かしてみよう。途中の道が変わっても、再会の場所は動かない。':t>=.5?'いちばん離れるのは赤道。そこを過ぎると、二台の間隔は縮み始める。':'金の線は地面に沿った最短距離。球を上下になぞって、二台を一緒に動かせる。');
 set('next','ほかの曲面へ　→')
}
function pairEdit(e){
 const p=local(e),u=rad(s.angle/2);
 if(s.flat){
   const L=min(316/(.05+cos(u)),256/sin(u));
   s.t=clamp((abs(p.x-300)*sin(u)+(368-p.y)*cos(u))/L);
 }else s.t=acos(clamp((p.y-222)/182,-1,1))/PI;
 play=false;draw()
}
// r(u,v), r_u, r_v, r_uu, r_uv. The heading is measured in the orthonormal frame
// e1 = unit(r_u), e2 = normal x e1. Parallel transport subtracts the spin of this frame.
// Local compact wells, tiled so a car can travel without encountering a chart edge.
// Entries are u,v, support radius, depth, apparent radius, altitude, visual type.
const bodies=[
 [0,.05,1.53,1.02,.214,.47,0],
 [-1.68,1.03,1.02,.28,.186,.36,1],
 [1.59,-.97,1.24,.60,.211,.39,2],
 [2.63,1.42,.86,.205,.12,.19,3],
 [-3.62,-1.24,1.1,.41,.159,.26,4],
 [-.99,-2.46,.73,.18,.092,.18,3],
 [3.88,-.32,.84,.26,.11,.24,1],
 [.69,2.48,.76,.18,.084,.15,4],
 [-3.44,1.87,1.18,.52,.15,.31,2],
 [3.15,-2.73,1.17,.62,.157,.24,0]
];
const periodX=9.6,periodY=6.6;
let gravityOn=true;
function cosmos(u,v,deriv){
 let z=0,x=0,y=0,xx=0,xy=0;
 if(gravityOn)for(const b of bodies){
  let a=u-b[0],d=v-b[1];
  a-=periodX*round(a/periodX);d-=periodY*round(d/periodY);
  const k=1/(b[2]*b[2]),q=1-(a*a+d*d)*k;
  if(q<=0)continue;
  const t=b[3]*q*q;
  z-=t*q*q;
  if(deriv){
   const m=8*k*t*q,n=-48*k*k*t;
   x+=a*m;y+=d*m;xx+=m+n*a*a;xy+=n*a*d
  }
 }
 const p=[u,v,z];return deriv?[p,[1,0,x],[0,1,y],[0,0,xx],[0,0,xy]]:p
}
// 光のにじみは、色ごとに一度だけ描いた絵を伸ばして使う。
const halos=new Map();
function glow(c,x,y,r,rgb,alpha){
 let e=halos.get(rgb);
 if(!e){
  e=document.createElement('canvas');e.width=e.height=128;const p=e.getContext('2d'),g=p.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'rgba('+rgb+',1)');g.addColorStop(.36,'rgba('+rgb+',.38)');g.addColorStop(1,'rgba('+rgb+',0)');p.fillStyle=g;p.fillRect(0,0,128,128);halos.set(rgb,e)
 }
 c.globalAlpha=clamp(alpha);c.drawImage(e,x-r,y-r,r*2,r*2);c.globalAlpha=1
}
let starsSeed=2167;
const randomStar=()=>((starsSeed=Math.imul(starsSeed,1664525)+1013904223>>>0)/4294967296);
const dust=Array.from({length:1850},()=>[randomStar(),randomStar(),randomStar(),randomStar()]);
function sky(c){
 c.save();c.setLineDash([]);
 const grad=c.createLinearGradient(0,0,0,444);
 grad.addColorStop(0,'#061621');grad.addColorStop(.61,'#102f39');grad.addColorStop(1,'#071b28');
 c.fillStyle=grad;c.fillRect(-overscan-1,0,fieldWidth+2,444);
 glow(c,300-fieldWidth*.3,103,385,'33,123,127',.32);
 glow(c,300+fieldWidth*.27,265,365,'37,75,98',.33);
 for(let i=0;i<min(dust.length,fieldWidth*1.25);i++){
  const [u,v,a,j]=dust[i],x=u*fieldWidth-overscan,y=v*444,r=.35+a*a*.79;
  c.fillStyle=j<.27?'#ffe8b8':'#dcf7ec';c.globalAlpha=.15+.7*a;
  c.fillRect(x,y,r,r);
  if(i%57===0){
   c.fillRect(x-1.9,y,4.6,.62);c.fillRect(x,y-1.9,.62,4.6)
  }
 }
 c.restore()
}
const halo=['255,163,94','94,211,205','255,143,54','123,216,227','255,138,101'];
function orb(c,x,y,r,kind,opacity,transit){
 c.save();c.translate(x,y);c.scale(r,r);c.setLineDash([]);c.globalAlpha=1;
 const light=halo[kind],clock=s.age;
 const ellipse=(rx,ry,color,lw,alpha,start=0,end=TAU)=>{
   c.beginPath();c.ellipse(0,0,rx,ry,0,start,end);c.strokeStyle=color;c.lineWidth=lw;c.globalAlpha=alpha*opacity;c.stroke()
 };
 // The disk blocks all ground ink. Only a faint vehicle silhouette can show through.
 const disk=(x,y,r,color,a=1)=>{c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.globalAlpha=a;c.fill()};
 const body=(x,y,r,color)=>{
  disk(x,y,r,color);
  if(transit){
   // Clip in the rotated orb frame, then return to screen coordinates for the wheels.
   c.save();c.clip();transit();c.restore()
  }
 };
 glow(c,0,0,kind===2?4.6:3.5,light,(kind===2?.96:.62)*opacity);
 if(kind===0){
   c.rotate(-.19);
   for(let i=0;i<12;i++){
    let f=i/11;ellipse(1.25+f*1.22,.27+.27*f,i<5?'#fff0b8':'#ff8140',.048,.94-.65*f,PI,TAU)
   }
   for(let i=0;i<11;i++)ellipse(1.04+.039*i,1.03+.037*i,i<3?'#fffdda':'#ff8b39',.058,.95-i*.085,PI+.12,TAU-.12);
   body(0,0,1.01,'#01020b');ellipse(1,1,'#ffe4ab',.032,.88);
   ellipse(1.11,1.11,'#ef7745',.038,.6,0,PI);
   for(let i=0;i<14;i++){
    const f=i/13,t=clock*(.4+f*.5)+i*3.21;
    ellipse(1.13+f*1.42,.18+.4*f,i<6?'#ffedbc':'#ff884d',.047,.97-.72*f,0,PI);
    const a=t%PI;
    ellipse(1.13+f*1.42,.18+.4*f,'#fff7e1',.033,.83,a,min(a+.47,PI))
   }
   ellipse(2.82,.64,'#ff9759',.022,.48,.1,TAU-.1)
 }else if(kind===2){
   for(let k=0;k<74;k++){
    const h=k*TAU/74+clock*.025,t=1.15+.28*sin(k*13.72+clock*.87);
    c.beginPath();c.moveTo(cos(h),sin(h));c.lineTo(t*cos(h),t*sin(h));c.strokeStyle='#ffb84a';c.globalAlpha=opacity*.51;c.lineWidth=.018;c.stroke()
   }
   const sun=c.createRadialGradient(-.22,-.19,0,0,0,1);
   sun.addColorStop(0,'#fffddd');sun.addColorStop(.76,'#ffe79c');sun.addColorStop(1,'#ff9b32');
   body(0,0,1,sun);ellipse(1,1,'#fff6b6',.053,.92);
   ellipse(1.17,1.17,'#ffc461',.022,.53,clock*.21,clock*.21+4.46);
   for(let i=0;i<36;i++){let a=i*2.39+clock*.08,d=.97*sqrt(i/36);disk(cos(a)*d,sin(a)*d,.023+.025*sin(a*7)**2,'#fca252',.4*opacity)}
 }else{
   c.rotate(kind===1?-.35:.29);
   if(kind===1)for(let k=0;k<7;k++)ellipse(1.47+k*.094,.39+k*.026,k<4?'#ebd4b4':'#a4e4ff',.058,.84-k*.045,PI,TAU);
   const pal=kind===1?['#c4f5e8','#4ea6ac','#153442']:kind===3?['#9deeda','#2cacac','#0e334d']:['#ffdab9','#c56d56','#663844'];
   const globe=c.createRadialGradient(-.47,-.51,.03,0,0,1.14);
   globe.addColorStop(0,pal[0]);globe.addColorStop(.56,pal[1]);globe.addColorStop(1,pal[2]);body(0,0,1,globe);
   c.save();c.clip();
   for(let i=0;i<9;i++){
    const t=i*.21-.88;
    c.beginPath();c.moveTo(-1,t);c.quadraticCurveTo(0,t+.44,1,t-.06);
    c.lineWidth=i===3?.13:.033;c.strokeStyle=i%3?'#dcf8ff':'#143342';c.globalAlpha=.3*opacity;c.stroke()
   }
   c.restore();ellipse(1,1,pal[0],.027,.85,2.8,5.98);
   if(kind===1)for(let k=0;k<7;k++)ellipse(1.47+k*.094,.39+k*.026,k<4?'#ebd4b4':'#a4e4ff',.058,.91-k*.043,0,PI);
   else body(1.48*cos(clock*.4),1.33*sin(clock*.4),.119,'#c9f0f6')
 }
 c.restore()
}
// A transparent fabric showing both sides of each well. Its vertices lie on the
// same analytic chart that supplies the orthonormal frame to the integrator.
// All grid points are integer multiples of 1/30. Memoize just one period.
const heightGrid=new Float32Array(288*198).fill(NaN);
function altitude(i,j){
 if(!gravityOn)return 0;
 const ix=((i%288+288)%288)+288*((j%198+198)%198);
 let h=heightGrid[ix];
 if(h!==h){h=cosmos(i/30,j/30,false)[2];heightGrid[ix]=h}
 return h
}
function spaceGround(proj,size,basis,center){
 const c=ctx;sky(c);c.save();c.setLineDash([]);
 const width=fieldWidth/size,height=444/size,top=basis([0,0,1]);
 const reach=min(11.3,Math.hypot(width,height/max(.31,abs(top[2])))*.56+1.45);
 const stars=[];
 for(const b of bodies){
  const [x,y,R,D,r,h,type]=b;
  for(let i=Math.ceil((center[0]-reach-x)/periodX);i<=Math.floor((center[0]+reach-x)/periodX);i++)
   for(let j=Math.ceil((center[1]-reach-y)/periodY);j<=Math.floor((center[1]+reach-y)/periodY);j++){
    const a=x+i*periodX,d=y+j*periodY,[X,Y,Z]=proj([a,d,h]);
    const radius=size*r;
    if(X< -overscan-radius*5||X>600+overscan+radius*5||Y< -radius*6||Y>444+radius*5)continue;
    const ground=proj(cosmos(a,d,false));
    glow(c,ground[0],ground[1],R*size*.94,halo[type],gravityOn?.24:.11);
    stars.push({a,d,R,h,type,X,Y,Z,radius,ground})
   }
 }
 const step=size<36?1:size<80?.4:size<225?.20:.1;
 const offset=[round(center[0]/step),round(center[1]/step)],count=Math.ceil(reach/step);
 const samplesPerStep=step>.5?2:3;
 const zero=proj([0,0,0]),xAxis=basis([1,0,0]),yAxis=basis([0,1,0]);
 const cells=round(step*30),sub=cells/samplesPerStep;
 const fade=c.createRadialGradient(300,222,30,300,222,max(fieldWidth*.61,308));
 fade.addColorStop(0,'#a5e4d6');fade.addColorStop(.58,'#6aabae');fade.addColorStop(1,'#295164');
 c.strokeStyle=fade;
 for(let k=0;k<2;k++){
  c.beginPath();
  for(let axis=0;axis<2;axis++){
   for(let i=-count;i<=count;i++){
    const m=offset[axis]+i;if(+(m%5===0)!==k)continue;
    const fixed=m*cells;
    const len=count*samplesPerStep;
    let drawing=false;
    for(let j=-len;j<=len;j++){
      const l=offset[1-axis]*cells+j*sub;
      const ii=axis?l:fixed,jj=axis?fixed:l;
      const u=zero[0]+size/30*(xAxis[0]*ii+yAxis[0]*jj),v=zero[1]+size/30*(xAxis[1]*ii+yAxis[1]*jj);
      if(u< -overscan-12-abs(top[0])*size*1.2||u>600+overscan+12+abs(top[0])*size*1.2||v< -size*1.2-14||v>458+size){drawing=false;continue}
      const h=altitude(ii,jj)*size,px=u+top[0]*h,py=v+top[1]*h;
      if(!drawing){c.moveTo(px,py);drawing=true}else c.lineTo(px,py)
    }
   }
  }
  c.globalAlpha=k?.54:.33;c.lineWidth=k?1.04:.78;c.stroke()
 }
 if(gravityOn)for(let b of stars){
  c.setLineDash([]);
  const {a,d,R,X,Y,type,ground}=b;
  for(let j=1;j<=8;j++){
   const rad=R*(.075+j*.08);
   c.beginPath();
   for(let i=0;i<=76;i++){
    const t=i*TAU/76,p=proj(cosmos(a+cos(t)*rad,d+sin(t)*rad,false));
    c.lineTo(p[0],p[1])
   }
   c.strokeStyle='rgb('+halo[type]+')';c.globalAlpha=.54-j*.051;c.lineWidth=.94;c.stroke()
  }
  stroke([[X,Y],ground],'#ffeccd',.95,.46,[1.8,4.5])
 }
 c.restore();
 return stars
}
// Reuse the ground pass projections, including the repeated copies at the edges.
function spaceBodies(c,stars,fleet){
 const view=c.getTransform();
 for(const {X,Y,radius,type} of stars.sort((a,b)=>a.Z-b.Z)){
  // Include the orbiting moons. Rings and the accretion disk paint over the car naturally.
  const reach=radius*(type>=3?1.61:1.02);
  const nearby=fleet.filter(({p,pose})=>pose&&hypot(p[0]-X,p[1]-Y)<reach+pose.g*3.5+3);
  const transit=nearby.length?()=>{
   c.setTransform(view);
   for(const car of nearby)throughBody(c,car,type)
  }:null;
  orb(c,X,Y,radius,type,1,transit)
 }
}
// Group the strokes before fading so crossings and solid panels have the same
// opacity. Reuse the terrain buffer; no full-frame copy or pixel readback.
function throughBody(c,{pose,split},type){
 const r=Math.ceil(pose.g*3.5+2),x=Math.floor(pose.p[0])-r,y=Math.floor(pose.p[1])-r;
 const d=2*r;
 brush.save();brush.setTransform(2,0,0,2,-2*x,-2*y);brush.clearRect(x,y,d,d);
 if(split)clipHalf(brush,split);
 racer({...pose,pen:brush});
 brush.globalCompositeOperation='source-in';brush.globalAlpha=1;
 brush.fillStyle=type===0?'#cff9ff':'#061e33';
 brush.fillRect(x,y,d,d);brush.restore();
 c.globalAlpha=type===0?.24:.27;
 c.drawImage(layer,0,0,d*2,d*2,x,y,d,d)
}
function clipHalf(c,vertices){
 c.beginPath();for(const [x,y] of vertices)c.lineTo(x,y);
 c.closePath();c.clip()
}

// Discrete Amsler net adapted from Quivarium / works/pleated-geodesics/model.js
const makePleats=(()=>{
const {PI,cos,sin,cosh,sinh,acosh,hypot,floor}=Math;
const add=(a,b,k=1)=>a.map((v,i)=>v+k*b[i]);
const mul=(a,k)=>a.map(v=>v*k);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const lor=(a,b)=>a[2]*b[2]-a[0]*b[0]-a[1]*b[1];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const turn=([x,y,z],a)=>[x*cos(a)-y*sin(a),y*cos(a)+x*sin(a),z];

// A quadrilateral net in H² and the corresponding discrete Amsler patch.
// Complete each rhombus by a half-turn around the midpoint of its diagonal.
function half(p,a,b,product){
  const m=add(a,b);
  return add(mul(m,2*product(p,m)/product(m,m)),p,-1);
}
function patch(waves=8,n=100){
 const angle=PI/waves,h=3.8/n;
 const rows=[];
 for(let i=0;i<=n;i++){
  const row=[];rows.push(row);
  for(let j=0;j<=n;j++){
   let q,N,p;
   if(!i||!j){
    const t=h*(i+j),a=i?0:angle;
    q=turn([sinh(t),0,cosh(t)],a);
    N=turn([0,(i?1:-1)*sin(t),cos(t)],a);
    p=turn([t,0,0],a);
   }else{
    const d=rows[i-1][j-1],a=rows[i-1][j],b=row[j-1];
    q=half(d.q,a.q,b.q,lor);
    N=half(d.N,a.N,b.N,dot);
    p=add(a.p,cross(N,a.N),h/sin(h));
   }
   row.push({q,N,p,x:q[0]/q[2],y:q[1]/q[2]});
  }
 }
 return rows;
}
const radius=3.02;
function surface(){
 const net=patch(),bins=new Map(),sector=PI/8;
 function triangle(a,b,c){
  const dx=b.x-a.x,dy=b.y-a.y,ex=c.x-a.x,ey=c.y-a.y,D=dx*ey-dy*ex;
  if(D<=0)return;
  const tri={a,b,c,dx,dy,ex,ey,D};
  for(let i=floor(100*Math.min(a.x,b.x,c.x));i<=100*Math.max(a.x,b.x,c.x);i++)
   for(let j=floor(100*Math.min(a.y,b.y,c.y));j<=100*Math.max(a.y,b.y,c.y);j++){
    const key=i*200+j;
    if(!bins.has(key))bins.set(key,[]);
    bins.get(key).push(tri);
   }
 }
 for(let i=0;i<100;i++)for(let j=0;j<100-i;j++){
  const a=net[i][j],b=net[i+1][j],c=net[i][j+1];
  triangle(a,b,c);triangle(net[i+1][j+1],c,b);
 }
 return function sample(r,t){
  const k=floor(t/sector),u=t-k*sector,f=k%2?-1:1;
  const x=Math.tanh(r)*cos(u),y=Math.tanh(r)*sin(u);
  for(const {a,b,c,dx,dy,ex,ey,D} of bins.get(floor(x*100)*200+floor(y*100))||[]){
   const v=((x-a.x)*ey-(y-a.y)*ex)/D,w=((y-a.y)*dx-(x-a.x)*dy)/D;
   if(v< -1e-7||w< -1e-7||v+w>1.0000001)continue;
   function interp(key){
    const [X,Y,Z]=a[key].map((z,l)=>(1-v-w)*z+v*b[key][l]+w*c[key][l]);
    return turn(key==='p'?[X,Y,f*Z]:[f*X,f*Y,Z],k*sector);
   }
   return {p:interp('p'),N:interp('N'),r};
  }
  throw Error('outside patch '+[r,t]);
 };
}


return surface
})();
// Physical length of a curvature radius, in units of 100 m. Dynamics in the
// Poincare disc are independent of the triangulation used for the drawing.
const lengthUnit=.66,edgeRadius=2.85,outerRadius=3.02;
const discLimit=Math.tanh(edgeRadius/2);
let atlas=null,petals=null;
function onDisc(u,v){
 if(!atlas)atlas=makePleats();
 const r=2*Math.atanh(min(.999999,hypot(u,v)));
 return atlas(min(r,outerRadius),atan2(v,u))
}
function discPoint(u,v){return mul(onDisc(u,v).p,lengthUnit)}
function onFold(q,d){
 const [x,y,h]=q,{p:point,N:normal}=onDisc(x,y),p=mul(point,lengthUnit),N=unit(normal);
 const cc=cos(h),ss=sin(h),eps=.001*(1-x*x-y*y);
 const t=V(discPoint(x+cc*eps,y+ss*eps),discPoint(x-cc*eps,y-ss*eps),-1);
 const side=unit(cross(N,t)),T=cross(side,N);
 const tires=[1,-1].map(sign=>{
  const k=sign*Math.tanh(w/(2*lengthUnit));
  const a=-ss*k,b=cc*k,D=1+x*a+y*b,H=x*b-y*a;
  return discPoint(((x+a)*D+(y+b)*H)/(D*D+H*H),((y+b)*D-(x+a)*H)/(D*D+H*H))
 });
 return {p,T,side,N,d,tires}
}
function foldMesh(){
 if(petals)return petals;
 if(!atlas)atlas=makePleats();
 const cols=320,rows=54,pts=[];
 for(let i=0;i<=rows;i++){
  const r=outerRadius*i/rows;
  for(let j=0;j<=cols;j++){
   const {p,N}=atlas(r,j%cols*TAU/cols);
   pts.push({p:mul(p,lengthUnit),N:unit(N),rad:r,theta:j/cols})
  }
 }
 return petals={cols,rows,pts}
}
function foldScale(right,up){
 let a=0,b=0;
 const {cols,rows,pts}=foldMesh();
 for(let i=0;i<=rows;i+=3)for(let j=0;j<cols;j+=2){
  const p=pts[i*(cols+1)+j].p;
  a=max(a,abs(dot(p,right)));b=max(b,abs(dot(p,up)))
 }
 return min((fieldWidth/2-11)/a,211/b)
}
function drawFolds(proj,eye,size,zoom,light){
 const {cols,rows,pts}=foldMesh();
 let above;
 for(let i=0;i<=rows;i++){
  const row=[];
  for(let j=0;j<=cols;j++){
   const {p,N,rad,theta}=pts[i*(cols+1)+j];
   const [x,y,z]=proj(p),f=dot(N,eye);
   const shade=finishLight(f,dot(N,light));
   const a=[px*(x+overscan),px*y,z,shade,rad*5,theta*32];
   if(i&&j){facet(above[j-1],above[j],a);facet(above[j-1],a,row[j-1])}
   row.push(a)
  }
  above=row
 }
}
function foldStep(dt,l,r){
 const n=max(1,Math.ceil(dt/.012));
 let used=0;
 for(let k=0;k<n;k++){
  const h=dt/n;let step=h;
  for(const car of s.cars){
   const q=evolve(car.q,6,l,r,h);
   if(hypot(q[0],q[1])>=discLimit){
    let lo=0,hi=step;
    for(let j=0;j<26;j++){
     const m=(lo+hi)/2,p=evolve(car.q,6,l,r,m);
     if(hypot(p[0],p[1])<discLimit)lo=m;else hi=m
    }
    step=lo;s.atEdge=true
   }
  }
  for(const car of s.cars)car.q=evolve(car.q,6,l,r,step);
  used+=step;
  if(s.atEdge){play=false;announce('ひだの縁に到着。再出発できます。');break}
 }
 s.l+=l*used/100;s.r+=r*used/100;s.dist=(s.l+s.r)/2;
 for(const car of s.cars){
  car.now=onFold(car.q,s.dist);
  if(s.dist-car.tail[car.tail.length-1].d>.009)car.tail.push(car.now);
  if(car.tail.length>1400)car.tail.shift()
 }
}
// Map the whole screen to strips of terrain. Their horizontal direction
// coincides with the projected x axis. Extend toward both ends until the
// entire field lies beyond the screen, including the crests of the waves.
function landscape(id,proj,center,right,eye,size,zoom,light){
 const nearX=(fieldWidth*.5+pad+5)/size,se=eye[2],ce=sqrt(max(0,1-se*se));
 const nx=id>=7?2*clamp(Math.ceil(nearX*size/(id===7?7.6:11)),34,130):max(48,min(176,Math.ceil(fieldWidth/10)));
 const crest=id===4?.24:id===7?.52:0;
 const margin=(235+pad+zoom*54)/size;
 const distance=(margin+ce*(crest+abs(center[2])))/se;
 // |band(u,v)| <= ridge + fan |v|. Bound the full visible interval,
 // even as the driver travels far from the middle of the strip.
 const depthRange=id===8?(margin+ce*(abs(center[2])+ridge+fan*(abs(center[1])+abs(right[1])*nearX)))/(se-fan*ce*abs(right[0]))+.09:id===3?(margin+ce*(1.39*nearX+.01))/(se-.98*ce):distance+.05;
 const maxY=id>=7?2*clamp(Math.ceil(depthRange*min(125,size)/(id===7?7.2:9)),34,112):Math.min(172,Math.ceil(2*depthRange*size/9)+4);
 let prevRow=null;
 for(let j=0;j<=maxY;j++){
  const t=2*j/maxY-1;
  const d=depthRange*(id===3||id===8?t*(.38+.62*t*t):t);
  const row=[];
  for(let i=0;i<=nx;i++){
   const x=(2*i/nx-1)*nearX;
   const u=center[0]+right[0]*x-right[1]*d,v=center[1]+right[1]*x+right[0]*d;
   let h,a,b,ring;
   if(id>=7){
    [h,a,b,ring]=id===7?bloom(u,v):band(u,v)
   }else if(id===3){
    const U=sqrt(1+u*u),V=sqrt(1+v*v);
    h=.98*(U-V);a=.98*u/U;b=-.98*v/V
   }else{
    const U=2.4*u,V=2.4*v;
    h=.24*cos(U)*cos(V);a=-.576*sin(U)*cos(V);b=-.576*cos(U)*sin(V)
   }
   const inv=1/sqrt(1+a*a+b*b),f=(se-eye[0]*a-eye[1]*b)*inv;
   const shade=finishLight(f,(light[2]-light[0]*a-light[1]*b)*inv);
   const z=h-center[2];
   const p=[px*(fieldWidth*.5+pad+x*size),px*(222+pad+zoom*54-(d*se+z*ce)*size),-d*ce+z*se,shade,ring??u/.32,v/.28];
   if(i&&j){facet(prevRow[i-1],prevRow[i],p);facet(prevRow[i-1],p,row[i-1])}
   row.push(p)
  }
  prevRow=row
 }
}
// Sparks arise at the two contact points in world coordinates. Each wheel
// has its own phase so the inner wheel emits less often when cornering.
function sprinkle(car,dt,l,r){
 if(reduce)return;
 car.sparks=car.sparks.filter(p=>(p.age+=dt)<p.life);
 for(let j=0;j<2;j++){
  const dist=(j?r:l)*dt/100;
  if(!dist)continue;
  car.until[j]-=dist;
  if(car.until[j]>0)continue;
  car.until[j]+=(.039+.048*Math.random())*(s.double?1.34:1);
  const f=car.now;
  const drift=V(V(mul(f.side,(j?-1:1)*(.023+.045*Math.random())),f.T,-.056*Math.random()),f.N,.029+.063*Math.random());
  car.sparks.push({j,p:f.tires[j],drift,life:.27+.33*Math.random(),age:0,r:1.25+Math.random()*1.13})
 }
}
function twinkles(c,proj,size){
 c.save();c.setLineDash([]);c.globalCompositeOperation='lighter';
 const scale=clamp(1.08*fieldWidth/land.getBoundingClientRect().width,.84,1.38);
 for(let car of s.cars)for(let v of car.sparks){
  const t=v.age/v.life,fade=sin(PI*t)**1.5;
  const [x,y]=proj(V(v.p,v.drift,1-(1-t)**2));
  const r=v.r*(.68+.61*fade)*scale;
  c.fillStyle=v.j?'#ffd7a2':'#bbfff1';c.globalAlpha=.12*fade;
  c.beginPath();c.arc(x,y,r*1.52,0,TAU);c.fill();
  c.globalAlpha=.9*fade;c.beginPath();
  for(let k=0;k<8;k++){
   const a=k*PI/4,rr=r*(k%2?.23:1);
   c.lineTo(x+rr*cos(a),y+1.32*rr*sin(a))
  }
  c.closePath();c.fill()
 }
 c.restore()
}

const surfaces=['トーラス','円柱','くびれ','鞍','波の丘','宇宙','ひだ'];
const routeOrder=[9,5,6,3,4,0,1,2],routes=['torus','cylinder','neck','saddle','waves','space','amsler','pleats','ribbon','branes'];
surfaces[9]='膜宇宙';
const icon=d=>'<svg class="glyph" viewBox="0 0 28 20" aria-hidden="true"><path d="'+d+'"/></svg>';
const glyph=[
 icon('M2 10a12 7.5 0 1 0 24 0a12 7.5 0 1 0-24 0M8.5 9q5.5 4.500 11 0M10 10q4-3 8 0'),
 icon('M7 4a7 2.500 0 1 0 14 0a7 2.500 0 1 0-14 0V16a7 2.500 0 0 0 14 0V4'),
 icon('M6 3.500a8 2.200 0 1 0 16 0a8 2.200 0 1 0-16 0Q15 10 6 16.500a8 2.200 0 0 0 16 0Q13 10 22 3.500'),
 icon('M2 5Q8 13 14 8.500T26 3L23 14Q17 11 13 15T4 17ZM14 8.500 13 15'),
 icon('M2 7q4-6 8 0t8 0t8 0M2 14q4-6 8 0t8 0t8 0'),
 icon('M9 10a5 5 0 1 0 10 0a5 5 0 1 0-10 0M9.300 8Q1 13 3 15T19 10.500T25 5T18.500 7.500'),
 icon('M2 15 7 4l4.500 12L16 4l4.500 12L26 5')
];
glyph[9]=icon('M2 4q12-3 24 0M2 16q12 3 24 0M8 3.200q4 6.800 0 13.600M20 3.200q-4 6.800 0 13.600');
const foldTypes=[7,8,6];let lastFold=7;
const hints=[
 '外側から内側へ。輪の内と外で、直進したときの轍を見比べよう。',
 '円柱を切り開くと長方形。斜めの直線を巻き戻すと、らせんになる。',
 'くびれの先に進めるか、手前で戻るか。細い場所に、少し違う角度で近づこう。',
 '縦には谷、横には尾根。真ん中から違う向きに出た二台は、どこまで離れるだろう。',
 '波の斜面を横切ってみよう。ハンドルがまっすぐなら、斜面の上でも左右の輪は同じ速さ。',
 'ハンドルをまっすぐにして、ブラックホールの横を通ろう。点線は天体の真下。くぼみを消して同じ場所から走ると、轍はどう変わる？',
 '同じ間隔で刻んだ輪をたどると、外側ほどひだが深くなる。二台で出発して、わずかな向きの差がどう広がるか見てみよう。',
 '地面を下へドラッグして、真上から眺めよう。次の花でも同じひだを通るだろうか。',
 '帯の両側に向かって、ひだが深くなる。二台の出発方向を近づけて、轍の開き方を見てみよう。'
];
// Periods in units of 100 m. Only the heights repeat. Coordinates, wheel
// tracks and the transported heading live on the full covering plane.
const bloomK=PI/3.4,bandK=TAU/2.9,fan=.66,ridge=.34;
function bloom(u,v){
 const U=bloomK*u,V=bloomK*v,x=sin(U),y=sin(V);
 const X=x*x,Y=y*y,r=X+Y,d=X*X-6*X*Y+Y*Y;
 // Re((x+iy)^8) is smooth even at the centre, and even in each variable.
 const oct=2*d*d-r*r*r*r,p=r+.125,offset=r-.88;
 const env=.52*Math.exp(-.94*offset*offset)/(p*p*p*p);
 const dr=-4*r*r*r-oct*(4/p+1.88*offset);
 return [env*oct,env*2*x*bloomK*cos(U)*(dr+8*d*(X-3*Y)),
                 env*2*y*bloomK*cos(V)*(dr+8*d*(Y-3*X)),sqrt(r+.002)*10]
}
function band(u,v){
 const a=sin(bandK*u),b=cos(bandK*u);
 // z_vv=0 so det Hess(z)=-z_uv^2.
 return [fan*v*a+ridge*b,bandK*(fan*v*b-ridge*a),fan*a,v*5,fan*bandK*b]
}
function chart(id,u,v,deriv=true){
 if(id.chart)return id.chart(u,v,deriv);
 if(id>=7){
  const [z,a,b,,uv]=id===7?bloom(u,v):band(u,v),p=[u,v,z];
  if(!deriv)return p;
  let uu=-bandK*bandK*z,mixed=uv;
  if(id===7){
   const eps=.00004,L=bloom(u-eps,v),R=bloom(u+eps,v);
   uu=(R[1]-L[1])/(2*eps);mixed=(R[2]-L[2])/(2*eps)
  }
  return [p,[1,0,a],[0,1,b],[0,0,uu],[0,0,mixed]]
 }
 if(id===5)return cosmos(u,v,deriv);
 if(id<3){
  const a=cos(u),b=sin(u),tor=id===0,neck=id===2;
  const r=tor?1.04+.44*cos(v):neck?.695-.25*cos(2.84*v):.79;
  const z=tor?.44*sin(v):v,p=[r*a,r*b,z];
  if(!deriv)return p;
  const dr=tor?-.44*sin(v):neck?.71*sin(2.84*v):0,dz=tor?.44*cos(v):1;
  return [p,[-r*b,r*a,0],[dr*a,dr*b,dz],[-r*a,-r*b,0],[-dr*b,dr*a,0]]
 }
 if(id===3){
  const f=hypot(1,u),g=hypot(1,v),h=.98,p=[u,v,h*(f-g)];
  if(!deriv)return p;
  return [p,[1,0,h*u/f],[0,1,-h*v/g],[0,0,h/(f*f*f)],[0,0,0]]
 }
 const a=2.4,x=u*a,y=v*a,c=.24,z=c*cos(x)*cos(y),p=[u,v,z];
 if(!deriv)return p;
 return [p,[1,0,-a*c*sin(x)*cos(y)],[0,1,-a*c*cos(x)*sin(y)],[0,0,-a*a*z],[0,0,a*a*c*sin(x)*sin(y)]]
}
function rideBasis(q,id){
 const [p,du,dv,duu,duv]=chart(id,q[0],q[1]),E=norm(du),X=mul(du,1/E),N=unit(cross(X,dv)),Y=cross(N,X);
 return {p,X,Y,N,E,dv,duu,duv}
}
function travelRates(q,id,v,yaw){
 if(id===6){
  const [x,y,h]=q,a=cos(h),b=sin(h),m=v/lengthUnit,k=(1-x*x-y*y)*m*.5;
  return [k*a,k*b,yaw+m*(y*a-x*b)]
 }
 const {X,Y,E,dv,duu,duv}=rideBasis(q,id),h=q[2];
 const b=v*sin(h)/dot(dv,Y),a=(v*cos(h)-b*dot(dv,X))/E;
 return [a,b,yaw-(dot(duu,Y)*a+dot(duv,Y)*b)/E]
}
function evolve(q,id,l,r,dt){
 const speed=(l+r)/200,omega=(r-l)/(200*w);
 const rate=x=>travelRates(x,id,speed,omega);
 const a=rate(q),b=rate(V(q,a,dt/2)),c=rate(V(q,b,dt/2)),d=rate(V(q,c,dt));
 return q.map((x,j)=>x+(a[j]+2*b[j]+2*c[j]+d[j])*dt/6)
}
function trackPoint(q,id,d){
 const f=trackLocal(q,id,d);if(id.hop)f.tires=f.tires.map(t=>sideOf(t,f.p));return f
}
function trackLocal(q,id,d){
 if(id===6)return onFold(q,d);
 const {p,X,Y,N}=rideBasis(q,id);
 const T=V(mul(X,cos(q[2])),Y,sin(q[2])),lateral=cross(N,T);
 const tires=[1,-1].map(sign=>{
   let pos=[q[0],q[1],q[2]+sign*PI/2];
   const steps=id>=7?4:1;
   for(let i=0;i<steps;i++)pos=evolve(pos,id,100,100,w/steps);
   const [u,v]=pos;
   return chart(id,u,v,false)
 });
 return {p,N,T,side:lateral,d,tires}
}
function launchRide(){
 const id=terrainKey;
 s.dist=s.l=s.r=0;s.cars=[];s.angle=opening;
 const wild=id===WILD;W.view=null;land.closest('main').dataset.land=wild?'branes':'';$('wild').hidden=!wild;$('drivers').hidden=wild;$('zoom').hidden=wild;cosmoNotes(wild);
 $('foldKinds').hidden=id<6||wild;
 if(wild&&surfaceAtlas.active()){surfaceAtlas.start();return}
 if(wild){launchWild();s.atEdge=false;s.arrived=s.crossed=s.drove=s.zoomed=false;s.zoom=0;layoutDirty=true;$('warp').hidden=true;set('title','膜と膜のあいだ');set('intro','頭の上に、もう一枚の宇宙。輪になった弦が渡ると、道がつながる。');land.setAttribute('aria-label','向かい合う二枚の膜と、あいだを結ぶワームホール。ドラッグで視点を回転');select('terrains',routeOrder.indexOf(id));play=!reduce;dirty=true;return}
 if(id>=6){lastFold=id;select('foldKinds',foldTypes.indexOf(id))}
 s.atEdge=false;s.az=-PI/2+(id>=7?.34:id===5?0:id===6?PI/2+.78:id>=3?.69:id===0?.17:0);
 s.elev=[.72,.29,.33,1.058,.64,.68,.89,.89,.97][id];s.touch=false;s.zoom=0;s.orbit=0;s.pitch=0;s.lockDistance=0;
 layoutDirty=true;$('zoom').hidden=s.double;s.lastGrid=null;s.zoomed=!s.double&&(s.keepClose??false);s.zoom=Number(s.zoomed);s.drove=false;s.arrived=false;s.crossed=false;
 const u=id<3?-PI/2:id===5?-1.99:id===7?-.32:id===8?-.725:0,v=[.66,0,-1.04,0,0,-.415,0,-.19,0][id];
 // On the band this initial heading crosses the next symmetry centre.
 const main=s.double?[.08,PI/2,PI/2,PI/2,1.28,.18,0,.42,0][id]:[.37,1.03,1.12,1.29,.95,.018,0,.42,.067566952370444][id];
 for(let j=0;j<(s.double?2:1);j++){
  const h=main+(s.double?(j===0?1:-1)*rad(s.angle)/2:0);
  const angle=-2.94,rad0=Math.tanh((s.double?.72:2.49)/2);
  const q=id===6?[rad0*cos(angle),rad0*sin(angle),angle+PI+(s.double?(j?1:-1)*rad(s.angle/2):-.175)]:[u,v,h];
  const p=trackPoint(q,id,0);
  s.cars.push({q,now:p,tail:[p],milestone:null,sparks:[],until:[.018,.043]})
 }
 $('warp').hidden=id!==5;
 set('title',id===7?'花から花へ':id===8?'ひだを渡る':id===6?'ひだの上を、まっすぐに':id===5?'星のあいだを走る':chapters[5][1]);
 set('intro',id===7?'同じ形のひだが、縦にも横にもどこまでも続く。':id===8?'繰り返すひだを、左右の輪を同じ速さで回して越えていこう。':id===6?'ハンドルをまっすぐにしたまま、深いひだの向こうへ。指で面を回して、轍の続きを探そう。':id===5?'星の近くで格子がくぼむ。左右の輪は同じ速さのまま、どこへ進むだろう。':chapters[5][2]);
 land.setAttribute('aria-label',id===7?'縦横に花のひだが続く曲面。ドラッグで回転':id===8?'横にひだが続く帯。ドラッグで回転':id===6?'負の曲率をもつひだの曲面。ドラッグで回転':id===5?'惑星と恒星、ブラックホールの周りでくぼむ格子。ドラッグで視点を回転':'地面の上の二輪車。ドラッグか Shift と矢印キーで視点を回転');
 select('terrains',routeOrder.indexOf(id>=6&&id<9?6:id));select('drivers',+s.double);play=!reduce;dirty=true
}
function rideAdvance(dt){
 if(terrainKey===WILD){if(surfaceAtlas.active())surfaceAtlas.advance(dt);else wildAdvance(dt);return}
 const [l,r]=speeds;
 if(terrainKey===6){if(!s.atEdge)foldStep(dt,l,r);return}
 if(terrainKey===5)for(let car of s.cars)sprinkle(car,dt,l,r);
 if(!l&&!r)return;
 if(l!==r)s.drove=true;
 s.arrived=false;
 if(s.double&&terrainKey===1&&!s.drove&&!s.crossed){
  const reach=.79*PI/sin(rad(s.angle)/2);
  if(s.dist+dt*l/100>=reach-1e-10){
    dt=max(0,(reach-s.dist)*100/l);play=false;s.arrived=s.crossed=true;
    announce('円柱の反対側で再会。再生でそのまま走り続けます。')
  }
 }
 s.l+=l*dt/100;s.r+=r*dt/100;
 const dist=(s.l+s.r)/2;
 const count=max(1,Math.ceil(dt/.02));
 for(let car of s.cars){
  for(let i=0;i<count;i++)car.q=evolve(car.q,terrainKey,l,r,dt/count);
  let f=trackPoint(car.q,terrainKey,dist);
  if(!car.milestone&&dist>=PI){
   const pos=evolve(car.q,terrainKey,l,r,(PI-dist)*200/(l+r));
   car.milestone=trackPoint(pos,terrainKey,PI)
  }
  car.now=f;
  if(dist-car.tail[car.tail.length-1].d>.012)car.tail.push(f);
  while(car.tail.length>1&&car.tail[0].d<dist-14)car.tail.shift()
 }
 s.dist=dist
}
// An orthographic camera and a depth buffer for the surface, the grid and the ink.
const raster=document.createElement('canvas');let rw=900,rh=666;
raster.width=rw;raster.height=rh;
const rc=raster.getContext('2d');let pic=rc.createImageData(rw,rh),cols=pic.data,depth=new Float32Array(rw*rh);
let cutDepth=Infinity;
let pad=0,panX=0,panY=0,panZ=0;
function facet(a,b,c){
 const ax=a[0],ay=a[1],bx=b[0]-ax,by=b[1]-ay,cx=c[0]-ax,cy=c[1]-ay;
 const det=bx*cy-by*cx;
 if(abs(det)<.00001)return;
 const x0=max(0,Math.ceil(min(ax,b[0],c[0]))),x1=min(rw-1,Math.floor(max(ax,b[0],c[0])));
 const y0=max(0,Math.ceil(min(ay,b[1],c[1]))),y1=min(rh-1,Math.floor(max(ay,b[1],c[1])));
 if(x1<x0||y1<y0)return;
 const du=cy/det,dv=-by/det,su=-cx/det,sv=bx/det;
 const dz=b[2]-a[2],ez=c[2]-a[2],dl=b[3]-a[3],el=c[3]-a[3];
 const au=a[4],av=a[5],bu=b[4]-au,bv=b[5]-av,cu=c[4]-au,cv=c[5]-av;
 const penWidth=.86;
 const U=min(.31,penWidth*hypot(bu*du+cu*dv,bu*su+cu*sv)),W=terrainKey>=6?0:min(.31,penWidth*hypot(bv*du+cv*dv,bv*su+cv*sv));
 for(let y=y0;y<=y1;y++){
  let u=(x0-ax)*du+(y-ay)*su,v=(x0-ax)*dv+(y-ay)*sv,ix=y*rw+x0;
  for(let x=x0;x<=x1;x++,u+=du,v+=dv,ix++){
   if(u<-.00001||v<-.00001||u+v>1.00001)continue;
   const z=a[2]+u*dz+v*ez;
   if(z<=depth[ix]||z>cutDepth)continue;
   depth[ix]=z;
   const m=au+bu*u+cu*v,n=av+bv*u+cv*v;
   // Softly attenuate very dense lines instead of darkening the silhouette.
   const light=a[3]+u*dl+v*el,idx=3*round(clamp(light)*1023);
   const strokeU=max(0,1-abs(m-round(m))/max(U,.0001))*(1-2.65*U);
   const strokeV=terrainKey>=6?0:max(0,1-abs(n-round(n))/max(W,.0001))*(1-2.65*W);
   const ink=max(strokeU,strokeV)*(.082+.147*light);
   const o=ix*4;
   cols[o]=glazeLUT[idx]*(1-ink);
   cols[o+1]=glazeLUT[idx+1]*(1-ink);
   cols[o+2]=glazeLUT[idx+2]*(1-ink*.86);cols[o+3]=255
  }
 }
}
function rideView(){
 const id=terrainKey,focus=s.cars[0],q=focus.q,one=focus.now,two=s.cars[1]?.now;
 const both=!!two&&!s.zoomed;
 const mp=both?mul(V(one.p,two.p),.5):one.p;
 const zoom=smooth(s.zoom);
 let base=(id===0||id===6)?[0,0,0]:id<3?[0,0,mp[2]]:mp;
 if(id===5){
  const t=smooth(clamp(s.dist/2.1));
  base=[mix(-.07,mp[0],t),mix(0,mp[1],t),-.045];
  if(s.double)base[2]=mp[2]*.55;
 }
 const center=V(mul(base,1-zoom),one.p,zoom);
 const gap=both?norm(V(one.p,two.p,-1)):0;
 let size=id===0?min((fieldWidth-35)/2.96,199/(1.04*abs(sin(s.elev))+.44)):id<3?mix(both?118:135,both?132:156,smooth(clamp((fieldWidth-560)/360))):157;
 if(id===5)size=min(149,fieldWidth/4.68);
 if(id>=7)size=min(122,fieldWidth/6.1);
 if(gap>0&&id!==0&&id!==6)size=min(size,326/gap);
 size=mix(size,id===5?365:id>=7?478:661,zoom);
 const broad=id===3||id===4||id>=7;
 const minTilt=id===3?.895:id===8?.79:id===7?.36:.245;
 const targetHeading=atan2(one.T[1],one.T[0])-PI/2-.66-s.orbit;
 const heading=broad?s.az+zoom*atan2(sin(targetHeading-s.az),cos(targetHeading-s.az)):s.az;
 const hN=one.N[0]*cos(targetHeading)+one.N[1]*sin(targetHeading);
 const slope=asin(min(1,.512/max(.001,hypot(hN,one.N[2]))))-atan2(hN,one.N[2]);
 const tilt=clamp(max(slope,(id===3?1.04:.66)+s.pitch),minTilt,1.56);
 const elev=broad?mix(max(minTilt,s.elev),tilt,zoom):s.elev;
 let right=[-sin(heading),cos(heading),0],up=[-cos(heading)*sin(elev),-sin(heading)*sin(elev),cos(elev)];
 if(id===1||id===2){const roll=PI/2*smooth(clamp((fieldWidth-560)/360)),t=right;
   right=V(mul(t,cos(roll)),up,sin(roll));up=V(mul(up,cos(roll)),t,-sin(roll))}
 let eye=cross(right,up);
 if(id===6)size=mix(foldScale(right,up),545,zoom);
 if(zoom>0&&!broad){
  const a=.68+s.orbit,b=.52+s.pitch;
  const across=V(mul(one.T,cos(a)),one.side,-sin(a));
  const upward=V(mul(cross(one.N,across),sin(b)),one.N,cos(b));
  const normal=cross(across,upward);
  // Follow the local tangent frame. Orbiting here leaves the global view intact.
  const axis=cross(eye,normal),theta=atan2(norm(axis),dot(eye,normal));
  const pole=norm(axis)>1e-8?unit(axis):up;
  const target=turn(right,pole,theta);
  const roll=atan2(dot(cross(target,across),normal),dot(target,across));
  eye=turn(eye,pole,theta*zoom);
  right=turn(turn(right,pole,theta*zoom),eye,roll*zoom);
  up=cross(eye,right)
 }
 const proj=p=>{
  const a=p[0]-center[0],b=p[1]-center[1],d=p[2]-center[2];
  return [300+(a*right[0]+b*right[1]+d*right[2])*size,222+zoom*54-(a*up[0]+b*up[1]+d*up[2])*size,a*eye[0]+b*eye[1]+d*eye[2]]
 };
 if(id===5){
  const basis=v=>[dot(v,right),-dot(v,up),dot(v,eye)];
  cutDepth=Infinity;s.cropped=p=>false;return {proj,size,basis,center}
 }
 const region=(id===0?0:Math.max(280,fieldWidth*.5)/size);
 // For a fixed orthographic view the entire terrain moves by a translation.
 // Shift the depth lookup by the very same vector as the visible image.
 panX=panY=panZ=0;
 let origin=center;
 if(id>=7&&s.lastGrid&&s.anchor&&!zoom){
  const motion=V(center,s.anchor,-1);
  const x=size*dot(motion,right),y=-size*dot(motion,up);
  if(abs(x)<pad-3&&abs(y)<pad-3){
   origin=s.anchor;panX=x;panY=y;panZ=dot(motion,eye)
  }
 }
 const key=[id,...right,...up,...origin,size,zoom].join('|');
 if(s.lastGrid!==key){
  const light=lamp(eye,right,up);
  s.lastGrid=key;s.anchor=origin;depth.fill(-Infinity);cols.fill(0);
  if(id===6||broad){
   cutDepth=id===6&&zoom>.55?.64+5*(1-zoom):Infinity;
   s.cropped=()=>false;
   if(id===6)drawFolds(proj,eye,size,zoom,light);
   else landscape(id,proj,origin,right,eye,size,zoom,light)
  }else{
  let nu=id<3?84:56,nv=id===0?40:50;
  if(zoom>.45){nu=id<3?126:68;nv=id===0?68:64}
  cutDepth=zoom>.55?.79+6*(1-zoom):Infinity;
  let span=id===0?PI:id<3?max(1.20,region*mix(.55,.88,smooth(clamp((fieldWidth-560)/360))),gap*.52+.1):max(region*1.05,1.19);
  const u0=id<3?-PI:mp[0]-span,u1=id<3?PI:mp[0]+span;
  const v0=id===0?-PI:mp[id<3?2:1]-span;
  s.cropped=p=>id===0?false:id<3?abs(p[2]-mp[2])>span:abs(p[0]-mp[0])>span||abs(p[1]-mp[1])>span;
  let prevRow;
  for(let j=0;j<=nv;j++){
   const v=v0+2*span*j/nv,row=[];
   for(let i=0;i<=nu;i++){
    const u=mix(u0,u1,i/nu),[p,du,dv]=chart(id,u,v),n=unit(cross(du,dv)),f=dot(n,eye);
    const brightness=finishLight(f,dot(n,light));
    const [x,y,z]=proj(p);
    const P=[px*(x+overscan),px*y,z,brightness,id<3?u*28/TAU:u/.32,id===0?v*14/TAU:v/.28];
    row.push(P);
    if(i&&j){facet(prevRow[i-1],prevRow[i],P);facet(prevRow[i-1],P,row[i-1])}
   }
   prevRow=row
  }
  }
  rc.putImageData(pic,0,0)
 }
 return {proj,size,basis:v=>[dot(v,right),-dot(v,up),dot(v,eye)]}
}
function hiddenAt(p){
 if(terrainKey===5)return false;
 const x=round((p[0]+overscan+pad+panX)*px),y=round((p[1]+pad+panY)*px);
 return x>=0&&x<rw&&y>=0&&y<rh&&p[2]+panZ<depth[y*rw+x]-.046
}
function inkPath(pts,color,width,outline=false){
 let hide=false,row=[];
 const finish=()=>stroke(row,color,hide?(outline?4:2.1)*trackWeight:width,hide?(outline?.62:.82):outline?.88:1,hide?[4.5,4]:[]);
 for(let p of pts){
  if(!p){finish();row=[];continue}
  let now=p[3]||hiddenAt(p);
  if(now!==hide){row.push(p);finish();row=[];hide=now}
  row.push(p)
 }
 finish()
}
// Use a translucent view through foreground terrain, only where the depth buffer
// really covers the vehicle. A wheel crossing the silhouette comes back into ink.
const layer=document.createElement('canvas'),brush=layer.getContext('2d',{willReadFrequently:true});
layer.width=layer.height=896;
function rideCar(f,p,proj,basis,size,team,car){
 const g=w*size,T=basis(f.T),N=basis(f.N),L=basis(f.side),feet=f.tires.map(proj);
 const params={p,T,N,L,g,feet,dist:[s.l,s.r],team,link:locked||speeds[0]===speeds[1]};
 const r=Math.ceil(g*3.5+2),x0=Math.floor(p[0])-r,y0=Math.floor(p[1])-r,d=r*4;
 if(x0>600+overscan||y0>444||x0+2*r< -overscan||y0+2*r<0)return false;
 if(terrainKey===5)car.pose=params;
 if(terrainKey===5||s.zoom>.99||(!hiddenAt(p)&&N[2]>.44&&feet.every(a=>!hiddenAt(a)))){
  racer(params);return false
 }
 brush.setTransform(2,0,0,2,-x0*2,-y0*2);brush.clearRect(x0,y0,2*r,2*r);
 racer({...params,pen:brush});
 const pixels=brush.getImageData(0,0,d,d),data=pixels.data;
 let covered=0;
 for(let i=0,k=3;i<d;i++){
  const y=y0+i*.5,iy=round(px*(y+pad+panY));
  for(let j=0;j<d;j++,k+=4){
   if(!data[k])continue;
   const x=x0+j*.5,ix=round((x+overscan+pad+panX)*px);
   if(ix<0||ix>=rw||iy<0||iy>=rh)continue;
   const z=depth[ix+rw*iy]-panZ;
   const dx=(x-p[0])/size,dy=(y-p[1])/size;
   const dz=(N[0]*dx+N[1]*dy);
   const surface=p[2]+(N[2]>.23?(w*.055-dz)/N[2]:N[2]*w*tireR);
   const depthFade=smooth(clamp((z-surface-.026)/.145));
   const through=max(depthFade,N[2]<0&&isFinite(z)?smooth(clamp(-N[2]*4))*.94:0);
   if(through>0){data[k]*=1-through*.44;covered+=through}
  }
 }
 brush.putImageData(pixels,0,0);ctx.globalAlpha=1;
 ctx.drawImage(layer,0,0,d,d,x0,y0,r*2,r*2);
 return covered>g*g
}
// Fade in the actual coordinate lines underneath a hidden car. They are fixed
// to the chart, so the rear surface scrolls in the opposite sense to the front.
function backGrid(car,project,size){
 const {q,now}=car,id=terrainKey,p=project(now.p);
 if(id>=6||!hiddenAt(p)||s.zoom>.75)return;
 const uStep=id<3?TAU/28:.32,vStep=id===0?TAU/14:.28;
 const [_,du,dv]=chart(id,q[0],q[1]);
 const nu=Math.ceil(.63/norm(du)/uStep),nv=Math.ceil(.63/norm(dv)/vStep);
 const c=ctx,fade=smooth(clamp((depth[round(p[1]*px)*rw+round((p[0]+overscan)*px)]-p[2]-.04)/.38));
 if(!fade)return;
 c.save();c.beginPath();
 for(let axis=0;axis<2;axis++){
  let h=axis?vStep:uStep,span=axis?nv:nu,origin=round(q[axis]/h);
  let reach=axis?nu*uStep:nv*vStep;
  for(let j=-span;j<=span;j++){
   const fixed=(origin+j)*h;
   let path=false;
   for(let i=-16;i<=16;i++){
    const t=q[1-axis]+reach*i/16;
    const v=axis?chart(id,t,fixed,false):chart(id,fixed,t,false);
    const a=project(v);
    if(!hiddenAt(a)||norm(V(v,now.p,-1))>.82){path=false;continue}
    if(path)c.lineTo(a[0],a[1]);else c.moveTo(a[0],a[1]);
    path=true
   }
  }
 }
 const extent=.5*size;
 const wash=c.createRadialGradient(p[0],p[1],0,p[0],p[1],extent*1.38);
 wash.addColorStop(0,'rgba(22,63,66,.43)');wash.addColorStop(.44,'rgba(22,63,66,.26)');wash.addColorStop(1,'rgba(22,63,66,0)');
 c.strokeStyle=wash;c.setLineDash([]);c.globalAlpha=fade;c.lineWidth=1.28;c.stroke();c.restore()
}
function rideDraw(){
 if(terrainKey===WILD){wildDraw();return}
 const c=paper();
 const {proj,size,basis,center}=rideView(),space=terrainKey===5;
 const trails=space?nocturne:tickColor,edge=space?nightEdge:trackEdge;
 const weight=trackWeight;
 // Sky and grid → wheel marks and sparks → vehicles → celestial bodies.
 let stars;
 if(space)stars=spaceGround(proj,size,basis,center);
 else if(pad)c.drawImage(raster,-overscan-panX-pad,-pad-panY,rw/px,rh/px);
 else c.drawImage(raster,-overscan,0,fieldWidth,444);
 c.lineJoin='round';c.lineCap='round';
 for(let car of s.cars)backGrid(car,proj,size);
 for(let j=0;j<s.cars.length;j++){
  const car=s.cars[j],rows=car.tail.concat([car.now]),col=trails[j];
  if(s.double){
    const a=rows.map(r=>s.cropped(r.p)?null:[...proj(r.p),basis(r.N)[2]<-.07]);inkPath(a,edge,6.4,true);inkPath(a,col,3.8)
  }else{
    let left=[],right=[];
    for(let f of rows){
     if(s.cropped(f.p)||proj(f.p)[2]>cutDepth){left.push(null);right.push(null);continue}
     const [a,b]=f.tires.map(proj);
     if(basis(f.N)[2]<-.07){a[3]=b[3]=true}left.push(a);right.push(b)
    }
    inkPath(left,edge,4.9*weight,true);inkPath(right,edge,4.9*weight,true);
    inkPath(left,trails[0],2.85*weight);inkPath(right,trails[1],2.85*weight);
    for(let i=0;i<rows.length;i+=6)if(left[i]&&!left[i][3]&&!hiddenAt(left[i]))stroke([left[i],right[i]],space?"#d1f8ee":I,1,.38)
  }
  if(car.milestone&&s.double&&s.dist<PI+6&&!s.cropped(car.milestone.p)){
    const f=car.milestone;
    stroke([proj(V(f.p,f.side,.075)),proj(V(f.p,f.side,-.075))],G,3.3,.85)
  }
 }
 if(space)twinkles(c,proj,size);
 let behind=false;
 const fleet=s.cars.map(({now:f},j)=>({f,j,p:proj(f.p),facing:basis(f.N)})).sort((a,b)=>a.p[2]-b.p[2]);
 // When two vehicles share the same stretch of road, preserve both silhouettes.
 const twin=s.double&&norm(V(fleet[0].f.p,fleet[1].f.p,-1))<w*4.6;
 const centers=fleet.map(e=>[e.p[0]+e.facing[0]*size*w*tireR,e.p[1]+e.facing[1]*size*w*tireR]);
 const middle=twin?mul(V(centers[0],centers[1]),.5):null;
 for(const [i,car] of fleet.entries()){
  const {f,j,p}=car;
  c.save();
  if(twin){
   let a=V(centers[i],middle,-1);
   if(norm(a)<.01){
    const dir=basis(V(f.T,fleet[1-i].f.T,-1));
    a=mul(dir.slice(0,2),s.arrived?-1:1)
   }
   if(norm(a)<.001)a=[j?1:-1,0];
   const theta=atan2(a[1],a[0]),u=cos(theta),v=sin(theta);
   car.split=[[0,-230],[220,-230],[220,230],[0,230]].map(([x,y])=>[middle[0]+u*x-v*y,middle[1]+v*x+u*y]);
   clipHalf(c,car.split)
  }
  const team=s.double?trails[j]:null;
  if(space)glow(c,p[0],p[1]-size*w*.6,size*w*3.3,'123,243,221',.42);
  else glow(c,centers[i][0],centers[i][1],max(15,size*w*2.45),'255,253,239',.67);
  behind=rideCar(f,p,proj,basis,size,team,car)||behind;c.restore();
 }
 if(space)spaceBodies(c,stars,fleet);
 if(s.double)for(let {f,j,p} of fleet){
  const n=basis(f.N),color=trails[j];
  words(clamp(p[0]+n[0]*size*w+(j?1:-1)*32,14-overscan,586+overscan),clamp(p[1]+n[1]*size*w-14,19,420),j?'B':'A',color,'center',18)
 }
 if(behind)words(16-overscan,424,'裏側の轍は点線',I,'left',16);
 if(terrainKey!==6&&s.double&&s.dist>=PI&&s.dist<PI+6)words(584+overscan,424,'金の印　各 314 m',space?'#ffdc8d':G,'right',17)
}
function rideInit(){
 s.double=false;s.zoom=0;s.l=s.r=0;
 locked=false;steer(0);
 dashboard();
 $('routes').innerHTML=pick('terrains',routeOrder.map(i=>glyph[i]+'<span>'+surfaces[i]+'</span>'))+pick('foldKinds',['花の連なり','ひだの帯','一輪']);
 panel.innerHTML='<div id="wild"><div class="strings"><button type="button" id="toBrane">弦を飛ばす</button><button type="button" id="again">やり直す</button></div>'+pick('views',['車を追う','遠くから','貼り合わせた形'])+'</div><div id="drivers" hidden></div><div id="rideExtra"></div><button id="warp" hidden type="button"></button>';
 $('again').onclick=()=>begin(ch,true);
 // 狭い画面では、結果が見えるところまで景色を戻す。
 const lookUp=()=>{if(land.getBoundingClientRect().top<-60)land.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'})};
 $('toBrane').onclick=()=>{const ok=callString(false);lookUp();if(ok){play=true;announce('弦が渡り、前方に口が開きます。')}else announce('いまは開ける場所がありません。')};
 bindPick('views',i=>{W.mode=2*i;s.spin=s.fling=null,s.orbit=s.pitch=0;lookUp()});
 $('warp').onclick=()=>{
  gravityOn=!gravityOn;
  const az=s.az,elev=s.elev,orbit=s.orbit,pitch=s.pitch;
  launchRide();Object.assign(s,{az,elev,orbit,pitch});draw()
 };
 bindPick('foldKinds',i=>{terrainKey=foldTypes[i];s.keepClose=false;launchRide();extras();syncPlace()});
 bindPick('terrains',id=>{terrainKey=routeOrder[id]===6?lastFold:routeOrder[id];s.keepClose=false;gravityOn=true;s.double=false;locked=false;steer(0);dashboard();launchRide();extras();syncPlace()});
 bindPick('drivers',i=>{s.double=!!i;locked=s.double;steer(0);if(helm.v<8)go();launchRide();extras()});
 function extras(){
   $('rideExtra').innerHTML=s.double?control('split','出発方向の開き',15,180,opening):'';
   if(s.double)input('split',a=>{opening=a;launchRide()});
   else $('zoom').onclick=()=>{s.zoomed=!s.zoomed;s.keepClose=s.zoomed;if(reduce)s.zoom=+s.zoomed;draw()}
 }
 extras();launchRide()
}
function rideDisplay(skip){
 dashboardDraw();if(surfaceAtlas.active()){surfaceAtlas.render();return}if(!skip)rideDraw();
 set('label',s.double?'二台ともまっすぐ':'運転');
 set('badge',s.arrived?'再会':speeds[0]===speeds[1]?speeds[0]===0?'停止':'直進':speeds[0]>speeds[1]?'右へ旋回':'左へ旋回');
 set('progress',(s.double?'各 ':'道のり ')+(100*s.dist).toFixed(s.arrived?1:0)+' m');
 if(s.double)set('splitOut',opening+'°');else set('zoom',s.zoomed?'全体に戻す':'近くで追う');
 set('task',s.arrived?'円柱でも再会。筒を回して見てみよう。':s.double?'アクセルで二台を同時に走らせる。角度を変えると再出発。':'ハンドルを切って、手を離す。車はその向きのまま、まっすぐ進む。');
 let msg=hints[terrainKey];
 if(terrainKey===6){
  if(s.atEdge){set('badge','ひだの縁');set('task','ひだの縁で停車。指で回して、通ってきた道を見てみよう。')}
  else set('task',s.double?'二台の向きの差を小さくして、轍の開きを見よう。':'ハンドルから手を離したまま、ひだを越えると、道はどう見える？')
 }
 if(terrainKey===WILD){
   const air=s.cars[0].site.kind!=='sheet',even=speeds[0]===speeds[1]&&helm.v>1;
   $('straight').toggleAttribute('data-on',even&&play);
   set('straight',even?'左右同速 · 直進':helm.v>1?(speeds[0]>speeds[1]?'右へ旋回':'左へ旋回'):'停車中');
   if($('passed').hasAttribute('data-on')&&!(s.age-s.saidAt<4.5))$('passed').removeAttribute('data-on');
   land.closest('main').toggleAttribute('data-rest',!play);
   set('task','頭の上の膜へ渡ろう。弦を飛ばすと、道の先に口が開く。');
   msg='筒の中でも、手を離せば二本の針は重なったまま。左右の輪は同じ速さで、別の宇宙まで走っていく。';
   $('toBrane').disabled=air;select('views',W.mode/2);$('whiteOn').setAttribute('aria-pressed',String(W.white));set('whiteOn',W.white?'仮説を消す：ホワイトホール':'仮説を灯す：ホワイトホール')
 }
 if(terrainKey===5){
   set('warp',gravityOn?'くぼみを消して再出発':'くぼみを戻して再出発');
   if(!gravityOn)msg='平面上では左右が同じ速さなら、星のそばを通っても進路は変わらない。';
   else if(s.double)msg='二台とも同じ速さで出発。星のどちら側を通るかで、轍の曲がり方が変わります。';
   set('task',gravityOn?'ハンドルを切って星のそばへ。手を離すと、どこへ進むだろう。':'同じ出発点から、平らな格子を走行中。')
 }
 if(terrainKey!==6&&s.double&&s.dist>=PI&&s.dist<PI+6)msg='金の印は、球面で再会したのと同じ道のりを走った地点。';
 if(s.double&&terrainKey===1&&!s.drove){
   const distance=(79*PI/sin(rad(s.angle/2))).toFixed(1);
   msg=s.arrived?'各 '+distance+' m で同じ点に到着。再生で先へ進む。':s.crossed?'最初の再会は各 '+distance+' m。出発角を変えると、再会までの道のりも変わる。':'同じ角度で筒を左右に回り込む。裏側で二台が出会う瞬間に止まる。'
  }
 set('feedback',msg);
 set('next','平面に戻る　↺')
}
// ===== 膜宇宙 =====
// 二枚の膜が、間の空間（バルク）を挟んで向かい合う。車が走るのは、いつも間に面した側。
// 走行はどの部分でも同じ積分器で、曲面そのものの上をたどる。見た目だけの近道はない。
const HAIR=.9,noise=(i,j,b)=>{const x=Math.sin(i*127.1+j*311.7+b*74.7)*43758.5453;return x-Math.floor(x)};
const WILD=9,GAP=2.6,WX=14,WY=11;
// 速く走ると横木がちらつくので、四本に三本を薄くする。
const minor=n=>n%4?1-.8*smooth(clamp((helm.v*PACE/100-1.7)/1)):1;
// 中心 x,y・くぼみの半径・深さ・天体の半径・高さ・種類。座標はそれぞれの膜の上のもの。
const membranes=[
 [[-2.6,2.3,1.15,.34,.2,.42,1],[2.9,-2.6,1.3,.62,.25,.52,2],[-4.9,-2.9,.95,.3,.16,.32,4],[5.6,2.9,.85,.24,.13,.27,3],[.2,-4.3,.85,.4,.11,.26,0]],
 [[-1.2,-3.2,1.2,.5,.2,.45,1],[4.9,2.9,1.2,.6,.22,.46,2],[-5.3,2.6,.9,.3,.15,.31,3],[.6,4.4,.85,.25,.13,.27,4]]
];
const PIT=[1,3.9];
// 膜 1 の座標は、x 軸のまわりに半回転して世界に置く。向きが保たれるので、左右は入れ替わらない。
const place=(b,p)=>b?[p[0],-p[1],GAP-p[2]]:p,point=(b,p)=>b?[p[0],-p[1],-p[2]]:p;
const wrap=(x,m)=>x-m*round(x/m);
function makeSheet(b){
 return {kind:'sheet',b,chart(u,v,deriv=true){
  let z=0,x=0,y=0,xx=0,xy=0;
  for(const o of membranes[b]){
   const a=wrap(u-o[0],WX),d=wrap(v-o[1],WY),k=1/(o[2]*o[2]),q=1-(a*a+d*d)*k;
   if(q<=0)continue;
   const t=o[3]*q*q;z-=t*q*q;
   if(deriv){const m=8*k*t*q,n=-48*k*k*t;x+=a*m;y+=d*m;xx+=m+n*a*a;xy+=n*a*d}
  }
  const p=place(b,[u,v,z]);
  return deriv?[p,point(b,[1,0,x]),point(b,[0,1,y]),point(b,[0,0,xx]),point(b,[0,0,xy])]:p
 }}
}
const sheets=[makeSheet(0),makeSheet(1)];
// 平らな膜から筒へ、傾きを 0 から 90 度まで滑らかに変える口。弧長 L、半径は R から a へ。
function flare(R,a){
 const n=600,rs=[R],zs=[0],angle=t=>PI/2*smooth(clamp(t));
 let mean=0;for(let i=0;i<n;i++)mean+=cos(angle((i+.5)/n))/n;
 const L=(R-a)/mean;
 for(let i=0;i<n;i++){const m=angle((i+.5)/n);rs.push(rs[i]-cos(m)*L/n);zs.push(zs[i]+sin(m)*L/n)}
 return {L,R,a,top:zs[n],at(t){
  if(t<=0)return [R-t,0,-1,0,0,0];
  if(t>=L)return [a,zs[n]+t-L,0,1,0,0];
  const x=t/L*n,i=Math.floor(x),f=x-i,s=t/L,m=angle(s),k=PI/2*6*s*(1-s)/L;
  return [mix(rs[i],rs[i+1],f),mix(zs[i],zs[i+1],f),-cos(m),sin(m),sin(m)*k,cos(m)*k]
 },find(r){let lo=0,hi=L;for(let i=0;i<26;i++){const m=(lo+hi)/2;if(this.at(m)[0]>r)lo=m;else hi=m}return lo}}
}
const X3=[1,0,0],Y3=[0,1,0],Z3=[0,0,1];
// 回転面の一点。輪の中心 c、輪の面を張る単位ベクトル n と f、半径 r とその微分。
function onRing(v,c,n,f,r,cd,rd,cdd,rdd,nd=null,ndd=null){
 const a=cos(v),b=sin(v),e=V(mul(n,a),f,-b),ev=V(mul(n,-b),f,-a);
 let du=V(cd,e,rd),dv=mul(ev,r),duu=V(cdd,e,rdd),duv=mul(ev,rd);
 if(nd){du=V(du,nd,r*a);duu=V(duu,ndd,r*a);duv=V(duv,nd,-r*b)}
 return [V(c,e,r),du,dv,duu,duv]
}
let serial=0;
// となりの膜へ抜けるワームホール。
function makeThroat(x,y){
 const f=flare(.95,.25),neck=GAP-2*f.top,S=2*f.L+neck;
 return {id:++serial,kind:'throat',f,S,mouths:[{b:0,x,y,R:f.R},{b:1,x,y:-y,R:f.R}],
  chart(u,v,deriv=true){
   const far=u>S/2,[r,z,rd,zd,rdd,zdd]=f.at(far?S-u:u),g=far?-1:1;
   const q=onRing(v,[x,y,far?GAP-z:z],X3,Y3,r,[0,0,zd],rd*g,[0,0,zdd*g],rdd);
   return deriv?q:q[0]
  },centre:u=>[x,y,clamp(u<S/2?f.at(u)[1]:GAP-f.at(S-u)[1],0,GAP)],
  locate(p,end){const d=[p[0]-x,p[1]-y],t=f.find(hypot(...d));return [end?S-t:t,-atan2(d[1],d[0])]}}
}
// 同じ膜の二点を結ぶ取っ手。筒は半円を描いて間の空間を渡る。
const SPANS=[2.4,2.7,3];
function makeArch(b,x,y,h,D){
 const f=flare(.8,.22),rho=D/2,S=2*f.L+PI*rho,e=[cos(h),sin(h),0],k=[-sin(h),cos(h),0],A=[x,y,0],B=V(A,e,D);
 const chart=(u,v,deriv=true)=>{
  let q;
  if(u<f.L){const [r,z,rd,zd,rdd,zdd]=f.at(u);q=onRing(v,[x,y,z],e,k,r,[0,0,zd],rd,[0,0,zdd],rdd)}
  else if(u>S-f.L){const [r,z,rd,zd,rdd,zdd]=f.at(S-u);q=onRing(v,[B[0],B[1],z],mul(e,-1),k,r,[0,0,-zd],-rd,[0,0,zdd],rdd)}
  else{
   const t=(u-f.L)/rho,c=cos(t),d=sin(t),n=V(mul(e,c),Z3,-d),T=V(mul(e,d),Z3,c);
   q=onRing(v,V(V(A,e,rho*(1-c)),Z3,f.top+rho*d),n,k,f.a,T,0,mul(n,1/rho),0,mul(T,-1/rho),mul(n,-1/(rho*rho)))
  }
  q[0]=place(b,q[0]);if(!deriv)return q[0];
  for(let i=1;i<5;i++)q[i]=point(b,q[i]);return q
 };
 return {id:++serial,kind:'arch',b,h,D,f,S,mouths:[{b,x,y,R:f.R},{b,x:B[0],y:B[1],R:f.R}],chart,
  centre:u=>mul(V(chart(u,0,false),chart(u,PI,false)),.5),
  locate(p,end){const q=place(b,p),d=V(q,end?B:A,-1),t=f.find(hypot(d[0],d[1]));return [end?S-t:t,-atan2(dot(d,k),dot(d,e)*(end?-1:1))]}}
}
// 深いブラックホール。長い喉の先は、となりの膜の天井に開く。
// 膜と膜のあいだの外を通るので、喉の真ん中で座標を HOP だけずらし、出口の側へつなぎ替える。喉は真ん中で太さが一定なので、継ぎ目は見えない。
const pitFlare=flare(1,.3),DEEP=16,HOP=GAP+2*pitFlare.at(DEEP/2)[1];
function makePit(x,y){
 const f=pitFlare,S=DEEP;
 return {id:'pit'+x+'/'+y,kind:'pit',f,x,y,S,hop:HOP,mouths:[{b:0,x,y,R:f.R},{b:1,x,y:-y,R:f.R}],
  chart(u,v,deriv=true){
   const far=u>S/2,[r,z,rd,zd,rdd,zdd]=f.at(far?S-u:u),g=far?-1:1;
   const q=onRing(v,[x,y,far?GAP+z:-z],X3,Y3,r,[0,0,-zd],rd*g,[0,0,-zdd*g],rdd);return deriv?q:q[0]
  },
  locate(p,end){const d=[p[0]-x,p[1]-y],t=f.find(hypot(...d));return [end?S-t:t,-atan2(d[1],d[0])]}}
}
// 喉の真ん中をはさんだ点を、基準の点と同じ側の座標にそろえる。
const lift=(p,z)=>V(p,[0,0,z]),sideOf=(p,ref)=>{const d=p[2]-ref[2];return abs(d)>HOP/2?lift(p,d>0?-HOP:HOP):p};
const alongside=(f,ref)=>{const p=sideOf(f.p,ref);return p===f.p?f:{...f,p,tires:f.tires.map(t=>sideOf(t,p))}};
function carry(car,before){
 const z=car.now.p[2]-before[2];if(abs(z)<HOP/2)return;
 const by=z>0?HOP:-HOP;
 car.tail=car.tail.map(f=>({...f,p:lift(f.p,by),tires:f.tires.map(t=>lift(t,by))}));
 for(const q of car.sparks)q.p=lift(q.p,by);
 if(W.cam)W.cam.p=lift(W.cam.p,by)
}
// 喉の真ん中では、どちらの膜も見えない。
const veil=()=>{const {site,q}=s.cars[0];return site.kind==='pit'?smooth(clamp((abs(q[0]-DEEP/2)-.4)/3)):1};
const pits=new Map();
function pitNear(x,y){
 const a=x-wrap(x-PIT[0],WX),b=y-wrap(y-PIT[1],WY),key=round(a*10)+','+round(b*10);
 if(!pits.has(key))pits.set(key,makePit(a,b));
 return pits.get(key)
}
const W={sites:[],loops:[],waves:[],mode:0,white:false,flip:0,clock:0,next:4,cam:null,last:0};
function settle(car,site,q,p,T){
 const {X,Y}=rideBasis([...q,0],site);
 car.site=site;car.q=[...q,atan2(dot(T,Y),dot(T,X))]
}
// 口の縁を越えたら、同じ点・同じ向きのまま次の座標に移る。
function crossOver(car){
 const site=car.site,[u,v]=car.q;
 if(site.kind==='sheet'){
  const b=site.b,list=[pitNear(u,b?-v:v),...W.sites];
  for(const o of list){
   if(o.kind!=='pit'&&o.state!=='open')continue;
   for(const [i,m] of o.mouths.entries()){
    if(m.b!==b||hypot(u-m.x,v-m.y)>=m.R-1e-6)continue;
    const f=trackPoint(car.q,site,0);settle(car,o,o.locate(f.p,i),f.p,f.T);return true
   }
  }
 }else if(u<0||u>site.S){
  const f=trackPoint(car.q,site,0),m=site.mouths[u<0?0:1],q=place(m.b,f.p);
  settle(car,sheets[m.b],[q[0],q[1]],f.p,f.T);return true
 }
 return false
}
const clearOf=(b,x,y,R,skip)=>membranes[b].every(o=>hypot(wrap(x-o[0],WX),wrap(y-o[1],WY))>o[2]+R)&&hypot(wrap(x-PIT[0],WX),wrap(y-(b?-PIT[1]:PIT[1]),WY))>1+R&&W.sites.every(o=>o===skip||o.mouths.every(m=>m.b!==b||hypot(x-m.x,y-m.y)>m.R+R));
const fits=o=>o.mouths.every(m=>clearOf(m.b,m.x,m.y,m.R));
function open(o,from=1,life=16+randomStar()*14){
 Object.assign(o,{state:'fly',t:0,g:0,lam:0,pinch:0,snap:0,from,life,phase:randomStar()*TAU});
 W.sites.push(o);if(gl)gl.upload(o);return o
}
const occupied=(o,margin=.1)=>s.cars.some(c=>c.site===o||c.site.kind==='sheet'&&o.mouths.some(m=>m.b===c.site.b&&hypot(c.q[0]-m.x,c.q[1]-m.y)<m.R+margin));
// 重力波。口が開く・切れるときに、膜の上を輪になって広がる。
function wave(b,x,y,size=1){W.waves.push({b,x,y,t:0,size});if(W.waves.length>6)W.waves.shift()}
const waveAt=(o,i,k)=>{const m=o.mouths[i];wave(m.b,m.x,m.y,k)};
function growSite(o,dt){
 o.t+=dt;
 if(o.state==='fly'){
  o.lam=min(1,o.t/1.5);
  if(o.lam===1){o.state='grow';o.t=0;waveAt(o,1-o.from,.8)}
 }else if(o.state==='grow'){
  if(!occupied(o))o.g=min(1,o.g+dt/1.5);
  if(o.g===1){o.state='open';o.t=0;waveAt(o,0,1);waveAt(o,1,1)}
 }else if(o.state==='open'){
  if(o.t>o.life&&!occupied(o,.35)){o.state='pinch';o.t=0}
 }else if(o.state==='pinch'){
  o.pinch=min(1,o.t/1.5);
  if(o.pinch===1){
   o.state='snap';o.t=0;waveAt(o,0,1.5);waveAt(o,1,1.5);
   const c=o.centre(o.S/2);for(const d of [-1,1])W.loops.push({p:c,v:[.5*d,.35*d*cos(o.phase),.16*d],r:.17,age:0,life:7,phase:o.phase+d,spin:unit([.3,d,.7])})
  }
 }else if(o.state==='snap'){o.snap=min(1,o.t/1.1);if(o.snap===1)o.state='gone'}
}
function freeLoop(c){
 const a=randomStar()*TAU,d=2+randomStar()*7;
 return {p:[c[0]+d*cos(a),c[1]+d*sin(a),.4+randomStar()*(GAP-.8)],v:[randomStar()-.5,randomStar()-.5,(randomStar()-.5)*.5].map(x=>x*.9),r:.07+.1*randomStar(),age:0,life:9+9*randomStar(),phase:randomStar()*TAU,spin:unit([randomStar()-.5,randomStar()-.5,randomStar()])}
}
function wildWorld(dt){
 W.clock+=dt;
 const car=s.cars[0],c=car.now.p;
 for(const o of W.sites)growSite(o,dt);
 for(const o of W.sites)if(o.state==='gone'||o.state!=='open'&&norm(V(o.centre(0),c,-1))>26||norm(V(o.centre(0),c,-1))>26&&!occupied(o)){o.dead=true;if(gl)gl.drop(o)}
 W.sites=W.sites.filter(o=>!o.dead);
 for(const v of W.waves)v.t+=dt;W.waves=W.waves.filter(v=>v.t<7);
 for(const l of W.loops){l.age+=dt;l.p=V(l.p,l.v,dt);if(l.p[2]<.18&&l.v[2]<0||l.p[2]>GAP-.18&&l.v[2]>0)l.v[2]*=-1}
 W.loops=W.loops.filter(l=>l.age<l.life);while(W.loops.length<7)W.loops.push(freeLoop(c));
 // 遠くで勝手に生まれるもの。車の少し先の、空いている場所を探す。
 if((W.next-=dt)<0&&W.sites.length<6){
  W.next=2.2+randomStar()*2.6;
  for(let i=0;i<14;i++){
   const a=atan2(car.now.T[1],car.now.T[0])+(randomStar()-.5)*3.6,d=2.6+randomStar()*6.5,b=+(randomStar()<.35),q=place(b,[c[0]+d*cos(a),c[1]+d*sin(a),0]);
   const o=randomStar()<.55?makeThroat(q[0],b?-q[1]:q[1]):makeArch(b,q[0],q[1],randomStar()*TAU,SPANS[Math.floor(randomStar()*3)]);
   if(fits(o)){open(o,+(randomStar()<.5));break}
  }
 }
 W.flip+=clamp(+W.white-W.flip,-dt/1.4,dt/1.4)
}
// 車の進む先に弦を飛ばす。面に沿った直線の上で、口が開く時間を見込んで場所を選ぶ。
function callString(arch){
 const car=s.cars[0];if(car.site.kind!=='sheet')return false;
 const b=car.site.b,start=1.35+helm.v*PACE*.034;
 let q=car.q.slice(0,3),gone=0;
 for(let d=start;d<start+5;d+=.15){
  while(gone<d){q=evolve(q,sheets[b],100,100,.05);gone+=.05}
  const [x,y,h]=q;
  for(const D of arch?[2.7,2.4,3]:[0])for(const turnBy of arch?[0,.35,-.35,.8,-.8]:[0]){
   const o=arch?makeArch(b,x,y,h+turnBy,D):makeThroat(x,b?-y:y);
   if(fits(o)){open(o,arch?0:1-b,24);return true}
  }
 }
 return false
}
function launchWild(){
 for(const o of W.sites)if(gl)gl.drop(o);
 Object.assign(W,{sites:[],loops:[],waves:[],clock:0,next:3,cam:null});
 starsSeed=2167;
 const car={site:sheets[0],q:[0,0,.012],tail:[],sparks:[],until:[.02,.04]};
 car.now=trackPoint(car.q,car.site,0);car.tail.push(car.now);s.cars=[car];s.double=false;s.spin=s.fling=null,s.orbit=s.pitch=0;
 const first=open(makeThroat(4.3,0),1,30);first.t=.5;
 const spare=[makeArch(0,-3,-.6,2.6,2.7),makeThroat(7.7,.3),makeArch(1,1.5,.4,.4,2.7)];
 for(const [i,o] of spare.entries())if(fits(o)){open(o,0,14+i*6);if(i<2){o.state='open';o.lam=o.g=1}}
 while(W.loops.length<7)W.loops.push(freeLoop([0,0,0]))
}
// まっすぐ走り続けた道のりと、曲がらずに口を抜けたことを覚える。
function passage(car,straight){
 const site=car.site;
 if(!straight)s.from=s.dist;
 if(site.kind!=='sheet'){if(!s.hole)s.hole={d:s.dist,b:s.home??0,site};return}
 const h=s.hole;s.hole=null;s.home=site.b;
 if(!h||(s.from??0)>h.d)return;
 if(h.site.kind==='arch'){if(s.dist-h.d>h.site.S*.8)arrive('一度も曲がらずに、同じ宇宙の別の場所へ')}
 else arrive('一度も曲がらずに、'+(h.b===site.b?'入ってきた口へ戻った':site.b?'となりの宇宙へ':'元の宇宙へ戻った'))
}
function arrive(text){set('passed',text);s.said=s.dist;s.saidAt=s.age;$('passed').dataset.on='';announce(text)}
function wildAdvance(dt){
 const [l,r]=speeds,k=PACE;
 wildWorld(dt);
 for(const car of s.cars){
  if(l||r){
   const n=max(1,Math.ceil(dt/.01));
   const ds=(l+r)*k*dt/200/n;
   for(let i=0;i<n;i++){
    car.q=evolve(car.q,car.site,l*k,r*k,dt/n);const crossed=crossOver(car),d=s.dist+ds*(i+1);
    // 描く間隔が空いても、轍は細かく刻む。急な旋回で角ばらない。
    if(!crossed&&car.site.kind!=='pit'&&i<n-1&&d-car.tail.at(-1).d>.035){const f=trackPoint(car.q,car.site,d);f.site=car.site;f.free=l===r;car.tail.push(f)}
   }
   s.l+=l*k*dt/100;s.r+=r*k*dt/100;s.dist=(s.l+s.r)/2;
   const before=car.now.p;car.now=trackPoint(car.q,car.site,s.dist);car.now.site=car.site;car.now.free=l===r;carry(car,before);passage(car,l===r);
   if(s.dist-car.tail[car.tail.length-1].d>.035)car.tail.push(car.now);
   while(car.tail.length>1&&car.tail[0].d<s.dist-13)car.tail.shift()
  }
  sprinkle(car,dt,l*k*.5,r*k*.5)
 }
}
// カメラ。車の法線を上、進行方向を前とする枠を、少し遅れて追わせる。膜を渡ると枠ごと裏返る。
function wildCamera(dt){
 const f=s.cars[0].now,car=s.cars[0],site=car.site,V0=speeds.reduce((a,b)=>a+b)*PACE/200;
 let m=W.cam;
 const fresh=!m;if(fresh)m=W.cam={U:f.N,F:f.T,D:3.6,lift:.4,yaw:.5,f:430,ahead:.3,p:f.p};
 const ease=k=>fresh?1:1-exp(-dt*k);
 const mode=W.mode,far=mode===2,eye=false;
 // 大きく裏返るときも、必ず進行方向のまわりを回る。
 let U=V(m.U,V(f.N,m.U,-1),ease(eye?9:far?.9:1.7+V0*1.9));if(norm(U)<.05)U=f.side;m.U=unit(U);
 let F=V(m.F,V(f.T,m.F,-1),ease(eye?12:far?.7:1.5+V0*2.1));F=V(F,m.U,-dot(F,m.U));if(norm(F)<.05)F=cross(m.U,f.side);m.F=unit(F);
 const pit=site.kind==='pit',beyond=pit&&car.q[0]>DEEP/2,inTube=site.S&&!pit?sin(PI*clamp(car.q[0]/site.S)):0,fall=pit?smooth(clamp(min(car.q[0],DEEP-car.q[0])/2.4)):0;
 // 筒を上るときは横へ回り込み、二枚の膜を画面に入れる。穴の中では寄って、画角を広げる。
 const goal=eye?{D:0,lift:0,yaw:0,f:300-V0*22,ahead:1}:far?{D:5.6,lift:.13,yaw:.95,f:470,ahead:0}:
  {D:mix(2.3+V0*.42+inTube*1.5,1.05,fall),lift:mix(.36-.08*inTube,.2,fall),yaw:.72*inTube,f:mix(440-V0*62,270,fall),ahead:mix(.42,.3,fall)};
 for(const k in goal)m[k]=mix(m[k],goal[k],ease(k==='f'?3:2.2));
 if(!viewDrag&&play&&V0&&!far){s.orbit*=exp(-dt*.5);s.pitch*=exp(-dt*.5)}
 const yaw=eye?s.orbit:m.yaw+s.orbit,lift=clamp(m.lift+s.pitch,-.1,1.35),R0=cross(m.F,m.U);
 const dir=V(mul(m.F,cos(yaw)),R0,sin(yaw));
 let pos,look;
 if(eye){pos=V(V(f.p,f.N,.21),f.T,-.02);look=V(mul(dir,cos(s.pitch-.13)),m.U,sin(s.pitch-.13))}
 else{
  const aim=V(V(f.p,m.F,m.ahead),m.U,.14+far*.3);
  pos=V(V(aim,dir,-m.D*cos(lift)),m.U,m.D*sin(lift));
  // 間の空間から出ない。穴の中だけは膜の下までついていく。
  if(!beyond)pos[2]=min(pos[2],GAP-.13);
  if(!pit||beyond)pos[2]=max(pos[2],.13);
  look=V(aim,pos,-1)
 }
 m.p=fresh||eye?pos:V(m.p,V(pos,m.p,-1),ease(13));
 if(!eye)look=V(V(V(f.p,m.F,m.ahead),m.U,.14+far*.3),m.p,-1);
 const Z=unit(look);let R=cross(Z,m.U);if(norm(R)<.02)R=cross(Z,m.F);R=unit(R);
 const Y=cross(R,Z);
 W.view={p:m.p,R,U:Y,Z,f:m.f};
}
const seen=p=>{const c=W.view,d=V(p,c.p,-1),z=dot(d,c.Z),q=c.f/max(z,.02);return [300+q*dot(d,c.R),222-q*dot(d,c.U),z]};
const facing=v=>[dot(v,W.view.R),-dot(v,W.view.U),-dot(v,W.view.Z)];
const skins={wh:null};
function whiteHole(c,r){
 c.save();c.translate(320,320);
 const g=c.createRadialGradient(0,0,r*.4,0,0,r*4.4);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.2,'rgba(200,240,255,.6)');g.addColorStop(1,'rgba(160,210,255,0)');
 c.fillStyle=g;c.fillRect(-320,-320,640,640);c.strokeStyle='#e9fbff';
 for(let k=0;k<54;k++){const a=k*2.399,l=2+1.9*((k*.618)%1);c.globalAlpha=.55;c.lineWidth=2.2;c.beginPath();c.moveTo(cos(a)*r*1.1,sin(a)*r*1.1);c.lineTo(cos(a)*r*l,sin(a)*r*l);c.stroke()}
 c.globalAlpha=1;c.fillStyle='#fff';c.beginPath();c.arc(0,0,r,0,TAU);c.fill();
 c.setLineDash([13,10]);c.lineWidth=4;c.beginPath();c.arc(0,0,r*1.75,0,TAU);c.stroke();c.restore()
}
// 描画は WebGL2。頂点の計算を GPU に任せ、膜は見える区画の頂点番号だけを送り直す。
let gl=null,buildingGL=null,preparedGL=null,glScheduled=false;
const bulk=document.createElement('canvas');bulk.id='bulk';bulk.setAttribute('aria-hidden','true');
bulk.addEventListener('webglcontextlost',e=>{e.preventDefault();gl=false;buildingGL=preparedGL=null});
bulk.addEventListener('webglcontextrestored',()=>{gl=null;dirty=true});
land.after(bulk);
// 速さは100 m/sを1とする走行座標。停止・動きの軽減時には点だけ残す。
function trailLength(speed,onboard){
 return speed*(.034+.106*smooth(clamp(speed/(TOP*PACE/100))))*(onboard?1:.25)
}
function* setupGL(){
 // 細い格子はフラグメント側で平滑化。小画面では多重サンプルを避ける。
 const compact=innerWidth<760;
 const g=bulk.getContext('webgl2',{antialias:!compact,alpha:false,powerPreference:'high-performance'});
 if(!g)return null;
 yield;
 const head='#version 300 es\nprecision highp float;\nuniform vec3 uP,uR,uU,uZ;uniform vec2 uLens;uniform float uT;const float H='+GAP.toFixed(3)+',PI=3.14159265;\n';
 const see='vec4 see(vec3 p){vec3 d=p-uP;float z=dot(d,uZ);return vec4(dot(d,uR)*uLens.x,dot(d,uU)*uLens.y,z*1.0012-.06,z);}\n';
 const tone='const vec3 TEAL=vec3(.36,.80,.76),VIO=vec3(.72,.58,.98),GOLD=vec3(1.,.80,.46);float line(float x,float w){float d=fwidth(x);return (1.-smoothstep(w-.5,w+.5,abs(fract(x-.5)-.5)/max(d,1e-5)))*(1.-smoothstep(.22,.55,d));}\n';
 // 先に全プログラムのリンクを依頼し、個々のコンパイル完了を待たない。
 const link=(vs,fs)=>{
  const p=g.createProgram();
  for(const [t,src] of [[g.VERTEX_SHADER,see+vs],[g.FRAGMENT_SHADER,fs]]){
   const h=g.createShader(t);g.shaderSource(h,head+src);g.compileShader(h);g.attachShader(p,h);g.deleteShader(h)
  }
  g.linkProgram(p);
  return {p,fs}
 };
 const finish=pr=>{
  const {p}=pr;
  if(!g.getProgramParameter(p,g.LINK_STATUS)){
   const logs=g.getAttachedShaders(p).map(h=>g.getShaderInfoLog(h)).join('\n');
   throw Error(g.getProgramInfoLog(p)+logs)
  }
  const at=pr.at={},count=g.getProgramParameter(p,g.ACTIVE_UNIFORMS);
  for(let i=0;i<count;i++){const n=g.getActiveUniform(p,i).name;at[n.replace('[0]','')]=g.getUniformLocation(p,n)}
  return pr
 };
 const make=(vs,fs)=>finish(link(vs,fs));
 const sky=link('in vec2 a;out vec3 ray;void main(){gl_Position=vec4(a,.9999,1.);ray=uZ+uR*a.x/uLens.x+uU*a.y/uLens.y;}',
 `in vec3 ray;out vec4 o;void main(){vec3 r=normalize(ray);float h=abs(r.z),a=atan(r.y,r.x);
  float w=.5+.5*sin(a*2.+.7*sin(a*3.+uT*.03)),b=.5+.5*sin(a*3.-1.3);
  vec3 c=vec3(.012,.018,.035)+mix(vec3(.13,.42,.44),vec3(.42,.24,.58),w)*(.50*exp(-h*11.)+.13*exp(-h*3.))+vec3(.95,.52,.30)*.22*b*exp(-h*26.);
  o=vec4(c,1.);}`);
 // 空間に固定した光。目と光の距離によって、同じ速さでも残光の長さが変わる。
 // 手前と奥の端をそれぞれ透視投影し、見回しても車の本当の進行方向を使う。
 const grains=link(`in vec4 seed;uniform vec2 uPixels;uniform vec3 uTrail;
 out vec2 local;out vec3 tint;out float shine;
 void main(){
  vec3 p=seed.xyz*vec3(10.,10.,H);
  p.xy+=10.*floor((uP.xy-p.xy)*.1+.5);
  vec3 d=p-uP;
  float r=length(d),z=dot(d,uZ);
  if(z<.09||r>5.){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec4 a=see(p),b=see(p+uTrail*(.75+.55*seed.w));
  vec2 delta=(b.xy/max(b.w,.06)-a.xy/a.w)*uPixels*.5;
  float len=length(delta);
  vec2 axis=len>.001?delta/len:vec2(1.,0.);
  float t=float((gl_VertexID%4)/2),side=float(gl_VertexID%2)*2.-1.;
  float width=(.84+1.66*seed.w*seed.w)*max(.66,uPixels.y/785.);
  float run=min(len,.18*uPixels.y);
  vec2 shift=axis*(t*(run+2.*width)-width)+vec2(-axis.y,axis.x)*side*width;
  gl_Position=a;gl_Position.xy+=2.*shift/uPixels*a.w;
  local=vec2(t,side);
  float motion=smoothstep(.5,4.,run);
  tint=mix(vec3(.59,.86,1.),vec3(1.,.85,.56),smoothstep(.69,.98,seed.w));
  shine=(.38+.62*seed.w)*smoothstep(.12,.68,z)*(1.-smoothstep(2.,5.,r));
  shine*=.46+.63*motion;
 }`,`in vec2 local;in vec3 tint;in float shine;out vec4 o;
 void main(){
  float x=local.x,y=local.y;
  float glow=exp(-y*y*5.)*smoothstep(0.,.12,x)*(1.-x)*(1.-x);
  o=vec4(tint*glow*shine,0.);
 }`);
 const sheet=link(`in vec2 a;uniform vec2 uC;uniform float uB;uniform vec4 uWell[5];uniform vec4 uWave[6];uniform float uSize[6];uniform vec4 uHole[14];uniform vec3 uCar;uniform vec3 uTint[5];uniform highp int uCount;out vec3 warm;out vec2 q;out float dist,deep,rip;
 vec2 wrap(vec2 d){return d-vec2(${WX}.,${WY}.)*floor(d/vec2(${WX}.,${WY}.)+.5);}
 void main(){q=uC+a;deep=0.;warm=vec3(0.);for(int i=0;i<5;i++){vec2 d=wrap(q-uWell[i].xy);warm+=uTint[i]*.34*exp(-dot(d,d)/max(.01,uWell[i].z*uWell[i].z*.32));float k=max(0.,1.-dot(d,d)/max(1e-4,uWell[i].z*uWell[i].z));deep+=uWell[i].w*k*k*k*k;}
  rip=0.;for(int i=0;i<6;i++){vec4 v=uWave[i];if(v.z<0.)continue;vec2 d=q-v.xy;float r=length(d),x=r-v.z*1.7;rip+=uSize[i]*.13*exp(-v.z*.42)*exp(-x*x*2.2)*sin(x*7.)*cos(2.*atan(d.y,d.x));}
  for(int i=0;i<uCount;i++)if(uHole[i].z>0.)rip*=smoothstep(0.,.7,length(q-uHole[i].xy)-uHole[i].z);
  if(uCar.z>.5)rip*=smoothstep(.1,1.,length(q-uCar.xy));
  float z=-deep+rip;vec3 p=uB>.5?vec3(q.x,-q.y,H-z):vec3(q,z);dist=length(p-uP);gl_Position=see(p);}`,
 tone+`in vec2 q;in float dist,deep,rip;uniform float uB;uniform vec4 uHole[14];uniform highp int uCount;uniform vec2 uPit;uniform float uVeil;in vec3 warm;out vec4 o;
 vec2 wrap(vec2 d){return d-vec2(${WX}.,${WY}.)*floor(d/vec2(${WX}.,${WY}.)+.5);}
 float hash(vec2 p){p=fract(p*vec2(127.31,311.71));p+=dot(p,p+34.23);return fract(p.x*p.y);}
 float stars(vec2 p,float n){p*=n;vec2 i=floor(p),f=fract(p)-.5;float h=hash(i);if(h<.62)return 0.;vec2 k=vec2(hash(i+7.3),hash(i+19.1))-.5;float r=.018+.045*pow(hash(i+3.7),4.);float d=length(f-k*.7),w=max(fwidth(p.x)+fwidth(p.y),1e-4);return (1.-smoothstep(r*.22,r+w*.63,d))*min(1.,r/w*1.6);}
 void main(){vec2 s=q;float rim=0.;
  for(int i=0;i<uCount;i++){vec4 h=uHole[i];if(h.z<=0.)continue;vec2 d=q-h.xy;float r=length(d);if(r<h.z)discard;rim+=exp(-(r-h.z)*7.)*h.w;s-=d*(h.z*h.z*1.5)/max(r*r,.01)*exp(-max(0.,r-h.z)*.8);}
  vec2 e=wrap(q-uPit);float r1=length(e);if(r1<1.)discard;float hot=exp(-(r1-1.)*3.2);s-=e*1.9/(r1*r1)*exp(-max(0.,r1-1.)*.6);
  float fog=uVeil*exp(-dist*.135)*smoothstep(0.,.35,dist);vec3 t=uB>.5?VIO:TEAL;
  float detail=1.-smoothstep(.45,3.9,dist),coarse=1.-smoothstep(1.35,7.8,dist);
  float fine=max(line(q.x*2.5,.52),line(q.y*2.5,.52));
  float major=max(line(q.x*.5,.83),line(q.y*.5,.83));
  float a=max(fine*(.035+.36*detail),major*(.045+.58*coarse));
  a=max(a,line(deep*14.,.6)*smoothstep(.01,.04,deep)*.68);
  vec3 c=t*a*(.76+.8*smoothstep(0.,.05,abs(rip)));
  c+=warm;
  float st=stars(s,2.3)+.55*stars(s+4.7,4.9);c+=mix(vec3(1.),t,.4)*st*.94;
  c+=GOLD*rim*.55+mix(vec3(1.,.42,.16),vec3(.62,.50,1.),uB)*hot*.8+GOLD*min(1.,abs(rip)*9.)*a*1.3;
  float body=.40+.25*smoothstep(0.,.3,deep);o=vec4(c*fog,body*fog);}`);
 const tube=link(`in vec3 aC,aE,aN;in vec2 aS;uniform vec4 uForm;uniform float uLam,uFrom,uLen,uPinch,uSnap;uniform vec3 uShift;uniform vec2 uYaw;uniform float uB;out vec3 n,wp;out vec2 sv;out float dist,cutA;
 void main(){float r=length(aE),x=aS.x/uLen,thin=.10*(1.+.16*sin(3.*aS.y+uT*9.+uForm.x)+.10*sin(2.*aS.y-uT*13.));
  float k=mix(min(thin,r),r,uForm.y);float mid=(x-.5)*uLen;k*=1.-uPinch*exp(-mid*mid*1.6)*(uPinch>.99?1.:.985);
  vec3 p=aC+aE/max(r,1e-5)*k;mat2 m=mat2(uYaw.x,uYaw.y,-uYaw.y,uYaw.x);p.xy=m*p.xy;p+=uShift;n=vec3(m*aN.xy,aN.z);if(uB>.5){p=vec3(p.x,-p.y,H-p.z);n.yz=-n.yz;}wp=p;sv=aS;float y=uFrom>.5?1.-x:x;cutA=uLam-y;if(uSnap>0.)cutA=min(cutA,abs(x-.5)-.5*uSnap);dist=length(p-uP);gl_Position=see(p);}`,
 tone+`in vec3 n,wp;in vec2 sv;in float dist,cutA;uniform vec4 uForm;uniform float uKind,uLen,uLam,uSnap,uB,uVeil;out vec4 o;
 void main(){if(cutA<0.)discard;vec3 e=normalize(uP-wp);float f=1.-abs(dot(normalize(n),e)),x=sv.x/uLen,fog=exp(-dist*.11);
  vec3 a=uB>.5?VIO:TEAL,b=uKind<.5?VIO:a,t=mix(a,b,smoothstep(.12,.88,x));
  float along=sv.x+uForm.z,l=max(line(along*5.,.6)*.7,line(sv.y*12./(2.*PI),.6)*.55);l=max(l,line(along,1.)*1.);
  float edge=pow(f,2.4);
  if(uKind>1.5){float far=step(uLen*.5,sv.x),d=min(sv.x,uLen-sv.x);t=mix(mix(vec3(1.,.50,.20),vec3(.72,.58,.98),far),mix(vec3(.62,.16,.22),vec3(.34,.24,.66),far),smoothstep(.2,2.6,d));t=mix(t,vec3(.30,.34,.62),smoothstep(3.,9.,d));
   float hot=exp(-abs(d-.9)*3.);vec3 c=t*(l*.9+edge*.35)+mix(vec3(1.,.72,.42),vec3(.80,.74,1.),far)*hot*(.35+.25*sin(sv.y*3.-uT*4.+d*9.));float w=exp(-dist*.16);o=vec4(c*w,min(1.,w*1.8));return;}
  float head=exp(-cutA*uLen*7.)*(1.-uForm.y)*step(uLam,1.2);
  vec3 c=t*(l*.85+edge*1.15+.05)+GOLD*(head*1.6+(1.-uForm.y)*.16)+GOLD*exp(-max(0.,cutA)*uLen*5.)*step(.001,uSnap);
  c+=GOLD*.34*uForm.y*exp(-min(sv.x,uLen-sv.x)*6.);float body=mix(.18,.52,uForm.y);o=vec4(c*fog,body*fog)*smoothstep(.12,.9,dist)*uVeil;}`);
 const ribbon=link('in vec3 a;in vec4 b;in float c;out vec4 k;out float x;void main(){k=b;x=c;gl_Position=see(a);}',
 'in vec4 k;in float x;out vec4 o;void main(){float s=k.a>=2.?exp(-x*x*5.):smoothstep(1.,.75,abs(x));float a=k.a>=2.?k.a-2.:k.a;o=vec4(k.rgb*s*a,k.a>=2.?0.:s*a);}');
 const card=link('in vec2 a;uniform vec3 uO;uniform float uSize;out vec2 t;void main(){t=a*.5+.5;vec4 c=see(uO),e=see(uO+normalize(uP-uO)*min(uSize*.217,length(uP-uO)*.6));c.xy+=a*uSize*uLens;c.z=e.z/e.w*c.w;gl_Position=c;}',
 'in vec2 t;uniform sampler2D uTex,uTex2;uniform float uMix,uA;out vec4 o;void main(){vec2 q=vec2(t.x,1.-t.y);o=mix(texture(uTex,q),texture(uTex2,q),uMix)*uA;}');
 yield;
 for(const pr of [sky,grains,sheet,tube,ribbon,card])finish(pr);
 yield;
 const array=(data,prog,parts,use=g.STATIC_DRAW)=>{
  const vao=g.createVertexArray(),buf=g.createBuffer();g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,buf);if(data)g.bufferData(g.ARRAY_BUFFER,data,use);
  const step=parts.reduce((a,[,n])=>a+n,0)*4;let off=0;
  for(const [name,n] of parts){const i=g.getAttribLocation(prog.p,name);if(i>=0){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,g.FLOAT,false,step,off)}off+=n*4}
  return {vao,buf}
 };
 const indexed=(o,idx)=>{o.idx=g.createBuffer();g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,o.idx);g.bufferData(g.ELEMENT_ARRAY_BUFFER,idx,g.STATIC_DRAW);o.n=idx.length;return o};
 const lattice=(rows,cols)=>{const q=[];for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const a=i*(cols+1)+j,b=a+cols+1;q.push(a,b,a+1,a+1,b,b+1)}return new Uint16Array(q)};
 const quad=new Float32Array([-1,-1,1,-1,-1,1,1,1]),skyQuad=array(quad,sky,[['a',2]]),cardQuad=array(quad,card,[['a',2]]);
 // 乱数列は既存の星空から一度だけ取得。走行中の粒ごとの配列生成は不要。
 // 一枚のメッシュにまとめ、粒ごとの小さな描画を避ける。
 const grainCount=1080,seeds=new Float32Array(grainCount*16),faces=new Uint16Array(grainCount*6);
 for(let i=0;i<grainCount;i++){
  const k=i*4;
  for(let j=0;j<4;j++)seeds.set(dust[i],(k+j)*4);
  faces.set([k,k+1,k+2,k+2,k+1,k+3],i*6)
 }
 const fieldStars=indexed(array(seeds,grains,[['seed',4]]),faces);
 // 車の足元ほど細かく、遠くほど粗い円盤。
 yield;
 const platter=(rings,spokes)=>{const disc=[];for(let i=0;i<=rings;i++){const t=i/rings,r=7*t+33*t**4;for(let j=0;j<=spokes;j++)disc.push(r*cos(j*TAU/spokes),r*sin(j*TAU/spokes))}
  // 円盤を小区画に分け、曲げる前の全頂点を囲う。隣の区画と境界を共有する。
  const patches=[],indices=lattice(rings,spokes),block=8;
  for(let i=0;i<rings;i+=block){
   const end=min(i+block,rings),row=[];
   for(let j=0;j<spokes;j+=block){
    const right=min(j+block,spokes),slices=[];
    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
    for(let u=i;u<=end;u++)for(let v=j;v<=right;v++){
     const k=2*(u*(spokes+1)+v),x=disc[k],y=disc[k+1];
     x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y)
    }
    for(let u=i;u<end;u++)slices.push(indices.subarray(6*(u*spokes+j),6*(u*spokes+right)));
    row.push({x0,x1,y0,y1,slices,skip:false})
   }
   patches.push({i,end,row})
  }
  const mesh=array(new Float32Array(disc),sheet,[['a',2]]);
  g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,g.createBuffer());
  return {...mesh,patches,visible:new Uint16Array(indices.length)}
 };
 // see() と同じ視錐台。箱が一つの面の外に完全に出るときだけ省く。
 const clipPlanes=c=>[c.Z,V(c.Z,c.R,lens[0]),V(c.Z,c.R,-lens[0]),V(c.Z,c.U,lens[1]),V(c.Z,c.U,-lens[1])];
 const outside=(planes,x0,x1,y0,y1,z0,z1)=>{
  for(const [x,y,z] of planes){
   if(x*(x<0?x0:x1)+y*(y<0?y0:y1)+z*(z<0?z0:z1)<-.01)return true
  }
  return false
 };
 const depths=membranes.map(ms=>ms.reduce((sum,m)=>sum+m[3],0));
 function drawPlate(plate,planes,b,sizes){
  // くぼみの各係数は [0,1]、波の振幅は最大 .13 × size。膜1は y,z を反転。
  const rip=sizes.reduce((sum,r)=>sum+.13*abs(r),0),z=(b?GAP:0)-W.view.p[2];
  const low=z-rip-(b?0:depths[b]),high=z+rip+(b?depths[b]:0);
  const {patches,visible}=plate;
  let count=0;
  for(const {i,end,row} of patches){
   for(const p of row)p.skip=outside(planes,p.x0,p.x1,b?-p.y1:p.y0,b?-p.y0:p.y1,low,high);
   // 半透明なので、残す三角形の順番も元の格子のままにする。
   for(let u=i;u<end;u++){
    for(const p of row)if(!p.skip){
     const part=p.slices[u-i];visible.set(part,count);count+=part.length
    }
   }
  }
  if(!count)return;
  g.bufferData(g.ELEMENT_ARRAY_BUFFER,visible,g.STREAM_DRAW,0,count);
  g.drawElements(g.TRIANGLES,count,g.UNSIGNED_SHORT,0)
 }
 // 小さなミラーには、目の粗い面で足りる。
 const wideplate=platter(132,120);
 yield;
 const smallplate=platter(64,64);
 yield;
 const NU=compact?44:88,NV=compact?20:40,tubeIdx=lattice(NU,NV),tubeParts=[['aC',3],['aE',3],['aN',3],['aS',2]];
 const tubeMesh=(chart,centre,u0,u1,pitch=t=>t)=>{
  const d=new Float32Array((NU+1)*(NV+1)*11);
  let k=0;
  for(let i=0;i<=NU;i++){
   const u=mix(u0,u1,pitch(i/NU)),c=centre(u);
   for(let j=0;j<=NV;j++){
    const v=j*TAU/NV,[p,a,b]=chart(u,v),n=unit(cross(a,b));
    for(let h=0;h<3;h++){d[k+h]=c[h];d[k+h+3]=p[h]-c[h];d[k+h+6]=n[h]}
    d[k+9]=u;d[k+10]=v;k+=11
   }
  }
  return indexed(array(d,tube,tubeParts),tubeIdx)
 };
 // 筒の形は数種類しかない。最初に作り、動かして使い回すので、生まれる瞬間にも止まらない。
 const model=makeThroat(0,0),throatMesh=tubeMesh(model.chart,model.centre,0,model.S);
 const archMeshes=new Map();
 for(const D of SPANS){
  yield;
  const o=makeArch(0,0,0,0,D);
  archMeshes.set(D,tubeMesh(o.chart,o.centre,0,o.S))
 }
 yield;
 // 入口側の座標で、出口まで一本につないだ喉。両端の口の丸みに、輪を多く割り当てる。
 const pit0=makePit(0,0),down=p=>lift(p,-HOP),pitChart=(u,v)=>{const q=pit0.chart(u,v);if(u>DEEP/2)q[0]=down(q[0]);return q};
 const pitMesh=tubeMesh(pitChart,u=>{const z=-pitFlare.at(min(u,DEEP-u))[1];return [0,0,u>DEEP/2?GAP-HOP-z:z]},0,DEEP,t=>t<.4?t*.3125:t>.6?1-(1-t)*.3125:mix(.125,.875,(t-.4)*5));
 yield;
 const strip=array(null,ribbon,[['a',3],['b',4],['c',1]]);
 const texture=paintIt=>{const c=document.createElement('canvas');c.width=c.height=640;paintIt(c.getContext('2d'));const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,c);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);for(const w of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,w,g.CLAMP_TO_EDGE);return t};
 const skin=[];
 for(let k=0;k<5;k++){
  skin.push(texture(c=>orb(c,320,320,69.5,k,1,null)));
  yield
 }
 const white=texture(c=>whiteHole(c,69.5));
 g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);
 const tints=halo.map(h=>h.split(',').map(x=>x/255));
 // 帯の頂点は、使い回す一つの配列に直に書く。毎コマ新しい配列を作らないので、掃除の引っかかりが出ない。
 let vb=new Float32Array(8*24000),vn=0,quality=1,lens=[1,1];
 const sampleFrame=membraneSampler(),watch={was:0,from:0,done:false};
 const use=pr=>{const c=W.view;g.useProgram(pr.p);const a=pr.at;a.uP&&g.uniform3fv(a.uP,c.p);a.uR&&g.uniform3fv(a.uR,c.R);a.uU&&g.uniform3fv(a.uU,c.U);a.uZ&&g.uniform3fv(a.uZ,c.Z);a.uLens&&g.uniform2fv(a.uLens,lens);a.uT&&g.uniform1f(a.uT,W.clock);return a};
 const band=(pts,widthOf,sideOf,color)=>{
  // 帯を三角形の列にする。切れ目は面積 0 の三角形でつなぐ。
  if(vn+16*pts.length+24>vb.length){const old=vb;vb=new Float32Array(2*vb.length+32*pts.length);vb.set(old)}
  const start=vn>0;if(start){vb.copyWithin(vn,vn-8,vn);vn+=8}
  for(let i=0;i<pts.length;i++){
   const p=pts[i],h=sideOf(i),m=widthOf(i),c=color(i),from=vn;
   for(let e=1;e>-2;e-=2){vb[vn++]=p[0]+e*m*h[0];vb[vn++]=p[1]+e*m*h[1];vb[vn++]=p[2]+e*m*h[2];vb[vn++]=c[0];vb[vn++]=c[1];vb[vn++]=c[2];vb[vn++]=c[3];vb[vn++]=-e;
    if(e>0&&i===0&&start){vb.copyWithin(vn,from,from+8);vn+=8}}
  }
 };
 // 横木一つ分ずつ、模様を面に沿わせて置く。塗りは向かい合う縁の点を結ぶ帯にする。
 const stampBand=(run,kind,near)=>{
  let i=1;const wide=spread(),bold=bolder();
  for(let n=Math.floor(run[0].d/RUNG);n*RUNG<run[run.length-1].d;n++){
   const from=n*RUNG;while(i<run.length-1&&run[i].d<from)i++;
   const k0=near(run[i]);if(k0<=0||dot(V(run[i].p,W.view.p,-1),W.view.Z)<-.2)continue;
   const first=run[0].d,last=run[run.length-1].d,px=W.view.f*w/norm(V(run[i].p,W.view.p,-1)),small=px<16?3:px<32?2:1;
   for(let j=0;j<2;j++)for(const q of cellOf(kind,j,n)){
    const pts=[],up=[],skip=q.width&&q.pts.length>20?small:1;let m=i;
    for(let x=0;x<q.pts.length;x++){
     if(x%skip&&x<q.pts.length-1)continue;const [u,v]=q.pts[x];
     const d=from+u*w;if(d<first||d>last){if(q.width)continue;}
     while(m<run.length-1&&run[m].d<d)m++;while(m>1&&run[m-1].d>d)m--;
     const a=run[m-1],b=run[m],t=clamp((d-a.d)/max(1e-8,b.d-a.d)),y=(j?-1:1)+v*wide,l=(1+y)/2,r=(1-y)/2;
     pts.push([0,1,2].map(e=>(1-t)*(l*a.tires[0][e]+r*a.tires[1][e]+.0135*a.N[e])+t*(l*b.tires[0][e]+r*b.tires[1][e]+.0135*b.N[e])));up.push(b.N)
    }
    if(pts.length<2)continue;
    const col=[...q.rgb,q.a*k0];
    if(q.width){
     const e=pts.map((p,x)=>{const y=V(pts[min(pts.length-1,x+1)],p,-1);return norm(y)>1e-7?unit(y):null}),size=1.25*bold*q.width*w/2;
     const s=pts.map((p,x)=>{const o=e[x]||e[x-1],i=e[x-1]||o;if(!o||!i)return [0,0,0];const y=V(o,i),z=norm(y);if(z<.5)return unit(cross(up[x],o));return mul(cross(up[x],y),2/(z*z))});
     band(pts,()=>max(size,.0011*norm(V(pts[0],W.view.p,-1))),x=>s[x],()=>col)
    }else{
     const z=pts.length,half=z+1>>1;
     band(samples(half-1,(_,x)=>mul(V(pts[x],pts[z-1-x]),.5)),()=>1,x=>mul(V(pts[x],pts[z-1-x],-1),.5),()=>col)
    }
   }
  }
 };
 const flush=()=>{if(!vn)return;use(ribbon);g.bindVertexArray(strip.vao);g.bindBuffer(g.ARRAY_BUFFER,strip.buf);g.bufferData(g.ARRAY_BUFFER,vb.subarray(0,vn),g.STREAM_DRAW);g.drawArrays(g.TRIANGLE_STRIP,0,vn/8)};
 const drawTube=(mesh,set,both=true)=>{
  const a=use(tube);g.uniform4f(a.uForm,...set.form);g.uniform1f(a.uLam,set.lam);g.uniform1f(a.uFrom,set.from);g.uniform1f(a.uLen,set.len);g.uniform1f(a.uPinch,set.pinch);g.uniform1f(a.uSnap,set.snap);g.uniform1f(a.uKind,set.kind);g.uniform1f(a.uVeil,set.veil??1);g.uniform1f(a.uB,set.b);g.uniform3fv(a.uShift,set.shift);g.uniform2f(a.uYaw,cos(set.yaw||0),sin(set.yaw||0));
  g.bindVertexArray(mesh.vao);g.enable(g.CULL_FACE);
  for(const face of [g.BACK,g.FRONT]){g.cullFace(face);g.drawElements(g.TRIANGLES,mesh.n,g.UNSIGNED_SHORT,0)}
  g.disable(g.CULL_FACE)
 };
 // 運転席から見る地面。式のある曲面は GPU が車のまわりだけを計算するので、どこまで走っても重さは変わらない。
 let legacyDrive;
 function prepareLegacyDrive(){
 const day='const vec3 SKY0=vec3(.965,.910,.800),SKY1=vec3(.44,.68,.70);\n',f1=x=>Number(x).toFixed(6);
 const dome=make('in vec2 a;out vec3 ray;void main(){gl_Position=vec4(a,.9999,1.);ray=uZ+uR*a.x/uLens.x+uU*a.y/uLens.y;}',
 day+`in vec3 ray;uniform vec3 uN;uniform float uNight;out vec4 o;
 float line2(float x){float d=fwidth(x);return (1.-smoothstep(.0,1.6,abs(fract(x-.5)-.5)/max(d,1e-5)))*(1.-smoothstep(.1,.3,d));}
 float hash(vec2 p){p=fract(p*vec2(127.31,311.71));p+=dot(p,p+34.23);return fract(p.x*p.y);}
 void main(){vec3 r=normalize(ray);float h=dot(r,uN);
  if(uNight>.5){vec3 c=mix(vec3(.02,.07,.10),vec3(.045,.17,.20),exp(-abs(h)*5.));c+=vec3(.20,.42,.40)*.35*exp(-h*h*160.);
   vec2 q=vec2(atan(r.y,r.x)*9.,r.z*16.),i=floor(q),f=fract(q)-.5;float v=hash(i);if(v>.7){vec2 k=vec2(hash(i+3.1),hash(i+8.7))-.5;c+=vec3(.9,1.,.92)*smoothstep(.07,.0,length(f-k*.7))*(v-.55)*2.;}o=vec4(c,1.);return;}
  vec3 c=mix(SKY0,SKY1,smoothstep(-.25,.75,h));
  float s=max(0.,dot(r,normalize(vec3(.55,.70,.45))));c=mix(c,vec3(1.,.97,.88),smoothstep(.9962,.9968,s)*.85+pow(s,28.)*.4);
  float lon=atan(r.y,r.x)/(PI/6.),l=max(line2(lon),line2(asin(clamp(r.z,-1.,1.))/(PI/6.)));c=mix(c,vec3(1.,.99,.94),l*.4);
  o=vec4(c,1.);}`);
 const wellText=bodies.map(b=>'vec4('+b.slice(0,4).map(f1).join()+')').join();
 const ground=make(`in vec2 a;uniform float uId,uK,uWell;uniform vec2 uQ,uSpan;uniform vec3 uFwd,uS,uN;out vec3 n,wp;out vec2 g;out float dist,dip;
 const vec4 W[10]=vec4[10](${wellText});
 vec3 chart(vec2 q){
  if(uId<.5){float r=1.04+.44*cos(q.y);return vec3(r*cos(q.x),r*sin(q.x),.44*sin(q.y));}
  if(uId<1.5)return vec3(.79*cos(q.x),.79*sin(q.x),q.y);
  if(uId<2.5){float r=.695-.25*cos(2.84*q.y);return vec3(r*cos(q.x),r*sin(q.x),q.y);}
  if(uId<3.5)return vec3(q,.98*(sqrt(1.+q.x*q.x)-sqrt(1.+q.y*q.y)));
  if(uId<4.5)return vec3(q,.24*cos(2.4*q.x)*cos(2.4*q.y));
  if(uId<5.5){float z=0.;if(uWell>.5)for(int i=0;i<10;i++){vec2 d=q-W[i].xy,m=vec2(${f1(periodX)},${f1(periodY)});d-=m*floor(d/m+.5);float k=max(0.,1.-dot(d,d)/(W[i].z*W[i].z));z-=W[i].w*k*k*k*k;}return vec3(q,z);}
  if(uId<7.5){vec2 s=sin(${f1(bloomK)}*q);float X=s.x*s.x,Y=s.y*s.y,r=X+Y,d=X*X-6.*X*Y+Y*Y,p=r+.125,o=r-.88;return vec3(q,.52*exp(-.94*o*o)/(p*p*p*p)*(2.*d*d-r*r*r*r));}
  return vec3(q,${f1(fan)}*q.y*sin(${f1(bandK)}*q.x)+${f1(ridge)}*cos(${f1(bandK)}*q.x));}
 void main(){dip=0.;
  if(uId<0.){float f=a.x*PI,r=pow(a.y*.5+.5,1.7)*min(PI/max(uK,1e-4),15.),t=r*uK;vec3 e=uFwd*cos(f)+uS*sin(f);
   if(uK<.001){wp=e*r;n=uN;g=uQ+(uSpan*0.)+vec2(wp.x,wp.y);}else{float s=sin(t*.5);wp=e*(sin(t)/uK)-uN*(2.*s*s/uK);n=e*sin(t)+uN*cos(t);g=vec2(0.);}
  }else{vec2 d=uSpan*(.16*a+.84*a*a*a),q=uQ+d;vec3 p=chart(q);wp=p-chart(uQ);vec2 h=vec2(.0015,0.);n=normalize(cross(chart(q+h.xy)-chart(q-h.xy),chart(q+h.yx)-chart(q-h.yx)));g=q;if(uId>4.5&&uId<5.5)dip=-p.z;}
  dist=length(wp-uP);gl_Position=see(wp);}`,
 day+tone+`in vec3 n,wp;in vec2 g;in float dist,dip;uniform float uId,uK,uFar;uniform vec2 uPhase,uGrid;uniform vec3 uN;out vec4 o;
 float hash(vec2 p){p=fract(p*vec2(127.31,311.71));p+=dot(p,p+34.23);return fract(p.x*p.y);}
 vec3 glaze(float x){x*=5.;vec3 c=mix(vec3(.125,.306,.376),vec3(.188,.431,.486),clamp(x,0.,1.));c=mix(c,vec3(.357,.596,.612),clamp(x-1.,0.,1.));c=mix(c,vec3(.565,.749,.725),clamp(x-2.,0.,1.));c=mix(c,vec3(.749,.867,.824),clamp(x-3.,0.,1.));return mix(c,vec3(.949,.965,.914),clamp(x-4.,0.,1.));}
 float ringline(float x,float w){float a=fwidth(x),b=fwidth(fract(x+.25));float d=min(a,b);return (1.-smoothstep(w-.5,w+.5,abs(fract(x-.5)-.5)/max(d,1e-5)))*(1.-smoothstep(.18,.5,d));}
 void main(){vec3 N=normalize(n),e=normalize(uP-wp);float side=dot(N,e)<0.?-1.:1.;vec2 c2;
  if(uId<0.&&uK>=.001){float m=uK<.55?floor(PI/(.28*uK)):10.;c2=vec2(asin(clamp(N.y,-1.,1.)),atan(N.x,N.z))*m/PI;}
  else c2=(g-uPhase)/uGrid;
  float big=max(ringline(c2.x,.9),ringline(c2.y,.9)),fine=max(ringline(c2.x*4.,.6),ringline(c2.y*4.,.6));
  float mist=1.-exp(-pow(dist/uFar,1.7));
  if(uId>4.5&&uId<5.5){vec3 t=vec3(.42,.86,.80);vec3 c=vec3(.018,.066,.088)+t*(big*.62+fine*.16)+vec3(1.,.72,.42)*smoothstep(.02,.7,dip)*.24+t*line(dip*14.,.6)*step(.02,dip)*.4;
   o=vec4(mix(c,vec3(.045,.17,.20),mist),1.);return;}
  N*=side;vec3 L=.754*e+.49*uN+.30*uU-.35*uR;float f=dot(N,e),d=dot(N,L),b=max(0.,d);b*=b;b*=b;b*=b;
  float v=clamp(.27+.24*f+.40*d+.05*b,0.,1.);vec3 c=glaze(v);if(side<0.)c=mix(c,vec3(.80,.66,.50),.28);
  float ink=big*(.34+.10*v)+fine*.13;c=mix(c,vec3(.08,.19,.22),ink);
  o=vec4(mix(c,SKY0,mist),1.);}`);
 const folds=make('in vec3 a,b;in vec2 c;uniform vec3 uOrg;out vec3 n,wp;out vec2 g;out float dist,dip;void main(){wp=a-uOrg;n=b;g=c;dip=0.;dist=length(wp-uP);gl_Position=see(wp);}',
  ground.fs);
 const cells=150,sheetGrid=[];for(let i=0;i<=cells;i++)for(let j=0;j<=cells;j++)sheetGrid.push(2*j/cells-1,2*i/cells-1);
 const field=indexed(array(new Float32Array(sheetGrid),ground,[['a',2]]),lattice(cells,cells));let foldBuf=null;
 const cardsOf=list=>{
  list.sort((x,y)=>y.z-x.z);const e=use(card);g.bindVertexArray(cardQuad.vao);g.uniform1i(e.uTex,0);g.uniform1i(e.uTex2,1);g.uniform1f(e.uMix,0);
  for(const q of list){g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,skin[q.k]);g.uniform3fv(e.uO,q.p);g.uniform1f(e.uSize,q.r*320/69.5);g.uniform1f(e.uA,exp(-q.z*.12)*smooth(clamp((q.z-.1)/.4)));g.drawArrays(g.TRIANGLE_STRIP,0,4)}
 };
 // 轍、これから通る道、門。どれも地面に貼った帯として描く。
 const marks=a=>{
  const c=W.view,far=p=>norm(V(p,c.p,-1));
  const ribbonOf=(pts,N,S,col,wide,lift)=>pts.length>1&&band(pts.map((p,i)=>V(p,N[i],lift)),i=>max(wide,wide*.3*far(pts[i])),i=>S[i],i=>col(i));
  const hue=a.night?[[.46,.96,.87],[1,.58,.42]]:[[0,.35,.40],[.71,.235,.118]],edge=a.night?[.03,.14,.18]:[1,.99,.94];
  for(const row of a.trails)for(let j=0;j<2;j++){
   const pts=row.map(q=>q.tires[j]),N=row.map(q=>q.N),S=row.map(q=>q.side),tint=row.team?hue[row.team-1]:hue[j];
   ribbonOf(pts,N,S,()=>[...edge,.8],.013,.003);ribbonOf(pts,N,S,()=>[...tint,1],.0075,.005)
  }
  for(let j=0;j<2;j++){
   const row=a.ahead.filter(q=>!q.end);if(row.length<2)continue;
   ribbonOf(row.map(q=>q.tires[j]),row.map(q=>q.N),row.map(q=>q.side),i=>[...(a.night?hue[j]:hue[j]),.85*(((row[i].d/.09)%1+1)%1<.56?1:.12)*(1-i/row.length)**.8],.007,.0045)
  }
  if(a.course)ribbonOf(a.course.p,a.course.N,a.course.S,()=>[.72,.47,.10,.75],.006,.003);
  for(const d of a.gates||[]){
   const col=d.hit?[0,.42,.42]:[.75,.45,.05],bright=d.flash?1:.95;
   for(const k of [-1,1]){
    const foot=V(d.p,d.S,.155*k),top=V(foot,d.N,.30);
    ribbonOf([foot,top],[d.T,d.T],[d.S,d.S],()=>[...col,bright],.0085,0);
    ribbonOf([V(top,d.N,-.085),top],[d.T,d.T],[d.S,d.S].map(s=>mul(s,k)),i=>[...col,bright],.03,0)
   }
   ribbonOf([V(V(d.p,d.S,-.155),d.N,.30),V(V(d.p,d.S,.155),d.N,.30)],[d.T,d.T],[d.N,d.N],()=>[...col,.8],.004,0)
  }
 };
 const drive=a=>{
  const c=W.view,night=!!a.night;lens=[2*c.f/a.wide,2*c.f/444];g.viewport(0,0,bulk.width,bulk.height);
  g.depthMask(true);g.clear(g.DEPTH_BUFFER_BIT);
  let u=use(dome);g.uniform3fv(u.uN,c.N);g.uniform1f(u.uNight,+night);g.disable(g.DEPTH_TEST);g.bindVertexArray(skyQuad.vao);g.drawArrays(g.TRIANGLE_STRIP,0,4);g.enable(g.DEPTH_TEST);
  g.enable(g.POLYGON_OFFSET_FILL);g.polygonOffset(1,3);
  if(a.id===6){
   if(!foldBuf){const {cols,rows,pts}=foldMesh(),d=[];for(const q of pts)d.push(...q.p,...q.N,q.rad*5/2,q.theta*32);foldBuf=indexed(array(new Float32Array(d),folds,[['a',3],['b',3],['c',2]]),lattice(rows,cols))}
   u=use(folds);g.uniform3fv(u.uOrg,a.org);g.bindVertexArray(foldBuf.vao)
  }else{u=use(ground);g.bindVertexArray(field.vao);g.uniform2fv(u.uQ,a.q);u.uSpan&&g.uniform2fv(u.uSpan,a.span);g.uniform3fv(u.uFwd,a.f.T);g.uniform3fv(u.uS,a.f.side);u.uWell&&g.uniform1f(u.uWell,+gravityOn)}
  g.uniform1f(u.uId,a.id);g.uniform1f(u.uK,a.k||0);g.uniform1f(u.uFar,a.far);g.uniform2fv(u.uPhase,a.phase);g.uniform2fv(u.uGrid,a.grid);g.uniform3fv(u.uN,a.f.N);
  g.drawElements(g.TRIANGLES,a.id===6?foldBuf.n:field.n,g.UNSIGNED_SHORT,0);g.disable(g.POLYGON_OFFSET_FILL);
  g.depthMask(false);vn=0;marks(a);flush();
  if(a.stars)cardsOf(a.stars.map(q=>({...q,z:dot(V(q.p,c.p,-1),c.Z)})).filter(q=>q.z>.05));
  g.depthMask(true);g.bindVertexArray(null)
 };
 return drive
 }
 const api={
  drive(a){(legacyDrive??=prepareLegacyDrive())(a)},
  upload(o){o.mesh=o.kind==='throat'?throatMesh:archMeshes.get(o.D)},
  drop(o){o.mesh=null},
  // 重い端末では解像度を下げて、動きの滑らかさを守る。下げても速くならないなら原因は別にあるので、元に戻す。
  pace(ms){
   const m=watch;
   if(m.done)return;
   const mean=sampleFrame(document.hidden?0:ms);
   if(mean===undefined)return;
   if(m.from){if(mean>m.was*.94){quality=m.from;m.done=true;layoutDirty=true;return}m.from=0}
   if(mean>18.7&&quality>.7){m.from=quality;m.was=mean;quality=max(.7,quality*.8);if(quality===m.from){m.done=true;return}sampleFrame.reset();layoutDirty=true}
  },
  get quality(){return quality},
  fit(){
   this.box=null;
   const el=seated?cab:land,k=min(window.devicePixelRatio||1,1.75,2600/el.clientWidth)*quality,ww=round(el.clientWidth*k),h=round(el.clientHeight*k);if(bulk.width!==ww||bulk.height!==h){bulk.width=ww;bulk.height=h}
   if(!seated){bulk.style.cssText='left:'+land.offsetLeft+'px;top:'+land.offsetTop+'px;width:'+land.offsetWidth+'px;height:'+land.offsetHeight+'px';return}
   bulk.style.cssText='';const d=min(window.devicePixelRatio||1,2),gw=round(cab.clientWidth*d),gh=round(cab.clientHeight*d);if(glass.width!==gw||glass.height!==gh){glass.width=gw;glass.height=gh}
   seat.wide=444*cab.clientWidth/cab.clientHeight;seat.foot=444*document.querySelector('#run .stage aside').offsetHeight/cab.clientHeight;
  },
  // ミラーの場所を、奥の画面の画素で返す。
  mirror(){if(this.box)return this.box;const k=bulk.height/cab.offsetHeight,x=land.offsetLeft-cab.offsetLeft,y=land.offsetTop-cab.offsetTop;return this.box=[round(x*k),round((cab.offsetHeight-y-land.offsetHeight)*k),round(land.offsetWidth*k),round(land.offsetHeight*k)]},
  // box を渡すと、画面の一部(ミラー)だけに描く。
  render(box,front){
   const c=W.view,car=s.cars[0],[bx,by,bw,bh]=box||[0,0,bulk.width,bulk.height];g.viewport(bx,by,bw,bh);if(box){g.enable(g.SCISSOR_TEST);g.scissor(bx,by,bw,bh)}else g.disable(g.SCISSOR_TEST);
   lens=[2*c.f/(front?front.wide:fieldWidth),2*c.f/444];
   g.depthMask(true);g.clear(g.DEPTH_BUFFER_BIT);
   use(sky);g.disable(g.DEPTH_TEST);g.bindVertexArray(skyQuad.vao);g.drawArrays(g.TRIANGLE_STRIP,0,4);g.enable(g.DEPTH_TEST);
   // 底のない穴。膜の下に筒が続く。
   const base={form:[0,1,0,0],lam:9,from:0,pinch:0,snap:0,kind:2,b:0};
   const near=pitNear(car.now.p[0],car.now.p[1]);
   const seenThrough=veil();
   // 口は床と天井に一つずつ。どちらから見ても同じ喉につながっている。
   const planes=clipPlanes(c);
   for(const [i,j] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])for(const z of [0,HOP]){
    const shift=[near.x+i*WX,near.y+j*WY,z],[x,y,h]=V(shift,c.p,-1);
    // pitChart の半径は最大 1。出口側を HOP だけ下げた一本の筒を囲う。
    if(!outside(planes,x-1,x+1,y-1,y+1,h+GAP-HOP,h))drawTube(pitMesh,{...base,len:DEEP,shift})
   }
   g.depthMask(false);
   const plate=box||quality<=.84?smallplate:wideplate,a=use(sheet);g.bindVertexArray(plate.vao);
   for(const b of [0,1]){
    const q=place(b,c.p),wells=[],tint=[],holes=[],waves=[],sizes=[];
    for(let i=0;i<5;i++){const m=membranes[b][i];wells.push(...(m?[m[0],m[1],m[2],m[3]]:[0,0,.001,0]));tint.push(...(m?tints[m[6]]:[0,0,0]))}
    for(const o of W.sites)for(const m of o.mouths)if(m.b===b&&holes.length<56){const k=o.g*(1-o.snap);holes.push(m.x,m.y,k?mix(.1,m.R,k):0,1)}
    g.uniform1i(a.uCount,holes.length/4);while(holes.length<56)holes.push(0,0,0,0);
    for(let i=0;i<6;i++){const v=W.waves[i];if(v&&v.b===b){waves.push(v.x,v.y,v.t,0);sizes.push(v.size)}else{waves.push(0,0,-1,0);sizes.push(0)}}
    g.uniform2f(a.uC,q[0],q[1]);g.uniform1f(a.uB,b);g.uniform4fv(a.uWell,wells);g.uniform3fv(a.uTint,tint);g.uniform4fv(a.uHole,holes);g.uniform4fv(a.uWave,waves);g.uniform1fv(a.uSize,sizes);g.uniform2f(a.uPit,PIT[0],b?-PIT[1]:PIT[1]);g.uniform1f(a.uVeil,seenThrough);g.uniform3f(a.uCar,car.q[0],car.q[1],+(car.site===sheets[b]));
    drawPlate(plate,planes,b,sizes)
   }
   g.depthMask(true);
   // 轍。消えたワームホールの上に残っていた分は、一緒に消える。
   vn=0;
   const rows=car.tail.concat([car.now]);
   // 同じ道のりごとの横木。まっすぐ走った所は金色になる。
   const rungs=(rows,straight,fade=()=>1)=>{
    for(let i=1;i<rows.length;i++){
     const a=rows[i-1],b=rows[i],n=Math.floor(b.d/RUNG),far=norm(V(b.p,c.p,-1));
     if(Math.floor(a.d/RUNG)===n||far>10||a.site?.dead||b.site?.dead)continue;
     const t=(n*RUNG-a.d)/(b.d-a.d),T=cross(b.side,b.N),gold=straight(b),col=[...(gold?[1,.79,.33]:[.84,.96,.95]),(gold?.95:.62)*minor(n)*fade(i)*smooth(clamp((10-far)/4))];
     band([0,1].map(j=>V(V(mul(a.tires[j],1-t),b.tires[j],t),b.N,.013)),()=>max(gold?.0052:.004,(gold?.0026:.002)*far),()=>T,()=>col)
    }
   };
   // 車ごとの模様。遠くでは細い一本の線にたたむ。
   const kind=tread(),nigh=f=>smooth(clamp((c.f*w*TREAD/norm(V(f.p,c.p,-1))-.6)/.8)),runs=[];
   {let run=[];for(const f of rows){if(f.site&&f.site.dead){if(run.length>1)runs.push(run);run=[]}else run.push(f)}if(run.length>1)runs.push(run)}
   for(const run of runs){
    const kn=run.map(nigh),fade=i=>min(1,.12+(run[i].d-rows[0].d)*.5);
    for(let j=0;j<2;j++){
     const pts=run.map(f=>V(f.tires[j],f.N,.012));
     band(pts,()=>w*TREAD*spread(),i=>run[i].side,i=>[...kind.light[j],.2*kn[i]*fade(i)]);
     band(pts,i=>max(.0062,.0034*norm(V(run[i].p,c.p,-1))),i=>run[i].side,i=>[...kind.light[j],(1-kn[i])*fade(i)])
    }
   }
   flush();vn=0;g.depthMask(false);
   for(const run of runs)stampBand(run,kind,nigh);
   flush();vn=0;g.depthMask(true);
   rungs(rows,f=>f.free);
   // これから通る道。
   if(front)rungs(front.ahead,()=>speeds[0]===speeds[1],i=>.5*(1-.7*i/front.ahead.length));
   if(front)for(let j=0;j<2;j++)band(front.ahead.map(q=>V(q.tires[j],q.N,.012)),i=>max(.005,.003*norm(V(front.ahead[i].p,c.p,-1))),i=>front.ahead[i].side,i=>[...kind.light[j],.34*(1-.8*i/front.ahead.length)]);
   flush();
   const tubes=W.sites.filter(o=>o.mesh&&seenThrough>0).sort((x,y)=>norm(V(y.centre(y.S/2),c.p,-1))-norm(V(x.centre(x.S/2),c.p,-1)));
   for(const o of tubes)drawTube(o.mesh,{form:[o.phase,o.g*(1-.6*o.snap),0,0],lam:o.state==='fly'?o.lam:9,from:o.from,len:o.S,pinch:o.pinch,snap:o.snap,kind:o.kind==='arch'?1:0,veil:seenThrough,b:o.b||0,yaw:o.h,shift:[o.mouths[0].x,o.mouths[0].y,0]});
   flush();
   g.depthMask(false);
   const cards=[];
   for(const b of [0,1])for(const m of membranes[b]){
    const q=place(b,c.p),x=q[0]+wrap(m[0]-q[0],WX),y=q[1]+wrap(m[1]-q[1],WY);
    for(const [i,j] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]){const p=place(b,[x+i*WX,y+j*WY,m[5]]),d=V(p,c.p,-1),z=dot(d,c.Z);if(z>.05&&norm(d)<19)cards.push({p,z,r:m[4],k:m[6],white:!b&&m[6]===0})}
   }
   cards.sort((x,y)=>y.z-x.z);const e=use(card);g.bindVertexArray(cardQuad.vao);g.uniform1i(e.uTex,0);g.uniform1i(e.uTex2,1);
   for(const q of cards){g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,white);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,skin[q.k]);g.uniform3fv(e.uO,q.p);g.uniform1f(e.uSize,q.r*320/69.5);g.uniform1f(e.uMix,q.white?W.flip:0);g.uniform1f(e.uA,seenThrough*exp(-q.z*.10)*smooth(clamp((q.z-.1)/.5)));g.drawArrays(g.TRIANGLE_STRIP,0,4)}
   // 閉じた弦。輪が振動しながら、間の空間を飛ぶ。速いほど流れる塵も伸びる。
   vn=0;
   for(const l of W.loops){
    const n=40,A=unit(cross(l.spin,Math.abs(l.spin[2])<.9?Z3:X3)),B=cross(l.spin,A),pts=[],fade=sin(PI*clamp(l.age/l.life))**.5;
    for(let i=0;i<=n;i++){const t=i*TAU/n,r=l.r*(1+.2*sin(2*t+W.clock*6+l.phase)+.12*sin(3*t-W.clock*9));pts.push(V(V(V(l.p,A,r*cos(t)),B,r*sin(t)),l.spin,.25*l.r*sin(4*t+W.clock*8)))}
    const dist=norm(V(l.p,c.p,-1)),sides=pts.map((p,i)=>unit(cross(V(pts[(i+1)%n],pts[(i+n-1)%n],-1),V(p,c.p,-1))));
    band(pts,()=>max(.02,.006*dist),i=>sides[i],()=>[1,.80,.5,2+.95*seenThrough*fade*exp(-dist*.07)])
   }
   // 端のある弦。両端は膜から離れられず、膜の上をすべりながら揺れる。
   for(const b of [0,1]){
    const [cx,cy]=place(b,car.now.p),R=4.6,I=round(cx/HAIR),J=round(cy/HAIR),up=b?-1:1;
    for(let i=I-5;i<=I+5;i++)for(let j=J-5;j<=J+5;j++){
     const z=noise(i,j,b),y=noise(j+31,i-17,b),e=noise(i-53,j+11,b),t=W.clock;if(z<.35)continue;
     const x0=(i+.7*(y-.5)+.13*sin(t*.31+9*z))*HAIR,y0=(j+.7*(e-.5)+.13*cos(t*.27+7*y))*HAIR,d=hypot(x0-cx,y0-cy);
     if(d>R||hypot(x0-pitNear(x0,b?-y0:y0).x,y0-(b?-1:1)*pitNear(x0,b?-y0:y0).y)<1.35)continue;
     if(W.sites.some(o=>o.mouths.some(m=>m.b===b&&hypot(m.x-x0,m.y-y0)<m.R+.25)))continue;
     const span=.045+.045*y+.012*sin(t*1.7+8*e),tall=.045+.05*e,a=TAU*z+.5*sin(t*.4+5*y),n=24,pts=[];
     for(let k=0;k<=n;k++){
      const q=k/n,h=sin(PI*q)*(tall+.016*sin(t*3.1+6*z))+.024*sin(2*PI*q)*sin(t*5+9*y)+.017*sin(3*PI*q)*sin(t*7.3+4*e),l=(2*q-1)*span,sway=.028*sin(PI*q)*sin(t*2.3+7*e)+.02*sin(2*PI*q)*sin(t*4.1+5*z);
      const p=sheets[b].chart(x0+l*cos(a)-sway*sin(a),y0+l*sin(a)+sway*cos(a),false);p[2]+=up*(max(0,h)+.006);pts.push(p)
     }
     const far=norm(V(pts[n>>1],c.p,-1)),sides=pts.map((p,k)=>unit(cross(V(pts[min(n,k+1)],pts[max(0,k-1)],-1),V(p,c.p,-1)))),glow=2+.95*seenThrough*smooth(clamp((R-d)/1.4))*exp(-far*.09);
     // 膜に付いた端は、少し太くして見せる。
     band(pts,k=>max(.0045,.0032*far)*(k<1||k>n-1?2.1:1),k=>sides[k],()=>[1,.60,.80,glow])
    }
   }
   flush();
   // 低速では点、高速では糸を引く。外から見るときは距離に合わせて控えめにする。
   const particles=use(grains),exposure=trailLength(W.flow,front);
   g.uniform2f(particles.uPixels,bw,bh);
   g.uniform3fv(particles.uTrail,mul(car.now.T,exposure));
   g.bindVertexArray(fieldStars.vao);g.drawElements(g.TRIANGLES,fieldStars.n,g.UNSIGNED_SHORT,0);
   g.bindVertexArray(null);g.disable(g.SCISSOR_TEST)
  }
 };
 return api
}
function whereNow(){
 const car=s.cars[0],site=car.site;
 const at=site.kind==='sheet'?(site.b?'となりの膜':'こちらの膜'):site.kind==='pit'?car.q[0]<DEEP/2?'深い穴　深さ '+round(100*car.q[0])+' m':'出口まで '+round(100*(DEEP-car.q[0]))+' m':site.kind==='arch'?'同じ膜をつなぐワームホール':'となりの膜へのワームホール';
 set('place',at);
 land.dataset.place=site.kind+(site.b??'');land.dataset.sites=W.sites.map(o=>o.kind+':'+o.state).join();land.dataset.quality=gl.quality
}
function wildDraw(){
 readyGL();
 const c=paper();if(!W.view)wildCamera(0);
 if(!gl){bulk.style.cssText='left:'+land.offsetLeft+'px;top:'+land.offsetTop+'px;width:'+land.offsetWidth+'px;height:'+land.offsetHeight+'px';words(300,222,'この画面には WebGL2 に対応したブラウザが必要です。','#dcf7ec','center',16);return}
 if(layoutDirty)gl.fit();W.flow=play&&!reduce?speeds.reduce((a,b)=>a+b)*PACE/200:0;
 if(seated){windowDraw();whereNow();return}gl.render();
 const car=s.cars[0],f=car.now,site=car.site,[x,y,z]=seen(f.p);
 if(z>.1){
  const g=W.view.f*w/z;
  glow(c,x,y,g*3.6,'123,243,221',.3);
  // 火花は接地点から。
  for(const q of car.sparks){const t=q.age/q.life,[a,b,d]=seen(V(q.p,q.drift,1-(1-t)**2));if(d<.1)continue;c.globalAlpha=sin(PI*t);c.fillStyle=q.j?'#ffd7a2':'#bbfff1';const r=q.r*min(2,2.4/d);c.fillRect(a-r/2,b-r/2,r,r)}
  c.globalAlpha=1;
  racer({p:[x,y],T:facing(f.T),L:facing(f.side),N:facing(f.N),g,feet:f.tires.map(seen),dist:[s.l,s.r],link:locked||speeds[0]===speeds[1]})
 }
 if(W.white||W.flip>.3){
  const m=membranes[0][4],p=[f.p[0]+wrap(m[0]-f.p[0],WX),f.p[1]+wrap(m[1]-f.p[1],WY),m[5]],[a,b,d]=seen(p);
  if(d>.2&&d<14)words(a,b-W.view.f*.3/d-6,'ホワイトホール（仮説）','#eafcff','center',13)
 }
 whereNow()
}
// ===== 運転席 =====
// 前の窓には車から見た景色、ミラーには外から見た自分の車。走る計算は一つで、見る場所だけが二つある。
let seated=true,mirrorBeat=0;
const seat={yaw:0,pitch:0,cam:null,key:'',drag:null,wide:600,foot:0};
const cab=document.createElement('div'),glass=document.createElement('canvas'),gx=glass.getContext('2d'),mirrorBar=document.createElement('button'),seatBtn=document.createElement('button');
cab.id='cab';glass.id='glass';glass.setAttribute('aria-hidden','true');cab.setAttribute('role','img');cab.setAttribute('aria-label','前の窓から見た道。ドラッグで見回せる');
cab.append(bulk,glass);
for(const [b,id] of [[mirrorBar,'mirrorBar'],[seatBtn,'seatBtn']]){b.type='button';b.id=id}
mirrorBar.textContent='外から見る';seatBtn.textContent='運転席に座る';
land.before(cab);art.after(mirrorBar,seatBtn);
seatBtn.insertAdjacentHTML('afterend','<span id="place" aria-hidden="true"></span><span id="straight" aria-hidden="true"></span><span id="passed" aria-hidden="true"></span><span id="hint"><b class="name"><ruby>天翔<rt>あまか</rt></ruby>ける<ruby>轍<rt>わだち</rt></ruby><small>九つの宇宙の幾何</small></b>ハンドルから手を離すと、<span>どこに着く？</span></span><button id="look" type="button" aria-haspopup="dialog">解説</button>');
// 「どこを見る？」。開いているあいだ車は止まり、閉じると続きを走る。
const HERE={
 sheet:'<b>くぼみのそばで、手を離してみる。</b>はしごの左右はそろったまま、行き先だけが変わっていきます。曲がっているのは、車ではなく地面です。',
 throat:'<b>いま、ワームホールの中。</b>二枚の宇宙をつなぐ筒です。ぐるりと回り込んで見えても、はしごの左右がそろっていれば、車はまっすぐ進んでいます。',
 arch:'<b>いま、ワームホールの中。</b>同じ宇宙の、離れた二か所をつなぐ筒です。はしごの左右がそろっていれば、ここでも車はまっすぐです。',
 pit:'<b>いま、深い穴の中。</b>はしごは、ここでもそろっています。穴の底が別の宇宙へ抜けるところは、この作品の想像で、フィクションです。'
};
let resume=false;
function openLook(on){
 if($('sheet').hidden!==on)return;
 if(on&&surfaceAtlas.active()){surfaceAtlas.help();return}
 if(on){resume=play;play=false;letGo();$('here').innerHTML=HERE[s.cars[0].site.kind];$('tryBend').value=0;tryLadder(0)}else play=resume;
 $('sheet').hidden=!on;for(const e of $('run').children)if(e.id!=='sheet')e.inert=on;dirty=true;if(on)$('sheetMore').append(guide,$('cosmo'));else shelve();$(on?'shutLook':'look').focus({preventScroll:true})
}
// くわしい解説は一つだけ持ち、ポップを開いている間はその中へ移す。
function shelve(){$('gloveBody').append(guide,$('cosmo'))}
function tryLadder(x){
 const bend=x*.0052,half=30,gap=32,at=d=>{const h=bend*d;return bend?[Math.sin(h)/bend,(1-Math.cos(h))/bend,h]:[d,0,0]};
 const side=(d,k)=>{const [a,b,h]=at(d);return F(300+a+k*half*Math.sin(h))+' '+F(105+b-k*half*Math.cos(h))};
 const rail=k=>'M'+samples(48,t=>side((2*t-1)*8*gap,k)).join('L'),gold=!x;
 $('ladder').innerHTML='<g transform="translate(0 '+F(-(at(8*gap)[1])*.5)+')">'+samples(16,t=>'<path d="M'+side((2*t-1)*8*gap,1)+'L'+side((2*t-1)*8*gap,-1)+'"/>').join('').replace(/<path/g,'<path fill="none" stroke-width="'+(gold?5:3.5)+'" stroke="'+(gold?'#ffce69':'#d6f1ec')+'"')+'<path d="'+rail(1)+'" fill="none" stroke="#6fe0cf" stroke-width="5"/><path d="'+rail(-1)+'" fill="none" stroke="#ff8d66" stroke-width="5"/></g>';
 set('bendWord',!x?'左右の間隔は同じ。まっすぐ。':x>0?'左の間隔が広い。右へ曲がっている。':'右の間隔が広い。左へ曲がっている。')
}
// 最初の一言。運転に触れるか、少し走ると消える。
const hush=()=>{$('hint').dataset.off=''};$('deck').addEventListener('pointerdown',hush);$('deck').addEventListener('keydown',hush);$('run').addEventListener('click',hush);
$('look').onclick=()=>openLook(true);document.addEventListener('pointerdown',e=>{if(!$('sheet').hidden&&!e.target.closest('#sheet')){e.preventDefault();openLook(false)}});$('shutLook').onclick=()=>openLook(false);
$('tryBend').oninput=e=>{const v=+e.target.value;tryLadder(abs(v)<6?0:v/100)};
window.addEventListener('keydown',e=>{if(e.key==='Escape')openLook(false)});
const glove=document.createElement('section');glove.id='glove';
glove.hidden=true;glove.innerHTML='<div id="gloveBody"></div>';
// 計器の見方。解説の中に置く。
const manual=[
 ['針','青緑の針は左の車輪、朱色の針は右の車輪の速さ。二本の開きが、曲がりの強さになる。まっすぐ走ると重なって、金色の一本になる。'],
 ['数字','文字盤の下の数字は、いまの速さ。止まっている間は薄くなり、次に走り出すときの速さを示す。左が左の車輪、右が右の車輪で、一秒に何メートル進むかを表す。'],
 ['距離計','走り出してから、それぞれの車輪が転がった長さ。曲がると、外側の車輪だけが余計に進む。'],
 ['ハンドル','輪をつかんで回す。外側の車輪が速くなり、反対側が遅くなる。手を離すと、左右の速さがそろう。'],
 ['アクセル','上へ押した深さで止まり、その速さで走り続ける。下へ戻すと止まる。'],
 ['薄い轍','前に薄く見える轍は、これから通る道。今のハンドルのまま進むと、左右の車輪がここを通る。通ったあとは濃くなる。']
];
const guide=document.createElement('details');guide.id='guide';guide.className='more';
guide.innerHTML='<summary>計器の見方</summary><dl>'+manual.map(m=>'<dt>'+m[0]+'</dt><dd>'+m[1]+'</dd>').join('')+'</dl>';
// 部品の置き場所。外から見る画面では、もとの並びに戻す。
function furnish(){
 const root=land.closest('main'),aside=document.querySelector('#run aside'),kicker=aside.querySelector('.kicker')||$('gloveBody').querySelector('.kicker'),stage=document.querySelector('#run .stage'),foot=document.querySelector('#run .foot'),bar=$('topbar');
 root.dataset.seat=document.body.dataset.seat='in';root.dataset.view=seated?'in':'out';
 $('screen').append($('bar'));aside.append($('deck'),$('controls'),$('look'),$('travel'));stage.after(glove);
 $('gloveBody').append($('title'),$('intro'),kicker,$('task'),$('feedback'),guide,$('notes'),$('cosmo'),foot);
 for(const el of [land,art]){
  if(seated){el.setAttribute('aria-hidden','true')}else el.removeAttribute('aria-hidden')
 }
 (seated?cab:$('screen')).append(bulk);if(seated)cab.append(glass)
}
function sit(on,quick){
 if(on===seated&&!quick)return;
 const view=()=>(ch===4?art:land),from=view().getBoundingClientRect();
 seated=on;viewDrag=null;seat.cam=null;seat.yaw=seat.pitch=0;furnish();
 s.lastGrid=null;s.spin=s.fling=null,s.orbit=s.pitch=0;W.cam=null;refreshSize();window.scrollTo(0,0);
 if(ch===5&&terrainKey===WILD)$('views').hidden=false;
 draw();
 const to=view().getBoundingClientRect();
 if(!reduce&&!quick&&view().animate&&from.width&&to.width)view().animate([{transformOrigin:'0 0',transform:'translate('+(from.left-to.left)+'px,'+(from.top-to.top)+'px) scale('+from.width/to.width+','+from.height/to.height+')'},{transformOrigin:'0 0',transform:'none'}],{duration:420,easing:'cubic-bezier(.3,.7,.2,1)'})
}
const turnOf=()=>{const v=speeds[0]+speeds[1];return v?(speeds[0]-speeds[1])/v:locked?0:bendOf(helm.x)};
const PERIOD={4:[TAU/2.4,TAU/2.4],5:[periodX,periodY],7:[TAU/bloomK,TAU/bloomK],8:[TAU/bandK,0]};
const near=(row,p)=>row.filter((q,i)=>i===row.length-1||norm(V(q.p,p,-1))<11);
// 乗っている車のまわりを、車の位置を原点にした座標で書き出す。
function aboard(){
 const c=turnOf(),wild=ch===5&&terrainKey===WILD;
 if(ch===5){
  const car=s.cars[0],f=car.now,id=wild?car.site:terrainKey,rel=p=>V(p,f.p,-1),put=q=>({...q,p:rel(q.p),tires:q.tires.map(rel)});
  const probe={site:car.site,q:car.q.slice()},ahead=[],steps=30,ds=.055;
  let end=false;
  const shifted=(q,k,w0)=>{const r=travelRates([q[0],q[1],q[2]+k*PI/2],w0,w,0);return w0===6?discPoint(q[0]+r[0],q[1]+r[1]):chart(w0,q[0]+r[0],q[1]+r[1],false)};
  const run=(q,at,bend,d)=>evolve(q,at,100*(1+bend),100*(1-bend),d);
  for(let i=0;i<=steps&&!end;i++){
   const at=wild?probe.site:id;
   if(i){probe.q=run(probe.q,at,c,ds);if(wild)crossOver(probe);else if(id===6&&hypot(probe.q[0],probe.q[1])>.97*discLimit)break}
   const w0=wild?probe.site:id,b=id===6?onFold(probe.q,0):rideBasis(probe.q,w0),T=b.T||V(mul(b.X,cos(probe.q[2])),b.Y,sin(probe.q[2]));
   ahead.push({p:wild?b.p:rel(b.p),N:b.N,side:cross(b.N,T),d:s.dist+i*ds,tires:[1,-1].map(k=>wild?shifted(probe.q,k,w0):rel(shifted(probe.q,k,w0)))})
  }
  const mid={site:car.site,q:car.q.slice()};for(let i=0;i<8;i++){const n=run(mid.q,wild?mid.site:id,0,.1);if(id===6&&hypot(n[0],n[1])>.97*discLimit)break;mid.q=n;if(wild)crossOver(mid)}
  const aim=rel(id===6?discPoint(mid.q[0],mid.q[1]):chart(wild?mid.site:id,mid.q[0],mid.q[1],false));
  const base={f:{...f,p:[0,0,0]},aim,ahead,key:'5/'+terrainKey,wide:seat.wide};
  if(wild)return {...base,ahead:base.ahead.map(q=>alongside(q,f.p)),wild:true,at:f.p};
  const P=PERIOD[id],q=P?car.q.slice(0,2).map((x,i)=>P[i]?wrap(x,P[i]):x):car.q.slice(0,2),ring=id<3;
  const grid=id===6?[1,1]:ring?[TAU/14,id===0?TAU/14:.34]:[.32,.28],shift=[0,1].map(i=>(car.q[i]-q[i])%grid[i]);
  const row=car=>Object.assign(near(car.tail.concat([car.now]),f.p).map(put),{team:0});
  const trails=s.cars.map((car,i)=>Object.assign(row(car),{team:s.double?i+1:0}));
  let stars=null;
  if(id===5&&gravityOn){stars=[];for(const b of bodies)for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const x=q[0]+wrap(b[0]-q[0],periodX)+i*periodX,y=q[1]+wrap(b[1]-q[1],periodY)+j*periodY,p=[x-q[0],y-q[1],b[5]-f.p[2]];if(norm(p)<14)stars.push({p,r:b[4],k:b[6]})}}
  return {...base,id,q,org:f.p,phase:shift.map(x=>-x),grid,trails,night:id===5,stars,far:id===5?9:id<3?6:id===6?5:8,
   span:id===0?[PI,PI]:ring?[PI,12]:id===3?[9,9]:[13,13],others:s.cars.slice(1).map((car,i)=>({f:{...car.now,p:rel(car.now.p),tires:car.now.tires.map(rel)},team:i+2}))}
 }
 const flat=ch===4?s.flat:!s.k,k=flat?0:ch===4?1:s.k;
 const carry=q=>{const f=toFrame(q,k);return {p:f.p,T:f.t,side:f.n,N:k?f.p:Z3}};
 // 再会の場面では、出発点を南極に見立てた経線の上を走る。
 const pole=(b,z)=>{const u=[sin(b),0,cos(b)];return flat?{x:z*sin(b),y:z*cos(b),h:PI/2-b}:{p:V(mul(u,sin(z)),[0,-1,0],cos(z)),t:V(mul(u,cos(z)),[0,1,0],sin(z)),n:cross(V(mul(u,sin(z)),[0,-1,0],cos(z)),V(mul(u,cos(z)),[0,1,0],sin(z)))}};
 const u=ch===4?rad(s.angle)/2:0,at=ch===4?pole(-u,PI*s.t):s.q,f=carry(at),rel=k?p=>mul(V(p,f.p,-1),1/k):p=>V(p,f.p,-1);
 const print=(q,d)=>{const e=carry(q),src=k?q:toFrame(q,0);return {p:rel(e.p),N:e.N,side:e.side,d,tires:[w,-w].map(o=>rel(offsetAt(src,k,o)))}};
 const l=1+c,r=1-c,ahead=[],ds=.05;let q=at;
 for(let i=0;i<=(ch===4?max(0,min(34,Math.floor(PI*(1-s.t)/ds))):34);i++){if(i)q=wheelStep(q,l*ds,r*ds,k);ahead.push(print(q,s.dist?s.dist+i*ds:i*ds))}
 let z=at;for(let i=0;i<8;i++)z=wheelStep(z,.1,.1,k);
 const trails=[];
 if(ch===4)for(const side of [-1,1]){const n=round(60*s.t)+1;trails.push(Object.assign(samples(n,t=>print(pole(side*u,PI*s.t*t),0)),{team:side<0?1:2}))}
 else{let last=-9;const row=[];for(const e of s.trail){if(e.d-last<.03&&e!==s.trail[s.trail.length-1])continue;last=e.d;const pos=rel(e.p);if(norm(pos)>11)continue;row.push(print(k?e:{x:e.p[0],y:e.p[1],h:atan2(e.t[1],e.t[0])},e.d))}trails.push(row)}
 const out={f:{p:[0,0,0],T:f.T,side:f.side,N:f.N},aim:rel(carry(z).p),ahead,trails,key:'g'+ch+s.example,wide:seat.wide,id:-1,k,q:flat?f.p.slice(0,2).map(x=>x%.28):[0,0],phase:[0,0],grid:[.28,.28],span:[0,0],org:[0,0,0],far:k?9:6.5};
 if(ch===4){const o=carry(pole(u,PI*s.t));out.others=[{f:{p:rel(o.p),T:o.T,side:o.side,N:o.N,tires:[1,-1].map(d=>rel(V(o.p,o.side,d*w)))},team:2}]}
 if(s.gates&&k){
  out.gates=s.gates.map(d=>({p:rel(d.p),T:d.t,S:d.n,N:d.p,hit:d.hit,flash:d===s.lastGate&&s.flash>0}));
  const axis=ch===2||s.fromLatitude?[0,1,0]:s.anchor.n,pts=samples(120,t=>turn(s.anchor.p,axis,TAU*t));
  out.course={p:pts.map(rel),N:pts,S:pts.map((p,i)=>unit(cross(p,V(pts[(i+1)%120],pts[(i+119)%120],-1))))}
 }
 return out
}
// 車の全体と、その先のはしごが見えるように、目を後ろの上へ引く。
const HIGH=4.9,BACK=4.1;
let ride=null,ready=false;
function seatCamera(dt){
 const a=ride=surfaceAtlas.active()?surfaceAtlas.aboard():aboard(),{f}=a;let m=seat.cam;
 const fresh=!m||seat.key!==a.key;if(fresh){m=seat.cam={N:f.N,T:f.T,tip:null,f:330,roll:0};seat.key=a.key}
 const ease=k=>fresh||!dt?+fresh:1-exp(-dt*k),pull=(from,to,k)=>{const v=V(from,V(to,from,-1),ease(k));return norm(v)>.05?unit(v):to};
 const soft=a.soft||0;m.N=pull(m.N,f.N,mix(16,7,soft));m.T=pull(m.T,f.T,mix(18,7.5,soft));m.T=unit(V(m.T,m.N,-dot(m.T,m.N)));
 // 遅れて付いていく目でも、車が画面の外へ出る手前で遅れを頭打ちにする。
 const lag=(x,y,l)=>l*Math.tanh(atan2(x,y)/l),hold=clamp(.0014*seat.wide,.24,.55),yaw=lag(dot(m.T,f.side),dot(m.T,f.T),hold);
 const pitch=lag(dot(m.N,f.T),dot(m.N,f.N),dot(m.N,f.T)<0?.075:.4),bank=lag(dot(m.N,f.side),dot(m.N,f.N),.5);
 const N=unit(V(V(f.N,f.T,Math.tan(pitch)),f.side,Math.tan(bank)));let T=V(mul(f.T,cos(yaw)),f.side,sin(yaw));T=unit(V(T,N,-dot(T,N)));
 const S=cross(N,T);
 // 目は車体後縁の上。走行面の法線に沿って座り、見回しても車体の位置は変えない。
 // 低い糸の車では少し低く座る。乗り換えのときは急に地平が動かないようにする。
 const height=!showOld&&model===1?HIGH*.84:HIGH;
 m.height=fresh||!play||reduce?height:mix(m.height,height,ease(10));
 const eye=V(mul(f.N,m.height*w*(a.low||1)),f.T,-BACK*w),d=V(a.aim,f.p,-1);
 // 道の先を追う角度には上限を設け、急な傾きでも視界を保つ。
 const wide=clamp((seat.wide-250)/420),short=seat.wide>700&&cab.clientHeight<=520?.12:clamp((seat.foot-154)/90);
 const goal=.365+.075*wide+clamp(.5*atan2(-dot(d,N),max(.05,dot(d,T))),-.085,.11)+short*.45;m.tip=m.tip===null||!play?goal:mix(m.tip,goal,ease(4));
 const v=(speeds[0]+speeds[1])/200*(a.wild?PACE:1);
 const focal=(335-min(100,v*34))*clamp(seat.wide/800,.6,.92)*(1-short*.52);
 m.f=fresh||!play?focal:mix(m.f,focal,ease(3));
 m.roll=mix(m.roll,reduce?0:helm.x*.045,ease(5));
 if(!seat.drag&&play&&v){seat.yaw*=exp(-dt*.9);seat.pitch*=exp(-dt*.9)}
 const down=m.tip-seat.pitch,flat=V(mul(T,cos(seat.yaw)),S,-sin(seat.yaw)),Z=V(mul(flat,cos(down)),N,-sin(down));
 let R=unit(cross(Z,N)),U=cross(R,Z);
 // ひだの斜面では、頭を少し水平へ戻す。車の傾きで斜面が分かる。
 const tilt=m.roll+(a.up&&!reduce?.45*atan2(dot(a.up,R),max(.2,dot(a.up,U))):0);R=V(mul(R,cos(tilt)),U,-sin(tilt));U=cross(R,Z);
 W.seat={p:a.wild?V(a.at,eye):eye,R,U,Z,N:N,f:m.f}
}
// 車輪が蹴り上げる光の粒。車と一緒に動く枠で持つので、速く走っても運転席の視界に残る。
// 座標は車の幅の半分を 1 として、前・左・上。回る速さに比例して増え、外側の車輪ほど多く出る。
const glints=[],glintAt=[0,0];
function glintStep(dt){
 if(reduce){glints.length=0;return}
 for(const q of glints)q.age+=dt;
 let n=0;for(const q of glints)if(q.age<q.life)glints[n++]=q;glints.length=n;
 for(let j=0;j<2;j++){
  glintAt[j]+=max(0,speeds[j])*dt*.62;
  while(glintAt[j]>=1){
   glintAt[j]--;if(glints.length>90)continue;
   const r=Math.random,o=j?-1:1;
   glints.push({j,age:0,life:.3+.42*r(),p:[-.25-.3*r(),o*(.98+.14*r()),.05],v:[-.5-2.5*r(),o*(.35+1.9*r()**2),1.6+3.4*r()],r:.05+.075*r()**2,turn:r()*TAU})
  }
 }
}
// at は車の枠の点を画面へ移す。scale は、その点での車幅の半分の大きさ。
function glintDraw(c,at,scale){
 if(!glints.length)return;
 c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
 for(const q of glints){
  const t=q.age,x=t/q.life,h=q.p[2]+q.v[2]*t-3.7*t*t;if(h<0)continue;
  const o=at(q.p[0]+q.v[0]*t,q.p[1]+q.v[1]*t,h);if(o[2]<.03)continue;
  const fade=smooth(clamp(x*7))*(1-x)**.8*(.72+.28*sin(q.turn+t*38)),r=clamp(scale(o)*q.r,1,5.2),tint=q.j?'255,176,112':'122,246,228';
  glow(c,o[0],o[1],r*2.9,tint,.55*fade);
  // 四つの角をもつ星。白い芯のまわりに、車輪の色がにじむ。
  c.globalAlpha=fade;c.fillStyle=q.j?'#ffe3bd':'#dcfff7';c.beginPath();
  for(let k=0;k<8;k++){const a=k*PI/4+q.turn*.1,l=r*(k%2?.27:1.35);c.lineTo(o[0]+l*cos(a),o[1]+l*sin(a))}
  c.fill()
 }
 c.restore()
}
// 同じ目・焦点距離・姿勢で路面とミニカーを投影。車輪の原点は轍の接地点。
function onboardCar(c,a){
 const camera=W.view,f=a.f,origin=a.at||f.p;
 const eye=V(camera.p,origin,-1),axis=v=>[dot(v,camera.R),-dot(v,camera.U),dot(v,camera.Z)];
 const t=axis(f.T),l=axis(f.side),n=axis(f.N),near=.012;
 // 投影後も深さとカメラ座標を保持する。横や後ろを向いたときの近面切断にも使う。
 const project=(u,v,z)=>{
  const k=camera.f/max(near,z);
  return [300+k*u,222+k*v,z,u,v]
 };
 const point=q=>project(...axis(V(q,camera.p,-1))),p=point(origin);
 const at=(x,y,h,o=p)=>project(o[3]+w*(x*t[0]+y*l[0]+h*n[0]),
   o[4]+w*(x*t[1]+y*l[1]+h*n[1]),o[2]+w*(x*t[2]+y*l[2]+h*n[2]));
 const scale=q=>camera.f*w/max(q[2],near);seat.carY=at(0,0,1)[1];seat.carX=at(0,0,1)[0]-300;
 const lens={at,scale,eye:[dot(eye,f.T)/w,dot(eye,f.side)/w,dot(eye,f.N)/w],rim:atan2(dot(eye,f.T),dot(eye,f.N)-tireR*w),
  bead(o,r,col,alpha,paint){
   if(o[2]<=near)return;
   const size=scale(o)*r;
   paint(samples(size>6?40:16,t=>[o[0]+size*cos(TAU*t),o[1]+size*sin(TAU*t),o[2]]),col,0,alpha)
  },
  path(pen,pts,stroke){
   let prev=stroke?null:pts[pts.length-1],started=false;
   pen.beginPath();
   for(const q of pts){
    const visible=q[2]>=near;
    if(prev&&visible!==(prev[2]>=near)){
     const t=(near-prev[2])/(q[2]-prev[2]),k=camera.f/near;
     const x=300+mix(prev[3],q[3],t)*k,y=222+mix(prev[4],q[4],t)*k;
     if(stroke&&visible)pen.moveTo(x,y);else pen.lineTo(x,y);
     started=true
    }
    if(visible){
     if(started)pen.lineTo(q[0],q[1]);else pen.moveTo(q[0],q[1]);
     started=true
    }
    prev=q
   }
   return started
  }
 };
 // 面の表裏や交差の前後は、視線を振っても目の位置から決まる。
 const dir=unit(eye),basis=v=>[0,0,dot(dir,v)];
 const feet=a.wild?f.tires.map(point):[at(0,1,0),at(0,-1,0)];
 racer({p,T:basis(f.T),L:[0,0,0],N:basis(f.N),g:scale(p),feet,
  dist:ch===4?[PI*s.t,PI*s.t]:[s.l,s.r],link:locked||speeds[0]===speeds[1],pen:c,lens})
}
function seatGlints(c,a){
 const v=W.view,f=a.f,o=a.at||f.p;
 glintDraw(c,(x,y,h)=>{const d=V(V(V(V(o,f.T,x*w),f.side,y*w),f.N,h*w),v.p,-1),z=dot(d,v.Z),k=v.f/max(z,.012);return [300+k*dot(d,v.R),222-k*dot(d,v.U),z]},q=>v.f*w/max(q[2],.012))
}
function windowDraw(){
 if(!ready)seatCamera(0);ready=false;
 if(!gl)return;
 const keep=W.view,a=ride;W.view=W.seat;a.wide=seat.wide;
 if(a.wild){W.flow=play&&!reduce?speeds.reduce((x,y)=>x+y)*PACE/200:0;gl.render(null,a)}else gl.drive(a);
 const c=gx,H=glass.height,k=H/444;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,glass.width,H);
 c.setTransform(k,0,0,k,k*(seat.wide-600)/2,0);c.lineJoin=c.lineCap='round';
 for(const {f,team} of a.others||[]){
  const [x,y,z]=seen(f.p);if(z<.12||dot(f.N,V(W.view.p,f.p,-1))<0)continue;
  racer({p:[x,y],T:facing(f.T),L:facing(f.side),N:facing(f.N),g:W.view.f*w/z,feet:f.tires.map(seen),dist:[s.l??PI*s.t,s.r??PI*s.t],team:a.night?nocturne[team-1]:tickColor[team-1],link:true,pen:c})
 }
 // 左右に分割せず、一台を一度だけ描く。
 const left=300-seat.wide/2;
 onboardCar(c,a);seatGlints(c,a);
 const shade=c.createLinearGradient(0,372,0,444);shade.addColorStop(0,'rgba(9,24,30,0)');shade.addColorStop(1,'rgba(9,24,30,.72)');c.globalAlpha=1;c.fillStyle=shade;c.fillRect(left,372,seat.wide,72);
 W.view=keep;
 cab.dataset.drawn=(+cab.dataset.drawn||0)+1
}
// 一覧で走行が止まっている間だけ、プログラム・曲面・天体を順に準備する。
// 途中で選ばれたら同じ位置から同期的に完了し、最新の穴にだけメッシュを割り当てる。
function advanceGL(){
 try{
  const step=(buildingGL??=setupGL()).next();
  if(!step.done)return;
  preparedGL=step.value||false
 }catch(e){console.error(e);preparedGL=false}
 buildingGL=null
}
function warmGL(dialog){
 const paused=()=>gl===null&&preparedGL===null&&dialog.open&&dialog.classList.contains('map')&&!document.hidden;
 if(glScheduled||!paused())return;
 glScheduled=true;
 setTimeout(()=>{
  glScheduled=false;
  if(!paused())return;
  const start=performance.now();
  do{advanceGL()}while(preparedGL===null&&performance.now()-start<4);
  warmGL(dialog)
 },4)
}
function readyGL(){
 if(gl===null){
  while(preparedGL===null)advanceGL();
  gl=preparedGL;
  if(gl)for(const o of W.sites)gl.upload(o);
  layoutDirty=true
 }
 return gl
}
mirrorBar.onclick=()=>sit(false);seatBtn.onclick=()=>sit(true);
cab.onpointerdown=e=>{if(seat.drag||e.button)return;seat.drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:seat.yaw,pitch:seat.pitch};capture(cab,e)};
cab.onpointermove=e=>{const d=seat.drag;if(!d||d.id!==e.pointerId)return;const f=2.6/cab.clientWidth;seat.yaw=clamp(d.yaw-(e.clientX-d.x)*f,-2.6,2.6);seat.pitch=clamp(d.pitch+(e.clientY-d.y)*f,-.9,.9);dirty=true};
cab.onpointerup=cab.onpointercancel=cab.onlostpointercapture=e=>{if(seat.drag?.id===e.pointerId)seat.drag=null};
function wildTick(dt,ms){
 if(gl)gl.pace(play?ms:0);
 wildCamera(dt);dirty=true
}
function cosmoNotes(on){
 $('notes').hidden=on;const el=$('cosmo');el.hidden=!on;if(!on||el.childElementCount)return;
 const a=(u,t)=>'<a href="'+u+'">'+t+'</a>';
 el.innerHTML=more(['まっすぐ走ったのに、別の宇宙にいる','紙に描かれた人には「上」がない。それと同じで、膜の上を走る車にも、膜から離れる向きはない。左右の車輪を同じだけ回して、まっすぐ進む。ハンドルも車輪の速さも変わらないので、乗っている人には、道が曲がったとは感じられない。それでも地面のほうが曲がっているので、行き先は変わり、気がつくと頭の上にあったもう一枚の宇宙を走っている。'],'<h3 class="where">面に描いた宇宙</h3><p>ここで走る膜は、私たちの立体の宇宙を、次元を一つ減らして面に描いた模型。私たちの宇宙は大きな空間に浮かぶ一枚の膜かもしれない、と考える物理学者がいる。その考えでは、本当の膜は面ではなく立体の広がりを持ち、二枚の膜のあいだは、私たちには見えないもう一つの向きになる。まだ誰も見たことはなく、ここでは二つをつなぐ道を想像して、車で走れるようにした。</p><p>膜の外へ出なくても、地面の曲がりを知る方法はある。まっすぐ走る二台を並べて出し、間隔の変わり方を測ればいい。平らな地面なら、開き方はいつも一定。球面なら、開いたあとで縮み、双曲山脈なら、どんどん速く開いていく。</p><h3 class="where">どこまでが、いまの学説か</h3><div class="shelf">'+
 '<section><h3>観測されている</h3><p><b>ブラックホールと重力レンズ</b>　重い天体のまわりで光が曲がる。この画面でも、穴や口のまわりで星の像が弧に引き伸ばされる。曲がり方は簡単な式による見立て。</p><p><b>重力波</b>　時空の伸び縮みが波になって伝わる。ワームホールが開くときと切れるときに、膜の上を広がる波として描いた。実際の揺れは途方もなく小さく、ここでは大きく誇張している。</p></section>'+
 '<section><h3>理論にはあるが、見つかっていない</h3><p><b>膜宇宙</b>　物質は膜の上に閉じ込められ、重力は膜の外にも伝わるという模型。弦理論では、端のある弦は膜に付き、輪になった閉じた弦は膜から離れて動ける。画面では、膜の上で揺れる桃色の小さな弧が端のある弦、膜のあいだを漂う金色の輪が閉じた弦。'+a('https://link.springer.com/article/10.12942/lrr-2010-5','膜宇宙の総説')+'</p><p><b>通り抜けられるワームホール</b>　膜宇宙の一種である模型では、人が通れるワームホールがありうるという論文がある。'+a('https://arxiv.org/abs/2008.06618v2','論文')+'　また、膜と反対の性質をもつ膜とを、弦の電荷を帯びたワームホールが結ぶ形も調べられている。'+a('https://arxiv.org/pdf/1012.1494','論文')+'</p><p><b>底の見えない穴</b>　ブラックホールには、光も戻れなくなる境目があり、地平面と呼ぶ。電気を限界までため込んだ穴では、そこへ続く道が限りなく長くなる。限界に近い二つの穴の道をつなぎ、通り抜けられるようにした、理論の上での答えがある。'+a('https://arxiv.org/abs/1807.04726v2','論文')+'　ワームホールは、外から見るかぎりブラックホールとほとんど見分けがつかないかもしれない、という研究もある。'+a('https://ar5iv.arxiv.org/html/0704.2667','論文')+'　どちらも、実物は見つかっていない。</p><p><b>ホワイトホール</b>　重力の理論の式には現れるが、星がつぶれてできる穴には伴わない。作る仕組みが知られておらず、できても不安定とされ、確かな観測もない。重力とミクロの世界の法則を合わせる研究には、小さなブラックホールが最後にホワイトホールへ移るという仮説がある。そのため、ふだんは消してあり、「仮説を灯す」と小さな穴が裏返る。'+a('https://en.wikipedia.org/wiki/White_hole','概説')+'</p></section>'+
 '<section><h3>この作品の想像</h3><p><b>ブラックホールの底が、となりの膜へ抜けること。</b>ここはフィクション。長い喉どうしをつなぐ理論の解を手本に、行き先を別の膜にした。車で通れる太さや、深さ 1600 m という長さも、この作品で決めた。ふつうのブラックホールは、地平面を越えると引き返せず、別の宇宙へ出られるという証拠もない。</p><p>閉じた弦が膜を渡った跡が太くなり、車の通れるワームホールになるところ。弦が二枚の膜の間を渡ると、その跡は筒の形を描く。そこから着想した。</p><p>生まれては消える間隔、膜の間の近さ、切れるときに弦の輪が二つ飛び出すことも想像。車にかかる重力は扱わず、空間の形だけを走っている。</p></section></div>'+
 '<details><summary>計算のしかたまで知りたい人へ</summary><div><h3>本物の重力とのちがい</h3><p>曲がった面の上で、曲がらずに進む道を測地線という。物が落ちる動きも、時間まで合わせた四次元の時空の測地線として表される。この作品が描くのは空間の形だけなので、くぼみの脇で曲がる角度は、本物の重力の強さを表さない。</p><h3>まっすぐは、筒の中でもまっすぐか</h3><p>膜も、口も、筒も、ひと続きの曲面として計算している。車が口の縁を越えるときは、同じ点と同じ向きを引き継ぐ。左右の輪が同じ速さなら、どこでも測地線をたどる。</p><p>口の中心をねらえば反対側へ抜ける。少しずれると、筒を回り込みながら抜けるか、口の縁で曲がって元の膜へ戻る。軸のまわりに回転対称な所では、r cos θ が道に沿って変わらない。ここで r は軸からの半径、θ は進む向きと輪の方向がなす角。r cos θ が喉の半径より小さい道だけが、向こうへ抜ける。</p><p>向こうの膜に出ると、車は逆さになる。左右は入れ替わらない。カメラも車の足元を下として、一緒に裏返る。</p></div></details>');
 const white=document.createElement('button');white.id='whiteOn';white.type='button';white.onclick=()=>{W.white=!W.white;if(reduce)W.flip=+W.white;dirty=true};
 [...el.querySelectorAll('b')].find(b=>b.textContent==='ホワイトホール').parentNode.after(white)
}
// Center the original projection within a wider window, extending both sides.
// 描画が追いつかない端末では、解像度を少し下げて動きの滑らかさを守る。下げても速くならなければ元に戻す。
let sharp=1;
const pacer={n:0,sum:0,skip:30,from:0,was:0,done:false};
function tempo(ms){
 const m=pacer;if(m.done||ms>400||ms<3||document.hidden)return;if(m.skip>0){m.skip--;return}
 m.sum+=ms;if(++m.n<40)return;
 const mean=m.sum/m.n;m.n=m.sum=0;
 if(m.from){if(mean>m.was*.94){sharp=m.from;m.done=true;refreshSize();return}m.from=0}
 if(mean<19.5)return;
 if(sharp<.62){m.done=true;return}
 m.from=sharp;m.was=mean;sharp*=.82;m.skip=8;refreshSize()
}
let overscan=0,fieldWidth=600,px=1.5,layoutDirty=true,trackWeight=1;
function reframe(){
 const scene=ch===4?art:land;
 // 動きの途中の変形に左右されない、置かれた大きさで測る。
 const css=getComputedStyle(scene),ww=parseFloat(css.width),hh=parseFloat(css.height);
 if(!ww||!hh)return;
 trackWeight=clamp(420/hh,1,seated?2.3:1.16);fieldWidth=444*ww/hh;overscan=(fieldWidth-600)*.5;
 if(seated)seat.wide=444*cab.clientWidth/cab.clientHeight;
 if(ch===4){const sw=max(600,fieldWidth);art.setAttribute('viewBox',[(600-sw)/2,0,sw,444].join(' '));return}
 const scale=min(window.devicePixelRatio||1,2,2900/ww)*(surfaceAtlas.active()?sharp:1);
 const pw=round(ww*scale),ph=round(hh*scale);
 if(land.width!==pw||land.height!==ph){land.width=pw;land.height=ph}
 if(ch!==5||terrainKey===5||terrainKey===WILD)return;
 const h=round(min(742,max(seated?210:395,hh*(window.devicePixelRatio||1)),sqrt(((terrainKey===3||terrainKey===4||terrainKey>=7)?456000:750000)*hh/ww)));
 pad=terrainKey>=7?84:0;
 px=h/444;
 const x=round((fieldWidth+2*pad)*px),height=round((444+2*pad)*px);
 if(rw!==x||rh!==height){
  rh=height;rw=x;raster.width=rw;raster.height=rh;
  pic=rc.createImageData(rw,rh);cols=pic.data;depth=new Float32Array(rw*rh);
 }
 s.lastGrid=null
}
let sizes=0;
function refreshSize(){sizes++;layoutDirty=true;dirty=true}
window.addEventListener('resize',refreshSize);
if(window.ResizeObserver){const observer=new ResizeObserver(refreshSize);observer.observe(cab);observer.observe($('deck'));observer.observe(land);observer.observe(art)}
function paper(){
 const c=ctx,k=land.width/fieldWidth;
 c.setTransform(k,0,0,land.height/444,k*overscan,0);
 c.globalAlpha=1;c.clearRect(-overscan-1,0,fieldWidth+2,444);
 c.lineJoin='round';c.lineCap='round';return c
}

function draw(){
 dirty=false;let sized=layoutDirty;if(layoutDirty){layoutDirty=false;reframe()}
 if(!surfaceAtlas.active()&&seated&&!readyGL()){seated=false;furnish();seatBtn.hidden=true;reframe()}
 if(!surfaceAtlas.active()&&gl&&(sized||layoutDirty))gl.fit();
 // 窓は毎コマ、ミラーは二コマに一度描く。
 const wildNow=ch===5&&terrainKey===WILD,skip=seated&&!wildNow&&play&&(mirrorBeat^=1);
 if(seated&&!wildNow)windowDraw();
 let task='',badge='',feedback='',progress='',plot='',next=ch===5?'最初に戻る ↺':chapters[ch+1][0]+'へ　→';
 const [l,r]=speeds;
 if(ch<4){
  set('detail',s.detail?'全体に戻す':'近くで追う');$('detail').setAttribute('aria-pressed',String(s.detail));dashboardDraw();if(!skip)renderLand();
  let side=r>l?'左':'右';
  set('label','運転');
  badge=!l&&!r?'停止':l===r?'直進':side+'へ旋回';
  progress='道のり '+(s.dist*100).toFixed(0)+' m';
  task='輪をつかんで回す。アクセルは、踏んだ深さで速さが決まる。';
  feedback='二本の針は左右の車輪の速さ。まっすぐ走ると、一本に重なる。';
  if(ch===0&&s.example!=null){
   task=s.example===4?'合計は同じでも、途中で二回曲がった。':'右へ切り、次に左へ、同じ時間だけ切る。';
   feedback='進んだ距離　左 '+(100*s.l).toFixed(1)+' m　右 '+(100*s.r).toFixed(1)+' m';
  }
  if(ch===1){
   $('bend').value=round(100*s.k);set('bendOut',round(100*s.k)+'%');
   feedback='丸みを変えると、ここまでの運転を新しい地面で再現する。'
  }
  if(ch===2){
   select('roads',l===r?1:helm.auto?0:-1);
   task='門の列に沿うには、ハンドルをどう保てばいいだろう。';
   feedback='「緯線に沿うハンドル」は、左へ少し切ったまま走る。どちらも同じ場所から出発する。'
  }
  if(ch===3){
    $('align').hidden=!s.mark;
    $('align').onclick=()=>{s.flat=!s.flat;if(reduce)s.look=+s.flat;draw()};
    set('align',s.flat?'追走に戻す':'道を赤道にして見る');
    task=s.mark?(s.flat?'左右の轍は赤道を挟んで鏡写し。':'アクセルの踏み方を変えても、門を通り抜けられる？'):'好きな向きまで曲がったら、手を離してみよう。';
    feedback=s.mark?'手を離してからの回転　左 '+((s.l-s.mark.l)/RC).toFixed(2)+' 周　右 '+((s.r-s.mark.r)/RC).toFixed(2)+' 周':'手を離した瞬間の向きに沿って、大円の上に新しい門が並ぶ。';
    if(!s.mark)next='手を離す'
  }
  if(!l&&!r)task=play?'アクセルを上へ押すと走り出す。':'アクセルを上へ押すか、「走る」で走り出す。';
 }else{
  if(ch===4)pairDisplay();else rideDisplay(skip);
  set('play',s.atEdge?'↻ 再出発':play&&helm.v?'Ⅱ 停止':ch===4&&s.t===1?'↺ もう一度':'▶ 走る');
  return
 }
 set('task',task);set('badge',badge);set('feedback',feedback);set('progress',progress);
 set('next',next);set('play',play&&helm.v?'Ⅱ 停止':(ch>=4&&s.t===1||s.example===4)?'↺ もう一度':'▶ 走る')
}
let beat=0,dashBeat=0;
function tick(now){
 if(!onScreen||$('driveMenu')?.open){prev=0;beat=0;requestAnimationFrame(tick);return}
 if(!hall.hidden){prev=0;showroom(now);requestAnimationFrame(tick);return}
 const wildNow=ch===5&&terrainKey===WILD;
 const live=seated||wildNow;
 if(prev&&!live&&now-prev<22&&!dirty){requestAnimationFrame(tick);return}
 // 画面の更新間隔の細かな揺れを、車とカメラの動きに持ち込まない。
 const ms=prev?now-prev:0;beat=live&&abs(ms-beat)<9?mix(beat,ms,.12):ms;let dt=surfaceAtlas.active()?(document.hidden?0:min(.4,ms/1000)):min(.08,beat/1000);prev=now;
 if(ch===3&&s.tilt!=null&&s.mark&&s.tilt<1){s.tilt=reduce?1:min(1,s.tilt+dt*.75);dirty=true}
 if(ch===3&&s.look!==+s.flat){s.look+=clamp(+s.flat-s.look,-dt*1.4,dt*1.4);dirty=true}
 if(ch===4&&s.reveal!==+s.fan){s.reveal+=clamp(+s.fan-s.reveal,-dt*1.5,dt*1.5);dirty=true}
 if(ch<4&&s.close!==+s.detail){s.close+=clamp(+s.detail-s.close,-dt*2,dt*2);dirty=true}
 if(ch===5&&s.zoom!==+s.zoomed){s.zoom+=clamp(+s.zoomed-s.zoom,-dt*1.4,dt*1.4);dirty=true}
 driveTick(dt);if(play)glintStep(min(dt,.05));if(!garage.hidden)showGarage(now);
 if(play){
  s.age+=dt;s.phase+=dt*4;dirty=dirty||!!speeds[0]||!!speeds[1]||!!s.auto||ch>=4;
  if(ch<4){
   s.flash=max(0,s.flash-dt);
   if(ch===1&&s.auto){
    const v=round(smooth(clamp((s.age-1)/5))*100)/100;reshape(v);if(v===1)s.auto=false
   }
   if(ch===0&&s.example!=null&&s.example<4){
    let remain=dt;
    while(remain>1e-8&&s.example<4){
     const slot=Math.floor(s.example),n=min(remain,slot+1-s.example);
     steer(slot===1?.22:slot===2?-.22:0,true);gear();roll(n);remain-=n;s.example+=n
    }
    if(s.example===4)play=false
   }else if(speeds[0]||speeds[1]){let n=Math.ceil(dt/.025);for(let i=0;i<n;i++)roll(dt/n)}
  }else if(ch===4){
   s.t=min(1,s.t+dt*speeds[0]/(100*PI));if(s.t>=1){s.done=true;play=false}
  }else{rideAdvance(dt)
  }
 }
 if(wildNow&&!surfaceAtlas.active()&&(play||viewDrag||dirty||W.mode!==W.last)){wildTick(dt,ms);W.last=W.mode}
 if(play&&ms&&surfaceAtlas.active())tempo(ms);
 if(seated&&(dirty||play||seat.drag)){if(surfaceAtlas.active())surfaceAtlas.fit();if(gl&&play&&ms&&!wildNow)gl.pace(ms);seatCamera(dt);ready=true;dirty=true}
 if(dirty)draw();
 requestAnimationFrame(tick)
}
function toggle(){
 if(ch===5&&s.atEdge){
  const {az,elev}=s;launchRide();s.az=az;s.elev=elev;play=true;draw();return
 }
 if(!play&&s.example===4){$('example').click();return}
 if(!play&&ch===4&&s.t>=1)s.t=0;
 if(!helm.v){go();play=true}else play=!play;
 draw()
}
$('nav').innerHTML=chapters.map((c,i)=>'<button type="button" data-v="'+i+'"><i>0'+(i+1)+'</i>'+c[0]+'</button>').join('');
$('nav').onclick=e=>{let b=e.target.closest('button');if(b)begin(+b.dataset.v)};
$('prev').onclick=()=>begin(max(0,ch-1));
$('next').onclick=()=>{
 if(ch===3&&!s.mark){steer(0);play=true;draw();return}
 begin((ch+1)%6)
}
$('play').onclick=toggle;
$('reset').onclick=()=>begin(ch,true);
$('time').oninput=e=>{play=false;s.review=s.fromPair=false;s.t=+e.target.value/1000;draw()};
function local(e){
 const p=art.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(art.getScreenCTM().inverse())
}
art.onpointerdown=e=>{
 if(ch!==4||viewDrag)return;
 viewDrag={id:e.pointerId};capture(art,e);pairEdit(e)
};
art.onpointermove=e=>{if(viewDrag&&viewDrag.id===e.pointerId&&ch===4)pairEdit(e)};
// 右へ x、下へ y だけ、手前の面を指と一緒に動かす。
function spin(x,y){
 let [r,u,t]=s.spin||[[1,0,0],[0,1,0],[0,0,1]];
 t=V(mul(t,cos(x)),r,-sin(x));t=unit(V(mul(t,cos(y)),u,sin(y)));
 r=unit(cross(V(u,t,-dot(u,t)),t));s.spin=[r,cross(t,r),t];dirty=true
}
// 指を払うと、少しだけ回り続けて止まる。
function glide(){
 const g=s.fling;if(!g)return;
 const now=performance.now(),dt=min(.05,(now-g.at)/1000);g.at=now;
 spin(g.x*dt,g.y*dt);g.x*=exp(-dt*3.2);g.y*=exp(-dt*3.2);
 if(hypot(g.x,g.y)<.03)s.fling=null
}
land.onpointerdown=e=>{
 if(ch!==5||viewDrag||seated)return;
 s.fling=null;
 viewDrag={px:e.clientX,py:e.clientY,at:e.timeStamp,vx:0,vy:0,id:e.pointerId,x:e.clientX,y:e.clientY,a:s.zoomed||terrainKey===WILD?s.orbit:s.az,b:s.zoomed||terrainKey===WILD?s.pitch:s.elev};capture(land,e)
};
land.onpointermove=e=>{
 if(ch!==5||!viewDrag||viewDrag.id!==e.pointerId)return;
 const f=4/land.getBoundingClientRect().width;
 if(surfaceAtlas.active()&&surfaceAtlas.free()){
  const box=land.getBoundingClientRect(),d=viewDrag,k=4.2/min(box.width,box.height),x=(e.clientX-d.px)*k,y=(e.clientY-d.py)*k,dt=max(.004,(e.timeStamp-d.at)/1000),a=min(1,dt*18);
  d.vx=mix(d.vx,x/dt,a);d.vy=mix(d.vy,y/dt,a);d.px=e.clientX;d.py=e.clientY;d.at=e.timeStamp;spin(x,y);return
 }
 if(terrainKey===WILD){s.orbit=viewDrag.a+(e.clientX-viewDrag.x)*f*1;s.pitch=clamp(viewDrag.b+(e.clientY-viewDrag.y)*f,-.5,1.1);dirty=true;return}
 if(s.zoomed){
  s.orbit=viewDrag.a-(e.clientX-viewDrag.x)*f;
  s.pitch=clamp(viewDrag.b+(e.clientY-viewDrag.y)*f,-.46,.78);dirty=true;return
 }
 s.az=viewDrag.a-(e.clientX-viewDrag.x)*f;
 s.elev=clamp(viewDrag.b+(e.clientY-viewDrag.y)*f,terrainKey===5?.29:terrainKey===3?.895:terrainKey===4?.245:terrainKey===7?.36:terrainKey===8?.79:-1.48,1.54);
 dirty=true
};
for(const target of [land,art])target.onpointerup=target.onpointercancel=target.onlostpointercapture=e=>{
 const d=viewDrag;if(d?.id!==e.pointerId)return;viewDrag=null;
 if(target===land&&e.type==='pointerup'&&!reduce&&surfaceAtlas.active()&&surfaceAtlas.free()&&e.timeStamp-d.at<70){
  const v=hypot(d.vx,d.vy),k=min(1,7/max(v,.01));if(v>.35){s.fling={x:d.vx*k,y:d.vy*k,at:performance.now()};dirty=true}
 }
};
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!garage.hidden){openGarage(false);return}
 if(surfaceAtlas.modal()||$('driveMenu')?.open||!garage.hidden)return;
 if(hall.hidden&&driveKey(e,true))return;
 if(e.target!==document.body&&e.target!==land)return;if(!hall.hidden){if(e.key===' '){e.preventDefault();$('motion').click()}return}
 if(e.key===' '){e.preventDefault();toggle()}
 if(ch===5&&e.shiftKey&&e.key.startsWith('Arrow')){
  e.preventDefault();
  if(surfaceAtlas.active()&&surfaceAtlas.free()){s.fling=null;spin(e.key==='ArrowRight'?.13:e.key==='ArrowLeft'?-.13:0,e.key==='ArrowUp'?-.13:e.key==='ArrowDown'?.13:0);draw();return}
  if(s.zoomed||terrainKey===WILD){s.orbit+=e.key==='ArrowRight'?-.13:e.key==='ArrowLeft'?.13:0;
   s.pitch=clamp(s.pitch+(e.key==='ArrowUp'?-.1:e.key==='ArrowDown'?.1:0),-.46,.78);draw();return}
  s.az+=e.key==='ArrowRight'?-.13:e.key==='ArrowLeft'?.13:0;
  s.elev=clamp(s.elev+(e.key==='ArrowUp'?-.1:e.key==='ArrowDown'?.1:0),terrainKey===5?.29:terrainKey===3?.895:terrainKey===4?.245:terrainKey===7?.36:terrainKey===8?.79:-1.48,1.54);draw()
 }
});
window.addEventListener('keyup',e=>driveKey(e,false));
window.addEventListener('blur',letGo);
document.addEventListener('visibilitychange',()=>{prev=0;letGo()});
let pose=0,rotateOn=!reduce,clock=0,stamp=0,az=.648,el=.491;
const hall=$('hall'),run=$('run'),shelf=$('collection');
const num=i=>codes[Math.floor(i/3)]+'ABC'[i%3];
const reminders=['05B の中央に注目。右の輪を <button class="preset" data-deg="41">41°</button> ずらすと糸は一点に集まり、<button class="preset" data-deg="-139">−139°</button> で筒になります。','輪の回転から、環の傾き、影の位置、星の公転へ。三つの異なる時間の刻み方。','石段を積む。壁をくり抜く。層を浮かせる。同じ石の重さを三通りに。'];
const rows=names.map((name,i)=>{
 const box=document.createElement('section');box.className='group';
 box.innerHTML='<h2><i>'+codes[i]+'</i>'+name+'</h2><div class="forms"></div><p>'+reminders[i]+'</p>';
 shelf.appendChild(box);return box.querySelector('.forms')
});
const tiles=objects.map(([title,genre,desc],i)=>{
 const btn=document.createElement('button');btn.className='piece';
 btn.innerHTML='<canvas width="720" height="700" aria-hidden="true"></canvas><i>'+num(i)+'</i><b class="serif">'+title+'</b>';
 btn.setAttribute('aria-label',num(i)+' '+title+'。'+genre+'。'+desc+' 試走する');
 btn.onclick=()=>{location.replace('#'+(launched?'form-':'branes-')+num(i))};
 rows[Math.floor(i/3)].appendChild(btn);
 return btn.querySelector('canvas').getContext('2d')
});
let delta=0;
function sampleAll(){
 for(let i=0;i<objects.length;i++){
  const c=tiles[i];c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,360,350);
  const t=clamp((el-.491)/(PI/2-.491));
  specimen(i,az,el,84,[180,mix(i===1?240:278,175,t)],.066+clock*.097,false,c,delta)
 }
}
function adjust(v){
 delta=RC*v/360;
 set('degrees',v+'°');sampleAll()
}
$('offset').oninput=e=>adjust(+e.target.value);
$('even').onclick=()=>{$('offset').value=0;adjust(0)};
for(const button of document.querySelectorAll('.preset'))button.onclick=()=>{
 $('offset').value=button.dataset.deg;adjust(+button.dataset.deg)
};
function displayMotion(){set('motion',rotateOn?'停止':'再生')}
displayMotion();
$('motion').onclick=()=>{rotateOn=!rotateOn;displayMotion()};
const poses=document.querySelectorAll('[data-pose]');
for(let btn of poses)btn.onclick=()=>{
 pose=+btn.dataset.pose;
 for(let b of poses)b.setAttribute('aria-pressed',String(btn===b));
 if(reduce){az=[.648,0,0][pose];el=[.491,0,PI/2][pose];sampleAll()}
};
function showroom(now){
 const dt=min(.1,(now-stamp)/1000);
 if(dt<.042)return;
 stamp=now;
 const a=[.648,0,0][pose],b=[.491,0,PI/2][pose];
 if(!rotateOn&&el===b&&az===a)return;
 if(rotateOn)clock+=dt;
 const ease=(v,end)=>abs(v-end)<.002?end:mix(v,end,1-exp(-dt*9));
 az=ease(az,a);el=ease(el,b);sampleAll()
}
let launched=false,lastY=0;
function syncPlace(){
 const hash='#'+(surfaceAtlas.active()?'sky'+surfaceAtlas.name():ch===5?routes[terrainKey]:'form')+'-'+num(model);
 if(location.hash!==hash)try{history.replaceState(null,'',hash)}catch{}
}
// 車庫。三つの系統に、四台ずつ。
const elders=['細い二つの輪を、途切れない一本の線がねじれながら結ぶ。','目盛りの環が回ると、真鍮の球の中を小さな星が巡る。','石段の頂に、一粒の翡翠。輪に刻んだ角渦が地面をなぞる。'];
const carName=(i,old)=>treadOf(i,old).name,carWord=(i,old)=>old?elders[Math.floor(i/3)]:objects[i][2];
const garage=$('garage'),bays=[],oldIndex=[4,0,1];
names.forEach((name,g)=>{
 const bay=document.createElement('div');bay.className='bay';bay.setAttribute('role','group');bay.setAttribute('aria-label',name);
 bay.innerHTML='<span class="bayname">'+name+'</span>';
 for(let k=0;k<4;k++){
  const i=g*3+k%3,old=k===3,b=document.createElement('button');b.type='button';
  b.innerHTML='<canvas width="192" height="160" aria-hidden="true"></canvas><b>'+carName(i,old)+'</b>';
  b.setAttribute('aria-label',carName(i,old)+'。'+carWord(i,old));
  // 四台目は系統の最初の番号で選ぶ。
  const index=old?g*3:i;
  // 選んだ車はその場で走り出す。
  b.onclick=()=>{choose(index,old);syncPlace();openGarage(false);if(!reduce){if(!play)toggle();else if(!helm.v)go()}};
  bay.appendChild(b);bays.push({b,index,old,g,c:b.querySelector('canvas').getContext('2d')})
 }
 $('bays').appendChild(bay)
});
let garageAt=0,garageTurn=0,garageNext=0;
function portrait(c,index,old,a,d,scale){
 const W=c.canvas.width,H=c.canvas.height,b=.33,g=scale*H;
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H);
 const T=[cos(a),-sin(a)*sin(b),-sin(a)*cos(b)],L=[-sin(a),-cos(a)*sin(b),-cos(a)*cos(b)],N=[0,-cos(b),sin(b)];
 // 車庫の小窓も夜にして、走っているときと同じ色で見せる。
 const car={T,L,N,p:[W/2,H*.86],g,dist:[d,d],link:true,pen:c};
 if(old)archived({...car,which:oldIndex[Math.floor(index/3)]});else variation({...car,which:index});
}
function showGarage(now,force){
 if(!force&&(reduce||now-garageAt<40))return;
 if(!force)garageTurn+=min(.1,(now-garageAt)/1000);
 garageAt=now;
 // 走りながら選ぶ間は、小窓を二つずつ描いて走行の描画を待たせない。
 const turns=force||!play?bays:[0,1].map(()=>bays[garageNext=(garageNext+1)%bays.length]);
 for(const {c,index,old} of turns)portrait(c,index,old,.62,.066+garageTurn*.12,.235)
}
function openGarage(on){
 if(garage.hidden!==on)return;
 garage.hidden=!on;$('carBtn').setAttribute('aria-expanded',String(on));run.classList.toggle('choosing',on);
 // 選んでいる車が車庫の上に見えるよう、景色ごと持ち上げる。
 const g=garage.offsetHeight,H=innerHeight,y=seated?(seat.carY||300)/444*cab.clientHeight:.42*H;
 run.style.setProperty('--lift',(on?clamp(y-(H-g)*.66,0,g):0)+'px');
 if(on){letGo();garageAt=performance.now();showGarage(garageAt,true);bays.find(q=>q.index===model&&q.old===showOld)?.b.focus({preventScroll:true})}
 else $('carBtn').focus({preventScroll:true})
}
function choose(i,original=false){
 model=i;
 showOld=original;
 const j=Math.floor(i/3);
 set('chosen',carName(i,original));
 set('genre',names[j]);
 set('theme',carWord(i,original));
 for(const q of bays)q.b.setAttribute('aria-pressed',String(q.index===i&&q.old===original));
 portrait($('carThumb').getContext('2d'),i,original,.62,.066,.28);
 if(!launched){begin(5);launched=true}
 if(ch===2&&$('lift'))$('lift').oninput();
 draw()
}
$('carBtn').onclick=()=>openGarage(garage.hidden);
$('shut').onclick=()=>openGarage(false);
for(const [id,d] of [['prevCar',-1],['nextCar',1]])$(id).onclick=()=>{
 const at=bays.findIndex(q=>q.index===model&&q.old===showOld),q=bays[(at+d+bays.length)%bays.length];
 choose(q.index,q.old);syncPlace()
};
function entry(){
 const hash=location.hash.slice(1);
 const [place,code]=hash.split('-');
 const route=routes.indexOf(place);
 const changed=surfaceAtlas.url(place);
 let idx=objects.findIndex((_,i)=>num(i)===code);
 if(idx<0)idx=1;
 if(!hall.hidden)lastY=window.scrollY;
 hall.hidden=true;run.hidden=false;layoutDirty=true;
 const requested=WILD;
 if(!launched)terrainKey=requested;
 else if(place!=='form'&&(terrainKey!==requested||ch!==5||changed)){
  terrainKey=requested;gravityOn=true;model=idx;begin(5)
 }
 choose(idx);syncPlace();window.scrollTo(0,0)
}

// ==== 曲面宇宙の拡張 ====

const surfaceAtlas=(()=>{
 'use strict';
 const {sinh,cosh,asinh,acosh,floor,ceil,log,tanh}=Math;
 const catalog=[
 ['flat','星の平原','くぼみの間を','二台の出発方向の差はほんの少し。走った距離に応じて、二台の間はどのくらい開くだろう。'],
 ['sphere','球面','星の裏へ','ハンドルから手を離して走り続ける。違う方角へ出た二台も、星の反対側で出会う。'],
 ['torus','トーラス','空に浮かぶ道','空に見えるのは、この道の続き。少しだけハンドルを切って、輪の内側と外側を行き来してみよう。'],
 ['hills','双曲山脈','深いひだの間を','ひだを伸ばして、また寄せる。二台の離れ方、計器の針、轍の長さは変わるだろうか。'],
 ['rp','射影平面','半周の帰還','星の印を通り過ぎたら、手を離す。左の車輪が残した模様は、次に出会うときも左側にあるだろうか。'],
 ['klein','クラインの壺','二つの帰り道','穴の縁と、管を回る道。同じ時間で戻ってきた二台の、左右の轍を見比べよう。'],
 ['shell','二重球面','ふたつの口','二つの球面をつないで走る。二本目の口の貼り方を替え、出発点の左右を確かめよう。'],
 ['twin','二重トーラス','輪の中の輪','足元の輪と頭上の輪を、三本の筒がつなぐ。格子が曲がり込んでいるところへ進もう。'],
 ['branes','膜宇宙','弦を飛ばす','二枚の膜のあいだを自由に走る。']
 ];
 // 一つの宇宙の解説。題、やさしい話、もう一歩、計算の順。
 const story={
 flat:['星のそばで、道が曲がる',
  '星の重みで、ところどころ沈んだ平原。星のそばを通ると、ハンドルに触れていないのに行き先が変わる。はしごの左右はそろったまま。曲がっているのは、車ではなく地面のほう。',
  '<h3 class="where">くぼみは、星の重さの見立て</h3><p>重い星のまわりでは、時間と空間がゆがむ。そのため、まっすぐ進む光も星の脇で向きを変える。この平原では、ゆがみを面のくぼみに置きかえて描いている。並んで出発した二台も、くぼみの右と左を通ると、その先で道が交わることがある。</p><p>星から離れた所は平らで、二台の間は走った分だけ開く。ほかの宇宙と走り比べるときの、ものさしになる。</p>',
  '<p>くぼみは、星からの距離 ρ に応じて (1 − (ρ/R)²)³ の形に沈めた。半径 R の外は平らなまま。車は、沈んだ面の測地線をたどる。平らな所では、角度 α だけ開いて距離 d 進んだ二台の間隔は 2d sin(α/2)。くぼみの深さや形は、星の重さから計算したものではない。</p>'],
 sphere:['まっすぐ走ると、星を一周する',
  '大きな星の上を走る。ハンドルから手を離したまま進むと、星をぐるりと回って、出発した場所へ帰ってくる。違う方角へ出た二台も、星の反対側でまた出会う。車は一度も曲がっていない。丸いのは、地面のほう。',
  '<h3 class="where">緯線は、実は曲がっている</h3><p>地球儀の赤道は、まっすぐな道。けれど、赤道より北の緯線に沿って東へ走るには、ハンドルを少し北へ切り続けなければならない。まっすぐな道は、球をちょうど半分に分ける大きな円だけ。遠くへ飛ぶ飛行機の航路が、地図の上で弓なりに見えるのも同じ理由。</p>',
  '<p>球の半径は R = 250 m。まっすぐな道は大円で、πR ≈ 785 m で反対側へ、2πR ≈ 1571 m で元の場所へ着く。出発の角度がわずかに α 違う二台の間隔は、およそ αR sin(d/R)。最初は開き、四分の一周を過ぎると縮み、反対側で 0 になる。曲率は 1/R²。</p>'],
 torus:['内側と外側で、地面の曲がりが違う',
  'ドーナツの形をした宇宙。空に見えるのは、この道の続き。手を離して走ると、管に巻きつくように、輪の内側と外側を行き来する。出発の向きを少し変えただけで、行き先は大きく変わる。',
  '<h3 class="where">ふくらんだ所と、反った所</h3><p>輪の外側は、球のようにふくらんでいる。並んで走る二台は、そこでは寄ってくる。穴に近い内側は、馬の鞍のように反っていて、二台は離れていく。一番外と一番内の輪は、どちらもまっすぐな道。一周してぴったり戻る道もあれば、いつまでも同じ所に重ならない道もある。</p>',
  '<p>大半径 R = 420 m、管の半径 r = 140 m。管を回る角を v とすると、曲率は cos v / (r(R + r cos v))。外側で正、内側で負になり、面全体で足し合わせると 0 になる。まっすぐな道に沿って (R + r cos v) cos θ は変わらない。θ は、輪に沿う向きと進む向きのなす角。</p>'],
 hills:['ひだを伸ばしても、道のりは変わらない',
  'うねる深いひだを、斜めに越えて走る宇宙。少し向きの違う二台は、平らな地面よりずっと速く離れていく。「ひだを伸ばす」を押すと、ひだは平らにのびる。それでも、走った長さも、二台の離れ方も変わらない。紙を曲げても、紙に描いた線の長さが変わらないのと同じ。',
  '<h3 class="where">遠くへ行くほど、広くなる</h3><p>この地面は、どこを取っても馬の鞍のように反っている。レタスの葉の縁がひだになるのは、外へ行くほど面が余るから。ここでも、遠くへ行くほど場所が広くなり、二台の間はどんどん開く。</p><p>車はひだを斜めに越えていく。登っても下っても、はしごの横木はそろったまま。金色の線は山の折り目、青い線は谷の折り目で、折り目に沿う線はどれも空間の中でまっすぐ。ひだはゆっくりうねりながら車についてくる。曲げ方が変わるだけなので、走った長さや曲がり方は変わらない。</p>',
  '<p>双曲平面を、三次元の双曲空間の中に置いている。ひだを横切る向きを u、折り目に沿う向きを v とすると、距離の二乗は L²(dv² + cosh²v du²)。L = 340 m。面を折り曲げてもこの式は同じで、曲率はどこでも −1/L²。距離 d ずつ走った二台の最短距離は 2L asinh(sin(α/2) sinh(d/L))。α は出発方向の差で 0.105 ラジアン。ひだが車についてくるときは、距離を保つ変換で、車と轍を一緒に移している。運転席からの眺めは、双曲空間を光が進む向きに合わせて投影している。</p>'],
 rp:['半周で帰ると、左右が入れ替わる',
  '星を半周しただけで、出発した場所に戻ってくる宇宙。しかも、左右が入れ替わっている。出発のときに左の車輪がつけた模様を、今度は右の車輪が踏む。「出発」の門も、裏返しの文字で待っている。車は一度も曲がっていない。球では半周、この宇宙では、これで一周になる。',
  '<h3 class="where">向かい合う二つの場所を、一つにする</h3><p>球の上で、ちょうど反対側にある二つの場所を、同じ一つの場所と決める。すると、球を半周した車は、もう出発点にいる。</p><p><b>どうして左と右が入れ替わる？</b>　赤道を東に走ると、左の車輪はずっと赤道の北側を通る。ところが、着いた場所を球の反対側に重ねると、北側の点は南側に移る。だから、左の車輪は出発したときの右の跡に重なる。</p><p>一周分の轍を取り出すと、一ひねりしてつないだメビウスの帯になる。この宇宙では、どちらが左かを全体でそろえて決めることができない。</p><p>外から見ると、球の両側に車が一台ずつ見える。二台は、同じ一台。片方が半周すると、もう片方のいた場所へ着く。そこで、向かい合う二つの点を金の糸で結び、糸の長さがなくなるまで引き寄せる。球は二重に折りたたまれ、二台はぴたりと重なる。これが「貼り合わせた形」、ボーイ曲面という立体だ。「ほどいた形」に戻すと、また球と二台に分かれる。</p><p>「ボーイ曲面を走る」を押すと、折りたたんだ面の上に運転席が移る。面が行く手を横切っても、車はぶつからない。三次元の中に無理に置いたために重なって見えるだけで、走っている面そのものには、突き抜けている場所はない。</p><h3 class="where">レールは交わらず、影は交わる</h3><p>ジェットコースターのレールは、どこでも自分とぶつからない。それでも、太陽が低くなると、地面に落ちた影の線は交わる。</p><figure><canvas data-figure="coaster" width="1120" height="680" role="img" aria-label="交わらないレールと、地面に落ちた影。太陽が低くなると、影の線だけが二か所で交わる"></canvas><label><span>太陽を傾ける</span><input type="range" data-sun min="0" max="1000" value="120" aria-label="太陽の傾き。右へ動かすほど低くなる"></label><figcaption>太陽を低くすると、影だけが交わる。金の輪から光をさかのぼると、離れた二本のレールに行き着く。</figcaption></figure><p>ボーイ曲面の突き抜けも、これとよく似ている。もっと向きの多い空間に置けば、面は自分とぶつからない。それを三次元に落とした影が、この形になる。クラインの壺は、四次元からの影。ボーイ曲面は、五次元からの影になる。貼り合わせた宇宙そのものは四次元に収まるのに、そこからの影は、この形にはならない。</p>',
  '<p>半径 500 m の球で、点 p と −p を同じ点とみなした面を射影平面という。πR ≈ 1571 m 進むと p は −p に着く。この二点を重ねると、前向きの矢印は出発時と一致し、横向きの矢印は反対になる。車は球の上で連続に計算し、向かい合う点の轍も重ねて描く。貼り合わせた形はボーイ曲面で、途中の形は、球とボーイ曲面の対応する点を直線で結んで作った。中からの眺めは、左右の車輪の間隔が一定に見えるように拡大している。見かけの長さは走った距離と異なる。</p><p>射影平面も、四次元の中になら交わりなしで置ける。ただし、それを三次元に落としても、ボーイ曲面にはならない。ボーイ曲面の交わりの線は、もとの面では一本につながった輪で、半周すると、重なっている相手の点に移る。四つめの座標で片方を高くしておいても、半周する間に高低が入れ替わり、途中のどこかで必ず同じ高さになる。座標をもう一つ足した五次元なら、同じ所を通らずに入れ替われる。</p>'],
 klein:['帰り道によって、左右が変わる',
  '同じ場所から、二つの道が出ている。どちらも同じ長さで帰ってくる。ところが、片方の道だけは、帰ると左右が入れ替わっている。帰り着く前に「出発」の門を見てみよう。文字が裏返っている。',
  '<h3 class="where">逆向きにつないだ筒</h3><p>筒の両端をそのままつなぐと、ドーナツになる。片方の端を裏返しの向きにしてつなぐと、クラインの壺になる。この面には、内側と外側の区別がない。</p><p>筒をぐるりと回る道では、左右はそのまま。つなぎ目を一度越える道では、左右が入れ替わる。</p><p>外から見ると、まず大きなドーナツと、向かい合う二台の車が現れる。二台は、同じ一台。金の糸で結ばれた二つの点を一つに引き寄せると、ドーナツは二重に折りたたまれて、クラインの壺になる。細い首が胴を突き抜けて、内側から底へつながる形だ。</p><p>「壺の中を走る」を押すと、その面の上に運転席が移る。壺の内側を走っていたはずが、縁を越えていないのに、いつのまにか外側にいる。首が胴を突き抜けて見える所でも、車が隣の面へ移ることはない。</p><h3 class="where">突き抜けて見えるのは、影だから</h3><p>ジェットコースターのレールは、どこでも自分とぶつからないように作られている。それでも、太陽が低くなると、地面に落ちた影の線は交わる。</p><figure><canvas data-figure="coaster" width="1120" height="680" role="img" aria-label="交わらないレールと、地面に落ちた影。太陽が低くなると、影の線だけが二か所で交わる"></canvas><label><span>太陽を傾ける</span><input type="range" data-sun min="0" max="1000" value="120" aria-label="太陽の傾き。右へ動かすほど低くなる"></label><figcaption>太陽を低くすると、影だけが交わる。金の輪から光をさかのぼると、離れた二本のレールに行き着く。</figcaption></figure><p>クラインの壺でも、同じことが起きている。縦、横、高さのほかに、もう一つ向きがある四次元の空間なら、壺は自分とぶつからずに収まる。私たちが見ているのは、それを三次元に落とした影。首と胴が交わって見える所は、四次元では離れている。</p><figure><canvas data-figure="bottle" width="1120" height="680" role="img" aria-label="クラインの壺を、四つめの向きの位置で色分けした図。交わって見える輪の所で、首は金色、胴は青緑"></canvas><figcaption>色は、四つめの向きでの位置を表す。白い輪で首と胴が重なって見えるが、首は金色、胴は青緑。色が違うので、同じ場所にはいない。</figcaption></figure>',
  '<p>大半径 840 m、管の半径 280 m のトーラスで、(u, v) と (u + π, −v) を同じ点とみなした。穴の縁の半周は π × 560 m、管の一周は 2π × 280 m で、どちらも約 1759 m。左右が反対になるのは前者だけ。貼り合わせの途中の形は、ドーナツと壺の対応する点を直線で結んで作った。壺の中からの眺めは、左右の車輪の間隔が一定に見えるように拡大している。模型の見かけの長さは、走った距離と異なる。</p><p>この壺は、首と胴が一つの輪で交わる。その輪は、首の上の輪と胴の上の輪が重なったもので、もとの面では別々の二本。そこで四つめの座標を、首で大きく、胴で小さくなるようになめらかに決めれば、交わりは消える。上の図の色は、この座標の一例。</p>'],
 shell:['筒を通って、もう一つの球へ',
  '大きな球の中に、小さな球が浮かんでいる。二つの地面をつなぐ筒に入ると、いつのまにか、もう一つの球の上を走っている。「口を結ぶ」で二本目の筒のつなぎ方を逆にすると、大きな球へ戻ったとき、左右が入れ替わる。',
  '<h3 class="where">筒の本数で、宇宙の形が変わる</h3><p>筒が一本なら、二つの球はつながって、伸び縮みさせれば一つの球と同じ形になる。二本なら、一方の筒で行って他方で帰る輪ができ、ドーナツと同じ形になる。二本目を逆向きにつなぐと、クラインの壺と同じ形になる。</p>',
  '<p>球の半径は 540 m と 290 m。面の形を見分ける数にオイラー標数がある。球は 2 で、筒を一本足すごとに二つの穴をあけて 2 減る。二つの球と n 本の筒では 4 − 2n。一本なら 2 で球面、二本なら 0 で、向きがそろえばトーラス、そろわなければクラインの壺。筒の模様を回すだけでは、左右は入れ替わらない。筒の口は、球になじむように近似して作っている。</p>'],
 twin:['筒を足すたび、穴が増える',
  '大きな浮き輪の中に、細い浮き輪が入っている。三本の筒が、足元の地面と頭上の地面をつなぐ。格子が曲がり込んでいる所へ進むと、もう一方の地面に出る。「口を結ぶ」で、前方に新しい筒を開くこともできる。',
  '<h3 class="where">穴の数を数える</h3><p>面を伸び縮みさせても、穴の数は変わらない。ドーナツの穴は一つ。二つのドーナツを筒一本でつなぐと、穴は二つ。そこから先は、筒を一本足すごとに一つずつ増える。はじめの三本では、穴が四つある宇宙になる。</p>',
  '<p>二つのトーラスは大半径 920 m を共有し、管の半径は 520 m と 270 m。トーラスのオイラー標数は 0 で、筒を n 本つなぐと −2n。穴の数 g との関係 2 − 2g = −2n から g = n + 1。三本で 4、七本で 8 になる。数学で「二重トーラス」といえば、ふつうは穴が二つの面を指す。ここでは、二つのトーラスを入れ子にした形をそう呼んでいる。筒の口は、輪になじむように近似して作っている。</p>']
 };
 // ボタンの窓に出す、いま何を見るか。
 const watchFor={
 flat:'星の脇を、手を離したまま通り抜けよう。はしごはそろったまま、行き先だけが変わる。',
 sphere:'手を離したまま走り続けよう。二台で違う方角へ出ても、星の反対側でまた出会う。',
 torus:'空に見えるのは、この道の続き。少しだけハンドルを切って、輪の内側と外側を行き来してみよう。',
 hills:'手を離したまま、うねるひだを次々に越えよう。金色の線は山の背、青い線は谷の底。ひだを伸ばしても、はしごの間隔は変わらない。',
 rp:'手を離して走り、「出発」の門へ帰ってこよう。文字と、門の左右の色に注目。「ボーイ曲面を走る」で、折りたたんだ面の上からも眺められる。',
 klein:'手を離して一周し、「出発」の文字を見よう。「壺の中を走る」を押して、内側にいたはずの車がどこへ出るかも見届けよう。',
 shell:'光の輪に飛び込もう。筒を抜けると、もう一つの球の上に出る。',
 twin:'格子が曲がり込んでいる所へ進もう。筒を抜けると、頭の上にあった地面を走っている。'
 };
 const notesOf=()=>{const [a,b,c,d]=story[key];return more([a,b],c+'<details><summary>計算のしかたまで知りたい人へ</summary><div>'+d+(key==='flat'||key==='hills'?'':'<p>星の下のくぼみは、重力の見立て。くぼみの外では、面は元の形のまま。くぼみに触れずに走る道の長さは、上の数のとおりになる。</p>')+'<p>左右の車輪を同じ速さで回すと、二本の針が金色の一本に重なり、車は面に沿ってまっすぐ進む。車の幅は、実際の面の上では近似して扱っている。</p></div></details>')};
 const root=land.closest('main');
 // 解説の図。交わらないレールの影と、四つめの向きで色分けした壺。見えている間だけ描く。
 const seen=new Set(),watcher=new IntersectionObserver(list=>{for(const e of list){const f=e.target.figure;if(!f)continue;f.on=e.isIntersecting;if(f.on&&!seen.has(f)){seen.add(f);if(seen.size===1)requestAnimationFrame(drawFigures)}}});
 let figureTime=0;
 function drawFigures(now){
  const dt=min(.05,(now-figureTime)/1000||0);figureTime=now;
  for(const f of seen){if(!f.on||!f.canvas.isConnected){seen.delete(f);continue}f.draw(dt);if(reduce&&!f.busy)seen.delete(f)}
  if(seen.size)requestAnimationFrame(drawFigures)
 }
 function figures(){
  for(const canvas of $('cosmo').querySelectorAll('[data-figure]')){
   const f=canvas.dataset.figure==='coaster'?coaster(canvas):flask(canvas);f.canvas=canvas;canvas.figure=f;watcher.observe(canvas)
  }
 }
 const wake=f=>{if(!seen.has(f)){seen.add(f);if(seen.size===1)requestAnimationFrame(drawFigures)}};
 function coaster(canvas){
  const g=canvas.getContext('2d'),sun=canvas.parentNode.querySelector('[data-sun]'),n=180,S=100;
  const at=t=>{const a=((t%TAU)+TAU)%TAU,b=c=>{const d=wrap(a-c,TAU);return d*d};return [1.85*cos(a),.8*sin(a),.36+1.2*exp(-b(PI/2)/.2)+.3*exp(-b(3.9)/.12)]};
  const track=Array.from({length:n+1},(_,i)=>{const t=TAU*i/n,p=at(t),q=at(t+.01),l=hypot(q[0]-p[0],q[1]-p[1]),o=[-(q[1]-p[1])/l*.05,(q[0]-p[0])/l*.05,0];return [p,V(p,o,1),V(p,o,-1)]});
  const see=p=>[280+S*(p[0]+.12*p[1]),188-S*(.84*p[2]+.5*p[1])];
  let car=0,phase=.2,touched=reduce;const f={draw};
  sun.oninput=()=>{touched=true;wake(f)};
  function draw(dt){
   if(!touched){phase+=dt*.42;sun.value=round(500-470*cos(phase))}
   if(!reduce)car=(car+dt*.9)%TAU;
   const low=sun.value/1000,k=.2+1.75*low,fall=p=>[p[0],p[1]-k*p[2],0];
   g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,560,340);g.lineCap=g.lineJoin='round';
   const line=(pts,col,w,al=1)=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.strokeStyle=col;g.lineWidth=w;g.globalAlpha=al;g.stroke();g.globalAlpha=1};
   // 日の当たる地面
   const [cx,cy]=see([0,-.75,0]),land0=g.createRadialGradient(cx,cy,10,cx,cy,265);land0.addColorStop(0,'#4f8a8b');land0.addColorStop(.75,'#2a565f');land0.addColorStop(1,'#15323f');
   g.beginPath();g.ellipse(cx,cy,264,104,0,0,TAU);g.fillStyle=land0;g.fill();
   const x0=486,y0=30+92*low;glow(g,x0,y0,46,'255,202,110',.9);g.beginPath();g.arc(x0,y0,12,0,TAU);g.fillStyle='#ffe3a1';g.fill();
   // 影
   const dark=track.map(a=>a.map(fall)),flat=dark.map(a=>see(a[0]));
   for(const j of [1,2])line(dark.map(a=>see(a[j])),'#061019',2.6,.85);
   for(let i=0;i<n;i+=4)line([see(dark[i][1]),see(dark[i][2])],'#061019',1.6,.75);
   // 支柱
   for(let i=0;i<n;i+=12){const p=track[i][0];line([see(p),see([p[0],p[1],0])],'#b9c9c6',1,.32)}
   // 影が交わる所
   const hits=[];
   for(let i=0;i<n;i++)for(let j=i+3;j<n;j++){
    if(!i&&j>n-3)continue;
    const a=dark[i][0],b=dark[i+1][0],c=dark[j][0],d=dark[j+1][0],ux=b[0]-a[0],uy=b[1]-a[1],vx=d[0]-c[0],vy=d[1]-c[1],z=ux*vy-uy*vx;if(abs(z)<1e-9)continue;
    const s=((c[0]-a[0])*vy-(c[1]-a[1])*vx)/z,t=((c[0]-a[0])*uy-(c[1]-a[1])*ux)/z;
    if(s>=0&&s<1&&t>=0&&t<1)hits.push([V(a,V(b,a,-1),s),V(track[i][0],V(track[i+1][0],track[i][0],-1),s),V(track[j][0],V(track[j+1][0],track[j][0],-1),t)])
   }
   const order=track.slice(0,n).map((_,i)=>i).sort((a,b)=>track[b][0][1]-track[a][0][1]);
   const rail=front=>{for(const i of order){if(track[i][0][1]<0!==front)continue;const a=track[i],b=track[i+1];if(i%4===0)line([see(a[1]),see(a[2])],gold,1.7);line([see(a[1]),see(b[1])],aqua,2.4);line([see(a[2]),see(b[2])],ember,2.4)}};
   rail(false);
   for(const [q,a,b] of hits){const top=a[2]>b[2]?a:b;g.setLineDash([5,5]);line([see(q),see(top)],'#ffe3a1',1.5,.9);g.setLineDash([])}
   rail(true);
   for(const [q,a,b] of hits){for(const p of [a,b]){const x=see(p);g.beginPath();g.arc(x[0],x[1],4,0,TAU);g.fillStyle='#fff6dc';g.fill()}const x=see(q);glow(g,x[0],x[1],18,'255,206,105',.8);g.beginPath();g.ellipse(x[0],x[1],10,6,0,0,TAU);g.strokeStyle='#ffce69';g.lineWidth=2.4;g.stroke()}
   const p=at(car),x=see(V(p,[0,0,1],.05)),y=see(fall(p));g.beginPath();g.ellipse(y[0],y[1],7,3.6,0,0,TAU);g.fillStyle='#061019';g.fill();glow(g,x[0],x[1],15,'255,255,255',.55);g.beginPath();g.arc(x[0],x[1],5.2,0,TAU);g.fillStyle='#fffbed';g.fill()
  }
  return f
 }
 function flask(canvas){
  const g=canvas.getContext('2d'),nu=64,nv=26;let turn=-.35,drag=null;const f={draw};
  // 交わりの輪。a = 3π/2 ∓ d の二つの水平な円(胴と首)が、同じ高さで交わる点を式で求める。
  const at=(d,side)=>{const C=6*sin(d)*(1-cos(d)),A=4+2*sin(d),B=4-2*sin(d),x=(A*A-B*B)/(4*C),z=side*Math.sqrt(max(0,A*A-(x+C)**2));return {p:[(x-.6)*.165,z*.165,(-16*cos(d)-1)*.165],C,A,B,x,z,d}};
  // 円が内側から接する所と、外側から接する所が、輪の両端。
  const root0=(fn,a,b)=>{for(let i=0;i<50;i++){const m=(a+b)/2;if(fn(a)*fn(m)<=0)b=m;else a=m}return (a+b)/2},d0=root0(d=>1-cos(d)-1/3,.5,1.2),d1=root0(d=>sin(d)*(1-cos(d))-2/3,1,1.5);
  const ring=samples(64,t=>at((d0+d1)/2-(d1-d0)/2*cos(TAU*t),sin(TAU*t)<0?-1:1)),peak=1.5*PI+(d0+d1)/2,high=u=>.5+.5*cos(2*u-peak);
  // 同じ点を、首と胴のそれぞれの座標から計算し直して確かめる。
  f.miss=max(...ring.map(o=>max(gap(o.p,bottle((1.5*PI+o.d)/2,atan2(o.z,o.C-o.x)-PI/2)),gap(o.p,bottle((1.5*PI-o.d)/2,atan2(o.z,-o.C-o.x)-PI/2)))));
  f.gap=min(...ring.map(o=>high((1.5*PI+o.d)/2)-high((1.5*PI-o.d)/2)));
  const P=Array.from({length:nu+1},(_,i)=>Array.from({length:nv+1},(_,j)=>bottle(PI*i/nu,TAU*j/nv))),loop=ring.map(o=>o.p);
  const view=p=>{const a=cos(turn),b=sin(turn),X=p[0]*a-p[1]*b,Y=p[0]*b+p[1]*a;return [280+50*X,176-50*(p[2]*.95+.31*Y),Y*.95-p[2]*.31]};
  canvas.onpointerdown=e=>{drag=[e.clientX,turn];canvas.setPointerCapture(e.pointerId);f.busy=true;wake(f)};
  canvas.onpointermove=e=>{if(drag)turn=drag[1]+(e.clientX-drag[0])*.01};
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>{drag=null;f.busy=false};
  function draw(dt){
   if(!drag&&!reduce)turn+=dt*.22;
   g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,560,340);g.lineCap=g.lineJoin='round';
   const Q=P.map(r=>r.map(view)),list=[];
   for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const q=[Q[i][j],Q[i+1][j],Q[i+1][j+1],Q[i][j+1]];list.push([(q[0][2]+q[1][2]+q[2][2]+q[3][2])/4,q,i,j])}
   const L=loop.map(view);for(let i=0;i<ring.length-1;i++)list.push([(L[i][2]+L[i+1][2])/2-.12,[L[i],L[i+1]]]);
   list.sort((a,b)=>b[0]-a[0]);
   for(const [,q,i,j] of list){
    g.beginPath();q.forEach((p,k)=>k?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));
    if(q.length===2){g.strokeStyle='#fffdf0';g.lineWidth=3.2;g.globalAlpha=1;g.stroke();continue}
    g.closePath();const t=smooth(high(PI*(i+.5)/nu)),ax=q[2][0]-q[0][0],ay=q[2][1]-q[0][1],bx=q[3][0]-q[1][0],by=q[3][1]-q[1][1],face=clamp(abs(ax*by-ay*bx)/150),lit=.55+.45*face,mixed=[mix(38,250,t),mix(150,186,t),mix(164,92,t)].map(x=>round(x*lit));
    g.fillStyle='rgb('+mixed+')';g.globalAlpha=.42;g.fill();
    if(i%4===0||j%2===0){g.beginPath();if(i%4===0){g.moveTo(q[0][0],q[0][1]);g.lineTo(q[3][0],q[3][1])}if(j%2===0){g.moveTo(q[0][0],q[0][1]);g.lineTo(q[1][0],q[1][1])}g.strokeStyle=t>.5?'#ffe0a0':'#8ce4da';g.lineWidth=.7;g.globalAlpha=.55;g.stroke()}
   }
   g.globalAlpha=1
  }
  return f
 }
 // 外からの見方。2 は向かい合う点を両方見せる「ほどいた形」、4 は同じ点を重ねた「貼り合わせた形」。
 let key='branes',D,duet=false,neckCount=2,inverted=false,alternate=false;
 document.addEventListener('visibilitychange',()=>{if(active())prev=0});
 const active=()=>key!=='branes',name=()=>key,info=()=>catalog.find(a=>a[0]===key);
 const isBall=()=>key==='sphere'||key==='shell'||key==='rp',isRing=()=>key==='torus'||key==='klein'||key==='twin',paired=()=>key==='twin'||key==='shell',quotient=()=>key==='rp'||key==='klein';
 const L=3.4,LEAN=.86;
 // 管が太い宇宙ほど、輪も大きくとる。折りたたむ面は、たたんだ後にほかの宇宙と同じ広さになるよう、もとを二倍にする。
 let big=4.2;const girth=()=>key==='klein'?8.4:key==='twin'?9.2:4.2,grand=()=>quotient()||paired();
 const radius=b=>key==='shell'?(b?2.9:5.4):key==='twin'?(b?2.7:5.2):key==='rp'?5:key==='klein'?2.8:isBall()?2.5:1.4;
 const circ=()=>lap(key);
 const minus=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]],gap=(a,b)=>{const x=a[0]-b[0],y=a[1]-b[1],z=a[2]-b[2];return Math.sqrt(x*x+y*y+z*z)};
 const dir=(a,b,t)=>[a[0]*cos(t)+b[0]*sin(t),a[1]*cos(t)+b[1]*sin(t),a[2]*cos(t)+b[2]*sin(t)];
 const tor=(u,v,r)=>ring(u,v,big,r);
 function create(i){
  const angle=i?(key==='klein'?PI/2:splitAngle):0;
  let q={b:0,u:0,v:key==='klein'||key==='torus'?PI:0,h:angle,sign:1};
  if(key==='klein'&&alternate)q.h=PI/2-angle;
  if(key==='torus')q.h=i?PI/2:(duet?0:.22);
  if(key==='twin')q.h=PI/2;
  if(key==='hills')q.h=LEAN+angle;
  if(isBall()){q.n=[1,0,0];q.t=[0,cos(angle),sin(angle)]}
  return q
 }
 function pos(q){
  if(q.pipe)return pipeFrame(q).p;
  if(key==='flat')return raise([q.u,q.v,0],0);
  if(key==='hills')return [q.u,q.v,0];
  return raise(basePoint(q),q.b)
 }
 const basePoint=q=>isBall()?mul(q.n,radius(q.b)):tor(q.u,q.v,radius(q.b));
 // 星の重さでできたくぼみ。面を法線の向きに (1−(ρ/R)²)³ だけ沈める。R の外では何も変えないので、
 // くぼみに触れない道の一周の長さは元の曲面と同じ。車は沈んだ面の測地線を走る。
 const CELL=4.4;
 function wellsNear(x,b){
  if(key!=='flat')return D.wells.filter(m=>m.b===b);
  const out=[],i0=round(x[0]/CELL),j0=round(x[1]/CELL);
  for(let i=i0-1;i<=i0+1;i++)for(let j=j0-1;j<=j0+1;j++){const m=plainWell(i,j);if(m)out.push(m)}
  return out
 }
 const plains=new Map();
 function plainWell(i,j){
  if(duet||D?.solo)return null;
  const id=(i+32768)*65536+j;let m=plains.get(id);if(m!==undefined)return m;
  const a=noise(i,j,3),e=noise(j,i,5),z=noise(i+9,j-4,7);
  m=i===0&&j===0||a<.2?null:{b:0,c:[(i+.26*(e-.5))*CELL,(j+.26*(z-.5))*CELL,0],R:1.6+.4*z,A:.75+.55*a,k:floor(e*5),r:.17+.1*a};
  // 出発してすぐ、左手の星の脇を通る。
  if(i===1&&j===0)m={b:0,c:[CELL,1.12,0],R:1.95,A:1.15,k:1,r:.26};
  if(i===1&&j===-1)m=null;
  if(m&&plains.size>4000)plains.clear();
  plains.set(id,m);return m
 }
 // 平原の網の点は動かない。一度求めた高さを覚えておく。
 const spots=new Map();
 function spot(i,j){
  const id=(i+4194304)*8388608+j;let p=spots.get(id);if(p)return p;
  if(spots.size>40000)spots.clear();p=raise([i*.2,j*.2,0],0);spots.set(id,p);return p
 }
 function sink(x,b){
  let z=0;for(const m of wellsNear(x,b)){const t=((x[0]-m.c[0])**2+(x[1]-m.c[1])**2+(x[2]-m.c[2])**2)/m.R**2;if(t<1)z+=m.A*(1-t)**3}return z
 }
 const inWell=(q,margin=0)=>{if(key==='hills')return false;const x=key==='flat'?[q.u,q.v,0]:basePoint(q);return wellsNear(x,q.b).some(m=>gap(x,m.c)<m.R+margin)};
 // 面の近くの点 x を、同じ足をもつ沈んだ面の点へ移す。
 function raise(x,b){
  if(key==='flat')return [x[0],x[1],-sink([x[0],x[1],0],0)];
  const mid=isBall()?[0,0,0]:tor(atan2(x[1],x[0]),0,0),n=unit(minus(x,mid)),p=V(mid,n,radius(b)),z=sink(p,b);
  return z?V(p,n,b?z:-z):p
 }
 // 沈んだ面の接平面。e1,e2 は元の面の直交する接ベクトル。
 function bent(q){
  const x=key==='flat'?[q.u,q.v,0]:basePoint(q);let e1,e2,n;
  if(key==='flat'){e1=X3;e2=Y3;n=Z3}
  else if(isBall()){n=q.n;e1=q.t;e2=cross(n,e1)}
  else{const {u,v}=q;n=ball(u,v);e1=[-sin(u),cos(u),0];e2=[-cos(u)*sin(v),-sin(u)*sin(v),cos(v)]}
  const E=.0015,slope=e=>mul(minus(raise(V(x,e,E),q.b),raise(V(x,e,-E),q.b)),.5/E),A=slope(e1),B=slope(e2);
  let N=unit(cross(A,B));if(dot(N,n)<0)N=mul(N,-1);
  const a=isBall()?0:q.h;
  return {p:raise(x,q.b),N,A,B,T:unit(V(mul(A,cos(a)),B,sin(a))),e1,e2}
 }
 // 沈んだ所での一歩。弦の両端で向きを折り返すと、面に沿うまっすぐな道が二次の精度で出る。
 function wellStep(q,d,yaw){
  const n=ceil(d/.012),l=d/n;
  for(let i=0;i<n;i++){
   let f=bent(q),T=dir(f.T,cross(f.N,f.T),yaw*l*.5),y=raise(V(f.p,T,l),q.b);
   y=raise(V(f.p,T,l*l/gap(y,f.p)),q.b);
   const c=unit(minus(y,f.p));T=V(mul(c,2*dot(c,T)),T,-1);
   if(key==='flat'){q.u=y[0];q.v=y[1]}
   else if(isBall()){q.n=unit(y);q.t=unit(cross(cross(q.n,T),q.n))}
   else{q.u=atan2(y[1],y[0]);const m=unit(minus(y,tor(q.u,0,0)));q.v=atan2(m[2],dot(m,[cos(q.u),sin(q.u),0]))}
   f=bent(q);T=unit(V(T,f.N,-dot(T,f.N)));T=dir(T,cross(f.N,T),yaw*l*.5);
   const aa=dot(f.A,f.A),ab=dot(f.A,f.B),bb=dot(f.B,f.B),s1=dot(T,f.A),s2=dot(T,f.B),g=aa*bb-ab*ab,a=(s1*bb-s2*ab)/g,b=(s2*aa-s1*ab)/g;
   if(isBall())q.t=unit(V(mul(f.e1,a),f.e2,b));else q.h=atan2(b,a)
  }
 }
 // 星の置き場所。喉と、出発する道の上は避ける。
 function setWells(){
  D.wells=[];if(duet&&key==='sphere'||key==='flat'||key==='hills')return;
  const paths=[],keep={duet,alternate};
  for(const [two,alt] of [[true,false],[true,true]]){
   duet=two;alternate=alt;
   for(const i of [0,1]){const q=create(i);q.probe=true;for(let d=0;d<(paired()?9:circ()||18);d+=.25){paths.push([q.b,basePoint(q),!i&&!alt&&!paired()&&min(abs(d-2.25),abs(d-5.5))<.3?mouth+.3:.2]);step(q,.25,0)}}
  }
  if(key==='torus'){const q=create(0);for(const h of [0,.22]){Object.assign(q,{u:0,v:PI,h});for(let d=0;d<(h?9:circ());d+=.25){paths.push([0,basePoint(q),min(abs(d-2.25),abs(d-5.5))<.3?mouth+.3:.2]);step(q,.25,0)}}}
  ({duet,alternate}=keep);
  const layers=paired()?[0,1]:[0];
  for(const b of layers)for(let i=0;i<900&&D.wells.length<(b?18:quotient()?14:12);i++){
   const u=TAU*noise(i,3,b),v=isBall()?asin(1.8*noise(i,8,b)-.9):TAU*noise(i,8,b),r=radius(b);
   const m={b,c:isBall()?mul(ball(u,v),r):tor(u,v,r),R:((b?.78:1.02)+.3*noise(i,5,b))*(grand()?1.6:1),k:i%5,r:(.11+.09*noise(i,2,b))*(grand()?1.6:1)};m.A=m.R*(paired()?.34:.52);
   const all=quotient()?[m,{...m,c:twinPoint(m.c)}]:[m];
   if(all.some((a,j)=>D.wells.some(o=>o.b===b&&gap(o.c,a.c)<o.R+a.R+.05)||paths.some(([l,x,free])=>l===b&&gap(x,a.c)<a.R+free)||D.mouths.some(o=>gap(b?o.B:o.A,a.c)<a.R+rim()+.12)||j&&gap(m.c,a.c)<2*m.R))continue;
   D.wells.push(...all)
  }
 }
 function frame(q){
  if(q.pipe)return pipeFrame(q);
  const {u,v,h,b}=q;
  if(inWell(q)){const f=bent(q),N=b?mul(f.N,-1):f.N;return {p:f.p,N,T:f.T,side:mul(cross(N,f.T),q.sign)}}
  let N=Z3,T=[cos(h),sin(h),0],p=pos(q);
  if(isBall()){N=q.n;T=q.t}
  if(isRing()){N=ball(u,v);T=dir([-sin(u),cos(u),0],[-cos(u)*sin(v),-sin(u)*sin(v),cos(v)],h)}
  if(b)N=mul(N,-1);
  return {p,N,T,side:mul(cross(N,T),q.sign)}
 }
 // 距離刻みで積分。球は大円の厳密な回転、トーラスと山脈は直交標構の接続を使う。
 function step(q,d,k){
  if(q.pipe)return movePipe(q,d,k);
  const a=q.sign*(q.b?-1:1),r=radius(q.b),yaw=k*a;
  if(inWell(q,d))wellStep(q,d,yaw);
  else if(isBall()){
   const t=dir(q.t,cross(q.n,q.t),yaw*d*.5),n=unit(dir(q.n,t,d/r));
   const p=dir(t,q.n,-d/r);
   q.n=n;q.t=unit(cross(cross(n,dir(p,cross(n,p),yaw*d*.5)),n))
  }else if(key==='flat'){
   q.u+=d*cos(q.h+yaw*d/2);q.v+=d*sin(q.h+yaw*d/2);q.h+=d*yaw
  }else{
   const hyper=key==='hills';
   const rates=(v,h)=>{
    const du=cos(h)/(hyper?L*cosh(v):big+r*cos(v));
    return [du,sin(h)/(hyper?L:r),yaw+du*(hyper?sinh(v):-sin(v))]
   };
   const [u,v,h]=rates(q.v,q.h),y=q.v,z=q.h;
   const m=rates(y+v*d/2,z+h*d/2),n=rates(y+m[1]*d/2,z+m[2]*d/2),p=rates(y+n[1]*d,z+n[2]*d);
   q.u+=d*(u+2*m[0]+2*n[0]+p[0])/6;q.v+=d*(v+2*m[1]+2*n[1]+p[1])/6;q.h+=d*(h+2*m[2]+2*n[2]+p[2])/6
  }
  if(D.mouths.length)enter(q);else if(D.link&&!q.noLink)intoLink(q)
 }
 
 // 一本のハンドルを足す実験。入口・出口は曲面上で決め、途中は筒の局所座標で走る。
 // 口は測地極座標で刻み、リム上の接ベクトルを使って斜めからも入れる。
 function stride(q,d){
  const n=ceil(d/.036);for(let i=0;i<n;i++)step(q,d/n,0);return q
 }
 function yawBy(q,a){
  if(isBall())q.t=dir(q.t,cross(q.n,q.t),a);else q.h+=a;return q
 }
 function lip(end,t,extra=0){
  const q=yawBy({...end.q,probe:true,noLink:true},t);
  return stride(q,mouth+extra)
 }
 function sep(a,b){
  if(key==='hills')return L*acosh(max(1,cosh(a.v-b.v)+2*cosh(a.v)*cosh(b.v)*sinh((a.u-b.u)/2)**2));
  if(isBall())return radius(0)*acos(clamp(dot(a.n,b.n),-1,1));
  return gap(pos(a),pos(b))
 }
 function makeLip(e){
   e.p=pos(e.q);e.rim=Array.from({length:72},(_,i)=>frame(lip(e,i*TAU/72)));
   e.points=e.rim.map(f=>f.p);e.points.push(e.points[0])
  }
 function bridge(){
  const src=s.cars[0];
  if(src.q.pipe)return;
  const t={...src.q,noLink:true,probe:true};
  const walk={...t},clear=[];let gone=0;
  for(let d=key==='flat'?1.2:2.21;d<18&&clear.length<2;d+=.2){stride(walk,d-gone);gone=d;if(inWell(walk,mouth+.12)||clear.length&&d<clear[0].d+3.2)continue;clear.push({d,q:{...walk}})}
  if(clear.length<2){set('linkNote','この先は、くぼみが多くて口を開けません。方向を少し変えてみよう。');return}
  const ends=clear.map(({q})=>({q}));
  if(quotient()){
   for(const a of ends.slice()){
    const p={...a.q};
    if(isBall()){p.n=twinPoint(p.n);p.t=twinPoint(p.t)}
    else{p.u+=PI;p.v*=-1;p.h*=-1}
    ends.push({q:p})
   }
  }
  if(ends.some((a,i)=>sep(a.q,t)<mouth+.16||ends.some((b,j)=>i!==j&&sep(a.q,b.q)<2*mouth+.12))){
   set('linkNote','この先では口が重なります。方向を少し変えてみよう。');return
  }
  ends.forEach(makeLip);
  const span=1.72;
  D.link={ends,n:Z3,X:X3,Y:Y3,A:[0,0,0],B:[0,0,-span],span,len:shoulder*2+span-2*bell,i:0};
  D.lap=null;D.diverted=true;D.autoBand=false;duet=false;s.cars.length=1;
  close();steer(0);play=true;dirty=true;
  if(!seated)sit(true);arrive('前の光の輪をくぐろう')
 }
 function intoLink(q){
  const m=D.link;
  for(let j=0;j<m.ends.length;j++){
   const e=m.ends[j],dist=sep(q,e.q);
   if(dist>mouth||dist<.001)continue;
   const f=frame(q),p=f.p;
   let theta=0;
   if(key==='hills'){
    const v=e.q.v,z=q.v;
    theta=atan2(sinh(z)*cosh(v)-cosh(z)*sinh(v)*cosh(q.u-e.q.u),cosh(z)*sinh(q.u-e.q.u))-e.q.h
   }else{
    const axis=frame(e.q),v=minus(p,axis.p);
    theta=atan2(dot(v,axis.side),dot(v,axis.T))
   }
   const E=e.rim[(round(theta/TAU*72)%72+72)%72];
   const radial=dot(f.T,E.T);
   if(radial>=0)continue;
   const side=dot(f.T,E.side);
   Object.assign(q,{pipe:m,entry:j,t:theta,x:mouth-dist,h:atan2(side,-radial)});
   if(!q.probe){D.crossed++;seat.cam=null;ready=false;melt();arrive('ワームホールの中へ')}
   return
  }
 }
 function melt(){if(!reduce&&glass.animate)glass.animate([{opacity:.12},{opacity:1}],{duration:420,easing:'ease-out'})}
 function leaveLink(q){
  const passed=q.x>0,e=q.pipe.ends[q.entry^(passed?1:0)],t=passed?PI-q.t:q.t;
  const dest=lip(e,t,.022);
  yawBy(dest,passed?-q.h:PI-q.h);
  Object.assign(q,dest,{pipe:null,probe:!!q.probe,noLink:false,sign:1});
  if(!q.probe){
   D.crossed++;seat.cam=null;ready=false;melt();
   arrive(passed?'同じ宇宙の、離れた場所へ':'元の口から戻った')
  }
 }
 function drawLink(){
  const link=D.link;if(!link)return;
  const all=!seated&&W.mode>=2;
  const map=p=>key==='hills'?D.map.along(p[0],p[1]):p;
  for(let j=0;j<link.ends.length;j++){
   if(j>=2&&D.glue===1)break;
   const e=link.ends[j];
   if(key==='hills'&&sep(e.q,s.cars[0].q)>7)continue;
   const ring=e.points.map(map),p=project(map(e.p)),col=j%2?amethyst:gold;
   if(inside(p)&&p[2]>.4)glow(c,p[0],p[1],min(110,.96*mouth*eye.f/p[2]),j%2?'142,99,234':'249,153,65',.25);
   stroke3(ring,col,4,.16);stroke3(ring,col,1.4,.95);
   for(let k=0;k<4;k++){
    const pt=project(ring[(floor(D.clock*12)+k*18)%72]);if(inside(pt))paintStar(pt[0],pt[1],1.55,'#fff3d1')
   }
   const middle=map(e.p);
   for(let k=1;k<6;k++)stroke3(ring.map(p=>V(middle,minus(p,middle),1-k*.125)),col,.68,.83-.091*k)
  }
 }


 function sample(q,d,free=true){
  const f=frame(q);
  if(key==='hills'&&!q.pipe){
   const tires=[1,-1].map(m=>{
    let t={...q,h:q.h+m*PI/2,noLink:true};step(t,w,0);return pos(t)
   });
   return {...f,tires,h:q.h,d,free,b:q.b}
  }
  const tires=[w,-w].map(h=>V(f.p,f.side,h));
  return {...f,tires,d,free,b:q.b,pipe:q.pipe,sign:q.sign}
 }
 function car(i){
  const q=create(i),now=sample(q,0);
  return {q,now,tail:[now],home:now,run:0,returns:0,flash:0}
 }
 // 向きの二重被覆上を走る。タイヤとカメラを入れ替えず、同じ場所にある古い轍を反対側から読む。
 function twinPoint(p){return [-p[0],-p[1],-p[2]]}
 const twinFrame=f=>({...f,p:twinPoint(f.p),T:mul(f.T,-1),side:mul(f.side,-1),N:mul(f.N,-1),tires:f.tires.map(twinPoint)});
 function checkLap(c,i){
  if(!circ()||c.run<.7||D.link)return;
  const length=key==='torus'&&i?TAU*radius(0):circ();
  if(c.run<length-1e-7)return;
  const a=c.now,b=c.home,anti=quotient()&&dot(a.T,b.T)<-.9995;
  const target=anti?twinPoint(b.p):b.p;
  if(dot(a.T,b.T)*(anti?-1:1)<.9995||gap(a.p,target)>.036)return;
  const flip=c.returns?c.firstFlip:dot(a.side,b.side)*(anti?-1:1)<0;
  c.firstFlip=flip;
  if(!i){
   const from=a.d-length;
   const rows=c.tail.filter(t=>t.d>=from-1e-6);
   if(!rows.length||rows[0].d>from+1e-6){
    const start=c.tail.findLast(t=>t.d<=from+1e-6)||b;
    rows.unshift({...start,d:from})
   }
   D.lap={flip,example:!!D.autoBand,len:length,rows:rows.concat(a)};
   if(D.autoBand){
    D.autoBand=false;D.sampleReady=true;
    if(helm.gas===1)go(D.before*TOP);
    play=false;dirty=true
   }
   if(c.returns===0&&!reduce&&!D.autoBand)D.slowUntil=performance.now()+1450;
   const msg=flip?'出発点へ。左右が入れ替わった':'出発点へ。左右は前のまま';
   arrive(duet&&key==='klein'&&!D.diverted?'二台が再会。片方だけ左右が逆に':msg)
  }
  c.run-=length;c.returns++;c.flash=1;c.tail.push(a)
 }
 function advance(dt){
  if(D.slowUntil){
   if(turnOf()||!play||reduce||performance.now()>=D.slowUntil)D.slowUntil=0;
   else dt*=1-.76*smooth(clamp((D.slowUntil-performance.now())/600))
  }
  D.clock+=dt;if(key==="hills")D.fold=mix(D.fold,D.goal,1-exp(-dt*3.4));
  // Stop exactly at the start line, including on a slow frame.
  if(D.autoBand&&speeds[0]===speeds[1]&&speeds[0]>0){
   const remaining=circ()-s.cars[0].run;
   if(remaining>0)dt=min(dt,100*remaining/(speeds[0]*PACE))
  }
  const [l,r]=speeds,ds=dt*(l+r)*PACE/200,k=(l+r)?(r-l)/(l+r)/w:0;
  if(!ds)return;
  // 比較中も操舵は自由。操舵後は等角出発の公式を使わない。
  if(k&&D.autoBand){
   D.autoBand=false;arrive('ハンドルを切ったので、ここから自由走行。')
  }
  if(k&&duet&&compareWorld()){
   s.cars.length=1;duet=false;delete land.dataset.travel;D.solo=true;arrive('自由走行へ。「二台で出発」で比べ直せます')
  }
  const n=ceil(ds/.022),d=ds/n;
  for(let z=0;z<n;z++){
   s.dist+=d;
   for(let i=0;i<s.cars.length;i++){
    const c=s.cars[i],turn=i?0:k;
    step(c.q,d,turn);c.now=sample(c.q,s.dist,!turn);
    if(turn){
     c.run=0;c.returns=0;c.home=c.now;D.lap=null;s.from=s.dist;D.diverted=true;
    }else{
     if(!c.run&&c.tail.at(-1).d!==c.home.d)c.tail.push(c.home);
     c.run+=d;
     if(!D.diverted||isBall())checkLap(c,i)
    }
    if(c.now.d-c.tail.at(-1).d>.044)c.tail.push(c.now);
    if(c.tail.length>750)c.tail.shift();
    c.flash=max(0,c.flash-d*.9)
   }
  }
  if(duet&&key==='sphere'&&!D.met&&!D.diverted&&s.dist>=2.5*PI){D.met=true;arrive('星の反対側で、二台が再会')}
  s.l+=l*dt*PACE/100;s.r+=r*dt*PACE/100;
  if(key==='hills'){
   if(abs(D.fold-D.goal)<.002)D.fold=D.goal;
   // 画角・轍の範囲を出た二台目は再投影しない。等速直進では間隔は単調増加。
   if(duet&&s.cars.length===2&&separationMeters('hills',s.dist*100)>3400)s.cars.length=1;
   follow(ds,!!k)
  }
 }


 // 二枚の膜をつなぐ筒。断面の向きを 0 から π/2 へ回し、短い円筒をはさんで π まで回す。
 // 曲がり方は両端で 0 からなだらかに増える。高さには、口の近くで膜そのものの丸みを加える。
 // これで位置、向き、曲がり方が、膜と筒の境目で途切れない。
 const ease5=x=>{x=clamp(x);return x*x*x*(10+x*(6*x-15))},DROP=1.22,GATE=1.7,rim=()=>paired()?GATE:mouth,BEND=(()=>{
  // 四分の一回転。回る速さは台形で、角を丸めてある。
  const n=256,R=.42;
  const rate=x=>smooth(clamp(x/R))*smooth(clamp((1-x)/R)),A=[0],C=[0],S=[0];
  for(let i=0;i<n;i++)A.push(A[i]+(rate(i/n)+4*rate((i+.5)/n)+rate((i+1)/n))/6/n);
  for(let i=0;i<=n;i++)A[i]*=PI/2/A[n];
  for(let i=0;i<n;i++){const m=(A[i]+A[i+1])/2;C.push(C[i]+(cos(A[i])+4*cos(m)+cos(A[i+1]))/6/n);S.push(S[i]+(sin(A[i])+4*sin(m)+sin(A[i+1]))/6/n)}
  return {n,A,C,S}
 })(),ARC=DROP/BEND.C[BEND.n];
 // 端から s だけ進んだ所の、半径の減りと深さ。
 function curl(s){
  if(s<=0)return [s,0];if(s>=ARC)return [DROP,ARC*BEND.S[BEND.n]+s-ARC];
  const x=s/ARC*BEND.n,i=min(BEND.n-1,floor(x)),t=x-i,k=1/BEND.n,t2=t*t,t3=t2*t,a=BEND.A[i],b=BEND.A[i+1];
  const herm=(p,q,u,v)=>(2*t3-3*t2+1)*p+(t3-2*t2+t)*u*k+(3*t2-2*t3)*q+(t3-t2)*v*k;
  return [ARC*herm(BEND.C[i],BEND.C[i+1],cos(a),cos(b)),ARC*herm(BEND.S[i],BEND.S[i+1],sin(a),sin(b))]
 }
 function lane(m,s){
  if(s<=m.len/2){const [r,z]=curl(s);return [GATE-r,z]}
  const [r,z]=curl(m.len-s);return [GATE-r,m.span-z]
 }
 // 口の中心での接平面から、膜がどれだけ下がるか。
 function droop(m,b,e,r){
  const R=radius(b);if(isBall())return R-sqrt(max(0,R*R-r*r));
  let z=0;const o=V(b?m.B:m.A,e,r);
  for(let i=0;i<6;i++){const x=V(o,m.n,-z),d=minus(x,tor(atan2(x[1],x[0]),0,0)),l=norm(d);z+=(l-R)/max(.2,dot(d,m.n)/l)}
  return z
 }
 function neckAt(m,s,t){
  const e=dir(m.X,m.Y,t),[r,z]=lane(m,s),u=1-ease5(2*s/m.len),v=1-ease5(2*(1-s/m.len));
  return V(V(m.A,e,r),m.n,-z-(u>0?u*droop(m,0,e,r):0)-(v>0?v*droop(m,1,e,r):0))
 }
 function neckFrame(q){
  const m=q.pipe,E=.002,r=lane(m,q.x)[0],p=neckAt(m,q.x,q.t);
  const A=mul(minus(neckAt(m,q.x+E,q.t),neckAt(m,q.x-E,q.t)),.5/E),B=mul(minus(neckAt(m,q.x,q.t+E),neckAt(m,q.x,q.t-E)),.5/E/r);
  const T=unit(V(mul(A,cos(q.h)),B,sin(q.h))),N=unit(cross(B,A));
  return {p,A,B,N,T,side:mul(cross(N,T),q.sign)}
 }
 function neckAim(q,T){
  const {A,B}=neckFrame(q),aa=dot(A,A),ab=dot(A,B),bb=dot(B,B),x=dot(T,A),y=dot(T,B);
  q.h=atan2(y*aa-x*ab,x*bb-y*ab);return q
 }
 function neckFoot(m,y,s){
  const d=minus(y,m.A),t=atan2(dot(d,m.Y),dot(d,m.X)),z=-dot(d,m.n),r=norm(V(d,m.n,z)),e=dir(m.X,m.Y,t);
  const flat=s=>{const g=minus(neckAt(m,s,t),m.A);return [dot(g,e)-r,-dot(g,m.n)-z]};
  for(let i=0;i<4;i++){const f=flat(s),g=flat(s+.002),a=(g[0]-f[0])/.002,b=(g[1]-f[1])/.002;s-=clamp((f[0]*a+f[1]*b)/(a*a+b*b),-.1,.1)}
  return [s,t]
 }
 // 裏返しにつなぐ筒では、出口の膜を鏡に映して見る。車とカメラを一緒に映すので、景色は途切れない。
 const glassOf=(m,v)=>V(v,m.Y,-2*dot(v,m.Y));
 function mirrorSeat(m,q){if(q===s.cars[0]?.q&&seat.cam){seat.cam.N=glassOf(m,seat.cam.N);seat.cam.T=glassOf(m,seat.cam.T)}}
 function neckStep(q,d,yaw){
  const n=ceil(d/.022),l=d/n;
  for(let i=0;i<n;i++){
   const m=q.pipe,f=neckFrame(q);let T=dir(f.T,cross(f.N,f.T),yaw*l*.5);
   let [x,t]=neckFoot(m,V(f.p,T,l),q.x),y=neckAt(m,x,t);
   [x,t]=neckFoot(m,V(f.p,T,l*l/gap(y,f.p)),x);y=neckAt(m,x,t);
   const c0=unit(minus(y,f.p));T=V(mul(c0,2*dot(c0,T)),T,-1);
   q.x=x;q.t=t;const g=neckFrame(q);T=unit(V(T,g.N,-dot(T,g.N)));T=dir(T,cross(g.N,T),yaw*l*.5);
   if(x>=0&&x<=m.len){neckAim(q,T);continue}
   leaveNeck(q,y,T);const rest=d-l*(i+1);if(rest>1e-9)step(q,rest,yaw/q.sign);return
  }
 }
 function leaveNeck(q,y,T){
  const m=q.pipe,b=+(q.x>m.len/2),turned=reflect(m,b);
  if(turned){y=V(m.A,glassOf(m,minus(y,m.A)));T=glassOf(m,T);mirrorSeat(m,q)}
  const dest=surfacePoint(y,b,q.sign*(turned?-1:1));
  if(isBall())dest.t=unit(V(T,dest.n,-dot(T,dest.n)));
  else{const {u,v}=dest;dest.h=atan2(dot(T,[-cos(u)*sin(v),-sin(u)*sin(v),cos(v)]),dot(T,[-sin(u),cos(u),0]))}
  if(!q.probe&&q.b!==b){D.crossed++;D.last=m.i;
   arrive((b?'内側の':'外側の')+(isBall()?'球へ':'輪へ')+(!b&&dest.sign<0?'。前の轍と左右が逆に':''))}
  Object.assign(q,dest,{pipe:null})
 }
 const mouth=.8,throat=.39,bell=mouth-throat,shoulder=bell*PI/2;
 function addNeck(u,v){
  const n=ball(u,v),X=isBall()?[-sin(u),cos(u),0]:[-cos(u)*sin(v),-sin(u)*sin(v),cos(v)];
  const mid=isBall()?[0,0,0]:tor(u,0,0);
  const A=V(mid,n,radius(0)),B=V(mid,n,radius(1)),span=radius(0)-radius(1);
  const m={u,v,n,X,Y:cross(n,X),A,B,span,len:2*ARC+span-2*ARC*BEND.S[BEND.n],i:D.mouths.length};D.mouths.push(m);return m
 }
 function setupGates(){
  if(key==='shell'){addNeck(1.12,0);if(neckCount===2)addNeck(-1.68,0)}
  if(key==='twin'){addNeck(0,1.3);addNeck(0,-1.3);addNeck(PI,0)}
 }
 const reflect=(m,b)=>inverted&&m.i===1&&b===1;
 function profile(m,x){
  const a=clamp(min(x,m.len-x)/bell,0,PI/2),tail=x>m.len/2;
  return {r:mouth-bell*sin(a),z:tail?m.span-bell*(1-cos(a)):bell*(1-cos(a)),angle:tail?PI-a:a,
   depth:x>=shoulder&&x<=m.len-shoulder?x-shoulder+bell:tail?m.span-bell*(1-cos(a)):bell*(1-cos(a))}
 }
 function surfacePoint(p,b,h){
  const u=atan2(p[1],p[0]),n=isBall()?unit(p):unit(minus(p,tor(u,0,0)));
  return isBall()?{b,n,t:n,sign:h}:{b,u,v:atan2(n[2],dot(n,[cos(u),sin(u),0])),sign:h,h:0}
 }
 function ringAt(m,x,t){
  if(!m.ends)return neckAt(m,x,t);
  const a=profile(m,x),e=dir(m.X,m.Y,t),p=V(V(m.A,m.n,-a.depth),e,a.r);
  return p
 }
 function pipeFrame(q){
  if(!q.pipe.ends)return neckFrame(q);
  const {pipe:m,x,t,h}=q,{angle:a}=profile(m,x);
  const e=dir(m.X,m.Y,t),az=dir(m.Y,m.X,-t),F=dir(mul(e,-1),mul(m.n,-1),a),N=dir(mul(m.n,1),mul(e,-1),a);
  const T=dir(F,az,h);
  return {p:ringAt(m,x,t),N,T,side:mul(cross(N,T),q.sign)}
 }
 function enter(q){
  const p=pos(q),b=q.b;
  for(const m of D.mouths){
   const d=minus(p,b?m.B:m.A),z=dot(d,m.n);if(abs(z)>1.6)continue;
   const e0=V(d,m.n,-z),r=norm(e0);if(r>=GATE||r<.001)continue;
   const f=frame(q),e=mul(e0,1/r);if(dot(f.T,e)>=0)continue;
   const turned=reflect(m,b),y=turned?V(m.A,glassOf(m,minus(p,m.A))):p,T=turned?glassOf(m,f.T):f.T;
   if(turned)mirrorSeat(m,q);
   const [x,t]=neckFoot(m,y,b?m.len-(GATE-r):GATE-r);
   Object.assign(q,{pipe:m,x,t,sign:q.sign*(turned?-1:1)});neckAim(q,T);return
  }
 }
 function movePipe(q,d,k){
  const m=q.pipe;if(!m.ends){neckStep(q,d,k*q.sign);return}
  const rate=(x,h)=>{const a=profile(m,x);return [cos(h),sin(h)/a.r,cos(a.angle)*sin(h)/a.r-q.sign*k]};
  const a=rate(q.x,q.h),b0=rate(q.x+d*a[0]/2,q.h+d*a[2]/2);
  q.x+=d*b0[0];q.t+=d*b0[1];q.h+=d*b0[2];
  if(q.x>=0&&q.x<=m.len)return;
  leaveLink(q)
 }
 // H³ の双曲面モデル。単位速の波形 G を作り、F(u,v)=(cosh v G(u),sinh v)。
 // 第一基本形式 L²(cosh² v du² + dv²) は G の曲げ方によらない。
 // 視点付近を毎回原点にして、遠くへ進んでも巨大な座標を引き算しない。
 // ひだは、車のあとをなめらかについてくる。双曲平面の距離を保つ動き(平行移動と回転)で、
 // 車から見た折り目の向きと位置を少しずつ戻す。車、轍、口は同じ動きで一緒に移すので、
 // 走った長さも曲がり方も変わらず、どこまで走っても継ぎ目がない。
 function rebase(q,to){
  const from={u:0,v:q.v,h:q.h},U=q.u,shiftU=to.u;
  const basis=({v,h})=>{const c=cosh(v),d=sinh(v);return [[cos(h),sin(h)*c,sin(h)*d],[-sin(h),cos(h)*c,cos(h)*d],[0,d,c]]};
  const A=basis(from),B=basis(to),dotL=(a,b)=>a[0]*b[0]+a[1]*b[1]-a[2]*b[2];
  const carry=x=>{const a=dotL(x,A[0]),b=dotL(x,A[1]),c=-dotL(x,A[2]);return [0,1,2].map(i=>a*B[0][i]+b*B[1][i]+c*B[2][i])};
  return (u0,v,h)=>{
   const u=u0-U,su=sinh(u),cu=cosh(u),sv=sinh(v),cv=cosh(v),X=carry([cv*su,sv,cv*cu]),T=carry([cos(h)*cu+sin(h)*sv*su,sin(h)*cv,cos(h)*su+sin(h)*sv*cu]);
   const v1=asinh(X[1]),u1=asinh(X[0]/cosh(v1));
   return {u:u1+shiftU,v:v1,h:atan2(T[0]*sinh(v1)*sinh(u1)+T[1]*cosh(v1)-T[2]*sinh(v1)*cosh(u1),T[0]*cosh(u1)-T[2]*sinh(u1)),b:0,sign:1}
  }
 }
 function moveFolds(to){
  const q=s.cars[0].q,go=rebase(q,to),change=t=>{
   const g=go(t.p[0],t.p[1],t.h);return {...t,p:[g.u,g.v,0],h:g.h,T:[cos(g.h),sin(g.h),0],side:[-sin(g.h),cos(g.h),0],tires:t.tires.map(x=>{const y=go(x[0],x[1],0);return [y.u,y.v,0]})}
  };
  for(const c of s.cars){
   c.tail=c.tail.filter(t=>!t.pipe&&abs(t.p[1])<4.5&&abs(t.p[0]-q.u)<4.5).map(change);
   if(c.q!==q)Object.assign(c.q,go(c.q.u,c.q.v,c.q.h));
   if(!c.home.pipe)c.home=change(c.home)
  }
  Object.assign(q,to);for(const c of s.cars){c.now=sample(c.q,s.dist,c.now.free);if(!c.tail.length)c.tail.push(c.now)}
  D.origin=s.cars[0].home
 }
 function follow(ds,turning){
  const q=s.cars[0].q;if(q.pipe||D.link)return;
  const wantV=.28*sin(q.u*.8),v=mix(q.v,wantV,1-exp(-ds*1.5));
  // 折り目を斜めに横切る四つの向きのうち、いまの向きに近いものへ。切っている間は回さない。
  let h=wrap(q.h,TAU);const goal=[LEAN,PI-LEAN,-LEAN,LEAN-PI].reduce((a,b)=>abs(wrap(b-h,TAU))<abs(wrap(a-h,TAU))?b:a);
  if(!turning)h+=wrap(goal-h,TAU)*(1-exp(-ds*.7));
  D.flow+=v-q.v;moveFolds({u:q.u,v,h})
 }
 // 折り目の並び。ゆっくりうねるが、曲げ方が変わるだけで、面の上の距離は変わらない。
 const bend=u=>D.fold*sin(4*u+.4*sin(.45*D.clock+.8*u))*(1+.17*cos(1.7*u+.5)+.09*sin(.6*D.clock+1.3*u));
 function mountain(q){
  const delta=.019/max(1,cosh(q.v)*.5),n=206,U=q.u,C=cosh(q.v),S=sinh(q.v),rows=new Array(2*n+1),normals=new Array(2*n+1);
  D.visibility=1;D.lean=bend(U);
  rows[n]=[1,0,0];normals[n]=[0,0,1];
  for(const side of [-1,1]){
   const h=side*delta,A=cosh(h),B=sinh(h);
   let G=[1,0,0],T=[0,1,0],N=[0,0,1];
   for(let i=1;i<=n;i++){
    const u=U+h*i,b=(bend(u)-bend(u-h))*.5;
    const t=dir(T,N,b),l=dir(N,T,-b),f=V(mul(t,A),G,B);
    G=V(mul(G,A),t,B);T=dir(f,l,b);N=dir(l,f,-b);
    rows[n+i*side]=G;normals[n+i*side]=N
   }
  }
  const along=(u,v,out=0)=>{
   const ind=clamp((u-U)/delta+n,0,2*n-.00001),i=floor(ind),a=rows[i],b=rows[i+1],t=ind-i;
   const x=mix(a[1],b[1],t),z=mix(a[2],b[2],t),d0=(x*x+z*z)/(1+sqrt(1+x*x+z*z));
   const cv=cosh(v),sv=sinh(v);
   // Lorentz boost in the direction of the driver, stable for large cross-track travel.
   const y=sinh(v-q.v)-cv*S*d0,time=cosh(v-q.v)+cv*C*d0,k=L/time;
   if(!out)return [k*cv*x,k*y,k*cv*z];
   const f=normals[i],j=normals[i+1],a0=tanh(out)*mix(f[0],j[0],t),b0=tanh(out)*mix(f[1],j[1],t),c0=tanh(out)*mix(f[2],j[2],t);
   const scale=L/(time+C*a0);
   return [scale*(cv*x+b0),scale*(y-S*a0),scale*(cv*z+c0)]
  };
  return {along,U,V:q.v}
 }
 function hillPoint(f,h){
  const [u,v]=f.p,g=h.along,p=g(u,v),e=.001;
  const T=unit(minus(g(u+e*cos(f.h)/cosh(v),v+e*sin(f.h)),p)),side=unit(minus(g(u-e*sin(f.h)/cosh(v),v+e*cos(f.h)),p));
  return {...f,p,T,side,N:unit(cross(T,side)),tires:f.tires.map(x=>g(x[0],x[1]))}
 }
 function immersion(p){
  if(key==='rp')return boy(unit(p));
  return bottle(atan2(p[1],p[0]),atan2(p[2],hypot(p[0],p[1])-big))
 }
 // 貼り合わせ。D.glue が 0 なら向かい合う点が離れた元の球や輪、1 なら同じ点が重なった立体模型。
 // 途中の形は、面の上の一点ずつを二つの形のあいだで動かして作る。
 // 面から浮いているもの(弦、星、門)は、高さを保ったまま面についていく。
 const shrink=()=>key==='rp'?.375:.25;
 function warp(p,t=D.glue){
  if(!t)return mul(p,shrink());
  const q=p.fold??=folded(p);
  if(t===1)return q;
  const k=(1-t)*shrink();return [p[0]*k+q[0]*t,p[1]*k+q[1]*t,p[2]*k+q[2]*t]
 }
 // 点の、折りたたんだ先の位置。点ごとに決まっているので、一度求めたら点に添えておく。
 function folded(p){
  let n,e1,e2,r;
  if(key==='rp'){n=unit(p);r=norm(p);e1=unit(cross(abs(n[2])<.8?Z3:X3,n));e2=cross(n,e1)}
  else{const u=atan2(p[1],p[0]),v=atan2(p[2],hypot(p[0],p[1])-big);n=ball(u,v);r=hypot(hypot(p[0],p[1])-big,p[2]);e1=[-sin(u),cos(u),0];e2=[-cos(u)*sin(v),-sin(u)*sin(v),cos(v)]}
  const mid=V(p,n,-r),x=V(mid,n,radius(0)),o=immersion(x),lift=r-radius(0)+sink(x,0);
  let q=o;
  if(abs(lift)>1e-4){const a=minus(immersion(V(x,e1,.002)),o),b=minus(immersion(V(x,e2,.002)),o),m=cross(a,b),k=norm(m);q=V(o,m,lift*min(1,sqrt(k)/.002)/max(k,1e-12))}
  return q
 }
 const curved=()=>quotient()&&!D.inLink&&(seated?D.inner>0:W.mode>=2);
 function bendFrame(f){
  const E=.003,at=e=>mul(minus(warp(V(f.p,e,E)),warp(V(f.p,e,-E))),.5/E),A=at(f.T),B=at(f.side),T=unit(A),N=unit(cross(A,B));
  return {...f,T,N,side:cross(N,T),grow:max(.05,norm(B))}
 }
 // 形の切り替え。外からは「ほどいた形」と「貼り合わせた形」、運転席では面の中へ。
 const joined=x=>x*x*x*(10+x*(6*x-15));
 function morph(){
  const now=performance.now(),dt=min(.05,(now-(D.tick||now))/1000);D.tick=now;
  if(!quotient()){D.glue=0;return}
  if(D.sat!==seated){D.sat=seated;if(!seated){D.outer=D.within?1:0;D.wait=D.within?0:.55}}
  const move=(x,goal,sec)=>reduce?goal:x<goal?min(goal,x+dt/sec):max(goal,x-dt/sec);
  if(seated){const old=D.inner;D.inner=move(D.inner,+D.within,2.6);if(old!==D.inner||D.inner!==+D.within)dirty=true;D.glue=joined(D.inner)}
  else{
   D.inner=+D.within;
   if(D.wait>0&&!reduce){D.wait-=dt;dirty=true}
   else{const goal=+(W.mode===4),old=D.outer;D.outer=move(D.outer,goal,3.4);if(old!==D.outer||D.outer!==goal)dirty=true}
   D.glue=W.mode>=2?joined(D.outer):0
  }
 }
 // 向かい合う点どうしを結ぶ金の糸。貼り合わせると縮んで消える。
 function threads(){
  if(!D.pairs)D.pairs=samples(13,t=>{const u=PI*t*(key==='rp'?3.236:1),v=key==='rp'?asin(clamp(1-2*t,-1,1)*.94):TAU*t*2.618,x=key==='rp'?mul(ball(u,v),radius(0)):tor(u,v,radius(0));return x});
  const t=D.glue,on=clamp(t*9)*clamp((1-t)*7),car=s.cars[0].now.p;
  for(const x of D.pairs.concat([car])){
   const mine=x===car,k=mine?max(.5*clamp((1-t)*7),on):on;if(k<=0)continue;
   const a=project(x),b=project(twinPoint(x));c.beginPath();segment(a,b);stroke(gold,mine?1.6:.9,k*(mine?.95:.6));
   if(!mine)for(const q of [a,b])if(inside(q))paintStar(q[0],q[1],1.5,gold,k)
  }
 }


 let c,lo,hi,span,eye,skyCache,terrain,ink,center;
 const aqua='#69dfd2',ember='#ff9167',gold='#ffd17c',amethyst='#c3affe';
 const rapid=()=>helm.v*PACE/100;
 function fit(){
  // 大きさは、変わったときだけ測る。
  if(!seated||D.sizes===sizes&&D.ww)return;D.sizes=sizes;
  const ww=cab.clientWidth,hh=cab.clientHeight;
  if(!hh||!ww)return;
  const scale=min(devicePixelRatio||1,2,Math.sqrt(2300000/(ww*hh)))*sharp,pw=round(ww*scale),ph=round(hh*scale);
  if(glass.width!==pw||glass.height!==ph){glass.width=pw;glass.height=ph}
  seat.wide=444*ww/hh;
  if(D.ww!==ww||D.hh!==hh){D.ww=ww;D.hh=hh;seat.foot=444*document.querySelector('#run .stage aside').offsetHeight/hh}
 }
 function aboard(){
  const car=s.cars[0],a=car.now,insideLink=!!car.q.pipe?.ends;
  if(key==='hills'&&!insideLink)D.map=mountain(car.q);
  const f=key==='hills'&&!insideLink?hillPoint(a,D.map):a;
  if(key==='hills'&&!insideLink){f.N=Z3;f.side=[-sin(a.h),cos(a.h),0];f.T=[cos(a.h),sin(a.h),0]}
  const probe={...car.q,probe:true},ahead=[f];
  for(let i=1;i<=38;i++){
   step(probe,.05,-turnOf()/w);
   if(insideLink!==!!probe.pipe?.ends)break;
   const x=sample(probe,s.dist+i*.05,!turnOf());
   ahead.push(key==='hills'&&!insideLink?hillPoint(x,D.map):x)
  }
  morph();
  if(curved()){
   const g=bendFrame(a),o=warp(a.p),put=p=>mul(minus(warp(p),o),1/g.grow);D.seatAt=o;D.seatGrow=g.grow;
   return {up:null,f:{...g,p:[0,0,0],tires:[V([0,0,0],g.side,w),V([0,0,0],g.side,-w)]},aim:ahead.length>12?put(ahead[12].p):mul(g.T,.4),at:[0,0,0],wild:true,key,wide:seat.wide,ahead}
  }
  return {up:key==='hills'&&!insideLink?[sin(D.lean),0,cos(D.lean)]:null,f,aim:ahead.length>12?ahead[12].p:V(f.p,f.T,.4),at:f.p,wild:true,key:key,wide:seat.wide,ahead,soft:car.q.pipe&&!insideLink?smooth(clamp(min(car.q.x,car.q.pipe.len-car.q.x)/.9)):0,low:car.q.pipe&&!insideLink?1-.42*sin(PI*clamp(car.q.x/car.q.pipe.len))**2:1}
 }
 // 外から見る閉じた形は、指についてどの向きにも回る。s.spin は、はじめの見方から見た [右, 上, 手前] の向き。
 const free=()=>!seated&&W.mode>=2&&!['flat','hills'].includes(key)&&!D.inLink;
 function observe(f){
  const far=W.mode>=2,all=far&&!['flat','hills'].includes(key);
  let aim,toward,up,dist;
  if(all&&!D.inLink){
   const theta=mix(.7,key==='klein'?-1.15:.7,D.glue);
   toward=ball(theta,.48);up=Z3;aim=[0,0,0];
   const far0={rp:5.5,klein:11.44,torus:5.72,twin:14.7,sphere:2.75,shell:5.7}[key],R=quotient()?mix(far0*shrink(),key==='rp'?2.16:3.55,D.glue):far0;
   const radiusPx=clamp(222-((innerWidth>=900?186:215)*444/innerHeight)+25,82,143);
   dist=R*sqrt(1+(332/min(radiusPx,span*.425))**2)
  }else{
   const tilt=clamp((far?.97:.53)+s.pitch,-.63,1.43);
   const F=dir(f.T,f.side,s.orbit+(far?-.4:.36));
   up=key==='hills'?unit(V(mul(f.N,.25),D.upward,.75)):f.N;toward=unit(V(mul(F,-cos(tilt)),up,sin(tilt)));dist=far?6.3:key==='hills'?3.7:2.64;
   aim=V(f.p,f.N,.1)
  }
  let Z=mul(toward,-1),R=unit(cross(Z,up)),U=cross(R,Z);
  if(free()){
   glide();
   if(s.spin){const b=[R,U,toward],[r,u,t]=s.spin.map(q=>V(V(mul(b[0],q[0]),b[1],q[1]),b[2],q[2]));R=r;U=u;toward=t;Z=mul(t,-1)}
  }
  return {p:V(aim,toward,dist),f:all?332:far?312:284,R,U,Z}
 }
 // Clip lines at the eye plane before dividing by depth. In H³ a point is stored
 // in Klein coordinates. Apply the eye boost to get the direction of its light.
 function project(p){
  if(D.bent){p=warp(p);if(seated)p=mul(minus(p,D.seatAt),1/D.seatGrow)}
  return cast(p)
 }
 function cast(p){
  const {R,U,Z,f,p:o}=eye;
  let x=p[0]-o[0],y=p[1]-o[1],z=p[2]-o[2];
  if(key==='hills'&&seated&&!D.inLink){
   const j=(D.boost-1)*(x*o[0]+y*o[1]+z*o[2])/D.eye2;x+=j*o[0];y+=j*o[1];z+=j*o[2]
  }
  const d=x*Z[0]+y*Z[1]+z*Z[2],u=f*(x*R[0]+y*R[1]+z*R[2]),v=-f*(x*U[0]+y*U[1]+z*U[2]);
  return [300+u/max(d,.01),222+v/max(d,.01),d,u,v]
 }
 const inside=(p,r=12)=>p[2]>.028&&p[0]>lo-r&&p[0]<hi+r&&p[1]>-r&&p[1]<444+r;
 function segment(a,b){
  if(a[2]<.028&&b[2]<.028)return;
  if(a[2]<.028||b[2]<.028){
   const k=(.028-a[2])/(b[2]-a[2]),p=[300+mix(a[3],b[3],k)/.028,222+mix(a[4],b[4],k)/.028,.028];
   if(a[2]<.028)a=p;else b=p
  }
  if(max(a[0],b[0])<lo-8||min(a[0],b[0])>hi+8||max(a[1],b[1])<-55||min(a[1],b[1])>495)return;
  c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1])
 }
 // 折れ線をひと続きに引く。null で切れる。細かすぎる点は飛ばす。
 function trace(pts){
  let prev=null,at=null;
  for(let i=0;i<pts.length;i++){
   const p=pts[i];if(!p){prev=at=null;continue}
   if(prev){
    if(p[2]<.028||prev[2]<.028){segment(prev,p);at=null}
    else if(max(p[0],prev[0])<lo-8||min(p[0],prev[0])>hi+8||max(p[1],prev[1])<-55||min(p[1],prev[1])>495)at=null;
    else{
     if(at!==prev)c.moveTo(prev[0],prev[1]);
     else if(pts[i+1]&&abs(p[0]-prev[0])+abs(p[1]-prev[1])<1.1)continue;
     c.lineTo(p[0],p[1]);at=p
    }
   }
   prev=p
  }
 }
 function stroke(col,lw,alpha){
  c.globalAlpha=clamp(alpha);c.strokeStyle=col;c.lineWidth=lw;c.stroke();c.globalAlpha=1
 }
 function stroke3(points,col,lw,alpha){
  c.beginPath();let prev;
  for(const p of points){let t=project(p);if(prev)segment(prev,t);prev=t}
  stroke(col,lw,alpha)
 }
 function paintStar(x,y,size,col,power=1){
  c.globalAlpha=power;c.fillStyle=col;c.beginPath();c.arc(x,y,size,0,TAU);c.fill();c.globalAlpha=1
 }
 // Fixed stellar coordinates. The finite luminous dust gives the speed cue.
 const deepStars=dust.map(([x,y,z,a])=>[...ball(x*TAU,asin(2*y-1)),z,a]);
 function skyLayer(){
  const h=key==='hills',lilac=h||key==='klein'||key==='rp';
  if(!skyCache||skyCache.key!==key||skyCache.w!==span){
   let b=document.createElement('canvas');b.width=ceil(span*.3);b.height=133; // 小さく描いて伸ばし、重ね塗りの縞を消す
   const g=b.getContext('2d');g.scale(.3,.3);
   const grad=g.createLinearGradient(0,0,0,444);
   grad.addColorStop(0,'#03040c');grad.addColorStop(.22,lilac?'#101128':'#07101d');
   grad.addColorStop(.42,lilac?'#181632':'#0b1b2c');grad.addColorStop(.64,'#070b14');grad.addColorStop(1,'#04050a');
   g.fillStyle=grad;g.fillRect(0,0,span,444);
   for(let i=0;i<20;i++){
    const [x,y,z,t]=dust[i];
    const px=x*span,py=108+x*69+y*45;
    glow(g,px,py,36+z*120,t>.46?'54,154,172':'150,84,190',.06+t*.1)
   }
   skyCache={b,key,w:span}
  }
  c.drawImage(skyCache.b,lo,0,span,444);
  let {Z,R,U,f}=eye;
  if(key==='hills'&&!D.inLink){const a=cos(D.lean),b=sin(D.lean),still=v=>[v[0]*a-v[2]*b,v[1],v[0]*b+v[2]*a];Z=still(Z);R=still(R);U=still(U)}
  c.fillStyle='#dffcff';
  for(let i=0;i<deepStars.length;i++){
   const a=deepStars[i],z=Z[0]*a[0]+Z[1]*a[1]+Z[2]*a[2];
   if(z<.1)continue;
   const x=300+f*(R[0]*a[0]+R[1]*a[1]+R[2]*a[2])/z,y=222-f*(U[0]*a[0]+U[1]*a[1]+U[2]*a[2])/z;
   if(x<lo||x>hi||y<0||y>444)continue;
   const size=.34+.6*a[4]**5;
   if(a[3]>.982&&a[4]>.42){glow(c,x,y,7,'185,213,255',.43);c.fillStyle='#f6eedc'}
   c.globalAlpha=.18+a[3]*.66;c.fillRect(x,y,size,size)
  }
  c.globalAlpha=1
 }
 function dustLayer(f){
  if(!seated)return;
  const extra=trailLength(play&&!reduce?rapid():0,true),p=f.p;
  const t=key==='hills'&&!D.inLink?D.map.U*L:0;
  for(let j=0;j<650;j++){
   const [x,y,z,a]=dust[j],o=[wrap(9*x-p[0]-t,9),wrap(9*y-p[1]-(key==='hills'&&!D.inLink?(D.map.V-D.flow)*L:0),9),wrap(9*z-p[2],9)];
   const v=project([p[0]+o[0],p[1]+o[1],p[2]+o[2]]);
   if(!inside(v)||v[2]<.17)continue;
   const strength=clamp((4.6-v[2])/3)*clamp(v[2]*2-.3);
   const col=a>.76?'#ffe0a4':'#c1e4ff';
   if(extra>.009){
    const b=project(V(V(p,o),f.T,extra*(.75+a*.35)));
    if(b[2]<.05)continue;
    c.beginPath();segment(v,b);stroke(col,.34+.46*a,strength*(.16+.56*a))
   }else paintStar(v[0],v[1],.29+a*.25,col,strength*.5)
  }
 }
 function makeLines(){
  // The three immersions and the driving cover share parameter coordinates.
  const lines=[],layers=paired()?2:1;
  for(let b=0;b<layers;b++){
   const add=(row,axis,i)=>lines.push({row,b,axis,major:i%4===0});
   const r=radius(b),nu=(isRing()?88:48)*(grand()?1.5:1),nv=(isRing()?32:24)*(grand()?1.5:1);
   const pt=(i,j)=>{
    const u=TAU*i/nu,v=isBall()?PI*(j/nv-.5):TAU*j/nv;
    return raise(isBall()?mul(ball(u,v),r):tor(u,v,r),b)
   };
   for(let i=0;i<nu;i++)add(Array.from({length:nv*2+1},(_,j)=>pt(i,j*.5)),0,i);
   for(let j=isBall()?1:0;j<nv;j++)add(Array.from({length:nu*2+1},(_,i)=>pt(i*.5,j)),1,j)
  }
  for(let m of lines){
   m.mask=m.row.map(p=>D.mouths.some(t=>gap(p,m.b?t.B:t.A)<GATE*.94))
  }
  return lines
 }
 let shell=null;
 // 重なりを奥から順に塗る半透明の面。貼り合わせの途中は表裏の二枚を描き、重なったら一枚にする。
// 立体模型の点を用意する。一列ごとに手を止められるので、走りながら少しずつ進められる。
 function* mould(){
  const rp=key==='rp',nu=seated?rp?88:96:rp?52:60,nv=seated?rp?32:36:rp?18:22,r=radius(0),n=(nu+1)*(nv+1),low=new Float64Array(3*n),done=new Float64Array(3*n),K=shrink(),made={scene:D,seated};
  for(let i=0;i<=nu;i++){
   for(let j=0;j<=nv;j++){
    const p=rp?mul(ball(TAU*i/nu,PI/2*j/nv),r):tor(PI*i/nu,TAU*j/nv,r),o=3*(i*(nv+1)+j);
    low.set(mul(raise(p,0),K),o);done.set(immersion(p),o)
   }
   yield
  }
  // at: 今の位置、eyes: 目から見た [横, 縦, 奥行き]、flat: 画面の位置。毎コマ使い回す。
  shell=Object.assign(made,{nu,nv,low,done,at:new Float64Array(3*n),eyes:new Float64Array(3*n),flat:new Float64Array(2*n),
   // 面は奥行きで薄い層に分け、同じ層の同じ色をまとめて塗る。
   layers:Array.from({length:LAYERS},()=>({fills:new Map(),lines:[[],[],[],[],[],[],[],[]]}))})
 }
 // 折りたたみに使う点を、始まる前に一コマ一ミリ秒ずつ求めておき、始まりの引っかかりをなくす。
 let early=null;
 function prepare(){
  if(!quotient()||D.glue)return;
  if(early?.scene!==D||early.seated!==seated)early={scene:D,seated,steps:(function*(){
   if(shell?.scene!==D||shell.seated!==seated)yield* mould();
   for(const m of terrain){for(const p of m.row)if(p)p.fold??=folded(p);yield}
  })(),over:false};
  for(const end=performance.now()+1;!early.over&&performance.now()<end;)early.over=early.steps.next().done
 }
 // 折りたたむ途中は、もとの面の線がこのあいだに消え、模型の面がこのあいだに現れる。途中で面が薄れないよう、入れ替わりの真ん中をそろえる。
 const FADE=.36,RISE=.02,FULL=.28;
 const LAYERS=36;
 function solid(orbs){
  const t=D.glue;
  if(shell?.scene!==D||shell.seated!==seated)for(const _ of mould());
  const {nu,nv,low,done,at,eyes,flat,layers}=shell,list=[],near=seated?.03:.028,here=seated?3.2:0,W1=nv+1;
  const show=smooth(clamp((t-RISE)/(FULL-RISE))),extra=1-smooth(clamp((t-.8)/.2));
  const [R,U,Z,E]=[eye.R,eye.U,eye.Z,eye.p];
  const o0=seated?D.seatAt:[0,0,0],grow=seated?1/D.seatGrow:1;let shown=0,zlo=1e9,zhi=0;
  const quads=shell.quads??=[];
  if(show>0)for(let side=0;side<(extra>0?2:1);side++){
   const g=(side?-1:1)*(1-t),op=side?extra:1;if(op*show<.03)continue;
   for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
    const n=i*W1+j,a=3*n;let x=(low[a]*g+done[a]*t-o0[0])*grow,y=(low[a+1]*g+done[a+1]*t-o0[1])*grow,z=(low[a+2]*g+done[a+2]*t-o0[2])*grow;
    at[a]=x;at[a+1]=y;at[a+2]=z;x-=E[0];y-=E[1];z-=E[2];
    const u=eye.f*(x*R[0]+y*R[1]+z*R[2]),v=-eye.f*(x*U[0]+y*U[1]+z*U[2]),d=x*Z[0]+y*Z[1]+z*Z[2];
    eyes[a]=u;eyes[a+1]=v;eyes[a+2]=d;const k=1/max(d,.01);flat[2*n]=300+u*k;flat[2*n+1]=222+v*k
   }
   for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
    const a=i*W1+j,b=a+W1,d=b+1,e=a+1,za=eyes[3*a+2],zb=eyes[3*b+2],zd=eyes[3*d+2],ze=eyes[3*e+2],front=max(za,zb,zd,ze);
    if(front<near)continue;
    const cut=min(za,zb,zd,ze)<near;
    if(!cut){
     const xa=flat[2*a],xb=flat[2*b],xd=flat[2*d],xe=flat[2*e],ya=flat[2*a+1],yb=flat[2*b+1],yd=flat[2*d+1],ye=flat[2*e+1];
     if(max(xa,xb,xd,xe)<lo-5||min(xa,xb,xd,xe)>hi+5||max(ya,yb,yd,ye)<-60||min(ya,yb,yd,ye)>500)continue
    }
    const A=3*a,B=3*b,C1=3*d,F1=3*e;
    const px=at[C1]-at[A],py=at[C1+1]-at[A+1],pz=at[C1+2]-at[A+2],qx=at[F1]-at[B],qy=at[F1+1]-at[B+1],qz=at[F1+2]-at[B+2];
    let nx=py*qz-pz*qy,ny=pz*qx-px*qz,nz=px*qy-py*qx;const nl=1/max(1e-12,sqrt(nx*nx+ny*ny+nz*nz));nx*=nl;ny*=nl;nz*=nl;
    const mx=E[0]-(at[A]+at[B]+at[C1]+at[F1])/4,my=E[1]-(at[A+1]+at[B+1]+at[C1+1]+at[F1+1])/4,mz=E[2]-(at[A+2]+at[B+2]+at[C1+2]+at[F1+2])/4;
    const face=abs(nx*mx+ny*my+nz*mz)/max(1e-9,sqrt(mx*mx+my*my+mz*mz)),lit=.25+.75*abs(.36*nx-.48*ny+.8*nz),z=(za+zb+zd+ze)/4;
    const q=quads[shown]??={};shown++;q.a=a;q.b=b;q.d=d;q.e=e;q.z=z;q.cut=cut;q.face=face;q.lit=lit;q.hue=.5+.5*cos(TAU*(key==='rp'?j/nv:i/nu));q.op=op;q.major=(j%2===0?1:0)+(i%2===0?2:0);
    zlo=min(zlo,max(z,near));zhi=max(zhi,z);
    if(cut||side)q.pts=[a,b,d,e].map(n=>[flat[2*n],flat[2*n+1],eyes[3*n+2],eyes[3*n],eyes[3*n+1]]);else q.pts=null
   }
   // 二枚目を求めると画面の位置が上書きされるので、一枚目の分は先に写しておく。
   if(!side&&extra>0)for(let i=0;i<shown;i++){const q=quads[i];q.pts??=[q.a,q.b,q.d,q.e].map(n=>[flat[2*n],flat[2*n+1]])}
  }
  const edge=(a,b,col,wide,op,lift)=>{const x=project(a),y=project(b);if(max(x[2],y[2])>near)list.push({z:(x[2]+y[2])/2-lift,l:[x,y],c:col,w:wide,op})};
  const kind=tread();
  const lane=(row,other,lift,step,see=1)=>{
   let last=null,i=0,run=null;const runs=[];
   for(const f of row){
    if(i++%step&&f!==row[row.length-1])continue;
    if(last&&gap(f.p,last.p)<.4){
     let k0=0;
     if(!other&&see===1&&f.d>last.d){
      if(!run)runs.push(run=[knot(last.d,project(last.tires[0]),project(last.tires[1]))]);
      const q=knot(f.d,project(f.tires[0]),project(f.tires[1]));run.push(q);k0=q.k
     }else run=null;
     if(k0<.95)for(let k=0;k<2;k++)edge(last.tires[k],f.tires[k],other?'#d6c8ff':kind.base[k],seated?2:2.3,see*(1-k0),lift);
     const n=floor(f.d/RUNG);if(!other&&n!==floor(last.d/RUNG)){const k=(n*RUNG-last.d)/max(1e-8,f.d-last.d),x=[0,1].map(j=>V(last.tires[j],minus(f.tires[j],last.tires[j]),k));edge(x[0],x[1],gold,1,.9*see*minor(n),lift)}
    }else run=null;
    last=f
   }
   for(const run of runs)eachCell(run,(n,m,k)=>list.push({z:(run[m].a[2]+run[m].b[2])/2-lift-.002,cell:()=>{const pool=new Map();for(let j=0;j<2;j++)treadCell(run,kind,j,n,m,k*see*show,pool);pour(pool)}}));
  };
  s.cars.forEach((car,j)=>{
   const row=car.tail.concat(car.now).filter(f=>!f.pipe&&(!circ()||D.link||f.d>=s.dist-circ()-.03));lane(row,j,seated?.3:.05,2);
   if(extra>0)lane(row.map(f=>f.twin??=twinFrame(f)),j,.05,2)
  });
  if(seated)lane(ride.ahead,0,.36,1,.38);
  for(const q of orbs||[])list.push({z:q.z-(seated?.12:.06),orb:q});
  list.sort((a,b)=>b.z-a.z);
  // 近いほど細かい層に分ける。色と濃さは段にそろえ、同じ段の面を一度に塗る。
  const scale=LAYERS/max(1e-6,Math.log(zhi*1.001/zlo)),layerOf=z=>clamp(floor(Math.log(max(z,zlo)/zlo)*scale),0,LAYERS-1);
  for(let i=0;i<shown;i++){
   const q=quads[i],fade=show*q.op,layer=layers[layerOf(q.z)],rim=(1-q.face)**2,close=seated?clamp((q.z-.05)/.35,.12,1):1;
   const hue=round(q.hue*4),lit=round(q.lit*6),deep=round(clamp((seated?.62+.3*rim:.4+.45*rim)*fade*close)*10);
   if(deep){const id=hue*1000+lit*50+deep;let bin=layer.fills.get(id);if(!bin)layer.fills.set(id,bin={hue:hue/4,lit:lit/6,op:deep/10,quads:[]});bin.quads.push(q)}
   const fog=here?clamp(1.25-q.z/here/2.4,.28,1):1,ink=clamp(round((.3+.4*(1-q.face))*fade*fog*(seated?1.35:1)*4),0,4);
   if(ink&&q.major)layer.lines[(q.hue>.5?4:0)+ink-1].push(q)
  }
  let next=0;
  const extras=z=>{
   for(;next<list.length&&list[next].z>=z;next++){
    const o=list[next];
    if(o.cell)o.cell();
    else if(o.orb){const q=o.orb;body(q.a,q.k,q.kind,q.al)}
    else{c.beginPath();segment(o.l[0],o.l[1]);stroke(o.c,o.w,o.op*show)}
   }
  };
  const X=(q,k)=>q.pts?q.pts[k][0]:flat[2*(k?k===1?q.b:k===2?q.d:q.e:q.a)],Y=(q,k)=>q.pts?q.pts[k][1]:flat[2*(k?k===1?q.b:k===2?q.d:q.e:q.a)+1];
  for(let l=LAYERS-1;l>=0;l--){
   const {fills,lines}=layers[l];
   if(fills.size){
    extras(zlo*exp((l+1)/scale));
    for(const {hue,lit,op,quads:set} of fills.values()){
     c.beginPath();
     for(const q of set){
      if(q.cut){
       let on=false;
       for(let i=0;i<4;i++){const a=q.pts[i],b=q.pts[(i+1)%4];if(a[2]>=near){on?c.lineTo(a[0],a[1]):c.moveTo(a[0],a[1]);on=true}if((a[2]<near)!==(b[2]<near)){const x=(near-a[2])/(b[2]-a[2]),u=300+mix(a[3],b[3],x)/near,v=222+mix(a[4],b[4],x)/near;on?c.lineTo(u,v):c.moveTo(u,v);on=true}}
       c.closePath();continue
      }
      const xa=X(q,0),ya=Y(q,0),xb=X(q,1),yb=Y(q,1),xd=X(q,2),yd=Y(q,2),xe=X(q,3),ye=Y(q,3);
      // 向きをそろえ、重なった所が抜けないようにする。
      c.moveTo(xa,ya);if((xd-xa)*(ye-yb)-(yd-ya)*(xe-xb)>0){c.lineTo(xb,yb);c.lineTo(xd,yd);c.lineTo(xe,ye)}else{c.lineTo(xe,ye);c.lineTo(xd,yd);c.lineTo(xb,yb)}
      c.closePath()
     }
     c.fillStyle='rgb('+round((22+62*hue)*lit)+','+round((92-26*hue)*lit)+','+round((112+38*hue)*lit)+')';c.globalAlpha=op;c.fill()
    }
    fills.clear()
   }
   for(let i=0;i<8;i++){
    const set=lines[i];if(!set.length)continue;
    c.beginPath();
    for(const q of set){
     if(q.cut){if(q.major&1)segment(q.pts[0],q.pts[1]);if(q.major&2)segment(q.pts[0],q.pts[3]);continue}
     const x=X(q,0),y=Y(q,0);
     if(q.major&1){c.moveTo(x,y);c.lineTo(X(q,1),Y(q,1))}if(q.major&2){c.moveTo(x,y);c.lineTo(X(q,3),Y(q,3))}
    }
    stroke(i>3?'#b2aaf4':'#7fdcd3',seated?.9:.6,(i%4+1)/4);set.length=0
   }
  }
  extras(-1e9);c.globalAlpha=1
 }
 function mesh(orbs){
  if(D.bent&&D.glue>=FADE){solid(orbs);return}
  const veil=D.bent?1-smooth(clamp(D.glue/FADE)):1,outside=!seated&&W.mode>=2,mini=false;
  const hues=key==='hills'?['#79dfef','#b6a2ff','#ffe2a8','#8d91fe']:['#6ac9c4','#b2aaf4','#ffe4ab','#53b6c4'];
  const groups=Array.from({length:32},()=>[]);
  const line=(row,color,opacity,mask=null,back=false)=>{
   opacity*=veil;
   let last=null;
   for(let i=0;i<row.length;i++){
    const p=row[i];if(!p||mask&&mask[i]){last=null;continue}
    const a=project(p);
    if(last&&(a[2]>.03||last[2]>.03)){
     let a0=opacity;
     if(outside&&key!=='hills'&&key!=='flat'){
      const d=dot(p,eye.Z);
      a0*=.76-.52*tanh(d*.83)
     }else{
      const d=gap(center.p,p);
      a0*=key==='hills'?clamp(1-(d/L)**3,.085,1):clamp(1-d/(key==='flat'?6:grand()?9.5:7.8),.105,1);
      if(back)a0*=.42;
      if((key==='rp'||key==='sphere'||key==='shell')&&dot(center.p,p)<0)a0*=.4;
     }
     const v=clamp(round(a0*8),0,7);
     if(v){const g=groups[color*8+v];if(g[g.length-1]!==last)g.push(null,last);g.push(a)}
    }
    last=a
   }
  };
  if(D.bent&&D.glue)solid(orbs);
  if(key==='hills')hillGrid(line);
  else if(key==='flat'){
   const u=round(center.p[0]/.4),v=round(center.p[1]/.4);
   for(let i=-18;i<=18;i++){
    line(Array.from({length:69},(_,k)=>spot(2*(u+i),2*v+k-34)),0,(u+i)%4?.4:.72);
    line(Array.from({length:69},(_,k)=>spot(2*u+k-34,2*(v+i))),1,(v+i)%4?.4:.76)
   }
  }else{
   for(let i=0;i<terrain.length;i++){
    const m=terrain[i];
    if(mini&&i%2)continue;
    if(outside&&grand()&&i%2)continue;
    const back=paired()&&m.b!==s.cars[0].q.b;
    if(back&&i%2&&!m.major)continue;
    line(mini?m.model:m.row,m.b?1-m.axis:m.axis,(m.major?.7:.39)*(mini?.71:1),m.mask,back)
   }
  }
  c.lineCap='butt';c.lineJoin='bevel';
  for(let i=0;i<groups.length;i++){
   const group=groups[i];if(!group.length)continue;
   c.beginPath();
   trace(group);const j=i%8;
   stroke(hues[floor(i/8)],(j>4?.63:.48)*(outside?.84:1),j*.101)
  }
  c.lineCap=c.lineJoin='round'
 }


 // ひだの面を、目から遠い順に一枚ずつ塗る。手前のひだが、奥の床と轍を隠す。
 function hillGrid(){
  const {along:g,U,V:v}=D.map;
  const du=.07/2**max(0,floor(log(cosh(v))/Math.LN2)),dv=.15,ix=round(U/du),iy=round((v-D.flow)/dv),cols=56,rows=38;
  const P=Array.from({length:2*cols+1},(_,i)=>{const u=(ix+i-cols)*du;return Array.from({length:rows+1},(_,j)=>g(u,(iy+j-rows/2)*dv+D.flow))});
  const order=Array.from({length:2*cols},(_,i)=>({i,z:seated?abs(i+.5-cols):gap(mul(V(P[i][rows/2],P[i+1][rows/2]),.5),eye.p)})).sort((a,b)=>b.z-a.z);
  const show=D.visibility;
  for(const {i} of order){
   const z=gap(P[i][rows/2],[0,0,0]),row=P[i],pair=P[i+1],a=row.map(project),b=pair.map(project),A=row[rows/2],B=pair[rows/2],steep=(B[2]-A[2])/max(1e-6,gap(A,B));
   D.ridge.push({u:(ix+i-cols)*du,row:a});
   // 目の近くの帯は薄くし、窓をふさがないようにする。
   const fog=clamp(1.12-z/(L*1.96),.12,1),lit=.5+.5*steep;
   c.beginPath();
   for(let k=0;k<rows;k++)if(min(a[k][2],b[k][2],a[k+1][2],b[k+1][2])>.049){c.moveTo(a[k][0],a[k][1]);c.lineTo(b[k][0],b[k][1]);c.lineTo(b[k+1][0],b[k+1][1]);c.lineTo(a[k+1][0],a[k+1][1]);c.closePath()}
   c.fillStyle='rgb('+round(10+52*lit*fog)+','+round(16+30*fog*(1-abs(steep)*.4))+','+round(38+66*fog)+')';c.globalAlpha=show*clamp(z*1.6,.3,.93);c.fill();c.globalAlpha=1;
   c.beginPath();for(let k=0;k<rows;k++)segment(a[k],a[k+1]);
   const id=ix+i-cols,major=id%4===0;stroke(steep>0?'#c3a7ff':'#74dbe6',major?1.15:.6,show*fog*(major?.85:.42));
   c.beginPath();for(let k=0;k<=rows;k++)segment(a[k],b[k]);
   stroke(steep>0?'#b59cf5':'#6fd3e0',.65,show*fog*.6);
   // 山の折り目は金色に光らせる。
   const C=P[i-1]?.[rows/2];
   if(C&&D.fold>.1&&A[2]>=C[2]&&A[2]>B[2]&&abs(A[2]-C[2])+abs(A[2]-B[2])<.12){c.beginPath();for(let k=0;k<rows;k++)segment(a[k],a[k+1]);stroke(gold,4.5,.2*show*fog*D.fold);stroke(gold,1.6,.95*show*fog*D.fold)}
   if(C&&D.fold>.1&&A[2]<=C[2]&&A[2]<B[2]&&abs(A[2]-C[2])+abs(A[2]-B[2])<.12){c.beginPath();for(let k=0;k<rows;k++)segment(a[k],a[k+1]);stroke('#58c8ff',4,.18*show*fog*D.fold);stroke('#8fe0ff',1.4,.8*show*fog*D.fold)}
  }
 }


 // 天体は地面の上に浮かぶ。面と轍を描いたあとに置き、轍は必ずその下をくぐる。
 // 目から天体への線が地面の下を通るときは、その深さに応じて、運転席では薄く透かし、外からは面の向こうに沈める。
 function clearView(p,b){
  const o=eye.p,flat=key==='flat',n=14;let low=1;
  const mid=x=>isBall()?[0,0,0]:tor(atan2(x[1],x[0]),0,0);
  for(let i=1;i<n;i++){
   const x=V(o,minus(p,o),i/n);let h;
   if(flat)h=x[2]+(x[2]<.05?sink([x[0],x[1],0],0):0);
   else{
    h=-9;
    for(let k=0;k<(paired()?2:1);k++){
     const m=mid(x),d=minus(x,m),l=norm(d),r=radius(k);let g=k?r-l:l-r;
     if(g<.05&&g>-1.4)g+=sink(V(m,d,r/l),k);h=max(h,g)
    }
    for(const m of D.mouths){const d=minus(x,m.A),z=dot(d,m.n);if(z<.2&&z>-m.span-.2)h=max(h,rim()-norm(V(d,m.n,-z)))}
   }
   low=min(low,h);if(low<-.16)return 0
  }
  return smooth(clamp((low+.16)/.14))
 }
 const faces=[];
 function body(a,k,kind,al){
  if(al<.02)return;
  glow(c,a[0],a[1],k*3.8,halo[kind],.32*al);
  if(k>24&&al>.99){orb(c,a[0],a[1],k,kind,.98,null);return}
  // 小さな天体は、描いておいた絵を使い回す。模様の動きは一秒に八回描き直す。
  let f=faces[kind];if(!f){const e=document.createElement('canvas');e.width=e.height=480;f=faces[kind]={e,g:e.getContext('2d'),at:-9}}
  if(abs(s.age-f.at)>.125){f.at=s.age;f.g.clearRect(0,0,480,480);orb(f.g,240,240,50,kind,.98,null)}
  const r=k*4.8;c.globalAlpha=al;c.drawImage(f.e,a[0]-r,a[1]-r,2*r,2*r);c.globalAlpha=1
 }
 // 近づきすぎた天体は、突然消さずに薄くする。
 const passing=(k,z)=>smooth(clamp((span*.42-k)/(span*.2)))*smooth(clamp((z-.05)/.2));
 function wells(f){
  if(key==='hills'){
   const {U,V:v,along:g}=D.map,list=[];
   // 星は山の折り目の上に浮かぶ。
   for(let i=round(U/(PI/2))-2;i<=round(U/(PI/2))+2;i++)for(const k of [0,1]){
    const j=(((i*2+k)%5)+5)%5,x=v+wrap(2.1*k+1.3*noise(i,k,8)+D.flow-v,4.2),u=i*PI/2+.2+.25*k;if(abs(x-v)>2)continue;
    list.push([g(u,x,.26),.075+.05*noise(i,k,4),j,0,u])
   }
   return list
  }
  if(isRing()||isBall())return D.stars;
  const i0=round(f.p[0]/CELL),j0=round(f.p[1]/CELL),list=[];
  for(let i=i0-2;i<=i0+2;i++)for(let j=j0-2;j<=j0+2;j++){const m=plainWell(i,j);if(m)list.push([[m.c[0],m.c[1],m.r+.14],m.r,m.k,0])}
  return list
 }
 function planets(f){
  const list=[];
  for(const [p,r,kind,b,u] of wells(f)){
   const a=project(p),k=eye.f*r*(D.bent&&!seated?shrink():1)/a[2];
   if(!inside(a,k*3)||k<1)continue;
   const al=passing(k,a[2]);if(al)list.push({a,k,kind,al,z:a[2],p,b,u})
  }
  return list.sort((x,y)=>y.z-x.z)
 }
 // 手前のひだに隠れる分だけ薄くする。
 function overFold(q){
  let top=1e9;
  for(const {u,row} of D.ridge){
   if(seated?abs(u-D.map.U)>abs(q.u-D.map.U)-.04||(u-D.map.U)*(q.u-D.map.U)<0:row[row.length>>1][2]>q.a[2])continue;
   for(let k=1;k<row.length;k++){const a=row[k-1],b=row[k];if(min(a[2],b[2])<.05||(a[0]-q.a[0])*(b[0]-q.a[0])>0)continue;top=min(top,mix(a[1],b[1],(q.a[0]-a[0])/(b[0]-a[0]||1)))}
  }
  return smooth(clamp((top-q.a[1]+q.k)/(1.4*q.k)))
 }
 function sky(list,back){
  for(const q of list){
   q.see??=key==='hills'?overFold(q):clearView(q.p,q.b);
   body(q.a,q.k,q.kind,q.al*(back?(1-q.see)*.3:seated&&key!=='hills'?mix(.62,1,q.see):q.see))
  }
 }
 function portals(){
  for(const m of D.inLink?[D.link]:D.mouths){
   const d=min(gap(center.p,m.A),gap(center.p,m.B)),back=!seated&&W.mode>=2;
   const col=inverted&&m.i===1?'#ff9977':amethyst;
   const a=project(m.A);
   if(!m.rings){
    m.rings=Array.from({length:(m.ends?16:28)+1},(_,i)=>Array.from({length:49},(_,j)=>ringAt(m,m.len*i/(m.ends?16:28),j*TAU/48)));
    m.ribs=Array.from({length:24},(_,j)=>Array.from({length:25},(_,i)=>ringAt(m,m.len*i/24,j*TAU/24+.42*sin(PI*i/24))))
   }
   if(seated&&d>8&&a[2]<0&&project(m.B)[2]<0)continue;
   if(!back&&inside(a)&&a[2]>1)glow(c,a[0],a[1],min(100,eye.f*rim()/a[2]),'133,86,202',.26);
   const last=m.rings.length-1,dim=back?.48:clamp(1.32-d*.09,.2,1),rows=[[],[],[],[],[]];
   const lay=(g,row)=>{g.push(null);for(const p of row)g.push(project(p))};
   m.rings.forEach((row,i)=>lay(rows[i===0||i===last?0:i%4?1:2],row));m.ribs.forEach((row,j)=>lay(rows[j%4?3:4],row));
   c.lineCap='butt';c.lineJoin='bevel';
   [[gold,1.2,.92*dim],[col,.56,.46*dim],[col,.56,.92*dim],[col,.44,back?.26:.58],[aqua,.73,back?.26:.58]].forEach((k,i)=>{c.beginPath();trace(rows[i]);stroke(...k)});
   c.lineCap=c.lineJoin='round';
   for(let j=0;j<24;j+=4){
    const x=(D.clock*.48+j/24)%1,a=project(ringAt(m,x*m.len,j*TAU/24+.42*sin(PI*x)));
    if(inside(a))paintStar(a[0],a[1],back?.5:1.18,gold,.92)
   }
  }
 }
 const stone=(f,j)=>f.tires[j];
// 画面に写した左右の接地点の列に、車ごとの模様を置く。点は [x,y,奥行き,u,v]。u・v・奥行きは位置の一次式なので、間は直線で補う。
 const unitAt=(a,b)=>hypot(a[3]-b[3],a[4]-b[4],eye.f*(a[2]-b[2]))/2/max(.05,(a[2]+b[2])/2),detailAt=(a,b)=>max(a[2],b[2])<.03?0:smooth(clamp((unitAt(a,b)*TREAD-1)/1.3));
 // 同じ色・濃さ・太さの部品は一つの線にまとめて、描く回数を減らす。
 function treadCell(run,kind,j,n,m,power,pool){
  const from=n*RUNG,first=run[0].d,last=run[run.length-1].d,wide=spread(),bold=bolder(),shade=round(clamp(power)*8);
  if(!shade)return;
  cellOf(kind,j,n).forEach((q,part)=>{
   const pts=[],size=run[m].size,skip=q.pts.length>20?size<16?3:size<32?2:1:1,lw=q.width?round(4*Math.log2(max(.6,bold*q.width*size))):0;
   let key=m;
   for(let i=0;i<q.pts.length;i++){
    if(i%skip&&i<q.pts.length-1)continue;
    const [u,v]=q.pts[i];let d=from+u*w;if(d<first||d>last){if(q.width){pts.push(null);continue}d=clamp(d,first,last)}
    while(key<run.length-1&&run[key].d<d)key++;while(key>1&&run[key-1].d>d)key--;
    const a=run[key-1],b=run[key],t=clamp((d-a.d)/max(1e-8,b.d-a.d)),y=(j?-1:1)+v*wide,l=(1+y)/2,r=(1-y)/2,A=a.a,B=a.b,C=b.a,E=b.b,s=1-t;
    const z=s*(l*A[2]+r*B[2])+t*(l*C[2]+r*E[2]);
    if(z<.03){if(!q.width)return;pts.push(null);continue}
    pts.push([300+(s*(l*A[3]+r*B[3])+t*(l*C[3]+r*E[3]))/z,222+(s*(l*A[4]+r*B[4])+t*(l*C[4]+r*E[4]))/z])
   }
   const id=part*1e6+(n%kind.n+kind.n)%kind.n*1e5+j*5e4+shade*1e3+lw+500;
   let bin=pool.get(id);if(!bin)pool.set(id,bin={q,part,op:shade/8*q.a,lw:2**(lw/4),lines:[]});
   bin.lines.push(pts)
  })
 }
 function pour(pool){
  for(const {q,op,lw,lines} of [...pool.values()].sort((a,b)=>a.part-b.part)){
   c.beginPath();
   for(const pts of lines){let on=false;for(const p of pts){if(!p){on=false;continue}on?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]);on=true}if(!q.width)c.closePath()}
   c.globalAlpha=op;if(q.width){c.strokeStyle=q.c;c.lineWidth=lw;c.stroke()}else{c.fillStyle=q.c;c.fill()}
  }
  c.globalAlpha=1
 }
 // 模様の届く区間を、横木一つ分ずつ use に渡す。
 function eachCell(run,use){
  let m=1;
  for(let n=floor(run[0].d/RUNG);n*RUNG<run[run.length-1].d;n++){
   while(m<run.length-1&&run[m].d<(n+.5)*RUNG)m++;
   const {a,b,k}=run[m];if(k<=0)continue;
   if(max(a[0],b[0])<lo-40||min(a[0],b[0])>hi+40||max(a[1],b[1])<-40||min(a[2],b[2])>.03&&min(a[1],b[1])>490)continue;
   use(n,m,k)
  }
 }
 const knot=(d,a,b)=>({d,a,b,k:detailAt(a,b),size:unitAt(a,b)});
 function rails(row,opts={}){
  if(row.length<2)return;
  const {future,mirror,other,far,soft}=opts,turn=mirror?twinPoint:x=>x,kind=tread(),plain=future||other;
  let power=other?.56:future?.4:soft?.56:far?.96:.95;
  const width=(far?1.15:seated?1.4:1.36)*(other?.64:1);
  // 線は模様の細かさで四段に分ける。模様がはっきり見える所では、線を消す。
  const draw=[0,1].map(()=>[[],[],[],[]]),bars=[[],[],[],[]],runs=[];
  let prev,prevF,horizon=1e9,run=null;
  for(let i=0;i<row.length;i++){
   const f=row[i];
   if(!future&&!far&&seated&&gap(turn(f.p),center.p)>(key==='hills'?L*1.11:isBall()&&!grand()?2.9:4.9)){prev=run=null;continue}
   const contact=j=>{let p=f.tires[j];if(!future&&seated&&quotient())p=V(p,minus(p,f.p),.24);return turn(p)};
   const ps=[project(contact(0)),project(contact(1))],q=plain?null:knot(f.d,ps[0],ps[1]);
   if(future&&key==='hills'&&seated&&!D.inLink){const y=ps[0][1]+ps[1][1];if(i>3&&(ps[0][2]<.05||y>horizon+3)){prev=null;continue}horizon=min(horizon,y)}
   if(prev&&!(f.pipe!==prevF.pipe&&gap(f.p,prevF.p)>.14)){
    const level=plain?0:round(3*q.k);
    if(level<3)for(let j=0;j<2;j++)draw[j][level].push(prev[j],ps[j]);
    if(!plain&&f.d>prevF.d){if(!run)runs.push(run=[knot(prevF.d,prev[0],prev[1])]);run.push(q)}else run=null;
    if(!other&&floor(f.d/RUNG)!==floor(prevF.d/RUNG)){
     const u=(floor(f.d/RUNG)*RUNG-prevF.d)/max(1e-8,f.d-prevF.d);
     bars[(f.free?1:0)+(floor(f.d/RUNG)%4?2:0)].push(...[0,1].map(j=>project(turn(V(prevF.tires[j],minus(f.tires[j],prevF.tires[j]),u)))))
    }
   }else run=null;
   prev=ps;prevF=f
  }
  const batch=(pts,col,lw,op)=>{
   if(!pts.length)return;c.beginPath();
   for(let k=0;k<pts.length;k+=2)segment(pts[k],pts[k+1]);
   stroke(col,lw,op)
  };
  // 模様の下に敷く、淡い帯。
  for(const run of runs)for(let j=0;j<2;j++){
   c.fillStyle=kind.base[j];c.globalAlpha=power*.2;let L=[],R=[];
   const lay=()=>{if(L.length>1){c.beginPath();for(const p of L)c.lineTo(p[0],p[1]);for(const p of R.reverse())c.lineTo(p[0],p[1]);c.fill()}L=[];R=[]};
   for(const {a,b,k} of run){
    if(k<.15||min(a[2],b[2])<.04){lay();continue}
    for(const [list,v] of [[L,TREAD],[R,-TREAD]]){const y=(j?-1:1)+v*spread(),l=(1+y)/2,r=(1-y)/2,z=l*a[2]+r*b[2];list.push([300+(l*a[3]+r*b[3])/z,222+(l*a[4]+r*b[4])/z])}
   }
   lay()
  }
  const thin=minor(1);for(let j=0;j<2;j++)batch(bars[j+2],j?gold:'#dbeae5',width*(future?.73:.54),power*(future?1:.76)*thin);
  for(let j=0;j<2;j++){
   const col=other?'#d6c8ff':kind.base[j];
   for(let k=0;k<3;k++){const op=power*(1-k/3);if(!future)batch(draw[j][k],col,width*3.1,op*.17);batch(draw[j][k],col,width,op)}
   batch(bars[j],j?gold:'#dbeae5',width*(future?.73:.54),power*(future?1:.76))
  }
  const pool=new Map();for(const run of runs)eachCell(run,(n,m,k)=>{for(let j=0;j<2;j++)treadCell(run,kind,j,n,m,k*power,pool)});
  pour(pool)
 }
 function gate(f,mirror,bright){
  const v=mirror?twinPoint:t=>t;
  const pts=[0,1].map(j=>v(f.tires[j]));
  if(seated&&gap(v(f.p),center.p)>2.7)return;
  const a=project(pts[0]),b=project(pts[1]);
  if(!inside(a,34)&&!inside(b,34))return;
  const r=clamp(eye.f*.027/a[2],1.4,8);
  c.beginPath();segment(a,b);stroke(gold,1.1,.9);
  for(let i=0;i<2;i++){
   const p=i?b:a;if(!inside(p))continue;
   glow(c,p[0],p[1],r*5, i?'255,117,63':'94,255,230',.6);
   paintStar(p[0],p[1],r,i?ember:aqua);paintStar(p[0],p[1],r*.52,'#fffbed');
   if(!i) {const x=project(v(V(f.tires[0],f.side,.055)));if(inside(x))paintStar(x[0],x[1],r*.68,aqua)}
  }
 }
 function arch(f){
  if(seated&&(gap(f.p,center.p)>5||project(f.p)[2]<.1))return;
  const at=(x,y)=>V(V(f.p,f.side,-x),f.N,y),W0=.4,H0=.62;
  const top=samples(22,t=>at(-W0*cos(PI*t),H0+.2*sin(PI*t)));
  for(const [x,col] of [[-W0,aqua],[W0,ember]]){stroke3([at(x,0),at(x,H0)],col,seated?5:2.4,.25);stroke3([at(x,0),at(x,H0)],col,seated?2.2:1.3,1)}
  stroke3(top,gold,seated?5:2,.2);stroke3(top,gold,seated?1.8:1.1,1);
  const o=project(at(0,H0-.02)),x=project(at(.1,H0-.02)),y=project(at(0,H0-.12));
  if(min(o[2],x[2],y[2])<.12||!inside(o,80)||hypot(x[0]-o[0],x[1]-o[1])<1.4)return;
  if($('screen').hasAttribute('data-lesson')&&o[1]<222)return;
  c.save();c.transform((x[0]-o[0])/10,(x[1]-o[1])/10,(y[0]-o[0])/10,(y[1]-o[1])/10,o[0],o[1]);
  c.font='600 25px "Hiragino Mincho ProN","Yu Mincho",serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffe7ad';c.shadowColor='#ffb950';c.shadowBlur=9;c.lineWidth=4;c.strokeStyle='#081522';c.strokeText('出発',0,0);c.fillText('出発',0,0);c.restore()
 }
 // 閉じた弦は面を離れて漂い、端のある弦は面に付いたまま揺れる。膜宇宙と同じ色と動き。
 // 端のある弦の足もと。面に付いたまま動かないので、一度だけ求める。
 function hair(b,i){
  const set=D.hair??=[[],[]];
  return set[b][i]??=(()=>{const u=TAU*noise(i,1,b+20),v=isBall()?asin(2*noise(i,4,b+20)-1):TAU*noise(i,4,b+20),r=radius(b);return {u,v,x:isBall()?mul(ball(u,v),r):tor(u,v,r)}})()
 }
 function strings(){
  const t=D.clock,near=seated?4.6-1.7*D.glue:grand()?16:9,small=!seated&&W.mode>=2||D.bent&&D.glue>.5,ghosts=quotient()&&(seated||D.glue<1)?[1,-1]:[1],flat=key==='flat',hills=key==='hills';
  const put=hills?(u,v,o)=>D.map.along(u,v,o/L):null,here=center.p;
  const draw=(pts,col,k)=>{const m=project(pts[pts.length>>1]);if(!inside(m,60)||m[2]<.12)return;const fade=small&&!seated?.75:clamp((near-gap(pts[0],D.bent?here:eye.p))/1.6);if(fade<=0)return;
   const lw=clamp(k*eye.f/m[2],.7,3.4);c.beginPath();trace(pts.map(project));stroke(col,lw*3.6,.16*fade);stroke(col,lw,.95*fade)};
  const open=(x,e1,e2,b,i)=>{
   const y=noise(i,2,1),z=noise(i,7,2),e=noise(i,11,3),a=TAU*z+.5*sin(t*.4+5*y),span=.075+.06*y+.016*sin(t*1.7+8*e),tall=.08+.075*e,n=14;
   const du=.13*sin(t*.31+9*z),dv=.13*cos(t*.27+7*y);
   const pts=[];
   for(let k=0;k<=n;k++){
    const q=k/n,H=max(0,sin(PI*q)*(tall+.022*sin(t*3.1+6*z))+.034*sin(2*PI*q)*sin(t*5+9*y)+.022*sin(3*PI*q)*sin(t*7.3+4*e))+.006,l=(2*q-1)*span,w0=.036*sin(PI*q)*sin(t*2.3+7*e)+.026*sin(2*PI*q)*sin(t*4.1+5*z);
    const s1=du+l*cos(a)-w0*sin(a),s2=dv+l*sin(a)+w0*cos(a);
    if(hills)pts.push(put(x[0]+s1/L/cosh(x[1]),x[1]+s2/L,H));
    else{const p=raise(V(V(x,e1,s1),e2,s2),b),n0=flat?Z3:mul(isBall()?unit(p):unit(minus(p,tor(atan2(p[1],p[0]),0,0))),b?-1:1);pts.push(V(p,n0,H))}
   }
   return pts
  };
  const ring=(o,A,B,N,r,i)=>samples(26,q=>{const a=TAU*q,R=r*(1+.2*sin(2*a+t*6+i)+.12*sin(3*a-t*9));return V(V(V(o,A,R*cos(a)),B,R*sin(a)),N,.25*r*sin(4*a+t*8))});
  if(flat||hills){
   const [U0,V0]=hills?[D.map.U,D.map.V-D.flow]:here,C=hills?.3:.9,I=round(U0/C),J=round(V0/C),n=hills?7:seated?5:6;
   for(let i=I-n;i<=I+n;i++)for(let j=J-(hills?5:n);j<=J+(hills?5:n);j++){
    if(noise(i,j,0)<.42)continue;
    const x=[(i+.7*(noise(j,i,4)-.5))*C,(j+.7*(noise(i,j,6)-.5))*C+(hills?D.flow:0),0];
    draw(open(x,X3,Y3,0,i*37+j),'#ff9acb',.0045)
   }
   for(let i=0;i<8;i++){
    const w=hills?3.4:9,wv=hills?1.8:9,x=U0+wrap(w*noise(i,1,9)+(hills?.05:.16)*t*cos(i*2.4)-U0,w),y=V0+wrap(wv*noise(i,2,9)+(hills?.03:.16)*t*sin(i*2.4)-V0,wv)+(hills?D.flow:0);
    if(hills){const o=.5+.35*noise(i,3,9),d=.09;draw(samples(26,q=>{const a=TAU*q,R=d*(1+.2*sin(2*a+t*6+i)+.12*sin(3*a-t*9));return put(x+R*cos(a)/cosh(y),y+R*sin(a)*.4,o+R*2*sin(a))}),'#ffce80',.007)}
    else{const a=i*1.7+t*.3;draw(ring([x,y,.55+.5*noise(i,3,9)],[cos(a),sin(a),0],[-.5*sin(a),.5*cos(a),.86],unit([.86*sin(a),-.86*cos(a),.5]),.17,i),'#ffce80',.007)}
   }
   return
  }
  const layers=paired()?[0,1]:[0];
  for(const b of layers)for(let i=0;i<(paired()?60:isBall()?64:110)*(grand()&&seated?3:1);i+=D.bent&&!seated&&D.glue===1?2:1){
   const {u,v,x}=hair(b,i);
   for(const g of ghosts){
    const o=mul(x,g);if((seated||!small)&&gap(o,here)>near||small&&i%2)continue;
    if(D.mouths.some(m=>gap(b?m.B:m.A,o)<rim()+.2))continue;
    const pts=open(x,[-sin(u),cos(u),0],[-cos(u)*sin(v),-sin(u)*sin(v),cos(v)],b,i);draw(g<0?pts.map(twinPoint):pts,'#ff9acb',.0045)
   }
  }
  for(let i=0;i<(isBall()?14:24)*(grand()&&seated?2:1);i++){
   const u=TAU*noise(i,1,30)+.05*t*(i%2?1:-1),v=isBall()?asin(1.7*noise(i,2,30)-.85)+.2*sin(.1*t+i):TAU*noise(i,2,30)+.07*t,r=paired()?(radius(0)+radius(1))/2:radius(0)+.45+.5*noise(i,3,30),o=isBall()?mul(ball(u,v),r):tor(u,v,r);
   for(const g of ghosts){
    const O=mul(o,g);if((seated||!small)&&gap(O,here)>near||small&&i%(seated?4:2))continue;
    const A=ball(u+i+t*.2,.4*i),B=unit(cross(A,ball(i*2.1,.7))),pts=ring(o,A,B,cross(A,B),.17,i);draw(g<0?pts.map(twinPoint):pts,'#ffce80',.007)
   }
  }
 }
 function drawCar(f,other=false,own=!other){
  const a=project(f.p);if(!inside(a,42))return;
  const g=eye.f*w*(D.bent?seated?f.grow/D.seatGrow:shrink()*1.7:grand()&&!seated&&W.mode>=2?1.6:1)/a[2];if(g>120)return;
  glow(c,a[0],a[1],max(7,g*3.5),other?'188,168,255':'123,243,221',.42);
  racer({p:a,T:facing(f.T),L:facing(f.side),N:facing(f.N),g,feet:f.tires.map(project),dist:own?[s.l,s.r]:[s.dist,s.dist],link:other||speeds[0]===speeds[1],pen:c,team:other?nocturne[1]:null});
  if(g<4)paintStar(a[0],a[1],1.4,other?amethyst:gold);
  if(!seated&&W.mode>=2&&own&&g<6){
   c.save();c.beginPath();c.arc(a[0],a[1],max(6,g*2.3),0,TAU);c.strokeStyle='#fff3c5';c.lineWidth=1.15;c.stroke();c.restore()
  }
 }
 function render(){
  if(seated){fit();if(!ready)seatCamera(0);ready=false}
  span=seated?seat.wide:fieldWidth;lo=300-span/2;hi=300+span/2;
  const all=!seated&&W.mode>=2;
  D.inLink=!!s.cars[0].q.pipe?.ends;if(!seated)morph();D.bent=curved();
  if(key==='hills'&&!seated&&!D.inLink)D.map=mountain(s.cars[0].q);
  const conv=f=>D.inLink?f:key==='hills'?hillPoint(f,D.map):f,stand=f=>D.bent&&!D.inLink?bendFrame(f):f;
  if(key==='hills')D.upward=[sin(D.lean),0,cos(D.lean)];
  center=seated?D.bent?s.cars[0].now:ride.f:stand(conv(s.cars[0].now));
  eye=seated?W.seat:observe(center);
  if(seated&&center.sign<0)eye={...eye,R:mul(eye.R,-1)};
  D.eye2=max(1e-9,dot(eye.p,eye.p));D.boost=1/sqrt(max(.01,1-D.eye2/L/L));
  W.view=eye;c=seated?gx:paper();
  if(seated){
   const k=glass.height/444;c.setTransform(k,0,0,k,k*(span-600)/2,0)
  }
  c.save();c.lineJoin=c.lineCap='round';c.globalAlpha=1;
  skyLayer();if(!seated)c.translate(0,all?-(span<500?31:36):span<500?-29:-20);
  const orbs=D.inLink?[]:planets(center),folded=D.bent&&D.glue>0;
  if(!D.inLink){if(!folded&&!seated&&key!=='hills')sky(orbs,true);D.ridge=[];mesh(folded?orbs:null);if(D.bent&&!seated)threads();strings();
   if(D.sign&&!D.link){arch(D.sign);if(quotient()&&D.glue<1)arch(twinFrame(D.sign))}
   drawLink()}portals();
  for(let j=s.cars.length-1;j>=0;j--){
   const car=s.cars[j],nearLap=D.lap&&!j&&circ();
   let row=car.tail.concat(car.now);
   if(D.link||D.inLink){let j=row.length-1;while(j>0&&!!row[j-1].pipe?.ends===D.inLink)j--;row=row.slice(j)}
   if(nearLap)row=row.filter(f=>f.d>=s.dist-D.lap.len-.025);
   if(key==='hills'&&!D.inLink)row=row.filter(f=>abs(f.p[0]-D.map.U)<3&&abs(f.p[1]-D.map.V)<2.7);
   row=row.map(conv);
   const showGhost=quotient()&&D.glue<1&&!D.inLink,drawn=D.bent&&D.glue>.3;
   if(showGhost&&!drawn)rails(row,{mirror:true,other:!!j,soft:false});
   if(!drawn)rails(row,{other:!!j,far:all});
   if(showGhost&&!seated)drawCar(stand(twinFrame(car.now)),true,!j);
   if(!j&&circ()&&key!=='torus'&&!D.link&&(car.run>.3||car.returns)){
    const tag=conv(isBall()?car.home:D.origin);
    gate(tag,false,car.flash);if(showGhost)gate(tag,true,car.flash)
   }
   if(j&&(key!=='hills'||sep(car.q,s.cars[0].q)<6))drawCar(stand(conv(car.now)),true)
  }
  if(seated&&!(D.bent&&D.glue>.3))rails(ride.ahead,{future:true});
  if(!folded)sky(orbs);
  if(seated){
   dustLayer(center);
   onboardCar(c,ride);seatGlints(c,ride);
   const shade=c.createLinearGradient(0,372,0,444);shade.addColorStop(0,'rgba(9,24,30,0)');shade.addColorStop(1,'rgba(9,24,30,.72)');c.globalAlpha=1;c.fillStyle=shade;c.fillRect(lo,372,span,72);
   cab.dataset.drawn=(+cab.dataset.drawn||0)+1
  }else{
   drawCar(center);
   if(W.mode<2&&!D.bent){const f=center;glintDraw(c,(x,y,h)=>project(V(V(V(f.p,f.T,x*w),f.side,y*w),f.N,h*w)),q=>eye.f*w/max(q[2],.03))}
  }
  c.restore();prepare();status()
 }


 const experiment=document.createElement('button');
 experiment.id='experiment';experiment.type='button';$('screen').append(experiment);
 function compare(){
  if(key==='klein'){alternate=!alternate;duet=false}
  else duet=!duet;
  restart();
  if(duet)arrive(key==='sphere'?'別々の方角へ。次に会うのはどこ？':key==='hills'?'ひだを伸ばすと、二台の間隔は？':'二台の道を見比べよう')
 }
 experiment.onclick=compare;
 const hub=document.createElement('button'),dialog=document.createElement('dialog');
 hub.id='worldButton';hub.type='button';hub.setAttribute('aria-haspopup','dialog');hub.setAttribute('aria-label','宇宙を選ぶ');hub.onclick=worlds;
 $('screen').append(hub);dialog.id='atlantic';dialog.setAttribute('aria-labelledby','atTitle');document.body.append(dialog);
 const dive=document.createElement('button');dive.id='dive';dive.type='button';$('screen').append(dive);
 // 運転席ではその面の上を走り、外からは形を折りたたむ。外で選んだ形は、運転席に戻っても引き継ぐ。
 const glued=()=>seated?D.within:W.mode>=4;
 dive.onclick=()=>{
  const on=!glued();D.within=on;D.tick=0;
  if(!seated)$('views').children[on?2:1].click();
  dirty=true;diveLabel()
 };
 function diveLabel(){
  dive.hidden=!quotient();if(!quotient()||!D)return;
  const on=glued(),rp=key==='rp',text=on?(rp?'ほどいて、球へ戻る':'ほどいて、輪へ戻る'):(rp?'貼り合わせて、ボーイ曲面へ':'貼り合わせて、クラインの壺へ');
  if(dive.textContent!==text)dive.textContent=text;
  dive.toggleAttribute('data-glued',on)
 }
 let resuming=false,lastFocus,animation=0;
 const modal=()=>dialog.open;
 function close(resume=true){
  if(!dialog.open)return;
  cancelAnimationFrame(animation);shelve();dialog.close();
  if(resume){play=resuming;lastFocus?.focus({preventScroll:true});dirty=true}
  prev=0
 }
 dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
 dialog.onclick=e=>{if(e.target===dialog)close()};
 function show(title,mode,html){
  if(!dialog.open){resuming=play;lastFocus=document.activeElement;letGo();play=false}
  cancelAnimationFrame(animation);
  shelve();dialog.className=mode;
  dialog.innerHTML='<div class="room"><header><h2 id="atTitle">'+title+'</h2><button type="button" id="atClose" aria-label="閉じる">×</button></header>'+html+'</div>';
  $('atClose').onclick=()=>close();if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0
 }
 // 二重球面・二重トーラスの標準配置だけを各一組保持する。
 // 筒を追加するときは makeLines で格子を作り直し、保存した初期地形を変更しない。
 const pairedTerrain=new Map();
 // 未着・非対応・破損時も同じ計算で直ちに出発できるようにする。
 const pendingTerrain=new Map();
 requestAnimationFrame(()=>import('./terrain.js').then(m=>m.preload(pendingTerrain,pairedTerrain)).catch(()=>{}));
 function initialTerrain(){
  if(pairedTerrain.has(key))return pairedTerrain.get(key);
  const unpack=pendingTerrain.get(key);
  if(!unpack)return;
  pendingTerrain.delete(key);
  try{
   const data=unpack();
   pairedTerrain.set(key,data);
   return data
  }catch{return}
 }
 function start(){
  big=girth();W.mode=quotient()?4:paired()?2:0;W.view=null;announce('');
  D={ww:0,hh:0,clock:0,mouths:[],wells:[],flow:0,lean:0,glue:0,outer:0,inner:0,within:false,sat:true,bent:false,fold:1,goal:1,crossed:0,lap:null,diverted:false,origin:null,stars:[]};
  s.spin=s.fling=null;s.orbit=s.pitch=s.from=s.dist=s.l=s.r=0;s.double=s.atEdge=s.zoomed=false;s.zoom=0;layoutDirty=true;
  delete land.dataset.travel;setupGates();
  const standard=paired()&&neckCount===2&&!inverted&&!duet&&!alternate;
  const saved=standard&&initialTerrain();
  if(saved)D.wells=saved.wells;
  else setWells();
  s.cars=[car(0)];if(duet)s.cars.push(car(1));D.origin=s.cars[0].now;
  D.sign=null;if(circ()){const q=create(0);q.probe=true;if(key==='torus'&&!D.diverted)q.h=duet?0:q.h;D.sign=sample(stride(q,1.05),1.05)}
  for(const m of D.wells){
   const f=raise(m.c,m.b),n=mul(isBall()?unit(m.c):unit(minus(m.c,tor(atan2(m.c[1],m.c[0]),0,0))),m.b?-1:1);
   D.stars.push([V(f,n,m.A+m.r+.14),m.r,m.k,m.b])
  }
  terrain=saved?saved.lines:makeLines();
  if(standard&&!saved)pairedTerrain.set(key,{wells:D.wells,lines:terrain});
  locked=false;play=!reduce;ready=false;seat.cam=null;seat.yaw=seat.pitch=0;dirty=true;
  $('warp').hidden=true;$('passed').removeAttribute('data-on');
  $('cosmo').hidden=false;$('cosmo').innerHTML=notesOf();figures();
  land.setAttribute('aria-label',info()[1]+'。ドラッグして視点を回す');
  $('views').children[1].textContent=quotient()?'ほどいた形':'遠くから';
  $('toBrane').onclick=action;diveLabel()
 }
 const activeLabel=()=>D.autoBand?'見本 '+min(99,floor(100*s.cars[0].run/circ()))+'%':D.link?'口を閉じる':key==='hills'?(D.goal?'ひだを伸ばす':'ひだを寄せる'):paired()?'口を結ぶ':key==='flat'?(duet?'一台に戻す':'二台で出発'):D.lap?'轍を見る':D.diverted||key==='torus'&&!duet?'道と見本':'轍を見る';
 const compareWorld=()=>['sphere','flat','hills'].includes(key);
 function status(){
  experimentLabel();diveLabel();
  const car=s.cars[0],q=car.q,even=speeds[0]===speeds[1]&&helm.v>1;
  $('straight').toggleAttribute('data-on',even&&play);
  set('straight',even?'左右同速 · 直進':helm.v>1?(speeds[0]>speeds[1]?'右へ旋回':'左へ旋回'):'停車中');
  let at='';
  if(D.link)at=D.inLink?'筒の中':'ワームホール';
  else if(paired())at=q.pipe?'筒の中':(q.b?'内側':'外側')+(key==='shell'&&inverted?' ・ 反転':'');
  else if(duet&&compareWorld()){
   const meters=s.dist*100;
   at='間隔 '+round(separationMeters(key,meters))+' m';
   land.dataset.travel=meters.toFixed(3)
  }
  else if(car.returns)at=car.returns+' 周';
  else if(key==='hills')at=D.goal?'深いひだ':'ひだを伸ばした形';
  else if(!D.diverted&&circ())at='一周 '+round(circ()*100)+' m';
  if(key==='klein'&&!D.lap&&!D.link)at=duet?'二台で別の道へ':alternate?'管を一周':'穴の縁を一周';
  if(key==='torus'&&!D.lap&&!D.link)at='輪の内と外';
  if(!D.inLink&&!seated&&W.mode>=2&&quotient())at=W.mode===4?(key==='rp'?'球の反対側と重ねた形':'クラインの壺'):'金の線で結ぶ二点は、ここでは同じ場所';
  if(D.lap&&(!duet||!compareWorld()))at=(D.lap.flip?'左右が逆':'左右は同じ')+' · '+car.returns+'周';
  if(paired()&&!q.pipe)at+=' · 筒'+D.mouths.length+'本';
  set('place',at);
  if(s.age-s.saidAt>(D.lap?5:3.4)||paired()&&q.pipe&&s.age-s.saidAt>.4)$('passed').removeAttribute('data-on');
  if(play)D.sampleReady=false;
  if(D.sampleReady){
   $('passed').removeAttribute('data-on');
   set('straight','見本を一周 · '+round(circ()*100)+' m');
   set('place','「轍を見る」で、この一周を帯に。')
  }
  root.toggleAttribute('data-rest',!play&&!D.sampleReady&&!D.autoBand&&!circ());
  if($('toBrane').disabled!==!!D.autoBand)$('toBrane').disabled=!!D.autoBand;
  set('toBrane',activeLabel());select('views',W.mode/2);
  land.dataset.place=key;land.dataset.crossed=D.crossed;land.dataset.laps=car.returns;
  land.dataset.layer=q.pipe?'pipe':q.b;land.dataset.side=q.sign;
  if(D.lap)$('toBrane').dataset.returned='';else delete $('toBrane').dataset.returned
 }
 function action(){
  if(D.autoBand)return;
  if(D.link){
   if(D.inLink){arrive('外に出ると、口を閉じられます');return}
   D.link=null;const c=s.cars[0];c.home=D.origin=c.now;c.run=0;c.returns=0;c.tail=[c.now];s.from=s.dist;dirty=true;arrive('口を閉じて、ここから測り直す');return
  }
  if(key==='hills'){
   D.goal=1-D.goal;if(reduce||!play)D.fold=D.goal;dirty=true
  }else if(paired())connections();
  else if(key==='flat'){compare()}
  else bandRoom()
 }
 function experimentLabel(){
  experiment.hidden=!['hills','sphere','torus','rp','klein'].includes(key)||!!D?.link;
  if(!experiment.hidden)set('experiment',key==='klein'?(alternate?'穴の縁を走る':'管を回る'):duet?'一台に戻す':'二台で出発')
 }
 function ui(){
  experimentLabel();
  root.toggleAttribute('data-surface',active());$('cosmo').hidden=false;
  hub.innerHTML='<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="11"/><ellipse cx="18" cy="18" rx="17" ry="5" transform="rotate(-35 18 18)"/><path d="M18 7c-8 3-8 19 0 22m0-22c8 3 8 19 0 22"/><circle cx="31.5" cy="8" r="2.1" fill="#ffe0a3"/></svg><span>'+info()[1]+'</span><i></i>';
  hub.setAttribute('aria-label','宇宙を選ぶ　'+info()[1]);
  if(!active()){delete $('toBrane').dataset.returned;delete land.dataset.travel;$('cosmo').replaceChildren();cosmoNotes(true)}
  $('seatBtn').hidden=false;diveLabel();
  const third=$('views')?.children[2];if(third)third.hidden=!quotient()
 }
 function url(place){
  const to=catalog.find(a=>'sky'+a[0]===place||(!launched&&!place&&a[0]===new URLSearchParams(location.search).get('world')))?.[0]||(place==='form'?key:!place?'sphere':'branes');
  if(to===key)return false;
  key=to;duet=to==='klein';inverted=false;neckCount=2;alternate=false;return true
 }
 function restart(home=false){
  close(false);seat.drag=null;ready=false;seat.cam=null;
  if(home){seated=true;furnish()}
  W.mode=0;W.view=null;W.cam=null;
  if(key==='branes'){s.spin=s.fling=null,s.orbit=s.pitch=0;$('passed').removeAttribute('data-on')}
  begin(5);prev=0;window.scrollTo(0,0);
  if(!reduce&&glass.animate)glass.animate([{opacity:.78},{opacity:1}],{duration:285});
  hub.blur();$('toBrane').blur();
 }
 function change(id){
  if(id===key){close();return}
  key=id;duet=id==='klein';alternate=false;neckCount=2;inverted=false;restart(true)
 }
 function button(id,title,selected=false){return '<button class="chip" type="button" data-do="'+id+'" '+(selected?'aria-pressed="true"':'')+'>'+title+'</button>'}
 // 下の金色のボタンでできることは、ここには置かない。
 function help(){
  let row='';
  if(!paired()&&key!=='flat')row+=button('pair',duet?'一台で出発':'二台で出発',duet);
  if(key==='klein')row+=button('route',alternate?'穴の縁から出発':'管を回って出発');
  if(!paired()&&!D.link)row+=button('bridge','弦を飛ばす');
  show(info()[1],'reading','<p class="atLead">'+(duet&&compareWorld()?'星のくぼみを除き、三つの宇宙で同じ角度から出発。二台の間を地面に沿って測ります。':watchFor[key])+'</p><p>足元のはしごは、横木が 15 m ごとに一本。<b>左右の間隔がそろっていれば、車はまっすぐ進んでいます。</b></p>'+
   (row?'<div class="buttons">'+row+'</div>':'')+(!paired()&&!D.link?'<p id="linkNote">弦を飛ばすと、行く手に光の輪が開きます。くぐると、離れた場所へ抜けます。</p>':'')+
   '<div id="atNotes"></div>');$('atNotes').append(guide,$('cosmo'));
  const head=document.createElement('div'),h2=$('atTitle');h2.before(head);head.append($('sheet').querySelector('.name').cloneNode(true),h2);
  const box=dialog.querySelector('.buttons');if(!box)return;
  box.onclick=e=>{
   const a=e.target.dataset.do;if(!a)return;
   if(a==='bridge'){bridge();return}
   if(a==='pair')duet=!duet;
   if(a==='route'){duet=false;alternate=!alternate}
   restart()
  }
 }
 // 口を開けられる場所のうち、道の先に近いもの。なければ、押す前に知らせる。
 function clearing(){
  const q=s.cars[0].q,f=s.cars[0].now;if(q.pipe||D.mouths.length>=7)return null;
  let best=null;
  const weigh=(u,v,cost,where)=>{
   const A=tor(u,v,radius(0)),B=tor(u,v,radius(1)),here=q.b?B:A,far=gap(here,f.p);
   if(far<GATE+1||D.mouths.some(m=>gap(A,m.A)<2*GATE+.1||gap(B,m.B)<2*GATE*.9))return;
   if(cost===undefined){const d=minus(here,f.p),x=dot(d,f.T),y=dot(d,f.side);where=x>abs(y)?'前方':x<-abs(y)?'後ろ':y>0?'左手':'右手';cost=20+far+(where==='前方'?0:where==='後ろ'?9:4)}
   if(!best||cost<best.cost)best={u,v,cost,where}
  };
  const p={...q,probe:true};for(let i=0;i<300&&!p.pipe;i++){step(p,.045,0);if(!p.pipe&&i>50)weigh(p.u,p.v,i*.045,'前方')}
  if(!best)for(let i=0;i<72;i++)for(let j=0;j<36;j++)weigh(TAU*i/72,TAU*j/36);
  return best
 }
 function connections(){
  const twin=key==='twin',spot=twin?clearing():null;
  show('ワームホール','reading','<p class="atLead">'+(twin?'二重の輪のあいだに、新しい通り道を開く。':'二つの球のあいだに、どんな道を通す？')+'</p><div class="buttons">'+(twin?button('new',spot?(spot.where==='前方'?'前方':'車の'+spot.where)+'に口を開く':'口を開く').replace('<button','<button'+(spot?'':' disabled'))+button('reset','三本に戻す'):button('one','一本だけ',neckCount===1)+button('two','二本を結ぶ',neckCount===2&&!inverted)+button('reverse','二本目を反転',neckCount===2&&inverted))+'</div><p id="joining">'+(twin?spot?'筒を一本足すたびに、この宇宙の穴が一つ増えます。':s.cars[0].q.pipe?'筒の外に出ると、新しい口を開けます。':'空いている場所がもうありません。三本に戻すと、また開けます。':'一本なら球、二本ならドーナツと同じ形。二本目を反転すると、大きな球へ帰ったときに左右が入れ替わります。')+'</p>');
  const n=D.mouths.length;
  const map=document.createElement('div');map.className='neckMap';
  const layer=s.cars[0].q;
  map.innerHTML='<span>外側</span><div>'+D.mouths.map(m=>'<i class="'+(layer.pipe===m?'active':'')+'"></i>').join('')+'</div><span>内側</span>';
  map.querySelectorAll('span').forEach((e,i)=>e.classList.toggle('active',!layer.pipe&&layer.b===i));
  const label=document.createElement('p');label.textContent='筒 '+n+' 本　'+(inverted?'二本目で左右が逆転':'穴 '+(twin?n+1:n-1)+' 個')+(layer.pipe?'　筒の中':'');
  dialog.querySelector('.buttons').before(map,label);
  dialog.querySelector('.buttons').onclick=e=>{
   const a=e.target.dataset.do;if(!a)return;
   if(a==='new'){
    addNeck(spot.u,spot.v);terrain=makeLines();close();arrive(spot.where+'に、新しい口が開いた');dirty=true;return
   }
   neckCount=a==='one'?1:2;inverted=a==='reverse';restart()
  }
 }
 function mini(canvas,id){
  const ctx=canvas.getContext('2d'),color=['#72ded4','#c1abff','#fac77b'];
  ctx.scale(2,2);ctx.translate(80,51);ctx.lineCap=ctx.lineJoin='round';
  glow(ctx,0,0,52,'47,168,177',.13);
  const tor=(u,v,r)=>{const l=4.2+r*cos(v);return [l*cos(u),l*sin(u),r*sin(v)]};
  const plot=(u,v)=>{
   if(id==='sphere'||id==='shell')return mul(ball(u,v),id==='shell'?1.38:1.56);
   if(id==='rp')return mul(boy(ball(u,v)),.81);
   if(id==='torus'||id==='twin')return mul(tor(u,v,1.53),.4);
   if(id==='klein')return mul(bottle(u,v),.56);
   const r=1.75,xx=(u/PI-1)*r,yy=v/PI*r;
   if(id==='hills')return [xx*1.13,yy,.58*cos(5*xx+yy)*(.6+.25*yy)+.24*cos(4*yy)];
   return [xx,yy,0]
  };
  const line=(g,col,n=54,fade=1)=>{
   const pts=Array.from({length:n+1},(_,j)=>{
    const [x,y,z]=g(j/n),a=id==='klein'?.2:.54,X=cos(a)*x-sin(a)*y,Y=sin(a)*x+cos(a)*y;
    return [X*24,(-z*.86+Y*.51)*24,Y*.86+z*.51]
   });
   for(let j=0;j<n;j++){
    let p=pts[j],q=pts[j+1];ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.lineWidth=.8;
    ctx.strokeStyle=color[col];ctx.globalAlpha=clamp(.56+p[2]*.29,.12,1)*fade;ctx.stroke()
   }
  };
  const ball0=['sphere','rp','shell'].includes(id),r=ball0?PI/2:PI;
  if(id==='branes'){
   for(const s of [-1,1]){
    for(let j=0;j<=7;j++){
     const p=j*PI/4;
     line(t=>[cos(p)*(.32+1.7*t*t),sin(p)*(.32+1.7*t*t),s*.84*(1-(1-t)**5)],s>0?1:0)
    }
    for(let j=0;j<10;j++){const a=j/10;line(t=>[cos(t*TAU)*(.32+1.7*a*a),sin(t*TAU)*(.32+1.7*a*a),s*.84*(1-(1-a)**5)],s>0?1:0)}
   }
  }else{
   const n=id==='rp'?16:20;
   for(let i=0;i<=n;i++){
    const a=i/n;
    line(t=>plot(TAU*a,(2*t-1)*r),0);line(t=>plot(TAU*t,(2*a-1)*r),i===n/2?2:1);
    if(id==='shell')line(t=>mul(plot(TAU*t,(2*a-1)*r),.63),2,48,.84);
    if(id==='twin'&&i%2===0)line(t=>mul(tor(TAU*t,(2*a-1)*r,.84),.4),2,48,.88)
   }
  }
  ctx.globalAlpha=1;
 }
 // 各見本は宇宙だけで決まる。走行中には準備せず、初めて開いた時の原寸を保つ。
 const previews=new Map();
 function worlds(){
  const order=['sphere','torus','flat','rp','klein','hills','shell','twin','branes'];
  const html='<div id="starChart">'+order.map(id=>{
   const [,title,desc]=catalog.find(a=>a[0]===id);
   return '<button type="button" data-dest="'+id+'" aria-pressed="'+(id===key)+'"><canvas width="320" height="204" aria-hidden="true"></canvas><b>'+title+'</b><small>'+desc+'</small></button>'
  }).join('')+'</div>';
  show('宇宙を選ぶ','map',html+'<div class="mapNote">宇宙を変えると、走行距離は 0 に戻ります。</div>');
  for(const b of dialog.querySelectorAll('[data-dest]')){
   const id=b.dataset.dest,canvas=b.querySelector('canvas'),saved=previews.get(id);
   if(saved)canvas.replaceWith(saved);
   else{
    mini(canvas,id);
    canvas.addEventListener('contextrestored',()=>mini(canvas,id));
    previews.set(id,canvas)
   }
   b.onclick=()=>change(id)
  }
  // 一覧の最初の描画を済ませてから準備を始める。
  requestAnimationFrame(()=>requestAnimationFrame(()=>warmGL(dialog)))
 }


 // Untangle the recorded strip by arc length. Only a measured return with the
 // same forward tangent can close it. The two edges of a one-sided loop join.
 function bandRoom(destination=key,reference=null,review=false,atLap=null){
  const switching=destination!==key,lap=switching?null:review?D.reference.lap:D.lap;
  const shownKey=review?D.reference.key:key;
  if(!lap){
   const u=switching?(destination==='rp'?'射影平面':'球面')+'の見本に移ります。見本を始めると距離は 0 に戻ります。今の帯は残り、完走後に切り替えて比べられます。':key==='torus'?'穴の縁から出発し、ハンドルに触れずに一周します。':key==='klein'?(alternate?'管':'穴の縁')+'を一周すると、轍をほどいて眺められます。':'手を離して出発点に戻るまで走ると、轍を帯にして見られます。';
   show('一周の轍','reading','<p class="atLead">'+u+'</p><p><b>左の車輪は、どちらの跡に重なる？</b>'+(switching?'':'<br>見本は今の走行をリセットして出発します。')+'</p><div class="buttons">'+button('watch','見本を走る')+button('again',switching?'今の帯に戻る':'運転を続ける')+'</div>');
   if(!switching){
    const inspect=document.createElement('button');inspect.className='chip';inspect.textContent='今の道を遠くから見る';
    inspect.onclick=()=>{close(false);play=false;sit(false);$('views').children[1].click();dirty=true};
    dialog.querySelector('.buttons').prepend(inspect)
   }
   dialog.querySelector('[data-do=watch]').onclick=()=>{
    const before=helm.gas;
    if(switching){key=destination;alternate=false;neckCount=2;inverted=false}
    duet=false;restart(true);D.before=before;D.reference=reference;
    if(key==='torus'){s.cars[0].q.h=0;D.origin=s.cars[0].now=sample(s.cars[0].q,0);s.cars[0].tail=[D.origin];s.cars[0].home=D.origin;const q={...s.cars[0].q,probe:true};D.sign=sample(stride(q,1.05),1.05)}
    play=true;D.autoBand=true;go(TOP);dirty=true;status()
   };
   dialog.querySelector('[data-do=again]').onclick=()=>switching?bandRoom():close();return
  }
  const flip=lap.flip,loops=flip?2:1;
  const endMeters=round(lap.rows.at(-1).d*100),startMeters=round((lap.rows.at(-1).d-lap.len)*100);
  const head=(lap.example?'見本':'走った道')+' · '+catalog.find(a=>a[0]===shownKey)[1]+'の一周';
  show(head,'ribbon','<div id="lapSource">車の一周　'+startMeters+' 〜 '+endMeters+' m　<span id="foldState"></span></div><canvas id="thread" width="1120" height="780" aria-label="同じ一周の轍。金の横木が始点。横にドラッグして回転"></canvas><input id="trace" type="range" min="0" max="1000" step="1" value="0" aria-label="光の位置"><div class="meter"><span id="whichEdge"></span><span id="arc"></span></div><p id="edgeStory"></p><div class="buttons">'+button('pulse',reduce?'光を動かす':'光を止める')+button('routeAgain','道から見直す')+button('leave','運転に戻る')+'</div>');
  if(key==='klein'){
   const other=document.createElement('button');other.className='chip';
   other.textContent=alternate?'穴の縁でも試す':'管でも試す';other.onclick=compare;
   dialog.querySelector('.buttons').prepend(other)
  }
  if(key==='sphere'||key==='rp'){
   const next=key==='sphere'?'rp':'sphere';
   const same=document.createElement('button');same.type='button';same.className='chip';
   if(D.reference){
    same.textContent=(shownKey==='rp'?'球面':'射影平面')+'の帯へ';
    same.onclick=()=>bandRoom(key,null,!review,min(t,1))
   }else{
    same.textContent=(next==='rp'?'射影平面':'球面')+'と比べる';
    same.onclick=()=>bandRoom(next,{key,lap,recorded,hue})
   }
   dialog.querySelector('.buttons').append(same)
  }
  const cv=$('thread'),g=cv.getContext('2d'),bar=$('trace'),pulse=dialog.querySelector('[data-do=pulse]');
  if(flip){
   const stop=document.createElement('button');
   stop.className='firstReturn';stop.type='button';stop.textContent='一周';
   stop.setAttribute('aria-label','光を一周の位置へ');
   stop.onclick=()=>{bar.value=500;bar.oninput()};
   bar.before(stop)
  }
  const hue=review?D.reference.hue:tread().base;let theta=.58,tilt=.5,drag=null,t=atLap??0,running=!reduce&&atLap===null,last=0;
  const count=clamp(round(lap.len/RUNG),20,160);
  // 走った距離で補間し、商空間では貼り合わせた模型へ写してから帯を整える。
  const rows=lap.rows,start=rows.at(-1).d-lap.len;
  const recorded=review?D.reference.recorded:Array.from({length:count+1},(_,i)=>{
   const d=start+lap.len*i/count;
   let j=1;while(j<rows.length-1&&rows[j].d<d)j++;
   const a=rows[j-1],b=rows[j],k=clamp((d-a.d)/max(1e-9,b.d-a.d));
   return a.tires.map((p,h)=>{
    const q=p.map((x,l)=>mix(x,b.tires[h][l],k));
    return quotient()?immersion(q):q
   })
  });
  const points=recorded.flat(),center=[0,1,2].map(i=>points.reduce((n,p)=>n+p[i],0)/points.length);
  const scale=152/max(.001,...points.map(p=>gap(p,center)));
  let opened=performance.now(),blend=reduce||atLap!==null?1:0,seen=0,raw=false;
  dialog.querySelector('[data-do=routeAgain]').onclick=e=>{
   last=0;t=0;seen=0;blend=0;opened=performance.now();raw=reduce&&!raw;
   if(reduce){blend=raw?0:1;running=false;e.currentTarget.textContent=raw?'帯に整える':'道から見直す'}
   else running=true;
   setPulse();strip(opened)
  };
  function graph(u,v){
   const a=u*TAU,b=flip?u*PI+.5:.64,r=1+.275*v*cos(b),y=r*sin(a+theta),z=.275*v*sin(b);
   const normal=[280+192*r*cos(a+theta),194+192*(y*sin(tilt)-z*cos(tilt)),y*cos(tilt)+z*sin(tilt)];
   if(blend===1)return normal;
   const pair=recorded[round(u*count)],p=pair[0].map((x,i)=>mix(x,pair[1][i],(1-v)/2));
   const [X,Y,Z]=mul(minus(p,center),scale),screen=[280+X,194+.65*Y-.76*Z,(.76*Y+.65*Z)/152];
   return normal.map((x,i)=>mix(screen[i],x,blend))
  }
  function strip(now){
   cancelAnimationFrame(animation);
   if(!dialog.open||!$('thread'))return;
   if(blend<1&&!raw)blend=drag||!running?1:smooth(clamp((now-opened-1400)/1800));
   if(blend===1&&running&&!drag&&last){
    t=min(loops,t+min(.06,(now-last)*.001)/5);
    if(flip&&seen<1&&t>=1){t=1;running=false;setPulse()}
    if(t===loops){running=false;setPulse()}
   }
   seen=max(seen,t);
   set('foldState',blend===0?'走った形':blend<1?'同じ二色を帯に':'帯に整えた形');
   set('edgeStory',blend<1?'金の横木が一周の始まり。左右の車輪の跡を、そのままの順で帯にします。':
    seen<1?'左の跡から出発。光を一周進めると、どちらの跡に着く？':
    !flip?'左から左へ。右の跡とはつながらず、二本の輪になります。':
    seen<2?(shownKey==='rp'?'球の反対側を重ねると、左の先に右の跡。もう一周すると？':'一周で左から右へ。光は右の跡を進みます。もう一周すると？'):
    '左の先が右につながるので、光は左右を一周ずつ通って戻ります。帯の縁は一本です。');
   last=now;g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,560,390);
   const pieces=[];
   for(let i=0;i<count;i++){
    const a=i/count,b=(i+1)/count;
    pieces.push([graph(a,1),graph(a,-1),graph(b,-1),graph(b,1),graph((a+b)/2,0)[2],i])
   }
   pieces.sort((a,b)=>a[4]-b[4]);
   const line=(p,q,col,w,alpha)=>{g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.strokeStyle=col;g.lineWidth=w;g.globalAlpha=alpha;g.stroke()};
   g.lineCap='round';
   for(const [a,b,d,e,z,i] of pieces){
    const light=clamp(.78+z*.35,.36,1);
    g.beginPath();g.moveTo(...a.slice(0,2));for(const q of [b,d,e])g.lineTo(q[0],q[1]);g.closePath();
    g.fillStyle='#16373e';g.globalAlpha=.94;g.fill();
    for(let j=1;j<12;j++){
     const k=j/12;line([mix(a[0],b[0],k),mix(a[1],b[1],k)],[mix(e[0],d[0],k),mix(e[1],d[1],k)],j<6?hue[0]:hue[1],.62,light*.44)
    }
    line(a,b,gold,i===0?4:1.26,light*.93);line(a,e,hue[0],4,light);line(b,d,hue[1],4,light)
   }
   // Keep labels apart even when the starting rung is seen edge-on.
   g.globalAlpha=1;
   const ends=[graph(0,1),graph(0,-1)];
   const [u,v]=ends,dx=u[0]-v[0],dy=u[1]-v[1],length=max(1,Math.hypot(dx,dy));
   for(const [i,m] of ends.entries()){
    const sign=i?-1:1;
    const x=clamp(m[0]+sign*(length<=1?1:dx/length)*48,25,535), y=clamp(m[1]+sign*dy/length*48,25,365);
    line(m,[x,y],hue[i],1.5,.9);
    g.globalAlpha=1;g.fillStyle='#102731';g.beginPath();g.arc(x,y,23,0,TAU);g.fill();
    g.save();g.font='bold 27px sans-serif';g.textAlign='center';g.textBaseline='middle';
    g.fillStyle=hue[i];g.fillText(i?'右':'左',x,y);g.restore()
   }
   const mark=graph(0,1);g.globalAlpha=1;
   g.strokeStyle=gold;g.lineWidth=2;g.beginPath();g.arc(mark[0],mark[1],9,0,TAU);g.stroke();
   for(let j=42;j>=0;j--){
    const u=(t-j*.0027+loops)%loops,[x,y]=graph(u%1,u>=1?-1:1);
    if(!j)glow(g,x,y,32,'255,228,128',.98);
    g.globalAlpha=1-j/44;g.fillStyle=j?'#ffe6a0':'#fff';g.beginPath();g.arc(x,y,j?3.1:6.8,0,TAU);g.fill()
   }
   bar.value=round(t/loops*1000);
   set('whichEdge',flip&&t>=1&&t<2?'一周 → 右の跡':t>=loops?(flip?'二周':'一周')+' → 左の跡':t>0?'左の跡を進む':'出発 · 左の跡');
   set('arc','光の道のり '+round(t*lap.len*100)+' m');
   if(running)animation=requestAnimationFrame(strip)
  }
  cv.onpointerdown=e=>{drag=[e.clientX,e.clientY,theta,tilt];cv.setPointerCapture(e.pointerId)};
  cv.onpointermove=e=>{if(!drag)return;theta=drag[2]+(e.clientX-drag[0])*.012;tilt=clamp(drag[3]+(e.clientY-drag[1])*.009,-.69,.69);strip(performance.now())};
  cv.onpointerup=cv.onlostpointercapture=cv.onpointercancel=()=>drag=null;
  function leaveRaw(){
   raw=false;blend=1;dialog.querySelector('[data-do=routeAgain]').textContent='道から見直す'
  }
  let pointing=false;
  bar.onpointerdown=()=>pointing=true;
  bar.onpointercancel=bar.onpointerup=bar.onblur=bar.onkeydown=()=>pointing=false;
  bar.oninput=()=>{
   leaveRaw();running=false;
   let value=Number(bar.value);
   if(flip&&pointing&&abs(value-500)<24)value=500;
   t=value*loops/1000;setPulse();strip(performance.now())
  };
  const setPulse=()=>pulse.textContent=running?'光を止める':t===loops?'もう一度':t===1?'もう一周':'光を動かす';
  pulse.onclick=()=>{leaveRaw();if(t===loops){t=0;seen=0}running=!running;last=0;setPulse();strip(performance.now())};
  dialog.querySelector('[data-do=leave]').onclick=()=>close();
  setPulse();strip(performance.now())
 }
 // Sample the same lift as the tires. Neither the camera nor the lap
 // recognition thresholds are part of the score.
 function music(){
  const car=s.cars?.[0],q=car?.q;
  if(!q||key==='hills')return null;
  if(key==='branes'){
   const l=W.loops[0],site=car.site;
   return {sheet:site?.b||0,tube:site?.kind!=='sheet',wave:W.waves.at(-1),
    flight:W.sites.findLast(o=>o.state==='fly'),phase:l?l.phase+l.age:0}
  }
  if(key==='flat'){
   let near=0,bend=0;
   for(const m of wellsNear([q.u,q.v,0],0)){
    const x=m.c[0]-q.u,y=m.c[1]-q.v,a=clamp(1-hypot(x,y)/(2*m.R));
    if(a>near){near=a;bend=clamp((y*cos(q.h)-x*sin(q.h))/m.R,-1,1)*a}
   }
   return {near,bend}
  }
  if(key==='sphere'||key==='rp'){
   const other=s.cars[1]?.q.n;
   return {pole:q.n[0],spread:other?gap(q.n,other)/2:0}
  }
  const {u,v}=q;
  if(!paired())return {u,v};
  const layer=q.pipe?clamp(q.x/q.pipe.len):q.b;
  return {u,v,layer,sign:q.sign,neck:q.pipe?.i??D.last??0,count:D.mouths.length}
 }
 return {active,name,start,fit,aboard,advance,render,ui,url,help,modal,free,music}
})();


window.addEventListener('hashchange',entry);
// 展示ページの中での見え方。画面の外では描画を休む。画面にほぼ収まるまでは、縦のなぞりをページの移動に譲る。
let onScreen=true,met=false;
new IntersectionObserver(list=>{
 const seen=list.at(-1).intersectionRatio;
 onScreen=seen>0;document.documentElement.toggleAttribute('data-peek',seen<.9);
 if(seen>=.6&&!met){met=true;if(!reduce)setTimeout(hush,3100)}
},{threshold:[0,.01,.6,.9,1]}).observe($('screen'));
furnish();entry();$('boot').remove();requestAnimationFrame(tick);

// 解説で選んだ文字は、ほかの所に触れたら解除する。
addEventListener('pointerdown',e=>{if(!e.target.closest?.('#notes,#cosmo'))getSelection()?.removeAllRanges()},true);


// Sound Drive reads the existing controls. A missing or blocked audio module
// must never prevent the vehicle, the map or terrain preparation from starting.
import('./sound-drive.js').then(({ install }) => install(() => ({
  world: surfaceAtlas.name(),
  geometry: surfaceAtlas.music(),
  speed: helm.v / TOP,
  accelerating: helm.gas > helm.v / TOP,
  moving: play,
  choosing: $('atlantic').open && $('atlantic').classList.contains('map')
}))).catch(() => {});

import { firstDrive } from './drive.js';
firstDrive({
  controls:helm, outside:()=>!seated, mode:()=>W.mode, world:surfaceAtlas.name,
  view(i){
    sit(i<0);
    if(i>=0)$('views').children[i].click();
  },
  closeGarage:()=>openGarage(false),
  replay(){ openGarage(false); sit(true); begin(5,true); go(9); play=!reduce; dirty=true }
});
