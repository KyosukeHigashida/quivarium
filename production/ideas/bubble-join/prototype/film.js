// 膜の描画。網は動くたびに送りなおす。
const COMMON = `
vec3 film(float nm,float c){float t=sqrt(1.-(1.-c*c)/1.77);vec3 k=6.28318*1.33*nm*t/vec3(640.,535.,445.);vec3 s=sin(k);return s*s;}
float box(vec2 p,vec2 c,vec2 h,float s){vec2 d=abs(p-c)-h;return (1.-smoothstep(-s,s,d.x))*(1.-smoothstep(-s,s,d.y));}
vec3 room(vec3 d){float up=.5+.5*d.z;vec3 c=mix(vec3(.05,.07,.09),vec3(.24,.30,.34),up*up);vec2 q=d.xz/max(.25,abs(d.y)+.25);
 c+=1.7*box(q,vec2(-.85,.75),vec2(.36,.46),.05)*vec3(1.,.97,.92)*step(d.y,.6);c+=.75*box(q,vec2(1.15,-.35),vec2(.16,.8),.06)*vec3(.8,.93,1.);c+=.5*box(q,vec2(.2,1.9),vec2(1.3,.2),.12);return c;}
vec3 skin(vec3 P,vec3 n,vec3 v,float now){if(dot(n,v)<0.)n=-n;float c=max(dot(n,v),.02);
 vec3 q=P.xzy*1.7+vec3(0.,0.,now*.12);q+=.55*sin(q.yzx*1.5+now*.21);q+=.35*sin(q.zxy*2.1-now*.17);
 vec3 t=film(330.+150.*sin(q.z*1.1+q.x*.7)+70.*sin(q.y*2.1),c);t=mix(vec3(dot(t,vec3(.33))),t,.80)*1.08+.05;
 vec3 r=reflect(-v,n);vec3 e=room(vec3(r.x,-r.z,r.y));vec3 o=t*(.05+.85*(.10+.9*pow(1.-c,3.2))+e*.34);return o+smoothstep(1.1,1.7,e.x)*.34*(t*.5+.5);}`;
const MOVE = "w+.02*(1.-calm)*vec3(sin(now*1.3+w.y*2.1+w.z),sin(now*1.1+w.z*1.9+w.x),sin(now*1.5+w.x*1.7+w.y))";
const VS = `#version 300 es
precision highp float;layout(location=0) in vec3 p;layout(location=1) in vec3 n;uniform mat4 M;uniform mat3 Q;uniform vec3 at;uniform float now;uniform float calm;out vec3 P;out vec3 N;
void main(){vec3 w=Q*p+at,m=Q*n,c=.02*(1.-calm)*vec3(cos(now*1.3+w.y*2.1+w.z),cos(now*1.1+w.z*1.9+w.x),cos(now*1.5+w.x*1.7+w.y));P=${MOVE};
 N=m-vec3(c.y*m.y+1.7*c.z*m.z,2.1*c.x*m.x+c.z*m.z,c.x*m.x+1.9*c.y*m.y);gl_Position=M*vec4(P,1.);}`;
