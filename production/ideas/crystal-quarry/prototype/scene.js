// 結晶の採石場の描画と操作。
// 画面の点ごとに、斜め上 (1,1,1) の向きから石の山へ線を引き、当たった面と日なたを求める。
// dawn が 0 なら影の原郷の暗い壁、1 なら日の差した採石場。同じ絵の続きなので、途中で引き返せる。
{
const $=s=>document.querySelector(s),canvas=$('#pit'),{R,C,SLAB,flat,random,Pile,Quarry}=Model
const calm=matchMedia('(prefers-reduced-motion: reduce)')
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,S=t=>(t=clamp(t),t*t*(3-2*t))
const list=$('#list')
WORKS.forEach((w,i)=>{const b=document.createElement('button'),s=document.createElement('small');b.textContent=w.title;s.textContent=w.ask;b.append(s);b.onclick=()=>{$('#sheet').close();enter(i)};list.append(b)})
const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'})
if(!gl){document.body.classList.add('nogl');$('#sorry').after(list);WORKS.forEach((w,i)=>list.children[i].onclick=()=>location.href='works/'+w.id+'/index.html');throw Error('WebGL2 is unavailable')}

const VS=`#version 300 es
layout(location=0) in vec2 q;out vec2 uv;void main(){uv=q*.5+.5;gl_Position=vec4(q,0,1);}`
const FS=`#version 300 es
precision highp float;precision highp sampler2D;
in vec2 uv;out vec4 o;
uniform sampler2D stone,gem,name;
uniform vec2 span,cam;uniform float deep,px,dawn,paper,time,grid,far;uniform vec2 lamp,heart;
uniform vec4 room[6];uniform float hot[6];uniform vec3 slab;
const float C=.8660254,R=6.;
const vec3 SUN=vec3(.60,-.26,.757);
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
vec2 flat2(vec3 p){return vec2((p.x-p.y)*C,p.z-(p.x+p.y)*.5);}
// その場所の箱: 高さ、一辺、左奥の角、部屋の番号、色づき
struct Box{float h,s;vec2 lo;int c;float heat;};
Box at(vec2 p){
 ivec2 g=textureSize(stone,0);vec2 c=floor(p);ivec2 i=ivec2(c)+g/2;
 if(i.x<0||i.y<0||i.x>=g.x||i.y>=g.y)return Box(-(c.x+c.y),1.,c,0,0.);
 vec4 t=texelFetch(stone,i,0);int k=int(t.g+.5);
 if(k>0&&k<7){vec4 r=room[k-1];float s=R/r.w;vec2 f=clamp(floor((p-r.xy)/s),0.,r.w-1.);
  return Box(r.z+texelFetch(gem,ivec2(f)+ivec2(0,(k-1)*24),0).r*s,s,r.xy+f*s,k,0.);}
 return Box(t.r,1.,c,k,t.b);
}
float hex(vec2 p){p=abs(p);return max(p.x,p.x*.5+p.y*C)-R*C;}
float lit(vec3 p){
 for(int n=0;n<64;n++){
  Box b=at(p.xy+SUN.xy*1e-3);if(p.z<b.h-2e-3)return 0.;
  p+=SUN*(min((b.lo.x+b.s-p.x)/SUN.x,(b.lo.y-p.y)/SUN.y)+1e-4);
  if(p.x+p.y+p.z>deep*3.)break;
 }
 return 1.;
}
void main(){
 vec2 U=cam+(uv-.5)*span;
 // ---- 暗い壁。影は六角形のまま
 vec2 W=U*.33;float pl=noise(W*2.3)*.5+noise(W*vec2(7.1,6.3)+3.7)*.3+noise(W*vec2(31,23)+1.3)*.13+noise(W*71.)*.07;
 float dl=length(U-lamp),e=(.40*exp(-pow(length(U-lamp-vec2(0,4.))/10.5,2.6))+.30/(1.+pow(dl/3.4,2.)))*(.86+.3*pl);
 vec3 warm=vec3(1.,.50,.185)*e*.80+vec3(.02,.20,.20)*e*e*.6+vec3(.007,.006,.016);
 float sh=1.;for(int i=0;i<6;i++){vec3 c=room[i].xyz+R*.5;vec2 m=flat2(c);float w=.18+.028*length(m-lamp);sh*=mix(1.-.93*smoothstep(w,-w,hex(U-m)),1.,i==0?0.:smoothstep(10.,34.,length(m-lamp)));}
 vec3 dark=warm*mix(vec3(.05,.035,.085),vec3(1),sh)+vec3(1.,.62,.3)*(.9*exp(-dl*dl*1.4)+5.*exp(-dl*dl*26.));dark=1.-exp(-dark*1.55);dark=pow(dark,vec3(.4545));dark=mix(dark,dark*dark*(3.-2.*dark),.32);
 vec3 col=dark;
 if(dawn>0.||paper>0.){
 // ---- 石の山へ線を引く
 float s=-U.y/1.5,d=U.x/C;vec3 p=vec3((s+d)*.5,(s-d)*.5,-s)+deep;int face=0;Box b,f=at(p.xy-1e-3);float last=0.;
 for(int n=0;n<110;n++){
  b=at(p.xy-1e-3);
  if(n>0&&p.z<=b.h){face=last>0.?1:2;break;}
  vec2 t=p.xy-b.lo;float k=min(t.x,t.y);
  if(p.z-k<=b.h){p-=max(0.,p.z-b.h);face=0;f=b;break;}
  f=b;p-=k;last=t.x<=t.y?1.:-1.;
 }
 // b は当たった箱、f は手前の空いた場所。face 0 上、1 右、2 左
 bool gemy=f.c>0&&f.c<7;if(gemy&&p.z>room[f.c-1].z+R+1e-3)gemy=false;
 int gi=gemy?f.c-1:-1;Box g=f;if(!gemy&&face>0&&b.c>0&&b.c<7&&p.z>room[b.c-1].z){gemy=true;gi=b.c-1;g=b;} // 結晶のいちばん手前の面
 float u=g.s;vec2 q=p.xy-g.lo;float edge=9.,line=9.,ao=0.,zf=0.;
 const float E=2e-3;
 if(face==0){
  Box l=at(vec2(f.lo.x-E,p.y)),r=at(vec2(f.lo.x+u+E,p.y)),k=at(vec2(p.x,f.lo.y-E)),m=at(vec2(p.x,f.lo.y+u+E));
  line=min(min(q.x,u-q.x),min(q.y,u-q.y));
  if(abs(l.h-f.h)>E)edge=min(edge,q.x);if(abs(r.h-f.h)>E)edge=min(edge,u-q.x);if(abs(k.h-f.h)>E)edge=min(edge,q.y);if(abs(m.h-f.h)>E)edge=min(edge,u-q.y);
  ao=step(E,l.h-f.h)*exp(-q.x*2.6/sqrt(u))+step(E,k.h-f.h)*exp(-q.y*2.6/sqrt(u));
 }else{
  vec2 ax=face==1?vec2(0,1):vec2(1,0);float a=dot(q,ax);zf=(p.z-(gemy?room[gi].z:0.))/u;float z=fract(zf)*u;
  vec2 in2=p.xy-(1.-ax)*E*2.,out2=p.xy+(1.-ax)*E*2.;
  line=min(min(a,u-a),min(z,u-z));edge=min(b.h-p.z,max(0.,p.z-f.h));
  for(int g=-1;g<2;g+=2){float w=g<0?a:u-a;vec2 o2=ax*float(g)*(w+E*2.);if(at(in2+o2).h<p.z||at(out2+o2).h>p.z)edge=min(edge,w);}
  ao=exp(-max(0.,p.z-f.h)*2.2/sqrt(u))*.8;
 }
 vec3 gemC=face==0?vec3(.925,.795,.560):face==1?vec3(.780,.365,.205):vec3(.125,.340,.365);
 vec3 rawC=face==0?vec3(.985,.958,.900):face==1?vec3(.915,.842,.735):vec3(.640,.705,.705);
 float heat=gemy?1.:(face==0?f.heat:b.heat);float glow=gemy?hot[gi]:0.;
 vec3 c=mix(rawC,gemC,heat);
 if(f.c==7&&face==0){vec2 t=vec2((slab.y+14.-p.y)/14.,(p.x-slab.x)/4.);c=mix(c,vec3(.114,.188,.2),textureLod(name,t,log2(max(1.,1120./14./(1./px)))).a);}
 float sun=face==2?1.:lit(p+(face==0?vec3(0,0,E):vec3(E,0,0)));
 c*=mix(mix(vec3(.60,.69,.80),vec3(.56,.55,.62),heat),vec3(1),sun);
 c*=1.-.20*ao*mix(1.,.8,heat);
 vec2 fc=face==0?p.xy:face==1?p.yz:p.xz;c*=1.+.05*(noise(fc*9.)-.5)+.05*(noise(fc*2.1+float(face)*7.)-.5);
 // 一段ごとの輪郭を一本の線と見る: 交わらない経路
 if(gi==4&&face>0){float w=abs(fract(zf)-.5)*u,x=(p.x-p.y)*.32-time*.7+floor(zf)*.37;float a=1.-smoothstep(.09,.09+1.4*px,w);c=mix(c,mix(vec3(.985,.95,.87),vec3(1.,.86,.3),pow(.5+.5*sin(x),12.)),a);}
 c=mix(c,vec3(1),.10*glow);
 // 面の継ぎ目。両側が同じ色に混じるので、斜めの縁がなめらかになる
 float ea=1.-smoothstep(.35,1.25,edge*C/px),la=1.-smoothstep(.1,1.,line*C/px);
 vec3 rim=mix(vec3(1.,.99,.95),face==2?vec3(.60,.62,.55):vec3(.98,.90,.75),heat);
 c=mix(c,rim,ea*.62);c=mix(c,mix(rawC*.9,rim,heat),la*(1.-ea)*mix(.35,.30,heat)*grid);
 // 作品へ: 影と色が抜け、線だけが残り、紙になる
 if(paper>0.){float r=length((uv-heart)*vec2(span.x/span.y,1)),k=smoothstep(r*.5,r*.5+.4,paper*1.45),j=smoothstep(.62,1.,paper);
  vec3 sheet=mix(vec3(.976,.973,.953),vec3(.42,.47,.47),max(ea,la*.5)*(1.-j));c=mix(c,sheet,k);}
 // 日は菱形の一枚ずつに差していく
 vec3 mid=face==0?vec3(f.lo+u*.5,f.h):face==1?vec3(p.x,g.lo.y+u*.5,(floor(p.z/u)+.5)*u):vec3(g.lo.x+u*.5,p.y,(floor(p.z/u)+.5)*u);
 vec2 home=flat2(room[0].xyz+R*.5);float a;
 if(gi==0)a=smoothstep(0.,.07,dawn-.05-.075*float(face));
 else{float w=(dawn-.34)/.56*(far+9.)-4.-length(flat2(mid)-home)-5.*hash(floor(mid.xy*2.)+floor(mid.z)*7.3);a=smoothstep(0.,2.6,w);}
 vec3 first=c*vec3(1.16,.92,.62);
 col=mix(dark,mix(first,c,smoothstep(.5,1.,a)),smoothstep(0.,.7,a));
 }
 col+=(hash(gl_FragCoord.xy)-.5)*.010;o=vec4(col,1);
}`
// 縁のぎざぎざをならす
const AA=`#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D src;uniform vec2 step1;
float L(vec3 c){return dot(c,vec3(.299,.587,.114));}
void main(){
 vec3 m=texture(src,uv).rgb;float a=L(texture(src,uv+step1*vec2(-1,-1)).rgb),b=L(texture(src,uv+step1*vec2(1,-1)).rgb),c=L(texture(src,uv+step1*vec2(-1,1)).rgb),d=L(texture(src,uv+step1).rgb),k=L(m);
 float lo=min(k,min(min(a,b),min(c,d))),hi=max(k,max(max(a,b),max(c,d)));
 if(hi-lo<max(.03,hi*.09)){o=vec4(m,1);return;}
 vec2 g=vec2(-((a+b)-(c+d)),(a+c)-(b+d));g=clamp(g/(min(abs(g.x),abs(g.y))+max((a+b+c+d)*.03125,.0078)),-6.,6.)*step1;
 vec3 x=.5*(texture(src,uv-g/6.).rgb+texture(src,uv+g/6.).rgb),y=x*.5+.25*(texture(src,uv-g*.5).rgb+texture(src,uv+g*.5).rgb);float l=L(y);
 o=vec4(l<lo||l>hi?x:y,1);
}`
function program(fs){
 const p=gl.createProgram()
 for(const [type,src] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,fs]]){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s)}
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
 const at={};return (set,ints={})=>{gl.useProgram(p);const u=k=>at[k]??=gl.getUniformLocation(p,k)
  for(const k in ints)gl.uniform1i(u(k),ints[k])
  for(const k in set){const v=set[k];if(k==='room')gl.uniform4fv(u(k),v);else if(k==='hot')gl.uniform1fv(u(k),v);else if(v.length)gl['uniform'+v.length+'fv'](u(k),v);else gl.uniform1f(u(k),v)}}
}
const draw=program(FS),soften=program(AA)
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)
const texture=(unit,filter)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter===gl.NEAREST?filter:gl.LINEAR);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);return t}
texture(0,gl.NEAREST);texture(1,gl.NEAREST);texture(2,gl.LINEAR_MIPMAP_LINEAR)
const shot=texture(3,gl.LINEAR),frame=gl.createFramebuffer()

