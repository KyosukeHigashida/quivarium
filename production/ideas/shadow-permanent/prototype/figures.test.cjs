const F=require('./figures.js'),assert=require('node:assert/strict')
const names=Object.keys(F).filter(n=>n!=='check')
for(const n of names){let most=0,reach=0,reds=0
 for(let t=0;t<60;t+=1/20){let count=0,red=0
  const see=(x,y,d)=>{assert.ok([x,y,d].every(Number.isFinite),n);reach=Math.max(reach,Math.abs(x),Math.abs(y));assert.ok(Math.abs(d)<=1.35,n+' d '+d)}
  F[n](t,{bead(x,y,d,r,q){see(x,y,d);count++;red+=!!q},wire(x,y,d,X,Y,D,w,q){see(x,y,d);see(X,Y,D);count++;red+=!!q},plate(p,d,a,q){p.forEach(v=>see(...v,d));count++;red+=!!q}})
  most=Math.max(most,count);reds=Math.max(reds,red)}
 assert.ok(reach<=1.1&&reach>.8,n+' '+reach);assert.ok(reds>0);console.log(n,most,reach.toFixed(2))}
const {rows,squares,arcs,best,time,hill}=F.check
assert.equal(rows.flat().reduce((a,b)=>a+b),81);assert.equal(arcs.length,120)
assert.deepEqual(squares.map(s=>s.n),[1,1,2,3,5,8])
// 正方形は重ならず、8×13 をちょうど埋める
const seen=new Set();for(const s of squares)for(let i=0;i<s.n;i++)for(let j=0;j<s.n;j++){const k=[s.x+i,s.y+j].join();assert.ok(!seen.has(k));seen.add(k)}
assert.equal(seen.size,104);const xs=[...seen].map(k=>k.split(',').map(Number));assert.equal((Math.max(...xs.map(p=>p[0]))-Math.min(...xs.map(p=>p[0]))+1)*(Math.max(...xs.map(p=>p[1]))-Math.min(...xs.map(p=>p[1]))+1),104)
for(let x=-1;x<=1;x+=.05)assert.ok(time(x)>=time(best)-1e-9)
for(let i=0;i<4;i++)for(let j=0;j<4;j++){if(i)assert.ok(hill[i-1][j]>=hill[i][j]);if(j)assert.ok(hill[i][j-1]>=hill[i][j])}
// 3 は 17 の原始根。3^k の二乗は 3^(2k)
assert.equal(new Set(Array.from({length:16},(_,k)=>3**k%17)).size,16)
// 街: 誰も消えず、一軒に一人。最後は全員が満足する
const {moves,homes,around}=F.check;console.log('moves',moves.length)
for(const h of homes)assert.equal(new Set(h).size,h.length)
const end=homes.at(-1),who=new Map(end.map((h,n)=>[h,n]))
end.forEach((h,n)=>{const near=around[h].filter(i=>who.has(i));assert.ok(!near.length||near.filter(i=>who.get(i)%2===n%2).length*2>=near.length)})
console.log('ok')
