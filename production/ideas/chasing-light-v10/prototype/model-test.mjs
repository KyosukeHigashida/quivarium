// 計算の検算。node model-test.mjs
import fs from 'node:fs';import assert from 'node:assert/strict';import vm from 'node:vm'
const src=fs.readFileSync(new URL('./dist/physics.js',import.meta.url),'utf8')
const M=vm.runInNewContext(src+';({REST,frame,upAt,frontAt,rearStop,frontStop,frontReturn,seenFrom,toShip})',{Math})
const eq=(a,b,m)=>assert(Math.abs(a-b)<1e-8,`${m||''} ${a} ${b}`);let n=0
for(let c=0;c<=90;c++){const v=c/100,g=1/Math.sqrt(1-v*v)
 for(let z=0;z<=1;z+=.1){
  const end=M.frame(v,z,6);eq(M.upAt(end).y,0,'上の光が戻る');eq(M.frontAt(end),0,'前の光が戻る');eq(end.t,end.up)
  const top=M.frame(v,z,3);eq(M.upAt(top).y,3);eq(Math.hypot(top.v*top.top,3),top.top,'光の速さ 1');n++
  for(const [x,key] of [[3,'front'],[-3,'rear']]){const e=M.seenFrom(end.v,x,3);eq(e.t,end[key],'時空図と窓の時刻');eq(e.x,x/3*end.l+end.v*e.t);eq(Math.abs(e.x),e.t,'45度')
   const b=M.toShip(end.v,e.x,e.t);eq(b.x,x);eq(b.t,3)}}
 eq(M.frontReturn(v,3/g),6*g,'収縮した長さで再会')
 if(v){assert(M.frontReturn(v,3)>6*g,'長さ3では遅れる');assert(M.frontReturn(v,3/g*.95)<6*g)}}
const a=M.frame(.8,0,6);eq(a.t,10);eq(a.l,1.8);eq(a.front,9);eq(a.rear,1)
const w=M.frame(.8,0,6,3);eq(w.front,15);eq(M.frontAt(w),2)
assert(M.frontAt(M.frame(.8,0,6,1.4))<-.5)
const p=M.seenFrom(.8,-3,3),q=M.seenFrom(.8,3,3);eq((q.t-p.t)/(q.x-p.x),.8,'Bのいまの傾き')
// 絵の中で使う字が、ドット文字にそろっているか (文章を変えたら tools/fonts.py を動かす)
const read=f=>fs.readFileSync(new URL('./dist/'+f,import.meta.url),'utf8'),type=vm.runInNewContext(read('type.js')+';type')
const gone=[...new Set(read('stage.js')+read('story.js'))].filter(c=>c>'~'&&c.trim()&&!type[c]);assert(!gone.length,'ドット文字にない字: '+gone.join(''))
console.log(n,'cases passed')
