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
const sim=new Function('let scene=8,b=.8,q=0,tm=0,mark="";const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));'+src.slice(src.indexOf('const ball='),src.indexOf('function setT'))+';return (n,s,z,mode)=>{scene=n<0?9:8;b=Math.abs(n);tm=s;q=z;mark=mode;let f=frame();anchor(mode?"":"gold");let t2=frame().t;return {...f,t2}}')()
for(let n=-90;n<=90;n++){
 for(let j=0;j<=20;j++)for(let mode of ["","gold"]){
 let f=sim(n/100,3,j/20,mode)
 eq(f.t,f.t2);eq(f.t,mode?f.go:f.hit);eq(f.go-f.v*f.go,f.l)
 eq(f.go-f.hit,(f.go-f.v*f.hit)*f.v)
 eq(f.up*f.up-(f.up*f.v)**2,36)
 }
}
console.log("7602 intermediate views passed")
new Function(src.split('<script>')[1].split('</script>')[0])
