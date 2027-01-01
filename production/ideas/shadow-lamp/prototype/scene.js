// 暗い部屋に灯りが一つ。原形 (玉と針金) を通った光が、奥の壁に影を落とす。
// 座標: 壁が z=0、手前が z>0。長さの単位は壁の上の図の底辺の約3分の1。
// 描く順: 影の型 (mask) → 壁と床 → 床に映る原形 → 原形 → 光の筋・灯り・塵
{
const M=Model,canvas=document.querySelector('#room'),$=s=>document.querySelector(s)
const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'})
const calm=matchMedia('(prefers-reduced-motion: reduce)')
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,S=t=>(t=clamp(t),t*t*(3-2*t))
if(!gl){document.body.classList.add('nogl');throw Error('WebGL2 is unavailable')}

/* ---------- shaders ---------- */
const capsuleVS=`#version 300 es
layout(location=0) in vec2 q;
layout(location=1) in vec4 ends;layout(location=2) in vec4 size;
layout(location=3) in vec4 ca;layout(location=4) in vec4 cb;
uniform vec4 view; // center xy, scale xy
out vec2 p;flat out vec4 e,s,A,B;
void main(){
 vec2 a=ends.xy,b=ends.zw,d=b-a;float l=length(d);
 vec2 u=l>1e-5?d/l:vec2(1,0),n=vec2(-u.y,u.x);
 float r=max(size.x+size.z,size.y+size.w)+.012;
 p=mix(a-u*r,b+u*r,q.x)+n*r*(q.y*2.-1.);
 e=ends;s=size;A=ca;B=cb;
 gl_Position=vec4((p-view.xy)*view.zw,0,1);
}`
const head=`#version 300 es
precision highp float;
in vec2 p;flat in vec4 e,s,A,B;out vec4 o;uniform float px;
float along(){vec2 d=e.zw-e.xy;return clamp(dot(p-e.xy,d)/max(dot(d,d),1e-9),0.,1.);}
float away(float t){return length(p-mix(e.xy,e.zw,t));}
float cdf(float x){x=clamp(x,-1.,1.);return .5+x*(.9375-x*x*(.625-.1875*x*x));}
float cover(float d,float w,float r){r=max(r,px);return cdf((d+w)/r)-cdf((d-w)/r);}
`
// 影: 太さ w の棒を、灯りの大きさ r でぼかした覆い具合。重なりは MIN で一つにする。
const maskFS=head+`void main(){float t=along(),c=cover(away(t),mix(s.x,s.y,t),mix(s.z,s.w,t));
 o=vec4(1.-c*A.rg,1,1);}`
const wireFS=head+`void main(){float t=along();vec4 c=mix(A,B,t);o=vec4(c.rgb,1)*c.a*cover(away(t),mix(s.x,s.y,t),0.);}`
const glowFS=head+`void main(){float t=along(),w=mix(s.x,s.y,t),d=away(t)/w;vec4 c=mix(A,B,t);
 o=vec4(c.rgb*c.a*(pow(max(1.-d*d,0.),4.)),0);}`
// 玉: B.xyz は玉から灯りへの向き、B.w=1 なら赤いガラス
const beadFS=head+`void main(){
 vec2 d=(p-e.xy)/s.x;float r=length(d),a=cover(r*s.x,s.x,0.);if(a<.004)discard;
 vec3 n=vec3(d,sqrt(max(0.,1.-r*r))),l=B.xyz;
 float k=dot(n,l),f=pow(1.-n.z,3.);
 vec3 h=normalize(l+vec3(0,0,1));
 vec3 c=A.rgb*(pow(max(k*.86+.14,0.),1.5)*.62+pow(max(dot(n,h),0.),60.)*1.5+.5*f*max(k,0.));
 c+=vec3(.20,.10,.075)*f*A.a; // 壁からの照り返し
 if(B.w>.5){
  float g=pow(max(dot(n,-l)*.5+.5,0.),2.5);
  c=vec3(1.,.13,.035)*(.20+1.15*g)*length(A.rgb)+vec3(1,.75,.5)*pow(max(dot(n,h),0.),90.)*1.6*A.r;
 }
 o=vec4(c,1)*a;
}`
const fullVS=`#version 300 es
layout(location=0) in vec2 q;out vec2 uv;void main(){uv=q;gl_Position=vec4(q*2.-1.,0,1);}`
const wallFS=`#version 300 es
precision highp float;
in vec2 uv;out vec4 o;
uniform sampler2D mask;uniform vec4 view;uniform vec3 lamp,aim,cam;uniform float power,floorY,time,px;uniform vec2 cone;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float plaster(vec2 p){return noise(p*2.3)*.5+noise(p*vec2(7.1,6.3)+3.7)*.3+noise(p*vec2(31.,23.)+1.3)*.13+noise(p*71.)*.07;}
vec2 toUV(vec2 w){return (w-view.xy)*view.zw*.5+.5;}
vec3 warm(float e){return vec3(1.,.50,.185)*e+vec3(.02,.20,.20)*e*e;}
float beam(vec2 w){
 vec3 d=vec3(w,0)-lamp;float r=length(d);
 float a=acos(clamp(dot(d/r,normalize(aim-lamp)),-1.,1.));
 float soft=1.-smoothstep(cone.x,cone.y,a);
 float fall=length(aim-lamp)*2.1/r;
 return soft*soft*fall*fall*(1.-.25*smoothstep(0.,cone.x,a));
}
vec3 wall(vec2 w,vec2 m,float fine){
 float e=beam(w)*power;
 vec2 l=normalize(lamp.xy-w);
 float h=plaster(w),b=fine>.5?(plaster(w+l*.012)-h)*3.2:0.;
 e*=.90+.20*h-b;
 vec3 light=warm(e*.74);
 // 影の中にも、部屋を回った弱い光が残る
 vec3 dark=light*vec3(.050,.034,.085)+vec3(.0042,.0036,.0105)*(.6+h);
 vec3 c=mix(dark,light,m.x);
 c=mix(c,light*vec3(.93,.085,.03)+vec3(.05,.004,.001)*e,1.-m.y);
 return c;
}
void main(){
 vec2 w=view.xy+(uv*2.-1.)/view.zw;
 vec3 c;
 if(w.y>floorY){
  c=wall(w,texture(mask,uv).rg,1.);
  c*=mix(.55,1.,smoothstep(0.,.22,w.y-floorY)); // 壁と床の入隅
 }else{
  // 磨いた暗い床。壁の鏡像を、手前ほどぼかして映す
  float k=(floorY-cam.y)/(w.y-cam.y),z=cam.z*(1.-k),drop=floorY-w.y;
  float j=hash(gl_FragCoord.xy)*6.283,blur=.008+.16*drop;
  vec2 m=vec2(w.x,2.*floorY-w.y);c=vec3(0);
  for(int i=0;i<6;i++){
   float a=j+float(i)*2.4,r=blur*sqrt((float(i)+.5)/6.);
   vec2 q=m+vec2(cos(a)*r*.7,sin(a)*r*2.2);
   c+=wall(q,texture(mask,clamp(toUV(q),0.,1.)).rg,0.);
  }
  c*=vec3(.25,.215,.23)/6.*exp(-drop*.75)*mix(.35,1.,smoothstep(0.,.05,drop));
  // 灯りが床をかすめる光
  vec3 f=vec3(cam.x+(w.x-cam.x)*k,floorY,z),d=f-lamp;float r2=dot(d,d);
  c+=vec3(1.,.55,.27)*power*.010*max(lamp.y-floorY,0.)/pow(r2+.15,1.5)*(.7+.6*noise(f.xz*vec2(5.,19.)));
  c+=vec3(.0020,.0018,.0050);
 }
 // 部屋の空気にうっすら残る光
 vec2 lp=cam.xy+(lamp.xy-cam.xy)*cam.z/(cam.z-lamp.z);
 vec2 ap=cam.xy+(aim.xy-cam.xy)*cam.z/(cam.z-aim.z),ax=normalize(ap-lp),d=w-lp;
 float x=dot(d,ax),y=abs(dot(d,vec2(-ax.y,ax.x)));
 if(x>0.&&w.y>floorY)c+=vec3(.9,.5,.26)*power*.020*smoothstep(.52,.05,y/(x+.05))*exp(-x*.35);
 o=vec4(c,1);
}`
const toneFS=`#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D src;uniform float time;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
 vec3 c=texture(src,uv).rgb;
 c=1.-exp(-c*1.55);c=pow(c,vec3(.4545));
 c=mix(c,c*c*(3.-2.*c),.32);
 vec2 v=uv-.5;c*=1.-.42*dot(v,v);
 c+=(hash(gl_FragCoord.xy+fract(time)*61.)-.5)*.018;
 o=vec4(c,1);
}`
function program(vs,fs){
 const p=gl.createProgram()
 for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s)
 }
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
 const at={};return {use(set){gl.useProgram(p);for(const k in set){const v=set[k],l=at[k]??=gl.getUniformLocation(p,k)
  if(v.length)gl['uniform'+v.length+'fv'](l,v);else if(k==='mask'||k==='src')gl.uniform1i(l,v);else gl.uniform1f(l,v)}}}
}
const P={mask:program(capsuleVS,maskFS),wire:program(capsuleVS,wireFS),glow:program(capsuleVS,glowFS),bead:program(capsuleVS,beadFS),wall:program(fullVS,wallFS),tone:program(fullVS,toneFS)}

