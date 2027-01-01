import {rows,lucasNonzero} from './base/model.js';
const tables=new Map();
export function table(p){
 if(![2,3,5].includes(p))throw RangeError('modulus');
 if(!tables.has(p))tables.set(p,rows(256,p));
 return tables.get(p);
}
const clip=(a,m)=>Math.max(0,Math.min(m,Math.round(a)));
export function pick(n,k,p){
 n=clip(n,255);k=clip(k,n);
 const a=table(p),up=a[n-1];
 return {n,k,p,l:up?.[k-1]??0,r:up?.[k]??0,v:a[n][k],count:lucasNonzero(n,p)};
}
export const edge=p=>({2:128,3:81,5:125})[p];
export function fullPoint(x,y,p){
 const n=clip(y*256-.5,255);
 return pick(n,(x-.5)*256+n/2,p);
}
export function localPoint(s,x,y){
 const dy=Math.round(y);
 return pick(s.n+dy,s.k+Math.round(x+dy/2),s.p);
}

// Only interior cells can vanish. When a+b ≡ 0 and 0≤a,b<p,
// the sum of the two residues is either 0 or exactly p.
const maps=new Map();
export function origins(p){
 if(!maps.has(p)){
  const data=table(p);
  const levels=data.map((row,n)=>{
   const born=new Uint8Array(n+1);
   let births=0,continued=0;
   for(let k=1;k<n;k++){
    if(row[k]!==0)continue;
    if(data[n-1][k-1]+data[n-1][k]===p){born[k]=1;births++}
    else continued++;
   }
   return {born,births,continued};
  });
  maps.set(p,levels);
 }
 return maps.get(p);
}

// Small exact integer triangle used before taking residues.
export function integerRows(count=7){
 if(!Number.isInteger(count)||count<1||count>30)throw RangeError('row count');
 const out=[[1]];
 for(let n=1;n<count;n++){
  const up=out[n-1];out.push(Array.from({length:n+1},(_,k)=>(up[k-1]??0)+(up[k]??0)));
 }
 return out;
}


// A single advancing front controls both the visible rows and the camera.
const clamp=x=>Math.max(0,Math.min(1,x));
export const TRANSITION_END=5100, COLLAPSE_MS=460, REBUILD_MS=1900;
export function transitionState(ms){
 const t=clamp(ms/TRANSITION_END);
 const front=Math.expm1(Math.log(257)*t);
 // Leave room ahead of the front, never zoom into an already-completed mosaic.
 const depth=Math.min(256,Math.max(7,front+2.5));
 const zoom=clamp(Math.log(depth/7)/Math.log(256/7));
 return {front,depth,zoom,rows:Array.from({length:7},(_,n)=>clamp(front-n)),complete:t===1};
}
export function rebuildState(ms){
 const collapse=clamp(ms/COLLAPSE_MS);
 const t=clamp((ms-COLLAPSE_MS)/REBUILD_MS);
 // Slow initial rows, then a visibly accelerating wave.
 const front=256*(.25*t+.75*t*t);
 return {collapse,front,complete:t===1};
}
