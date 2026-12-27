// 泡の分け方と形。画面には触らない。
// 面の角は {v: 点の番号, c: 広げた先での位置}。球と裏返る泡は球面の上、うきわは平面の上に広げて考える。
const TAU = Math.PI * 2;
export const add = (a, b) => a.map((x, i) => x + b[i]), sub = (a, b) => a.map((x, i) => x - b[i]), mul = (a, s) => a.map(x => x * s), dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(...a), unit = a => mul(a, 1 / (len(a) || 1));
const mean = l => mul(l.reduce(add), 1 / l.length);

const sphere = {
  put: c => mul(c, 1.12), normal: c => c, mid: unit, move: (c, from, to) => c, round: true,
  // 二十面体
  start(few) { if (few) return this.least(); const g = (1 + Math.sqrt(5)) / 2, p = [[0, 1, g], [0, 1, -g], [0, -1, g], [0, -1, -g], [1, g, 0], [1, -g, 0], [-1, g, 0], [-1, -g, 0], [g, 0, 1], [-g, 0, 1], [g, 0, -1], [-g, 0, -1]].map(unit), faces = []; for (let a = 0; a < 12; a++) for (let b = a + 1; b < 12; b++) for (let c = b + 1; c < 12; c++) if ([[a, b], [b, c], [a, c]].every(([i, j]) => dot(p[i], p[j]) > .4)) { const f = dot(cross(sub(p[b], p[a]), sub(p[c], p[a])), p[a]) > 0 ? [a, b, c] : [a, c, b]; faces.push(f.map(v => ({ v, c: p[v] }))); } return { n: 12, faces }; },
  least() { const p = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(unit); return { n: 4, faces: [[0, 1, 2], [0, 3, 1], [0, 2, 3], [1, 3, 2]].map(f => f.map(v => ({ v, c: p[v] }))) }; }
};
const ring = {
  put: ([u, v]) => { const r = 1 + .47 * Math.cos(v * TAU); return [r * Math.cos(u * TAU), r * Math.sin(u * TAU), .47 * Math.sin(v * TAU)]; },
  normal: ([u, v]) => [Math.cos(v * TAU) * Math.cos(u * TAU), Math.cos(v * TAU) * Math.sin(u * TAU), Math.sin(v * TAU)],
  mid: c => c, move: (c, from, to) => add(c, sub(to, from)),
  start(few) { const A = few ? 3 : 8, B = few ? 3 : 4, faces = [], q = (i, j) => ({ v: (i % A) * B + j % B, c: [i / A, (j + (few ? 0 : .5)) / B] }); for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) faces.push([q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)].slice(0, 4)); return { n: A * B, faces: few ? faces.flatMap(([a, b, c, d]) => [[a, b, c], [a, c, d]]) : faces }; }
};
// 7つの点のうきわ。最後の形はチャーサールの多面体で、面どうしは突き抜けない。
const CS = [[.633, 0, 0], [-.633, -1.064, -.538], [-.548, .538, -1.064], [-.38, .447, -.442], [-.38, -.447, .442], [-.548, -.538, 1.064], [-.633, 1.064, .538]].map(p => add(p, [.2, 0, 0]));
const seven = {
  ...ring, fixed: true,
  start() { const s = [-2 / 7, -1 / 7], t = [3 / 7, -2 / 7], r = add(s, t), faces = []; for (let i = 0; i < 7; i++) { const o = mul(s, i), q = (k, d) => ({ v: (i + k) % 7, c: add(o, d) }); faces.push([q(0, [0, 0]), q(1, s), q(3, r)], [q(0, [0, 0]), q(3, r), q(2, t)]); } return { n: 7, faces, flat: CS.map(p => [...p]) }; }
};
// 射影平面。球面の向かい合う二点を同じ点とみなす。丸い形はローマ曲面、角ばった形は三角形4枚と正方形3枚。
const flip = {
  put: ([x, y, z]) => mul([y * z, z * x, x * y], 2.5),
  normal(c) { const a = unit(cross(c, Math.abs(c[0]) < .8 ? [1, 0, 0] : [0, 1, 0])), b = cross(c, a), d = w => [c[1] * w[2] + w[1] * c[2], c[2] * w[0] + w[2] * c[0], c[0] * w[1] + w[0] * c[1]]; return unit(cross(d(a), d(b))); },
  mid: unit, move: (c, from, to) => dot(from, to) < 0 ? mul(c, -1) : c, round: true,
  start(few) {
    const all = this.least(); if (few) return all;
    // 辺の真ん中と面の真ん中にも点を打つ
    const V = [], key = c => { const i = V.findIndex(b => Math.abs(dot(b, c)) > .9999); return i < 0 ? V.push(c) - 1 : i; }, at = c => ({ v: key(c), c }), faces = [];
    for (const f of all.faces) f.forEach(q => at(q.c));
    for (const f of all.faces) { const o = at(unit(mean(f.map(q => q.c)))); f.forEach((q, k) => { const r = f[(k + 1) % f.length], m = at(unit(add(q.c, r.c))); faces.push([o, at(q.c), m], [o, m, at(r.c)]); }); }
    return { n: V.length, faces };
  },
  least() {
    const base = [[0, 1, 1], [0, 1, -1], [1, 0, 1], [1, 0, -1], [1, 1, 0], [1, -1, 0]].map(unit), at = p => { const c = unit(p), v = base.findIndex(b => Math.abs(dot(b, c)) > .99); return { v, c }; };
    const face = ps => { const f = ps.map(at), n = mean(ps); return dot(cross(sub(f[1].c, f[0].c), sub(f[2].c, f[1].c)), n) < 0 ? f.reverse() : f; };
    return { n: 6, faces: [[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => { const x = 1, y = a ? -1 : 1, z = b ? -1 : 1; return face([[0, y, z], [x, 0, z], [x, y, 0]]); }).concat([face([[1, 1, 0], [1, 0, 1], [1, -1, 0], [1, 0, -1]]), face([[1, 1, 0], [0, 1, 1], [-1, 1, 0], [0, 1, -1]]), face([[1, 0, 1], [0, 1, 1], [-1, 0, 1], [0, -1, 1]])]) };
  }
};
export const SHAPES = { sphere, ring, seven, flip };

export class Bubble {
  constructor(kind, few) { this.kind = kind; this.S = SHAPES[kind]; const s = this.S.start(few); this.faces = s.faces; this.at = []; for (const f of this.faces) for (const q of f) this.at[q.v] ??= this.S.put(q.c); this.flat = s.flat ?? this.at.map(p => [...p]); }
  get count() { const V = this.at.length, E = this.faces.reduce((s, f) => s + f.length, 0) / 2, F = this.faces.length; return { V, E, F, chi: V - E + F }; }
  // 面 i の中、広げた先の位置 c に点を足す
  put(i, c) {
    const f = this.faces[i], v = this.at.length, p = this.S.put(c); this.at.push(p);
    if (this.S.fixed) { const [a, b, d] = f.map(q => q.c), D = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]), all = D(a, b, d); this.flat.push(add(add(mul(this.flat[f[0].v], D(c, b, d) / all), mul(this.flat[f[1].v], D(a, c, d) / all)), mul(this.flat[f[2].v], D(a, b, c) / all))); }
    else this.flat.push(p);
    this.faces.splice(i, 1, ...f.map((q, k) => [{ v, c }, q, f[(k + 1) % f.length]]));
    if (!this.S.fixed) this.tidy();
  }
  edges() { const m = new Map(); this.faces.forEach((f, i) => f.forEach((q, k) => { const r = f[(k + 1) % f.length], key = q.v < r.v ? `${q.v},${r.v}` : `${r.v},${q.v}`; m.has(key) ? m.get(key).push([i, k]) : m.set(key, [[i, k]]); })); return m; }
  // 細長い三角形ができたら、隣り合う二枚の対角線を引きなおす
  tidy() {
    for (let go = 0; go < 400; go++) {
      const m = this.edges(); let done = true;
      for (const l of m.values()) {
        const [[i, k], [j, h]] = l, f = this.faces[i], g = this.faces[j]; if (i === j || f.length !== 3 || g.length !== 3) continue;
        const a = f[k], b = f[(k + 1) % 3], c = f[(k + 2) % 3], g0 = g.find(q => q.v === a.v), e = g[(h + 2) % 3], d = { v: e.v, c: this.S.move(e.c, g0.c, a.c) };
        if (c.v === d.v || m.has(c.v < d.v ? `${c.v},${d.v}` : `${d.v},${c.v}`) || !this.better(a.c, b.c, c.c, d.c)) continue;
        this.faces[i] = [a, d, c]; this.faces[j] = [d, b, c]; done = false; break;
      }
      if (done) return;
    }
  }
  better(a, b, c, d) {
    if (this.S.round) { const n = cross(sub(b, a), sub(c, a)); return dot(n, sub(d, a)) > 1e-6; }
    const D = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); if (D(a, d, c) < 1e-6 || D(d, b, c) < 1e-6) return false;
    const [A, B, C, E] = [a, b, c, d].map(this.S.put), ang = (o, p, q) => Math.acos(Math.max(-1, Math.min(1, dot(unit(sub(p, o)), unit(sub(q, o)))))); return ang(C, A, B) + ang(E, A, B) > Math.PI + 1e-4;
  }
  // 描くための細かい網。丸い位置、丸い向き、平らな位置、平らな向き、辺までの遠さ、面の番号
  mesh() {
    const tris = []; this.faces.forEach((f, i) => { if (f.length === 3) tris.push([i, f.map(q => q.c), f.map(q => this.flat[q.v]), true]); else { const c = this.S.mid(mean(f.map(q => q.c))), p = mean(f.map(q => this.flat[q.v])); f.forEach((q, k) => { const r = f[(k + 1) % f.length]; tris.push([i, [q.c, r.c, c], [this.flat[q.v], this.flat[r.v], p], false]); }); } });
    const N = Math.max(5, Math.min(26, Math.floor(Math.sqrt(24000 / tris.length)))), data = [], idx = [], cover = []; let base = 0;
    for (const [i, C, P, full] of tris) {
      const nf = unit(cross(sub(P[1], P[0]), sub(P[2], P[0]))), id = (a, b) => base + a * (a + 1) / 2 + b;
      for (let a = 0; a <= N; a++) for (let b = 0; b <= a; b++) {
        const w = [1 - a / N, (a - b) / N, b / N], c = this.S.mid(add(add(mul(C[0], w[0]), mul(C[1], w[1])), mul(C[2], w[2]))), p = add(add(mul(P[0], w[0]), mul(P[1], w[1])), mul(P[2], w[2])); let n = this.S.normal(c);
        // 点の真上では向きが決まらないことがあるので、少し内側で測る
        if (this.kind === "flip" && Math.max(...w) > .999) n = this.S.normal(this.S.mid(add(mul(c, .97), mul(mean(C), .03))));
        data.push(...this.S.put(c), ...n, ...p, ...nf, ...(full ? w.map(x => x * 3) : [1, 1, w[2]]), i); cover.push(c);
      }
      for (let a = 0; a < N; a++) for (let b = 0; b <= a; b++) { idx.push(id(a, b), id(a + 1, b), id(a + 1, b + 1)); if (b < a) idx.push(id(a, b), id(a + 1, b + 1), id(a, b + 1)); }
      base += (N + 1) * (N + 2) / 2;
    }
    return { data: new Float32Array(data), idx: new Uint32Array(idx), cover };
  }
}
// 指の当たった場所。org から dir へ進み、手前の面を返す
export function hit(mesh, pos, org, dir) {
  let best = null; const { idx, data, cover } = mesh, P = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  for (let t = 0; t < idx.length; t += 3) { const a = P(idx[t]), e = sub(P(idx[t + 1]), a), f = sub(P(idx[t + 2]), a), h = cross(dir, f), det = dot(e, h); if (Math.abs(det) < 1e-12) continue; const s = sub(org, a), u = dot(s, h) / det; if (u < 0 || u > 1) continue; const q = cross(s, e), v = dot(dir, q) / det; if (v < 0 || u + v > 1) continue; const k = dot(f, q) / det; if (k > 0 && (!best || k < best.k)) best = { k, t, u, v }; }
  if (!best) return null; const [i, j, l] = [0, 1, 2].map(k => idx[best.t + k]); return { face: data[i * 16 + 15], c: add(add(mul(cover[i], 1 - best.u - best.v), mul(cover[j], best.u)), mul(cover[l], best.v)), p: add(org, mul(dir, best.k)) };
}
