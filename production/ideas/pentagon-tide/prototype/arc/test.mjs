import test from 'node:test';
import assert from 'node:assert/strict';
import {layout,pair,turn} from './dist/floor.js';
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' ≠ '+y);
const sub=([x,y],[u,v])=>[x-u,y-v];
const dist=(a,b)=>Math.hypot(...sub(a,b));
const cross=([x,y],[u,v])=>x*v-y*u;
const area=p=>p.reduce((s,a,i)=>s+cross(a,p[(i+1)%p.length])/2,0);
test('limits, convexity, lengths, congruence and area',()=>{
  for(const v of [-.01,1.01,NaN])assert.throws(()=>pair(v),RangeError);
  for(let i=0;i<=1000;i++){
    const r=i/1000,{P,Q,U,V,C,edges}=pair(r);
    const lens=P.map((a,j)=>dist(a,P[(j+1)%5]));
    [1-r,Math.sqrt(1-r+r*r),r,1,r].forEach((x,j)=>near(x,lens[j]));
    assert.equal(lens.filter(x=>x>0).length,edges);
    if(i===1000)near(dist(P[0],P[3]),Math.SQRT2);
    const q=turn(P,C,1);
    for(let j=0;j<5;j++){
      if(i&&i<1000)assert.ok(cross(sub(P[(j+1)%5],P[j]),sub(P[(j+2)%5],P[j]))>0);
      near(dist(q[j],Q[j]),0);
      for(let k=0;k<5;k++)near(dist(P[j],P[k]),dist(Q[j],Q[k]));
    }
    const cosine=(1+r)/2/Math.sqrt(1-r+r*r);
    near(area(P),r*Math.sqrt((1+cosine)/2)+Math.sqrt(3)/4*(1-r));
    near(area(P)+area(Q),cross(U,V));
  }
});
// Even-odd test in world space, independent of the viewport cell enumeration.
function inside(poly,x,y){
  let hit=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [a,b]=poly[i],[c,d]=poly[j];
    if((b>y)!=(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit;
  }
  return +hit;
}
function misses(r,bad=false){
  const {P,Q,V}=pair(r);
  const [dx,dy]=bad?P[4].map(v=>2*v):V;
  let wrong=0;
  for(let a=0;a<24;a++)for(let b=0;b<24;b++){
    const s=(a+.314159)/24,t=(b+.271828)/24;
    let n=0;
    for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
      const x=s-i+dx*(t-j),y=dy*(t-j);
      n+=inside(P,x,y)+inside(Q,x,y);
    }
    if(n!==1)wrong++;
  }
  return wrong;
}
test('one cover per generic sample, omitted shift causes overlaps',()=>{
  for(const r of [0,.001,.25,.5,.75,.999,1])assert.equal(misses(r),0);
  assert.ok(misses(.5,true)>0);
});
test('visible handle, complete viewport coverage and centered proof',()=>{
  for(const [w,h] of [[375,406],[390,422],[708,657],[399,303],[320,300]]){
    for(let i=0;i<=50;i++)for(const zoom of [0,.45,1]){
      const {p,q,u,v,I,J,pivot,size}=layout(w,h,i/50,zoom);
      if(zoom===0){
        near(p[1][0],w/2-(1-i/50)*size);
        assert.ok(p[1][0]>=24&&p[1][1]+24<h);
      }
      if(zoom===1){
        near(pivot[0],w/2);near(pivot[1],h/2);
        for(const a of p)assert.ok(dist(a,pivot)<Math.min(w,h)/2);
      }
      for(const x of [.17,w*.322,w-.13])for(const y of [.24,h*.43,h-.19]){
        let n=0;
        for(let a=I[0];a<=I[1];a++)for(let b=J[0];b<=J[1];b++)
          for(const poly of [p,q])n+=inside(poly,x-a*u[0]-b*v[0],y-a*u[1]-b*v[1]);
        assert.equal(n,1);
      }
    }
  }
});

import {sweep,arcPoint} from './dist/floor.js';
test('tip on fixed semicircle, inverse gesture across atan2 seam, rigid motion',()=>{
 for(let i=0;i<=100;i++){
   const {p,q,pivot:o}=layout(320,275,i/100,1);
   let last=sub(p[1],o),amount=0;
   for(let j=0;j<=90;j++){
    const t=j/90,vertices=turn(p,o,t),a=arcPoint(p[1],o,t),v=sub(a,o);
    amount+=sweep(last,v);near(t,amount);near(sweep(v,last),-sweep(last,v));last=v;
    near(dist(a,o),dist(p[1],o));
    near(dist(a,p[1]),2*dist(p[1],o)*Math.sin(Math.PI*t/2));
    for(let k=0;k<5;k++){
     near(dist(vertices[k],a),dist(p[k],p[1]));
     if(j===90)near(dist(vertices[k],q[k]),0);
    }
    assert.ok(a[0]>17&&a[0]<303&&a[1]>17&&a[1]<258);
   }
 }
});
