import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const html=readFileSync(new URL('./dist/index.html',import.meta.url),'utf8')
const js=html.split('<script>')[1].split('</script>')[0]
const held=[new Set(),new Set()]
let now=0
const drive=Function('performance','held','let v=0,mix=0,world=0;const cl=x=>Math.min(1,Math.max(0,x));'+js.slice(js.indexOf('let stamp='),js.indexOf('function schedule'))+';return w=>{world=w;advance();return [v,mix]}')({now:()=>now},held)
for(let w of [0,1]){
 held[1].add(1);now+=13000;assert.deepEqual(drive(w),[1,w])
 held[1].clear();now+=2500;assert.deepEqual(drive(w),[1,w])
 held[0].add(2);now+=4000;assert.ok(Math.abs(drive(w)[0]-.54)<1e-6)
 now+=5000;assert.deepEqual(drive(w),[0,w]);held[0].clear()
}
const events=Function('v','w','hit',js.slice(js.indexOf('const $='),js.indexOf('let v='))+';let voices=[1,1],bus=[2,2],wings=[[3,4],[3,4]],mix=w;'+js.slice(js.indexOf('const freq='),js.indexOf('let stamp='))+';for(let j=0;j<128;j++)play(w,j,j*.09,.09)')
for(let w of [0,1]){
 const count=v=>{let n=0;events(v,w,(out,t,f,len,a)=>{assert.ok([t,f,len,a].every(Number.isFinite));if(out===2&&a>.00045)n++});return n}
 assert.equal(count(0),0);assert.ok(count(.3)>0);assert.ok(count(1)>count(.3))
}
console.log('Both drives OK')
for(const w of [0,1]){
 function pressure(v){
  let drum=0,tune=0,beats=0
  events(v,w,(out,t,hz,len,amp,type,attack,end,hold)=>{
   if(hold)assert.ok(hold>attack&&hold<len)
   if(out===2&&hz===(w?132:127)&&amp>0)beats++
   if(out===1&&type!=='noise')tune+=amp*amp
   if(out===2&&hz<400)drum+=amp*amp
  })
  return {drum,tune,beats}
 }
 const mid=pressure(.80),full=pressure(1)
 assert.equal(mid.beats,0)
 assert.equal(full.beats,w?32:16)
 assert.ok(full.drum>mid.drum*1.5)
 assert.ok(full.tune<mid.tune*.03)
}
const kicks=[],subs=[]
events(1,0,(dest,t,f,len,a,type,attack,end,hold)=>{
 if(dest!==2||a<.00045)return
 if(f===127&&end===48)kicks.push(Math.round(t/.09))
 if(type==='sine'&&f<70&&hold)subs.push(Math.round(t/.09))
})
for(let k=0;k<8;k++){
 assert.deepEqual(kicks.slice(2*k,2*k+2),[16*k,16*k+10])
 assert.deepEqual(subs.slice(3*k,3*k+3),[16*k+2,16*k+6,16*k+12])
}
const four=[],off=[],brass=[]
events(1,1,(dest,t,f,len,a,type,attack,end,hold)=>{
 if(a<.00045)return
 if(dest===2&&f===132&&end===48)four.push(Math.round(t/.09))
 if(dest===2&&type==='sine'&&f<70&&hold)off.push(Math.round(t/.09))
 if(dest>2&&type==='sawtooth')brass.push(len)
})
assert.deepEqual(four,Array.from({length:32},(_,i)=>4*i))
assert.deepEqual(off,four.map(t=>t+2))
assert.ok(brass.length>0&&Math.max(...brass)<.13)
