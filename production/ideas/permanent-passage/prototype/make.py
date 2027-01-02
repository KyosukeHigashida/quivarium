# 公開前の確認用の一式 (preview-packed) から、4つの遷移を切り替えて触れる一式を作る
# python3 make.py <preview-packed> <出力先>
import sys,shutil,pathlib
src,out=map(pathlib.Path,sys.argv[1:]);here=pathlib.Path(__file__).parent
shutil.rmtree(out,ignore_errors=True);shutil.copytree(src,out)
def ed(f,*p):
    s=(out/f).read_text()
    for a,b in p:
        assert s.count(a)==1,(f,a[:60],s.count(a)); s=s.replace(a,b)
    (out/f).write_text(s)
W='assets/permanent-wall/'
shutil.copy(here/'passages.js',out/W/'passages.js')
ed(W+'depart.js',("const SERIF=","import {passage,use} from './passages.js'\nconst SERIF="),
("export function depart({g,paper,path,W,H,D,fish,origin,done}){\n","""export function depart({g,paper,path,W,H,D,fish,origin,done,swim,point}){
 const mode=+location.hash.slice(1)||0
 if(mode){use(path);return passage(mode,{W,H,D,origin,point,done,school:swim,scene(){g.setTransform(1,0,0,1,0,0);g.drawImage(paper,0,0);g.setTransform(D,0,0,D,0,0);return g}})}
"""))
ed('entrance.html',(" frame=crossing.depart({"," let was=performance.now(),owed=0\n const list=()=>A.map(f=>({x:(portrait?f.y:f.x)*K,y:(portrait?f.x:f.y)*K,d:portrait?PI/2-f.d:f.d,len:f.len*K,red:f.red}))\n frame=crossing.depart({point:[box.x+box.width/2,box.y+9.5],swim(){const now=performance.now();owed+=min(80,now-was);was=now;while(owed>=25){step();owed-=25}return list()},"),
("canvas{position:fixed;","body>canvas:first-child{position:fixed;"))
ed(W+'arrive.js',(" const a=globalThis.permanentArrival,"," const a=globalThis.permanentArrival,"),
("of a.fish)","of a.fish??[])"))
ed(W+'wall.js',
("uniform float time,page,ember;","uniform float time,page,ember;uniform vec3 sheet;"),
("vec3 paper=vec3(.973,.965,.941)*","vec3 paper=sheet*"),
("P.tone.use({","P.tone.use({sheet:phase==='arrive'&&arrival.mode===3?[mix(1,.745,page),mix(.66,.224,page**2),mix(.36,.114,page**2)]:[.973,.965,.941],"),
("ember:phase==='arrive'?S(come/.5):0","ember:phase==='arrive'&&!(arrival.mode%2)?S(come/.5):0"),
("page=arrival?1:0,","page=arrival&&arrival.mode!==1?1:0,held=arrival?.mode===1,"),
(":l.cell?shown:1)})",":l.cell||arrival?.mode>1?shown:1)})"),
(" objects.sort("," if(phase==='arrive'&&arrival.mode===2)shoal()\n objects.sort("),
(" if(lettered)come+=dt\n"," if(lettered&&!held)come+=dt\n if(arrival.mode){pass(dt);return}\n"),
("// 作品は本物のページを重ねて","""// 別案の続き。1: ひらいた輪の下で灯りが題字へ、2: 魚の影が作品の影へ、3: 赤い面が灯りへ縮む
const settle=()=>{phase='walk';born=t-2.1;html.classList.remove('arrive','arriving');html.style.background='';$('#arrival').remove()}
const worldAt=(x,y)=>[camX+(x-W/2)/unit,camY-(y-H/2)/unit]
function pass(dt){
 const m=arrival.mode,rest=[gaze[0],gaze[1]-DROP]
 const from=m===1?worldAt(arrival.x,arrival.y):m===2?worldAt(...arrival.lamp):rest,k=S((come-(m===2?.5:.2))/(m===2?2.2:1.7))
 zoom=m===3?1+.5*(1-S(come/1.9))**2:m===1?1+.10*(1-S(come/1.9)):1
 page=m===1?0:m===2?1-S((come-.05)/1.35):1-S((come-.05)/1.25);shown=m===1?1:m===2?S((come-2)/.9):S((come-.35)/1.1)
 lamp[0]=mix(from[0],rest[0],k);lamp[1]=mix(from[1],rest[1],k);aim[0]=lamp[0];aim[1]=lamp[1]+DROP*k-.08*k
 eye=[camX,lamp[1]];focus=m===3?[mix(camX,lamp[0],1-1/zoom),mix(camY,lamp[1],1-1/zoom)]:[camX,camY]
 if(come>.05)html.classList.add('arriving')
 if(come>(m===2?2.3:1.1))html.classList.remove('arrive')
 if(come>(m===2?3.1:2))settle()
}
// 影の上の点: 線は三か所、玉は中心。図が揺れても同じ順に並ぶ
function marks(c){
 const out=[],far=Math.hypot(lamp[0]-c.x,lamp[1]-c.y+DROP),hold=far>1.9?1.9/far:1,dx=(lamp[0]-c.x)*hold,dy=(lamp[1]-c.y+DROP)*hold
 const at=(x,y,d,a)=>{const u=-.135-.082*d;out.push([c.x+x*.98+dx*u,c.y+y*.98+dy*u,a])}
 figures[c.id](c.seed+t,{bead:(x,y,d)=>at(x,y,d,Math.PI/2),plate(q,d){for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4];for(const f of[.2,.6])at(mix(a[0],b[0],f),mix(a[1],b[1],f),d,Math.atan2(b[1]-a[1],b[0]-a[0]))}},
  wire(x,y,d,x2,y2,d2){for(const f of[.5,.15,.85])at(mix(x,x2,f),mix(y,y2,f),mix(d,d2,f),Math.atan2(y2-y,x2-x))}})
 return out
}
let fishes=null
function shoal(){
 const shownCells=cells.filter(c=>Math.abs(c.x-camX)<W/unit/2+.6&&Math.abs(c.y-camY)<H/unit/2+.6),all=new Map(shownCells.map(c=>[c,marks(c)]))
 if(!fishes){
  const list=arrival.fish.filter(f=>!f[4]),each=Math.ceil(list.length/shownCells.length),seats=[]
  for(const [c,m] of all)for(let i=0;i<each;i++)seats.push({c,i:Math.floor((i+.5)/each*m.length)%m.length,x:m[Math.floor((i+.5)/each*m.length)%m.length][0],y:m[Math.floor((i+.5)/each*m.length)%m.length][1]})
  fishes=list.map(([px,py,d,len],n)=>{const [x,y]=worldAt(px,py);let b=0,q=1e9;seats.forEach((s,i)=>{const e=(s.x-x)**2+(s.y-y)**2;if(e<q){q=e;b=i}});const seat=seats.splice(b,1)[0];return {x,y,d:-d,len:len/unit,seat,wait:.15+.75*((n*.618)%1)}})
 }
 for(const f of fishes){
  const to=all.get(f.seat.c)?.[f.seat.i];if(!to)continue
  const u=S((come-f.wait)/1.65),v=1-u,pull=Math.min(3.2,Math.hypot(to[0]-f.x,to[1]-f.y)*1.2)+.35
  const turn=Math.cos(to[2]-Math.atan2(to[1]-f.y,to[0]-f.x))<0?Math.PI:0,end=to[2]+turn
  const a=[Math.cos(f.d)*pull,Math.sin(f.d)*pull],b=[Math.cos(end)*pull*.7,Math.sin(end)*pull*.7]
  const p=i=>(1+2*u)*v*v*[f.x,f.y][i]+u*v*v*a[i]+u*u*(3-2*u)*to[i]-u*u*v*b[i],q=i=>6*u*v*(to[i]-[f.x,f.y][i])+v*(1-3*u)*a[i]+u*(3*u-2)*b[i]
  const x=p(0),y=p(1),h=Math.atan2(q(1),q(0)),L=mix(f.len,.12,u),c=Math.cos(h)*L,s=Math.sin(h)*L,ink=1-S((come-2.2)/.8),soft=.002+.016*S(come/.8)+.012*u
  if(ink<=0)continue
  B.mask.add(x-.95*c,y-.95*s,x-.34*c,y-.34*s,.005*L,.15*L,soft,soft,ink,0,0,0,0,0,0,0)
  B.mask.add(x-.34*c,y-.34*s,x+.03*c,y+.03*s,.15*L,.03*L,soft,soft,ink,0,0,0,0,0,0,0)
 }
}
// 作品は本物のページを重ねて"""),
("globalThis.permanentWall={","globalThis.permanentWall={begin(){held=false},"))
(out/'index.html').write_text('''<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"><title>常設展への入り方 四つの案</title><meta name="claude:search" content="Quivarium の入口から常設展へ移る動きの四つの案。下の帯で案を選び、入口の「常設展」を押すと、魚の群れや波紋、赤い点から、作品の影が並ぶ壁へ変わる。"><meta name="viewport" content="width=device-width, initial-scale=1"><style>
html,body{margin:0;height:100%;background:#1b1615;overflow:hidden}body{display:flex;flex-direction:column;height:100dvh}iframe{flex:1;width:100%;border:0;background:#f1eee4;min-height:0}
nav{display:grid;grid-template-columns:repeat(4,1fr);max-width:640px;width:100%;margin:0 auto;padding-bottom:env(safe-area-inset-bottom);user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
button{all:unset;box-sizing:border-box;min-height:52px;padding:6px 4px;text-align:center;cursor:pointer;color:#b9a893;font:500 14px/1.35 "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif;-webkit-tap-highlight-color:transparent}
button[aria-pressed=true]{color:#fbe9cf;box-shadow:inset 0 2px #d64019}button:focus-visible{outline:1px solid #f0d9bd;outline-offset:-3px}</style></head><body><iframe title="Quivarium"></iframe><nav aria-label="入り方の案"></nav><script>
const names=['字に集まる','波紋がひらく','影が作品に','赤い点へ'],nav=document.querySelector('nav'),view=document.querySelector('iframe')
const show=i=>{[...nav.children].forEach((b,j)=>b.setAttribute('aria-pressed',i===j));const f=document.createElement('iframe');f.title='Quivarium';f.src='entrance.html#'+i;document.querySelector('iframe').replaceWith(f)}
names.forEach((n,i)=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>show(i);nav.append(b)})
show(1)
</script></body></html>''')
# 最初に塗られる地の色を、入口の最後の絵に合わせる
ed('permanent.html',('document.documentElement.classList.add("arrive");','document.documentElement.classList.add("arrive"); document.documentElement.style.background = ["", "#0d090c", "", "#be391d"][from.mode || 0];'))
# 壁のロゴで入口へ戻ったとき、選んだ案のまま続ける
s=(out/'permanent.html').read_text().replace('</body>','<script>try{const a=globalThis.permanentArrival;if(a)document.querySelector("a.wordmark").href="entrance.html#"+(a.mode||0)}catch{}</script></body>');(out/'permanent.html').write_text(s)
