// 十二台の轍。左右それぞれを、横木一つ分(CELL)を単位にした部品の列で書く。
// 座標は進む向きに u、左向きに v。どちらも車幅の半分を 1 とする。
// 左は明るく冷たい色、右は赤や金。計器の左右の色と同じ側にそろえ、形も左右で変える。
const HW=.25,{ceil,floor}=Math;
const seg=(n,f)=>samples(n,t=>f(t));
const ring=(u,v,r,a=0,b=TAU,n=18)=>seg(n,t=>[u+r*cos(mix(a,b,t)),v+r*sin(mix(a,b,t))]);
const L=(pts,c,width=.045,a=1)=>({pts,c,width,a}),S=(pts,c,a=1)=>({pts,c,width:0,a}),dotS=(u,v,r,c,a=1)=>S(ring(u,v,r,0,TAU,14),c,a);
// 曲がり角でも道に沿うよう、長い辺を分けておく。
const rect=(u,v,a,b)=>[...seg(6,t=>[mix(u,a,t),v]),...seg(6,t=>[mix(a,u,t),b])];
const C=CELL,wave=(amp,turns,phase=0,n=22)=>seg(n,t=>[t*C,amp*sin(TAU*turns*t+phase)]);
const star=(u,v,r,k=4,inner=.3)=>Array.from({length:2*k},(_,i)=>{const q=i%2?r*inner:r,a=i*PI/k;return [u+q*cos(a),v+q*sin(a)]});
const trefoil=(u,v,r)=>ringless(40,t=>[u+r*(sin(t)+2*sin(2*t))/3,v+r*(cos(t)-2*cos(2*t))/3]);
function ringless(n,f){return samples(n,t=>f(TAU*t))}
// 渦: 直角に折れながら内へ向かう。
const fret=(u,v,r)=>[[-1,-1],[1,-1],[1,1],[-.5,1],[-.5,-.35],[.45,-.35],[.45,.4],[.05,.4]].map(([x,y])=>[u+r*x,v+r*y]);
// 月の満ち欠け。a は光の側の縁のふくらみ。
const crescent=(u,v,r,a)=>[...seg(14,t=>[u+r*cos(PI*t),v+r*sin(PI*t)]),...seg(14,t=>[u-r*cos(PI*t),v+a*r*sin(PI*t)])];