/* ---------- instanced capsules ---------- */
const quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW)
function batch(max){
 const data=new Float32Array(max*16),vao=gl.createVertexArray(),buf=gl.createBuffer();let n=0
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW)
 for(let i=0;i<4;i++){gl.enableVertexAttribArray(i+1);gl.vertexAttribPointer(i+1,4,gl.FLOAT,false,64,i*16);gl.vertexAttribDivisor(i+1,1)}
 return {clear(){n=0},
  add(ax,ay,bx,by,wa,wb,sa,sb,c,d=c){if(n<max){data.set([ax,ay,bx,by,wa,wb,sa,sb,...c,...d],n*16);n++}},
  draw(){if(!n)return;gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,n*16);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n)}}
}
const B={mask:batch(320),wire:batch(200),bead:batch(100),mirror:batch(200),glow:batch(420)}
const fullVAO=gl.createVertexArray();gl.bindVertexArray(fullVAO);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)
const full=()=>{gl.bindVertexArray(fullVAO);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
function target(format,type){
 const tex=gl.createTexture(),fb=gl.createFramebuffer()
 return {tex,fb,size(w,h){
  gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,format,w,h,0,gl.RGBA,type,null)
  for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR)
  for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0)
  return gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE}}
}
const maskT=target(gl.RGBA8,gl.UNSIGNED_BYTE),hdr=!!gl.getExtension('EXT_color_buffer_float')&&!!gl.getExtension('OES_texture_float_linear')||!!gl.getExtension('EXT_color_buffer_half_float')
const room=target(hdr?gl.RGBA16F:gl.RGBA8,hdr?gl.HALF_FLOAT:gl.UNSIGNED_BYTE)