/* ---------- 石と結晶 ---------- */
const rnd=random(20270102)
let quarry,kind='',stone,rooms,homes,slabC
const heat=[];let shown,warmth
const gems=WORKS.map(w=>new Pile(w.n,w.play==='pile'?w.n:0)),gemH=new Float32Array(24*24*6)
gems.forEach((g,i)=>{const k=WORKS[i].play;if(k==='walk'){g.move(0,0,1);g.move(1,0,1);g.move(0,0,1)}else if(k!=='pile'&&k!=='circle')g.stir(k==='lift'?2e5:4e4,rnd)})
// 「誰も描かなかった円」は、よく混ぜるほど境目が円に近づく。影の部屋にいる間に少しずつ混ぜる
let toMix=7e6
const circle=gems[WORKS.findIndex(w=>w.play==='circle')]
const settle=()=>gems.forEach((g,i)=>{for(let y=0;y<g.n;y++)for(let x=0;x<g.n;x++)gemH[(i*24+y)*24+x]=g.at(x,y)})
settle()
function dig(k){
 kind=k;quarry=new Quarry(k);const G=quarry.G;stone=new Float32Array(G*G*4);shown=new Float32Array(quarry.h);warmth=new Float32Array(G*G)
 for(let i=0;i<G*G;i++)stone[i*4+1]=quarry.code[i]
 rooms=new Float32Array(quarry.rooms.flatMap((r,i)=>[...r,WORKS[i].n]));homes=quarry.rooms.map(r=>flat(r[0]+R/2,r[1]+R/2,r[2]+R/2));slabC=quarry.slab
}

