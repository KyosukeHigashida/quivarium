const assert=require('node:assert/strict'),fs=require('node:fs')
const src=fs.readFileSync('dist/index.html','utf8').split('<script>')[1].split('</script>')[0]
const nodes={},node=()=>({style:{},children:[],setAttribute(){},append(b){this.children.push(b)}})
const document={getElementById:i=>nodes[i]??=node(),createElement:node,querySelector:()=>node(),querySelectorAll:()=>[]}
const matchMedia=()=>({matches:false}),location={hash:''}
let callback,now=0,performance={now:()=>now},requestAnimationFrame=f=>{callback=f;return 1},cancelAnimationFrame=()=>callback=null
eval(src+`
function tick(){now+=50;callback(now)}
function complete(){for(let k=0;k<500&&run;k++)tick();assert(!run)}
for(let i=0;i<4;i++){
 enter(i);if(i<2){for(let k=0;k<420;k++)tick();halt()}else{complete();assert.equal(steps,3);assert.equal(to[3],3);assert.equal(count(to)%2,1)}
 enter(i,false);$('action').onclick();complete();assert.equal(t,1)
}
s=1
let num=0,states=0
function test(a,k=0){
 if(k<4){for(let l=k;l<4;l++)test(swap(a,k,l),k+1);return}
 states++
 let p=a.indexOf(3)
 for(let j of ids)if(adjacent(p,j)){
  prepare(a,j,0,[p]);num++;assert.equal(Math.abs(count(a)-count(to)),1)
  assert.notEqual(dark(p),dark(j))
  for(let v of ids)for(let b of [from,to]){
   let line=shape(b.indexOf(v),v)
   assert.deepEqual(line[0],pin(b.indexOf(v)));assert.deepEqual(line[3],pin(v))
  }
  for(t of [0,.2,.5,.8,1,.5,0]){
   scene();let svg=$('art').innerHTML;assert(!/NaN|undefined/.test(svg));assert.equal((svg.match(/fill="#ffca64" stroke="#103b38"/g)||[]).length,4)
  }
 }
}
test(home);assert.equal(num,48);console.log({states,num})
`)
