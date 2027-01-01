// 作品ごとの「影の図」。画面の写しではなく、作品の数学から毎回計算する。
// 図は中心 (0,0)、半径およそ1。d は奥行き (-1 壁側 .. 1 手前)。赤い部品は一つの図に一つのまとまりだけ。
//   pen.bead(x,y,d,半径,赤)  pen.wire(x,y,d, X,Y,D, 太さ,赤)  pen.plate([[x,y]×4],d,濃さ,赤)
// 新しい作品は、ここに関数を一つ足し、works.js に一行足す。
(function(root){
const old=typeof module!=='undefined'?require('./figures-corridor.js'):root.Figures
const {sin,cos,PI,hypot,floor,min,max,abs,exp,log,sqrt,round}=Math,tau=2*PI
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t,S=t=>(t=clamp(t),t*t*(3-2*t))
const rnd=n=>{const x=sin(n*127.1+3.7)*43758.5453;return x-floor(x)}
const range=(n,f)=>Array.from({length:n},(_,i)=>f(i))
// よく使う部品
const path=(pen,pts,w,red)=>{for(let i=1;i<pts.length;i++)pen.wire(...pts[i-1],...pts[i],w,red)}
const ring=(pen,x,y,d,r,w,red,n=28)=>path(pen,range(n+1,i=>[x+r*cos(i/n*tau),y+r*sin(i/n*tau),d]),w,red)
const box=(pen,x,y,w,h,d,ink,red)=>pen.plate([[x-w,y-h],[x+w,y-h],[x+w,y+h],[x-w,y+h]],d,ink,red)
const frame=(pen,x,y,w,h,d,t,red)=>path(pen,[[x-w,y-h,d],[x+w,y-h,d],[x+w,y+h,d],[x-w,y+h,d],[x-w,y-h,d]],t,red)
const tri=(pen,a,b,c,d,ink,red)=>pen.plate([a,b,c,[(a[0]+c[0])/2,(a[1]+c[1])/2]],d,ink,red)
const delta=(pen,x,y,r,d,ink,red)=>tri(pen,[x-r,y-r*.75],[x+r,y-r*.75],[x,y+r],d,ink,red)
const arrow=(pen,x,y,d,X,Y,D,w,red,h=.1)=>{pen.wire(x,y,d,X,Y,D,w,red);const a=Math.atan2(Y-y,X-x);for(const s of [-.5,.5])pen.wire(X,Y,D,X-h*cos(a+s),Y-h*sin(a+s),D,w,red)}
const wave=(i,t)=>.8*sin(i*1.9+t*.13) // 部品ごとにばらけた奥行き

/* ---------- 模様 ---------- */
function mirrors(t,pen){ // 三つの鏡: 表向きの三角形と裏向きの三角形が交互に並ぶ
 const s=.25,h=s*.866,hot=floor(t/1.1)%14,walk=[[0,0],[0,1],[1,0],[1,1],[2,0],[1,1],[1,0],[0,1],[0,0],[-1,1],[-1,0],[-2,1],[-1,0],[-1,1]][hot]
 for(let r=-4;r<4;r++)for(let c=-5;c<=5;c++)for(const up of [0,1]){
  const x=(c+r/2+(up?.5:0))*s,y=(r+.5)*h
  if(hypot(x,y)>.95)continue
  const red=walk[0]===c&&walk[1]===up&&r===0
  if(!up||red){const k=.47*s;tri(pen,up?[x-k,y+h*.45]:[x-k,y-h*.45],up?[x+k,y+h*.45]:[x+k,y-h*.45],up?[x,y-h*.45]:[x,y+h*.45],.7*sin(r*1.3+c*.7+t*.2),.85,red)}
 }
}
const flips=[[0,0],[2,0],[1,1],[0,2],[2,2],[1,1]]
function dominoes(t,pen){ // 4×4 の盤。2×2 のまとまりだけが縦横を組み替える
 const u=t/1.8,n=floor(u),e=S((u-n)*2)
 const q=[[0,0],[2,0],[0,2],[2,2]]
 q.forEach(([x,y],i)=>{const now=n%4===i,k=floor((n-i+3)/4)+(now?0:0),turn=(now?k+e-1:k)*PI/2+i*PI/2,cx=(x-1)*.45,cy=(y-1)*.45
  for(const s of [-1,1]){const ca=cos(turn),sa=sin(turn),P=(a,b)=>[cx+(a*ca-b*sa),cy+(a*sa+b*ca)]
   pen.plate([P(s*.225-.195,-.42),P(s*.225+.195,-.42),P(s*.225+.195,.42),P(s*.225-.195,.42)],.6*sin(i*2+s),.9,now&&s>0)}})
}
function corners(t,pen){ // 向かい合う角を抜いた盤
 const s=.3
 for(let i=0;i<6;i++)for(let j=0;j<6;j++){if((i===0&&j===0)||(i===5&&j===5))continue
  if((i+j)%2)box(pen,(i-2.5)*s,(j-2.5)*s,.14,.14,.2*sin(i+j),.5)}
 frame(pen,0,0,.93,.93,-.3,.008)
 const k=floor(t/2)%4;box(pen,[-.3,.3,.6,-.6][k],[.15,-.45,.45,-.15][k],.13,.28,.9,.96,1)
}
const minos=[[[0,0],[1,0],[2,0],[3,0]],[[0,0],[1,0],[0,1],[1,1]],[[0,0],[1,0],[2,0],[1,1]],[[0,0],[1,0],[2,0],[2,1]],[[0,0],[1,0],[1,1],[2,1]]]
function minoes(t,pen){
 minos.forEach((m,i)=>{const a=i/5*tau+PI/2,cx=.64*cos(a),cy=.64*sin(a),mx=m.reduce((s,p)=>s+p[0],0)/4,my=m.reduce((s,p)=>s+p[1],0)/4
  const u=t/3+i*.2,turn=(floor(u)+S((u%1)*2.5))*PI/2,ca=cos(turn),sa=sin(turn),s=.17
  for(const p of m){const P=(x,y)=>{x=(p[0]-mx+x)*s;y=(p[1]-my+y)*s;return [cx+x*ca-y*sa,cy+x*sa+y*ca]};pen.plate([P(-.45,-.45),P(.45,-.45),P(.45,.45),P(-.45,.45)],wave(i,t),.94,i===2)}})
}
function lattice(t,pen){ // 格子点と三角形
 const s=.27,A=[-3,-3],B=[3,-2],C=[round(1.5*sin(t*.35)),3],P=[A,B,C]
 const side=(p,q,x,y)=>(q[0]-p[0])*(y-p[1])-(q[1]-p[1])*(x-p[0])
 for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){const v=[side(A,B,i,j),side(B,C,i,j),side(C,A,i,j)],inside=v.every(x=>x>0);pen.bead(i*s,j*s,wave(i*7+j,t),inside?.052:.02)}
 path(pen,[...P,A].map(p=>[p[0]*s,p[1]*s,.1]),.016);pen.bead(C[0]*s,C[1]*s,.2,.07,1)
}
function weave(t,pen){ // 横ずらしと縦ずらし
 const a=.55*sin(t*.4),b=.45*sin(t*.4-1.2)
 for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
  const P=(u,v)=>{let x=i+u,y=j+v;x+=a*y;y+=b*x;return [x*.33,y*.33]};const c=P(0,0);if(hypot(...c)>1.02)continue
  pen.plate([P(-.4,-.4),P(.38,-.12),P(.4,.4),P(-.12,.38)],wave(i*5+j,t),.9,!i&&!j)}
}
function seed(t,pen){ // 一本の線を回し、鏡に映す
 const g=u=>{const r=.12+.84*u;return [r,.22*sin(u*5+t*.5)*u+.05]}
 for(let k=0;k<6;k++)for(const m of [-1,1]){const a=k*tau/6,pts=range(11,i=>{const [x,y]=g(i/10),Y=y*m;return [x*cos(a)-Y*sin(a),x*sin(a)+Y*cos(a),.7*sin(i*.4+k)]})
  path(pen,pts,.014,!k&&m>0);pen.bead(...pts[10],.035,!k&&m>0)}
}
function spectrum(t,pen){ // 一つの形を、回転での変わり方が違う五つに分ける
 const amp=[.3,.16,.13,.1,.08],ph=i=>t*(.2+.07*i)
 const curve=(f,x,y,s,w,d,red)=>path(pen,range(41,i=>{const a=i/40*tau,r=s*f(a);return [x+r*cos(a),y+r*sin(a),d]}),w,red)
 curve(a=>1+amp.reduce((v,q,k)=>v+(k?q*1.6*cos(k*a+ph(k)):0),0),0,0,.34,.02,.3,1)
 for(let k=0;k<5;k++){const a=k/5*tau+PI/2;curve(b=>1+(k?.36*cos(k*b+ph(k)):0),.76*cos(a),.76*sin(a),.155,.011,wave(k,t))}
}
/* ---------- 数 ---------- */
function bars(t,pen){ // 前の二本をつないで次の一本
 const f=[1,1,2,3,5,8,13],k=(t%11)/1.2+1.5,s=.142
 f.forEach((n,i)=>{const e=i<2?1:S((k-i)*1.5);if(e<.01)return;const y=.84-i*.28
  if(i<2)return box(pen,-.92+s*n/2,y,s*n/2-.008,.09,wave(i,t),.9)
  const a=f[i-2],b=f[i-1];box(pen,-.92+s*a*e/2,y,max(.002,s*a*e/2-.008),.09,wave(i,t),.9);box(pen,-.92+s*a+s*b*e/2,y,max(.002,s*b*e/2-.008),.09,wave(i+4,t),.58,i===6)})
}
function euclid(t,pen){ // 長い棒に短い棒を重ね、はみ出しを残す
 const rows=[[21,15],[15,6],[6,3]],s=.088,hot=floor(t/2)%3
 rows.forEach(([a,b],i)=>{const y=.62-i*.62,n=floor(a/b);box(pen,-.92+a*s/2,y+.11,a*s/2,.085,-.4,.5)
  for(let j=0;j<n;j++)box(pen,-.92+(j+.5)*b*s,y-.11,b*s/2-.01,.085,wave(i+j,t),.95)
  const r=a-n*b;if(r)box(pen,-.92+(n*b+r/2)*s,y-.11,r*s/2-.01,.085,.8,.95,hot===i||(hot===2&&i===1))})
}
function radix(t,pen){ // 三つ集まると一つの粒になる、の入れ子
 const c=S(.5+.9*sin(t*.35)),tr=k=>[cos(k*tau/3+PI/2),sin(k*tau/3+PI/2)]
 for(let i=0;i<27;i++){const a=tr(i%3),b=tr(floor(i/3)%3),e=tr(floor(i/9)),x=.56*e[0]+.25*b[0]+.1*a[0],y=-.12+.56*e[1]+.25*b[1]+.1*a[1]
  pen.bead(mix((rnd(i)-.5)*1.8,x,c),mix((rnd(i+40)-.5)*1.8,y,c),wave(i,t),.048,i<3)}
 if(c>.5)for(let i=0;i<9;i++){const b=tr(i%3),e=tr(floor(i/3));ring(pen,.56*e[0]+.25*b[0],-.12+.56*e[1]+.25*b[1],-.3,.185,.008*(c*2-1),0,14)}
}
/* ---------- 空間 ---------- */
const turn3=(x,y,z,a,b)=>{const X=x*cos(a)+z*sin(a),Z=z*cos(a)-x*sin(a);return [X,y*cos(b)-Z*sin(b),y*sin(b)+Z*cos(b)]}
function saddle(t,pen){ // 二方向の曲がり方。足すと同じ数でも、形は違う
 const a=.55*sin(t*.45),f=(x,y)=>(.25+a)*x*x+(.25-a)*y*y-.25,P=(x,y)=>{const q=turn3(x,f(x,y),y,.6+t*.1,.6);return [q[0]*.74,q[1]*.9,q[2]*.7]}
 for(let i=-4;i<=4;i++){const u=i/4,red=i===0;path(pen,range(13,j=>P(u,j/6-1)),red?.02:.006,red);path(pen,range(13,j=>P(j/6-1,u)),red?.018:.006)}
}
function carry(t,pen){ // 球の上の三角形を一周する矢印
 const P=(a,b)=>{const q=turn3(cos(a)*cos(b),sin(b),sin(a)*cos(b),.5+t*.08,.35);return q.map(v=>v*.93)}
 for(let i=1;i<6;i++)path(pen,range(25,j=>P(j/24*tau,(i/6-.5)*PI)),.0035)
 ring(pen,0,0,0,.93,.007)
 const u=(t/2.4)%3,s=1.25,leg=min(2,floor(u)),k=u-leg
 path(pen,range(13,i=>P(i/12*s,0)),.018);path(pen,range(13,i=>P(s,i/12*PI/2)),.018);path(pen,range(13,i=>P(0,i/12*PI/2)),.018)
 const at=[[k*s,0],[s,k*PI/2],[0,(1-k)*PI/2]][leg],p=P(...at)
 const dir=leg<2?P(at[0],at[1]+.3):P(at[0]+ .25*cos(s)/max(.12,cos(at[1])),at[1]+.25*sin(s)*.8)
 const d=dir.map((v,i)=>v-p[i]),n=.3/max(.1,hypot(...d));arrow(pen,...p,p[0]+d[0]*n,p[1]+d[1]*n,p[2]+d[2]*n,.022,1,.11)
}
function tube(t,pen){ // 光の束の断面が、向きごとに違う割合で広がる
 const e=x=>[.20+.28*(x+1)/2+.05*sin(t*.5),.20+.62*((x+1)/2)**1.3]
 const P=(x,a)=>{const [p,q]=e(x);return [x*.82+p*cos(a)*.42,q*sin(a),cos(a)*.9]}
 for(const x of [-1,-.33,.33,1])path(pen,range(25,i=>P(x,i/24*tau)),abs(x)===1?.014:.006)
 for(let i=0;i<16;i++)path(pen,range(7,j=>P(j/3-1,i/16*tau)),.006)
 const x=(t*.35%1)*2-1;path(pen,range(25,i=>P(x,i/24*tau)),.02,1)
}
const ball=range(150,i=>{const r=rnd(i)**(1/3),c=rnd(i+300)*2-1,a=rnd(i+600)*tau,s=sqrt(1-c*c);return [r*s*cos(a),r*c,r*s*sin(a)]})
function balls(t,pen){ // 半径は同じ。入る粒の数が違う
 for(const [x,n,o] of [[-.5,75,0],[.5,42,75]]){ring(pen,x,0,0,.45,.012);for(let i=0;i<n;i++){const q=turn3(...ball[i+o],t*.25,.3);pen.bead(x+q[0]*.41,q[1]*.41,q[2]*.9,.017)}}
 pen.wire(-.5,0,0,-.5+.45*cos(t*.3),.45*sin(t*.3),0,.014,1)
}
function slices(t,pen){ // 切る向きを傾けると、二本の道の開き方が変わる
 const a=.9*sin(t*.4),P=(x,z)=>{const q=turn3(x,z*sin(a),z*cos(a),.55,.5);return [q[0]*.72,q[1]*.72,q[2]*.7]}
 const c=[P(-1,-1),P(1,-1),P(1,1),P(-1,1)];pen.plate(c.map(p=>[p[0],p[1]]),-.1,.42);path(pen,[...c,c[0]],.008)
 const F=(x,z)=>{const q=turn3(x,0,z,.55,.5);return [q[0]*.72,q[1]*.72,q[2]*.7]},e=[F(-1,-1),F(1,-1),F(1,1),F(-1,1)];path(pen,[...e,e[0]],.005)
 for(const s of [-1,1])path(pen,range(13,i=>{const u=i/12;return P(-.85+u*1.7,s*(.55*u-.45*a*a*u*u))}),.02,s>0);pen.bead(...P(-.85,0),.05)
}
function glue(t,pen){ // 四つの盤を、色を合わせてつなぐ。最後の縫い目で一つずれる
 const k=3,c=range(4,i=>[.62*cos(i*PI/2+PI/4),.62*sin(i*PI/2+PI/4)]),spin=t*.12
 const pin=(i,j)=>{const a=j/k*tau+spin+i*.5;return [c[i%4][0]+.2*cos(a),c[i%4][1]+.2*sin(a),.7*sin(a+i)]}
 for(let i=0;i<4;i++){ring(pen,...c[i],0,.3,.011);for(let j=0;j<k;j++){pen.bead(...pin(i,j),.055);const n=(i+1)%4,to=pin(n,i===3?(j+1)%k:j);pen.wire(...pin(i,j),...to,i===3?.014:.007,i===3&&j===0)}}
}
function hexring(t,pen){ // 六つの粒の輪に、合わない一本だけが残る
 const u=t/1.5,hot=floor(u)%6,P=i=>[.8*cos(i/6*tau+PI/2),.8*sin(i/6*tau+PI/2),.6*sin(i*2.1+t*.2)]
 for(let i=0;i<6;i++){const a=P(i),b=P(i+1);if(i===hot)for(let j=0;j<5;j++){const k=.14+j*.155;pen.wire(...a.map((v,m)=>mix(v,b[m],k)),...a.map((v,m)=>mix(v,b[m],k+.08)),.03,1)}
  else pen.wire(...a,...b,.02);ring(pen,...a,.14,.018,0,20);if(i%2)pen.bead(...a,.1)}
}
function ruffle(t,pen){ // ひだのある面と、その上のまっすぐな道
 const P=(r,a)=>{const z=.30*r**2.4*sin(6*a),q=turn3(r*cos(a),r*sin(a),z,.35*sin(t*.3),.55+.1*sin(t*.23));return [q[0]*.92,q[1]*1.02+.0,q[2]*.9]}
 for(const r of [.35,.6,.82,1])path(pen,range(61,i=>P(r,i/60*tau)),r===1?.014:.005)
 for(let i=0;i<24;i++)path(pen,range(5,j=>P(j/4,i/24*tau)),.005)
 path(pen,range(21,i=>{const x=i/10-1;return P(abs(x),(x<0?PI+.3:.3)+.25*x*x)}),.024,1)
}
function doubled(t,pen){ // 穴が二つの面と、切り口
 const a=.95+.12*sin(t*.3),P=(s,u,v)=>{const r=.34+.15*cos(v),x=s*(.44-.02)+r*cos(u)*1.02,y=r*sin(u),z=.15*sin(v),q=turn3(x,y,z,.3*sin(t*.25),-a+.35);return [q[0]*1.02,q[1]*1.15,q[2]*1.6]}
 for(const s of [-1,1]){for(let i=0;i<14;i++){const u=i/14*tau;if(abs(u-(s>0?PI:0))<.25||abs(u-tau-(s>0?PI:0))<.25)continue;path(pen,range(13,j=>P(s,u,j/12*tau)),.006)}
  for(let i=0;i<6;i++)path(pen,range(31,j=>P(s,j/30*tau,i/6*tau)),.007)}
 path(pen,range(17,j=>P(1,.9,j/16*tau)),.026,1)
}
/* ---------- 波 ---------- */
function whiskers(t,pen){ // 円周の矢印。間に新しい矢印が増えていく
 const n=[12,24,48,96][floor(t/2.5)%4]
 ring(pen,0,0,0,.62,.007)
 for(let i=0;i<n;i++){const a=i/n*tau,h=.30*cos(3*a+t*.3);pen.wire(.62*cos(a),.62*sin(a),0,(.62+h)*cos(a),(.62+h)*sin(a),.8*cos(3*a),n>50?.007:.012,i===0)}
}
function epicycles(t,pen){ // 回る速さの違う矢印をつなぐと、一つの形になる
 const c=[[1,.52],[-2,.24],[4,.13],[-5,.07]],at=s=>{const p=[[0,0]];for(const [k,r] of c){const q=p.at(-1);p.push([q[0]+r*cos(k*s),q[1]+r*sin(k*s)])}return p}
 path(pen,range(101,i=>{const q=at(i/100*tau).at(-1);return [...q,-.5]}),.009)
 const p=at(t*.35);p.slice(0,-1).forEach((q,i)=>{ring(pen,...q,.3*i,c[i][1],.0045,0,24);pen.wire(...q,.3*i,...p[i+1],.3*i+.3,.014,1)});pen.bead(...p.at(-1),.9,.045,1)
}
function packet(t,pen){ // 円周を長くすると、周波数の目盛りが細かくなる
 const w=.5+.3*sin(t*.3)
 pen.wire(-.95,.42,0,.95,.42,0,.006);pen.wire(-.95,-.75,0,.95,-.75,0,.006)
 for(let i=-15;i<=15;i++){const x=i*.062,h=.45*exp(-x*x*9)*cos(x*17-t);pen.wire(x,.42,0,x,.42+h,wave(i,t),.011)}
 const step=mix(.19,.055,S(.5+.8*sin(t*.3)));for(let i=-17;i<=17;i++){const x=i*step;if(abs(x)>.93)continue;const h=.72*exp(-((x-.18)**2)*11);pen.wire(x,-.75,0,x,-.75+h,wave(i,t),.016,i===1)}
}
function shifted(t,pen){ // 隣へ送る動きと、その場で回す動きが同じになる形
 const n=12,k=3,g=t*.3,P=i=>{const a=i/n*tau,b=a*k+g;return [[.56*cos(a),.56*sin(a),-.5],[.56*cos(a)+.4*cos(b),.56*sin(a)+.4*sin(b),.6]]}
 for(let i=0;i<n;i++){const [a,b]=P(i),[c,d]=P(i+1);pen.plate([[a[0],a[1]],[c[0],c[1]],[d[0],d[1]],[b[0],b[1]]],0,i%2?.34:.5);pen.wire(...a,...b,.016,i===0);pen.wire(...b,...d,.008)}
}
function oscillators(t,pen){ // ばね、振り子、円を回る点の影。同じ波で動く
 const s=sin(t*1.5),y=.34*s
 const top=.85,len=top-(.1+y)
 path(pen,range(25,i=>[-.68+(i%2?.09:-.09)*(i&&i<24?1:0),top-len*i/24,i%2?.6:-.6]),.011);box(pen,-.68,y-.02,.13,.12,.1,.95);pen.wire(-.88,top,0,-.48,top,0,.018)
 const a=.5*s;pen.wire(0,top,0,1.1*sin(a),top-1.1*cos(a),.4,.01);pen.bead(1.1*sin(a),top-1.1*cos(a),.4,.11);pen.wire(-.18,top,0,.18,top,0,.018)
 ring(pen,.66,.1,0,.3,.01);const X=.66+.3*cos(t*1.5);pen.wire(X,.1+.3*s,0,.66,.1+.3*s,0,.006);pen.bead(X,.1+.3*s,.3,.055,1)
 path(pen,range(41,i=>{const x=i/40;return [-.92+1.84*x,-.68+.17*sin(t*1.5-x*9),.5*sin(x*6)]}),.012)
}
function halves(t,pen){ // 曲線と、鏡に映した曲線と、その中点
 const f=x=>.42*sin(2.6*x+.5*sin(t*.3))+.38*cos(3.4*x+.4)-.1
 const c=(g,w,d,r)=>path(pen,range(37,i=>{const x=i/18-1;return [x*.95,g(x),d]}),w,r)
 c(f,.016,.7);c(x=>f(-x),.006,-.7);c(x=>(f(x)+f(-x))/2,.024,0,1);pen.wire(0,-.95,-.3,0,.95,-.3,.005)
 const x=.75*sin(t*.5);pen.wire(x*.95,f(x),.7,x*.95,f(-x),-.7,.006);pen.bead(x*.95,f(x),.7,.045);pen.bead(x*.95,f(-x),-.7,.035)
}
/* ---------- 動き ---------- */
function velocity(t,pen){ // 速さの棒を一本変えると、その先の位置がすべて動く
 const v=[.5,.9,.35+.55*sin(t*.7),-.35,.6],p=[0];v.forEach(q=>p.push(p.at(-1)+q*.24));const x=i=>-.9+i*.36
 v.forEach((q,i)=>box(pen,x(i)+.18,-.62+q*.17,.16,abs(q)*.17+.004,wave(i,t),.9,i===2));pen.wire(-.95,-.62,0,.95,-.62,0,.006)
 path(pen,p.map((q,i)=>[x(i),.02+q,0]),.016);p.forEach((q,i)=>pen.bead(x(i),.02+q,wave(i,t),.05))
}
function bridge(t,pen){ // 抵抗の橋。つり合うと、橋の流れが止まる
 const L=[-.62,0],R=[.62,0],T=[0,.88],B=[0,-.88],f=.9*sin(t*.5)
 const coil=(a,b,d)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=hypot(dx,dy),nx=-dy/l,ny=dx/l;path(pen,range(17,i=>{const k=i<2?i*.15:i>14?1-(16-i)*.15:.3+(i-3)*.4/10,z=i>3&&i<13?(i%2?.085:-.085):0;return [a[0]+dx*clamp(k)+nx*z,a[1]+dy*clamp(k)+ny*z,d]}),.014)}
 coil(T,L,.4);coil(T,R,-.4);coil(L,B,-.5);coil(R,B,.5);pen.wire(...L,0,...R,0,.012)
 for(const p of [L,R,T,B])pen.bead(...p,0,.065)
 const k=f*.42;arrow(pen,-k,0,.5,k,0,.5,.008+.026*abs(f),1,.17*abs(f))
}
function deliver(t,pen){ // 届け先を入れ替えて、交わりをほどく
 const a=[-.85,-.5,-.12,.25],b=[-.3,.12,.5,.88],e=S(.5+1.2*sin(t*.6))
 pen.wire(-.97,-.35,-.2,.97,-.35,-.2,.007)
 const arc=(x,X,r)=>path(pen,range(17,i=>{const u=i/16;return [mix(x,X,u),-.35+1.25*abs(X-x)*sin(u*PI)**.9*.75,.7*sin(u*PI)]}),.013,r)
 a.forEach((x,i)=>{const j=i===1?mix(b[3],b[1],e):i===3?mix(b[1],b[3],e):b[i];arc(x,j,i===1);pen.bead(x,-.35,.1,.06);box(pen,b[i],-.52,.065,.065,.1,.95)})
}
function loom(t,pen){ // 五つの点が、そろって隣へ寄る
 let p=range(5,i=>[.95*cos(i/5*tau+1.4+.2*sin(i*3)),.95*sin(i/5*tau+1.4+.2*sin(i*3))]);const r=.22+.12*sin(t*.35)
 for(let n=0;n<13;n++){path(pen,[...p,p[0]].map(q=>[...q,n/6.5-1]),.011,n===4);if(!n)p.forEach(q=>pen.bead(...q,-1,.05));p=p.map((q,i)=>{const s=p[(i+1)%5];return [mix(q[0],s[0],r),mix(q[1],s[1],r)]})}
}
/* ---------- 群れ ---------- */
const net=(()=>{const n=[];for(let c=0;c<6;c++){const a=c/6*tau;for(let i=0;i<7;i++){const b=i/6*tau+a,r=i?.19:0;n.push([.68*cos(a)+r*cos(b),.68*sin(a)+r*sin(b),c,i])}}
 const e=[];n.forEach((p,i)=>n.forEach((q,j)=>{if(j>i&&p[2]===q[2]&&hypot(p[0]-q[0],p[1]-q[1])<.2)e.push([i,j])}));for(let c=0;c<5;c++){let b=[9];n.forEach((p,i)=>n.forEach((q,j)=>{if(p[2]===c&&q[2]===c+1){const d=hypot(p[0]-q[0],p[1]-q[1]);if(d<b[0])b=[d,i,j]}}));e.push([b[1],b[2]])}
 const dist=n.map(()=>99),q=[0];dist[0]=0;for(const i of q)for(const [a,b] of e){const o=a===i?b:b===i?a:-1;if(o>=0&&dist[o]===99){dist[o]=dist[i]+1;q.push(o)}}return {n,e,dist}})()
