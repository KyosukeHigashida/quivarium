const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=fs.readFileSync('src/leaf.js','utf8');
const test=code.slice(code.indexOf('const {sin'),code.indexOf('rail.forEach((b,i)=>b.onclick'));
vm.runInNewContext(test+`
const near=(a,b)=>assert(Math.abs(a-b)<1e-8);
start(Math.sqrt(13));near(x,3.135);near(y,2.16);assert(returned);
for(const t of [0,.02,.25,.5,.76,.99,1]){
 let F=project(t,370,350);
 for(let i=0;i<100;i++){let p=F(i/100,.46);assert(p.every(Number.isFinite));
 if(t===0){F(0,i/100).forEach((z,j)=>near(z,F(1,i/100)[j]));F(i/100,0).forEach((z,j)=>near(z,F(i/100,1)[j]))}
 if(t===1)near(p[1],F(.25,.46)[1])}
}
for(let pair of [[[1,1],[-2,-2]],[[.1,.6],[10,-5]],[[0,0],[1,0]],[[1,-3],[-4,5]],[[.135,.16],[3.135,2.16]]]){
 let p=pair[0];
 pieces((a,b,u,v,i,j)=>{near(p[0],i+a);near(p[1],j+b);p=[i+a+u,j+b+v];assert([a,b,a+u,b+v].every(z=>z>=-1e-9&&z<=1+1e-9))},pair);
 near(p[0],pair[1][0]);near(p[1],pair[1][1])
}
heading=Math.atan(Math.SQRT2);nameOfSlope='√2';start(500);near((y-.16)/(x-.135),Math.SQRT2);
turn=-2;advance(.1);turn=0;advance(.5);assert(route.length===4&&lastStraight===2);
let p=[x,y];move(1.04,true);snap();near(phase,1);move(2,true);near(x,p[0]);near(y,p[1]);
const C=()=>new Proxy({canvas:{width:375,height:520},createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});
const ctx=C();stamp.getContext=C;
for(let t of [0,.3,.65,1,1.1,1.3,1.55,2,1.7,1.2,1,0]){
 move(t,true);
 if(t>1)planeView(ctx,375,420);
 else traces(ctx,project(t,375,420),t)
}
start();for(let k=0;k<300;k++){advance(.1);traces(ctx,project(1,375,420),1)}
`,{assert,document:{createElement(){return {}}},devicePixelRatio:1,Path2D:class{moveTo(x,y){assert(isFinite(x)&&isFinite(y))}lineTo(x,y){this.moveTo(x,y)}}});
console.log('OK: period, both seams, corners, reverse, steering, projection, cached paths, snap and lift');
