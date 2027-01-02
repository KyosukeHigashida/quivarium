// 常設展の壁。作品の影が並び、灯りが近づいた影だけが結ぶ。影を押すと、作品のページがそのまま開く。
// 並びと問いは permanent.html の一覧から読む。影を描けないときは、一覧のほうがそのまま画面に出る。
// 影の点は T + δ(1-u)。δ は「その作品がきれいに結ぶ灯りの位置」からのずれ、u は部品の奥行きで決まる倍率。
// 影を押すと u だけを大きくする。灯りが結ぶ位置にあるので、影は動かず、置物だけが壁から離れて手前に来る。
import {figures} from './figures.js'
import './surface.js'
const html=document.documentElement,$=s=>document.querySelector(s),canvas=$('#wall canvas')
const cards=[...document.querySelectorAll('.selection li a')].map(a=>({href:a.href,id:a.pathname.split('/').at(-2),title:a.querySelector('h2').textContent,ask:a.querySelector('p').textContent}))
const giveUp=()=>{html.classList.remove('wall');dispatchEvent(new Event('resize'))}
if(html.classList.contains('wall'))try{if(!cards.every(c=>figures[c.id]))throw Error('A permanent work has no shadow figure');start()}catch(error){giveUp();console.warn(error)}
function start(){
const gl=canvas.getContext('webgl2',{antialias:false,powerPreference:'high-performance'})
const calm=matchMedia('(prefers-reduced-motion: reduce)')
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,S=t=>(t=clamp(t),t*t*(3-2*t))
if(!gl)throw Error('WebGL2 is unavailable')

/* ---------- shaders ---------- */
const capsuleVS=`#version 300 es
layout(location=0) in vec2 q;
layout(location=1) in vec4 ends;layout(location=2) in vec4 size;
layout(location=3) in vec4 ca;layout(location=4) in vec4 cb;
uniform vec4 view;uniform float px;
out vec2 p;flat out vec4 e,s,A,B;
void main(){
 vec2 a=ends.xy,b=ends.zw,d=b-a;float l=length(d);
 vec2 u=l>1e-5?d/l:vec2(1,0),n=vec2(-u.y,u.x);
 float r=max(size.x+size.z,size.y+size.w)+px;
 p=mix(a-u*r,b+u*r,q.x)+n*r*(q.y*2.-1.);
 e=ends;s=size;A=ca;B=cb;
 gl_Position=vec4((p-view.xy)*view.zw,0,1);
}`
const plateVS=`#version 300 es
layout(location=0) in vec2 q;
layout(location=1) in vec4 ends;layout(location=2) in vec4 size;
layout(location=3) in vec4 ca;layout(location=4) in vec4 cb;
uniform vec4 view;uniform float px;
out vec2 p;flat out vec4 e,s,A,B;
void main(){
 vec2 lo=min(min(ends.xy,ends.zw),min(size.xy,size.zw)),hi=max(max(ends.xy,ends.zw),max(size.xy,size.zw));
 float r=cb.x+px;p=mix(lo-r,hi+r,q);e=ends;s=size;A=ca;B=cb;
 gl_Position=vec4((p-view.xy)*view.zw,0,1);
}`
const head=`#version 300 es
precision highp float;
in vec2 p;flat in vec4 e,s,A,B;out vec4 o;uniform float px;
float cdf(float x){x=clamp(x,-1.,1.);return .5+x*(.9375-x*x*(.625-.1875*x*x));}
float along(){vec2 d=e.zw-e.xy;return clamp(dot(p-e.xy,d)/max(dot(d,d),1e-9),0.,1.);}
float away(float t){return length(p-mix(e.xy,e.zw,t));}
float cover(float d,float w,float r){r=max(r,px);return cdf((d+w)/r)-cdf((d-w)/r);}
float edge(vec2 a,vec2 b,inout float m){vec2 d=b-a,v=p-a;m=min(m,length(v-d*clamp(dot(v,d)/max(dot(d,d),1e-9),0.,1.)));return d.x*v.y-d.y*v.x;}
float plate(float r){float m=1e3;
 float a=edge(e.xy,e.zw,m),b=edge(e.zw,s.xy,m),c=edge(s.xy,s.zw,m),d=edge(s.zw,e.xy,m);
 bool i=(a>0.&&b>0.&&c>0.&&d>0.)||(a<0.&&b<0.&&c<0.&&d<0.);
 return cdf((i?m:-m)/max(r,px));}
`
const maskFS=head+`void main(){float t=along(),c=cover(away(t),mix(s.x,s.y,t),mix(s.z,s.w,t));o=vec4(1.-c*A.rg,1,1);}`
const plateMaskFS=head+`void main(){o=vec4(1.-plate(B.x)*A.rg,1,1);}`
const wireFS=head+`void main(){float t=along();vec4 c=mix(A,B,t);o=vec4(c.rgb,1)*c.a*cover(away(t),mix(s.x,s.y,t),0.);}`
const plateFS=head+`void main(){o=vec4(A.rgb,1)*A.a*plate(0.);}`
const glowFS=head+`void main(){float t=along(),w=mix(s.x,s.y,t),d=away(t)/w;vec4 c=mix(A,B,t);o=vec4(c.rgb*c.a*pow(max(1.-d*d,0.),4.),0);}`
const beadFS=head+`void main(){
 vec2 d=(p-e.xy)/s.x;float r=length(d),a=cover(r*s.x,s.x,0.);if(a<.004)discard;
 vec3 n=vec3(d,sqrt(max(0.,1.-r*r))),l=B.xyz;
 float k=dot(n,l),f=pow(1.-n.z,3.);vec3 h=normalize(l+vec3(0,0,1));
 vec3 c=A.rgb*(pow(max(k*.86+.14,0.),1.5)*.62+pow(max(dot(n,h),0.),60.)*1.5+.5*f*max(k,0.))+vec3(.20,.10,.075)*f;
 if(B.w>.5)c=vec3(1.,.13,.035)*(.25+1.2*pow(max(dot(n,-l)*.5+.5,0.),2.5))*length(A.rgb)+vec3(1,.75,.5)*pow(max(dot(n,h),0.),90.)*1.6*A.r;
 o=vec4(c,1)*a*A.a;
}`
const textVS=`#version 300 es
layout(location=0) in vec2 q;uniform vec4 view,box,part;out vec2 uv;
void main(){uv=mix(part.xy,part.zw,vec2(q.x,1.-q.y));gl_Position=vec4((mix(box.xy,box.zw,q)-view.xy)*view.zw,0,1);}`
const textFS=`#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D src;uniform float ink;void main(){o=vec4(1.-texture(src,uv).a*ink,1,1,1);}`
const fullVS=`#version 300 es
layout(location=0) in vec2 q;out vec2 uv;void main(){uv=q;gl_Position=vec4(q*2.-1.,0,1);}`
const wallFS=`#version 300 es
precision highp float;
in vec2 uv;out vec4 o;
uniform sampler2D mask;uniform vec4 view;uniform vec3 lamp,cam;uniform vec2 aim;uniform float power,floorY,px,open;uniform vec4 seam;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float plaster(vec2 p){return noise(p*2.3)*.5+noise(p*vec2(7.1,6.3)+3.7)*.3+noise(p*vec2(31.,23.)+1.3)*.13+noise(p*71.)*.07;}
vec3 warm(float e){return vec3(1.,.50,.185)*e+vec3(.02,.20,.20)*e*e;}
float pool(vec2 w){
 float a=length((w-aim)*vec2(1.,.94))/mix(1.72,1.95,open),b=length(w-lamp.xy)/lamp.z;
 return .72*exp(-a*a*a*.95)+.26/pow(1.+b*b,2.2)+.046/(1.+b*b*.13);
}
vec3 wall(vec2 w,vec2 m,float fine){
 float e=pool(w)*power;
 vec2 l=normalize(lamp.xy-w+vec2(1e-4));
 float h=plaster(w),b=fine>.5?(plaster(w+l*.012)-h)*3.:0.;
 float g=1.;for(int i=0;i<4;i++){float x=abs(w.x-seam[i]);g*=1.-.75*smoothstep(.030,.012,x);} // 部屋の境の細い溝
 e*=(.90+.20*h-b)*g;
 vec3 light=warm(e*.80),dusk=vec3(.0062,.0056,.0150)*(.55+.9*h)*g*power;
 vec3 c=mix(light*vec3(.055,.036,.088)+dusk*.35,light+dusk,m.x);
 return mix(c,light*vec3(.93,.085,.03)+vec3(.05,.004,.001)*e+dusk*.4,1.-m.y);
}
void main(){
 vec2 w=view.xy+(uv*2.-1.)/view.zw;vec3 c;
 if(w.y>floorY)c=wall(w,texture(mask,uv).rg,1.)*mix(.5,1.,smoothstep(0.,.2,w.y-floorY));
 else{
  float drop=floorY-w.y,j=hash(gl_FragCoord.xy)*6.283,blur=.008+.15*drop;
  vec2 m=vec2(w.x,2.*floorY-w.y);c=vec3(0);
  for(int i=0;i<5;i++){float a=j+float(i)*2.4,r=blur*sqrt((float(i)+.5)/5.);vec2 q=m+vec2(cos(a)*r*.7,sin(a)*r*2.2);
   c+=wall(q,texture(mask,clamp((q-view.xy)*view.zw*.5+.5,0.,1.)).rg,0.);}
  c*=vec3(.27,.23,.25)/5.*exp(-drop*.7)*mix(.35,1.,smoothstep(0.,.05,drop));c+=vec3(.0020,.0018,.0050);
 }
 o=vec4(c,1);
}`
const toneFS=`#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D src,mask;uniform float time,page;uniform vec2 heart;uniform vec4 hole,wave;uniform sampler2D sand;uniform vec2 size;
// 波: wave = (壁が内側なら1 外側なら-1, 波長, 幅, 強さ)。後ろに引く波のほうが長い
float ring(float r){float a=r/(wave.z*(r<0.?1.35:.85));return exp(-a*a);}uniform float aspect;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
 vec2 P=vec2(0),dir=vec2(0),at=uv;float rho=0.,slope=0.,lift=0.;
 if(hole.w>0.){
  P=vec2(gl_FragCoord.x/hole.w,size.y-gl_FragCoord.y/hole.w);vec2 v=P-hole.xy;float d=length(v);dir=v/max(d,1.);rho=d-hole.z;
  slope=ring(rho)*sin(rho/wave.y*6.2832)*wave.w*min(1.,d/40.);lift=slope*wave.y*.115;at=uv-dir*lift*vec2(1,-1)/size;
 }
 vec3 c=texture(src,at).rgb;c=1.-exp(-c*1.55);c=pow(c,vec3(.4545));c=mix(c,c*c*(3.-2.*c),.32);
 vec2 v=uv-.5;c*=1.-.42*dot(v,v);
 if(page>0.){ // 灯りが強まり、壁がそのまま作品の紙になる。影は最後まで残る
  float r=length((uv-heart)*vec2(aspect,1.)),k=smoothstep(r*.55,r*.55+.35,page*1.25);
  vec3 paper=vec3(.973,.965,.941)*mix(.16,1.,texture(mask,uv).r);
  c=mix(c,paper,k);
 }
 c+=(hash(gl_FragCoord.xy+fract(time)*61.)-.5)*.018;o=vec4(c,1);
 if(hole.w>0.){ // 波の片側が壁、反対側が砂。砂は線ごと波にゆがみ、波から離れた所は透けて本物の入口が見える
  float side=smoothstep(.7,-.7,rho*wave.x),far=smoothstep(wave.z*2.3,wave.z*1.6,abs(rho));
  vec3 s=texture(sand,(P-dir*lift)/size).rgb*(1.+.05*slope);
  float q=rho/wave.y*2.-.5,n=round(q),line=(q-n)*wave.y*.5,k=ring(n*wave.y*.5+wave.y*.25)*wave.w;
  s=mix(s,vec3(.569,.518,.404),smoothstep(1.,.1,abs(line))*min(1.,k*1.5)*.66);s=mix(s,vec3(1.,.992,.949),smoothstep(1.2,.2,abs(line-1.4))*min(1.,k*1.5));
  c+=vec3(1.,.72,.42)*(smoothstep(1.6,.1,abs(line))*k*.34+max(slope,0.)*.10);
  o=mix(vec4(s*far,far),vec4(c,1),side);
 }
}`
const parallel=gl.getExtension('KHR_parallel_shader_compile') // 読み込みを待つ間、画面を止めない
function program(vs,fs){
 const p=gl.createProgram()
 for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s)
  gl.attachShader(p,s)}
 gl.linkProgram(p)
 const at={};return {get busy(){return !!parallel&&!gl.getProgramParameter(p,parallel.COMPLETION_STATUS_KHR)},
  check(){if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p)||gl.getAttachedShaders(p).map(s=>gl.getShaderInfoLog(s)).join(''))},
  use(set){gl.useProgram(p);for(const k in set){const v=set[k],l=at[k]??=gl.getUniformLocation(p,k)
  if(v.length)gl['uniform'+v.length+'fv'](l,v);else if(k==='mask'||k==='src'||k==='sand')gl.uniform1i(l,v);else gl.uniform1f(l,v)}}}
}
const P={mask:program(capsuleVS,maskFS),plateMask:program(plateVS,plateMaskFS),wire:program(capsuleVS,wireFS),plate:program(plateVS,plateFS),glow:program(capsuleVS,glowFS),bead:program(capsuleVS,beadFS),text:program(textVS,textFS),wall:program(fullVS,wallFS),tone:program(fullVS,toneFS)}
const hosted=(()=>{try{return window.frameElement?.dataset.water!==undefined}catch{return false}})()
if(!hosted)for(const k in P)P[k].check()

