import {act,group,types,character,brushCoverage} from './original/model.js';
export const n=65, count=n*n;
const order=Array.from({length:count},(_,i)=>i);
const perm=group.map(g=>Uint16Array.from(act(order,g)));
const weights=types.map(t=>group.map(g=>character(t,g)*(t==='E'?.25:.125)));
export function split(ink,layers=types.map(()=>new Float64Array(count))){
  for(let k=0;k<5;k++){
    const out=layers[k];out.fill(0);
    for(let j=0;j<8;j++){
      const w=weights[k][j],p=perm[j];
      if(w)for(let i=0;i<count;i++)out[i]+=w*ink[p[i]];
    }
  }
  return layers;
}
export function mix(ink,part,t,out=new Float64Array(count)){
  for(let i=0;i<count;i++)out[i]=t*ink[i]+(1-t)*part[i];
  return out;
}
export function stroke(ink,start,tip,width,sign){
  const base=ink.slice(),covered=new Float32Array(count);
  let last=start;
  return {base,add(p){
    for(const [i,v] of brushCoverage(n,last,p,width)){
      if(v>covered[i]){
        covered[i]=v;ink[i]=base[i]+(sign-base[i])*v;
      }
    }
    last=p;
  }};
}
// Sample a single curved sprig at the same cell centres as the brush.
export function motif(){
  const f=new Float64Array(count);
  const dot=(x,y,r,v=1)=>{
    for(const [i,a] of brushCoverage(n,[x,y],[x,y],2*r)) f[i]=Math.max(f[i],v*a);
  };
  function leaf(x,y,cx,cy,u,v,w,opacity=1){
    for(let j=0;j<=85;j++){
      const t=j/85,b=1-t;
      dot(x*b*b+2*cx*t*b+u*t*t,y*b*b+2*cy*t*b+v*t*t,w*Math.sin(Math.PI*t)**.87+.02,opacity);
    }
  }
  leaf(30,37,47,29,51,7,.65);
  leaf(36,33,54,33,61,21,2.9);
  leaf(38,32,43,21,33,12,3.1);
  leaf(44,25,57,24,58,14,2.05,.86);
  leaf(47,19,43,11,49,4,2.2);
  leaf(46,21,43,15,39,14,1.45,.72);
  leaf(49,14,55,11,56,6,1.22,.88);
  dot(55,34,1.75);dot(59,31,1.05,.7);dot(57,37,.68);
  return f;
}