function cascade(t,pen){ // 一つ灯すと、隣から隣へ移る
 const k=(t%9)*3;net.e.forEach(([a,b])=>{const p=net.n[a],q=net.n[b];pen.wire(p[0],p[1],wave(a,t),q[0],q[1],wave(b,t),.006)})
 net.n.forEach((p,i)=>pen.bead(p[0],p[1],wave(i,t),mix(.022,.062,S(k-net.dist[i])),i===0))
}
const town={n:-1,g:[]}
function resettle(){const N=11,g=town.g,same=(i,c)=>{let s=0;for(const d of [[1,0],[-1,0],[0,1],[0,-1]]){const x=i%N+d[0],y=floor(i/N)+d[1];if(x>=0&&x<N&&y>=0&&y<N)s+=g[y*N+x]===c?1:-1}return s}
 for(let k=0;k<160;k++){const a=floor(Math.random()*121),b=floor(Math.random()*121);if(g[a]===g[b])continue;if(same(a,g[b])+same(b,g[a])>same(a,g[a])+same(b,g[b])){const v=g[a];g[a]=g[b];g[b]=v;town.hot=a;return}}}
function neighbours(t,pen){ // 一人ずつ引っ越すと、街に境目ができる
 const n=floor(t/.35);if(n!==town.n){if(!town.g.length||n%90===0)town.g=range(121,i=>rnd(i+n)<.5?1:0);else resettle();if(town.n<0)for(let i=0;i<45;i++)resettle();town.n=n}
 town.g.forEach((v,i)=>{const red=i===town.hot;if(v||red)box(pen,(i%11-5)*.172,(floor(i/11)-5)*.172,.072,.078,wave(i,t)*.6,.92,red);else pen.bead((i%11-5)*.172,(floor(i/11)-5)*.172,0,.018)})
}
function opinions(t,pen){ // 近い意見へ寄っていくと、いくつかの束になる
 const c=[-.66,.02,.64],off=.06*sin(t*.4);for(let i=0;i<30;i++){const y=(i-14.5)/15.5,k=c.reduce((a,b)=>abs(b-y)<abs(a-y)?b:a);path(pen,range(9,j=>{const x=j/8;return [x*1.9-.95,mix(y,k+off*(x),S(x*1.7+.25*sin(i)*.3)),wave(i,t)]}),.0085,i===17)}
 for(const k of c)pen.bead(.95,k+off,0,.06)
}
function jam(t,pen){ // 横が道、下が時間。車は前へ、渋滞は後ろへ
 for(let i=0;i<13;i++){let x=-1.9+i*.235;const pts=[];for(let j=0;j<=16;j++){const y=.95-j*.119,front=.55-j*.085+.1*sin(t*.3);pts.push([x,y,wave(i,t)*.5]);x+=abs(x-front)<.17?.008:.125}
  const q=pts.filter(p=>abs(p[0])<=.97);path(pen,q,.011,i===6);if(q.length&&i!==6){const c=q[floor(t*2+i)%q.length];pen.bead(...c,.028)}}
}
function domains(t,pen){ // 同じ向きにそろいたい隣人たちの、島と海
 for(let i=0;i<15;i++)for(let j=0;j<15;j++){const x=i/7-1,y=j/7-1,v=sin(x*3.1+t*.21)+sin(y*3.7-t*.17)+sin((x+y)*2.7+t*.11)+sin((x-y)*4.3-t*.13)*.8+(rnd(i*15+j)-.5)*1.5;if(v>.35&&hypot(x,y)<1.12)box(pen,x*.92,y*.92,.06,.06,.4*sin(i+j),.94)}
 pen.bead(.5*sin(t*.3),.5*cos(t*.23),.9,.07,1)
}
const rain={k:-1}
function drench(k){const N=13,open=range(N*N,i=>rnd(i+k*200)<.63),wet=Array(N*N).fill(99),q=[];for(let i=0;i<N;i++)if(open[i]){wet[i]=0;q.push(i)}
 for(const i of q)for(const d of [1,-1,N,-N]){const j=i+d;if(j<0||j>=N*N||(abs(d)===1&&floor(i/N)!==floor(j/N))||!open[j]||wet[j]<99)continue;wet[j]=wet[i]+1;q.push(j)}return {k,open,wet,end:q.at(-1)}}
