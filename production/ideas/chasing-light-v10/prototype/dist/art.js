// ドット絵と立体の描画。第6.1版 (15b8477) の絵をもとにしている。
// 画面はひとつの小さなキャンバス。1点が、絵のいちばん小さな粒。線も面も文字も、すべてこの粒で置く。
// 実験の進行や物理はここに書かない。
const $=s=>document.querySelector(s),art=$('#art'),P=art.getContext('2d',{alpha:false}),C=P,sky=document.createElement('canvas')
let D=P,w=1,h=166,W=1,H=166,pix=2
const blue='#80efff',gold='#ffc36f',white='#fffef4',rose='#ff8fd6',dim='#b5cae3',ink='#090d20',pink='#ff9fcf',tau=Math.PI*2
const rnd=n=>{let x=Math.sin(n*72.1+4)*25412.48;return x-Math.floor(x)};
// rect と poly には、大きさと向きを変える T をかけられる。角は必ず粒の境目にそろえる。
let T=null
const tx=x=>Math.round(T?T.e+x*T.a:x),ty=y=>Math.round(T?T.f+y*T.d:y)
function within(t,fn){const o=T;T=o?{a:o.a*t.a,d:o.d*t.d,e:o.e+t.e*o.a,f:o.f+t.f*o.d}:t;fn();T=o}
function rect(x,y,a,b,c){let x0=tx(x),x1=tx(x+a),y0=ty(y),y1=ty(y+b);if(!T){x1=x0+Math.round(a);y1=y0+Math.round(b)}else{if(x1===x0)x1++;if(y1===y0)y1++}D.fillStyle=c;D.fillRect(Math.min(x0,x1),Math.min(y0,y1),Math.abs(x1-x0),Math.abs(y1-y0))}
// 多角形を、横1列ずつ粒で埋める
function fillDots(to,c,v){
 let top=1e9,low=-1e9;for(const [,y] of v){if(y<top)top=y;if(y>low)low=y}
 top=Math.max(-4,Math.ceil(top-.5));low=Math.min(400,low);to.beginPath()
 for(let y=top;y+.5<low;y++){
  const X=[],Y=y+.5;for(let i=0,j=v.length-1;i<v.length;j=i++){const [a,b]=v[i],[c,d]=v[j];if(b<=Y!==d<=Y)X.push(a+(Y-b)*(c-a)/(d-b))}
  X.sort((a,b)=>a-b);for(let i=0;i+1<X.length;i+=2){const a=Math.round(Math.max(-9,X[i])),b=Math.round(Math.min(900,X[i+1]));if(b>a)to.rect(a,y,b-a,1)}
 }
 to.fillStyle=c;to.fill()
}
function poly(c,...v){const p=[];for(let i=0;i<v.length;i+=2)p.push([tx(v[i]),ty(v[i+1])]);fillDots(D,c,p)}
function disc(x,y,r,c){for(let j=-r;j<=r;j++){let a=Math.round(Math.sqrt(r*r-j*j));rect(x-a,y+j,2*a+1,1,c)}}
function star(x,y,c){rect(x-1,y,3,1,c);rect(x,y-2,1,5,c);rect(x,y,1,1,white)}
function glow(x,y,r,c){let g=D.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(1,c.slice(0,7)+'00');D.fillStyle=g;D.fillRect(x-r,y-r,2*r,2*r)}
function skyBuild(){
 sky.width=2*w;sky.height=h;D=sky.getContext('2d');
 for(let y=0;y<h;y++)for(let x=0;x<2*w;x++){
 let v=.5+.27*Math.sin(x*.051+y*.09)+.1*Math.sin(x*.21-y*.14)+.2*rnd(y*w+x);
 let a=Math.exp(-(((y-h*.52+x*.24+6*Math.sin(x*.086))/(h*.24))**2))*v;
 rect(x,y,1,1,['#090f26','#0d1531','#111c40','#19204b','#252657','#323164','#473973','#604586'][clamp(Math.floor(a*8),0,7)])
 }
 for(let i=0;i<w*2.2;i++){let x=rnd(i)*2*w,y=rnd(i+800)*h;rect(x,y,1,1,['#4a5686','#967baa','#9aa1cb','#6283af','#fccead'][i%5]);if(i%33===0)star(x,y,'#91c4dc')}
 let x=Math.round(w*.74),y=Math.round(h*.34),r=Math.round(h*.205);
 glow(x,y,r*1.65,'#347caf88');
 function ring(front){for(let t=0;t<6;t++)for(let j=-r*2;j<=r*2;j++){let a=j/(r*1.8+t);if(Math.abs(a)>1)continue;let k=Math.sqrt(1-a*a)*(r*.34+t*.32)*(front?1:-1);if(t!==2)rect(x+j,y-j*.31+k,1,1,['#77a5cc','#b1a6cb','#58406d','#efaf9e','#da927f','#f7d299'][t])}}
 ring(false);
 for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
 let q=(i*i+j*j)/(r*r);if(q>1)continue;
 let z=Math.sqrt(1-q),v=(-.51*i-.75*j)/r+.24*z;
 let lat=Math.round(j+i*.23-z*5+Math.sin(i*.37+j*.2)*.8);
 let band=Math.sin(lat*.6)*.07+rnd(lat)*.14+rnd(i+j*w)*.055;
 let c=['#16132e','#212146','#303267','#3e4885','#49639e','#5283b2','#77b0c8','#a9d9dc','#ffdfbf'][clamp(Math.floor((v+band)*7.3),0,8)];
 rect(x+i,y+j,1,1,q>.95&&v>.14?'#bceafa':c)
 }
 ring(true);D=P
}
function person(B,at){const s=B?.72:h/175*.76;within(B?{a:-s,d:s,e:59,f:81}:{a:s,d:s,e:1,f:h+1},()=>body(B,at))}
function body(B,at){
 const edge=B?'#83eadf':'#ffc783',dark='#0c0d21',hair=B?'#263055':'#392438',lit=B?'#405581':'#794245',suit=B?'#304f6a':'#8a433e';
 rect(12,-42,15,24,'#914749');rect(21,-40,7,17,'#ed9765');
 poly(dark,-6,0,-5,-23,10,-30,11,-33,26,-32,27,-28,38,-24,44,-17,49,0);
 poly(suit,0,0,1,-21,17,-30,27,-26,37,-23,42,-16,45,0);
 poly(B?'#1e324e':'#51253a',1,0,1,-19,12,-24,27,-21,30,-14,23,-13,19,0);
 poly(B?'#5e9aac':'#cd6551',24,-21,28,-25,37,-22,41,-16,35,-17,30,-14);
 rect(36,-20,4,2,edge);rect(42,-14,1,6,edge);rect(43,-7,2,6,edge);
 rect(30,-14,1,10,dark);rect(31,-17,4,2,dark);rect(34,-11,5,5,'#1b293e');rect(35,-10,3,1,edge);
 poly(dark,6,-29,8,-35,26,-34,30,-28,28,-23,10,-24);
 rect(9,-32,18,4,B?'#91c8cf':'#d07649');rect(13,-29,15,2,edge);
 within({a:1,d:1,e:0,f:Math.round(Math.sin(at*1.9)*.64)*1.4},()=>{
 poly(dark,3,-47,2,-56,8,-65,17,-69,30,-69,38,-63,40,-53,38,-48,41,-44,38,-42,36,-36,29,-33,20,-35,14,-32,6,-40);
 poly('#b75f50',17,-59,36,-59,37,-48,39,-45,36,-43,35,-37,30,-35,19,-39);rect(34,-49,3,8,'#ffb176');rect(36,-46,3,2,'#ffce86');rect(32,-49,3,2,dark);
 if(B){disc(9,-65,9,dark);disc(9,-65,7,hair);rect(4,-71,8,2,lit);rect(8,-60,10,4,edge)}
 poly(hair,3,-57,10,-64,17,-66,29,-67,36,-62,39,-55,34,-57,32,-51,29,-53,26,-42,20,-38,19,-34,12,-38,9,-35,8,-41,4,-40,5,-48,1,-46);
 poly(lit,5,-57,12,-64,24,-66,33,-64,37,-59,25,-62,19,-59,20,-62,10,-57);
 rect(28,-66,5,2,edge);rect(34,-63,2,3,edge);rect(36,-60,2,4,edge);
 for(let i=0;i<4;i++)rect(8+i*4,-52+i%2*4,2,4,lit);
 rect(22,-54,9,13,dark);rect(23,-53,7,10,lit);rect(26,-51,4,6,edge);rect(22,-65,3,12,dark);rect(21,-65,1,11,lit);
 })
}
function room(B,at,scale){
 let base=B?'#18304a':'#372335',mid=B?'#33536c':'#73414b',rim=B?'#67afb9':'#ca7451',lamp=B?'#6af4ed':'#ffbe6c';
 let floor=Math.floor(h*.82),left=5;
 for(let flip=0;flip<2;flip++){
 D.save();if(flip){D.translate(w,0);D.scale(-1,1)}
 poly(ink,0,0,38,0,left,26,left,floor-12,28,floor,0,h);rect(0,0,left-1,floor,base);
 rect(left-3,26,2,floor-42,mid);rect(left,28,1,floor-45,rim);
 for(let j=28;j<floor-20;j+=16){rect(0,j,left,3,ink);rect(1,j+3,2,6,mid)}
 for(let j=0;j<12;j++)rect(left+j,24-j,2,2,rim);
 rect(0,0,w/2+1,13,base);rect(0,12,w/2+1,2,ink);rect(21,14,w/2,1,mid);
 for(let j=0;j<w/2;j+=20){rect(j,9,16,2,mid);rect(j,10,3,1,rim)}
 D.restore()
 }
 rect(0,floor,w,h-floor,ink);rect(0,floor,w,3,mid);rect(0,floor,w,1,rim);
 for(let x=3;x<w;x+=32){rect(x,floor+5,29,9,base);rect(x+2,floor+7,12,3,'#101528');for(let j=0;j<4;j++)rect(x+17+j*3,floor+7,2,2,(Math.floor(at*2+j+x)%5===1)?lamp:mid);rect(x+2,floor+11,22,1,mid)}
 for(let x=0;x<w;x+=9){rect(x,floor+17,7,5,base);rect(x+1,floor+17,5,1,mid)}
 if(!B){
  for(let x=6;x<w-6;x++){const y=floor-11-Math.round(2.5*Math.sin(x*.045)+1.5*Math.sin(x*.13+1));rect(x,y,1,floor-y,'#4b4562');rect(x,y,1,1,'#8d84a8');if(rnd(x)>.8)rect(x,y+4+Math.floor(rnd(x+9)*6),2,1,'#383350')}
  for(const [x,a] of [[.20,9],[.60,12]]){rect(w*x,floor-7,a,2,'#332e48');rect(w*x+1,floor-5,a-2,1,'#6f678a')}
  const ax=Math.round(w*.64);rect(ax,floor-25,2,15,'#8fa3c2');for(let j=0;j<7;j++)rect(ax-6+j,floor-31+j,3,2,'#c9d8ee');rect(ax+2,floor-31,2,2,'#ff9f6e')
  rect(0,floor,w,1,rim)
 }
 let far=B?27:w-26;
 D.save();D.translate(far,floor);
 if(!B){
 rect(-3,-8,11,8,'#995645');rect(-4,-8,13,2,'#ffb771');rect(0,-6,6,4,'#d9824e');
 for(let i=0;i<11;i++){let dx=Math.round(9*Math.sin(i*2)),y=-8-i;rect(2,y,1,2,'#45776b');rect(2+dx/2,y,Math.abs(dx)/2+1,2,i%2?'#62815b':'#82b268');rect(2+dx/2,y-1,4,1,'#bad683')}
 rect(-19,-9,10,9,'#c68b76');rect(-19,-8,6,7,'#ffe1a1');rect(-10,-7,4,5,'#e6b38d');rect(-10,-6,3,3,base);
 for(let i=0;i<3;i++)rect(-14+Math.sin(at*2+i)*2,-11-((at*4+i*3)%9),1,3,'#fce8cf88')
 }else{
 rect(-13,-15,22,15,base);rect(-12,-14,20,12,'#07172c');for(let i=0;i<14;i++)rect(-10+i,-7-Math.sin(at*3+i*.8)*2,1,1,lamp);rect(-9,-12,6,1,mid);
 }
 D.restore();if(!B)person(B,at)
}

