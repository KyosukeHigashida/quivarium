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
const sim=new Function('let course=.8,scene=8,b=.8,q=0,tm=0,mark="";const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));'+src.slice(src.indexOf('const ball='),src.indexOf('function rig'))+';return (n,s,z,mode)=>{scene=n<0?9:8;course=n;b=Math.abs(n);tm=s;q=z;mark=mode;let f=frame();anchor(mode?"":"gold");let t2=frame().t;return {...f,t2}}')()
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
const camera=new Function('const mix=(a,b,t)=>a+(b-a)*t,clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),ease=t=>clamp(t)**2*(3-2*clamp(t));'+src.slice(src.indexOf('function rig('),src.indexOf('function face('))+';return rig')()
let count=0,range=[1,0,1,0]
function same(a,b){a.slice(0,3).forEach((n,i)=>eq(n,b[i]))}
for(let [w,h] of [[283,230],[338,275],[350,340],[720,406],[730,620]]){
 for(let stage of [0,1,2,3,4,5,6,7,8,9])for(let speed of [0,.35,.8,.9])for(let mode of ['','gold']){
 for(let j=0;j<=100;j++){
 const z=j/100, v=stage===9?-speed:speed
 let m=sim(v,3,z,mode)
 if(stage===1||stage===2){m={v:4/3*(1-z),k:1,t:3,up:6,hit:3,go:3,l:3}}
 const r=camera(z,m,w,h,stage,1.26,speed)
 if(!mode){same(r.ceiling,r.bluePos);same(r.ceiling,r.topHit)}
 else if(stage>=5){same(r.brass,r.goldPos);same(r.brass,r.sideHit)}
 eq(r.B[1],r.floor)
 const [bx,by]=r.p(...r.B);assert(bx>0&&bx<w&&by>0&&by<h)
 for(let pt of [r.ceiling,r.foot,...(stage>=5?[r.brass]:[])]){
 assert(pt[2]>0)
 let x=pt[0]/w,y=pt[1]/h
 range=[Math.min(x,range[0]),Math.max(x,range[1]),Math.min(y,range[2]),Math.max(y,range[3])]
 assert(x>.03&&x<.97&&y>.08&&y<.92)
 }
 for(let t of [0,m.up]){
 let u=camera(z,{...m,t},w,h,stage,-1.26,speed)
 same(u.foot,u.bluePos)
 if(stage>=5)same(u.foot,u.goldPos)
 }
 count++
 }
 }
}
console.log(count,'camera cases passed',range)
const predict=new Function('model','return '+src.match(/function prediction[^]*?\n}/)[0])(model)
for(const [width,leg,x,ret] of [[3,0,2,50/3],[1.95,1,1.5,65/6],[1.8,2,0,10],[.9,2,0,5]]){
 const r=predict(.8,width,10);eq(r.x,x);eq(r.leg,leg);eq(r.ret,ret)
}
console.log('Width predictions passed')
const widthScale=new Function('const mix=(a,b,t)=>a+(b-a)*t,ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};'+src.match(/function widthScale[^]*?\n}/)[0]+';return widthScale')()
for(const speed of [-.8,0,.8]){
 const k=Math.sqrt(1-speed**2)
 for(const fraction of [.6,1.8,2.3,3,3.5]){
  const guess=widthScale(k,0,true,fraction), real=widthScale(k,0,false,fraction)
  eq(3*guess,fraction);eq(3*real,3*k)
  for(const length of [1,3,7,9.5]){eq(guess*length/length,fraction/3);eq(real*length/length,k)}
  eq(widthScale(1,1,true,fraction),1)
 }
}
console.log('Longitudinal scaling passed')