/* ---------- room layout ---------- */
const D=14
let W,H,ratio=2,stage,T,unit
function layout(){
 W=innerWidth;H=innerHeight
 const wide=W>H*1.05
 stage=wide?{center:[1.28,-.02],R:1.55,home:[-3.2,-1.0,3.6],start:[.75,1.0],floor:-2.06,view:[0,0],fit:Math.min(H/5.7,W/8.7),tower:[3.42,.05],cone:[.17,.56]}
  :{center:[0,.95],R:1.42,home:[-1.02,-2.2,3.4],start:[.95,.5],floor:-2.92,view:[0,-.1],fit:Math.min(H/8.05,W/3.55),tower:[.98,.05],cone:[.20,.60]}
 stage.wide=wide
 unit=stage.fit
 T=M.figure.map(([x,y])=>[stage.center[0]+stage.R*x,stage.center[1]+stage.R*y])
 const d=Math.min(devicePixelRatio||1,ratio,Math.sqrt(2.4e6/(W*H)))
 canvas.width=Math.round(W*d);canvas.height=Math.round(H*d)
 maskT.size(canvas.width,canvas.height);room.size(canvas.width,canvas.height)
 document.body.classList.toggle('tall',!wide)
}

/* ---------- state ---------- */
const offset=[0,0],want=[0,0],speed=[0,0] // 灯りの、結ぶ位置からのずれ
let t=0,born=0,last=0,found=false,locked=false,lockTime=-99,lit=0,touched=false,tries=0,sway=0
let at=0,to=0,leg=0,path=[],rest=0,corner=0,held=false,redness=0
const cornerState=p=>M.index([p,p,p,p])
function setLock(on){
 if(on===locked)return
 locked=on
 if(on){lockTime=t;if(!found){found=true;rest=1.9}}
 document.body.classList.toggle('found',found)
}
function steerBead(dt){
 if(!found||!locked&&leg===0)return
 redness=Math.min(1,redness+dt/1.2)
 if(rest>0){rest-=dt;return}
 if(at===to){
  if(!path.length){
   if(held){held=false;rest=5;return}
   corner=(corner+1)%3;path=M.route(at,cornerState(corner)).slice(1)
   if(!path.length)return
  }
  to=path.shift();leg=0
 }
 leg+=dt/(calm.matches?.001:held?.34:.62)
 if(leg>=1){at=to;leg=0;rest=path.length?(calm.matches?.6:.05):1.5}
}
function goTo(n){
 const from=leg>0?to:at
 path=M.route(from,n).slice(1);held=true;rest=0
 if(leg===0)to=at
}