function percolate(t,pen){ // 上から入った水が、つながった道だけを通る
 const k=floor(t/8);if(rain.k!==k)Object.assign(rain,drench(k));const f=(t%8)*5,N=13
 rain.open.forEach((o,i)=>{const x=(i%N-6)*.148,y=(6-floor(i/N))*.148;if(!o)return;const w=rain.wet[i]<f;if(w)box(pen,x,y,.072,.072,.3*sin(i),.95,i===rain.end);else pen.bead(x,y,wave(i,t),.02)})
}
const sand=(()=>{const N=23,g=Array(N*N).fill(0);g[264]=1500;for(let go=true;go;){go=false;for(let i=0;i<N*N;i++)if(g[i]>3){const k=floor(g[i]/4);g[i]-=4*k;go=true;if(i%N)g[i-1]+=k;if(i%N<N-1)g[i+1]+=k;if(i>=N)g[i-N]+=k;if(i<N*N-N)g[i+N]+=k}}return g})()
function sandpile(t,pen){ // 四粒たまると隣へ崩れる砂。同じ規則だけで、この模様になる
 const f=(t*.5)%1.9;sand.forEach((v,i)=>{const x=(i%23-11)*.084,y=(floor(i/23)-11)*.084,r=max(abs(x),abs(y)),lift=exp(-((hypot(x,y)-f)**2)*40)*.02;if(v===3)box(pen,x,y,.036+lift,.036+lift,.5*cos(r*6-t),.92);else if(v===1)pen.bead(x,y,-.5*cos(r*6-t),.018+lift)})
 pen.bead(0,0,.9,.06,1)
}
/* ---------- 結晶 ---------- */
const iso=(i,j,k,s)=>[(i-j)*.866*s,(k-(i+j)/2)*s]
const pile=(N,seed,steps)=>{const h=range(N,i=>range(N,j=>round(clamp(N-.9*(i+j)+.2,0,N))));let c=seed;const move=()=>{for(let g=0;g<90;g++){const i=floor(rnd(c++)*N),j=floor(rnd(c++)*N),s=rnd(c++)<.5?1:-1,v=h[i][j]+s;if(v<0||v>N)continue
  if(s>0?(i===0||h[i-1][j]>=v)&&(j===0||h[i][j-1]>=v):(i===N-1||h[i+1][j]<=v)&&(j===N-1||h[i][j+1]<=v)){h[i][j]=v;return [i,j]}}return [0,0]};for(let i=0;i<steps;i++)move();return {N,h,move,n:-1,hot:[0,0]}}
