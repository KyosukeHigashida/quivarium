// Build a separate integrated copy; never write into either source prototype.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
const here=path.dirname(fileURLToPath(import.meta.url)),src=path.resolve(here,'../../entrance-dive/prototype')
const out=path.resolve(process.argv[3])
const read=f=>fs.readFileSync(f,'utf8')
if(fs.existsSync(out)&&fs.readdirSync(out).length)throw Error('Use an empty output directory')
execFileSync(process.execPath,[path.resolve(here,'../../gallery-orbit/prototype/build.mjs'),process.argv[2],out])
let html=read(out+'/index.html')
function sub(a,b){
 if(!html.includes(a))throw Error('Source mismatch: '+a.slice(0,75))
 html=html.replace(a,()=>b)
}
sub("$('#garden').onclick=()=>leave('garden.html')","$('#garden').remove()")
sub("if(!item.id){leave(item.url,i);return}","if(!item.id){if(item.url==='garden.html')requestSurface();else window.open(item.url,'_blank','noopener');return}")
sub("$('#home').onclick=()=>leave('permanent.html')","$('#home').onclick=()=>window.open('permanent.html','_blank','noopener')")
sub('workFrame=frame;workIndex=i;', 'workFrame=frame;relayBusy();workIndex=i;')
sub('workFrame=null;workIndex=-1','workFrame=null;relayBusy();workIndex=-1')
sub('goal=clamp(p)','goal=clamp(p);wake()')
sub("loaded=true;exitName", "loaded=true;wake();exitName")
sub('function frame(now){','function frame(now){\n loopId=0;if(covered)return')
sub(' requestAnimationFrame(frame)\n}',` if(returning&&!anim){finishSurface();return}
 if(!workFrame||depth!==(loaded?goal:Math.min(.14,goal))||!goal)wake()
}`)
sub('if(!anim||document.hidden||workFrame)return','if(covered||!anim||document.hidden||workFrame)return')
sub('if(workFrame)return\n if(v>2)', 'if(workFrame||covered||(returning&&v!==-1))return\n if(v>2)')
sub('if(document.hidden||menu.open)return','if(covered||document.hidden||menu.open)return')
sub("window.addEventListener('blur',()=>{if(!workFrame)", "window.addEventListener('blur',()=>{if(!workFrame&&!returning&&!covered&&!parent.document.hasFocus())")
// Avoid resizing the canvas after a hidden-frame draw. Resize synchronously, including chrome changes.
const end=html.lastIndexOf('size();pauseUI();onresize=size;')
if(end<0)throw Error('Missing gallery initialization')
html=html.slice(0,end)+'size();pauseUI();\n'+read(here+'/link.js')+'\n</script></body></html>'
fs.writeFileSync(out+'/genkyo.html',html)
html=read(src+'/dist/index.html')
sub('<title>曲水から影の原郷へ</title>','<title>Quivarium ｜ 曲水から七十の影へ</title>')
sub('allow="autoplay"','allow="autoplay; fullscreen"')
if(read(src+'/dist/assets/quivarium.js')!==read(out+'/assets/quivarium.js'))throw Error('Logo version changed')
// Match the live projection and spin in gallery-orbit v2, without replacing its horizon/universe.
for(const [a,b] of [['.018*sin(i*3+t*.023)','.028*sin(i*3+t*.18)'],['.035*sin(.037*t)','.052*sin(.21*t)'],['.035*sin(.037*deepT)','.052*sin(.21*deepT)'],['.018*sin(tier*3+deepT*.023)','.028*sin(tier*3+deepT*.18)'],['i%2?.018:-.012','i%2?.041:-.031']])sub(a,b)
sub("postMessage({type,...more},'*')","postMessage({type,...more},location.origin)")
sub("door.onclick=()=>there?tell('leave'):dive()",`door.onclick=()=>there?tell('leave'):dive()
deep.addEventListener('load',()=>{if(!ready)tell('probe')})
if(!ready)tell('probe')`)
sub('if(e.source!==deep.contentWindow)return','if(e.source!==deep.contentWindow||e.origin!==location.origin)return')
sub("if(m.type==='geometry'){geo=m;", "if(m.type==='busy'){door.style.visibility=m.value?'hidden':'visible';door.inert=m.value}\n if(m.type==='geometry'){geo=m;deepT=m.t;")
sub("if(m.type==='surface')surface()", "if(m.type==='surface'){surface();resume()}")
sub('if(d>=1&&!there){there=true;', 'if(d>=1&&!there){touches.clear();span=0;there=true;')
sub('if(document.hidden)return\n handle=requestAnimationFrame(loop)','if(document.hidden||there)return\n handle=requestAnimationFrame(loop)')
sub('if(!document.hidden&&performance.now()-last>160)','if(!there&&!document.hidden&&performance.now()-last>160)')
sub("if(d>0)return\n press=", "if(d>0||!p)return\n press=")
sub('if(!there)return;there=false;','if(!there)return;there=false;door.style.visibility="visible";')
sub('</style>',`#dive.below .drop{animation:none}
#dive.below{transition:opacity .3s}
</style>`)
fs.writeFileSync(out+'/index.html',html)