/* ---------- buffers ---------- */
const quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW)
function batch(max){
 const data=new Float32Array(max*16),vao=gl.createVertexArray(),buf=gl.createBuffer();let n=0
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW)
 for(let i=0;i<4;i++){gl.enableVertexAttribArray(i+1);gl.vertexAttribPointer(i+1,4,gl.FLOAT,false,64,i*16);gl.vertexAttribDivisor(i+1,1)}
 return {clear(){n=0},
  add(a,b,c,d,e,f,g,h,i,j,k,l,m,o,p,q){if(n>=max)return;const z=n++*16;
   data[z]=a;data[z+1]=b;data[z+2]=c;data[z+3]=d;data[z+4]=e;data[z+5]=f;data[z+6]=g;data[z+7]=h;data[z+8]=i;data[z+9]=j;data[z+10]=k;data[z+11]=l;data[z+12]=m;data[z+13]=o;data[z+14]=p;data[z+15]=q},
  draw(){if(!n)return;gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,n*16);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n)}}
}
const B={mask:batch(3600),plateMask:batch(420),wire:batch(620),plate:batch(140),bead:batch(140),glow:batch(520)}
const fullVAO=gl.createVertexArray();gl.bindVertexArray(fullVAO);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)
const full=()=>{gl.bindVertexArray(fullVAO);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
function smooth(){for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)}
function target(format,type){
 const tex=gl.createTexture(),fb=gl.createFramebuffer()
 return {tex,fb,size(w,h){gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,format,w,h,0,gl.RGBA,type,null);smooth()
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0)}}
}
const hdr=!!gl.getExtension('EXT_color_buffer_float')||!!gl.getExtension('EXT_color_buffer_half_float')
const maskT=target(gl.RGBA8,gl.UNSIGNED_BYTE),room=target(hdr?gl.RGBA16F:gl.RGBA8,hdr?gl.HALF_FLOAT:gl.UNSIGNED_BYTE)