/* ---------- drawing ---------- */
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],norm=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)}
const mix3=(a,b,k)=>[mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k)]
let eye,lamp,points,shadows
const see=p=>{const k=D/(D-p[2]);return [eye[0]+(p[0]-eye[0])*k,eye[1]+(p[1]-eye[1])*k,k]}
const flip=p=>[p[0],2*stage.floor-p[1],p[2]]
const LAMP=.021 // 灯りの半径。影のふちのやわらかさを決める
const soft=P=>LAMP*P[2]/(lamp[2]-P[2])
const beadR=.0215
function shine(p){const d=sub(p,lamp);return lit*5.2/(d[0]**2+d[1]**2+d[2]**2+.4)}
function wire(a,b,r,tint,mirror=1,cast=1,red=0){
 const [x,y,k]=see(a),[X,Y,K]=see(b),i=shine(a),j=shine(b)
 if(mirror>0)B.wire.add(x,y,X,Y,r*k,r*K,0,0,[...tint.map(v=>v*i),1],[...tint.map(v=>v*j),1])
 const c=see(flip(a)),d=see(flip(b))
 if(mirror>0)B.mirror.add(c[0],c[1],d[0],d[1],r*k*1.4,r*K*1.4,0,0,[...tint.map(v=>v*i),.16],[...tint.map(v=>v*j),.16])
 if(cast>0){const u=M.cast(lamp,a),v=M.cast(lamp,b),ka=lamp[2]/(lamp[2]-a[2]),kb=lamp[2]/(lamp[2]-b[2])
  B.mask.add(...u,...v,r*ka,r*kb,soft(a),soft(b),[cast,red,0,0])}
}
function build(){
 for(const b in B)B[b].clear()
 const u=M.depth(calm.matches?0:t);
 points=T.map((q,i)=>M.lift(stage.home,q,u[i]))
 shadows=points.map(p=>M.cast(lamp,p))
 // 針金と玉
 for(const e of M.edges)wire(points[e.a],points[e.b],.0048,[.30,.20,.13])
 const order=points.map((p,i)=>i).sort((a,b)=>points[a][2]-points[b][2])
 for(const i of order){
  const p=points[i],[x,y,k]=see(p),s=shine(p),l=norm(sub(lamp,p)),r=beadR*(.9+.25*(2.1/u[i]-.8))
  B.bead.add(x,y,x,y,r*k,r*k,0,0,[s,s*.72,s*.44,lit],[...l,0])
  const m=see(flip(p));B.mirror.add(m[0],m[1],m[0],m[1],r*k*1.5,r*k*1.5,0,0,[.5*s,.3*s,.18*s,.22])
  const c=shadows[i],g=lamp[2]/(lamp[2]-p[2]);B.mask.add(...c,...c,r*g,r*g,soft(p),soft(p),[1,0,0,0])
 }
 // 赤いガラス玉と、円盤の模型
 if(redness>0){
  const e=S(leg),p=mix3(points[at],points[to],e),[x,y,k]=see(p),s=shine(p),l=norm(sub(lamp,p)),r=.043*redness
  B.bead.add(x,y,x,y,r*k,r*k,0,0,[s*.9,s*.5,s*.3,lit],[...l,1])
  B.glow.add(x,y,x,y,r*k*3.4,r*k*3.4,0,0,[1,.16,.05,.30*redness*lit])
  const m=see(flip(p));B.mirror.add(m[0],m[1],m[0],m[1],r*k*1.6,r*k*1.6,0,0,[.8*s,.08*s,.02*s,.3])
  const c=M.cast(lamp,p),g=lamp[2]/(lamp[2]-p[2])
  B.mask.add(...c,...c,r*g,r*g,soft(p)*1.2,soft(p)*1.2,[0,redness,0,0])
  let q=to;for(const n of path){const a=points[q],b=points[n];if(held)wire(a,b,.0085,[0,0,0],0,.001,.8);q=n}
  tower(e)
 }
 // 光の筋
 const since=t-lockTime,wave=locked&&since<3.4&&!calm.matches
 const near=locked?0:S(clamp(1-Math.hypot(...offset)/3))*.5+.5
 const beat=Math.max(0,1-since/3.4)
 const L=see(lamp)
 for(let i=0;i<81;i++){
  const a=see(points[i]),b=shadows[i]
  if(!locked&&touched)B.glow.add(a[0],a[1],b[0],b[1],.007,.007,0,0,[1,.6,.3,.085*near*lit],[1,.55,.28,.015*near*lit])
  if(wave){
   const k=clamp(since*1.15-.55*(shadows[i][1]-stage.center[1]+stage.R)/(3*stage.R))
   if(k<=0)continue
   const h=S(k),end=[mix(a[0],b[0],h),mix(a[1],b[1],h)]
   B.glow.add(L[0],L[1],a[0],a[1],.004,.007,0,0,[1,.72,.42,.05*beat*h],[1,.72,.42,.34*beat*h])
   B.glow.add(a[0],a[1],...end,.007,.009,0,0,[1,.66,.36,.34*beat],[1,.62,.34,.30*beat])
   if(k<1)B.glow.add(...end,...end,.05,.05,0,0,[1,.8,.55,.8*beat])
  }
 }
 // 灯り
 const f=lit*(calm.matches?1:1+.018*Math.sin(t*7.3)*Math.sin(t*2.9))
 B.glow.add(L[0],L[1],L[0],L[1],.85,.85,0,0,[1,.48,.2,.20*f])
 B.glow.add(L[0],L[1],L[0],L[1],.26,.26,0,0,[1,.62,.3,.75*f])
 B.glow.add(L[0],L[1],L[0],L[1],.066,.066,0,0,[1,.9,.7,7*f])
 const r=see(flip(lamp));B.glow.add(r[0],r[1]-.1,r[0],r[1]+.1,.16,.16,0,0,[1,.5,.22,.13*f])
 // 光の中だけに見える塵
 for(const m of motes){
  const s=(m[0]+t*.006*m[3])%1,w=.10+s*1.5
  const o=mix3(lamp,[stage.center[0],stage.center[1],0],s*.92+.04)
  const p=[o[0]+(m[1]-.5)*2*w+.05*Math.sin(t*.31+m[3]*40),o[1]+(m[2]-.5)*2*w+.06*Math.sin(t*.23+m[3]*70),o[2]]
  if(p[1]<stage.floor)continue
  const q=see(p),fade=Math.max(0,1-4*((m[1]-.5)**2+(m[2]-.5)**2))*Math.sin(Math.PI*s)
  B.glow.add(q[0],q[1],q[0],q[1],.007+.011*m[3],.007+.011*m[3],0,0,[1,.72,.45,.42*fade*lit*m[3]])
 }
}
const motes=Array.from({length:70},(_,i)=>[.618034,.754878,.569840,.381966].map(k=>(i*k+.17)%1))
function tower(e){
 const [tx,tz]=stage.tower,y0=stage.floor+.03,gap=.40,ink=[.62,.43,.28]
 const X=p=>tx+(p-1)*gap
 const a=redness
 wire([tx-gap*1.48,y0,tz],[tx+gap*1.48,y0,tz],.014*a,ink,1,0)
 for(let p=0;p<3;p++)wire([X(p),y0,tz],[X(p),y0+.46*a,tz],.0075*a,ink,1,0)
 const s=M.states[at],g=M.states[to],count=[0,0,0]
 for(let j=3;j>=0;j--){
  const p=s[j],level=count[p]++
  let x=X(p),y=y0+.049+level*.066,h=.055+j*.030,red=0
  if(g[j]!==p){
   const other=s.filter((v,i)=>i>j&&v===g[j]).length,y1=y0+.049+other*.066,top=y0+.62
   const rise=S(e/.32),move=S((e-.24)/.52),fall=S((e-.68)/.32)
   x=mix(x,X(g[j]),move);y=mix(mix(y,top,rise),y1,fall);red=1
  }
  wire([x-h,y,tz],[x+h,y,tz],.026*a,red?[1.9,.27,.09]:[1.15,.78,.48],1,red?.001:1,red)
 }
}
function render(){
 const sx=2*unit/W*zoom,sy=2*unit/H*zoom,view=[focus[0],focus[1],sx,sy],px=1.1*W/(canvas.width*unit*zoom)
 gl.viewport(0,0,canvas.width,canvas.height);gl.enable(gl.BLEND)
 gl.bindFramebuffer(gl.FRAMEBUFFER,maskT.fb);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT)
 gl.blendEquation(gl.MIN);P.mask.use({view,px});B.mask.draw()
 gl.blendEquation(gl.FUNC_ADD);gl.disable(gl.BLEND)
 gl.bindFramebuffer(gl.FRAMEBUFFER,room.fb);gl.bindTexture(gl.TEXTURE_2D,maskT.tex)
 P.wall.use({mask:0,view,lamp,aim:aimAt(),cam:[...eye,D],power:lit,floorY:stage.floor,time:t,px,cone:stage.cone});full()
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 const line=Math.round(((stage.floor-focus[1])*sy*.5+.5)*canvas.height)
 if(line>0){gl.enable(gl.SCISSOR_TEST);gl.scissor(0,0,canvas.width,line);P.wire.use({view,px:px*3});B.mirror.draw();gl.disable(gl.SCISSOR_TEST)}
 P.wire.use({view,px});B.wire.draw();P.bead.use({view,px});B.bead.draw()
 gl.blendFunc(gl.ONE,gl.ONE);P.glow.use({view,px});B.glow.draw()
 gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,room.tex);P.tone.use({src:0,time:calm.matches?0:t});full()
}
const aimAt=()=>M.lift(stage.home,stage.center,M.mean)
let zoom=1,focus=[0,0]
function step(now){
 const dt=Math.min(.05,(now-last)/1000||0);last=now;if(!frozen)t+=dt
 advance(frozen?0:dt);build();render()
}
function advance(dt){
 const age=t-born
 lit=calm.matches?1:S((age-.5)/2.2)
 if(!touched&&!calm.matches){sway+=dt;want[0]=stage.start[0]+.22*Math.sin(sway*.5);want[1]=stage.start[1]+.16*Math.sin(sway*.77)}
 // 結ぶ位置の近くでは、灯りがそっと吸い付く
 const r=Math.hypot(...want),pull=r<.34?(r/.34)**2:1
 for(let i=0;i<2;i++){
  const a=(want[i]*pull-offset[i])*90-speed[i]*19
  speed[i]+=a*dt;offset[i]+=speed[i]*dt
 }
 const gap=Math.hypot(...offset);if(gap<.05&&touched)setLock(true);if(gap>.3)setLock(false)
 lamp=[stage.home[0]+offset[0],stage.home[1]+offset[1],stage.home[2]]
 eye=[stage.view[0]+offset[0]*.06,stage.view[1]+offset[1]*.04]
 const a=calm.matches?1:S((age-1.1)/3.6),c=aimAt(),k=D/(D-c[2])
 zoom=mix(stage.wide?2.1:1.7,1,a)
 focus=[mix(eye[0]+(c[0]-eye[0])*k,stage.view[0],a),mix(eye[1]+(c[1]-eye[1])*k,stage.view[1],a)]
 steerBead(dt)
}

