// 泡の向きと場所、くっつく相手への向き合い方、くっつく動き。画面には触らない。
import { Surface } from "./surface.js"; import { make, LOBES } from "./shapes.js"; import { stage } from "./star.js"; import { pour } from "./klein.js"; import { at, frame, cut, bend, sew } from "./join.js";
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(...a), unit = a => mul(a, 1 / (len(a) || 1)), mix = (a, b, t) => add(mul(a, 1 - t), mul(b, t));
// 回転は四元数 [x, y, z, w]
export const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]], qinv = q => [-q[0], -q[1], -q[2], q[3]], turn = (q, v) => { const u = [q[0], q[1], q[2]], t = mul(cross(u, v), 2); return add(add(v, mul(t, q[3])), cross(u, t)); }, spin = (n, a) => [...mul(unit(n), Math.sin(a / 2)), Math.cos(a / 2)];
const norm4 = q => { const l = Math.hypot(...q); return q.map(x => x / l); };
export const slerp = (a, b, t) => { const s = a.reduce((x, y, i) => x + y * b[i], 0) < 0 ? -1 : 1; return norm4(a.map((x, i) => x * (1 - t) + b[i] * s * t)); };
export const between = (a, b) => { const d = dot(a, b); if (d < -.9999) return spin(cross(a, Math.abs(a[0]) < .8 ? [1, 0, 0] : [0, 1, 0]), Math.PI); return norm4([...cross(a, b), 1 + d]); };