function line(x,y,u,v,col,size=1,dash=null){
 const n=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y)))),q=Math.max(1,Math.round(size)),o=(q-1)/2
 if(n>1200)return
 C.beginPath();for(let i=0;i<=n;i++){if(dash&&i%(dash[0]+dash[1])>=dash[0])continue;C.rect(Math.round(x+(u-x)*i/n-o),Math.round(y+(v-y)*i/n-o),q,q)}C.fillStyle=col;C.fill()
}
// 円。fill なら面、そうでなければ1粒の輪
function ring(x,y,r,c,fill=false){
 x=Math.round(x);y=Math.round(y);C.beginPath();const R=Math.round(r),a=j=>Math.round(Math.sqrt(Math.max(0,(R+.3)**2-j*j)))
 for(let j=-R;j<=R;j++){const q=a(j);if(fill){C.rect(x-q,y+j,2*q+1,1);continue}
  const n=Math.abs(j)===R?0:Math.min(q,a(Math.abs(j)+1)+1);C.rect(x-q,y+j,q-n+1,1);C.rect(x+n,y+j,q-n+1,1)}
 C.fillStyle=c;C.fill()
}
function dot(x,y,c,r=2){x=Math.round(x);y=Math.round(y);C.save();C.globalAlpha*=.3;ring(x,y,r+2,c,true);C.restore();ring(x,y,r,c,true);C.fillStyle=white;C.fillRect(x-1,y-1,r>2?3:2,r>2?3:2)}
// 文字。10粒のドット文字 (type.js) を1粒ずつ置く。
const wordArt=new Map()
const wide=str=>{let n=0;for(const ch of String(str))n+=(type[ch]||type['？'])[0];return n}
function word(str,col,edge){
 const key=str+col+edge;let c=wordArt.get(key);if(c)return c
 c=document.createElement('canvas');c.width=wide(str)+2;c.height=14;const q=c.getContext('2d'),put=(X,Y,col)=>{q.fillStyle=col;let x=X;for(const ch of String(str)){const [n,...rows]=type[ch]||type['？'];rows.forEach((r,j)=>{for(let i=0;i<n;i++)if(r>>(n-1-i)&1)q.fillRect(x+i,Y+j,1,1)});x+=n}}
 if(edge)for(const [i,j] of [[0,1],[2,1],[1,0],[1,2],[0,0],[2,2],[0,2],[2,0]])put(i,j,edge);put(1,1,col)
 if(wordArt.size>400)wordArt.clear();wordArt.set(key,c);return c
}
function txt(str,x,y,col=white,a='center',edge=ink){const c=word(String(str),col,edge);C.drawImage(c,Math.round(x-(a==='center'?c.width/2:a==='right'?c.width-1:1)),Math.round(y-7))}
// 小さな数字 (3×5)
function tiny(n,x,y,col=white,a='center',edge=ink){
 const s=String(n),q=s.length*4-1;x=Math.round(x-(a==='center'?q/2:a==='right'?q:0));y=Math.round(y-2)
 for(const [i,j,c] of [[-1,0,edge],[1,0,edge],[0,-1,edge],[0,1,edge],[0,0,col]]){C.fillStyle=c;[...s].forEach((ch,k)=>digit[+ch].forEach((row,Y)=>{for(let X=0;X<3;X++)if(row>>(2-X)&1)C.fillRect(x+4*k+X+i,y+Y+j,1,1)}))}
}