/* ---------- 画面 ---------- */
let W,H,ratio=2,unit,wide=[0,0],dist=1
function layout(){
 W=innerWidth;H=innerHeight;const k=W>H*1.02?'wide':'tall';if(k!==kind)dig(k)
 // 題名から下の札までが、上のボタンと下の案内のあいだに収まる大きさ
 const [top,low]=k==='tall'?[28,-31.4]:[15.4,-17.6],head=k==='tall'?60:H<480?6:12,foot=H<480?4:k==='tall'?52:50
 unit=Math.min(W/quarry.size[0],(H-head-foot)/(top-low));wide=[0,(top+low)/2+(head-foot)/2/unit]
 const d=Math.min(devicePixelRatio||1,ratio,Math.sqrt(2.2e6/(W*H)))
 canvas.width=Math.round(W*d);canvas.height=Math.round(H*d)
 gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,shot);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,canvas.width,canvas.height,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
 gl.bindFramebuffer(gl.FRAMEBUFFER,frame);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,shot,0)
 dist=Math.hypot(W/unit/2+Math.abs(homes[0][0]),H/unit/2+Math.abs(homes[0][1]))
 dirty=true
}
function carve(){ // 題名を広い面に彫る
 const a=document.createElement('canvas'),g=a.getContext('2d');a.width=1120;a.height=320;g.setTransform(1,0,0,1.62,0,0);g.font='182px "Dela Gothic One","Hiragino Sans",sans-serif';g.textAlign='center';g.textBaseline='middle'
 ;[...'結晶の採石場'].forEach((c,i)=>g.fillText(c,1120/6*(i+.5),104))
 gl.activeTexture(gl.TEXTURE2);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,a);gl.generateMipmap(gl.TEXTURE_2D);dirty=true
}
const tags=WORKS.map((w,i)=>{const b=document.createElement('button'),s=document.createElement('span');b.className='tag';b.textContent=w.title;s.textContent=w.ask;b.append(s);b.onclick=()=>enter(i);b.onpointerenter=()=>hover=i;b.onpointerleave=()=>hover=-1;$('#tags').append(b);return b})

