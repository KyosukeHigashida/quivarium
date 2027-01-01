// 全作品の影の図が、半径およそ1に収まり、数が壊れず、描く量が多すぎないことを確かめる
require('./works.js');const F=require('./figures.js');let bad=0
for(const w of ROOMS.flatMap(r=>r.works))for(const t of [0,3.3,7.7,19.1,61.3]){
 let n=0,far=0,nan=0,red=0;const see=(x,y,d,r=0)=>{far=Math.max(far,Math.abs(x)+r,Math.abs(y)+r);if(![x,y,d].every(Number.isFinite)||Math.abs(d)>1.7)nan++}
 F[w.draw](t,{bead(x,y,d,r,k){n++;see(x,y,d,r);red+=!!k},wire(x,y,d,X,Y,D,q,k){n++;see(x,y,d);see(X,Y,D);red+=!!k},plate(q,d,a,k){n++;for(const p of q)see(...p,d);red+=!!k}})
 if(far>1.13||nan||n>700||n<2){bad++;console.log(w.id,'t',t,'部品',n,'端',far.toFixed(2),'異常',nan)}
}
console.log(bad?bad+' 件':'ok');process.exit(bad?1:0)
