const fs=require('fs'),assert=require('node:assert/strict'),els={}
const document={getElementById:id=>els[id]??={style:{},setPointerCapture(){},getBoundingClientRect(){return {left:0,top:0,width:406}}}}
const matchMedia=()=>({matches:true})
eval(fs.readFileSync(process.argv[2]||'index.html','utf8').split('<script>')[1].split('</script>')[0]+`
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
