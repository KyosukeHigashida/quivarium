// 常設展の壁に映る「影の図」。画面の写しではなく、作品と同じ数学から毎回計算する。
// 図は中心 (0,0)、半径およそ1。d は奥行き (-1 壁側 .. 1 手前)。赤い部品は一つの図に一つだけ。
//   pen.bead(x,y,d,半径,赤)  pen.wire(x,y,d, X,Y,D, 太さ,赤)  pen.plate([[x,y]×4],d,濃さ,赤)
// 常設展に作品を加えるときは、作品の slug を名前にした関数を figures に足す。ないと普通の一覧になる。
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

/* 天翔ける轍: 車軸でつながる二つの輪と、そのあいだの糸 */
function wheels(t,pen){
 const yaw=.62+.18*sin(t*.17),roll=t*.5,cy=cos(yaw),sy=sin(yaw),tilt=.24
 const P=(a,side)=>{const z=.82*cos(a),y=.82*sin(a),x=side*.56,X=x*cy+z*sy,Z=z*cy-x*sy;return [X,y*cos(tilt)+Z*sin(tilt)*.5,Z*.9]}
 for(const s of [-1,1])for(let i=0;i<48;i++)pen.wire(...P(i/48*tau,s),...P((i+1)/48*tau,s),.017)
 for(let i=0;i<30;i++){const a=i/30*tau+roll;pen.wire(...P(a,-1),...P(a+2.0,1),.0052)}
 pen.bead(...P(roll,1),.055,1)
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

const seeded=n=>{const x=sin(n*127.1+3.7)*43758.5453;return x-floor(x)}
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

/* スライドパズルの裏の裏: 切り分けた同心円。規則どおりに一駒ずつすべって絵がそろい、最後の一枚が現れる */
const SIDE=3,LAST=SIDE*SIDE-1,beside=i=>[i%SIDE?i-1:-1,i%SIDE<SIDE-1?i+1:-1,i-SIDE,i+SIDE].filter(j=>j>=0&&j<=LAST)
const boards=[Array.from({length:LAST+1},(_,i)=>i)],slides=[] // boards[k][i]: 完成形から k 手くずした盤の、マス i の駒。LAST は空き
for(let hole=LAST,was=-1;slides.length<22;){
 const can=beside(hole).filter(i=>i!==was),i=can[floor(seeded(slides.length+48)*can.length)],b=[...boards.at(-1)]
 b[hole]=b[i];b[i]=LAST;slides.push([i,hole]);boards.push(b);was=hole;hole=i
}
// 絵は、中央の駒を中心にした輪。駒の境で切り、駒ごとの座標で持つ
const CELL=.60,HALF=.285,print=Array.from({length:LAST+1},()=>[])
print.forEach((lines,n)=>{
 const X=(n%SIDE-1)*CELL,Y=(1-floor(n/SIDE))*CELL,FINE=1440
 for(const r of [.19,.42,.68]){
  const at=k=>{const a=(k+.5)/FINE*tau+PI/4;return [r*cos(a)-X,r*sin(a)-Y]},inside=k=>at(k).every(v=>Math.abs(v)<=HALF)
  for(let k=0;k<FINE;k++)if(inside(k)){
   let end=k;while(end+1<=FINE&&inside(end+1))end++
   const parts=Math.ceil((end-k)/FINE*tau*r/.09)
   for(let i=0;i<parts;i++)lines.push([at(mix(k,end,i/parts)),at(mix(k,end,(i+1)/parts))])
   k=end
  }
 }
})
function slide(t,pen){
 const N=slides.length,pace=.62,go=N*pace,u=t%(go+6+go*.5+1.2)
 // そろえる、眺める、速くくずす
 const k=u<go?N-u/pace:u<go+6?0:min(N,(u-go-6)/(pace*.5)),i=min(N-1,floor(k)),e=u<go?1-S((1-(k-i))*1.5):S((k-i)*1.5)
 const cell=h=>[(h%SIDE-1)*CELL,(1-floor(h/SIDE))*CELL],whole=u<go?0:S((u-go-.5)/1.1)*(1-S((u-go-4.7)/1.1))
 const tile=(n,x,y,d,a)=>{
  pen.plate([[x-HALF,y+HALF],[x+HALF,y+HALF],[x+HALF,y-HALF],[x-HALF,y-HALF]],d,.42*a)
  for(const [p,q] of print[n])pen.wire(x+p[0],y+p[1],d,x+q[0],y+q[1],d,.021*a)
  if(n===(LAST>>1))pen.bead(x,y,d+.02,.085,1)
 }
 boards[i].forEach((n,h)=>{
  if(n===LAST)return
  let [x,y]=cell(h)
  if(h===slides[i][0]){const b=cell(slides[i][1]);x=mix(x,b[0],e);y=mix(y,b[1],e)}
  tile(n,x,y,.34*sin(n*2.4+t*.23)*(1-.6*whole),1)
 })
 if(whole>.01)tile(LAST,...cell(LAST),.8*(1-whole),whole)
}

export const figures={
 'hanoi':hanoi,
 'logic-proof-studio':proof,
 'emerging-boundaries':town,
 'longer-light':light,
 'soaring-tracks':wheels,
 'sliding-puzzle-beyond':slide,
}
export const model={states,arcs,step,best,time,homes,around,boards,slides}