/* ---------- input ---------- */
const toWorld=(x,y)=>[focus[0]+(x-W/2)/unit/zoom,focus[1]-(y-H/2)/unit/zoom]
let grip=null
const limit=()=>{const [a,b]=stage.wide?[2.6,2.9]:[2.6,2.4];want[0]=clamp(want[0],-a*.5,a);want[1]=clamp(want[1],stage.floor+.25-stage.home[1],b)}
canvas.onpointerdown=e=>{
 if(grip)return
 canvas.setPointerCapture(e.pointerId);grip={id:e.pointerId,x:e.clientX,y:e.clientY,moved:0,t:performance.now()}
}
canvas.onpointermove=e=>{
 if(grip?.id!==e.pointerId)return
 const dx=e.clientX-grip.x,dy=e.clientY-grip.y
 if(!grip.moved&&Math.hypot(dx,dy)<6)return
 if(!grip.moved){grip.moved=1;begin()}
 const k=(D-stage.home[2])/D/unit/zoom
 want[0]+=dx*k;want[1]-=dy*k;limit();grip.x=e.clientX;grip.y=e.clientY
}
const release=e=>{
 if(grip?.id!==e.pointerId)return
 const g=grip;grip=null
 if(!g.moved){if(e.type==='pointerup')tap(...toWorld(e.clientX,e.clientY));return}
 settle()
}
canvas.onpointerup=canvas.onpointercancel=release
function begin(){if(!touched){touched=true;want[0]=offset[0];want[1]=offset[1];document.body.classList.add('touched')}}
function settle(){
 if(Math.hypot(...want)<.42){want[0]=want[1]=0;return}
 // 何度か探しても見つからないときは、離すたびに半分だけ寄る
 if(!found&&++tries>3){want[0]*=.5;want[1]*=.5}
}
function tap(x,y){
 if(!locked)return
 let best=.2,n=-1
 shadows.forEach((s,i)=>{const d=Math.hypot(s[0]-x,s[1]-y);if(d<best){best=d;n=i}})
 if(n>=0)goTo(n)
}
canvas.onkeydown=e=>{
 const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key]
 if(!d)return
 e.preventDefault();begin();const k=e.shiftKey?.3:.1
 const r=Math.hypot(...want);want[0]+=d[0]*k;want[1]+=d[1]*k;limit()
 const s=Math.hypot(...want);if(s<r&&s<.2)want[0]=want[1]=0
}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.addEventListener('touchstart',e=>{if(e.cancelable)e.preventDefault()},{passive:false})

