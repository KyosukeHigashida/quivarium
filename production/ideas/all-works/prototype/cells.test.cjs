// 二作だけに絞る、広さが急に変わる、点が重なる、などで数が壊れず、隙間なく分かれ、望みの広さに近づくことを確かめる
const C=require('./cells.js'),R=[10,100,1270,770],all=1260*670;let bad=0
for(const keep of [1,2,8,70])for(let seed=0;seed<6;seed++){
 let q=seed*99+1;const r=()=>(q=q*16807%2147483647)/2147483647
 const cells=Array.from({length:70},()=>({x:R[0]+r()*1260,y:R[1]+r()*670,w:0,want:all/70}));if(seed>3)cells[1].x=cells[0].x,cells[1].y=cells[0].y
 for(let i=0;i<60;i++)C.relax(cells,R,.7)
 for(let i=0;i<400;i++){cells.forEach((c,j)=>{const goal=keep===70?all/70:j<keep?all*.84/keep:all*.16/(70-keep);c.want+=(goal-c.want)*(seed%2?1:.1)});C.relax(cells,R,.3);const b=cells.findIndex(c=>![c.x,c.y,c.w,c.area].every(Number.isFinite));if(b>=0){bad++;console.log('壊れた',keep,seed,i,b,cells[b]);break}}
 const sum=cells.reduce((a,c)=>a+c.area,0),off=Math.max(...cells.slice(0,keep).map(c=>Math.abs(c.area/c.want-1)));if(Math.abs(sum/all-1)>.002||off>.15){bad++;console.log('合わない',keep,seed,(sum/all).toFixed(4),off.toFixed(2))}
}
console.log(bad?bad+' 件':'ok');process.exit(bad?1:0)