// 群れ: s は網（中心が原点）、q と p は向きと場所、lobes は裏返る泡のまだ使っていないふくらみ、kinds はもとの泡
const first = {}; const shape = kind => { const s = first[kind] ??= make(kind, .14); return new Surface(s.X.slice(), [...s.F], s.tag); };
export function alone(kind, p, q = [0, 0, 0, 1]) { const g = { p, q, kinds: [kind], lobes: [], par: null, s: shape(kind) }; if (kind === "ring") g.hoop = 1; if (kind === "flip") { const k = { q: [0, 0, 0, 1] }; g.lobes = LOBES.map(l => ({ ...l, k })); g.par = first.flip.from.map(p => ({ k, p })); } g.R = reach(g.s.X); return g; }
export const reach = X => { let r = 0; for (let i = 0; i < X.length; i += 3) r = Math.max(r, X[i] ** 2 + X[i + 1] ** 2 + X[i + 2] ** 2); return Math.sqrt(r); };
// 縦の広がり。泡は縦の軸で回るので、横は R のまま
export function tall(g) { const u = turn(qinv(g.q), [0, 1, 0]), X = g.s.X; let r = 0; for (let i = 0; i < X.length; i += 15) r = Math.max(r, Math.abs(X[i] * u[0] + X[i + 1] * u[1] + X[i + 2] * u[2])); return r; }
const some = (g, k) => { const o = [], X = g.s.X; for (let i = 0; i < X.length; i += 3 * k) o.push(add(g.p, turn(g.q, [X[i], X[i + 1], X[i + 2]]))); return o; };
// 二つの泡のすきま。重なっていれば 0
export function gap(a, b) { const l = len(sub(a.p, b.p)); if (l > a.R + b.R + .6) return l - a.R - b.R; if (l < (a.R + b.R) * .5) return 0; const P = some(a, 5), Q = some(b, 5); let d = 1e9; for (const p of P) for (const q of Q) { const x = p[0] - q[0], y = p[1] - q[1], z = p[2] - q[2]; d = Math.min(d, x * x + y * y + z * z); } return Math.max(0, Math.sqrt(d) - .1); }
const around = Array.from({ length: 60 }, (_, i) => { const y = 1 - (i + .5) / 30, r = Math.sqrt(1 - y * y); return [r * Math.cos(i * 2.399963), y, r * Math.sin(i * 2.399963)]; });
// 向き to（世界）の側で、くっつけられる場所を、向きを変えずにすむ順に並べる。n の向きにいちばん出っぱった点だけを使うので、くっついた相手と重ならない
export function faces(g, to) {
  const X = g.s.X, d = turn(qinv(g.q), to), far = n => { let b = 0, m = -1e9; for (let i = 0; i < g.s.n; i++) { const h = X[i * 3] * n[0] + X[i * 3 + 1] * n[1] + X[i * 3 + 2] * n[2]; if (h > m) { m = h; b = i; } } return [b, m]; }, list = [];
  for (const l of g.lobes) { if (l.worn) { let m = -1e9; for (let i = 0; i < g.s.n; i++) { const v = sub(at(X, i), l.q), h = dot(v, l.n); if (h > m && len(sub(v, mul(l.n, h))) < .3) { m = h; l.q = at(X, i); } } } list.push({ ...l, lobe: l, cost: Math.acos(Math.max(-1, Math.min(1, dot(l.n, d)))) + Math.max(0, far(l.n)[1] - dot(l.q, l.n) - .03) * 20 }); }
  for (const n of [d, ...around]) { const [i] = far(n); if (g.s.tag[i] !== 2 || g.par?.[i]?.rest) list.push({ q: at(X, i), n, cost: Math.acos(Math.max(-1, Math.min(1, dot(n, d)))) }); }
  // ひとつ穴のうきわは、外まわりの赤道でくっつく
  if (g.hoop) { const l = Math.hypot(d[0], d[1]) || 1, n = [d[0] / l, d[1] / l, 0]; return [{ q: mul(n, 1.53 * g.hoop), n, cost: 0 }]; }
  return list.sort((a, b) => a.cost - b.cost);
}
// くっつく準備。a と b の両方に窓を切る
export function plan(a, b) {
  let d = sub(b.p, a.p); d[2] *= .4; d = len(d) < .05 ? [1, 0, 0] : unit(d); const [x, y] = frame(d), half = g => g.lobes.some(l => l.k), both = (half(a) || a.hoop) && (half(b) || b.hoop), best = l => (both ? [...l.filter(f => f.k), ...l.filter(f => !f.k)] : l).slice(0, 12), fa = best(faces(a, d)), fb = best(faces(b, mul(d, -1)));
  for (const neck of [.64, .56, .5, .45, .40, .32, .25, .19]) { const K = neck > .4 ? 24 : 16;
    const one = (g, list, w) => { for (const f of list.slice(0, neck > .3 ? 3 : 12)) { const q = qmul(between(turn(g.q, f.n), w), g.q), i = qinv(q); for (const wide of [1.7, 1.5, 1.3, 1.16]) { const c = cut(g.s, f.q, f.n, turn(i, x), turn(i, y), neck * .88, neck * wide, K, f.lobe && !f.lobe.firm ? .97 : .74); if (c) return { f, q, c }; } } return null; };
    const A = one(a, fa, d), B = A && one(b, fb, mul(d, -1)); if (B) return { a, b, d, x, y, neck, A, B, q0: [a.q, b.q], p0: [a.p, b.p], t: 0 };
  }
  return null;
}
// つなぎ目の、時刻ごとの形。t は触れてからの秒。膜が一枚になり、BURST で割れて、ふるえておさまる
export const FORM = .42, BURST = .8, STILL = 2.3;
const ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
export function link(neck, t, calm) {
  const s = ease(t / FORM), x = Math.max(0, t - BURST), k = x > 0 ? 1 - Math.exp(-(calm ? 9 : 4.6) * x) * (calm ? 1 : Math.cos(17 * x)) : 0, r = neck * .88 * (1 - .1 * s);
  return { r: r + (neck - r) * k, m: 1 - .3 * s - .7 * s * k, e: s, z: -.085 * s + (.125 - Math.max(0, .64 - neck) * .3) * k, hole: Math.min(1.05, x / .13), flash: x > 0 ? Math.exp(-x * 4.5) : .22 * s * Math.sin(Math.min(1, t / BURST) * Math.PI) };
}
// 二つの泡の場所と、触れている点。k は近づききった割合。重い（膜の多い）泡ほど動かない
export function meet(j, z, k) {
  const { a, b, d, A, B } = j, ra = turn(A.q, A.f.q), rb = turn(B.q, B.f.q), rel = add(sub(ra, rb), mul(d, 2 * z)), wa = a.s.n / (a.s.n + b.s.n), mid = add(mul(j.p0[0], wa), mul(j.p0[1], 1 - wa));
  const pa = sub(mid, mul(rel, 1 - wa)), pb = add(mid, mul(rel, wa)); return { pa: mix(j.p0[0], pa, k), pb: mix(j.p0[1], pb, k), c: add(add(pa, ra), mul(d, z)) };
}
const place = (X, q, p) => { const o = new Float64Array(X.length); for (let i = 0; i < X.length; i += 3) { const v = add(p, turn(q, [X[i], X[i + 1], X[i + 2]])); o[i] = v[0]; o[i + 1] = v[1]; o[i + 2] = v[2]; } return o; };
export const halves = (j, l) => [j.A, j.B].map(h => ({ X: bend(h.c, h.c.X, l, h.c.soft), F: h.c.F, cap: bend(h.c, h.c.cap, l), C: h.c.C }));
// 一つの群れにする。芯の点を先に並べる。hub は中心
export function unite(j) {
  const l = link(j.neck, 99), m = meet(j, l.z, 1), s = sew(j.A.c, place(bend(j.A.c, j.A.c.X, l, j.A.c.soft), j.A.q, m.pa), j.B.c, place(bend(j.B.c, j.B.c.X, l, j.B.c.soft), j.B.q, m.pb));
  const hub = [0, 0, 0]; for (let i = 0; i < s.X.length; i++) hub[i % 3] += s.X[i] / s.n;
  const order = [...s.tag.keys()].sort((x, y) => (s.tag[y] === 2) - (s.tag[x] === 2) || x - y), id = []; order.forEach((o, i) => { id[o] = i; });
  const pack = X => { const o = new Float64Array(X.length); order.forEach((v, i) => { for (let k = 0; k < 3; k++) o[i * 3 + k] = X[v * 3 + k] - hub[k]; }); return o; };
  const plain = g => g.kinds.every(k => k === "sphere"), lobes = [[j.a, j.A, m.pa, j.b], [j.b, j.B, m.pb, j.a]].flatMap(([g, h, p, other]) => g.lobes.filter(o => o !== h.f.lobe || plain(other)).map(o => ({ k: o.k, firm: o.firm, worn: o.worn || o === h.f.lobe, q: sub(add(p, turn(h.q, o.q)), hub), n: turn(h.q, o.n) })));
  // 裏返る泡の点は、もとの球面のどこから来たかを覚えておく（向きは世界にそろえる）
  const old = [[j.a, j.A], [j.b, j.B]].map(([g, h]) => h.c.from.map((i, n) => { const o = i < 0 ? null : g.par?.[i]; if (!o || o.rest) return o || null; const v = turn(h.q, sub(at(h.c.X, n), h.f.q)); return { k: o.k, p: turn(h.q, o.p), lat: Math.atan2(dot(v, j.y), dot(v, j.x)) }; })), par = [...old[0], ...old[1].slice(j.A.c.K)];
  const mark = j.B.f.lobe?.k ?? j.A.f.lobe?.k, was = mark?.q; for (const [g, h] of [[j.a, j.A], [j.b, j.B]]) for (const k of new Set(g.lobes.map(o => o.k).concat((g.par || []).map(o => o?.k)))) if (k) k.q = qmul(h.q, k.q);
  const ka = j.A.f.lobe?.k, kb = j.B.f.lobe?.k;
  const g = { par: order.map(i => par[i]), pair: ka && kb ? { a: ka, b: kb, d: j.d, x: j.x, y: j.y, ring: id.slice(0, j.A.c.K) } : null, p: hub, q: [0, 0, 0, 1], v: [0, 0, 0], kinds: [...j.a.kinds, ...j.b.kinds], lobes, s: new Surface(pack(s.X), s.F.map(i => id[i]), order.map(i => s.tag[i])) }; g.R = reach(g.s.X);
  if ((j.a.hoop && kb) || (j.b.hoop && ka)) g.star = () => { const t = stage(j, hub, l, m, was); return t && { ...t, par: old[t.side] }; };
  // ふるえている途中の形
  const nA = j.A.c.X.length, K = j.A.c.K * 3; g.shake = (t, calm) => { const l = link(j.neck, t, calm), m = meet(j, l.z, 1), P = place(bend(j.A.c, j.A.c.X, l, j.A.c.soft), j.A.q, m.pa), Q = place(bend(j.B.c, j.B.c.X, l, j.B.c.soft), j.B.q, m.pb), X = new Float64Array(nA + Q.length - K); X.set(P); X.set(Q.subarray(K), nA); return pack(X); };
  return g;
}
// 落ちつく計算に渡すもの。大きな泡ほど網を粗くして、点の数をおさえる
export const task = s => { const area = s.area(); return { X: s.X, F: s.F, tag: s.tag, area, move: .03, h: Math.max(.14, Math.sqrt(area / 2100)) }; };
// 裏返る泡どうしがつながった群れを、クラインの壺へ移す道のり
export const brew = g => ({ X: g.s.X, F: [...g.s.F], tag: g.s.tag, par: g.par, pair: g.pair });
export { pour };
export function become(g, m) {
  const { a, b } = g.pair, put = (c, v) => { const d = sub(v, c.from[0]); return c.from.slice(1).reduce((s, f, i) => add(s, mul(c.to[i + 1], dot(d, f))), c.to[0]); }, rot = (c, v) => sub(put(c, add(c.from[0], v)), c.to[0]), X = g.s.X;
  for (const c of m.carry) { const q = between(c.from[1], c.to[1]), v = turn(q, c.from[2]); c.q = qmul(spin(c.to[1], Math.atan2(dot(c.to[1], cross(v, c.to[2])), dot(v, c.to[2]))), q); }
  const moved = new Map(); g.par.forEach((o, i) => { const c = m.carry[m.part[i]]; if (o?.k && c && o.k !== a && o.k !== b) moved.set(o.k, c.q); }); for (const [k, q] of moved) k.q = qmul(q, k.q);
  g.lobes = [...g.lobes.filter(l => l.k !== a && l.k !== b).flatMap(l => { let b = 1e9, i = -1; for (let k = 0; k < m.part.length; k++) { const e = len(sub(at(X, k), l.q)); if (e < b) { b = e; i = k; } } const c = m.carry[m.part[i]]; return c ? [{ ...l, q: sub(put(c, l.q), m.cb), n: rot(c, l.n) }] : []; }), ...m.spots.map(l => ({ ...l, q: sub(l.q, m.cb) }))];
  g.par = Array.from(m.tag, (_, i) => { const o = g.par[i], c = m.carry[m.part[i]]; return o?.rest ? o : o && c && o.k !== a && o.k !== b ? { k: o.k, p: rot(c, o.p) } : null; }); g.pair = null; return g;
}
// 「まる」を飲みこんで落ちついたうきわを、整ったうきわに置きかえる。A はいまの形、B は整った形
export function round(g) {
  if (g.kinds.filter(k => k === "ring").length !== 1 || g.kinds.some(k => k === "flip")) return null; const X = g.s.X, n = X.length / 3, s = Math.cbrt(new Surface(Float64Array.from(X), [...g.s.F]).volume() / (2 * Math.PI ** 2 * .93 * .36)), C = [0, 1, 2].map(a => [0, 1, 2].map(b => { let t = 0; for (let i = 0; i < n; i++) t += X[i * 3 + a] * X[i * 3 + b]; return t / n; })), tr = C[0][0] + C[1][1] + C[2][2];
  let z = [.3, .5, .8]; for (let i = 0; i < 200; i++) z = unit(sub(mul(z, tr), C.map(r => dot(r, z)))); const q = between([0, 0, 1], z), i = qinv(q), P = shape("ring"), B = P.X.map(v => v * s), A = B.slice(), Y = new Float64Array(X.length); for (let k = 0; k < n; k++) Y.set(turn(i, at(X, k)), k * 3); let lost = 0;
  // 落ちついたうきわは、穴が片寄っていることがある。穴の中心から、うきわの目盛りごとに膜までの距離を測る
  const T = []; for (let t = 0; t < g.s.F.length; t += 3) { const a = at(Y, g.s.F[t]); T.push([a, sub(at(Y, g.s.F[t + 1]), a), sub(at(Y, g.s.F[t + 2]), a)]); }
  const hits = (p, u) => { const o = []; for (const [a, e1, e2] of T) { const c = cross(u, e2), D = dot(e1, c); if (Math.abs(D) < 1e-9) continue; const v = sub(p, a), x = dot(v, c) / D, w = cross(v, e1), y = dot(u, w) / D, r = dot(e2, w) / D; if (x > -.01 && y > -.01 && x + y < 1.01 && r > 0) o.push(r); } return o.sort((a, b) => a - b); };
  let hole = [0, 0, 0], room = -1; for (let a = -8; a <= 8; a++) for (let b = -8; b <= 8; b++) { const p = [a * .1 * s, b * .1 * s, 0]; let m = 9; for (let k = 0; k < n; k++) m = Math.min(m, len(sub(at(Y, k), p))); if (m > room && [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]].every(u => hits(p, u).length % 2 === 0)) { room = m; hole = p; } }
  const side = new Map(); for (let k = 0; k < P.n; k++) { const p = at(P.X, k), f = Math.atan2(p[1], p[0]), u = [Math.cos(f), Math.sin(f), 0], key = Math.round(f * 1000); if (!side.has(key)) { const h = hits(hole, u); side.set(key, h.length < 2 ? null : (h[0] + h.at(-1)) / 2); } const m = side.get(key), c = m && add(hole, mul(u, m)), v = Math.atan2(p[2], Math.hypot(p[0], p[1]) - .93), w = add(mul(u, Math.cos(v)), [0, 0, Math.sin(v)]), h = c && hits(c, w)[0]; if (h) A.set(add(c, mul(w, h)), k * 3); else lost++; }
  return { lost, A, B, F: Uint32Array.from(P.F), tag: P.tag, q, hoop: s };
}
