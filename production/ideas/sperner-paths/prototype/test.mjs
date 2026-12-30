import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
let src=readFileSync(new URL('dist/index.html',import.meta.url),'utf8').split('<script>')[1].split('</script>')[0]
let code=src.slice(src.indexOf('let stage'),src.indexOf(' tabs.forEach'))+'}\n'+src.slice(src.indexOf('function model'),src.indexOf('function change'))
new Function('assert',code+`
function test(){
 let {doors,outer,ends}=model()
 assert(V.every(v=>v.allow.includes(v.k)))
 assert.equal(ends.length,F.filter(f=>new Set(f.pts.map(p=>p.k)).size===3).length)
 assert.equal(outer.length%2,1);assert.equal(ends.length%2,1)
 assert.equal(paths.filter(p=>p[0]!==p.at(-1)).length*2,outer.length+ends.length)
 assert.equal(new Set(paths.flat().filter(p=>p.fs)).size,doors.length)
}
load(0)
function rec(i){if(i===V.length)return test();for(let k of V[i].allow){V[i].k=k;rec(i+1)}}
rec(0);load(2);test();console.log(paths.map(p=>p.map(t=>t.id??'|')))
load(3);test()
for(let i=0;i<10000;i++){for(let v of V)v.k=v.allow[Math.floor(Math.random()*v.allow.length)];test()}
console.log('pass 192 + 10000')
`) (assert)