/* ---------- the wall ---------- */
const ROOMS=[{name:'常設展',works:cards}]
const COL=3.15,ROW=3.34,GAP=1.05,TOP=ROW/2+.12,LOW=-ROW/2+.12,FLOOR=LOW-1.98,CEIL=TOP+1.42
const cells=[],seams=[];let edge=0
ROOMS.forEach((room,r)=>{
 const x0=edge,cols=Math.ceil((room.works.length+1)/2);edge+=cols*COL+GAP
 if(r)seams.push(x0-COL/2-GAP/2)
 room.x=x0
 room.works.forEach((w,i)=>{const low=i>=cols-1;cells.push({...w,room,x:x0+(low?i-cols+1:i+1)*COL+(low?.34:0),y:low?LOW:TOP,seed:cells.length*3.7+4})})
})
while(seams.length<4)seams.push(-99)
const WEST=-COL*.62,EAST=edge-GAP-COL*.25
const DROP=1.20,LZ=2.5 // 結ぶ灯りの位置は図の中心の DROP 下、壁から LZ
const D=14
const tall=()=>globalThis.bleed?.height??innerHeight // 操作ボタンの後ろまで含めた高さ
let dirty=false,W,H,ratio=2,unit,zoomIn,portrait
function layout(){
 W=innerWidth;H=tall();portrait=H>W
 edges();unit=Math.max((H-inset[0]-inset[1])/(portrait?8.45:7.62),portrait?0:82)
 zoomIn=Math.max(1.02,Math.min(W/3.12,H/3.75)/unit)
 const d=Math.min(devicePixelRatio||1,ratio,Math.sqrt(2.4e6/(W*H)))
 canvas.width=Math.round(W*d);canvas.height=Math.round(H*d)
 maskT.size(canvas.width,canvas.height);room.size(canvas.width,canvas.height);dirty=false;if(phase!=='hold'||lettered)letter()
}
let inset=[0,0]
function edges(){const s=getComputedStyle($('#hint'));inset=[parseFloat(s.getPropertyValue('scroll-margin-top'))||0,parseFloat(s.getPropertyValue('scroll-margin-bottom'))||0]}
function refresh(){const old=inset.join();edges();if(dirty||old!==inset.join()||W!==innerWidth||H!==tall())layout()}
// 壁の文字。影と同じ型に描くので、灯りが来たときに読める
const grain=gl.createTexture() // 入口の砂。波でゆがめて描く
function sand(paper,key){
 if(sandAt===key)return
 sandAt=key;gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,grain);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,paper);smooth();gl.activeTexture(gl.TEXTURE0)
}
const ink=gl.createTexture();let labels=[]
function letter(){
 const k=Math.min(220,unit*zoomIn*canvas.width/W),a=document.createElement('canvas'),g=a.getContext('2d')
 a.width=2048;a.height=Math.min(4096,Math.ceil(k*3.4+cells.length*k*.42+k*.4+40));labels=[]
 const font=n=>n+'px "Shippori Mincho Wall","Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif'
 g.textBaseline='middle';let x=4,y=4
 const size=.66
 for(const room of ROOMS){
  const n=[...room.name],w=k*size*1.2,h=k*size*1.22*n.length
  g.font='500 '+font(k*size);g.textAlign='center'
  n.forEach((c,i)=>g.fillText(c,x+w/2,y+k*size*1.22*(i+.5)))
  const W0=w/k,H0=h/k,cx=room.x-.05,cy=TOP+.02
  labels.push({box:[cx-W0/2,cy-H0/2,cx+W0/2,cy+H0/2],part:[x,y,x+w,y+h],ink:.9});x+=w+6
 }
 x=4;y+=k*size*1.22*3+10;const s=.198
 g.font='500 '+font(k*s);g.textAlign='left';try{g.letterSpacing=k*s*.08+'px'}catch{}
 for(const c of cells){
  const w=g.measureText(c.title).width+k*.06,h=k*s*1.6
  if(x+w>a.width){x=4;y+=h+4}
  g.fillText(c.title,x+k*.03,y+h/2);g.lineWidth=k*.005;g.strokeText(c.title,x+k*.03,y+h/2)
  const cy=c.y-DROP-.30;labels.push({box:[c.x-w/k/2,cy-h/k/2,c.x+w/k/2,cy+h/k/2],part:[x,y,x+w,y+h],ink:1,cell:c});x+=w+6
 }
 // 作品への問い。灯りが来たときだけ浮かぶ
 x=4;y+=k*s*1.6+6;const q=.137;g.font='400 '+font(k*q);try{g.letterSpacing=k*q*.02+'px'}catch{}
 for(const c of cells)if(c.ask){
  const w=g.measureText(c.ask).width+k*.06,h=k*q*1.6
  if(x+w>a.width){x=4;y+=h+4}
  g.fillText(c.ask,x+k*.03,y+h/2);g.lineWidth=k*.004;g.strokeText(c.ask,x+k*.03,y+h/2)
  const cy=c.y-DROP-.56;labels.push({box:[c.x-w/k/2,cy-h/k/2,c.x+w/k/2,cy+h/k/2],part:[x,y,x+w,y+h],ink:1,cell:c,ask:true});x+=w+6
 }
 for(const l of labels)l.part=l.part.map((v,i)=>v/(i%2?a.height:a.width))
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
 gl.bindTexture(gl.TEXTURE_2D,ink);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,a);smooth()
}

