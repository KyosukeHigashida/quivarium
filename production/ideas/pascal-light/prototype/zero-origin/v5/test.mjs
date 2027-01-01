import test from 'node:test';
import assert from 'node:assert/strict';
import {pick,table,edge,fullPoint,localPoint} from './dist/model.js';
test('all displayed cells vs exact integers; nonzero counts, sum of parents, hit positions',()=>{
 for(const p of [2,3,5])for(let n=0;n<256;n++){
  let b=1n,total=0;
  for(let k=0;k<=n;k++){
   const s=pick(n,k,p),v=Number(b%BigInt(p));
   assert.equal(s.v,v);total+=+(v!==0);
   if(n)assert.equal((s.l+s.r)%p,v);
   assert.deepEqual(fullPoint(.5+(k-n/2)/256,(n+.5)/256,p),s);
   if(k>0)assert.deepEqual(localPoint(s,-.5,-1),pick(n-1,k-1,p));
   b=b*BigInt(n-k)/BigInt(k+1);
  }
  assert.equal(pick(n,0,p).count,total);
 }
});
test('adjacent full and empty interiors; no composite extrapolation',()=>{
 for(const p of [2,3,5]){
  const n=edge(p);
  assert.equal(pick(n-1,0,p).count,n);
  assert.equal(pick(n,0,p).count,2);
  for(let i=1;i<n;i++)assert.equal(table(p)[n-1][i-1]+table(p)[n-1][i],p);
 }
 assert.throws(()=>table(4),RangeError);
 assert.equal(6%4,2); // fourth row middle for composite modulus 4
 assert.deepEqual(fullPoint(-1,2,2),pick(255,0,2));
});

import {origins} from './dist/model.js';
test('independent classification from integer parent coefficients',()=>{
 for(const p of [2,3,5]){
  let up=[];
  for(let n=0;n<256;n++){
   const row=[],m=origins(p)[n];
   let a=0,b=0;
   for(let k=0;k<=n;k++){
    const L=up[k-1]??0n,R=up[k]??0n,P=BigInt(p);
    const value=n?L+R:1n;row.push(value);
    const fresh=value%P===0n&&L%P!==0n&&R%P!==0n;
    assert.equal(m.born[k],+fresh);
    a+=+fresh;b+=+(n>0&&L%P===0n&&R%P===0n);
   }
   assert.equal(a,m.births);assert.equal(b,m.continued);
   assert.equal(a+b+pick(n,0,p).count,n+1);
   up=row;
  }
  const r=edge(p);
  assert.equal(origins(p)[r].births,r-1);
  assert.equal(origins(p)[r+1].continued,r-2);
  assert.equal(origins(p)[r+1].births,0);
 }
 // Both kinds can coexist on one row. Sum greater than p need not be zero.
 assert.ok(origins(2).some(x=>x.births*x.continued>0));
 assert.equal(pick(80,40,3).v,1);
 assert.equal(origins(3)[80].born[40],0);
});

import {integerRows} from './dist/model.js';
test('ordinary addition precedes residues, same cell through the transition',()=>{
 const exact=integerRows(7);
 assert.deepEqual(exact[6],[1,6,15,20,15,6,1]);
 for(const p of [2,3,5])for(let n=0;n<exact.length;n++)for(let k=0;k<=n;k++){
  assert.equal(exact[n][k]%p,pick(n,k,p).v);
 }
});



import {transitionState,TRANSITION_END,rebuildState,COLLAPSE_MS,REBUILD_MS} from './dist/model.js';
test('growth and zoom share a front, with no completed pattern before zoom',()=>{
 let last=-1,z=-1,overlap=false;
 for(let ms=0;ms<=TRANSITION_END;ms+=5){
  const s=transitionState(ms);
  assert.ok(s.front>=last&&s.zoom>=z);last=s.front;z=s.zoom;
  assert.ok(s.rows.every((v,i,a)=>!i||v<=a[i-1]));
  if(s.zoom>0&&s.zoom<1&&s.front>7&&s.front<256)overlap=true;
 }
 assert.ok(overlap);assert.equal(transitionState(TRANSITION_END).complete,true);
 assert.ok(Math.abs(transitionState(TRANSITION_END).front-256)<1e-8);
});
test('old pattern collapses before the new front starts, uninterrupted top-down',()=>{
 let last=0;
 for(let ms=0;ms<=COLLAPSE_MS+REBUILD_MS;ms+=5){
  const s=rebuildState(ms);assert.ok(s.front>=last);last=s.front;
  if(s.collapse<1)assert.equal(s.front,0);
 }
 assert.equal(rebuildState(COLLAPSE_MS+REBUILD_MS).front,256);
});

import {stageGeometry,stagePoint,stagePick,tileReveal,ROW_RATIO,smooth} from './dist/model.js';
test('one projection: square tiles, fixed lattice ratio, artwork stays large throughout',()=>{
 for(const [w,h] of [[343,306.25],[358,319.64],[320,285.71],[650,580.36],[280,250]]){
  const first=stageGeometry(w,h,7),last=stageGeometry(w,h,256);
  assert.ok(last.width>=first.width-1e-9);
  assert.ok(last.width>=w-24);
  let prev=first;
  for(let ms=0;ms<=TRANSITION_END;ms+=5){
   const st=transitionState(ms),geo=stageGeometry(w,h,st.depth);
   assert.ok(geo.width>=first.width-1e-9);
   assert.ok(Math.abs(geo.dy/geo.pitch-ROW_RATIO)<1e-12);
   assert.ok(geo.top>0&&geo.top+(st.depth-1)*geo.dy<=h);
   assert.ok(Math.abs(geo.width-prev.width)<2);
   prev=geo;
  }
  assert.deepEqual(stageGeometry(w,h,transitionState(TRANSITION_END).depth),last);
  for(const [n,k] of [[0,0],[2,1],[128,64],[255,0],[255,255]]){
   assert.deepEqual(stagePick(last,...stagePoint(last,n,k),3),pick(n,k,3));
  }
  const justBefore=stageGeometry(w,h,transitionState(TRANSITION_END-16).depth);
  assert.ok(Math.abs(justBefore.pitch-last.pitch)<.01);
 }
});
test('tile reveal is continuous and uniformly scaled; terminal reveal fully settles',()=>{
 for(const pitch of [1,2,4,5,25,60]){
  const span=Math.min(4,Math.max(1,3/pitch));
  const end=256+(span-1)*smooth((256-250)/6);
  assert.equal(tileReveal(end,255,span).scale,1);
  assert.equal(tileReveal(end,255,span).alpha,1);
  const q=tileReveal(end-.001,255,span);
  assert.ok(q.alpha>.99999&&q.scale>.99999);
 }
});
