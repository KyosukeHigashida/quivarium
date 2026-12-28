// くぼみの上の測地線と、描き直しの等長性。実行: node tests/wells.test.cjs
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const h=fs.readFileSync(path.resolve(__dirname,'../dist/index.html'),'utf8'),tail='return {active,name,start,fit,aboard,advance,render,ui,url,help,modal,free}';
const probe=String.raw`
window.wellTest=()=>{
 const out={};
 for(const k of ['flat','sphere','rp','torus','klein','shell','twin']){
  change(k);duet=false;restart(true);
  const m=k==='flat'?plainWell(1,0):D.wells[0],worst={},ends=[];
  // くぼみの縁の外から、中心を少し外して横切る。刻みを変えても同じ所へ出る。
  for(const d of [.022,.0055]){
   const q={b:m.b,u:0,v:0,h:0,sign:1,probe:true,noLink:true},c=m.c;
   if(k==='flat')Object.assign(q,{u:c[0]-m.R-.2,v:c[1]-.35*m.R});
   else if(isBall()){const n=unit(c),e=unit(cross(Z3,n)),f=cross(n,e),r=radius(m.b),a=(m.R+.15)/r,g=.35*m.R/r;q.n=unit(V(V(mul(n,cos(a)),e,-sin(a)),f,g));q.t=unit(V(e,q.n,-dot(e,q.n)))}
   else{const u=atan2(c[1],c[0]),w0=minus(c,tor(u,0,0)),v=atan2(w0[2],dot(w0,[cos(u),sin(u),0]));Object.assign(q,{u:u+.1*m.R/(big+radius(m.b)*cos(v)),v:v-(m.R+.2)/radius(m.b),h:PI/2})}
   const start={...q,n:q.n?.slice(),t:q.t?.slice()};let len=0,was=pos(q);
   const N=round((2*m.R+.5)/d);for(let i=0;i<N;i++){step(q,(2*m.R+.5)/N,0);const p=pos(q);len+=gap(p,was);was=p}
   ends.push({p:pos(q),T:frame(q).T,len,want:2*m.R+.5});
   // 向きを返して同じだけ走ると、出発点へ戻る。
   if(isBall())q.t=mul(q.t,-1);else q.h+=PI;
   for(let i=0;i<N;i++)step(q,(2*m.R+.5)/N,0);
   worst.back=gap(pos(q),pos(start))
  }
  worst.step=gap(ends[0].p,ends[1].p);worst.turn=norm(V(ends[0].T,ends[1].T,-1));worst.len=abs(ends[1].len-ends[1].want);worst.wells=k==='flat'?1:D.wells.length;out[k]=worst
 }
 // ひだを車のそばへ移しても、二台の間隔と向きは変わらない。
 change('hills');duet=true;restart(true);advance(1/rapid());const [a,b]=s.cars,d0=sep(a.q,b.q);
 const meet=()=>{const q={...b.q,probe:true};step(q,.5,0);return sep(a.q,q)},m0=meet();moveFolds({u:a.q.u,v:.3,h:.2});out.hills=[abs(sep(a.q,b.q)-d0),abs(meet()-m0),a.q.v,a.q.h];
 // 出発の門は、帰ると裏返しに見える。
 for(const k of ['rp','klein','sphere']){change(k);duet=false;restart(true);const f=D.sign,g=quotient()?twinFrame(f):f;advance(circ()*1.0001/rapid());const n=frame(s.cars[0].q);out[k+'Sign']=dot(n.side,g.side)>0?'same':'flip';out[k+'Up']=dot(n.N,g.N)>.5}
 return out
};`;
(async()=>{const b=await chromium.launch();try{const p=await b.newPage({viewport:{width:390,height:844}}),bad=[];p.on('pageerror',e=>bad.push(e.message));
 await p.route('http://w.test/**',r=>r.fulfill({contentType:'text/html',body:h.replace(tail,probe+tail)}));await p.goto('http://w.test/?world=rp');await p.waitForFunction(()=>window.wellTest);
 const o=await p.evaluate(()=>wellTest());console.log(JSON.stringify(o));
 for(const k of ['flat','sphere','rp','torus','klein','shell','twin']){const w=o[k];assert.ok(w.wells>0,k);assert.ok(w.step<.004&&w.turn<.01&&w.back<.004&&w.len<.004,k+JSON.stringify(w))}
 assert.ok(o.hills[0]<1e-6&&o.hills[1]<1e-6);assert.deepEqual([o.rpSign,o.kleinSign,o.sphereSign,o.rpUp,o.kleinUp],['flip','flip','same',true,true]);assert.deepEqual(bad,[]);console.log('OK')
}finally{await b.close()}})();
