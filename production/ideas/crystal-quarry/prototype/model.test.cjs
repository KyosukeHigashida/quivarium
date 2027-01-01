const M=require('./model.js'),W=require('./works.js'),A=require('assert')
A.equal(M.count(2,2,2),20n);A.equal(M.count(3,3,3),980n);A.equal(M.count(1,1,1),2n);console.log('6x6x6:',M.count(6,6,6))
// 2×2×2 を一手ずつたどると、20通りすべてに着く
{const seen=new Set,go=p=>{const k=[...p.h].join();if(seen.has(k))return;seen.add(k);for(let x=0;x<2;x++)for(let y=0;y<2;y++)for(const d of [1,-1]){const q=new M.Pile(2);q.h.set(p.h);if(q.move(x,y,d))go(q)}};go(new M.Pile(2));A.equal(seen.size,20)}
// 立方体の影は正六角形
{const r=[[0,0,1],[1,0,1],[1,0,0],[1,1,0],[0,1,0],[0,1,1]].map(p=>Math.hypot(...M.flat(...p)));r.forEach(x=>A(Math.abs(x-1)<1e-9))}
const mono=(n,at)=>{for(let y=0;y<n;y++)for(let x=0;x<n;x++){if(x)A(at(x-1,y)>=at(x,y));if(y)A(at(x,y-1)>=at(x,y))}}
{const p=new M.Pile(12),r=M.random(3);for(let i=0;i<60;i++){p.stir(500,r);p.raise(5,6,8);mono(12,(x,y)=>p.at(x,y))}}
A.equal(W.length,6)
for(const kind of ['wide','tall'])for(const seed of [1,7,20]){
 const q=new M.Quarry(kind,seed),G=q.G,f=(x,y)=>q.at(x-q.O,y-q.O)
 for(let k=0;k<G*G;k++)A(q.lo[k]<=q.hi[k],kind+' の部屋どうしが両立しない')
 const check=()=>{mono(G,f);for(const [x,y,z] of q.rooms)for(let i=0;i<M.R;i++){A(q.at(x-1,y+i)>=z+M.R);A(q.at(x+i,y-1)>=z+M.R);A(q.at(x+M.R,y+i)<=z);A(q.at(x+i,y+M.R)<=z)}
  const [x,y,z]=q.slab;for(let i=0;i<M.SLAB[0];i++)for(let j=0;j<M.SLAB[1];j++)A.equal(q.at(x+i,y+j),z)}
 check();const r=M.random(5);let n=0;for(let i=0;i<4e5;i++)if(q.move((r()*G|0)-q.O,(r()*G|0)-q.O,r()<.5?1:-1))n++
 A(n>1000);check();console.log(kind,seed,'deep',q.deep.toFixed(1),'moves',n)
}
console.log('ok')