/* ---------- 状態 ---------- */
// phase: shadow 影の部屋 / sunrise 廊下 / quarry 採石場 / enter, inside, leave 作品
let phase='shadow',dawn=0,goal=0,t=0,hover=-1,chosen=-1,zoomT=0,paper=0,since=0,ready=false,frameEl=null,dirty=true
let cam=[0,0],scale=1,lamp=[0,0],point=null
const hot=new Float32Array(6),beat=new Float32Array(6)
const show=(id,on)=>$(id).classList.toggle('off',!on)
function signs(){
 show('#dusk',phase==='shadow');const on=phase==='quarry';for(const k of ['#tags','#back','#tools','#hint','#name'])show(k,on)
}
function begin(){if(phase!=='shadow')return;phase='sunrise';goal=1;signs()}
function dusk(){if(phase!=='quarry')return;phase='sunrise';goal=0;hover=-1;const g=gems[0];g.h.fill(g.n);signs()}
const near=(x,y)=>homes.findIndex(([a,b])=>{const u=Math.abs(x-a),v=Math.abs(y-b);return Math.max(u,u*.5+v*C)<R*C})
const world=(x,y)=>[cam[0]+(x-W/2)/unit/scale,cam[1]-(y-H/2)/unit/scale]

function gemsMove(dt){
 WORKS.forEach((w,i)=>{
  const g=gems[i];hot[i]+=((hover===i||chosen===i?1:0)-hot[i])*(1-Math.exp(-dt*7));if(calm.matches)return
  const fast=1+2*hot[i],turn=n=>{beat[i]+=dt*n*fast;const k=Math.floor(beat[i]);beat[i]-=k;return k}
  if(w.play==='pile'){for(let k=turn(5);k>0;k--)for(let n=0;n<40&&!g.move(rnd()*6|0,rnd()*6|0,rnd()<(g.volume>120?.1:g.volume<70?.9:.5)?1:-1);n++);}
  else if(w.play==='walk'){for(let k=turn(.9);k>0;k--)for(let n=0;n<40&&!g.move(rnd()*2|0,rnd()*2|0,rnd()<.5?1:-1);n++);}
  else if(w.play==='breathe'){const up=.5+.42*Math.sin(t*.55);for(let k=turn(90);k>0;k--)g.move(rnd()*8|0,rnd()*8|0,rnd()<up?1:-1)}
  else if(w.play==='circle')g.stir(turn(2600),rnd)
  else if(w.play==='paths'){for(let k=turn(2);k>0;k--)for(let n=0;n<30&&!g.move(rnd()*5|0,rnd()*5|0,rnd()<.5?1:-1);n++);}
  else{g.stir(turn(9000),rnd);g.raise(6,6,Math.round(6+4.6*Math.sin(t*.8)))}
 })
}
function stonesMove(dt){
 const G=quarry.G,cool=Math.exp(-dt/1.5)
 for(let n=0;n<70;n++){const k=rnd()*G*G|0,d=quarry.rest[k]-quarry.h[k];if(d&&warmth[k]<.06)quarry.move(k%G-quarry.O,(k/G|0)-quarry.O,Math.sign(d))}
 for(let k=0;k<G*G;k++)if(warmth[k]>.002)warmth[k]*=cool;else warmth[k]=0
}
const ease=(a,b,k)=>Math.abs(b-a)<.004?b:a+(b-a)*k
// 指が通ったところの石を動かし、色をつける
function rub(u,v,amount){
 const c=quarry.pick(u,v);if(!c)return
 const G=quarry.G,reach=3
 for(let j=-reach;j<=reach;j++)for(let i=-reach;i<=reach;i++){const x=c[0]+i+quarry.O,y=c[1]+j+quarry.O;if(x<0||y<0||x>=G||y>=G)continue
  const k=y*G+x,r=Math.abs(i-j)*.8+Math.abs(quarry.h[k]-quarry.h[(c[1]+quarry.O)*G+c[0]+quarry.O]+(i+j))*.1+Math.abs(i+j)*.45,a=1-r/3.4;if(!quarry.code[k]&&a>warmth[k])warmth[k]=Math.min(1,a*1.25)}
 for(let n=0;n<amount;n++)quarry.move(c[0]+Math.round((rnd()-.5)*5),c[1]+Math.round((rnd()-.5)*5),rnd()<.5?1:-1)
}

