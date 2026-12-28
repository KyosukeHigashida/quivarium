// 三角形の網でできた泡。向きの決まらない曲面も扱うので、面の表裏はそろえない。
// 落ちつき方は、面積と曲がり具合（ウィルモア・エネルギー）を減らす流れ。
export class Surface {
  // tag は点ごとの出どころ。0 まる、1 うきわ、2 形を保つところ（裏返る泡の芯）
  constructor(X, F, tag = null) { this.X = X; this.F = F; this.tag = tag ? Array.from(tag) : new Array(X.length / 3).fill(0); this.edges(); }
  static key(a, b) { return a < b ? a * 65536 + b : b * 65536 + a; }
  get n() { return this.X.length / 3; }
  edges() {
    const m = new Map(), F = this.F; for (let t = 0; t < F.length; t += 3) for (let k = 0; k < 3; k++) { const e = Surface.key(F[t + k], F[t + (k + 1) % 3]), o = m.get(e); if (o) o[1] = t; else m.set(e, [t, -1]); } this.E = m;
    // 表裏をそろえられるか
    const T = F.length / 3, s = new Int8Array(T), q = [0]; s[0] = 1; let two = true; const has = (t, a, b) => (F[t] === a && F[t + 1] === b) || (F[t + 1] === a && F[t + 2] === b) || (F[t + 2] === a && F[t] === b);
    while (q.length) { const i = q.pop(), t = i * 3; for (let k = 0; k < 3; k++) { const a = F[t + k], b = F[t + (k + 1) % 3], e = m.get(Surface.key(a, b)), u = e[0] === t ? e[1] : e[0]; if (u < 0) continue; const w = has(u, a, b) ? -s[i] : s[i], j = u / 3; if (!s[j]) { s[j] = w; q.push(j); } else if (s[j] !== w) two = false; } }
    this.two = two; if (two) for (let i = 0; i < T; i++) if (s[i] < 0) { const t = i * 3, x = F[t]; F[t] = F[t + 1]; F[t + 1] = x; }
    if (two && this.volume() < 0) for (let t = 0; t < F.length; t += 3) { const x = F[t]; F[t] = F[t + 1]; F[t + 1] = x; }
    return this;
  }
  get chi() { return this.n - this.E.size + this.F.length / 3; }
  volume() { const { X, F } = this; let v = 0; for (let t = 0; t < F.length; t += 3) { const a = F[t] * 3, b = F[t + 1] * 3, c = F[t + 2] * 3; v += X[a] * (X[b + 1] * X[c + 2] - X[b + 2] * X[c + 1]) + X[a + 1] * (X[b + 2] * X[c] - X[b] * X[c + 2]) + X[a + 2] * (X[b] * X[c + 1] - X[b + 1] * X[c]); } return v / 6; }
  // 余接の重み、面積、曲率
  measure() {
    const { X, F, n } = this, A = new Float64Array(n), G = new Float64Array(n).fill(2 * Math.PI), W = new Map(), H = new Float64Array(n * 3), N = new Float64Array(n * 3); let area = 0;
    for (let t = 0; t < F.length; t += 3) { const v = [F[t], F[t + 1], F[t + 2]], p = v.map(i => [X[i * 3], X[i * 3 + 1], X[i * 3 + 2]]), e = [0, 1, 2].map(k => [0, 1, 2].map(j => p[(k + 2) % 3][j] - p[(k + 1) % 3][j])), nx = e[0][1] * e[1][2] - e[0][2] * e[1][1], ny = e[0][2] * e[1][0] - e[0][0] * e[1][2], nz = e[0][0] * e[1][1] - e[0][1] * e[1][0], S = Math.hypot(nx, ny, nz) + 1e-12; area += S / 2;
      for (let k = 0; k < 3; k++) { const a = e[(k + 1) % 3], b = e[(k + 2) % 3], c = -(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]), i = v[(k + 1) % 3], j = v[(k + 2) % 3], w = Math.max(-2, Math.min(6, c / S)) / 2; G[v[k]] -= Math.atan2(S, c); A[v[k]] += S / 6; const h = Surface.key(i, j); W.set(h, (W.get(h) || 0) + w); for (let d = 0; d < 3; d++) { const D = w * (p[(k + 2) % 3][d] - p[(k + 1) % 3][d]); H[i * 3 + d] += D; H[j * 3 + d] -= D; }
        const q = v[k] * 3, g = N[q] * nx + N[q + 1] * ny + N[q + 2] * nz < 0 ? -1 : 1; N[q] += g * nx; N[q + 1] += g * ny; N[q + 2] += g * nz; } }
    for (let i = 0; i < n; i++) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; for (let d = 0; d < 3; d++) N[i * 3 + d] /= l; }
    // 行列を行ごとに詰める
    const deg = new Int32Array(n + 1); for (const e of W.keys()) { deg[Math.floor(e / 65536) + 1]++; deg[e % 65536 + 1]++; } for (let i = 0; i < n; i++) deg[i + 1] += deg[i]; const at = deg.slice(), J = new Int32Array(W.size * 2), V = new Float64Array(W.size * 2); for (const [e, w] of W) { const a = Math.floor(e / 65536), b = e % 65536, c = Math.max(w, .02); J[at[a]] = b; V[at[a]++] = c; J[at[b]] = a; V[at[b]++] = c; }
    return { A, G, H, N, area, row: deg, J, V };
  }
  // 一歩だけ落ちつかせる。move は動いてよい最大の距離。戻り値は残っている勢い
  step(move, vol = null) {
    const { X, n, tag } = this, core = tag.some(x => x === 2), m = this.measure(), { A, G, H, N, row, J, V } = m, h = new Float64Array(n); for (let i = 0; i < n; i++) h[i] = -(H[i * 3] * N[i * 3] + H[i * 3 + 1] * N[i * 3 + 1] + H[i * 3 + 2] * N[i * 3 + 2]) / A[i] / 2;
    const R = this.R || Math.sqrt(m.area / 12.57), f = new Float64Array(n); let sA = 0, sf = 0;
    for (let i = 0; i < n; i++) { let L = 0; for (let k = row[i]; k < row[i + 1]; k++) { const j = J[k], s = N[i * 3] * N[j * 3] + N[i * 3 + 1] * N[j * 3 + 1] + N[i * 3 + 2] * N[j * 3 + 2] < 0 ? -1 : 1; L += V[k] * (s * h[j] - h[i]); } f[i] = R * R * (L / A[i] + 2 * h[i] * (h[i] * h[i] - G[i] / A[i])); }
    // 芯で区切られた部分ごとに見る。うきわを含むか、閉じた泡なら体積を保つ。まるだけなら縮んで平らにおさまる
    const o = new Int8Array(n); for (let a = 0; a < n; a++) { if (o[a] || tag[a] === 2) continue; const l = [a]; o[a] = 1; let ring = !core; for (let q = 0; q < l.length; q++) { const i = l[q]; if (tag[i] === 1) ring = true; for (let k = row[i]; k < row[i + 1]; k++) { const j = J[k]; if (!o[j] && tag[j] !== 2) { o[j] = o[i] * (N[i * 3] * N[j * 3] + N[i * 3 + 1] * N[j * 3 + 1] + N[i * 3 + 2] * N[j * 3 + 2] < 0 ? -1 : 1); l.push(j); } } }
      if (ring) { sA = sf = 0; for (const i of l) { sA += A[i]; sf += o[i] * f[i] * A[i]; } for (const i of l) f[i] -= o[i] * sf / sA; } else for (const i of l) f[i] -= 2.2 * h[i]; }
    if (core) for (let i = 0; i < n; i++) if (tag[i] === 2) f[i] = 0;
    // (M + b L M^-1 L + c L) y = M f。粗い波も細かい波も同じくらいの速さにする
    const b = .02 * R ** 4, c = .10 * R * R, lap = x => { const y = new Float64Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let k = row[i]; k < row[i + 1]; k++) { const j = J[k], g = sg[k]; s += V[k] * (x[i] - g * x[j]); } y[i] = s; } return y; }, sg = new Int8Array(J.length); for (let i = 0; i < n; i++) for (let k = row[i]; k < row[i + 1]; k++) { const j = J[k]; sg[k] = N[i * 3] * N[j * 3] + N[i * 3 + 1] * N[j * 3 + 1] + N[i * 3 + 2] * N[j * 3 + 2] < 0 ? -1 : 1; }
    const op = x => { const l = lap(x), q = new Float64Array(n); for (let i = 0; i < n; i++) q[i] = l[i] / A[i]; const r = lap(q); for (let i = 0; i < n; i++) r[i] = tag[i] === 2 ? 0 : A[i] * x[i] + b * r[i] + c * l[i]; return r; };
    const D = new Float64Array(n); for (let i = 0; i < n; i++) { let s = 0, u = 0; for (let k = row[i]; k < row[i + 1]; k++) { s += V[k]; u += V[k] * V[k] / A[J[k]]; } D[i] = A[i] + b * (s * s / A[i] + u) + c * s; }
    const y = this.y?.length === n && !core ? this.y : new Float64Array(n), r = op(y); let rz = 0, r0 = 0; const z = new Float64Array(n); for (let i = 0; i < n; i++) { r[i] = A[i] * f[i] - r[i]; r0 += (A[i] * f[i]) ** 2 / D[i]; z[i] = r[i] / D[i]; rz += r[i] * z[i]; } const p = z.slice(); let it = 0;
    for (; it < 60 && rz > 1e-4 * r0; it++) { const q = op(p); let pq = 0; for (let i = 0; i < n; i++) pq += p[i] * q[i]; const a = rz / pq; let nz = 0; for (let i = 0; i < n; i++) { y[i] += a * p[i]; r[i] -= a * q[i]; z[i] = r[i] / D[i]; nz += r[i] * z[i]; } const g = nz / rz; rz = nz; for (let i = 0; i < n; i++) p[i] = z[i] + g * p[i]; }
    this.y = y; this.its = it; let top = 0; for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(y[i])); const dt = Math.min(.05 * R * R, move / (top + 1e-9)), Y = X.slice();
    // 膜に沿ったずれは形を変えない。網の目をならすために使う
    for (let i = 0; i < n; i++) { if (tag[i] === 2) continue; let cx = 0, cy = 0, cz = 0, w = 0; for (let k = row[i]; k < row[i + 1]; k++) { const j = J[k]; cx += A[j] * (X[j * 3] - X[i * 3]); cy += A[j] * (X[j * 3 + 1] - X[i * 3 + 1]); cz += A[j] * (X[j * 3 + 2] - X[i * 3 + 2]); w += A[j]; } const a = N[i * 3], d = N[i * 3 + 1], e = N[i * 3 + 2], u = (cx * a + cy * d + cz * e) / w, q = .25, s = dt * y[i]; Y[i * 3] += a * s + q * (cx / w - u * a); Y[i * 3 + 1] += d * s + q * (cy / w - u * d); Y[i * 3 + 2] += e * s + q * (cz / w - u * e); }
    this.X = Y; if (!core) this.keep(vol, null); this.W = 0; for (let i = 0; i < n; i++) this.W += h[i] * h[i] * A[i]; this.dt = dt; return top;
  }
  keep(vol, size) { let k = 1; if (this.two && vol) k = Math.cbrt(vol / this.volume()); else if (size) k = Math.sqrt(size / this.area()); const c = [0, 0, 0], { X, n } = this; for (let i = 0; i < n * 3; i++) c[i % 3] += X[i] / n; for (let i = 0; i < n * 3; i++) X[i] = c[i % 3] + (X[i] - c[i % 3]) * k; }
  area() { const { X, F } = this; let s = 0; for (let t = 0; t < F.length; t += 3) { const a = F[t] * 3, b = F[t + 1] * 3, c = F[t + 2] * 3, u = [0, 1, 2].map(d => X[b + d] - X[a + d]), v = [0, 1, 2].map(d => X[c + d] - X[a + d]); s += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2; } return s; }
  // 網の目を、辺の長さ h くらいにそろえる
  remesh(h) {
    const tag = this.tag, D = (a, b) => { const X = this.X; return Math.hypot(X[a * 3] - X[b * 3], X[a * 3 + 1] - X[b * 3 + 1], X[a * 3 + 2] - X[b * 3 + 2]); }, F = this.F; let X = Array.from(this.X), used = new Set(), changed = false;
    const other = (t, a, b) => F[t] !== a && F[t] !== b ? F[t] : F[t + 1] !== a && F[t + 1] !== b ? F[t + 1] : F[t + 2];
    for (const [e, [t, u]] of this.E) { if (u < 0) continue; const a = Math.floor(e / 65536), b = e % 65536; if (used.has(t) || used.has(u) || (tag[a] === 2 && tag[b] === 2) || D(a, b) < 1.4 * h) continue; const m = X.length / 3; tag.push(tag[a] === 2 ? tag[b] : tag[b] === 2 ? tag[a] : Math.max(tag[a], tag[b])); for (let d = 0; d < 3; d++) X.push((X[a * 3 + d] + X[b * 3 + d]) / 2); for (const s of [t, u]) { const v = [F[s], F[s + 1], F[s + 2]]; for (let k = 0; k < 3; k++) if (v[k] === b) F[s + k] = m; F.push(...v.map(x => x === a ? m : x)); used.add(s); } changed = true; }
    this.X = Float64Array.from(X); if (changed) this.edges();
    // つぶす
    const nb = Array.from({ length: this.n }, () => new Set()); for (const e of this.E.keys()) { const a = Math.floor(e / 65536), b = e % 65536; nb[a].add(b); nb[b].add(a); } const hot = new Set(), to = new Map();
    for (const e of this.E.keys()) { const a = Math.floor(e / 65536), b = e % 65536; if (hot.has(a) || hot.has(b) || tag[a] === 2 || tag[b] === 2 || D(a, b) > .68 * h) continue; let c = 0; for (const x of nb[a]) if (nb[b].has(x)) c++; if (c !== 2 || nb[a].size + nb[b].size > 13) continue; let ok = true; for (const x of nb[b]) if (hot.has(x) || (x !== a && D(a, x) > 1.35 * h)) ok = false; for (const x of nb[a]) if (hot.has(x)) ok = false; if (!ok) continue; for (const x of [a, b, ...nb[a], ...nb[b]]) hot.add(x); to.set(b, a); tag[a] = Math.max(tag[a], tag[b]); for (let d = 0; d < 3; d++) this.X[a * 3 + d] = (this.X[a * 3 + d] + this.X[b * 3 + d]) / 2; }
    if (to.size) { const id = new Int32Array(this.n), Y = []; let k = 0; for (let i = 0; i < this.n; i++) if (!to.has(i)) { id[i] = k++; Y.push(this.X[i * 3], this.X[i * 3 + 1], this.X[i * 3 + 2]); } for (const [b, a] of to) id[b] = id[a]; const G = []; for (let t = 0; t < F.length; t += 3) { const v = [id[F[t]], id[F[t + 1]], id[F[t + 2]]]; if (v[0] !== v[1] && v[1] !== v[2] && v[0] !== v[2]) G.push(...v); } this.F = G; this.X = Float64Array.from(Y); this.tag = tag.filter((_, i) => !to.has(i)); this.edges(); }
    this.flip(); this.y = null; return this;
  }
  flip() {
    const tag = this.tag, F = this.F, X = this.X, ang = (o, a, b) => { let c = 0, p = 0, q = 0; for (let d = 0; d < 3; d++) { const u = X[a * 3 + d] - X[o * 3 + d], v = X[b * 3 + d] - X[o * 3 + d]; c += u * v; p += u * u; q += v * v; } return Math.acos(Math.max(-1, Math.min(1, c / Math.sqrt(p * q + 1e-30)))); };
    for (let go = 0; go < 4; go++) { const used = new Set(), made = new Set(); let any = false; for (const [e, [t, u]] of this.E) { if (u < 0) continue; const a = Math.floor(e / 65536), b = e % 65536; if (used.has(t) || used.has(u) || (tag[a] === 2 && tag[b] === 2)) continue; const f = s => [0, 1, 2].map(k => F[s + k]).find(x => x !== a && x !== b), c = f(t), d = f(u); if (c === d || (tag[c] === 2 && tag[d] === 2) || this.E.has(Surface.key(c, d)) || made.has(Surface.key(c, d)) || ang(c, a, b) + ang(d, a, b) < Math.PI + .05) continue; F.splice(t, 3, c, d, a); F.splice(u, 3, d, c, b); used.add(t); used.add(u); made.add(Surface.key(c, d)); any = true; } if (!any) break; this.edges(); }
  }
}
// 落ちつくまでの一こまずつ。A から B へ動く間、網の結び方 F は変わらない。
// d の点は、芯（tag 2）が先に並んでいること。芯のまわりは動かないので、計算からはずす。別の Worker へ文字のまま渡すので、外の名前は使わない
export function* settle(Surface, d) {
  const n = d.tag.length, inner = [], outer = [], core = d.tag.indexOf(2) >= 0, near = new Uint8Array(n), use = new Uint8Array(n), keep = [], rest = [];
  if (core) { for (let t = 0; t < d.F.length; t += 3) if ([0, 1, 2].some(k => d.tag[d.F[t + k]] !== 2)) for (let k = 0; k < 3; k++) near[d.F[t + k]] = 1; } else near.fill(1);
  for (let t = 0; t < d.F.length; t += 3) { const f = [d.F[t], d.F[t + 1], d.F[t + 2]]; if (f.some(i => near[i])) { keep.push(...f); f.forEach(i => { use[i] = 1; }); } else rest.push(...f); }
  const id = new Int32Array(n), out = [], X = []; let c = 0; const tag = []; for (let i = 0; i < n; i++) if (use[i]) { id[i] = c++; tag.push(d.tag[i]); if (d.tag[i] === 2) inner.push(i); X.push(d.X[i * 3], d.X[i * 3 + 1], d.X[i * 3 + 2]); } else { id[i] = -1 - out.length / 3; outer.push(i); out.push(d.X[i * 3], d.X[i * 3 + 1], d.X[i * 3 + 2]); }
  // 芯のあいだをつなぐ首は、縮めずにふくらみをならす。縮むと、くびれが残る
  const nb = new Map(), free = new Set(); for (let t = 0; t < keep.length; t += 3) for (let k = 0; k < 3; k++) { const a = keep[t + k], b = keep[t + (k + 1) % 3]; if (d.tag[a] !== 2) free.add(a); for (const [p, q] of [[a, b], [b, a]]) { if (!nb.has(p)) nb.set(p, new Set()); nb.get(p).add(q); } }
  if (core) while (free.size) { const l = [free.values().next().value], all = new Set(l); for (let q = 0; q < l.length; q++) { free.delete(l[q]); for (const j of nb.get(l[q])) if (!all.has(j)) { all.add(j); if (d.tag[j] !== 2) l.push(j); } } let f = 0; const e = new Set(); for (let t = 0; t < keep.length; t += 3) { const v = [keep[t], keep[t + 1], keep[t + 2]]; if (v.every(i => all.has(i)) && v.some(i => d.tag[i] !== 2)) { f++; for (let k = 0; k < 3; k++) e.add(Surface.key(v[k], v[(k + 1) % 3])); } } if (all.size - e.size + f !== 1) for (const i of l) tag[id[i]] = 1; }
  const s = new Surface(Float64Array.from(X), keep.map(i => id[i]), tag); let size = d.area, h = d.h;
  // 大きな芯に小さなうきわが付いたときは、うきわの大きさで歩幅と網の目を決める。全体の大きさで決めると、細い管が痩せてでこぼこになる
  if (core && tag.includes(1)) { const own = keep.filter((_, i) => { const t = i - i % 3; return [0, 1, 2].some(k => d.tag[keep[t + k]] !== 2); }).map(i => id[i]); size = new Surface(Float64Array.from(X), own).area(); h = Math.min(h, Math.max(.1, Math.sqrt(size / 1100))); }
  s.R = Math.sqrt(size / 12.57); const vol = !core && s.two ? s.volume() : null, log = [];
  const all = x => { const y = new Float32Array(x.length + out.length); y.set(x); y.set(out, x.length); return y; };
  s.remesh(h); let F = null, T = null, from = null;
  for (let k = 0, most = !core ? 240 : tag.includes(1) ? 45 : 150; k < most; k++) {
    if (!F) { const m = s.n; F = Uint32Array.from([...s.F, ...rest.map(i => id[i] < 0 ? m - 1 - id[i] : id[i])]); T = Uint8Array.from([...s.tag, ...new Array(out.length / 3).fill(2)]); from = Int32Array.from([...inner, ...new Array(m - inner.length).fill(-1), ...outer]); }
    const A = all(s.X); s.step(d.move, vol); yield { F, tag: T, from, A, B: all(s.X) }; log.push(s.W);
    if (k > 60 && log[k] > log[k - 30] * .997) return;
    if (k % 4 === 3) { s.remesh(h); F = null; }
  }
}
