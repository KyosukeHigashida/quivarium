// 車の前後の重なりと、場面ごとの色。実行: node tests/cars.test.cjs
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const html=require('node:fs').readFileSync(require('node:path').resolve(__dirname,'../dist/index.html'),'utf8');
const probe=`{
// 描いた色を記録するだけの筆。
const brush=()=>{const log=[],c={log,save(){},restore(){},setLineDash(){},beginPath(){this.pts=[]},moveTo(x,y){this.pts.push([x,y])},lineTo(x,y){this.pts.push([x,y])},closePath(){},fill(){log.push({c:this.fillStyle,fill:true,pts:this.pts})},stroke(){log.push({c:this.strokeStyle,pts:this.pts})}};return c};
const pose=(a,b)=>({T:[cos(a),-sin(a)*sin(b),-sin(a)*cos(b)],L:[-sin(a),-cos(a)*sin(b),-cos(a)*cos(b)],N:[0,-cos(b),sin(b)]});
const outside=(which,a,b,d,g=40)=>{const pen=brush();variation({...pose(a,b),p:[0,0],g,dist:[d,d],pen,which});return pen.log};
const colours=log=>[...new Set(log.map(q=>q.c))].sort().join();
window.checkCars=()=>{
 play=false;const out={};
 // 子午環: 中心の球の後に、手前の環が必ず描かれる。奥の環は前に描かれる。
 out.rings=[.3,1,2,3.5,5].every(a=>{const log=outside(3,a,.4,.7),i=log.findIndex(q=>q.fill&&q.c==='#f0c879');const lines=q=>!q.fill&&q.pts.length>8;return i>0&&log.slice(0,i).some(lines)&&log.slice(i+1).some(lines)});
 // 星の秤: 青い星は、柱の球より手前にあるときだけ、球の後に描かれる。
 out.star=[0,.5,1,1.5,2,2.5,3].every(d=>{
  const a=1,b=.4,t=.123*2*d*PI/RC,{T,L}=pose(a,b),near=1.46*cos(t)*T[2]+1.46*.47*sin(t)*L[2]>=0,log=outside(5,a,b,d);
  // 半径が .246 の円が柱の球、.19 の青が星。
  const at=(c,r)=>log.findIndex(q=>q.fill&&q.c===c&&abs(max(...q.pts.map(p=>p[0]))-min(...q.pts.map(p=>p[0]))-80*r)<.3),ball=at('#efd89a',.246),blue=at('#2f817d',.19);
  return ball>=0&&blue>=0&&(blue>ball)===near});
 // 太陽の門: 真後ろから見て、太陽が壁の後に描かれず隠れることがない。
 out.gate=(()=>{
  // 開口の幅は太陽より広い。太陽のあとに描く壁は、太陽の中心を覆わない。
  const log=outside(7,-PI/2,.5,0),i=log.findIndex(q=>q.fill&&q.c==='#f5c267'&&q.pts.length>60),o=log[i].pts,x=(max(...o.map(p=>p[0]))+min(...o.map(p=>p[0])))/2,y=(max(...o.map(p=>p[1]))+min(...o.map(p=>p[1])))/2;
  const holds=q=>{let s=false;q.pts.forEach((p,k)=>{const r=q.pts[(k+q.pts.length-1)%q.pts.length];if(p[1]>y!==r[1]>y&&x<(r[0]-p[0])*(y-p[1])/(r[1]-p[1])+p[0])s=!s});return s};
  return !log.slice(i+1).some(q=>q.fill&&holds(q))})();
 // 色: 運転席と外で同じ。
 out.same=[3,4,5,6,7,8].map(k=>{const m=model,o=showOld,keep=W.view,pen=brush();model=k;showOld=false;const cam=[-4.1*w,0,4.9*w],Z=[.8,0,-.6],R=[0,-1,0];W.view={p:cam,R,Z,U:cross(R,Z),f:300};
  onboardCar(pen,{f:{p:[0,0,0],T:[1,0,0],side:[0,1,0],N:[0,0,1]},at:[0,0,0]});W.view=keep;model=m;showOld=o;
  const seat=new Set(pen.log.map(q=>q.c)),out=new Set([.4,1.6,3,4.6].flatMap(a=>outside(k,a,.5,0).map(q=>q.c)));return [...seat].filter(c=>!out.has(c))});
 return out}}`;
(async()=>{
 const b=await chromium.launch();
 try{
  const p=await b.newPage({viewport:{width:375,height:812}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('http://cars.test/**',r=>r.fulfill({contentType:'text/html',body:html.replace(/\}\)\(\);\s*<\/script>/,probe+'})();</script>')}));
  await p.goto('http://cars.test/?world=sphere');await p.waitForTimeout(900);
  const r=await p.evaluate(()=>window.checkCars());console.log(JSON.stringify(r));
  assert.ok(r.rings&&r.star&&r.gate);for(const miss of r.same)assert.deepEqual(miss,[]);assert.deepEqual(errors,[]);console.log('車の立体 合格')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