/* ---------- state ---------- */
// gaze: 見ている壁の場所。lamp はそこから決まる
const first=cells[0],gaze=[ROOMS[0].x,TOP-.1],lamp=[gaze[0],gaze[1]-1,LZ],speed=[0,0],aim=[gaze[0],gaze[1]]
let camX=0,camY=0,camGoal=0,t=0,born=0,last=0,lit=0,used=false
// 指で壁を送る (pan) か、灯りをつかんで運ぶ (grab)。free は、送った場所に画面をとどめている間
let mouse=null,pan=null,grab=null,free=false,settle=null,fling=[0,0],still=0,grip=0
// 入口に重ねた枠の中では、住所と履歴は親のもの。波紋がひらくまで待つ
const host=hosted?parent:window
if(hosted)html.classList.add('crossing')
let chosen=null,phase=host===window?'walk':'hold',turn=0,from=null,to=null,lettered=false,prepared=false,hole=null,half=false,sandAt=null,open=0,page=0,since=0,ready=false,frameEl=null
const near=(x,y)=>cells.reduce((a,c)=>{const d=Math.hypot(c.x-x,c.y-y);return d<a.d?{c,d}:a},{d:1e9})
const spanX=()=>{const h=W/unit/2;return WEST+h>EAST-h?[(WEST+EAST)/2,(WEST+EAST)/2]:[WEST+h,EAST-h]}
const spanY=()=>{const h=H/unit/2,head=portrait?.62:.34;const lo=FLOOR-.42+h-inset[1]/unit,hi=CEIL+head-h+inset[0]/unit;return lo>hi?[(lo+hi)/2,(lo+hi)/2]:[lo,hi]}
// 画面に収まっている作品のうち、いちばん近いもの
const visible=(x,y)=>{const h=W/unit/2-1,seen=cells.filter(c=>Math.abs(c.x-camX)<h),all=seen.length?seen:cells;return all.reduce((a,c)=>Math.hypot(c.x-x,c.y-y)<Math.hypot(a.x-x,a.y-y)?c:a)}
const keep=()=>{gaze[0]=clamp(gaze[0],WEST+.6,EAST-.6);gaze[1]=clamp(gaze[1],LOW-.7,TOP+.7)}

