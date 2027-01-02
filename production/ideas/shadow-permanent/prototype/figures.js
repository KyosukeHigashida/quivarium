// 作品ごとの「影の図」。画面の写しではなく、作品の数学から毎回計算する。
// 図は中心 (0,0)、半径およそ1。d は奥行き (-1 壁側 .. 1 手前)。赤い部品は一つの図に一つだけ。
//   pen.bead(x,y,d,半径,赤)  pen.wire(x,y,d, X,Y,D, 太さ,赤)  pen.plate([[x,y]×4],d,濃さ,赤)
// 新しい作品は、ここに関数を一つ足し、works.js に一行足す。
(function(root){
const {sin,cos,PI,hypot,floor,min,max}=Math,tau=2*PI
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t,S=t=>(t=clamp(t),t*t*(3-2*t))

/* ハノイの塔: 円盤4枚の81通り */
const corner=[[-1,-1/Math.sqrt(3)],[0,2/Math.sqrt(3)],[1,-1/Math.sqrt(3)]]
const states=Array.from({length:81},(_,n)=>[0,1,2,3].map(j=>floor(n/3**j)%3))
const at=s=>s.reduce((a,p,j)=>a+p*3**j,0)
const step=states.map(s=>[0,1,2].flatMap(a=>{const d=s.indexOf(a);return d<0?[]:[0,1,2].filter(b=>b!==a&&(s.indexOf(b)<0||s.indexOf(b)>d)).map(b=>{const r=[...s];r[d]=b;return at(r)})}))
const arcs=step.flatMap((l,i)=>l.filter(j=>i<j).map(j=>[i,j]))
const spot=states.map(s=>[0,1].map(k=>s.reduce((a,p,j)=>a+2**j*corner[p][k]/15,0)*.98-(k?.27:0)))
function route(a,b){const back=new Map([[b,-1]]),q=[b];for(const n of q)for(const m of step[n])if(!back.has(m)){back.set(m,n);q.push(m)}
 const p=[];for(let n=a;n!==-1;n=back.get(n))p.push(n);return p}
const tour=[0,1,2].flatMap(p=>route(at([p,p,p,p]),at([(p+1)%3,(p+1)%3,(p+1)%3,(p+1)%3])).slice(0,-1))
function hanoi(t,pen){
 const w=[.22,.27,.32,.34].map((r,j)=>[0,1,2].map(p=>r*cos([.4,2.1,4.4,1.1][j]+[.21,-.16,.12,-.085][j]*t+p*tau/3)))
 const d=states.map(s=>s.reduce((a,p,j)=>a+w[j][p],0))
 for(const [a,b] of arcs)pen.wire(...spot[a],d[a],...spot[b],d[b],.0068)
 spot.forEach((p,i)=>pen.bead(...p,d[i],.026))
 const k=t*1.5,i=floor(k)%tour.length,a=tour[i],b=tour[(i+1)%tour.length],e=S((k%1)*1.25)
 pen.bead(mix(spot[a][0],spot[b][0],e),mix(spot[a][1],spot[b][1],e),mix(d[a],d[b],e),.055,1)
}

/* トーラスの糸: 横に3回、縦に2回まわる一本の輪 */
function torus(t,pen){
 const a=.62+.16*sin(t*.19),spin=t*.16,ca=cos(a),sa=sin(a)
 const P=(u,v)=>{const r=.70+.29*cos(v),x=r*cos(u+spin),y=r*sin(u+spin),z=.29*sin(v);return [x,y*sa+z*ca,(y*ca-z*sa)*.95]}
 const loop=(f,n,w)=>{let p=f(0);for(let i=1;i<=n;i++){const q=f(i/n*tau);pen.wire(...p,...q,w);p=q}}
 for(let i=0;i<14;i++)loop(s=>P(i/14*tau,s),18,.0032)
 for(let i=0;i<4;i++)loop(s=>P(s,i/4*tau),40,.0032)
 loop(s=>P(2*s,3*s),150,.019)
 const s=t*.33;pen.bead(...P(2*s,3*s),.05,1)
}

/* 箱の山: 4×4×4 の箱に入る積み方。真上の面と横の面が、三種類のひし形になる */
const N=4,hill=[[4,3,3,1],[3,3,2,1],[3,2,1,0],[1,1,0,0]];let turn=-1,last=[0,0],from=0
const seeded=n=>{const x=sin(n*127.1+3.7)*43758.5453;return x-floor(x)}
function shuffle(n){
 const can=[];for(let i=0;i<N;i++)for(let j=0;j<N;j++)for(const s of [1,-1]){
  const h=hill[i][j]+s;if(h<0||h>N)continue
  if(s>0?(i===0||hill[i-1][j]>=h)&&(j===0||hill[i][j-1]>=h):(i===N-1||hill[i+1][j]<=h)&&(j===N-1||hill[i][j+1]<=h))can.push([i,j,s])}
 const sum=hill.flat().reduce((a,b)=>a+b),want=can.filter(c=>c[2]===(sum>36?-1:sum<20?1:c[2])&&!(c[0]===last[0]&&c[1]===last[1]))
 const [i,j,s]=want[floor(seeded(n)*want.length)];from=hill[i][j];hill[i][j]+=s;last=[i,j]
}
const iso=(i,j,k)=>{const s=.262;return [(i-j)*.866*s,(k-(i+j)/2)*s]}
function boxes(t,pen){
 const n=floor(t/1.5);if(n!==turn){turn=n;shuffle(n)}
 const quad=(a,ink,d,red)=>{const p=a.map(q=>iso(...q)),m=[0,1].map(k=>p.reduce((s,q)=>s+q[k],0)/4);pen.plate(p.map(q=>q.map((v,k)=>m[k]+(v-m[k])*.93)),d,ink,red)}
 const e=S((t/1.5%1)*2.2)
 for(let i=0;i<N;i++)for(let j=0;j<N;j++){
  const hot=i===last[0]&&j===last[1],h=hill[i][j],k=hot?mix(from,h,e):h
  quad([[i,j,k],[i+1,j,k],[i+1,j+1,k],[i,j+1,k]],.97,(h-i-j)/5,hot)
 }
 for(let a=0;a<N;a++)for(let k=0;k<N;k++){
  let j=0;while(j<N&&hill[a][j]>k)j++
  let i=0;while(i<N&&hill[i][a]>k)i++
  quad([[a,j,k],[a+1,j,k],[a+1,j,k+1],[a,j,k+1]],.58,(k-a-j)/5)
  quad([[i,a,k],[i,a+1,k],[i,a+1,k+1],[i,a,k+1]],.24,(k-a-i)/5)
 }
}

/* 遠回りの光: 上は速く、下は遅い。同時に出た光のうち、いちばん早い道だけ太い */
const A=[-.86,.80],B=[.88,-.82],slow=.5,cross=x=>[x,.06+.13*x]
const time=x=>{const c=cross(x);return hypot(c[0]-A[0],c[1]-A[1])+hypot(c[0]-B[0],c[1]-B[1])/slow}
let lo=-1,hi=1;for(let i=0;i<60;i++){const a=mix(lo,hi,1/3),b=mix(lo,hi,2/3);if(time(a)<time(b))hi=b;else lo=a}
const best=(lo+hi)/2,ways=[best,...Array.from({length:12},(_,i)=>-1+i*2/11.)]
function light(t,pen){
 pen.plate([cross(-1.06),cross(1.06),[1.06,-1],[-1.06,-1]],-.9,.30)
 pen.wire(...cross(-1.06),-.9,...cross(1.06),-.9,.008)
 const go=(t%5.2)*.62
 ways.forEach((x,i)=>{
  const c=cross(x),d=.55*sin(i*1.9+t*.13),w=i?.0042:.0125
  pen.wire(...A,0,...c,d,w);pen.wire(...c,d,...B,0,w)
  const one=hypot(c[0]-A[0],c[1]-A[1]),two=hypot(c[0]-B[0],c[1]-B[1])/slow
  if(go<one+two){const k=go<one?go/one:(go-one)/two,p=go<one?[A,c,0,d]:[c,B,d,0];pen.bead(mix(p[0][0],p[1][0],k),mix(p[0][1],p[1][1],k),mix(p[2],p[3],k),i?.023:.042,!i)}
 })
 pen.bead(...A,0,.06);pen.bead(...B,0,.06)
}

/* 同じリズムへ: 48本の弧。引き合う強さが変わると、そろったり散ったりする */
const arms=Array.from({length:48},(_,i)=>({a:seeded(i+1)*tau,w:(seeded(i+90)-.5)*1.5}));let clock=0
function rhythm(t,pen){
 const gap=clamp(t-clock,0,.1);clock=t
 const K=t%22<14?2.6:0
 let x=0,y=0;for(const q of arms){x+=cos(q.a)/48;y+=sin(q.a)/48}
 const r=hypot(x,y),f=Math.atan2(y,x)
 arms.forEach((q,i)=>{
  q.a+=gap*(.55+q.w+K*r*sin(f-q.a))
  const R=.10+.90*(i+.5)/48,d=.8*sin(i*.33+t*.1)
  for(let j=0;j<5;j++){const a=q.a+(j/5-.5)*.62,b=a+.124;pen.wire(R*cos(a),R*sin(a),d,R*cos(b),R*sin(b),d,.0105,i===40)}
 })
}

/* 天翔ける轍: 車軸でつながる二つの輪と、そのあいだの糸 */
function wheels(t,pen){
 const yaw=.62+.18*sin(t*.17),roll=t*.5,cy=cos(yaw),sy=sin(yaw),tilt=.24
 const P=(a,side)=>{const z=.82*cos(a),y=.82*sin(a),x=side*.56,X=x*cy+z*sy,Z=z*cy-x*sy;return [X,y*cos(tilt)+Z*sin(tilt)*.5,Z*.9]}
 for(const s of [-1,1])for(let i=0;i<48;i++)pen.wire(...P(i/48*tau,s),...P((i+1)/48*tau,s),.017)
 for(let i=0;i<30;i++){const a=i/30*tau+roll;pen.wire(...P(a,-1),...P(a+2.0,1),.0052)}
 pen.bead(...P(roll,1),.055,1)
}

/* 正方形で育つ長方形: 1,1,2,3,5,8 と、長い辺に正方形を添えていく */
const squares=(()=>{let x0=0,y0=0,x1=1,y1=1;const out=[[0,0,1]]
 for(let i=1;i<6;i++){const wide=x1-x0>=y1-y0&&i>1,n=i===1?1:max(x1-x0,y1-y0)
  if(i===1){out.push([1,0,1]);x1=2;continue}
  if(wide){if(i%4===2){out.push([x0,y1,n]);y1+=n}else{out.push([x0,y0-n,n]);y0-=n}}
  else if(i%4===3){out.push([x0-n,y0,n]);x0-=n}else{out.push([x1,y0,n]);x1+=n}}
 return out.map(([x,y,n])=>({x:x-(x0+x1)/2,y:y-(y0+y1)/2,n}))})()
function growing(t,pen){
 const u=t%15,k=u/1.35+2.3,s=.155
 squares.forEach((q,i)=>{
  const e=S((k-i*.95)*1.6)*(i>2?1-S((u-14)/1):1);if(e<.01)return
  const c=[(q.x+q.n/2)*s,(q.y+q.n/2)*s],h=(q.n/2*s-.011)*e,new_=i===min(5,max(2,floor(k/.95)))
  pen.plate([[-h,-h],[h,-h],[h,h],[-h,h]].map(p=>[p[0]+c[0],p[1]+c[1]]),.7*sin(i*2.2+t*.15),[.96,.62,.8,.5,.72,.88][i],new_)
 })
}

/* 二重に巡る数: 17で割った余り 1..16 を原始根 3 の順に並べ、二乗した先へ線を引く */
function residues(t,pen){
 const spin=t*.11,P=(k,y,r=.92)=>{const a=k/16*tau+spin;return [r*cos(a),y+.25*sin(a),-sin(a)*.9]}
 for(const y of [.58,-.58])for(let i=0;i<48;i++)pen.wire(...P(i/3,y),...P((i+1)/3,y),.0045)
 const hot=floor(t/2.4)%16
 for(let k=0;k<16;k++){
  const a=P(k,.58),b=P(2*k%16,-.58);let p=a
  for(let j=1;j<=12;j++){const e=j/12,s=S(e),q=[mix(a[0],b[0],s),mix(a[1],b[1],e),mix(a[2],b[2],s)];pen.wire(...p,...q,k===hot?.013:.0052,k===hot);p=q}
  pen.bead(...a,.032)
  if(k<8)pen.bead(...P(2*k,-.58),.046);else pen.bead(...P(2*(k-8)+1,-.58),.016)
 }
}

/* 足し算が彫る三角形: パスカルの三角形の奇数だけ。上の二つの余りを足して次の段を作る */
const rows=[[1]];for(let r=1;r<16;r++)rows.push(Array.from({length:r+1},(_,c)=>((rows[r-1][c-1]||0)+(rows[r-1][c]||0))%2))
function pascal(t,pen){
 const u=t%16,k=u*2.2+7.5,out=1-S((u-14.8)/1.2)
 rows.forEach((row,r)=>{
  const e=S((k-r)*1.4)*(r>7?out:1);if(e<.01)return
  const newest=r===min(15,floor(k))&&k<17.5
  row.forEach((v,c)=>{if(!v)return
   const x=(c-r/2)*.128,y=.90-r*.116,h=.053*e
   pen.plate([[-h,-h*.92],[h,-h*.92],[h,h*.92],[-h,h*.92]].map(p=>[p[0]+x,p[1]+y]),.75*sin(r*.45-t*.3),.96,newest)})
 })
}
/* 証明の工房: 丸と三角の組を二度使い、片方ずつ取り出して、逆の順に組み直す */
const curve=(...p)=>s=>{const r=1-s;return [0,1,2].map(k=>r*r*r*p[0][k]+3*r*r*s*p[1][k]+3*r*s*s*p[2][k]+s*s*s*p[3][k])}
const branch=s=>[curve([0,.56,0],[0,.36,0],[s*.80,.48,s*.5],[s*.80,.14,s*.75]),curve([s*.80,-.10,s*.75],[s*.80,-.44,s*.6],[s*.2,-.28,.1],[s*.2,-.58,0])]
const L2=branch(-1),R2=branch(1)
function proof(t,pen){
 const sway=.16*sin(t*.31),turn=(x,y,d)=>[x,y,d+sway*x]
 const tri=(x,y,d,r,a)=>{const A=[x,y+r],B=[x-r*.93,y-r*.62],C=[x+r*.93,y-r*.62];pen.plate([A,B,C,[(A[0]+C[0])/2,(A[1]+C[1])/2]],turn(x,y,d)[2],a)}
 const box=(x,y,w,h,d)=>{for(const s of [-1,1]){const a=turn(x+s*w,y+h,d),b=turn(x+s*w,y-h,d),c=turn(x+s*(w-.07),y+h,d),e=turn(x+s*(w-.07),y-h,d);pen.wire(...a,...b,.012);pen.wire(...a,...c,.012);pen.wire(...b,...e,.012)}}
 const path=(f,w)=>{let p=f(0);for(let i=1;i<=18;i++){const q=f(i/18);pen.wire(...turn(...p),...turn(...q),w);p=q}}
 // 初めの組、取り出す部品、逆順の組
 box(0,.78,.42,.20,0);pen.bead(...turn(-.19,.78,0),.115);tri(.19,.765,0,.145,.95)
 for(const f of [...L2,...R2])path(f,.0155)
 pen.bead(...turn(0,.56,0),.034)
 for(const s of [-1,1]){const x=s*.80
  let p=null;for(let i=0;i<=12;i++){const a=PI+i/12*PI,q=turn(x+.21*cos(a),.06+.18*sin(a),s*.75);if(p)pen.wire(...p,...q,.013);p=q}
  if(s<0)tri(x,.055,-.75,.11,.95);else pen.bead(...turn(x,.05,.75),.085)}
 box(0,-.78,.42,.20,0);tri(-.19,-.795,0,.145,.95)
 {let p=null;for(let i=0;i<=16;i++){const q=turn(.19+.112*cos(i/16*tau),-.78+.112*sin(i/16*tau),0);if(p)pen.wire(...p,...q,.005);p=q}}
 // 丸が一つ、右の道を通って、逆順の組の右側へ収まる
 const u=t%9,k=S(u/2.6),m=S((u-3)/2.6),e=S((u-5.6)/.8)
 const q=u<2.8?R2[0](k):u<5.6?R2[1](m):[mix(.2,.19,e),mix(-.58,-.78,e),0]
 const back=S((u-8.2)/.8),r=mix(.06,.105,e)
 pen.bead(...turn(...q),max(.004,r*(1-back)*S(u*3)),1)
}

/* 境界の生まれる街: 縦の人と横の人。近所に同じ仲間が半分もいない人が、一人ずつ引っ越す */
const TOWN=13,around=Array.from({length:TOWN*TOWN},(_,i)=>{const x=i%TOWN,y=floor(i/TOWN),l=[];for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)if((a||b)&&x+a>=0&&x+a<TOWN&&y+b>=0&&y+b<TOWN)l.push((y+b)*TOWN+x+a);return l})
const moves=[],homes=[] // homes[k][n]: k 回引っ越したあとの n 番の人の家
{
 const order=[...around.keys()].map(i=>[seeded(i+311),i]).sort((a,b)=>a[0]-b[0]).map(p=>p[1]),people=order.slice(26),board=Array(TOWN*TOWN).fill(-1)
 people.forEach((h,n)=>board[h]=n);const kind=n=>n%2
 const happy=(h,n,gone)=>{let all=0,same=0;for(const i of around[h])if(board[i]>=0&&i!==gone){all++;same+=kind(board[i])===kind(n)}return !all||same/all>=.5}
 let home=[...people],r=900;homes.push([...home])
 for(;moves.length<150;){
  const can=[];home.forEach((h,n)=>{if(!happy(h,n,-1)){const to=[];board.forEach((b,i)=>{if(b<0&&happy(i,n,h))to.push(i)});if(to.length)can.push([n,to])}})
  if(!can.length)break
  const [n,to]=can[floor(seeded(r++)*can.length)],b=to[floor(seeded(r++)*to.length)]
  moves.push([n,home[n],b]);board[home[n]]=-1;board[b]=n;home[n]=b;homes.push([...home])
 }
}
function town(t,pen){
 // 引っ越しが進み、しばらく止まり、静かに元へ戻る
 const M=moves.length,go=M*.34,u=(t+go*.45)%(go+14),k=u<go?u/.34:u<go+7?M:M*(1-S((u-go-7)/7)),i=min(M-1,floor(k)),e=S((k-i)*1.15),[who]=moves[i]
 const at=h=>[(h%TOWN-6)*.148,(6-floor(h/TOWN))*.148],now=homes[i]
 now.forEach((h,n)=>{
  let [x,y]=at(h);const up=n%2,l=.056;let d=(up?.62:-.5)+.16*sin(t*.3+x*2+y)
  if(n===who){const b=at(moves[i][2]);x=mix(x,b[0],e);y=mix(y,b[1],e);d+=.3*sin(PI*e)}
  const w=n===who?.030:up?.021:.021
  if(up)pen.wire(x,y-l,d,x,y+l,d,w,n===who);else pen.wire(x-l,y,d,x+l,y,d,w,n===who)
 })
}

const api={hanoi,torus,boxes,light,rhythm,wheels,growing,residues,pascal,proof,town,check:{rows,squares,states,arcs,best,time,hill,moves,homes,around}}
if(typeof module!=='undefined')module.exports=api;else root.Figures=api
})(globalThis)