function tiles(pen,{N,h},s,ink,hot){
 const quad=(a,k,d,red)=>{const p=a.map(q=>iso(...q,s)),m=[0,1].map(k=>p.reduce((v,q)=>v+q[k],0)/4);pen.plate(p.map(q=>q.map((v,k)=>m[k]+(v-m[k])*.9)),d,k,red)}
 for(let i=0;i<N;i++)for(let j=0;j<N;j++){const k=h[i][j];quad([[i,j,k],[i+1,j,k],[i+1,j+1,k],[i,j+1,k]],ink[0],clamp((k-i-j)/N,-1,1),hot&&hot[0]===i&&hot[1]===j)}
 for(let a=0;a<N;a++)for(let k=0;k<N;k++){let j=0;while(j<N&&h[a][j]>k)j++;let i=0;while(i<N&&h[i][a]>k)i++
  if(ink[1])quad([[a,j,k],[a+1,j,k],[a+1,j,k+1],[a,j,k+1]],ink[1],(k-a-j)/N);if(ink[2])quad([[i,a,k],[i,a+1,k],[i,a+1,k+1],[i,a,k+1]],ink[2],(k-a-i)/N)}
}
const G6=pile(6,5,500),G7=pile(8,77,2600),G5=pile(5,33,260)
function breathing(t,pen){const n=floor(t/.45);if(n!==G6.n){G6.n=n;G6.hot=G6.move()}tiles(pen,G6,.163,[.95,.5,.16],G6.hot)}
function frozen(t,pen){ // 角は凍ってそろい、真ん中だけが乱れる。境目は円になる
 const n=floor(t/.3);if(n!==G7.n){G7.n=n;G7.move()}tiles(pen,G7,.122,[.95,.42,0]);ring(pen,0,0,.9,.845,.015,1,48)}