function advance(dt){
 t+=dt;const quick=calm.matches
 if(toMix>0){const k=phase==='shadow'?90000:220000;circle.stir(Math.min(k,toMix),rnd);toMix-=k}
 if(phase==='sunrise'){
  dawn=goal?Math.min(1,dawn+dt/(quick?.3:dawn<.34?4.6:3.6)):Math.max(0,dawn-dt/(quick?.3:dawn<.34?2.6:2.4))
  if(dawn===goal){phase=goal?'quarry':'shadow';signs();(goal?tags[0]:$('#sun')).focus({preventScroll:true,focusVisible:false})}
 }
 if(dawn>.34&&(phase!=='sunrise'||goal)){gemsMove(dt);stonesMove(dt)}
 const k=quick?1:1-Math.exp(-dt*9),n=quarry.G**2
 for(let i=0;i<n;i++){stone[i*4]=shown[i]=ease(shown[i],quarry.h[i],k);stone[i*4+2]=warmth[i]}
 gems.forEach((g,i)=>{for(let y=0;y<g.n;y++)for(let x=0;x<g.n;x++){const a=(i*24+y)*24+x;gemH[a]=ease(gemH[a],g.at(x,y),k)}})
 if(phase==='enter'||phase==='inside'||phase==='leave')since+=dt
 if(phase==='enter'){
  zoomT=quick?1:clamp(since/1.7);const start=quick?.1:1.25
  if((since>start&&(ready||since>start+9))||paper>0)paper=Math.min(1,paper+dt/(quick?.3:1.15))
  if(paper>=.86&&!frameEl.classList.contains('on')){frameEl.classList.add('on');show('#bar',true)}
  if(paper===1&&since>start+1.7)phase='inside'
 }
 if(phase==='leave'){
  paper=Math.max(0,paper-dt/(quick?.3:.8));if(paper<.4)zoomT=Math.max(0,zoomT-dt/(quick?.2:1.1))
  if(!paper&&!zoomT){const i=chosen;phase='quarry';chosen=-1;signs();tags[i].focus({preventScroll:true,focusVisible:false})}
 }
 // カメラ: 影の部屋では最初の六角形のそば。日が差すと引いていく
 const close=Math.min(W*(W<H?.36:.2),H*.27)/unit/R,back=S((dawn-.30)/.55),h0=homes[0]
 const s0=Math.exp(mix(Math.log(close),0,back)),pos=[mix(h0[0],wide[0],back),mix(h0[1]-(1-back)*1.0,wide[1],back)]
 if(chosen>=0){const a=S(zoomT),b=homes[chosen],big=Math.max(1.5,Math.max(W/(R*1.5),H/(R*1.75))/unit);scale=Math.exp(mix(0,Math.log(big),a));const w=(1-1/scale)/(1-1/big)||0;cam=[mix(pos[0],b[0],w),mix(pos[1],b[1],w)]}
 else{scale=s0;cam=pos}
 // 灯りは影の下。指のほうへ少し寄る
 const L=[h0[0],h0[1]-R*1.28];if(point&&phase==='shadow'){const p=world(...point);L[0]+=clamp(p[0]-L[0],-9,9)*.5;L[1]+=clamp(p[1]-L[1],-7,7)*.35}
 for(let i=0;i<2;i++)lamp[i]+=(L[i]-lamp[i])*(quick?1:1-Math.exp(-dt*4))
}
let placed=''
function place(){
 const key=[W,H,cam,scale].join();if(key===placed)return;placed=key
 tags.forEach((b,i)=>{const x=W/2+(homes[i][0]-cam[0])*unit*scale,y=H/2-(homes[i][1]-R-.35-cam[1])*unit*scale;b.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translateX(-50%)`})
}
function render(){
 const G=quarry.G,px=W/(canvas.width*unit*scale)
 gl.pixelStorei(gl.UNPACK_ALIGNMENT,4)
 gl.activeTexture(gl.TEXTURE0);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,G,G,0,gl.RGBA,gl.FLOAT,stone)
 gl.activeTexture(gl.TEXTURE1);gl.texImage2D(gl.TEXTURE_2D,0,gl.R32F,24,144,0,gl.RED,gl.FLOAT,gemH)
 gl.viewport(0,0,canvas.width,canvas.height);gl.bindFramebuffer(gl.FRAMEBUFFER,frame)
 const c=chosen<0?homes[0]:homes[chosen],flick=calm.matches?0:.25*Math.sin(t*7.3)*Math.sin(t*2.9)
 draw({span:[W/unit/scale,H/unit/scale],cam,deep:quarry.deep,px,dawn,paper,time:calm.matches?0:t,grid:S((dawn-.3)/.15),far:dist,lamp:[lamp[0],lamp[1]+flick],heart:[.5+(c[0]-cam[0])*unit*scale/W,.5+(c[1]-cam[1])*unit*scale/H],room:rooms,hot,slab:slabC},{stone:0,gem:1,name:2})
 gl.drawArrays(gl.TRIANGLES,0,3);gl.bindFramebuffer(gl.FRAMEBUFFER,null)
 soften({step1:[1/canvas.width,1/canvas.height]},{src:3});gl.drawArrays(gl.TRIANGLES,0,3);place()
}

/* ---------- 作品 ---------- */
function enter(i){
 if(phase!=='quarry')return
 chosen=i;hover=-1;phase='enter';since=zoomT=paper=0;ready=false;signs()
 const w=WORKS[i],f=document.createElement('iframe');frameEl=f;f.title=w.title;f.allow='fullscreen; autoplay';$('#where').textContent=w.title
 f.onload=()=>{let n=0;const look=()=>{if(frameEl!==f)return
   let done=true;try{const d=f.contentDocument;done=!d||!!d.documentElement.dataset.mounted||!!d.querySelector('[data-ready="true"]');if(d&&!f.dataset.key){f.dataset.key=1;f.contentWindow.addEventListener('keydown',e=>{if(e.key==='Escape'&&!d.fullscreenElement)leave()})}}catch{}
   if(done||n++>160)setTimeout(()=>ready=true,120);else setTimeout(look,60)};look()}
 f.src='works/'+w.id+'/index.html?embedded=1';$('#door').append(f)
}
function leave(){
 if(phase!=='inside'&&phase!=='enter')return
 phase='leave';const f=frameEl;frameEl=null;f.classList.remove('on');show('#bar',false);setTimeout(()=>f.remove(),450);play()
}
$('#leave').onclick=leave;$('#sun').onclick=begin;$('#back').onclick=dusk
$('#index').onclick=()=>$('#sheet').showModal();$('#why').onclick=()=>$('#note').showModal()
for(const d of document.querySelectorAll('dialog')){d.querySelector('.close').onclick=()=>d.close();d.onclick=e=>{if(e.target===d)d.close()}}
addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))leave()})

/* ---------- 指 ---------- */
let press=null,lastP=null
function stroke(x,y){
 const p=world(x,y),q=lastP??p,n=Math.min(12,Math.ceil(Math.hypot(p[0]-q[0],p[1]-q[1])/.8));for(let i=1;i<=n;i++)rub(mix(q[0],p[0],i/n),mix(q[1],p[1],i/n),7);lastP=p
}
canvas.onpointerdown=e=>{if(press)return;canvas.setPointerCapture(e.pointerId);press={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};lastP=null;point=[e.clientX,e.clientY]}
canvas.onpointermove=e=>{
 if(e.pointerType!=='mouse'&&press?.id!==e.pointerId)return
 point=[e.clientX,e.clientY];if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>9)press.moved=true
 if(phase!=='quarry')return
 if(e.pointerType==='mouse'){hover=near(...world(e.clientX,e.clientY));canvas.style.cursor=hover<0?'':'pointer'}
 if(e.pointerType==='mouse'||press?.moved)stroke(e.clientX,e.clientY)
}
canvas.onpointerup=canvas.onpointercancel=e=>{
 if(press?.id!==e.pointerId)return
 const p=press;press=null;if(e.pointerType!=='mouse')lastP=null
 if(p.moved||e.type!=='pointerup')return
 if(phase==='shadow')begin();else if(phase==='quarry'){const w=world(e.clientX,e.clientY),i=near(...w);if(i>=0)enter(i);else rub(...w,26)}
}
canvas.onpointerleave=()=>{if(!press){hover=-1;lastP=null}}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.addEventListener('touchstart',e=>{if(e.cancelable)e.preventDefault()},{passive:false})

/* ---------- 時計 ---------- */
let handle=0,last=0,slow=0
function loop(now){
 const gap=now-last;last=now;if(gap>26&&gap<200)slow++;else slow=Math.max(0,slow-1)
 if(slow>40&&ratio>.8){ratio=Math.max(.8,Math.min(ratio,devicePixelRatio||1)-.3);slow=-60;layout()}
 tags.forEach((b,i)=>b.classList.toggle('hot',hover===i));advance(Math.min(.05,gap/1000||0));render()
 if(phase!=='inside')handle=requestAnimationFrame(loop)
}
const play=()=>{cancelAnimationFrame(handle);if(!document.hidden){last=performance.now();handle=requestAnimationFrame(loop)}}
document.addEventListener('visibilitychange',()=>{if(phase!=='inside')play()})
addEventListener('resize',()=>{layout();if(phase==='inside')render()})
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(handle)});canvas.addEventListener('webglcontextrestored',()=>location.reload())
layout();lamp=[homes[0][0],homes[0][1]-R*1.28];carve();document.fonts?.load('182px "Dela Gothic One"','結晶の採石場').then(carve,()=>{})
if(location.hash==='#quarry'){dawn=goal=1;phase='quarry'}
signs()
// 点検用: 時計を外から進める
globalThis.Pit={freeze(){cancelAnimationFrame(handle)},play,begin,dusk,enter,leave,stroke,run(sec,fps=30){for(let i=0;i<Math.round(sec*fps);i++)advance(1/fps);render();gl.finish()},
 set dawn(v){dawn=v;advance(0);render()},get state(){return {phase,lamp:[...lamp],home:homes[0],point,dawn,paper,ready,scale,unit,toMix,hover,size:[canvas.width,canvas.height]}},screen:i=>[W/2+(homes[i][0]-cam[0])*unit*scale,H/2-(homes[i][1]-cam[1])*unit*scale]}
play()
}
