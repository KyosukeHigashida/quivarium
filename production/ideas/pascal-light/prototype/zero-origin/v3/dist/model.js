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


// First seven exact rows are transformed in order, then the residue pattern extends.
// Clock is separate from hit testing and mathematical state.
export const DYE_ROW_MS=430, DYE_FLIP_MS=290, DYE_HOLD_MS=750, EXTEND_MS=1750;
export const DYE_END=6*DYE_ROW_MS+DYE_FLIP_MS;
export const TRANSITION_END=DYE_END+DYE_HOLD_MS+EXTEND_MS;
export function transitionState(ms){
 const clamp=x=>Math.max(0,Math.min(1,x));
 const rows=Array.from({length:7},(_,n)=>clamp((ms-n*DYE_ROW_MS)/DYE_FLIP_MS));
 const extend=clamp((ms-DYE_END-DYE_HOLD_MS)/EXTEND_MS);
 const smooth=extend*extend*(3-2*extend);
 return {rows,extend:smooth,count:7*Math.pow(256/7,smooth),complete:ms>=TRANSITION_END};
}