/* ---------- drawing ---------- */
const LAMP=.030
let eye=[0,0],focus=[0,0],zoom=1,objects=[]
const see=(x,y,z)=>{const k=D/(D-z);return [eye[0]+(x-eye[0])*k,eye[1]+(y-eye[1])*k,k]}
function paint(cell,k){
 // k=0: 置物は壁のすぐ前。k=1: 手前へ。影は T のまま
 const home=[cell.x,cell.y-DROP],far=Math.hypot(lamp[0]-home[0],lamp[1]-home[1]),hold=far>1.9?1.9/far:1
 const dx=(lamp[0]-home[0])*hold,dy=(lamp[1]-home[1])*hold,blur=.004+.050*S((far-.15)/3),lift=mix(1,7.2,k)
 const U=d=>1+(.135+.082*d)*lift,X=(x,u)=>cell.x+x*.98+dx*(1-u),Y=(y,u)=>cell.y+y*.98+dy*(1-u),soft=u=>LAMP*(u-1)*.55+blur
 const solid=k>.001?S(k*2.2):0
 const P3=(x,y,u)=>[lamp[0]+(cell.x+x*.98-lamp[0])/u,lamp[1]+(cell.y+y*.98-lamp[1])/u,LZ*(1-1/u)]
 const shine=p=>3.1/((p[0]-lamp[0])**2+(p[1]-lamp[1])**2+(p[2]-lamp[2])**2+.5)
 const dim=chosen&&cell!==chosen?1-S(open*1.6):1 // 選ばれなかった影は退く
 if(dim<=.01)return
 const pen={
  wire(x,y,d,x2,y2,d2,w,red){const u=U(d),v=U(d2)
   B.mask.add(X(x,u),Y(y,u),X(x2,v),Y(y2,v),w,w,soft(u),soft(v),red?0:dim,red?dim:0,0,0,0,0,0,0)
   if(solid){const a=P3(x,y,u),b=P3(x2,y2,v),p=see(...a),q=see(...b),i=shine(a)*(red?1.3:.5),j=shine(b)*(red?1.3:.5),g=red?.14:.66,h=red?.04:.43
    B.wire.add(p[0],p[1],q[0],q[1],w*.8*p[2]/u,w*.8*q[2]/v,0,0,i,i*g,i*h,solid,j,j*g,j*h,solid)}},
  bead(x,y,d,r,red){const u=U(d)
   B.mask.add(X(x,u),Y(y,u),X(x,u),Y(y,u),r,r,soft(u),soft(u),red?0:dim,red?dim:0,0,0,0,0,0,0)
   if(solid){const a=P3(x,y,u),p=see(...a),s=shine(a),l=[lamp[0]-a[0],lamp[1]-a[1],lamp[2]-a[2]],n=Math.hypot(...l)
    objects.push([a[2],p[0],p[1],p[0],p[1],r*p[2]/u,r*p[2]/u,0,0,s,s*.72,s*.44,solid,l[0]/n,l[1]/n,l[2]/n,red?1:0])
    if(red)B.glow.add(p[0],p[1],p[0],p[1],r*3.2,r*3.2,0,0,1,.16,.05,.3*solid,1,.16,.05,.3*solid)}},
  plate(q,d,a,red){const u=U(d),f=q.map(p=>[X(p[0],u),Y(p[1],u)])
   B.plateMask.add(f[0][0],f[0][1],f[1][0],f[1][1],f[2][0],f[2][1],f[3][0],f[3][1],red?0:a*dim,red?a*dim:0,0,0,soft(u),0,0,0)
   if(solid){const c=q.map(p=>P3(p[0],p[1],u)),f=c.map(p=>see(...p)),s=shine(c[0])*.34
    B.plate.add(f[0][0],f[0][1],f[1][0],f[1][1],f[2][0],f[2][1],f[3][0],f[3][1],s,s*(red?.16:.60),s*(red?.05:.36),solid*(red?.95:.25+.6*a),0,0,0,0)}},
 }
 figures[cell.id](calm.matches?cell.seed:cell.seed+t,pen)
 return {U,P3}
}
function build(){
 for(const b in B)B[b].clear();objects=[]
 const wide=W/unit/2/zoom+1.5
 for(const c of cells)if(Math.abs(c.x-focus[0])<wide)paint(c,chosen===c?open:0)
 objects.sort((a,b)=>a[0]-b[0]);for(const o of objects)B.bead.add(...o.slice(1))
 // 押した影へ、灯りから光が走る
 const L=see(...lamp)
 if(chosen&&phase!=='walk'&&!calm.matches){
  const rays=[],k=clamp((since-.75)/1.15),fade=phase==='leave'?0:1-S((since-1.5)/1.1)
  if(k>0&&fade>0){
   const take=(x,y,d)=>rays.push([x,y,d]);let n=0
   figures[chosen.id](calm.matches?chosen.seed:chosen.seed+t,{wire(x,y,d){if(n++%4===0)take(x,y,d)},bead:take,plate(q,d){take((q[0][0]+q[2][0])/2,(q[0][1]+q[2][1])/2,d)}})
   const every=Math.max(1,Math.floor(rays.length/90)),lift=mix(1,7.2,open)
   rays.forEach(([x,y,d],i)=>{if(i%every)return
    const u=1+(.135+.082*d)*lift,T=[chosen.x+x*.98,chosen.y+y*.98],a=see(mix(lamp[0],T[0],1/u),mix(lamp[1],T[1],1/u),LZ*(1-1/u)),e=S(clamp(k*1.7-.35*(y+1)))
    if(e<=0)return
    B.glow.add(L[0],L[1],a[0],a[1],.005,.008,0,0,1,.72,.42,.05*fade,1,.72,.42,.36*fade)
    B.glow.add(a[0],a[1],mix(a[0],T[0],e),mix(a[1],T[1],e),.008,.010,0,0,1,.66,.36,.34*fade,1,.62,.34,.32*fade)
    if(e<1)B.glow.add(mix(a[0],T[0],e),mix(a[1],T[1],e),mix(a[0],T[0],e),mix(a[1],T[1],e),.05,.05,0,0,1,.8,.55,.8*fade,1,.8,.55,.8*fade)})
  }
 }
 const f=lit*(calm.matches?1:1+.02*Math.sin(t*7.3)*Math.sin(t*2.9))*(1+1.5*page)
 const halo=(r,c,a)=>B.glow.add(L[0],L[1],L[0],L[1],r,r,0,0,...c,a*f,...c,a*f)
 halo(1.0+.3*grip,[1,.50,.2],.09+.05*grip);halo(.30+.16*grip,[1,.62,.3],.42+.14*grip);halo(.070,[1,.9,.7],6)
 if(!calm.matches)for(const m of motes){
  const x=lamp[0]+((m[0]+t*.004*(m[3]-.5)+9)%1-.5)*3.6,y=lamp[1]+((m[1]+t*.010*m[3])%1)*2.9-.5
  const a=Math.max(0,1-((x-aim[0])**2+(y-aim[1])**2)/3)*Math.sin(Math.PI*((m[1]+t*.010*m[3])%1))
  B.glow.add(x,y,x,y,.006+.010*m[3],.006+.010*m[3],0,0,1,.74,.46,.34*a*lit,1,.74,.46,.34*a*lit)
 }
}
const motes=Array.from({length:44},(_,i)=>[.618034,.754878,.569840,.381966].map(k=>(i*k+.17)%1))
function render(){
 // 波紋の間は、縁の動きを毎コマ、重い壁の絵は一コマおきに描く。見えている円の外は描かない
 const ring=hole,dpr=canvas.width/W;let clip=null
 if(ring&&ring[3][0]>0){const r=ring[2]+ring[3][2]*2.4,x=Math.max(0,Math.floor((ring[0]-r)*dpr)),y=Math.max(0,Math.floor((H-ring[1]-r)*dpr));clip=[x,y,Math.min(canvas.width,Math.ceil((ring[0]+r)*dpr))-x,Math.min(canvas.height,Math.ceil((H-ring[1]+r)*dpr))-y]}
 half=ring?!half:false
 if(!ring||half)scene(clip)
 const view=[focus[0],focus[1],2*unit/W*zoom,2*unit/H*zoom]
 gl.viewport(0,0,canvas.width,canvas.height);gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,null)
 if(ring){gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)}
 if(clip){gl.enable(gl.SCISSOR_TEST);gl.scissor(...clip)}
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,grain);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,maskT.tex);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,room.tex)
 P.tone.use({src:0,mask:1,time:calm.matches?0:t,page,sand:2,size:[W,H],hole:ring?[ring[0],ring[1],ring[2],dpr]:[0,0,0,0],wave:ring?ring[3]:[1,1,1,0],heart:[((lamp[0]-focus[0])*view[2]+1)/2,((lamp[1]-focus[1])*view[3]+1)/2],aspect:W/H});full()
 gl.disable(gl.SCISSOR_TEST)
}
function scene(clip){
 build()
 const view=[focus[0],focus[1],2*unit/W*zoom,2*unit/H*zoom],px=1.1*W/(canvas.width*unit*zoom)
 gl.viewport(0,0,canvas.width,canvas.height);gl.enable(gl.BLEND)
 gl.bindFramebuffer(gl.FRAMEBUFFER,maskT.fb);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT)
 gl.blendEquation(gl.MIN)
 P.mask.use({view,px});B.mask.draw();P.plateMask.use({view,px});B.plateMask.draw()
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,ink);gl.bindVertexArray(fullVAO)
 const reach=W/unit/2/zoom+1
 for(const l of labels)if(Math.abs((l.box[0]+l.box[2])/2-focus[0])<reach+1){
  P.text.use({src:0,view,box:l.box,part:l.part,ink:l.ink*(l.ask?S(1.5-Math.hypot(aim[0]-l.cell.x,aim[1]-l.cell.y)/1.1):1)*(chosen?(l.cell===chosen?1:1-S(open*1.6)):1)});gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
 gl.blendEquation(gl.FUNC_ADD);gl.disable(gl.BLEND)
 gl.bindFramebuffer(gl.FRAMEBUFFER,room.fb);gl.bindTexture(gl.TEXTURE_2D,maskT.tex)
 if(clip){gl.enable(gl.SCISSOR_TEST);gl.scissor(...clip)}
 P.wall.use({mask:0,view,lamp,aim,cam:[...eye,D],power:lit*(1+.35*open),floorY:FLOOR,px,open,seam:seams});full()
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 if(open>0){P.plate.use({view,px});B.plate.draw();P.wire.use({view,px});B.wire.draw();P.bead.use({view,px});B.bead.draw()}
 gl.blendFunc(gl.ONE,gl.ONE);P.glow.use({view,px});B.glow.draw()
 gl.disable(gl.SCISSOR_TEST)
}

