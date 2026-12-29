const fs=require('fs'),assert=require('node:assert/strict'),els={}
const document={getElementById:id=>els[id]??={style:{},setPointerCapture(){},getBoundingClientRect(){return {left:0,top:0,width:406}}}}
const matchMedia=()=>({matches:true})
eval(fs.readFileSync(process.argv[2]||'walk.html','utf8').split('<script>')[1].split('</script>')[0]+`
const event=n=>({clientX:X(n)+3,clientY:Y(n)+3,isPrimary:true,pointerId:1})
for(let h=0;h<500;h++){
 if(h===250)two=true
 active=two?h%2:0;let route=paths[active]
 B.onpointerdown(event(route[h%route.length]))
 for(let i=0;i<4;i++)B.onpointermove(event((h*7+i*5)%16))
 B.onpointerup(event(0))
 for(let p of paths){
 assert(p.length>=2&&p.length<=33)
 for(let j=1;j<p.length;j++)assert.equal(dist(p[j-1],p[j]),1)
 }
 assert.equal(paths[0][0],0);assert.equal(last(paths[0]),15)
}
$('reset').onclick()
for(let i=0;i<60;i++)assert(!meet(i))
B.onpointerdown(event(12));B.onpointermove(event(13));B.onpointerup(event(13));assert(meet(3))
console.log('500 edits and meeting checks passed')
`)
const logic=fs.readFileSync(process.argv[3]||'index.html','utf8').split('<script>')[1].split('function stop()')[0]
eval(logic+`
assert.equal(solve(0,3,[]).length,16)
assert.equal(solve(0,15,[]).length,0)
let possible=0
// Independently enumerate 14-cell simple paths, recording the unused cells.
const found=new Set()
function enumerate(n,mask,k){
 mask|=1<<n
 if(k===14){found.add(65535^mask);return}
 for(let m of neighbors[n])if(!(mask&1<<m))enumerate(m,mask,k+1)
}
for(let i of all)enumerate(i,0,1)
for(let a of all)for(let b of all)if(a<b){
 const p=solve(null,null,[a,b])
 assert.equal(!!p.length,found.has((1<<a)|(1<<b)))
 if(!p.length)continue
 possible++
 assert.equal(new Set(p).size,14)
 assert(!p.includes(a)&&!p.includes(b))
 p.forEach((i,k)=>{if(k)assert(near(p[k-1],i));let q=p.slice(0,k+1);assert(Math.abs(freq(q,0)-freq(q,1))<=1)})
}
console.log('120 boards, '+possible+' solvable')
`)
