import fs from 'node:fs'
import assert from 'node:assert/strict'
const src=fs.readFileSync(new URL('dist/index.html',import.meta.url),'utf8').split('<script>')[1].split('</script>')[0]
const ctx=new Proxy({measureText:()=>({width:50}),createRadialGradient:()=>({addColorStop(){}})},{get:(x,k)=>x[k]||(()=>{})})
const node=()=>({classList:{add(){},toggle(){}},append(...a){this.children.push(...a)},children:[],getContext:()=>ctx,style:{},replaceChildren(...a){this.children=a},getAttribute(k){return this[k]},setAttribute(k,v){this[k]=v},querySelectorAll(){return this.children}})
let els={},now=0
const document={createElement:node,querySelector(s){if(s==='#range')return els['#slot']?.children[1]?.id==='range'?els['#slot'].children[1]:null;return els[s]??=node()}}
new Function('document','matchMedia','requestAnimationFrame','performance','assert',src.slice(0,src.indexOf('resize();new ResizeObserver'))+`
 W=353;H=380;pix=2;w=176;h=166;refresh()
 const tick=()=>loop(performance.now()),until=()=>{for(let i=0;i<450&&(play||zoom);i++)tick();tick();assert(!zoom&&!play)}
 let path=[]
 for(let j=0;j<52;j++){
  until();path.push([scene,phase,tm,$('#title').textContent])
  if(scene===9&&done())break
  if(scene===7&&!won&&phase===0){
   if(L===3)adjust(1.5);else adjust(1.8)
  }
  let btn=$('#actions').children[scene===8&&phase===0?1:0]
  if(!btn||btn.disabled)throw Error(JSON.stringify(path))
  btn.onclick()
 }
 console.log(path)
 assert.equal(scene,9);assert(done());assert.equal(recorded,5)
 openChart(8);for(let i=0;i<120;i++)tick();chartView(true);until();closeChart();until()
 enter(1);until();start(1.8);until();view(false);until();start(6);until();assert(done())
 console.log('Route passed')
`)(document,()=>({matches:false}),()=>{}, {now:()=>now+=54},assert)
