export function makeLeaf(api){
const host=document.createElement('section');host.id='leaf';host.hidden=true;
document.body.append(host);
const root=host.attachShadow({mode:'open'});
root.innerHTML=`<style>
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent;user-select:none}
:host{margin:0;background:#040c16;color:#edf7f8;font:14px system-ui,sans-serif;overscroll-behavior:none;--gold:#ffdb95;--aqua:#8cece4;--edge:#30495b}
main{height:100%;display:flex;flex-direction:column;padding:env(safe-area-inset-top) 0 var(--space,152px);overflow:hidden;background:radial-gradient(ellipse at 50% 42%,#0c293b 0, #071725 43%,#040b14 80%)}
header,.row,.rail,.tools,.instruments{display:flex;align-items:center;justify-content:space-between}
header{padding:14px 18px 0;width:100%;max-width:1100px;margin:auto;gap:9px}
small{font:10px Georgia;letter-spacing:2.4px;color:var(--gold)}
h1{font-size:19px;font-weight:500;letter-spacing:2px;margin:3px 0}
button{font:inherit;cursor:pointer;background:#0b1b29;color:inherit;min-height:42px;border-radius:24px;border:1px solid var(--edge);padding:0 14px;touch-action:manipulation}
button:active,button:hover{background:#193447}
#help{font:italic 21px Georgia;width:42px}
#slope{margin-left:auto;color:var(--gold);font:17px Georgia}#slope span{font:12px system-ui;color:#b0c3cc;margin-right:7px}
figure{position:relative;flex:1;min-height:0;margin:0;touch-action:none}
canvas{display:block;width:100%;height:100%;touch-action:none}
#mini{position:absolute;right:4%;top:8px;width:clamp(62px,18vw,102px);aspect-ratio:1;padding:0;background:#081a26ad;border-radius:10px}
#caption{position:absolute;top:12px;left:5%;font-size:12px;color:#b3cbd6;line-height:1.8;pointer-events:none}
#caption b{display:block;color:var(--aqua);font:16px Georgia;letter-spacing:1px}
footer{margin:auto;width:min(94%,500px);padding-bottom:6px}
#hint{text-align:center;font-size:13px;color:#c8dde5;letter-spacing:.5px;min-height:21px}
.rail{position:relative;margin:1px 0 4px}
.rail button{background:none;border:0;position:relative;color:#9bb4c4;font-size:14px;min-width:78px;padding:0 5px;letter-spacing:1px}
.rail button.active{color:var(--gold);font-weight:bold}
.rail button.next{border:1px solid #bd9757;color:var(--gold);background:#503c2045}
input{margin:0;accent-color:var(--gold);cursor:pointer;touch-action:none}
#unfold{display:block;width:calc(100% - 64px);margin:auto;height:24px;appearance:none;background:transparent}
#unfold::-webkit-slider-runnable-track{height:2px;background:linear-gradient(90deg,#eebc72 var(--p,0%),#406070 var(--p,0%))}
#unfold::-webkit-slider-thumb{appearance:none;border:3px solid #ffda91;background:#123044;border-radius:50%;width:17px;height:17px;margin-top:-7px;box-shadow:0 0 12px #ffc75f74}
.tools{gap:6px;justify-content:center;margin:8px 0}
.tools button{font-size:13px;flex:1;padding:0 4px;white-space:nowrap}
#pause{color:var(--gold)}
dialog{background:#0a1b2a;color:#e0f0f6;border:1px solid #476074;border-radius:22px;width:min(92vw,405px);padding:22px;line-height:1.8;max-height:88dvh}
dialog::backdrop{background:#010810a8}h2{margin:0;font-size:18px;color:var(--gold)}dialog button{margin:4px 2px}p strong{color:var(--aqua)}
#angle{width:100%;height:38px}.go{background:var(--gold);color:#132232;width:100%;font-weight:bold}.go:hover{color:white}
@media(max-height:690px){header{padding-top:4px}.instruments{height:94px}.tools{margin:2px 0}#caption{top:2px}#mini{width:52px;top:0}.rail{margin:0}#unfold{height:17px}h1{font-size:16px}}
@media(min-aspect-ratio:6/5) and (max-height:570px){main{display:grid;grid-template-columns:1fr 315px;grid-template-rows:55px 1fr}footer{grid-column:2;grid-row:1/3}header{grid-column:1}figure{grid-column:1}}
header, #slope{white-space:nowrap}
@media(max-width:385px){header{padding-inline:12px;gap:6px}small{font-size:9px;letter-spacing:1px}#slope{padding-inline:9px;font-size:15px}#slope span{margin-right:3px}#help{padding:0;flex:none}}
@media(max-width:340px){small{letter-spacing:0;font-size:8px}header{padding-inline:8px}#slope{padding-inline:5px}}

header{gap:8px;padding:8px 4% 0}h1{font-size:16px;letter-spacing:.5px;margin:0}small{letter-spacing:2px;color:#c9b187}
button{background:linear-gradient(145deg,#173641f7,#091921f5);border-color:#debb7960}
#exit{padding:0 11px;color:#f4dcaa;font-size:13px}
#caption{top:10px;left:4%;font-size:11px}#caption b{font-size:13px}#mini{width:clamp(50px,15vw,86px)}
#hint{color:#f9dfae;line-height:1.6;font-size:clamp(11px,3.5vw,14px);letter-spacing:0}
#unfold{height:26px}#unfold::-webkit-slider-runnable-track{background:linear-gradient(90deg,#d5aa67 var(--p,0%),#406070 var(--p,0%))}
.rail button.next{background:#604a2533}footer{padding:0}.tools{margin:5px 0}
dialog{padding:0 16px 15px;overscroll-behavior:contain}
dialog .row{position:sticky;top:0;padding:10px 0;background:#0a1b2afa;z-index:2;white-space:nowrap}dialog p{margin:10px 0}
#choices{display:flex;flex-wrap:wrap}#choices button{padding:0 10px;flex:1}
[aria-pressed=true]{color:#ffdd96;border-color:#ffd88a}#fresh{width:100%}
@media(max-width:360px){header{padding-inline:6px;gap:5px}#exit{padding:0 7px;font-size:12px}h1{font-size:14px}#slope span{display:none}#slope{min-width:62px}#hint{font-size:12px}.tools button{font-size:12px}}
@media(max-height:650px){#mini{width:47px;top:3px}#caption{top:2px}#unfold{height:20px}.rail button,.tools button{min-height:37px}header{padding-top:3px}}
@media(orientation:landscape) and (max-height:540px){main{display:grid;padding:0;grid-template-columns:1fr 300px;grid-template-rows:53px 1fr}header{grid-column:1}figure{grid-column:1}footer{grid-column:2;grid-row:1/3;padding-bottom:var(--space)}}
</style><main><header><button id="exit" aria-label="運転に戻る">‹ 運転へ</button><div><small>轍の裏側</small><h1>平坦トーラス</h1></div><button id="slope"><span>傾き</span><output id="value">2/3</output> ▾</button><button id="help" aria-label="遊び方">i</button></header>
<figure><canvas id="stage" aria-label="平坦トーラス上の一輪車と轍"></canvas><div id="caption"><b id="laps"></b><span id="label"></span></div><button id="mini" aria-label="曲面と展開図を切り替える"><canvas id="map"></canvas></button></figure>
<footer><div id="hint">走ったまま、輪を開いてみよう。</div>
<input id="unfold" type="range" min="0" max="2000" value="0" aria-label="曲面を開く量">
<div class="rail"><button class="active">曲面</button><button class="next">開く</button><button>広げる</button></div>
<div class="tools"><button id="reset">↺ 最初から</button><button id="clear">轍を消す</button><button id="pause">Ⅱ 停止</button><button id="fast">早送り 1×</button></div>
</footer></main>
<dialog id="info"><div class="row"><h2>輪の向こう側</h2><button class="close">閉じる</button></div>
<p><strong>右から出たら、左を見て。</strong><br>同じ高さから続くよ。上と下も同じ。水色の点は、横の端を通った跡。</p>
<p>「広げる」で同じ紙を隣に並べると、出口と次の入口が重なります。<strong>金色の線</strong>が通った道。ハンドルを切ったところだけ、平面でも曲がります。</p>
<p>傾き 2/3 なら横に3、縦に2進むと出発点へ。√2 や黄金比 φ は整数の比で表せず、同時にぴったり整数周になることがありません。</p>
<p>輪はつながりを示す模型。距離と角度は平らな正方形で測ります。運転画面のトーラスとは、まっすぐ進む規則が違います。</p>
<p>輪をなぞって回転。つまみで途中の形へ。ハンドルは回して、アクセルは上へ。方位計で向きを変えられます。</p></dialog>
<dialog id="aim"><div class="row"><h2>進む向き</h2><button class="close">閉じる</button></div><p>横に 1 進むと、縦にいくつ進む？</p><div id="choices"></div><p>方位　<output id="degrees"></output><input aria-label="方位" id="angle" type="range" min="-180" max="180" step=".1"></p><button id="launch" class="go">ここで向きを変える</button><button id="fresh">轍を消して最初から</button></dialog>`;
const $=id=>root.getElementById(id),dial=document.createElement('canvas');
dial.id='bearing';dial.setAttribute('aria-label','進行方向を設定');dial.role='button';dial.tabIndex=0;
const stage=$('stage'),map=$('map'),bar=$('unfold'),rail=[...root.querySelectorAll('.rail button')];
const {sin,cos,PI,atan2,hypot,floor,abs,min,max,sqrt}=Math,T=2*PI;
const clamp=(a,l=0,r=1)=>min(r,max(l,a)),smooth=x=>clamp(x)**2*(3-2*clamp(x)),frac=x=>x-floor(x),mix=(x,y,p)=>x+(y-x)*p;
let speed=.38,rate=1,paused=false,heading=Math.atan(2/3),nameOfSlope='2/3',bank=0,turn=0,phase=0,target=0,auto=false,yaw=-.32,pitch=.68;
let x,y,dist,route,roll=0,epoch=0;
let home=[.135,.16],lastStraight=0,lastCross=null,crossAge=0,clock=0,returned=false;
let message='',until=0;
function say(str,d=2.4){message=str;until=clock+d}
function start(pre=0){
 lastStraight=0;lastCross=null;returned=false;until=0;
 epoch++;[x,y]=home;dist=0;wasTurning=false;route=[[x,y]];advance(pre)
}
function advance(d){
 if(!d)return;
 let ox=x,oy=y,a=heading+turn*d*.5;heading+=turn*d;
 x+=d*cos(a);y+=d*sin(a);dist+=d;roll+=d*38;
 let n=route.length;
 if(abs(turn)>.0001){
   if(!wasTurning)epoch++;nameOfSlope='';
   if(wasTurning&&n>2&&hypot(x-route[n-2][0],y-route[n-2][1])<.008)route[n-1]=[x,y];
   else route.push([x,y])
 }
 else if(n===1||wasTurning)route.push([x,y]);else route[n-1]=[x,y];
 if(wasTurning&&!turn)lastStraight=route.length-2;
 wasTurning=abs(turn)>.0001;
 if(floor(x)!==floor(ox)||floor(y)!==floor(oy)){
   let e=[];
   pieces((u,v,dx,dy,i,j)=>e.push({u,v,dx,dy,i,j}),[[ox,oy],[x,y]]);
   if(e.length>=2){lastCross=e.at(-2);crossAge=0}
 }
 const len=period();
 if(!returned&&len&&route.length===2&&dist>=len){
  returned=true;say(nameOfSlope==='2/3'?'横に3周、縦に2周。出発点だ。':'出発点に戻った。',2.6)
 }
}
function period(){return ({'1':sqrt(2),'2/3':sqrt(13),'1/2':sqrt(5)})[nameOfSlope]||0}
let wasTurning=false;
function fit(canvas){
 let box=canvas.getBoundingClientRect(),r=min(2,devicePixelRatio||1),w=box.width,h=box.height;
 if(canvas.width!==Math.round(w*r)||canvas.height!==Math.round(h*r)){canvas.width=Math.round(w*r);canvas.height=Math.round(h*r)}
 let c=canvas.getContext('2d',{willReadFrequently:true});c.setTransform(r,0,0,r,0,0);c.clearRect(0,0,w,h);return [c,w,h]
}
function line(c,points,color,w=1){
 if(!points.length)return;c.beginPath();c.moveTo(...points[0].slice(0,2));for(let i=1;i<points.length;i++)c.lineTo(points[i][0],points[i][1]);c.strokeStyle=color;c.lineWidth=w;c.stroke()
}
function dot(c,p,r,color){c.fillStyle=color;c.beginPath();c.arc(p[0],p[1],r,0,T);c.fill()}
function glow(c,p,r,rgb){let g=c.createRadialGradient(p[0],p[1],0,p[0],p[1],r);g.addColorStop(0,'rgba('+rgb+',.45)');g.addColorStop(1,'rgba('+rgb+',0)');dot(c,p,r,g)}
// Bend a square into a tube and its centreline into a ring. Sinc limits keep both cuts continuous.
function project(t,w,h,small=false){
 const a=1-smooth(t*2),b=1-smooth(2*t-1),k=small?-.32*a:yaw*a,tilt=small?.68*a:pitch*a+.3*(b-a),C=cos(tilt),S=sin(tilt),R=mix(.16,mix(.113,.077,a),b),L=mix(1,1.51,a);
 function raw(u,v){
 let U=(u-.5)*T*a,V=(v-.5)*T*b,rad=R*cos(V),ax=a?L*sin(U)/(a*T):L*(u-.5),az=a?-2*L*sin(U/2)**2/(a*T):0;
 let X=ax+rad*sin(U),Z=az+rad*cos(U),Y=b?mix(1,T*R,b)*sin(V)/(b*T):v-.5;
 let q=X*cos(k)+Z*sin(k),z=Z*cos(k)-X*sin(k);
 return [q,-C*Y+S*z,S*Y+C*z]
 }
 let l=10,r=-10,top=10,bot=-10;for(let i=0;i<=24;i++)for(let j=0;j<=12;j++){let [X,Y]=raw(i/24,j/12);l=min(l,X);r=max(r,X);top=min(top,Y);bot=max(bot,Y)}
 const s=min(w*(small?.91:.87)/(r-l),h*(small?.89:.835)/(bot-top));
 return (u,v)=>{let p=raw(u,v);return [w/2+s*(p[0]-(l+r)/2),h/2+s*(p[1]-(top+bot)/2),p[2]*s]}
}
// Split the lifted polyline exactly at integer grid crossings, including negative travel.
function pieces(visit,points=route){
 for(let i=1;i<points.length;i++){
 let [u,v]=points[i-1],dx=points[i][0]-u,dy=points[i][1]-v,ts=[0,1];
 for(let [p,d] of [[u,dx],[v,dy]])for(let j=floor(min(p,p+d))+1;j<max(p,p+d);j++)ts.push((j-p)/d);
 ts.sort((a,b)=>a-b);
 for(let k=1;k<ts.length;k++){
 let p=ts[k-1],q=ts[k],m=(p+q)/2;if(q-p<1e-10)continue;
 let I=floor(u+m*dx),J=floor(v+m*dy);
 visit(u+p*dx-I,v+p*dy-J,dx*(q-p),dy*(q-p),I,J)
 }
 }
}
const netCache=new WeakMap();
function mesh(c,F,t,small){
 const key=[small?0:yaw,small?0:pitch,t,c.canvas.width,c.canvas.height].join('/');
 let cache=netCache.get(c);
 if(!cache||cache.key!==key){cache={key,rows:[]};netCache.set(c,cache)}
 let row=0;
 let n=small?12:32,m=small?8:16,N=t===1?1:small?22:64;
 c.lineJoin='round';
 for(let axis=0;axis<2;axis++){
 let num=axis?m:n;
 for(let i=0;i<=num;i++){
 let path=cache.rows[row++];
 if(!path){
   path=cache.rows[row-1]=new Path2D();
   for(let j=0;j<=N;j++){const p=axis?F(j/N,i/num):F(i/num,j/N);if(j)path.lineTo(p[0],p[1]);else path.moveTo(p[0],p[1])}
 }
 let cut=(i===0||i===num),highlight=(axis?1-abs(frac(y)-.5)*2:1-abs(frac(x)-.5)*2);
 let strength=cut?1-clamp(highlight*7):0;
 let col=cut?(axis?'#f4b786':'#75eee7'):(i%4===0?'#7ccad9':'#61b6ce');
 c.globalAlpha=cut?.56+.42*strength:small?.3:t===1?(i%4?.12:.3):(i%4?.27:.5);
 c.strokeStyle=col;c.lineWidth=cut?1.35+strength:small?.55:i%4?.65:.96;c.stroke(path);
 }
 }
 c.globalAlpha=1
}
function unit(v){let l=hypot(...v)||1;return v.map(z=>z/l)}
function cross([a,b,c],[x,y,z]){return[b*z-c*y,c*x-a*z,a*y-b*x]}
let hot=[0,0];
function wheel(c,F,u,v){
 let p=F(u,v),a=F(u+.0002*cos(heading),v+.0002*sin(heading)),b=F(u-.0002*sin(heading),v+.0002*cos(heading));
 let forward=unit(a.map((z,i)=>z-p[i])),up=unit(cross(b.map((z,i)=>z-p[i]),forward)),left=cross(up,forward);
 // Mild oblique view of the wheel at the contact point keeps its rim readable from overhead.
 let lean=bank*.42;
 up=up.map((z,i)=>z*cos(lean)+left[i]*sin(lean));
 let r=clamp(c.canvas.width/min(2,devicePixelRatio||1)*.031,9,14);
 const margin=Math.min(p[1],c.canvas.height/Math.min(2,devicePixelRatio||1)-p[1],p[0],c.canvas.width/Math.min(2,devicePixelRatio||1)-p[0]);
 r=Math.min(r,Math.max(6,margin/2.9));
 let dx=forward[0],dy=forward[1],dd=hypot(dx,dy)||1;
 let oblique=smooth((phase-.65)/.35);
 // Keep a thin rim visible when seen edge-on.
 if(phase<.85&&abs(forward[0]*up[1]-forward[1]*up[0])<.14&&dd>.25){
   line(c,[[p[0]-dy/dd*4,p[1]+dx/dd*4],[p[0]+dy/dd*4,p[1]-dx/dd*4]],'#f4b962',3)
 }
 if(oblique>0){
   up[0]=mix(up[0],dy/dd*(.72+bank*.28)+dx/dd*.12,oblique);
   up[1]=mix(up[1],-dx/dd*(.72+bank*.28)+dy/dd*.12,oblique)
 }
 function pos(s,h){return [p[0]+r*(s*forward[0]+h*up[0]),p[1]+r*(s*forward[1]+h*up[1])]}
 hot=pos(0,1);glow(c,p,32,'255,175,70');
 let rim=[];for(let j=0;j<=36;j++)rim.push(pos(cos(j*T/36),1+sin(j*T/36)));
 line(c,rim,'#051423',5);line(c,rim,'#ffda8d',2.7);line(c,rim,'#fff7d8',1);
 for(let i=0;i<8;i++){let t=i*T/8-roll;line(c,[hot,pos(cos(t),1+sin(t))],'#ffdfa9',.8)}
 line(c,[hot,pos(0,2.55)],'#061622',4);line(c,[hot,pos(0,2.55)],'#8efbf2',2.2);
 line(c,[pos(-.5,2.65),pos(.5,2.65)],'#affefa',4);
 dot(c,hot,3,'#fffbea');dot(c,p,2.6,'#ffffff');
 line(c,[pos(1.28,.2),pos(1.85,0),pos(1.28,-.2)],'#fff3ca',1.8)
}
function compass(){
 let [c,w,h]=fit(dial),r=min(w,h)/2;c.translate(w/2,h/2);c.scale(r/64,r/64);dot(c,[0,0],62,'#b59c67');dot(c,[0,0],60,'#081826');dot(c,[0,0],56,'#102936');
 for(let i=0;i<60;i++){let a=i*T/60;line(c,[[cos(a)*54,sin(a)*54],[cos(a)*(i%5?51:46),sin(a)*(i%5?51:46)]],i%5?'#719297':'#f9db9c',i%5?.8:1.6)}
 c.textAlign='center';c.font='10px system-ui';c.fillStyle='#abd0d6';c.fillText('進行方向',0,-20);
 line(c,[[-11*cos(heading),11*sin(heading)],[42*cos(heading),-42*sin(heading)]],'#ffcf81',2.8);dot(c,[0,0],5,'#f3c984');dot(c,[0,0],2,'#18374b');
 c.font='15px Georgia';c.fillStyle='#ffdf9b';c.fillText((atan2(sin(heading),cos(heading))*180/PI).toFixed(1)+'°',0,31);
}
function paths(){
 const a=route;
 if(period()&&a.length===2&&dist>period()){
   let [u,v]=a[0],n={'1':1,'2/3':3,'1/2':2}[nameOfSlope];
   return [a[0],[u+n,v+Math.round(n*Math.tan(heading))]]
 }
 return a
}
// Each stroke is split at exact seam times. Only shared edges are identified.
const inkCache=new WeakMap();
function traces(c,F,t,small=false){
 let list=paths(),lights=[];
 const density=small?18:Math.max(22,74*(1-t)),fine=dist>14&&!period();
 const trace=(use,alpha,width)=>{
  if(use.length<2)return;
  const key=[epoch,small?0:yaw,small?0:pitch,t,c.canvas.width,c.canvas.height,lastStraight,alpha].join('/');
  const stable=use.length===2&&!wasTurning;
  let cache=inkCache.get(c);
  if(!stable||!cache||key!==cache.key||cache.start!==use[0]){
    cache={key,near:new Path2D(),far:new Path2D(),start:use[0],tip:use[0],dots:[]};
    if(stable)inkCache.set(c,cache)
  }
  const dx=use.at(-1)[0]-cache.tip[0],dy=use.at(-1)[1]-cache.tip[1];
  const append=stable&&hypot(dx,dy)>.5;
  const near=append?cache.near:new Path2D(),far=append?cache.far:new Path2D();
  const trail=stable?[cache.tip,use.at(-1)]:use;
  pieces((u,v,du,dv)=>{
   if(!small&&t===1&&((du>0&&u<1e-8)||(du<0&&u>.9999999)))lights.push(v);
   let n=t===1?1:Math.max(1,Math.ceil(hypot(du,dv)*density)),p=F(u,v);
   for(let j=1;j<=n;j++){
    let a=u+du*j/n,b=v+dv*j/n,q=F(a,b);
    let back=t<.99&&!small&&sin((b-.5)*T)*sin(pitch)+cos((b-.5)*T)*cos((a-.5)*T-yaw)*cos(pitch)<0;
    const path=back?far:near;path.moveTo(p[0],p[1]);path.lineTo(q[0],q[1]);p=q
   }
  },trail);
  if(append){cache.tip=use.at(-1);cache.dots.push(...lights);lights=[]}
  c.lineCap='round';c.lineWidth=width;c.strokeStyle='#ffcf78';
  c.globalAlpha=alpha*mix(.31,1,smooth(t*2));c.stroke(cache.far);if(!append)c.stroke(far);
  c.globalAlpha=alpha;c.stroke(cache.near);if(!append)c.stroke(near);c.globalAlpha=1;
  for(const v of cache.dots)dot(c,F(0,v),1.95,'#91fff6')
 };
 let w=small?.92:fine?.95:1.75;
 if(lastStraight>0&&!wasTurning){
  trace(list.slice(0,lastStraight+1),.44,w*.8);trace(list.slice(lastStraight),1,w)
 }else trace(list,1,w);
 for(let v of lights)dot(c,F(0,v),1.95,'#91fff6');
 const p=F(frac(route[0][0]),frac(route[0][1]));dot(c,p,small?2:4,'#ffe8a9');dot(c,p,small?.8:2.1,'#08212b');
}
function lamp(c,a,col,strength){
 if(strength<=0)return;
 c.save();c.globalAlpha=strength;c.strokeStyle=col;c.lineWidth=1.3;
 c.beginPath();c.arc(a[0],a[1],6+4*sin(clock*4)**2,0,T);c.stroke();
 dot(c,a,3.5,col);dot(c,a,1.7,'white');c.restore()
}
let origin=[0,0];
const stamp=document.createElement('canvas');stamp.width=stamp.height=300;
function planeView(c,w,h){
 const z=phase-1,follow=smooth(z/.75);
 const size=min(w*.87,h*.835)/(1+1.35*smooth(z/.46)+2.45*smooth((z-.43)/.57));
 function sizeLimit(){return .5+smooth(z/.46)*.68+smooth(z/.8)*4}
 if(z>=.8||abs(x-origin[0]-.5)>sizeLimit()||abs(y-origin[1]-.5)>sizeLimit()){
    origin=[floor(x),floor(y)]
 }
 // Follow the observer while the visible sheet stays registered with the lattice.
 const cx=mix(origin[0]+.5,x,follow),cy=mix(origin[1]+.5,y,follow);
 const P=(a,b)=>[w/2+(a-cx)*size,h/2-(b-cy)*size,0];
 const tile=(a,b)=>P(origin[0]+a,origin[1]+b);
 const [ox,oy]=origin,base=tile(0,1);
 const intensity=1-smooth(z/.87),visible=smooth(z/.22);
 const marker='#8cece4',amber='#f4b786';
 const cc=stamp.getContext('2d',{willReadFrequently:true});cc.clearRect(0,0,300,300);
 if(intensity>.001)traces(cc,(a,b)=>[a*300,300-b*300],1);
 const n=ceilSafe(w/size/2),m=ceilSafe(h/size/2);
 const ix=floor(cx),iy=floor(cy);
 for(let i=ix-n;i<=ix+n;i++)for(let j=iy-m;j<=iy+m;j++){
   let [a,b]=P(i,j+1);if(a>w||b>h||a+size<0||b+size<0)continue;
   const home=i===ox&&j===oy;
   const d=abs(i-ox)+abs(j-oy);
   const opacity=home?1:smooth((z-.07*(d-1))/.19);
   if(!opacity)continue;
   c.globalAlpha=opacity;
   c.fillStyle=home?'#173b4a':'#0e2e3d';c.globalAlpha*=intensity*.44;c.fillRect(a,b,size,size);
   c.globalAlpha=opacity*(.53+.4*intensity);c.lineWidth=1;
   c.strokeStyle=intensity>.25?marker:'#51859a';c.beginPath();c.moveTo(a,b);c.lineTo(a,b+size);c.stroke();
   c.strokeStyle=intensity>.25?amber:'#51859a';c.beginPath();c.moveTo(a,b);c.lineTo(a+size,b);c.stroke();
   if(intensity>0){
     c.globalAlpha=opacity*intensity*(home?mix(1,.44,visible):.58);
     c.drawImage(stamp,a,b,size,size)
   }
 }
 c.globalAlpha=1;
 if(z<.33){c.save();c.globalAlpha=1-smooth(z/.33);mesh(c,tile,1,false);c.restore()}
 // The lifted route exists from the first frame. Reveal it through the adjoining sheets.
 c.save();
 const reveal=size*(.03+smooth(z/.45)*1.2+smooth((z-.43)/.32)*max(n,m));
 c.beginPath();c.rect(base[0]-reveal,base[1]-reveal,size+2*reveal,size+2*reveal);c.clip();
 c.globalAlpha=visible;
 if(lastStraight&&!wasTurning){
   c.globalAlpha*=.5;line(c,route.slice(0,lastStraight+1).map(([a,b])=>P(a,b)),'#e6b775',1.45);c.globalAlpha=visible
 }
 line(c,route.slice(wasTurning?0:lastStraight).map(([a,b])=>P(a,b)),'#ffda84',2);
 dot(c,P(...route[0]),3,'#fff0c6');
 if(z<.9)pieces((a,b,dx,dy,i,j)=>{
  if(abs(i-ix)>n||abs(j-iy)>m)return;
  if((dx>0&&a<1e-8)||(dx<0&&a>.99999999)||(dy>0&&b<1e-8)||(dy<0&&b>.99999999)){
   dot(c,P(a+i,b+j),2.8,abs(a-Math.round(a))<1e-7?marker:amber)
  }
 });
 c.restore();
 if(lastCross&&z<.79){
  const r=lastCross,xx=r.i+r.u+r.dx,yy=r.j+r.v+r.dy;
  lamp(c,P(xx,yy),'#fff4bb',1-smooth(z/.79));
 }
 wheel(c,P,x,y)
}
function ceilSafe(x){return Math.ceil(x)+1}
function drawScene(){
 const [c,w,H]=fit(stage),[mc,mw,mh]=fit(map);
 if(!w||!H)return;
 const t=min(phase,1),mt=t<.65?1:0,mini=project(mt,mw,mh,true);
 mesh(mc,mini,mt,true);traces(mc,mini,mt,true);dot(mc,mini(frac(x),frac(y)),3,'#fff');
 const pad=min(H*.2,mh+8)*(.5+.5*smooth(t*2)),h=H-pad;
 c.save();c.translate(0,pad);
 if(phase>1)planeView(c,w,h);
 else{
   let F=project(t,w,h);
   mesh(c,F,t,false);traces(c,F,t);
   if(lastCross&&t>.15){
     let r=lastCross,a=r.u+r.dx,b=r.v+r.dy;
     let side=abs(a-Math.round(a))<1e-7;
     let col=side?'#85ffed':'#ffc384',alpha=t===1?max(.6,1-crossAge):smooth(t)*.9;
     lamp(c,F(a,b),col,alpha);lamp(c,F(side?1-a:a,side?b:1-b),col,alpha)
   }
   wheel(c,F,frac(x),frac(y))
 }
 c.restore();hot[1]+=pad
}
let paintKey='',saved=null,hold=0,frozen=false,pedal=1,rest=0,hasEntered=false;
function caption(){
 const set=(id,str)=>{if($(id).textContent!==str)$(id).textContent=str};
 set('laps','横 '+abs(floor(x))+'　縦 '+abs(floor(y)));
 set('label',paused?'一時停止':speed<.001?'停車中':phase===0?'輪の模型':phase<1?'切り開く途中':phase===1?'展開図':'つながる平面');
 set('value',nameOfSlope||(abs(cos(heading))<.001?'∞':Math.tan(heading).toFixed(2)));
 const text=paused?'つまみで、形だけを動かせます':speed<.001&&!pedal?'右のアクセルを上へ':clock<until?message:
    phase===0?'輪を開いたら、道はどう見える？':
    phase<1?'輪の切れ目を、追ってみよう。':
    phase===1?(lastCross&&(rest<2.7||crossAge<1.4)?(abs(lastCross.u+lastCross.dx-Math.round(lastCross.u+lastCross.dx))<1e-7?'左右の光は、同じ通り道。':'上下の光は、同じ通り道。'):'隣にも同じ紙を置いてみよう。'):
    phase<1.87?'出口と入口が、ぴったり重なる。':
    wasTurning?'いま、ハンドルを切ったところ。':lastStraight?'手を離したところから、まっすぐ。':'端を越えても、同じ向きのまま。';
 set('hint',text);
 set('pause',paused?'▶ 再開':'Ⅱ 停止');set('fast','早送り '+rate+'×');
 setRail();
 if(+bar.value!==Math.round(phase*1000))bar.value=Math.round(phase*1000);if(bar.dataset.phase!==bar.value){bar.dataset.phase=bar.value;bar.style.setProperty('--p',phase*50+'%')}
}
function setRail(){
 rail.forEach((b,i)=>{
  let active=Math.abs(phase-i)<.001;
  let next=!auto&&rest>.6&&((phase===0&&i===1)||(phase===1&&i===2));
  const cl=active?'active':next?'next':'';
  if(b.className!==cl)b.className=cl;
 });
 const caption=phase<.999?'開く':'展開図';if(rail[1].textContent!==caption)rail[1].textContent=caption
}
function move(q,direct=false){
 q=clamp(q,0,2);until=rest=0;
 if(phase<=1&&q>1)origin=[floor(x),floor(y)];
 target=q;auto=!direct;frozen=false;
 if(direct)phase=q
}
function snap(){if(abs(phase-1)<.085)move(1,true)}
rail.forEach((b,i)=>b.onclick=()=>move(i));
bar.oninput=()=>move(+bar.value/1000,true);bar.onchange=snap;
$('mini').onclick=()=>move(phase<.65?1:0);
$('fast').onclick=()=>{rate=rate===1?4:rate===4?12:1};
function pause(){paused=!paused;frozen=paused&&auto}
$('pause').onclick=pause;
$('reset').onclick=()=>{start();origin=[0,0]};
$('clear').onclick=()=>{epoch++;route=[[x,y]];dist=0;lastStraight=0;lastCross=null;returned=false;until=0};
for(const el of root.querySelectorAll('dialog')){
 el.querySelector('.close').onclick=()=>el.close();
 el.onclick=e=>{if(e.target===el){let b=el.getBoundingClientRect();if(e.x<b.left||e.x>b.right||e.y<b.top||e.y>b.bottom)el.close()}}
}
$('help').onclick=()=>$('info').showModal();
let nextAngle,nextName;
function setAim(a,n=''){
 nextAngle=a;nextName=n;$('angle').value=a*180/PI;$('degrees').textContent=(a*180/PI).toFixed(1)+'°'+(n?'　傾き '+n:'');
 for(let b of $('choices').children)b.setAttribute('aria-pressed',b.textContent===n)
}
for(let [n,s] of [['1/2',.5],['2/3',2/3],['1',1],['√2',sqrt(2)],['φ',(1+sqrt(5))/2]]){
 let b=document.createElement('button');b.textContent=n;b.onclick=()=>setAim(Math.atan(s),n);$('choices').append(b)
}
$('angle').oninput=()=>setAim(+$('angle').value*PI/180);
$('slope').onclick=dial.onclick=()=>{setAim(atan2(sin(heading),cos(heading)),nameOfSlope);$('aim').showModal()};
dial.onkeydown=e=>{if(e.key==='Enter')dial.click()};
function aim(fresh){
 epoch++;heading=nextAngle;nameOfSlope=nextName;bank=turn=0;
 if(fresh){home=[.135,.16];$('reset').click()}else{wasTurning=true;lastStraight=route.length-1;until=0}
 $('aim').close()
}
$('launch').onclick=()=>aim(false);$('fresh').onclick=()=>aim(true);
let fingers=new Map(),sep,original,pressed;
function separation(){let [a,b]=[...fingers.values()];return hypot(a.x-b.x,a.y-b.y)}
stage.onpointerdown=e=>{
 stage.setPointerCapture(e.pointerId);fingers.set(e.pointerId,e);pressed=e;
 if(fingers.size===2){sep=separation();original=phase;pressed=null}
};
stage.onpointermove=e=>{
 let f=fingers.get(e.pointerId);if(!f)return;fingers.set(e.pointerId,e);
 if(fingers.size===2){move(original+(sep-separation())/135,true);return}
 if(phase<.5){yaw=atan2(sin(yaw+(e.x-f.x)*.009),cos(yaw+(e.x-f.x)*.009));pitch=clamp(pitch+(e.y-f.y)*.008,-1.45,1.45)}
};
stage.onpointercancel=()=>{pressed=null};
stage.onlostpointercapture=e=>{
 if(fingers.size===2)snap();fingers.delete(e.pointerId);let r=stage.getBoundingClientRect();
 if(pressed&&hypot(pressed.x-e.x,pressed.y-e.y)<7&&hypot(pressed.x-r.left-hot[0],pressed.y-r.top-hot[1])<34)dial.click();
 pressed=null
};
const deck=document.getElementById('deck');
function measure(){
 if(!saved)return;
 host.style.setProperty('--space',Math.max(0,innerHeight-deck.getBoundingClientRect().top+3)+'px')
}
new ResizeObserver(measure).observe(deck);
window.addEventListener('resize',measure);
const motion=!matchMedia('(prefers-reduced-motion:reduce)').matches;
function open(direct){
 if(saved)return;
 saved=api.enter();
 if(!hasEntered){
  if(!direct&&saved.world==='torus'&&saved.pose&&!saved.pose.pipe){
    const q=saved.pose;home=[frac(q.u/T+.5),frac(q.v/T+.5)];heading=q.h;nameOfSlope=''
  }
  start(direct?1.18:0);hasEntered=true;paused=!saved.play;
  if(!direct)say('平坦トーラスで、新しい轍を描きます。')
 }
 document.getElementById('cluster').append(dial);
 document.body.classList.add('flipped');document.getElementById('screen').inert=true;host.hidden=false;
 measure();draw(0);
 if(!direct&&motion)host.animate([{opacity:0,transform:'scale(1.08)'},{opacity:1,transform:'none'}],{duration:620,easing:'ease-out'})
}
function close(){
 if(!saved)return;paintKey='';
 const before=saved;saved=null;fingers.clear();dial.remove();
 document.body.classList.remove('flipped');document.getElementById('screen').inert=false;api.leave(before);
 if(motion){host.style.pointerEvents='none';host.animate([{opacity:1},{opacity:0}],{duration:350}).finished.then(()=>{if(!saved)host.hidden=true;host.style.pointerEvents=''})}
 else host.hidden=true
}
$('exit').onclick=close;
function draw(dt){
 if(!saved)return;
 const modal=$('aim').open||$('info').open;
 if(modal)dt=0;
 const ctl=api.update(dt,!paused&&!modal);
 speed=ctl.speed;pedal=ctl.pedal;bank=ctl.bank;
 if(!paused){clock+=dt;crossAge+=dt}
 if(phase<=1.27||phase>=1.52)hold=0;
 if(auto&&!frozen){
   const prev=phase;
   let step=phase>=1.22&&phase<1.49?.19:phase>=1?.34:.43;
   if(phase>1.33&&phase<1.49&&target===2&&!paused&&speed>.01&&crossAge>.6&&hold<1.5){
     hold+=dt;step=.025
   }
   phase+=clamp(target-phase,-dt*step,dt*step);
   if(prev<=1&&phase>1)origin=[floor(x),floor(y)];
   if(abs(target-phase)<.0001){phase=target;auto=false;rest=0}
 }else rest+=dt;
 if(!paused&&!modal&&dt){
   turn=abs(bank)>.01?bank*10:0;
   const distance=dt*speed*1.37*rate;
   const n=Math.ceil(distance/(turn?.014:.18));
   for(let i=0;i<n;i++)advance(distance/n)
 }
 const paint=[epoch,x,y,heading,bank,phase,yaw,pitch,stage.clientWidth,stage.clientHeight,devicePixelRatio].join('/');
 if(paint!==paintKey||!paused&&speed>0){drawScene();paintKey=paint}
 const key=[heading,dial.clientWidth,dial.clientHeight,devicePixelRatio].join('/');
 if(dial.dataset.render!==key){compass();dial.dataset.render=key}
 caption()
}
return {get active(){return !!saved},open,close,draw,pause}
}