function strands(t,pen){ // 積み木の山を、交わらない線の束として読む
 const n=floor(t/.8);if(n!==G5.n){G5.n=n;G5.move()}const {N,h}=G5,s=.192
 const c=range(7,i=>[.96*cos(i/6*tau+PI/2),.96*sin(i/6*tau+PI/2),-.6]);path(pen,c,.008)
 for(let i=0;i<N;i++){const p=[[i+.5,0,N]];for(let j=0;j<N;j++)p.push([i+.5,j,h[i][j]],[i+.5,j+1,h[i][j]]);p.push([i+.5,N,0]);const q=p.map(a=>[...iso(...a,s),.8*sin(i*1.6)]);path(pen,q,.022,i===2);pen.bead(...q[0],.035,i===2);pen.bead(...q.at(-1),.035,i===2)}
}
function hump(t,pen){ // 膜の一点を持ち上げると、周りもついてくる
 const g=.35+.65*(.5+.5*sin(t*.6)),P=(x,y)=>{const r=hypot(x-.1,y+.1),z=g*max(0,-log(max(.16,r)/1.25))*.42*(1-x*x)*(1-y*y)+.035*sin(x*7+t*.5)*cos(y*6),q=turn3(x,z,y,.7,.62);return [q[0]*.76,q[1]*.95-.22,q[2]*.8]}
 for(let i=-6;i<=6;i++){path(pen,range(15,j=>P(i/6,j/7-1)),.0055);path(pen,range(15,j=>P(j/7-1,i/6)),.0055)}pen.bead(...P(.1,-.1),.055,1)
}
function edge(t,pen){ // 粒子の列の、いちばん上の線を見る
 const h=(i,x)=>{let v=0;for(let k=1;k<7;k++)v+=sin(x*k*2.3+i*5.1*k+t*(.2+.05*k))/k;return v}
 for(let i=0;i<6;i++)path(pen,range(41,j=>{const x=j/20-1;return [x*.96,.62-.9*(i/6)**.62*1.35-.28*x*x+h(i,x)*.045+h(i+9,x*3)*.022,wave(i,t)]}),i?.007:.02,!i)
}
function squeeze(t,pen){ // 互いを追い越せない粒子。右の半円は、どこに何本いるか
 for(let i=0;i<13;i++){const y=(i-6)/6.6,Y=.86*y*(1.25-.25*y*y);path(pen,range(25,j=>{const x=j/24;return [-.95+1.45*x,Y+.028*(sin(x*9+i*.9+t*.7)+sin(x*17+i*.6-t*.5)*.7),wave(i,t)*.6]}),.0085,i===8)
  pen.bead(.53,Y+.028*(sin(9+i*.9+t*.7)+sin(17+i*.6-t*.5)*.7),.2,.022)}
 path(pen,range(21,i=>{const a=i/20*PI-PI/2;return [.62+.33*cos(a),.9*sin(a),-.3]}),.016)
}
function tentacles(t,pen){ // 三本の棒で三角形を作れる場所
 const s=.33,L=3,B=[u=>[u,log(max(1e-3,1-exp(u)))],u=>[log(1+exp(u)),u],u=>[u,log(1+exp(u))]],c=.12
 const inside=(x,y)=>{const a=exp(x),b=exp(y);return a+b>1&&a+1>b&&b+1>a}
 for(let i=-15;i<=15;i++){const pts=[];for(let j=-24;j<=24;j++){const x=(i+j/2)*.2,y=(i-j/2)*.2;if(abs(x)<L&&abs(y)<L&&inside(x,y))pts.push([x*s+c,y*s+c,.5*sin(i*.6+t*.2)])}
  if(pts.length>1)path(pen,[pts[0],pts.at(-1)],.008)}
 B.forEach((f,i)=>path(pen,range(33,j=>f(i?j/32*2*L-L:-L+(L-.05)*(1-(1-j/32)**2))).filter(p=>abs(p[0])<=L&&abs(p[1])<=L).map(p=>[p[0]*s+c,p[1]*s+c,.3]),.018))
 pen.bead(c+.14*sin(t*.5),c+.14*cos(t*.37),.9,.06,1)
}
function skeleton(t,pen){ // 温度を下げると、太い帯が骨だけになる
 const w=.014+.075*(.5+.5*cos(t*.55))**2,V=[[-.1,-.1],[-.1,.32],[.32,-.1],[-.38,-.38]],far=[[-.95,-.38],[-.38,-.95],[-.95,.32],[.32,-.95],[.55,.97],[.97,.55]]
 const E=[[V[0],V[1]],[V[0],V[2]],[V[0],V[3]],[V[3],far[0]],[V[3],far[1]],[V[1],far[2]],[V[2],far[3]],[V[1],far[4]],[V[2],far[5]]]
 E.forEach(([a,b],i)=>{const m=i<3?1:.3;for(let k=0;k<6;k++){const u=k/6,v=(k+1)/6,g=q=>w*mix(1.25,m,q)+.007;pen.wire(mix(a[0],b[0],u),mix(a[1],b[1],u),wave(i,t)*u,mix(a[0],b[0],v),mix(a[1],b[1],v),wave(i,t)*v,g((u+v)/2))}})
 V.forEach(p=>pen.bead(...p,.9,.032,1))
}
function swap(t,pen){ // 四角の組み方を替えても、外から見た数は変わらない
 const e=S(.5+1.5*sin(t*.7)),q=[[-.38,-.38],[.38,-.38],[.38,.38],[-.38,.38]]
 q.forEach((p,i)=>{const o=p.map(v=>v*2.25),n=q[(i+1)%4];pen.wire(...p,0,...o,wave(i,t),.011);pen.wire(...p,0,...n,0,.008);pen.bead(...p,0,.07);ring(pen,...o,wave(i,t),.09,.014,0,16)
  const k=i%2?e:1-e;if(k>.02){const m=[(p[0]+n[0])/2,(p[1]+n[1])/2];pen.wire(mix(m[0],p[0],k),mix(m[1],p[1],k),.6,mix(m[0],n[0],k),mix(m[1],n[1],k),.6,.05,i<2)}})
}
function contours(t,pen){ // 三つの割合の三角形。真ん中ほど、模様の数が多い
 const c=[[-.95,-.68],[.95,-.68],[0,.97]],g=[0,-.13],f=k=>range(37,i=>{const a=i/36*tau+PI/2,tr=1/max(cos(((a-PI/2+PI/3)%(tau/3)+tau/3)%(tau/3)-PI/3),.5),r=k*mix(.55,.55*tr,k**2.2);return [g[0]+r*cos(a),g[1]+r*sin(a)]})
 path(pen,[...c,c[0]].map(p=>[...p,-.5]),.014);for(let n=1;n<8;n++)path(pen,f(n/7.6).map(p=>[...p,1-n/4]),.009)
 const a=t*.5,r=.3+.15*sin(t*.3);pen.bead(r*cos(a),g[1]+r*sin(a),.9,.065,1)
}
function interlace(t,pen){ // 山の切り口を並べる。粒は前の粒の間を通る
 const n=[1,2,3,4,3,2,1],P=(c,i)=>[(c-3)*.3,((n[c]-1)/2-i)*.42+.05*sin(t*.6+c*1.3+i*2),.7*sin(c+i*2+t*.2)],hot=floor(t/1.1)%7
 n.forEach((m,c)=>{for(let i=0;i<m;i++){if(c<6){const k=n[c+1];for(const j of k>m?[i,i+1]:[i-1,i])if(j>=0&&j<k)pen.wire(...P(c,i),...P(c+1,j),.008)}pen.bead(...P(c,i),.07,c===hot)}})
}
const cubes=(()=>{const all=[];for(let a=0;a<3;a++)for(let b=0;b<=a;b++)for(let c=0;c<=a;c++)for(let d=0;d<=min(b,c);d++)all.push([a,b,c,d]);const lv={};all.forEach(h=>{const r=h.reduce((x,y)=>x+y);(lv[r]??=[]).push(h)})
 const at=all.map(h=>{const r=h.reduce((x,y)=>x+y),l=lv[r];return [(l.indexOf(h)-(l.length-1)/2)*.38,(r-4)*.235]}),e=[];all.forEach((h,i)=>all.forEach((k,j)=>{const d=h.map((v,m)=>k[m]-v);if(d.every(v=>v>=0)&&d.reduce((x,y)=>x+y)===1)e.push([i,j])}));return {all,at,e}})()
