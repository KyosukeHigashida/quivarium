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
