import fs from 'node:fs'
import assert from 'node:assert/strict'
const src=fs.readFileSync(new URL('./dist/index.html',import.meta.url),'utf8')
const model=new Function('return '+src.match(/function model[^]*?\n}/)[0])()
function eq(x,y){assert(Math.abs(x-y)<1e-8)}
for(let i=-90;i<=90;i++){
 const b=i/100,w=model(b,3).width,m=model(b,w)
 eq(m.hit**2,(b*m.hit)**2+9);eq(m.ret,m.up);eq(m.go-m.hit,b*m.hit)
 eq(m.go,b*m.go+w);eq(m.go-(m.ret-m.go),b*m.ret)
 assert(model(b,w+.1).ret>m.up && model(b,w-.1).ret<m.up)
}
const a=model(.8,1.8)
eq(a.hit,5);eq(a.go,9);eq(a.ret,10);eq(a.width,1.8);eq(model(0,3).ret,6)
console.log('181 velocities passed')