/* ---------- loop ---------- */
let frozen=false,handle=0,slow=0
function loop(now){
 const gap=now-last
 if(gap>26&&gap<200)slow++;else slow=Math.max(0,slow-1)
 if(slow>45&&ratio>1){ratio=Math.max(1,ratio-.35);slow=-60;layout()}
 step(now);handle=requestAnimationFrame(loop)
}
const play=()=>{cancelAnimationFrame(handle);if(!document.hidden){last=performance.now();handle=requestAnimationFrame(loop)}}
document.addEventListener('visibilitychange',play)
addEventListener('resize',()=>{const was=stage.wide;layout();if(was!==stage.wide&&!touched){offset[0]=want[0]=stage.start[0];offset[1]=want[1]=stage.start[1]}})
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(handle)})
canvas.addEventListener('webglcontextrestored',()=>location.reload())
layout();offset[0]=want[0]=stage.start[0];offset[1]=want[1]=stage.start[1];last=performance.now()
// 点検用: 時計を外から進める
globalThis.Room={freeze(){cancelAnimationFrame(handle)},run(sec){const n=Math.round(sec*60);for(let i=0;i<n;i++){t+=1/60;advance(1/60)}build();render();gl.finish()},
 aim(x,y){begin();want[0]=x;want[1]=y},settle,get state(){return {t,offset:[...offset],locked,found,at,to,path:[...path],ratio,shadows:shadows.map(p=>[...p]),canvas:[canvas.width,canvas.height]}},
 screen(i){const s=shadows[i];return [W/2+(s[0]-focus[0])*unit*zoom,H/2-(s[1]-focus[1])*unit*zoom]}}
const info=$('#info'),sheet=$('#sheet')
info.onclick=()=>sheet.showModal()
$('#close').onclick=()=>sheet.close()
sheet.onclick=e=>{if(e.target===sheet)sheet.close()}
play()
}