function face(color,...a){
 if(a.some(i=>i[2]<.1))return
 fillDots(C,color,a)
}
function segment(a,b,col,r=1,dash=null){if(a[2]>0&&b[2]>0)line(a[0],a[1],b[0],b[1],col,r,dash)}
function spot(a,c,r=2){dot(a[0],a[1],c,r)}
function block(p,x,y,z,X,Y,Z,colors,cs,sn){
 const A=p(x,y,z),B=p(X,y,z),E=p(x,Y,z),F=p(X,Y,z),
 G=p(x,y,Z),J=p(X,y,Z),K=p(x,Y,Z),M=p(X,Y,Z)
 face(colors[0],...(cs>=0?[G,J,M,K]:[A,B,F,E]))
 face(colors[1],...(sn>=0?[B,J,M,F]:[A,G,K,E]))
 face(colors[2],E,F,M,K)
}

const roomTex=document.createElement('canvas')
function base(r,at){
 const {p,baseX,station,cs,sn,baseK}=r
 let [x,y,d,s]=p(...station)
 if(d<.15||x<-s*6||x>W+s*6)return
 if(cs>0){
  // Project A's entire near window on the same plane as the base.
  if(roomTex.width!==w||roomTex.height!==h){roomTex.width=w;roomTex.height=h}
  if(roomTex.frame!==Math.floor(at*6)||roomTex.size!==w){D=roomTex.getContext('2d');D.clearRect(0,0,w,h);room(false,at);D=P;roomTex.frame=Math.floor(at*6);roomTex.size=w}
  let k=s/(r.far*8)
  C.drawImage(roomTex,Math.round(x-W*.5*k),Math.round(y-H*.46*k),Math.round(W*k),Math.round(H*k))
 }else{
  const windowX=baseX
  const g=1+.9*S.bz,lead=S.bz?-5.6*(1-baseK):0,Y=y=>1.5+(y-1.5)*g+.6*S.bz
  function quad(a,b,c,e,col){a=(a*baseK+lead)*g;c=(c*baseK+lead)*g;b=Y(b);e=Y(e);face(col,p(windowX+a,b,21),p(windowX+c,b,21),p(windowX+c,e,21),p(windowX+a,e,21))}
  for(const [a,b,c,e,col] of [[-5.6,-.95,5.6,-.3,'#6b6384'],[-5,-1.5,5.1,-.9,'#544d6c'],[-3.9,-2,4.2,-1.45,'#413b56'],[-2.2,-2.4,2.6,-1.95,'#322d44'],[-4.4,-.75,-3,-.5,'#4a4460'],[2,-.8,3.1,-.55,'#4a4460'],[-1,-1.35,.2,-1.1,'#413b56']])quad(a,b,c,e,col)
  if(S.baseGhost){const a=p(windowX-5.6*g,Y(-2.4),21),b=p(windowX+5.6*g,Y(3.72),21);r.box=[a[0],b[1],b[0]-a[0],a[1]-b[1]]}
  quad(-5,1.31,5,1.72,'#708eaf')
  for(let i of [-4.9,1.4]){
   quad(i,.58,i+3.5,2.5,'#182c47');quad(i,2.38,i+3.5,2.58,'#e49765')
   for(let j=0;j<5;j++)quad(i+.07+j*.69,.7,i+.62+j*.69,2.25,'#416091')
  }
  quad(-.56,-.48,.56,3.72,'#62768d');quad(-.29,2.7,.25,4,'#9cacc6')
  quad(-1.52,.34,1.52,2.89,'#503744');quad(-1.4,.45,1.4,2.76,'#c77f5b')
  quad(-1.21,.82,1.21,2.47,'#ffce87');quad(-1.1,.89,1.1,2.27,'#88453f')
  quad(-.93,.89,-.31,1.55,'#b74e3e');quad(-.83,1.47,-.37,2.04,'#35283b');quad(-.52,1.56,-.35,1.82,'#ffac74')
  quad(.48,.89,.83,1.23,'#ffe7af')
 }
}