const FS = `#version 300 es
precision highp float;in vec3 P;in vec3 N;uniform vec3 eye;uniform float now;uniform float lift;uniform float dim;uniform vec4 hot;out vec4 o;${COMMON}
void main(){vec3 v=normalize(eye-P),c=skin(P,normalize(N+1e-9),v,now)*dim;c+=vec3(.9,1.,1.)*hot.w*exp(-max(0.,distance(P,hot.xyz)-.4)*5.)*.4;c+=c*lift*.45;c=1.-exp(-max(c,0.)*1.25);o=vec4(c,max(c.r,max(c.g,c.b)));}`;
// あいだにできる一枚の膜。真ん中から破れる
const WV = `#version 300 es
layout(location=0) in vec2 u;uniform mat4 M;uniform vec3 c;uniform vec3 x;uniform vec3 y;uniform float r;uniform float now;uniform float calm;out vec3 P;out vec2 U;
void main(){U=u;vec3 w=c+(x*u.x+y*u.y)*r;P=${MOVE};gl_Position=M*vec4(P,1.);}`;
const WF = `#version 300 es
precision highp float;in vec3 P;in vec2 U;uniform vec3 eye;uniform vec3 n;uniform float now;uniform float hole;uniform float glow;out vec4 o;${COMMON}
void main(){float r=length(U),a=atan(U.y,U.x),h=hole*(1.+.10*sin(a*5.+1.)+.06*sin(a*11.));if(r>1.||(hole>0.&&r<h))discard;
 vec3 c=skin(P,n,normalize(eye-P),now)*1.15;c+=vec3(.95,1.,1.)*(exp(-(1.-r)*26.)*(.35+glow)+(hole>0.?exp(-(r-h)*22.)*.9:0.));c=1.-exp(-max(c,0.)*1.25);o=vec4(c,max(c.r,max(c.g,c.b)));}`;
