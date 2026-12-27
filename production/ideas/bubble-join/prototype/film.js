// 膜の描画。つなぎ目では、二つの泡の膜を同じ輪に集めて一枚に見せる。式は model.js の link と bend と同じ。
import { mesh, KINDS } from "./model.js";
const MAX = 14;
const COMMON = `
vec3 film(float nm,float c){float t=sqrt(1.-(1.-c*c)/1.77);vec3 k=6.28318*1.33*nm*t/vec3(640.,535.,445.);vec3 s=sin(k);return s*s;}
float box(vec2 p,vec2 c,vec2 h,float s){vec2 d=abs(p-c)-h;return (1.-smoothstep(-s,s,d.x))*(1.-smoothstep(-s,s,d.y));}
vec3 room(vec3 d){float up=.5+.5*d.z;vec3 c=mix(vec3(.05,.07,.09),vec3(.24,.30,.34),up*up);vec2 q=d.xz/max(.25,abs(d.y)+.25);
 c+=1.7*box(q,vec2(-.85,.75),vec2(.36,.46),.05)*vec3(1.,.97,.92)*step(d.y,.6);c+=.75*box(q,vec2(1.15,-.35),vec2(.16,.8),.06)*vec3(.8,.93,1.);c+=.5*box(q,vec2(.2,1.9),vec2(1.3,.2),.12);return c;}
vec3 skin(vec3 P,vec3 n,vec3 v,float now){if(dot(n,v)<0.)n=-n;float c=max(dot(n,v),.02);
 vec3 q=P.xzy*1.7+vec3(0.,0.,now*.12);q+=.55*sin(q.yzx*1.5+now*.21);q+=.35*sin(q.zxy*2.1-now*.17);
 vec3 t=film(330.+150.*sin(q.z*1.1+q.x*.7)+70.*sin(q.y*2.1),c);t=mix(vec3(dot(t,vec3(.33))),t,.80)*1.08+.05;
 vec3 r=reflect(-v,n);vec3 e=room(vec3(r.x,-r.z,r.y));vec3 o=t*(.05+.85*(.10+.9*pow(1.-c,3.2))+e*.34);return o+smoothstep(1.1,1.7,e.x)*.34*(t*.5+.5);}`;
const VS = `#version 300 es
precision highp float;layout(location=0) in vec3 p;layout(location=1) in vec3 n;
uniform mat4 M;uniform mat3 Q;uniform vec3 at;uniform float now;uniform float calm;uniform int count;uniform vec2 K;uniform vec3 jq[${MAX}];uniform vec3 jn[${MAX}];uniform vec4 ja[${MAX}];uniform vec2 jb[${MAX}];
out vec3 P;out vec3 N;out float C;out float F;float cut,fl;
vec3 bend(vec3 p0){vec3 o=p0;for(int i=0;i<count;i++){vec3 d=p0-jq[i];float a=dot(d,jn[i]);vec3 l=d-a*jn[i];float h=length(l);if(a<-K.y||h>K.x)continue;
  float I=ja[i].x,r=ja[i].y,z=ja[i].z,m=ja[i].w,e=jb[i].x,D=K.x-I,t=max(-.35,(h-I)/D),t2=t*t,t3=t2*t;
  float R=r*(1.-3.*t2+2.*t3)+m*D*(t-2.*t2+t3)+K.x*(3.*t2-2.*t3)+D*(t3-t2),A=a+e*(z-a)*(1.-t)*(1.-t);
  o=jq[i]+jn[i]*A+l*(R/max(h,1e-5));cut=max(cut,I-h);fl+=jb[i].y*exp(-max(0.,h-I)*9.);}
 return o;}
vec3 put(vec3 q){vec3 w=Q*bend(q)+at;return w+.02*(1.-calm)*vec3(sin(now*1.3+w.y*2.1+w.z),sin(now*1.1+w.z*1.9+w.x),sin(now*1.5+w.x*1.7+w.y));}
void main(){vec3 s=n+vec3(1e-5,2e-5,3e-5);vec3 t=normalize(cross(s,abs(s.x)<.8?vec3(1.,0.,0.):vec3(0.,1.,0.))),b=normalize(cross(s,t));float e=.004;
 vec3 x=put(p+t*e)-put(p-t*e),y=put(p+b*e)-put(p-b*e);cut=-1.;fl=0.;P=put(p);C=cut;F=fl;N=normalize(cross(x,y)+1e-12);gl_Position=M*vec4(P,1.);}`;