// 船長。基地の窓ぎわの人と同じ描き方で、色だけ船の青。頭の大きさ、髪、横顔、ヘッドセット、えりもそろえてある。
// 遠く・中くらい・近くを1粒ずつ描いてある。slim は縮んだ船に乗っているときの遠くの姿。
const crewInk={K:'#0c0d21',h:'#263055',l:'#405581',s:'#83eadf',S:'#b75f50',r:'#ffb176',e:'#ffce86',f:'#914749',g:'#ed9765',u:'#91c8cf',U:'#304f6a',t:'#5e9aac',c:'#1e324e',b:'#1b293e',v:'#3f6d8e'}
const crewArt={
near:`
............KKKKKKKKKKKK........
..........KKKKKKKKKKKKKKK.......
........KKKKhhhhllllhssssK......
.......KKhhhlllllKKllssssKK.....
......KKhhlllllllKKllllllhKK....
.....KKhhlllllhllKKhhllllssK....
.....KhhllllhhhllKKhhhhhlssK....
....KhhllllhhhhllKKhhhhhhhhsK...
...KhhlllhhhhhhhlKKhhhhhhhhsK...
..KhhhhhhhhhhhhhlKKhhhhhhSSsK...
..KhhhhhhhhhhhhhlKKhhhhhhSSKKK..
..KhhhhhhhhhhhhhhKKKKKKhSSSSKK..
..KhhhhhhhhhhhhhhKlllllhSSSSKK..
.KhhhhhlhhhhhlhhhKllsssSSSSSK...
.KhhhhhlhhhhhlhhhKllsssSSSSSK...
..KhhhhhhhlhhhhllKllsssSKKrrK...
..KKhhhhhhlhhhhllKllsssSSrrrSK..
...KhhhhhhlhhhhllKllsssSSrreeKK.
...KhhhhhhhhhhhhhKlllllSSrrrKK..
...KhhhhhhhhhhhhhKKKKKKSSrrrK...
....KhhhhhhhhhhhhhhSSSSSSSSK....
.....KhhhhhhhhhhhSSSSSSSSKK.....
......KhhhhhhhhSSSSSSSSSSK......
......KKhhKhhhKKKKSSSSSSKK......
.......KKKKKhhKKKKKKKSSKK.......
......KKKKKKKKfgggKKKK..........
......KKKKKKKKKKKKKKKK..........
......KuuuuuuuuuuuuuK...........
.....KKuuuuuuuuuuuuuKK..........
.....KKuuusssssssssssKK.........
...KKKKKKKsssssssssssKK.........
....KKKKKKKKKKKKKKKKKKKK........
....KUUccccUUUUttttttUKK........
...KUccccccUttttttttttUKK.......
...KccccccUttttttttttssUK.......
...KcccccKUttttttttKUUUUsK......
...KcccccKUUUUUUUttKUUUUsK......
...KcccccKUUUUUUUUUKUbbbsK......
...KcccccKUUUUUUUUUKUbsbUK......
...KcccccKUUUUUUUUUKUbbbUK......
...KcccccKcUUUUUUUUKUUUUUK......
...KcccccKcUUUUUUUKUUUUUsK......
...KcccccKcUUUUUUUKUUUUUsK......
...KcccccKccUUUUUUKUUUUUsK......
....KccccKccUUUUUUKUUUUUUK......
....KccccKccUUUUUUKUUUUUUK......
....KccccKccUUUUUUKUUUUUUK......
....KbbbbKuuuuuuuuKbbbssbK......
....KccccKssssssssKUUUUUUK......
....KcccccKSSrrrrKUUUUUUUK......
....KcccccKSSSrrrKUUUUUUUK......
....KcccccKKSSSKKcUUUUUUUK......
....KcccccccKKKcccUUUUUUUK......
....KccccccccccKcUUUUUUUUK......
....KccccccccccKcUUUUUUUUK......
....KccccccccccKcUUUUUUUUK......
....KccccccccccKcUUUUUUUUK......
....KccccccccccKcUUUUUUUUK......
....KccccccccccKcUUUUUUUUK......
....KKKKKKKKKKKKKKKKKKKKKK......
....KttuuuuuuuKKttuuuuuuuK......
....KttuuuuuuuuKttuuuuuuuuKK....
....KttttttttttKttttttttttttK...
....KKKKKKKKKKKKKKKKKKKKKKKKK...`,
small:`
....KKKKKK........
..KKhhllhssK......
.KhhllllKllhsK....
.KhlllhhKllhhsK...
KhhlhhhhKhhhhhs...
KhhhhhhhKhhhhSKK..
KhhhhhhKKKKKSSSK..
KhlhhlhKllssSSSK..
KhhhhhhKllssKKrK..
.KhlhhhKllssSrrrK.
.KhhhhhKKKKKSrrK..
..KhhhhhhhSSSSSK..
..KhhhhhSSSSSSK...
...KKhKKKKSSKK....
...KuuuuuuuK......
...KussssssK......
..KKKKKKKKKKK.....
.KUUccccctttUK....
.KUcccccctttssK...
.KUccKcccUKKUUK...
.KUccKccUUKbbsK...
.KUccKccUUKbssK...
.KUccKccUUKUUsK...
.KKccKuuuuKUUUK...
..KccKSrrrKUUK....
..KKKKKKKKKKKK....
...KccccKUUUK.....
...KccccKUUUK.....
...KccccKUUUK.....
...KKKKKKKKKK.....
...KuuuuKuuuuK....
...KKKKKKKKKKK....`,
far:`
..hll....
.hllhhs..
hhlhhhhs.
hhhhhhSS.
hhhllsKr.
hhhllsSrr
.hhhSSSS.
..hhSS...
..usss...
.UUUtttt.
UUUvvvvvs
UUvvUvsvs
.UvvUvvv.
.UUrUvvv.
.UUU.vvv.
.uuu.uuuu`,
slim:`
.hl..
hllhs
hhhhS
hlsKr
hlsSr
hhSSS
.uss.
UUttt
UUvvv
UvUvs
UvUvs
.rUv.
.U.v.
.U.v.
.U.v.
.u.uu`}
const crewSprite=size=>paint('crew'+size,...(rows=>[rows[0].length,rows.length,()=>rows.forEach((row,j)=>[...row].forEach((ch,i)=>{if(ch!=='.')rect(row.length-1-i,j,1,1,crewInk[ch])}))])(crewArt[size].trim().split('\n')))
// 船の中から見るときは、基地の窓ぎわの人と左右対称に、右下の手前に立つ。
const crewTop=()=>Math.round(H*.7)
function astronaut(r){
 const {p,B}=r,seat=ease((S.q-.55)/.45)
 const [X,Y,d,s]=p(...B),high=1.38*s
 if(d<=.2||high<6||high>160)return
 const k=mix(r.scale,1,Math.abs(r.sn)),slim=high<20&&k<.8,mid=high>=30&&high<41,c=crewSprite(slim?'slim':high<20?'far':high<30?'small':'near'),n=slim?5:Math.max(2,Math.round(c.width*k*(mid?.72:1))),tall=Math.round(c.height*(mid?.72:1)),x=mix(X,W*.87,seat),y=mix(Y,crewTop()+tall-1,seat)
 face('#040a1988',...[[.46,0],[.28,.25],[-.28,.25],[-.46,0],[-.28,-.25],[.28,-.25]].map(([i,j])=>{const a=p(B[0]+i,B[1],B[2]+j);return [a[0]+x-X,a[1]+y-Y,a[2]]}))
 C.drawImage(c,Math.round(x)-Math.round(n/2),Math.round(y)-tall+1,n,tall)
}
function vessel(r,m,at){
 const {p,mid,cs,sn,floor}=r
 const half=3.5,lo=mid-half,hi=mid+half,z0=-3.52,z1=1.08
 const navy=['#203552','#19243d','#38546e'],steel=['#7698b3','#395771','#c3deeb'],ice=['#ace9ee','#548a9c','#d7fff5'],fire=['#c55643','#843543','#ff9f6e']
 const box=(a,b,c,x,y,z,cols)=>block(p,a,b,c,x,y,z,cols,cs,sn)
 const rail=(z,front)=>{
  for(let x of [lo,hi]){
   box(x-.09,floor,z-.06,x+.09,3.54,z+.06,navy)
   box(x-.05,.34,z-.08,x+.05,.94,z+.08,fire)
   box(x-.05,2.08,z-.08,x+.05,3.23,z+.08,ice)
  }
  box(lo-.12,3.36,z-.12,hi+.12,3.69,z+.12,steel)
  box(lo,3.32,z-.09,hi,3.36,z+.09,ice)
  box(lo-.12,floor-.25,z-.12,hi+.12,floor,z+.12,steel)
  for(let j=0;j<8;j++){
   let a=lo+2*half*(j+.25)/8
   box(a,3.44,z-.14,a+half*.105,3.54,z+.14,j===1?fire:navy)
  }
 }
 function end(x,sign){
  // Keep the near wall cut away as the camera passes around the bay.
  C.save();C.globalAlpha*=1-ease(sn*sign*2.5)
  const part=(a,b,c,i,j,k,col)=>box(Math.min(x+a*sign,x+i*sign),b,c,Math.max(x+a*sign,x+i*sign),j,k,col)
  if(sign===1){
   part(0,-.4,-3.46,.63,3.43,1,steel);part(.55,-.16,-3.02,1.2,2.94,.85,steel)
   part(1.1,.13,-2.78,1.63,2.25,.66,steel)
   part(.23,1.26,-3.1,1.44,2.19,1.02,navy)
   part(.24,1.92,-3.16,1.27,2.08,1.04,ice);part(.17,.21,-3.13,1.17,.48,1.04,fire)
  }else{
   for(let y of [.2,2.18]){
    if(S.thrust)part(.5,y+.18-.1*(S.thrust-1),-2.35,.98+(1+Math.sin(at*10)*.15)*S.thrust,y+.55+.1*(S.thrust-1),.1,ice)
    part(0,y,-3,.98,y+.77,.94,navy);part(.56,y+.04,-3.04,.82,y+.74,.97,fire)
    part(.14,y+.5,-3.06,.49,y+.69,.99,steel)
   }
  }
  C.restore()
 }
 const far=cs>0?z0:z1,nearZ=cs>0?z1:z0
 C.save();C.globalAlpha*=ease(Math.abs(cs)*2)
 face(cs>0?'#05163582':'#05163520',p(lo,floor,far),p(hi,floor,far),p(hi,3.4,far),p(lo,3.4,far));C.restore()
 C.save();C.globalAlpha*=.16+.84*ease(Math.abs(cs)*2);rail(far,false);C.restore()
 box(lo,floor-.3,z0,hi,floor,z1,navy)
 for(let j=0;j<=9;j++){
  let x=lo+(hi-lo)*j/9
  segment(p(x,floor,z0),p(x,floor,z1),'#54819a80')
 }
 for(let z of [-2.68,-1.6,-.52,.56])segment(p(lo,floor,z),p(hi,floor,z),'#87b4cd88')
 for(let x of [lo,hi])segment(p(x,3.5,z0),p(x,3.5,z1),'#99c7d8',1)
 end(lo,-1);end(hi,1)
 C.save();C.globalAlpha*=1-.84*ease(sn*2)
 rail(nearZ,true);C.restore()
 // The optical table, vertical posts and mirrors all use the same local origins.
 if(cs>=0)astronaut(r)
 box(-3.43,floor,-.23,3.43,-.09,.23,navy)
 box(-3.49,-.10,-.25,3.49,0,.25,['#395771','#24384f','#152338'])
 box(-.32,0,-.12,.32,.075,.12,ice)
 for(let a of [-.37,.37])segment(p(a,0,-.16),p(a,3,-.16),'#659eb57a',1)
 box(-.53,3,-.12,.53,3.18,.12,steel)
 for(let x of [-3,3])box(x-.05,0,-.16,x+.05,.59,.16,fire)
 if(cs<0)astronaut(r)
}