const designs=[
{name:'三つ葉結び',car:[0,0],left:'白い縁の三つ葉結びを、一筆の線でつなぐ。',right:'赤い糸がうねり、折り返すたびに玉を結ぶ。',base:['#3fc9b6','#ff6a48'],n:1,
 L:()=>[L([[0,0],[C*.5-.3,0]],'#fffbee',.07),L([[C*.5+.3,0],[C,0]],'#fffbee',.07),L(trefoil(C/2,0,.34),'#fffbee',.12),L(trefoil(C/2,0,.34),'#168f83',.052)],
 R:()=>[L(wave(.19,1),'#fff3dd',.13),L(wave(.19,1),'#e4472b',.075),dotS(C*.25,.19,.1,'#fff3dd'),dotS(C*.25,.19,.068,'#ff5a38')]},
{name:'あやとり',car:[1,0],left:'二本の糸のあいだを、一本の糸が行き来する。',right:'二本の糸が交差して、ひし形を編む。',base:['#76f4de','#ff936b'],n:1,
 L:()=>[L([[0,.24],[C,.24]],'#76f4de',.035),L([[0,-.24],[C,-.24]],'#76f4de',.035),L([0,1,2,3,4].map(i=>[i*C/4,i%2?-.24:.24]),'#d9fff6',.045),...[0,1,2,3].map(i=>dotS(i*C/4,i%2?-.24:.24,.05,'#ffffff'))],
 R:()=>[L([0,1,2].map(i=>[i*C/2,i%2?-.25:.25]),'#ff936b',.07),L([0,1,2].map(i=>[i*C/2,i%2?.25:-.25]),'#ffbf9d',.07),dotS(C*.25,0,.065,'#fff1e4'),dotS(C*.75,0,.065,'#fff1e4')]},
{name:'円の不在',car:[2,0],left:'一か所だけ欠けた白い輪。欠ける向きは少しずつ回る。',right:'左の輪から抜け落ちたような、赤い円。',base:['#f4f0e4','#f0573a'],n:4,
 L:k=>[L(ring(C/2,0,.24,k*PI/2+.55,k*PI/2+TAU-.55,24),'#fffdf4',.085),dotS(C,0,.045,'#e6b448')],
 R:k=>[dotS(C/2,0,.2,'#f0573a'),dotS(C,0,.045,'#ffd07a')]},
{name:'果てなき一筆',car:[0,1],left:'一本の帯が、半回転ずつねじれていく。',right:'金の線が、途切れずに輪を描きながら進む。',base:['#3cc7bd','#f3b63f'],n:2,
 L:k=>{const h=t=>.22*cos(PI*t);return [S([...seg(14,t=>[t*C,h(t)]),...seg(14,t=>[(1-t)*C,-h(1-t)])],k%2?'#1d8d90':'#43d6c8'),L(seg(14,t=>[t*C,(k%2?-1:1)*h(t)]),'#eafff8',.035),L(seg(14,t=>[t*C,(k%2?1:-1)*h(t)]),'#eafff8',.035)]},
 R:()=>[L(seg(34,t=>[C*t-.3*sin(TAU*t),.2*cos(TAU*t)]),'#ffcf62',.065)]},
{name:'子午環',car:[3,0],left:'傾いた三つの輪が、少しずつずれて重なる。',right:'金の弧が二本、離れては出会い、軸の玉をはさむ。',base:['#7ee0c5','#f2b34c'],n:1,
 L:()=>[-.24,0,.24].map((x,i)=>L(ringless(26,t=>[C/2+x+.27*cos(t)+.09*sin(t),.23*sin(t)]),['#7ee0c5','#eafff2','#4fb9a5'][i],.045)),
 R:()=>[L(seg(18,t=>[t*C,.24*sin(PI*t)]),'#ffcc70',.07),L(seg(18,t=>[t*C,-.24*sin(PI*t)]),'#e08a34',.07),dotS(C/2,0,.085,'#fff1c4')]},
{name:'金環蝕',car:[4,0],left:'銀の月が、一つごとに満ちて、また欠ける。',right:'黒い円のまわりに、金の光だけが残る。',base:['#c9dcf2','#ffbf4d'],n:4,
 L:k=>{const a=[-.55,.15,.95,.15][k%4],p=crescent(C/2,0,.23,a),flip=k%4===3;return [L(ring(C/2,0,.23),'#7c97b9',.022),S(flip?p.map(([u,v])=>[u,-v]):p,'#e8f1ff')]},
 R:()=>[dotS(C/2,0,.255,'#ffbf4d'),dotS(C/2+.03,.02,.185,'#04090e'),...[0,1,2,3,4,5,6,7].map(i=>{const a=(i+.5)*PI/4;return L([[C/2+.3*cos(a),.3*sin(a)],[C/2+.38*cos(a),.38*sin(a)]],'#ffe3a1',.03)})]},
{name:'星の秤',car:[5,0],left:'青い星が、横木二本の間に三つ。細い線で結ばれる。',right:'赤い玉が、横木二本の間に二つ。左の星と、二本ごとに並ぶ。',base:['#86c8ff','#ff7a55'],n:2,
 L:k=>[L([[0,0],[C,0]],'#5fa3dd',.028),...(k%2?[C/3]:[0,C*2/3]).map(u=>S(star(u,0,u||k%2?.2:.3),u||k%2?'#a9d8ff':'#ffffff'))],
 R:k=>[L([[0,-.17],[C,-.17]],'#b8823a',.03),L([[0,.17],[C,.17]],'#b8823a',.03),dotS(0,0,k%2?.12:.16,'#ff7a55'),...(k%2?[]:[L(ring(0,0,.24),'#ffd890',.045)])]},
{name:'真鍮の天球',car:[1,1],left:'翡翠色の物差し。横木のところで目盛りが長くなる。',right:'真鍮の球が、二本の線の上を転がった跡。',base:['#5fd0b4','#e6a84c'],n:1,
 L:()=>[L([[0,.21],[C,.21]],'#5fd0b4',.06),...[0,1,2,3,4,5].map(i=>L([[i*C/6,.21],[i*C/6,i===0?-.25:i===3?-.06:.05]],i?'#a5ead5':'#ffffff',i?.04:.06))],
 R:()=>[L([[0,-.24],[C,-.24]],'#ffda82',.025),L([[0,.24],[C,.24]],'#ffda82',.025),dotS(C/2,0,.21,'#c9822f'),S(crescent(C/2,0,.21,-.25),'#ffda82'),dotS(C/2+.05,.09,.04,'#fffbe6')]},
{name:'雲の階',car:[6,0],left:'翡翠の階段が、横木一つごとに三段のぼる。',right:'金の雲が湧き、赤い玉が乗る。',base:['#4fc09f','#f0b755'],n:1,
 L:()=>{const e=[];for(let i=0;i<3;i++){const x=i*C/3;e.push(S(rect(x,-.24,x+C/3-.03,-.08+i*.16),['#2f8f78','#45ad90','#69d1b1'][i]),L([[x,-.08+i*.16],[x+C/3-.03,-.08+i*.16]],'#eafff0',.035))}return e},
 R:()=>[...[.2,.5,.8].map((t,i)=>S([...ring(t*C,-.2,i===1?.3:.2,0,PI,14)],i===1?'#ffd486':'#e09e3c')),L([[0,-.21],[C,-.21]],'#fff0c5',.04),dotS(C,.08,.095,'#f4553a')]},
{name:'太陽の門',car:[7,0],left:'砂色の壁が両側に立ち、細い光の道を通す。',right:'朱の光を放つ、金の太陽。',base:['#f0e2c4','#ff8246'],n:1,
 L:()=>[S(rect(.16,.1,C-.16,.26),'#f3e4c3'),S(rect(.16,-.26,C-.16,-.1),'#d9bd8d'),L([[0,0],[C,0]],'#a9f0e4',.03)],
 R:()=>[S(star(C/2,0,.31,8,.62),'#e8512f'),dotS(C/2,0,.15,'#ffd467'),L([[0,0],[C/2-.36,0]],'#e8512f',.04),L([[C/2+.36,0],[C,0]],'#e8512f',.04)]},
{name:'逆さの遺跡',car:[8,0],left:'石の段が、進む向きへ細くなる。',right:'中身の抜けた金の枠が、逆向きに並ぶ。',base:['#c5dcdf','#e8b04c'],n:1,
 L:()=>[.25,.17,.09].map((h,i)=>S(rect(.12+i*.5,-h,.12+i*.5+.42,h),['#7fa0a8','#acc6ca','#eaf7f6'][i])),
 R:()=>[.25,.17,.09].map((h,i)=>L([...rect(C-.12-i*.5-.42,-h,C-.12-i*.5,h),[C-.12-i*.5-.42,-h]],['#d9952f','#f0b950','#ffe7a8'][i],.055))},
{name:'雨呼びの石段',car:[2,1],left:'翡翠の雨粒が、斜めに降る。',right:'石の輪に刻んだ角渦を、赤土の色で押す。',base:['#58d3b1','#ee7a4e'],n:1,
 L:()=>{const e=[];for(let i=0;i<4;i++){const u=(i+.5)*C/4,v=i%2?.12:-.12;e.push(S(ringless(14,t=>{const r=.075*(1-cos(t))*.9,x=.17*cos(t),y=r*sin(t)*.95;return [u+x+.35*y,v+y-.35*x]}),i%2?'#a6f5da':'#4ccbaa'))}return e},
 R:()=>[L(fret(C/2,0,.25),'#ffd2b0',.115),L(fret(C/2,0,.25),'#d95a32',.065),L([[0,-.25],[C/2-.25,-.25]],'#ee7a4e',.05),L([[C/2+.25,-.25],[C,-.25]],'#ee7a4e',.05)]}
];
// 今の本体の轍。
const present={base:['#69dfd2','#ff9167'],n:1,L:()=>[L([[0,0],[C,0]],'#69dfd2',.09)],R:()=>[L([[0,0],[C,0]],'#ff9167',.09)]};
for(const d of [...designs,present])d.parts=[d.L,d.R].map(f=>Array.from({length:d.n},(_,k)=>f(k)));
