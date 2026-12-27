// 膜の描画。丸い位置と平らな位置のあいだを、辺が先、面の真ん中が後の順に動かす。
const MOVE = `
uniform mat4 M;uniform float now;uniform float since;uniform float way;uniform float calm;uniform vec2 sweep;uniform float ghost;
float pass(vec3 r,float inner){
 float d=.13*(1.-(r.x*sweep.x+r.z*sweep.y)/1.5)+.12*inner,x=max(0.,since-d);x=x*x/(x+.045);
 float snap=1.-exp(-15.*x)*cos(mix(21.,0.,calm)*x),soft=exp(-5.5*x)*cos(mix(12.,0.,calm)*x);
 return (way>0.?snap:soft)*(1.-ghost);}
vec3 sway(vec3 r,float w){float a=.02*(1.-calm)*clamp(1.-w,0.,1.);return a*vec3(sin(now*1.3+r.y*2.6+r.z),sin(now*1.1+r.z*2.4+r.x),sin(now*1.5+r.x*2.2+r.y));}
vec3 hum(vec3 r,float w){float x=max(0.,since-.3);return way>0.?(1.-calm)*.012*exp(-6.*x)*sin(70.*x)*r*sin(r.yzx*9.):vec3(0.);}`;
const VS = `#version 300 es
layout(location=0) in vec3 r;layout(location=1) in vec3 rn;layout(location=2) in vec3 f;layout(location=3) in vec3 fn;layout(location=4) in vec3 e;layout(location=5) in float id;
out vec3 P;out vec3 N;out vec3 B;out vec3 R;out float W;flat out float I;flat out vec3 FN;${MOVE}
void main(){float w=pass(r,min(e.x,min(e.y,e.z)));vec3 a=rn;if(dot(a,fn)<0.)a=-a;P=mix(r,f,w)+sway(r,w)+hum(r,w);N=mix(a,fn,w);B=e;R=r;W=w;I=id;FN=fn;gl_Position=M*vec4(P,1.);}`;
const FS = `#version 300 es
precision highp float;in vec3 P;in vec3 N;in vec3 B;in vec3 R;in float W;flat in float I;flat in vec3 FN;
uniform vec3 eye;uniform mat3 turn;uniform float now2;uniform vec3 glow;uniform float run;uniform float px;uniform float ghost2;uniform float solid;out vec4 o;
vec3 film(float nm,float c){float t=sqrt(1.-(1.-c*c)/1.77);vec3 k=6.28318*1.33*nm*t/vec3(640.,535.,445.);vec3 s=sin(k);return s*s;}
float box(vec2 p,vec2 c,vec2 h,float s){vec2 d=abs(p-c)-h;return (1.-smoothstep(-s,s,d.x))*(1.-smoothstep(-s,s,d.y));}
vec3 room(vec3 d){float up=.5+.5*d.z;vec3 c=mix(vec3(.05,.07,.09),vec3(.24,.30,.34),up*up);vec2 q=d.xz/max(.25,abs(d.y)+.25);
 c+=1.7*box(q,vec2(-.85,.75),vec2(.36,.46),.05)*vec3(1.,.97,.92)*step(d.y,.6);c+=.75*box(q,vec2(1.15,-.35),vec2(.16,.8),.06)*vec3(.8,.93,1.);c+=.5*box(q,vec2(.2,1.9),vec2(1.3,.2),.12);return c;}
void main(){
 vec3 v=normalize(eye-P),n=normalize(N);float w=clamp(W,0.,1.);if(dot(n,v)<0.)n=-n;float c=max(dot(n,v),.02);
 vec3 q=R*2.2+vec3(0.,0.,now2*.12);q+=.55*sin(q.yzx*1.7+now2*.21);q+=.35*sin(q.zxy*2.3-now2*.17);
 float round_=330.+150.*sin(q.z*1.1+q.x*.7)+70.*sin(q.y*2.1);
 float face=215.+430.*fract(I*.61803+.17)+18.*sin(now2*.25+I);
 vec3 fw=max(fwidth(B),1e-5);vec3 d3=B/fw;float d=max(0.,min(d3.x,min(d3.y,d3.z)))/px;
 vec3 nf=normalize(FN);float cf=abs(dot(nf,normalize(eye)));float cc=mix(c,cf,w*.85);
 float hem=exp(-d*.075);vec3 tint=film(mix(round_,face+95.*hem,smoothstep(.15,.95,w)),cc);tint=mix(vec3(dot(tint,vec3(.33))),tint,.80)*1.08+.05;
 float fr=.10+.9*pow(1.-c,3.2);float body=mix(.05+fr*.85,.17+.40*pow(1.-cf,1.6)+.22*hem,w);
 if(ghost2>0.){float g=ghost2*pow(1.-c,2.2)*.5;o=vec4(tint*g,g);return;}
 vec3 rd=turn*reflect(-v,n);vec3 col=tint*(body+room(rd)*mix(.34,.42,w));
 float hot=smoothstep(1.1,1.7,room(rd).x);col+=hot*mix(.34,.20,w)*(tint*.5+.5);
 float line=1.-smoothstep(.35,1.25,d),halo=exp(-d*.30);
 float at=dot(R,normalize(vec3(.5,.3,.8)));float streak=exp(-pow((at-run)*5.,2.));
 col+=vec3(.86,.97,1.)*(line*mix(.20,.66,w)+halo*mix(.02,.13,w)+(line+halo*.8)*(glow.y*.8+streak*.9));
 col+=tint*glow.z*.42;
 if(solid>0.){
  // 張ったときは、いちばん手前の面だけを、光の当たり方がわかるように塗る
  vec3 g=normalize(cross(dFdx(P),dFdy(P)));if(dot(g,v)<0.)g=-g;vec3 l=turn*g;float lit=.56+.20*l.z+.80*max(0.,dot(l,normalize(vec3(-.45,-.62,.72))));
  vec3 body=mix(vec3(.62,.74,.78),tint,.38)*lit+hot*.16;body=1.-exp(-body*1.5);
  body+=vec3(.95,1.,1.)*(line*.75+halo*.10)*(1.+glow.y+streak)+tint*glow.z*.35;
  float a=.90*smoothstep(.35,1.,w);o=vec4(min(body,1.)*a,a);return;}
 col*=mix(1.,.42,w);
 col=1.-exp(-max(col,0.)*1.25);o=vec4(col,max(col.r,max(col.g,col.b)));}`;