/* ---------- motion ---------- */
function advance(dt){
 const age=t-born,quick=calm.matches
 lit=quick||turn?1:S((age-.35)/1.8)
 if(phase==='hold'||phase==='rise'||phase==='sink'){tide(dt);return}
 if(phase==='walk'){
  if(!used&&age>2.1&&!quick){gaze[0]=mix(ROOMS[0].x,first.x,S((age-2.1)/1.9));gaze[1]=mix(TOP-.1,first.y,S((age-2.1)/1.9))}
  if(!used&&quick){gaze[0]=first.x;gaze[1]=first.y}
  const [a,b]=spanX(),[c,d]=spanY()
  if(pan){if(mouse){gaze[0]=camX+(mouse.x-W/2)/unit;gaze[1]=camY-(mouse.y-H/2)/unit;keep()}}
  else if(grab){
   // 灯りは指の下にある。画面の端へ運ぶと、その先へ壁が送られる
   const go=(v,v0,size,lo,hi)=>{const e=(v/size-.5)*2;return (v-v0)*Math.sign(e)<24?0:Math.sign(e)*clamp((Math.abs(e)-lo)/(hi-lo))**2*5.2*dt}
   camX=clamp(camX+go(grab.x,grab.from[0],W,.76,1),a,b);camY=clamp(camY-go(grab.y,grab.from[1],H,.8,1),c,d)
   const p=under(grab.x+grab.dx,grab.y+grab.dy);gaze[0]=clamp(p[0],WEST+.3,EAST-.3);gaze[1]=clamp(p[1],FLOOR+.1,TOP+.9)+DROP
  }else if(mouse&&used&&mouse.inside){
   // 画面の端へ灯りを運ぶと、その先へ歩く
   const e=(mouse.x/W-.5)*2,k=Math.max(0,Math.abs(e)-.66)/.34
   camGoal=clamp(camGoal+Math.sign(e)*k*k*5.2*dt,a,b);free=false
   gaze[0]=camX+(mouse.x-W/2)/unit;gaze[1]=camY-(mouse.y-H/2)/unit;keep()
   camX+=(camGoal-camX)*(1-Math.exp(-dt*6));camY+=(clamp(gaze[1]*.9,c,d)-camY)*(1-Math.exp(-dt*3))
  }else if(free){
   // 送った勢いで流れ、端では戻る。止まると、灯りが見えている作品の前に落ち着く
   const ease=k=>1-Math.exp(-dt*k),x=camX,y=camY
   camX+=fling[0]*dt;camY+=fling[1]*dt
   if(camX!==clamp(camX,a,b)){fling[0]*=1-ease(18);camX+=(clamp(camX,a,b)-camX)*ease(10)}
   if(camY!==clamp(camY,c,d)){fling[1]*=1-ease(18);camY+=(clamp(camY,c,d)-camY)*ease(10)}
   fling=fling.map(v=>v*(1-ease(2.3)))
   if(!settle){gaze[0]+=camX-x;gaze[1]+=camY-y;keep()}
   if(Math.hypot(...fling)<.7&&(still+=dt)>.08){
    settle??=visible(...gaze);for(const i of [0,1])gaze[i]+=(settle[i?'y':'x']-gaze[i])*ease(5)
    const h=Math.max(0,W/unit/2-1.6),v=Math.max(0,H/unit/2-2)
    camX+=(clamp(clamp(camX,settle.x-h,settle.x+h),a,b)-camX)*ease(4);camY+=(clamp(clamp(camY,settle.y-.3-v,settle.y-.3+v),c,d)-camY)*ease(4)
   }
   camGoal=clamp(camX,a,b)
  }else{
   if(used){const n=near(...gaze),k=1-Math.exp(-dt*5);if((still+=dt)>.12){gaze[0]+=(n.c.x-gaze[0])*k;gaze[1]+=(n.c.y-gaze[1])*k}}
   keep();camGoal=clamp(gaze[0],a,b)
   camX+=(camGoal-camX)*(1-Math.exp(-dt*3.4));camY+=(clamp(gaze[1]*.9,c,d)-camY)*(1-Math.exp(-dt*3))
  }
 }else since+=dt
 // 影の近くでは、灯りが結ぶ位置へ吸い付く
 const n=chosen?{c:chosen,d:0}:near(...gaze),w=grab?0:S(1.5-n.d/.95)
 grip+=((grab?1:0)-grip)*(1-Math.exp(-dt*12))
 const goal=[mix(gaze[0],n.c.x,w),mix(gaze[1]-DROP,n.c.y-DROP,w)]
 if(grab)for(let i=0;i<2;i++){const d=(goal[i]-lamp[i])*(1-Math.exp(-dt*45));lamp[i]+=d;speed[i]=0;aim[i]+=(goal[i]+(i?DROP-.08:0)-aim[i])*(1-Math.exp(-dt*45))}
 else for(let i=0;i<2;i++){const a=(goal[i]-lamp[i])*95-speed[i]*19.5;speed[i]+=a*dt;lamp[i]+=speed[i]*dt;aim[i]+=(goal[i]+(i?DROP-.08:0)-aim[i])*(1-Math.exp(-dt*11))}
 if(phase==='enter'){
  open=quick?1:S((since-.1)/1.5)
  const start=quick?.1:2.0
  if(since>start&&(ready||since>start+9)||page>0)page=Math.min(1,page+dt/(quick?.3:.95))
  if(page>=.82&&!frameEl.classList.contains('on')){frameEl.classList.add('on');html.classList.add('inside');host.water?.tint('#f8f6f0');host.document.title=frameEl.contentDocument?.title||home;frameEl.focus({preventScroll:true})}
  if(page===1&&since>start+1.6)phase='inside'
 }
 if(phase==='leave'){
  page=Math.max(0,page-dt/(quick?.3:.7))
  if(page<.35)open=Math.max(0,open-dt/(quick?.2:1.05))
  if(open===0&&page===0){phase='walk';chosen=null;if(host.history.state?.work)route();html.classList.remove('entering');canvas.focus({preventScroll:true})}
 }
 eye=[camX,lamp[1]] // 目の高さを灯りにそろえ、灯りが図と題名のあいだに来るようにする
 const k=S(open);zoom=mix(1,zoomIn,k)
 focus=chosen?[mix(camX,chosen.x,k),mix(camY,chosen.y-.30,k)]:[camX,camY]
}
// 波紋がひらく間の灯り。ひらく点から題字の下へ移る。戻るときは、そのまま波にのまれる
const under=(x,y)=>[camX+(x-W/2)/unit*(1-LZ/D),camY-(y-H/2)/unit] // 画面のその場所に灯りが見える、灯りの位置
function tide(dt){
 turn+=dt;lit=1
 if(from){const k=S((turn-.1)/(phase==='rise'?1.7:1.5));for(let i=0;i<2;i++){lamp[i]=mix(from[i],to[i],k);aim[i]=lamp[i]+(i?mix(from[2],to[2],k):0)}}
 eye=[camX,lamp[1]];focus=[camX,camY];zoom=1
 if(phase==='rise'&&turn>2){phase='walk';born=t-2.1}
}
function rise(x,y){
 if(!html.classList.contains('wall'))return
 chosen=null;open=page=0;html.classList.remove('entering','inside')
 refresh()
 phase='rise';turn=.001;speed[0]=speed[1]=0;if(!used){gaze[0]=ROOMS[0].x;gaze[1]=TOP-.1;camX=camGoal=clamp(gaze[0],...spanX());camY=clamp(gaze[1]*.9,...spanY())}mouse=null;fling=[0,0]
 from=[...under(x,y),0];to=[gaze[0],gaze[1]-DROP,DROP-.08];if(used){const n=near(...gaze).c;to=[n.x,n.y-DROP,DROP-.08]}
 play()
}
function sink(){if(phase!=='walk'&&phase!=='rise')return;from=to=null;phase='sink';turn=.001;pan=grab=settle=press=null}
// 作品は本物のページを重ねて開く。住所も作品のものになり、ブラウザの「戻る」で壁に帰る
let pushed=false
const fixed=document.createElement('base');fixed.href=location.href.split('#')[0];document.head.prepend(fixed) // 住所が変わっても、このページの部品は元の場所から読む
const home=document.title
function enter(cell,push=true){
 if(phase!=='walk')return
 used=true;chosen=cell;gaze[0]=cell.x;gaze[1]=cell.y;fling=[0,0];pan=grab=settle=null;phase='enter';since=0;open=page=0;ready=false
 html.classList.add('entering','used')
 const f=document.createElement('iframe');frameEl=f;f.title=cell.title;f.allow='fullscreen; autoplay'
 f.onload=()=>{
  let n=0,d=null;try{d=f.contentDocument}catch{}
  d?.addEventListener('click',follow)
  const look=()=>{if(frameEl!==f)return
   const notice=d?.querySelector('#work-error')
   if(!d||d.querySelector('[data-example][data-ready="true"]')||notice&&!notice.hidden||n++>160)setTimeout(()=>ready=true,120);else setTimeout(look,60)}
  look()}
 f.src=cell.href;$('#stage').append(f)
 if(push){try{host.history.pushState({work:cell.id},'',cell.href);pushed=true}catch{pushed=false}}
}
// 作品の中のリンク。常設展へ戻るものは壁に帰り、ほかはページごと移る
function follow(e){
 const a=e.target.closest?.('a[href]');if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||a.target==='_blank')return
 const to=new URL(a.href),here=a.ownerDocument.location
 if(to.pathname===here.pathname&&to.search===here.search&&to.hash)return
 if(!/^https?:$/.test(to.protocol))return
 e.preventDefault()
 if(/\/permanent\.html$/.test(to.pathname)){back()}else host.location.assign(to)
}
// 続けて二度押されても、履歴は一つしか戻らない
function back(){if(pushed){pushed=false;host.history.back()}else leave()}
function leave(){
 if(phase!=='inside'&&phase!=='enter')return
 if(gl.isContextLost()){host.location.reload();return} // 端末が壁の絵を手放していたら、描き直す
 phase='leave';pushed=false;host.water?.tint();host.document.title=home;const f=frameEl;frameEl=null;f.classList.remove('on');html.classList.remove('inside')
 setTimeout(()=>f.remove(),450);play()
}
// 住所に合わせる: 作品か、壁か
function route(){
 const id=host.history.state?.work
 if(id&&!chosen){const c=cells.find(c=>c.id===id);if(c){pushed=true;enter(c,false)}}
 else if(!id&&chosen)leave()
 play()
}
host.addEventListener('popstate',route);if(host!==window)addEventListener('pagehide',()=>host.removeEventListener('popstate',route))