// 案内役のロボット、ピコ。体はふたつ。基地は橙、船は水色。
// 遠く・近く・大写しの3つを別々に描いてあり、どれも引きのばさない。
const picoArt={},tint=home=>home?['#ffb45e','#b8632f','#ffe0ae']:['#6fe6ff','#2f8fb0','#d3faff']
function paint(key,W,H,fn){if(picoArt[key])return picoArt[key];const c=document.createElement('canvas'),keep=D,t=T;c.width=W;c.height=H;D=c.getContext('2d');T=null;fn();D=keep;T=t;return picoArt[key]=c}
const skin='#eef6ff',shade='#a9bfd8',vis='#14233c'
// 近くのピコ 22×26
function picoSprite(where,mood,blink){return paint('m'+where+mood+blink,22,26,()=>{
 const [a,b]=tint(where==='base'),up=mood==='!'
 rect(10,1,2,5,shade);rect(9,0,4,3,a);rect(10,0,1,1,'#fff')
 rect(4,5,14,13,ink);rect(3,7,16,9,ink);rect(5,6,12,11,skin);rect(4,8,14,7,skin);rect(5,15,12,2,shade)
 rect(5,8,12,6,vis);rect(2,9,2,4,a);rect(18,9,2,4,a)
 if(blink){rect(7,11,2,1,a);rect(13,11,2,1,a)}
 else if(up){rect(7,9,2,4,a);rect(13,9,2,4,a);rect(10,12,2,2,'#ff8fa8')}
 else{rect(7,9,2,3,a);rect(13,9,2,3,a);rect(7,9,1,1,'#fff');rect(13,9,1,1,'#fff');rect(10,12,2,1,a)}
 rect(6,18,10,6,ink);rect(7,18,8,5,skin);rect(9,19,4,2,a);rect(7,22,8,1,shade)
 rect(4,up?15:18,2,4,b);rect(16,up?15:18,2,4,b);rect(7,24,3,2,b);rect(12,24,3,2,b)
})}
// 遠くのピコ 11×14
function picoFar(where,up){return paint('s'+where+up,11,14,()=>{
 const [a,b]=tint(where==='base')
 rect(5,0,1,1,a);rect(5,1,1,2,shade);rect(1,3,9,6,ink);rect(2,2,7,7,skin);rect(1,4,9,4,skin);rect(2,4,7,3,vis);rect(3,5,1,1,a);rect(7,5,1,1,a);rect(2,8,7,1,shade)
 rect(3,9,5,3,skin);rect(4,10,3,1,a);rect(3,12,2,2,b);rect(6,12,2,2,b);rect(1,up?8:10,1,2,b);rect(9,up?8:10,1,2,b)
})}
// 大写しのピコ 66×84
function picoClose(where,mood){return paint('l'+where+mood,66,84,()=>{
 const [a,b,l]=tint(where==='base'),mid='#cfddf0',dark='#7f97b8'
 const round=(x,y,W,H,c,r=3)=>{for(let j=0;j<r;j++){const q=[3,2,1][j+3-r];rect(x+q,y+j,W-2*q,1,c);rect(x+q,y+H-1-j,W-2*q,1,c)}rect(x,y+r,W,H-2*r,c)}
 // アンテナ
 round(28,0,10,10,ink);round(29,1,8,8,a);rect(31,2,2,2,'#fff');rect(33,6,3,2,b);rect(31,10,4,6,ink);rect(32,10,2,6,mid)
 // 耳
 for(const x of [2,55]){round(x,28,9,18,ink);round(x+1,29,7,16,a,2);rect(x+(x<9?1:6),33,2,9,b);rect(x+3,31,2,2,l)}
 // 頭
 round(8,15,50,43,ink);round(9,16,48,41,skin);rect(10,48,46,6,mid);rect(11,54,44,2,shade);rect(53,20,3,30,mid);rect(55,21,1,28,shade);rect(13,18,20,1,'#fff')
 for(let x=10;x<56;x+=2)rect(x,47,1,1,mid)
 // 顔の画面
 round(13,22,40,26,'#0a1428');round(14,23,38,24,vis);rect(15,25,36,6,'#1d3253');for(let i=0;i<5;i++)rect(44-i,25+i,3,1,'#35507c')
 const eye=(x,y,W,H,c)=>round(x,y,W,H,c,1)
 if(mood==='panic'||mood==='shock'){
  if(mood==='shock'){rect(15,24,36,5,'#35478a');for(let x=17;x<50;x+=4)rect(x,29,1,4,'#35478a')}
  for(const x of [18,38]){eye(x-1,29,11,11,ink);eye(x,30,9,9,'#fff');rect(x+4,34,2,2,vis)}
  round(28,mood==='panic'?39:40,10,mood==='panic'?7:6,'#ff5f80',2);rect(30,43,6,2,'#ffb0bf')
  for(const [x,y] of mood==='panic'?[[5,18],[60,15],[62,24]]:[[61,18]]){rect(x+1,y,1,2,'#a8e6ff');rect(x,y+2,3,3,'#7fd4ff');rect(x+1,y+5,1,1,'#4ba5e0')}
 }else if(mood==='cry'){
  for(let i=0;i<4;i++){rect(18+2*i,29+i,2,2,a);rect(18+2*i,36-i,2,2,a);rect(46-2*i,29+i,2,2,a);rect(46-2*i,36-i,2,2,a)}
  round(28,38,10,8,'#ff5f80',2);rect(30,43,6,2,'#ffb0bf')
  for(const x of [18,44]){rect(x,39,4,19,'#7fd4ff');rect(x+1,39,1,19,'#d8f5ff');rect(x-1,57,6,3,'#7fd4ff')}
 }else{
  for(const x of [18,38])for(let i=0;i<9;i++){const y=33-[0,2,3,4,4,4,3,2,0][i];rect(x+i,y,1,3,a)}
  round(26,37,14,8,'#ff6f8c',2);rect(28,37,10,2,'#fff');rect(16,38,5,2,'#ff8fa8');rect(45,38,5,2,'#ff8fa8')
 }
 // 体と手
 rect(28,58,10,3,ink);rect(29,58,8,3,shade);round(17,60,32,26,ink);round(18,61,30,25,skin);rect(44,64,3,20,mid);round(26,65,14,9,ink,2);round(27,66,12,7,a,1);rect(29,67,4,1,l)
 for(const x of [7,50]){round(x,mood==='smile'?56:60,9,13,ink,2);round(x+1,mood==='smile'?57:61,7,11,b,2);rect(x+2,mood==='smile'?58:62,2,5,a)}
})}
// x,y は足もと。wide は横の縮み。
function pico(where,x,y,far,wide,mood,at,flip){
 const up=mood==='!',hop=up&&!calm?Math.round(Math.abs(Math.sin(at*5))*(far?1:2)):0,c=far?picoFar(where,up):picoSprite(where,mood||'',!mood&&at%4<.14),n=Math.max(2,Math.round(c.width*wide))
 C.save();C.translate(Math.round(x),Math.round(y)-hop);if(flip)C.scale(-1,1);C.drawImage(c,-Math.round(n/2),-c.height,n,c.height);C.restore()
}
// 大きな数字の時計。秒は整数だけを出す。
const digit=[[7,5,5,5,7],[2,6,2,2,7],[7,1,7,4,7],[7,1,7,1,7],[5,5,7,1,1],[7,4,7,1,7],[7,4,7,5,7],[7,1,1,1,1],[7,5,7,5,7],[7,5,7,1,7]]
function board(x,y,n,label,col){
 const str=String(Math.floor(n+1e-6)),a=32,b=28
 x=Math.round(clamp(x,a/2+2,W-a/2-2)-a/2);y=Math.round(clamp(y,b/2+2,H-b/2-2)-b/2)
 C.fillStyle=ink;C.fillRect(x-2,y-2,a+4,b+4);C.fillStyle=col;C.fillRect(x-1,y-1,a+2,b+2);C.fillStyle='#07111f';C.fillRect(x,y,a,b)
 txt(label,x+a/2,y+7,col)
 let X=x+18-(str.length*8-2)+1;C.fillStyle='#fffbe9';for(const ch of str){digit[+ch].forEach((row,j)=>{for(let i=0;i<3;i++)if(row>>(2-i)&1)C.fillRect(X+2*i,y+15+2*j,2,2)});X+=8}
 txt('秒',x+26,y+21,'#dfe9f7')
}
function bubble(x,y,str,col){
 const a=wide(str)+8,X=Math.round(clamp(x,a/2+2,W-a/2-2)-a/2),Y=Math.round(y)-7,t=Math.round(clamp(x,X+5,X+a-5))
 C.fillStyle=ink;C.fillRect(X-2,Y-2,a+4,18);C.fillStyle=col;C.fillRect(X-1,Y-1,a+2,16);C.fillRect(t-2,Y+15,4,2);C.fillRect(t-1,Y+17,2,1);C.fillStyle='#fffdf4';C.fillRect(X,Y,a,14)
 txt(str,X+a/2,Y+7,'#1a2135','center','')
}