export function film(canvas) {
  const g = canvas.getContext("webgl2", { alpha: true, antialias: true, depth: false }); if (!g) return null;
  const prog = (a, b) => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, a], [g.FRAGMENT_SHADER, b]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(h)); g.attachShader(p, h); } g.linkProgram(p); const u = {}; for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i < n; i++) { const k = g.getActiveUniform(p, i).name; u[k.replace("[0]", "")] = g.getUniformLocation(p, k); } return { p, u }; };
  const put = (data, idx, sizes) => { const vao = g.createVertexArray(); g.bindVertexArray(vao); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, data, g.STATIC_DRAW); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, idx, g.STATIC_DRAW); let o = 0; const st = sizes.reduce((a, b) => a + b) * 4; sizes.forEach((s, i) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, s, g.FLOAT, false, st, o * 4); o += s; }); return { vao, n: idx.length }; };
  const skin = prog(VS, FS), wall = prog(WV, WF);
  const dv = [], di = []; for (let i = 0; i <= 12; i++) for (let j = 0; j <= 64; j++) dv.push(i / 12 * Math.cos(j / 64 * Math.PI * 2), i / 12 * Math.sin(j / 64 * Math.PI * 2)); for (let i = 0; i < 12; i++) for (let j = 0; j < 64; j++) { const k = i * 65 + j; di.push(k, k + 1, k + 65, k + 1, k + 66, k + 65); } const disc = put(new Float32Array(dv), new Uint32Array(di), [2]);
  const draw = s => {
    const r = Math.min(devicePixelRatio || 1, 2), W = Math.round(canvas.clientWidth * r), H = Math.round(canvas.clientHeight * r); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    g.viewport(0, 0, W, H); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND); g.blendFuncSeparate(g.ONE, g.ONE_MINUS_SRC_COLOR, g.ONE, g.ONE_MINUS_SRC_ALPHA);
    const both = u => { g.uniformMatrix4fv(u.M, false, s.M); g.uniform3fv(u.eye, s.eye); g.uniform1f(u.now, s.now); g.uniform1f(u.calm, s.calm); };
    g.useProgram(skin.p); both(skin.u);
    for (const b of s.bubbles) { const m = b.mesh, u = skin.u; if (!m.vao) { m.vao = g.createVertexArray(); m.buf = g.createBuffer(); g.bindVertexArray(m.vao); g.bindBuffer(g.ARRAY_BUFFER, m.buf); for (const i of [0, 1]) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, 3, g.FLOAT, false, 24, i * 12); } }
      g.bindVertexArray(m.vao); if (m.data) { g.bindBuffer(g.ARRAY_BUFFER, m.buf); g.bufferData(g.ARRAY_BUFFER, m.data, g.DYNAMIC_DRAW); m.count = m.data.length / 6; m.data = null; }
      g.uniformMatrix3fv(u.Q, false, b.Q); g.uniform3fv(u.at, b.at); g.uniform1f(u.lift, b.lift); g.uniform1f(u.dim, b.dim ?? 1); g.uniform4fv(u.hot, b.hot || [0, 0, 0, 0]); g.drawArrays(g.TRIANGLES, 0, m.count); }
    if (s.walls.length) { g.useProgram(wall.p); both(wall.u); g.bindVertexArray(disc.vao); for (const w of s.walls) { for (const k of ["c", "x", "y", "n"]) g.uniform3fv(wall.u[k], w[k]); g.uniform1f(wall.u.r, w.r); g.uniform1f(wall.u.hole, w.hole); g.uniform1f(wall.u.glow, w.glow); g.drawElements(g.TRIANGLES, disc.n, g.UNSIGNED_INT, 0); } }
  };
  draw.free = m => { if (m.vao) { g.deleteVertexArray(m.vao); g.deleteBuffer(m.buf); m.vao = null; } }; return draw;
}
// 三角形ごとの頂点と、なめらかな法線。輪郭がかくばらないよう、辺の真ん中を法線に合わせてふくらませ、四つに分ける。表裏の決まらない膜もあるので、向きは面ごとにそろえる
export function load(mesh, X, F) {
  const n = X.length, N = new Float32Array(n), m = F.length, T = new Float32Array(m), fine = m < 21000, o = new Float32Array(m * (fine ? 24 : 6));
  for (let t = 0; t < m; t += 3) { const a = F[t] * 3, b = F[t + 1] * 3, c = F[t + 2] * 3, x = X[b] - X[a], y = X[b + 1] - X[a + 1], z = X[b + 2] - X[a + 2], u = X[c] - X[a], v = X[c + 1] - X[a + 1], w = X[c + 2] - X[a + 2], p = y * w - z * v, q = z * u - x * w, r = x * v - y * u; T[t] = p; T[t + 1] = q; T[t + 2] = r; for (const i of [a, b, c]) { const s = N[i] * p + N[i + 1] * q + N[i + 2] * r < 0 ? -1 : 1; N[i] += s * p; N[i + 1] += s * q; N[i + 2] += s * r; } }
  for (let i = 0; i < n; i += 3) { const l = Math.sqrt(N[i] * N[i] + N[i + 1] * N[i + 1] + N[i + 2] * N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
  const c = new Float32Array(36); let k = 0;
  for (let t = 0; t < m; t += 3) {
    for (let e = 0; e < 3; e++) { const i = F[t + e] * 3, s = N[i] * T[t] + N[i + 1] * T[t + 1] + N[i + 2] * T[t + 2] < 0 ? -1 : 1; for (let d = 0; d < 3; d++) { c[e * 6 + d] = X[i + d]; c[e * 6 + 3 + d] = N[i + d] * s; } }
    if (!fine) { for (let d = 0; d < 18; d++) o[k++] = c[d]; continue; }
    for (let e = 0; e < 3; e++) { const a = e * 6, b = (e + 1) % 3 * 6, q = 18 + a, x = c[b] - c[a], y = c[b + 1] - c[a + 1], z = c[b + 2] - c[a + 2], u = (x * c[a + 3] + y * c[a + 4] + z * c[a + 5]) / 8, v = (x * c[b + 3] + y * c[b + 4] + z * c[b + 5]) / 8, w = c[a + 3] * c[b + 3] + c[a + 4] * c[b + 4] + c[a + 5] * c[b + 5] > .5 ? 1 : 0; for (let d = 0; d < 3; d++) { c[q + d] = (c[a + d] + c[b + d]) / 2 + w * (v * c[b + 3 + d] - u * c[a + 3 + d]); c[q + 3 + d] = c[a + 3 + d] + c[b + 3 + d]; } }
    for (const j of FOUR) for (let d = 0; d < 6; d++) o[k++] = c[j + d];
  }
  mesh.data = o; return mesh;
}
const FOUR = [0, 18, 30, 18, 6, 24, 30, 24, 12, 18, 24, 30];