const FS = `#version 300 es
precision highp float;in vec3 P;in vec3 N;in float C;in float F;uniform vec3 eye;uniform float now;uniform float lift;out vec4 o;${COMMON}
void main(){if(C>0.)discard;vec3 v=normalize(eye-P),c=skin(P,normalize(N),v,now);c+=vec3(.9,1.,1.)*F*.55+c*lift*.45;c=1.-exp(-max(c,0.)*1.25);o=vec4(c,max(c.r,max(c.g,c.b)));}`;
// あいだにできる一枚の膜。真ん中から破れる
const WV = `#version 300 es
layout(location=0) in vec2 u;uniform mat4 M;uniform vec3 c;uniform vec3 x;uniform vec3 y;uniform float r;uniform float now;uniform float calm;out vec3 P;out vec2 U;
void main(){U=u;vec3 w=c+(x*u.x+y*u.y)*r;P=w+.02*(1.-calm)*vec3(sin(now*1.3+w.y*2.1+w.z),sin(now*1.1+w.z*1.9+w.x),sin(now*1.5+w.x*1.7+w.y));gl_Position=M*vec4(P,1.);}`;
const WF = `#version 300 es
precision highp float;in vec3 P;in vec2 U;uniform vec3 eye;uniform vec3 n;uniform float now;uniform float hole;uniform float glow;out vec4 o;${COMMON}
void main(){float r=length(U),a=atan(U.y,U.x),h=hole*(1.+.10*sin(a*5.+1.)+.06*sin(a*11.));if(r>1.||(hole>0.&&r<h))discard;
 vec3 c=skin(P,n,normalize(eye-P),now)*1.15;c+=vec3(.95,1.,1.)*(exp(-(1.-r)*26.)*(.35+glow)+(hole>0.?exp(-(r-h)*22.)*.9:0.));c=1.-exp(-max(c,0.)*1.25);o=vec4(c,max(c.r,max(c.g,c.b)));}`;
export function film(canvas) {
  const g = canvas.getContext("webgl2", { alpha: true, antialias: true, depth: false }); if (!g) return null;
  const prog = (a, b) => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, a], [g.FRAGMENT_SHADER, b]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(h)); g.attachShader(p, h); } g.linkProgram(p); const u = {}; for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i < n; i++) { const k = g.getActiveUniform(p, i).name; u[k.replace("[0]", "")] = g.getUniformLocation(p, k); } return { p, u }; };
  const put = (data, idx, sizes) => { const vao = g.createVertexArray(); g.bindVertexArray(vao); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, data, g.STATIC_DRAW); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, idx, g.STATIC_DRAW); let o = 0; const st = sizes.reduce((a, b) => a + b) * 4; sizes.forEach((s, i) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, s, g.FLOAT, false, st, o * 4); o += s; }); return { vao, n: idx.length }; };
  const skin = prog(VS, FS), wall = prog(WV, WF), shapes = Object.fromEntries(Object.keys(KINDS).map(k => { const m = mesh(k); return [k, put(m.data, m.idx, [3, 3])]; }));
  const dv = [], di = []; for (let i = 0; i <= 12; i++) for (let j = 0; j <= 64; j++) dv.push(i / 12 * Math.cos(j / 64 * Math.PI * 2), i / 12 * Math.sin(j / 64 * Math.PI * 2)); for (let i = 0; i < 12; i++) for (let j = 0; j < 64; j++) { const k = i * 65 + j; di.push(k, k + 1, k + 65, k + 1, k + 66, k + 65); } const disc = put(new Float32Array(dv), new Uint32Array(di), [2]);
  return s => {
    const r = Math.min(devicePixelRatio || 1, 2), W = Math.round(canvas.clientWidth * r), H = Math.round(canvas.clientHeight * r); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    g.viewport(0, 0, W, H); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND); g.blendFuncSeparate(g.ONE, g.ONE_MINUS_SRC_COLOR, g.ONE, g.ONE_MINUS_SRC_ALPHA);
    const both = u => { g.uniformMatrix4fv(u.M, false, s.M); g.uniform3fv(u.eye, s.eye); g.uniform1f(u.now, s.now); g.uniform1f(u.calm, s.calm); };
    g.useProgram(skin.p); both(skin.u);
    for (const b of s.bubbles) { const K = KINDS[b.kind], L = b.links; g.uniformMatrix3fv(skin.u.Q, false, b.Q); g.uniform3fv(skin.u.at, b.at); g.uniform1f(skin.u.lift, b.lift); g.uniform2f(skin.u.K, K.reach, K.deep); g.uniform1i(skin.u.count, L.length); if (L.length) { g.uniform3fv(skin.u.jq, L.flatMap(l => l.q)); g.uniform3fv(skin.u.jn, L.flatMap(l => l.n)); g.uniform4fv(skin.u.ja, L.flatMap(l => [l.inner, l.r, l.z, l.m])); g.uniform2fv(skin.u.jb, L.flatMap(l => [l.e, l.flash])); } const m = shapes[b.kind]; g.bindVertexArray(m.vao); g.drawElements(g.TRIANGLES, m.n, g.UNSIGNED_INT, 0); }
    if (s.walls.length) { g.useProgram(wall.p); both(wall.u); g.bindVertexArray(disc.vao); for (const w of s.walls) { for (const k of ["c", "x", "y", "n"]) g.uniform3fv(wall.u[k], w[k]); g.uniform1f(wall.u.r, w.r); g.uniform1f(wall.u.hole, w.hole); g.uniform1f(wall.u.glow, w.glow); g.drawElements(g.TRIANGLES, disc.n, g.UNSIGNED_INT, 0); } }
  };
}