function statespace(t,pen){ // 2×2×2 の箱に入る積み方 20 通りと、箱を一つ積む線
 const D=i=>wave(i,t);cubes.e.forEach(([a,b])=>pen.wire(...cubes.at[a],D(a),...cubes.at[b],D(b),.007));const k=t*.8,n=abs(floor(k)%16-8);let c=0;for(let i=0;i<n;i++)c=cubes.e.find(e=>e[0]===c)[1]
 cubes.at.forEach((p,i)=>pen.bead(...p,D(i),i===c?.085:.05,i===c))
}
/* ---------- 論理 ---------- */
function hasse(t,pen){ // 「かつ」は下で、「または」は上で出会う
 const lv=[[],[],[],[],[]];for(let i=0;i<16;i++)lv[[0,1,2,3].reduce((s,b)=>s+(i>>b&1),0)].push(i);const P=i=>{const r=lv.findIndex(l=>l.includes(i)),l=lv[r];return [(l.indexOf(i)-(l.length-1)/2)*.36,(r-2)*.45,wave(i,t)]}
 for(let i=0;i<16;i++)for(let b=0;b<4;b++)if(!(i>>b&1))pen.wire(...P(i),...P(i|1<<b),.0065)
 const k=floor(t/2.2),a=1<<k%4|1<<(k+1)%4,b=1<<(k+1)%4|1<<(k+2)%4;for(let i=0;i<16;i++)pen.bead(...P(i),i===(a|b)?.09:i===a||i===b?.075:.045,i===(a|b))
}
const shape=(pen,k,x,y,r,d,ink,red)=>k===0?pen.bead(x,y,d,r,red):k===1?box(pen,x,y,r*.9,r*.9,d,ink,red):delta(pen,x,y,r*1.05,d,ink,red)
function connect(t,pen){ // つなぐ一語で、輪のつく形が変わる
 const k=floor(t/2.4)%3
 for(let i=0;i<4;i++)for(let j=0;j<3;j++){const x=(i-1.5)*.5,y=(j-1)*.58,c=i%2===0,r=i<2,on=[c&&r,c||r,c!==r][k];shape(pen,c?0:1,x,y,.135,wave(i*3+j,t),r?.95:.4,i===0&&j===1);if(on)ring(pen,x,y,0,.215,.014,0,24)}
}
function scene(t,pen){ // 絵と、絵に合う文
 const s=[[0,-.58,.55,.2],[0,.18,.66,.1],[1,-.1,.02,.24],[2,.66,.1,.2],[1,-.62,-.55,.13],[2,.28,-.6,.25]],k=floor(t/2)%6
 s.forEach(([q,x,y,r],i)=>{shape(pen,q,x,y,r,wave(i,t),.94,i===0);if(i===k)ring(pen,x,y,0,r+.13,.014)})
}
function detour(t,pen){ // 証明の回り道をほどく
 const e=S(.5+1.3*sin(t*.5)),b=(x,y,w,i,r)=>pen.wire(x-w,y,wave(i,t),x+w,y,wave(i,t),.016,r),o=(x,y,i,k=0,r)=>shape(pen,k,x,y,.07,wave(i,t),.95,r)
 b(0,-.55,.5,0);o(0,-.75,0);b(-.45,-.05,.42,1);o(-.45,-.3,1,0);o(.5,-.3,2,2);b(.5,-.05,.3,2)
 const u=(1-e);for(const [x,y,w,i] of [[-.68,.45,.22,3],[-.2,.45,.2,4]]){const Y=mix(-.05,y,u),W=w*u+.001;if(u>.05){b(x,Y,W,i,i===4);o(x,Y+.2*u,i,i%2?0:2,i===4)}}
 o(.5,.2,5,2);o(-.45,mix(.2,.2,e),6,0)
}
function proofnet(t,pen){ // 紐をつなぐと、証明が一つの図になる
 const n=[[0,.9,0],[0,.62,1],[-.55,.38,0],[.55,.38,2],[-.62,-.02,2],[.62,-.02,0],[-.3,-.35,0],[.3,-.35,2],[0,-.6,1],[0,-.92,2]],e=[[0,1],[1,2],[1,3],[2,4],[3,5],[4,6],[5,7],[6,8],[7,8],[8,9]],k=floor(t*1.3)%10
 e.forEach(([a,b],i)=>pen.wire(n[a][0],n[a][1],wave(a,t),n[b][0],n[b][1],wave(b,t),i===k?.022:.011,i===k));for(const [a,b] of [[2,7],[3,6]])path(pen,range(13,i=>{const u=i/12;return [mix(n[a][0],n[b][0],u),mix(n[a][1],n[b][1],u)+.16*sin(u*PI),.8*sin(u*PI)]}),.007)
 n.forEach(([x,y,q],i)=>shape(pen,q,x,y,.085,wave(i,t),.96))
}
function allbutone(t,pen){ // 一つだけ違う
 for(let i=0;i<6;i++)for(let j=0;j<5;j++){const x=(i-2.5)*.33,y=(j-2)*.37,hot=i===2&&j===2,a=hot?.5+t*.3:0,P=(u,v)=>[x+(u*cos(a)-v*sin(a))+.02*v,y+u*sin(a)+v*cos(a)],r=.115;pen.plate([P(-r,-r),P(r,-r),P(r,r),P(-r,r)],wave(i+j*6,t)*.7,.92,hot)}
}
function satisfy(t,pen){ // すべての文に合う塗り方を探す
 const k=floor(t/1.6);for(let i=0;i<6;i++){const x=(i%3-1)*.62,y=i<3?.4:-.4,on=(k*37+11>>i)&1||i===k%6;if(i<3){ring(pen,x,y,0,.23,.015);if(on)pen.bead(x,y,wave(i,t),.18,i===k%6)}else{frame(pen,x,y,.21,.21,0,.014);if(on)box(pen,x,y,.16,.16,wave(i,t),.95,i===k%6)}}
}
function truth(t,pen){ // 四つの組み合わせのうち、「ならば」に合わないのは一つ
 for(let i=0;i<4;i++){const x=i%2?.52:-.52,y=i<2?.45:-.45,a=i>1,b=i%2;if(a&&!b){for(const s of [-1,1])pen.wire(x-.3,y-.2*s,.8,x+.3,y+.2*s,.8,.014,1)}
  for(const s of [-1,1])path(pen,[[x+s*.37,y+.3,0],[x+s*.43,y+.3,0],[x+s*.43,y-.3,0],[x+s*.37,y-.3,0]],.012)
  if(a)pen.bead(x-.19,y,wave(i,t),.13);else ring(pen,x-.19,y,wave(i,t),.13,.012,0,20);const r=.15;if(b)delta(pen,x+.18,y-.01,r,wave(i+4,t),.95);else path(pen,[[x+.03,y-.12,0],[x+.33,y-.12,0],[x+.18,y+.14,0],[x+.03,y-.12,0]],.012)}
}
function cards(t,pen){ // うさぎときつねと、伏せた札
 const b=.02*sin(t*1.2);
 const A=-.48,B=.5;pen.bead(A,.22+b,0,.27);for(const s of [-1,1])pen.wire(A+s*.11,.4+b,0,A+s*.17+.03*sin(t*.7),.85+b,.3,.07)
 tri(pen,[B-.36,.42-b],[B+.36,.42-b],[B,-.14-b],0,.96);for(const s of [-1,1])tri(pen,[B+s*.36,.42-b],[B+s*.34,.82-b],[B+s*.06,.42-b],.2,.96)
 const card=(x,d)=>{frame(pen,x,-.58,.24,.33,d,.016)};card(A,.5);card(B,.5)
 const star=range(11,i=>{const r=i%2?.07:.16,a=i/10*tau+PI/2;return [A+r*cos(a),-.58+r*sin(a),.7]});path(pen,star,.024,1);path(pen,range(15,i=>{const a=.7+i/14*(tau-1.4);return [B+.14*cos(a),-.58+.14*sin(a),.7]}),.03);path(pen,range(9,i=>{const a=1+i/8*(tau-2);return [B+.05+.1*cos(a),-.58+.1*sin(a),.7]}),.012)
}
/* ---------- 道さがし ---------- */
function tworings(t,pen){ // 12通りずつ、二つの輪。滑らせるだけでは隣の輪へ移れない
 const C=[[-.36,.12],[.36,-.12]],u=t*.9,P=(c,i)=>{const a=i/12*tau+.1;return [C[c][0]+.52*cos(a),C[c][1]+.52*sin(a),(c?-1:1)*.9*sin(a*1+.6)]}
 for(const c of [0,1])for(let i=0;i<12;i++){pen.wire(...P(c,i),...P(c,i+1),.012);const [x,y,d]=P(c,i);box(pen,x,y,.045,.045,d,.95)}
 const k=floor(u),e=S((u-k)*1.6),a=P(0,k),b=P(0,k+1);pen.bead(...a.map((v,i)=>mix(v,b[i],e)),.085,1)
}
function robot(t,pen){ // 円盤が通れる場所は、中心だけの地図では太った壁になる
 const W=[[-.34,.38,.13,.5],[.28,-.42,.13,.46],[.72,.42,.13,.16]],r=.15;frame(pen,0,0,.95,.92,-.2,.016)
 W.forEach(([x,y,w,h],i)=>{box(pen,x,y,w,h,.3,.94);const c=[[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]].flatMap(([a,b,q])=>range(5,k=>{const g=(q+k/4)*PI/2;return [x+a*w+r*cos(g),clamp(y+b*h+r*sin(g),-.92,.92),-.6]}));path(pen,[...c,c[0]],.008)})
 const way=[[-.74,.6],[-.74,-.3],[-.34,-.5],[-.02,-.1],[.1,.3],[.4,.3],[.7,-.1],[.74,-.6]],u=(3.5-abs((t*.55)%7-3.5))*2,k=min(6,floor(u)),e=u-k;pen.bead(mix(way[k][0],way[k+1][0],e),mix(way[k][1],way[k+1][1],e),.8,r-.02,1)
}
function groupstar(t,pen){ // 同じ歩みを逆の順でたどる二つの光
 ring(pen,0,0,-.3,.96,.011,0,48);const go=(x,y,a,l,n,d)=>{const X=x+l*cos(a),Y=y+l*sin(a);pen.wire(x,y,d,X,Y,d*.8+.15*sin(a*3),.005+.003*n);pen.bead(X,Y,d*.8+.15*sin(a*3),.012+.01*n);if(n)for(const s of [-1,0,1])go(X,Y,a+s*PI/2*.92,l*.5,n-1,-d)}
 for(let i=0;i<4;i++)go(0,0,i*PI/2+PI/4,.46,2,i%2?.7:-.7);pen.bead(0,0,0,.05)
 const u=(t*.5)%2,c=.707*.46,g=(s)=>u<1?[c*u*s,c*u]:[c*s*(2-u),c+(u-1)*c];pen.bead(...g(1),.5,.05,1);pen.bead(...g(-1),.5,.05,1)
}
const api={...old,mirrors,dominoes,corners,minoes,lattice,weave,seed,spectrum,bars,euclid,radix,saddle,carry,tube,balls,slices,glue,hexring,ruffle,doubled,whiskers,epicycles,packet,shifted,oscillators,halves,velocity,bridge,deliver,loom,cascade,neighbours,opinions,jam,domains,percolate,sandpile,breathing,frozen,strands,hump,edge,squeeze,tentacles,skeleton,swap,contours,interlace,statespace,hasse,connect,scene,detour,proofnet,allbutone,satisfy,truth,cards,tworings,robot,groupstar}
if(typeof module!=='undefined')module.exports=api;else root.Figures=api
})(globalThis)
