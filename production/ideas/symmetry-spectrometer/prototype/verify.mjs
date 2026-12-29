import {test} from 'node:test';
import assert from 'node:assert/strict';
import {split,mix,stroke,motif,n,count} from './dist/field.js';
import {decompose,types} from './original/model.js';
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-10, x+' != '+y);
const v=Float64Array.from({length:count},(_,i)=>Math.sin(i*3.7)+Math.cos(i/7));
test('全画素で半回転の差・正方形の8点の平均・他の成分と独立に照合',()=>{
  const parts=split(v),reference=decompose(Array.from(v));
  for(let i=0;i<count;i++){
    const x=i%n,y=Math.floor(i/n),u=n-1-x,w=n-1-y;
    close(parts[4][i],(v[i]-v[count-1-i])/2);
    const points=[[x,y],[u,w],[u,y],[x,w],[y,x],[w,u],[y,u],[w,x]];
    close(parts[0][i],points.reduce((s,[a,b])=>s+v[b*n+a],0)/8);
    close(parts.reduce((s,p)=>s+p[i],0),v[i]);
    parts.forEach((p,j)=>close(p[i],reference[types[j]][i]));
  }
});
test('原点と対称な入力の消失、一般位置の8点、鏡上の符号相殺',()=>{
  for(const i of [0,32,32*n+32,749]){
    const a=new Float64Array(count);a[i]=a[count-i-1]=1;
    assert.ok(split(a)[4].every(x=>x===0));
  }
  const a=new Float64Array(count);a[4*n+8]=1;
  assert.equal(split(a)[0].filter(x=>x!==0).length,8);
  a.fill(0);a[32]=1;assert.ok(split(a)[1].every(x=>x===0));
});
test('重ね合わせは選んだ成分を保持し残りの4つだけをスケールする',()=>{
  const x=motif(),ps=split(x);
  for(const t of [0,.01,.37,.5,.99,1])ps.forEach((p,j)=>{
    const m=mix(x,p,t);
    m.forEach((value,i)=>close(value,ps.reduce((s,q,k)=>s+q[i]*(j===k?1:t),0)));
  });
});
test('長い一筆、折り返し、端点、取消の原画',()=>{
  const x=new Float64Array(count),s=stroke(x,[0,0],[0,0],3.15,1);
  s.add([65,65]);const a=x.slice();s.add([0,0]);
  for(let i=0;i<n;i++)close(x[i*n+i],1);
  x.forEach((v,i)=>close(v,a[i]));
  assert.ok(s.base.every(v=>v===0));
});
