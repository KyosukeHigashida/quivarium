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


// Isotropic lattice: one pitch, a fixed vertical row spacing. No x/y zoom.
export const ROW_RATIO=7/8;
export const TRANSITION_END=5700, COLLAPSE_MS=460, REBUILD_MS=2200;
export const clamp=x=>Math.max(0,Math.min(1,x));
export const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export function stageGeometry(w,h,depth=256){
 const pad=8, width=Math.max(1,Math.min(w-2*pad,(h-2*pad)/((depth-1)*ROW_RATIO/depth+1/depth)));
 const pitch=width/depth,dy=pitch*ROW_RATIO, cx=w/2;
 // Stable top edge, exact same projection for entry, final frame and idle.
 return {pitch,dy,cx,top:pad+pitch/2,width,left:cx-width/2,height:((depth-1)*ROW_RATIO+1)*pitch,depth};
}
export function stagePoint(geo,n,k){return [geo.cx+(k-n/2)*geo.pitch,geo.top+n*geo.dy]}
export function stagePick(geo,x,y,p){
 const n=Math.max(0,Math.min(255,Math.round((y-geo.top)/geo.dy)));
 return pick(n,Math.round((x-geo.cx)/geo.pitch+n/2),p);
}
export function transitionState(ms){
 const t=clamp(ms/TRANSITION_END);
 // Exponential growth lets the first rows read as individual gestures.
 // Ease only the terminal quarter; both motion and change velocity end at zero.
 const a=(t-.75)/.25;
 const u=t<.75?t:.75+.25*(a+a*a-a*a*a);
 const front=t===1?256:Math.expm1(Math.log(257)*u);
 // differentiable max around 7; after that the occupied envelope remains large.
 const d=front-7,depth=Math.min(256,d<=-1?7:d>=1?front:7+(d+1)**2/4);
 const zoom=clamp(Math.log(depth/7)/Math.log(256/7));
 return {front,depth,zoom,rows:Array.from({length:7},(_,n)=>smooth(front-n)),complete:t===1,t};
}
export function rebuildState(ms){
 const collapse=clamp(ms/COLLAPSE_MS),t=clamp((ms-COLLAPSE_MS)/REBUILD_MS);
 const front=256*smooth(t/.88);
 return {collapse,front,marker:smooth((t-.88)/.12),complete:t===1};
}
export function tileReveal(front,n,span=1){
 // Uniform scale and opacity: never change height alone.
 const f=smooth((front-n)/span);
 return {alpha:f,scale:.72+.28*f};
}