const PV = `#version 300 es
layout(location=0) in vec3 r;layout(location=1) in vec3 f;layout(location=2) in float born;uniform float size;out float A;${MOVE}
void main(){float w=pass(r,0.);vec3 p=mix(r,f,w)+sway(r,w)+hum(r,w);A=exp(-3.*max(0.,now-born));gl_Position=M*vec4(p,1.);gl_Position.z-=.012*gl_Position.w*clamp(w,0.,1.);gl_PointSize=size*(1.+1.6*A)*4./gl_Position.w;}`;
const PF = `#version 300 es
precision highp float;in float A;uniform float shine;out vec4 o;
void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q);float core=1.-smoothstep(.13,.2,r),g=exp(-r*r*14.)*.45,s=(exp(-abs(q.x)*26.-abs(q.y)*3.6)+exp(-abs(q.y)*26.-abs(q.x)*3.6))*(1.-smoothstep(.7,1.,r))*(.25+shine+A);vec3 c=vec3(1.,.98,.93)*(core+g+s);c=min(c,1.);o=vec4(c,max(c.r,max(c.g,c.b)));}`;
export function film(canvas) {
  const g = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true }); if (!g) return null;
  const prog = (a, b) => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, a], [g.FRAGMENT_SHADER, b]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(h)); g.attachShader(p, h); } g.linkProgram(p); const u = {}; for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i < n; i++) { const k = g.getActiveUniform(p, i).name; u[k] = g.getUniformLocation(p, k); } return { p, u }; };
  const skin = prog(VS, FS), dots = prog(PV, PF);
  const setup = (sizes, stride) => { const vao = g.createVertexArray(), b = g.createBuffer(), e = g.createBuffer(); g.bindVertexArray(vao); g.bindBuffer(g.ARRAY_BUFFER, b); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, e); let o = 0; sizes.forEach((s, i) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, s, g.FLOAT, false, stride * 4, o * 4); o += s; }); return { vao, b, e, n: 0 }; };
  const A = setup([3, 3, 3, 3, 3, 1], 16), D = setup([3, 3, 1], 7);
  return {
    load(mesh, pts) { g.bindVertexArray(A.vao); g.bindBuffer(g.ARRAY_BUFFER, A.b); g.bufferData(g.ARRAY_BUFFER, mesh.data, g.DYNAMIC_DRAW); g.bufferData(g.ELEMENT_ARRAY_BUFFER, mesh.idx, g.DYNAMIC_DRAW); A.n = mesh.idx.length; g.bindVertexArray(D.vao); g.bindBuffer(g.ARRAY_BUFFER, D.b); g.bufferData(g.ARRAY_BUFFER, new Float32Array(pts), g.DYNAMIC_DRAW); D.n = pts.length / 7; },
    draw(s) {
      const r = Math.min(devicePixelRatio || 1, 2), W = Math.round(canvas.clientWidth * r), H = Math.round(canvas.clientHeight * r); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      g.viewport(0, 0, W, H); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.disable(g.DEPTH_TEST); g.enable(g.BLEND); g.blendFuncSeparate(g.ONE, g.ONE_MINUS_SRC_COLOR, g.ONE, g.ONE_MINUS_SRC_ALPHA);
      const both = u => { g.uniformMatrix4fv(u.M, false, s.M); g.uniform1f(u.now, s.now); g.uniform1f(u.since, s.since); g.uniform1f(u.way, s.way); g.uniform1f(u.calm, s.calm); g.uniform2fv(u.sweep, s.sweep); };
      g.useProgram(skin.p); both(skin.u); g.uniform3fv(skin.u.eye, s.eye); g.uniformMatrix3fv(skin.u.turn, false, s.turn); g.uniform1f(skin.u.now2, s.calm ? 0 : s.now); g.uniform3fv(skin.u.glow, s.glow); g.uniform1f(skin.u.run, s.run); g.uniform1f(skin.u.px, r); g.bindVertexArray(A.vao);
      const pass = (solid, ghost) => { g.uniform1f(skin.u.solid, solid); g.uniform1f(skin.u.ghost, ghost ? 1 : 0); g.uniform1f(skin.u.ghost2, ghost); g.drawElements(g.TRIANGLES, A.n, g.UNSIGNED_INT, 0); };
      pass(0, 0);
      if (s.way > 0 || s.since < .8) {
        g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.depthMask(true); g.colorMask(false, false, false, false); pass(1, 0); g.colorMask(true, true, true, true); g.depthMask(false); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); pass(1, 0);
        g.disable(g.DEPTH_TEST); g.depthMask(true); g.blendFuncSeparate(g.ONE, g.ONE_MINUS_SRC_COLOR, g.ONE, g.ONE_MINUS_SRC_ALPHA);
      }
      if (s.way > 0) pass(0, Math.min(1, Math.max(0, s.since - .35) * 2));
      g.useProgram(dots.p); both(dots.u); g.uniform1f(dots.u.ghost, 0); g.uniform1f(dots.u.size, 34 * r); g.uniform1f(dots.u.shine, s.glow[0]); g.bindVertexArray(D.vao); if (s.way > 0 && s.since > .3) g.enable(g.DEPTH_TEST); g.depthMask(false); g.drawArrays(g.POINTS, 0, D.n); g.depthMask(true);
    }
  };
}
