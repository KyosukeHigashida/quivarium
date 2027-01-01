// 結晶の採石場の数学。DOM も描画も使わない。
// 石の山は高さの表 h(x,y)。x でも y でも奥から手前へ低くなる(単調)とき、斜めから見た面は菱形の敷き詰めになる。
// 箱を一つ足す・抜く操作は、単調さが崩れない場所でだけ許す。
const Model=(()=>{
const R=6 // 作品の部屋は 6×6×6 の穴
const C=Math.sqrt(3)/2
// 箱の角を絵の座標へ。単位は箱の一辺
const flat=(x,y,z)=>[(x-y)*C,z-(x+y)/2]
function random(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

// n×n×n の箱の中の山
class Pile{
 constructor(n,v=0){this.n=n;this.h=new Int16Array(n*n).fill(v)}
 at(x,y){return this.h[y*this.n+x]}
 can(x,y,d){
  const n=this.n,v=this.at(x,y)+d
  if(v<0||v>n)return false
  return d>0?(!x||this.at(x-1,y)>=v)&&(!y||this.at(x,y-1)>=v):(x===n-1||this.at(x+1,y)<=v)&&(y===n-1||this.at(x,y+1)<=v)
 }
 move(x,y,d){if(!this.can(x,y,d))return false;this.h[y*this.n+x]+=d;return true}
 stir(k,rnd){let done=0;for(let i=0;i<k;i++)if(this.move(rnd()*this.n|0,rnd()*this.n|0,rnd()<.5?1:-1))done++;return done}
 // (x,y) を v 以上へ。奥の箱も、単調さに要るぶんだけ上がる
 raise(x,y,v){for(let j=0;j<=y;j++)for(let i=0;i<=x;i++){const k=j*this.n+i;if(this.h[k]<v)this.h[k]=v}}
 get volume(){return this.h.reduce((a,b)=>a+b,0)}
}
// 箱 a×b×c に収まる山の総数(マクマホンの公式)
function count(a,b,c){let p=1n,q=1n;for(let i=1;i<=a;i++)for(let j=1;j<=b;j++)for(let k=1;k<=c;k++){p*=BigInt(i+j+k-1);q*=BigInt(i+j+k-2)}return p/q}

// 部屋の中心(絵の座標)。題名は広い上面 a×b に彫る
const LAYOUT={
 wide:{rooms:[[-4,9],[10.4,9],[24.8,9],[-10.8,-8.2],[3.6,-8.2],[18,-8.2]],title:[-20.5,9.4],size:[62,41]},
 tall:{rooms:[[6.7,13.25],[-6.7,10.25],[6.7,-3],[-6.7,-6],[6.7,-19.25],[-6.7,-22.25]],title:[-6.5,23.5],size:[28.6,67]},
}
const SLAB=[4,14]
class Quarry{
 constructor(kind,seed=7,G=108){
  const L=LAYOUT[kind],rnd=random(seed),O=G/2;this.G=G;this.O=O;this.size=L.size
  const corner=([u,v],a,b,c)=>{const d=u/C,s=-v/1.5,x=Math.round((s+d)/2-a/2),y=Math.round((s-d)/2-b/2);return [x,y,Math.round(-(x+y)-(a+b+c)/2)]}
  this.rooms=L.rooms.map(p=>corner(p,R,R,R))
  this.slab=corner(L.title,...SLAB,0)
  // それぞれの穴の奥は高く、手前は低い。その条件だけを満たす高さの範囲
  const need=[] // [x,y,z] ここより奥は z 以上
  const top=[]  // [x,y,z] ここより手前は z 以下
  for(const [x,y,z] of this.rooms){need.push([x-1,y+R-1,z+R],[x+R-1,y-1,z+R],[x+R-1,y+R-1,z]);top.push([x+R,y,z],[x,y+R,z],[x,y,z+R])}
  {const [x,y,z]=this.slab,[a,b]=SLAB;need.push([x+a-1,y+b-1,z]);top.push([x,y,z])}
  const lo=this.lo=new Int16Array(G*G).fill(-9999),hi=this.hi=new Int16Array(G*G).fill(9999),code=this.code=new Uint8Array(G*G)
  for(let j=0;j<G;j++)for(let i=0;i<G;i++){const k=j*G+i,x=i-O,y=j-O
   for(const [a,b,c] of need)if(x<=a&&y<=b&&c>lo[k])lo[k]=c
   for(const [a,b,c] of top)if(x>=a&&y>=b&&c<hi[k])hi[k]=c
   this.rooms.forEach((r,n)=>{if(x>=r[0]&&x<r[0]+R&&y>=r[1]&&y<r[1]+R)code[k]=n+1})
   const s=this.slab;if(x>=s[0]&&x<s[0]+SLAB[0]&&y>=s[1]&&y<s[1]+SLAB[1])code[k]=7
  }
  // 大きな石(3×3×3)の段から始める。細かい箱は、触ったところに現れる
  const B=3,M=Math.ceil(G/B),big=new Int16Array(M*M),mid=O/B
  const at=(x,y)=>x<0||y<0||x>=M||y>=M?-(x+y)+2*mid:big[y*M+x]
  for(let y=0;y<M;y++)for(let x=0;x<M;x++)big[y*M+x]=-(x+y)+2*mid
  for(let n=0;n<M*M*60;n++){const x=rnd()*M|0,y=rnd()*M|0,d=rnd()<.5?1:-1,v=at(x,y)+d
   if(Math.abs(v+x+y-2*mid)<3&&(d>0?at(x-1,y)>=v&&at(x,y-1)>=v:at(x+1,y)<=v&&at(x,y+1)<=v))big[y*M+x]=v}
  this.h=new Int16Array(G*G);this.rest=new Int16Array(G*G)
  for(let j=0;j<G;j++)for(let i=0;i<G;i++){const k=j*G+i;this.h[k]=this.rest[k]=Math.max(lo[k],Math.min(hi[k],big[(j/B|0)*M+(i/B|0)]*B-2))}
  this.deep=0;for(let j=0;j<G;j++)for(let i=0;i<G;i++)this.deep=Math.max(this.deep,Math.abs(this.h[j*G+i]+i+j-2*O)/3)
  this.deep=Math.max(R/2,this.deep)+1.4
 }
 at(x,y){const i=x+this.O,j=y+this.O;return i<0||j<0||i>=this.G||j>=this.G?-(x+y):this.h[j*this.G+i]}
 // 動かせるのは、部屋と題名のほかの石
 can(x,y,d){
  const i=x+this.O,j=y+this.O,G=this.G;if(i<1||j<1||i>=G-1||j>=G-1)return false
  const k=j*G+i,v=this.h[k]+d
  if(this.code[k]||v<this.lo[k]||v>this.hi[k]||Math.abs(v+x+y)/3>this.deep-1)return false
  return d>0?this.h[k-1]>=v&&this.h[k-G]>=v:this.h[k+1]<=v&&this.h[k+G]<=v
 }
 move(x,y,d){if(!this.can(x,y,d))return false;this.h[(y+this.O)*this.G+x+this.O]+=d;return true}
 // 絵の上の一点に見えている石
 pick(u,v){
  const d=u/C,s=-v/1.5;let x=(s+d)/2+this.deep,y=(s-d)/2+this.deep,z=-s+this.deep
  for(let n=0;n<200;n++){
   const i=Math.ceil(x-1e-6)-1,j=Math.ceil(y-1e-6)-1,h=this.at(i,j),t=Math.min(x-i,y-j)
   if(z-t<=h)return [i,j]
   x-=t;y-=t;z-=t
  }
  return null
 }
}
return {R,C,SLAB,flat,random,Pile,count,Quarry,LAYOUT}
})()
if(typeof module!=='undefined')module.exports=Model