/* ---------- input ---------- */
const world=(x,y)=>[focus[0]+(x-W/2)/unit/zoom,focus[1]-(y-H/2)/unit/zoom]
const begin=()=>{if(!used){used=true;html.classList.add('used')}}
let press=null
const lampAt=()=>{const p=see(...lamp);return [W/2+(p[0]-focus[0])*unit,H/2-(p[1]-focus[1])*unit]}
// 明るい範囲は、どこに触れても灯りとしてつかめる。ただし横にすべらせ始めたら壁を送る。
// 少し押さえてからなら、横にも灯りを運べる
const POOL=1.75
const hold=()=>{clearTimeout(press?.timer);const [x,y]=lampAt();free=true;settle=null;still=0;grab={x:press.to[0],y:press.to[1],dx:x-press.to[0],dy:y-press.to[1],from:press.to}}
canvas.onpointerdown=e=>{
 if(phase!=='walk'||press)return
 begin();canvas.setPointerCapture(e.pointerId);press={id:e.pointerId,x:e.pageX,y:e.pageY,moved:false}
 fling=[0,0]
 if(e.pointerType!=='mouse'){
  mouse=null;const [x,y]=world(e.pageX,e.pageY);press.to=[e.pageX,e.pageY]
  press.light=Math.hypot(x-aim[0],y-clamp(y,lamp[1],aim[1]))<POOL;if(press.light)press.timer=setTimeout(()=>{if(press?.light&&!press.moved&&phase==='walk')hold()},260)
 }
}
canvas.onpointermove=e=>{
 if(phase!=='walk')return
 const x=e.pageX,y=e.pageY,held=press?.id===e.pointerId
 if(e.pointerType==='mouse'&&age()>1.2){begin();mouse={x,y,inside:true}}
 if(!held)return
 if(!press.moved){
  if(Math.hypot(x-press.x,y-press.y)<=9)return
  press.moved=true;if(grab){grab.x=x;grab.y=y;return}
  if(press.light&&Math.abs(y-press.y)>Math.abs(x-press.x)*.7){press.to=[x,y];hold();return}
  clearTimeout(press.timer);free=true;settle=null;still=0;pan={x,y,t:performance.now(),v:[0,0],at:[camX,camY]}
  return
 }
 if(grab){grab.x=x;grab.y=y;return}
 if(!pan)return
 // 壁は指についてくる。端より先は、ゴムのように重くなる
 const now=performance.now(),dt=Math.max(.008,(now-pan.t)/1000),move=[-(x-pan.x)/unit,(y-pan.y)/unit],k=Math.min(1,dt*22),old=[camX,camY]
 const put=(i,[lo,hi])=>{pan.at[i]+=move[i];pan.v[i]=mix(pan.v[i],move[i]/dt,k);const c=clamp(pan.at[i],lo,hi);return c+(pan.at[i]-c)*.3}
 camX=put(0,spanX());camY=put(1,spanY());camGoal=clamp(camX,...spanX())
 gaze[0]+=camX-old[0];gaze[1]+=camY-old[1];keep();pan.x=x;pan.y=y;pan.t=now
}
const age=()=>t-born
// 作品は click で開く。iOS は、指の操作と認めた瞬間 (click) から 10 秒を過ぎて足した履歴を「戻る」で飛ばし、
// 壁を越えて入口まで戻してしまう。pointerup は操作と認められないことがある
let chosenTap=0,tapped=null
function choose(c){clearTimeout(chosenTap);tapped=c;chosenTap=setTimeout(pick,400)}
function pick(){clearTimeout(chosenTap);const c=tapped;tapped=null;if(c)enter(c)}
canvas.onclick=pick
canvas.onpointerup=canvas.onpointercancel=e=>{
 if(press?.id!==e.pointerId)return
 const p=press;press=null;still=0;clearTimeout(p.timer)
 if(pan){fling=performance.now()-pan.t<90&&!calm.matches?pan.v.map(v=>clamp(v,-16,16)):[0,0];pan=null}
 if(grab){settle=visible(...gaze);still=1;grab=null}
 if(!p.moved&&e.type==='pointerup'&&phase==='walk'){
  const [x,y]=world(e.pageX,e.pageY),n=near(x,y+.12)
  if(Math.abs(n.c.x-x)<1.3&&Math.abs(n.c.y-.25-y)<1.5)choose(n.c);else if(e.pointerType!=='mouse'){free=true;settle=visible(x,y+.2)}
 }
}
document.addEventListener('pointerleave',()=>{if(mouse)mouse.inside=false})
canvas.onwheel=e=>{
 e.preventDefault();if(phase!=='walk')return
 begin();const k=e.deltaMode?16:1,d=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*k/unit*1.1
 if(mouse?.inside){const [a,b]=spanX();camGoal=clamp(camGoal+d,a,b)}else{free=true;settle=null;still=-.15;camX=clamp(camX+d,...spanX());gaze[0]+=d;keep()}
}
canvas.onkeydown=e=>{
 if(phase!=='walk')return
 if(e.key==='Enter'||e.key===' '){e.preventDefault();enter(near(...gaze).c);return}
 const v={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];if(!v)return
 e.preventDefault();begin();mouse=null
 const here=near(...gaze).c;let best=1e9,to=null
 for(const c of cells){const a=(c.x-here.x)*v[0]+(c.y-here.y)*v[1],b=Math.abs((c.x-here.x)*v[1])+Math.abs((c.y-here.y)*v[0]);if(a>.6&&a+b*2<best){best=a+b*2;to=c}}
 if(to)walkTo(to)
}
function walkTo(c){begin();mouse=pan=grab=settle=null;free=false;fling=[0,0];gaze[0]=c.x;gaze[1]=c.y}
addEventListener('keydown',e=>{if(e.key==='Escape'&&chosen)back()})
canvas.oncontextmenu=e=>e.preventDefault()

