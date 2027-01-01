from pathlib import Path
from shutil import copyfile
import sys
here=Path(__file__).resolve().parent
dst=here.parent/'dist'
dst.mkdir(exist_ok=True)
base=Path(sys.argv[1])
for file in (base/'media').iterdir():
 if file.is_file() and file.suffix in ['.css','.js','.bin','.json']:copyfile(file,dst/file.name)
copyfile(base/'model.js',dst/'model.js')
def replace(s,a,b):
 assert s.count(a)==1,a
 return s.replace(a,b)
page=(base/'media/stage.htm').read_text().replace('initial-scale=1','initial-scale=1,viewport-fit=cover')
page=page.replace('<script type="module"', '''<link rel="stylesheet" href="leaf.css">
<script type="module"''').replace('天翔ける轍　走る場所','天翔ける轍 ｜ 轍の裏側')
(dst/'index.html').write_text(page)
s=(dst/'stage.js').read_text().replace('../model.js','./model.js')
s=replace(s,'function tick(now){','''function tick(now){
 if(leaf.active){
   const dt=prev&&!document.hidden?min(.13,(now-prev)/1000):0;prev=now;
   leaf.draw(dt);requestAnimationFrame(tick);return
 }''')
s=replace(s,'function entry(){','''function entry(){
 if(leaf?.active)leaf.close();''')
s=replace(s,'furnish();entry();','''import {makeLeaf} from './leaf.js';
const params=new URLSearchParams(location.search);
if(!location.hash&&!params.has('world'))history.replaceState(null,'',location.pathname+location.search+'#skytorus-02');
const leaf=makeLeaf({
 enter(){
   const q=s.cars?.[0]?.q;
   const saved={drive:{...helm,grab:null,key:0,gasKey:0},play,locked,world:surfaceAtlas.name(),pose:q&&{...q}};
   letGo();locked=false;steer(0);helm.shown=0;play=true;
   return saved
 },
 update(dt,live){
   play=live;driveTick(dt);
   const key=[helm.shown,helm.gas,helm.v].join('/');
   if($('deck').dataset.drawn!==key){dashboardDraw();$('deck').dataset.drawn=key}
   return {bank:-helm.shown,speed:helm.v/TOP,pedal:helm.gas}
 },
 leave(old){
   letGo();delete $('deck').dataset.drawn;Object.assign(helm,old.drive);play=old.play;locked=old.locked;
   gear();dashboardDraw();dirty=true;prev=0
 }
});
furnish();entry();''')
s=replace(s,'firstDrive({','''const direct=!params.has('drive');
firstDrive({
  openLeaf:()=>leaf.open(false),''')
s+='\nif(direct)leaf.open(true);\n'
s=replace(s,"if(surfaceAtlas.modal()||$('driveMenu')?.open||!garage.hidden)return;", """if(leaf.active){
  if(e.target===document.body&&e.key===' '){e.preventDefault();leaf.pause();return}
  driveKey(e,true);return
 }
 if(surfaceAtlas.modal()||$('driveMenu')?.open||!garage.hidden)return;""")
s=s.replace("speed: helm.v / TOP,","speed: helm.v / TOP * (leaf.active?.48:1),")
(dst/'stage.js').write_text(s)
s=(dst/'drive.js').read_text()
s=replace(s,"list.push(['運転ガイドをもう一度'", """list.push(['轍の裏側',()=>{finish();api.openLeaf()}]);
    list.push(['運転ガイドをもう一度'""")
s=replace(s,"b.onclick=()=>{menu.close();fn()};", """if(label==='轍の裏側')b.className='folded';
      b.onclick=()=>{menu.close();fn()};""")
s=replace(s,"if(!done||new URLSearchParams(location.search).get('guide')==='1')start()", "if(new URLSearchParams(location.search).get('guide')==='1')start()")
(dst/'drive.js').write_text(s)
for file in ['leaf.css','leaf.js']:copyfile(here/file,dst/file)
