const fs=require('fs'),assert=require('node:assert/strict');
const js=fs.readFileSync('dist/index.html','utf8').split('<script>')[1].split('function strip')[0];
eval(js+`
for(n of [2,3]){
let a=Array.from({length:n*n},(_,i)=>i),target=tally(a).odd,N=0,M=0;
function visit(i){
 if(i<a.length){for(let j=i;j<a.length;j++){[a[i],a[j]]=[a[j],a[i]];visit(i+1);[a[i],a[j]]=[a[j],a[i]]}return}
 let t=tally(a),z=a.indexOf(a.length-1);N++;
 let inv=0;for(let j=0;j<a.length;j++)for(let k=0;k<j;k++)if(a[k]>a[j]&&k!==z)inv++;
 assert.equal(t.odd^target,(inv+(n===2&&z<2?1:0))%2);
 for(let j=0;j<a.length;j++)if(adjacent(z,j)){let d=a.slice();[d[j],d[z]]=[d[z],d[j]];let r=tally(d);assert.equal(r.odd,t.odd);assert.equal(Math.abs(t.c.length-r.c.length),1);M++}
}
visit(0);console.log(n,N,M)}
`)