/* ---------- loop ---------- */
let handle=0,slow=0
function loop(now){
 const gap=now-last;last=now
 if(hole)slow=0;else if(gap>26&&gap<200)slow++;else slow=Math.max(0,slow-1)
 if(slow>45&&ratio>1){ratio=Math.max(1,ratio-.35);slow=-60;layout()}
 const dt=Math.min(.05,gap/1000||0);t+=dt;advance(dt);render()
 // 作品を見ている間は、部屋を描かない
 if(phase!=='inside')handle=requestAnimationFrame(loop)
}
const resting=()=>phase==='hold'||html.classList.contains('away')||host!==window&&host.water?.at==='entrance'&&!host.water.busy // 水面が閉じている間は描かない
const play=()=>{cancelAnimationFrame(handle);if(!document.hidden&&!resting()){last=performance.now();handle=requestAnimationFrame(loop)}}
document.addEventListener('visibilitychange',()=>{if(phase!=='inside')play()})
addEventListener('resize',()=>{if(resting()&&prepared){dirty=true;return}layout();if(phase==='inside')render()})
canvas.addEventListener('webglcontextlost',()=>{cancelAnimationFrame(handle);if(!chosen)giveUp()})
layout();camX=camGoal=clamp(gaze[0],...spanX());camY=clamp(gaze[1]*.9,...spanY())
// 波紋がひらく前に、形の計算の準備と最初の一枚を済ませておく
function prepare(){
 if(host===window){prepared=true;return}
 if(Object.values(P).some(p=>p.busy)){setTimeout(prepare,40);return}
 try{for(const k in P)P[k].check();lit=1;eye=[camX,lamp[1]];focus=[camX,camY];hole=[20,20,8,[1,80,50,0]];half=false;render();gl.flush();hole=null;prepared=true}catch(error){giveUp();console.warn(error)}
}
document.fonts.load('500 40px "Shippori Mincho Wall"',cells.map(c=>c.title+c.ask).join('')+'常設展').then(()=>{},()=>{}).finally(()=>{lettered=true;letter();prepare()})
// 試験用: 時計を外から進める
globalThis.permanentWall={freeze(){cancelAnimationFrame(handle);handle=0},play,rise,sink,sand,refresh,route,origin(){const b=$('a.wordmark').getBoundingClientRect();return [b.x+b.height/2,b.y+scrollY+b.height/2]},
 focus(){canvas.focus({preventScroll:true})},get prepared(){return prepared},hole(h){hole=h},walkTo:i=>walkTo(cells[i]),
 run(sec){for(let i=0;i<Math.round(sec*60);i++){t+=1/60;advance(1/60)}render();gl.finish()},
 get state(){return {phase,open,page,ready,near:near(...gaze).c.id,view:[camX,camY],lamp:lampAt(),pool:[W/2+(aim[0]-focus[0])*unit,H/2-(aim[1]-focus[1])*unit],scale:unit}},
 screen(i){const c=cells[i];return [W/2+(c.x-focus[0])*unit*zoom,H/2-(c.y-focus[1])*unit*zoom]}}
route()
}
