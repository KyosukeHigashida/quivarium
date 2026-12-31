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
