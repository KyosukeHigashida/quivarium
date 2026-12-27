// 泡の形、くっつく場所、くっついた後の置き方。画面には触らない。
const TAU = Math.PI * 2;
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(...a), unit = a => mul(a, 1 / (len(a) || 1));
// 回転は四元数 [x, y, z, w]
export const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]], qinv = q => [-q[0], -q[1], -q[2], q[3]], turn = (q, v) => { const u = [q[0], q[1], q[2]], t = mul(cross(u, v), 2); return add(add(v, mul(t, q[3])), cross(u, t)); }, spin = (n, a) => [...mul(unit(n), Math.sin(a / 2)), Math.cos(a / 2)];
const norm4 = q => { const l = Math.hypot(...q); return q.map(x => x / l); };
export const slerp = (a, b, t) => { const s = a.reduce((x, y, i) => x + y * b[i], 0) < 0 ? -1 : 1; return norm4(a.map((x, i) => x * (1 - t) + b[i] * s * t)); };
export const between = (a, b) => { const d = dot(a, b); if (d < -.9999) return spin(cross(a, Math.abs(a[0]) < .8 ? [1, 0, 0] : [0, 1, 0]), Math.PI); return norm4([...cross(a, b), 1 + d]); };

const ROMAN = 2.15, BIG = .95, TUBE = .47, HALF = unit([.31, .52, .8]);
const dirs = []; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) if (x || y || z) dirs.push(unit([x, y, z]));
const lobes = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(unit);
// put: 二つの目盛りから位置と向きを出す。spots: くっつける場所。neck: つなぎ目の太さ。reach, deep: 形を変えてよい範囲。away: 場所どうしの間隔
export const KINDS = {
  sphere: { size: 1, chi: 2, twist: false, neck: .5, reach: .84, deep: .62, away: .35, grid: [72, 120], put(a, b) { const t = a * Math.PI, f = b * TAU, n = [Math.sin(t) * Math.cos(f), Math.cos(t), Math.sin(t) * Math.sin(f)]; return [n, n]; }, spots: dirs.map(n => ({ q: n, n })) },
  ring: { size: 1.42, chi: 0, twist: false, neck: .31, reach: .425, deep: .36, away: .55, grid: [160, 64], put(a, b) { const u = a * TAU, v = b * TAU, r = BIG + TUBE * Math.cos(v); return [[r * Math.cos(u), r * Math.sin(u), TUBE * Math.sin(v)], [Math.cos(v) * Math.cos(u), Math.cos(v) * Math.sin(u), Math.sin(v)]]; }, spots: Array.from({ length: 16 }, (_, i) => { const n = [Math.cos(i * TAU / 16), Math.sin(i * TAU / 16), 0]; return { q: mul(n, BIG + TUBE), n }; }) },
  // 射影平面（ローマ曲面）。球面の半分だけを写すと、ちょうど一枚になる
  flip: { size: 1.24, chi: 1, twist: true, neck: .38, reach: .58, deep: .5, away: .5, grid: [84, 168], put(a, b) {
    const t = a * Math.PI / 2, f = b * TAU, e = unit(cross(HALF, [1, 0, 0])), g = cross(HALF, e), c = add(mul(HALF, Math.cos(t)), add(mul(e, Math.sin(t) * Math.cos(f)), mul(g, Math.sin(t) * Math.sin(f)))), D = w => [c[1] * w[2] + w[1] * c[2], c[2] * w[0] + w[2] * c[0], c[0] * w[1] + w[0] * c[1]], x = unit(cross(c, Math.abs(c[0]) < .8 ? [1, 0, 0] : [0, 1, 0])); return [mul([c[1] * c[2], c[2] * c[0], c[0] * c[1]], ROMAN), unit(cross(D(x), D(cross(c, x))))];
  }, spots: lobes.map(n => ({ q: mul(n, ROMAN / Math.sqrt(3)), n })) }
};
export function mesh(kind) {
  const K = KINDS[kind], [A, B] = K.grid, data = [], idx = [];
  for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) { const [p, n] = K.put(i / A, j / B); data.push(...p, ...n); }
  for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const k = i * (B + 1) + j; idx.push(k, k + 1, k + B + 1, k + 1, k + B + 2, k + B + 1); }
  return { data: new Float32Array(data), idx: new Uint32Array(idx) };
}
// 群れ: {q, p, list: [{kind, q, p, joints: [{spot, link}]}]}。list の中の q, p は群れの中での向きと位置
export const alone = (kind, p, q = [0, 0, 0, 1]) => ({ p, q, list: [{ kind, q: [0, 0, 0, 1], p: [0, 0, 0], joints: [] }] });
export const where = (g, b) => ({ q: qmul(g.q, b.q), p: add(g.p, turn(g.q, b.p)) });
export const radius = g => Math.max(...g.list.map(b => len(b.p) + KINDS[b.kind].size));
// 縦の広がり。泡は縦の軸で回るので、横は radius のまま
export const tall = g => Math.max(...g.list.map(b => Math.abs(turn(g.q, b.p)[1]) + KINDS[b.kind].size));
const world = (g, b, s) => { const w = where(g, b); return { q: add(w.p, turn(w.q, s.q)), n: turn(w.q, s.n) }; };
const open = (b, s) => b.joints.every(j => dot(j.spot.n, s.n) < KINDS[b.kind].away);
// 群れ a を b の場所に合わせて置く。gap はつなぎ目のすきま
export function pose(a, ab, as, b, bb, bs, gap, q = null) {
  const B = world(b, bb, bs); if (!q) q = qmul(between(turn(a.q, turn(ab.q, as.n)), mul(B.n, -1)), a.q);
  return { q, p: sub(add(B.q, mul(B.n, gap)), turn(q, add(ab.p, turn(ab.q, as.q)))) };
}
// いちばん無理なく向き合える組み合わせを選ぶ
export function choose(a, b) {
  let best = null;
  for (const ab of a.list) for (const bb of b.list) {
    const wa = where(a, ab), wb = where(b, bb), d = sub(wb.p, wa.p), far = len(d) - KINDS[ab.kind].size - KINDS[bb.kind].size, extra = (x, w, v) => x.kind === "sphere" ? [(n => ({ q: n, n }))(turn(qinv(w.q), unit(v)))] : [];
    for (const as of [...extra(ab, wa, d), ...KINDS[ab.kind].spots]) if (open(ab, as)) for (const bs of [...extra(bb, wb, mul(d, -1)), ...KINDS[bb.kind].spots]) if (open(bb, bs)) {
      const to = pose(a, ab, as, b, bb, bs, .1); let bad = 0;
      for (const x of a.list) { const w = where(to, x); for (const y of b.list) if (x !== ab || y !== bb) { const o = KINDS[x.kind].size + KINDS[y.kind].size - len(sub(w.p, where(b, y).p)); if (o > 0) bad += o * 20; } }
      const c = Math.abs(to.q.reduce((s, x, i) => s + x * a.q[i], 0)), cost = bad + Math.max(0, far) * 6 + len(sub(to.p, a.p)) + len(sub(to.p, b.p)) * 1.4 + Math.acos(Math.min(1, c)) * 1.2 + Math.abs(to.p[2] - a.p[2]) * .6;
      if (!best || cost < best.cost) best = { cost, bad, ab, as, bb, bs, q: to.q };
    }
  }
  return best;
}
// つなぎ目の、時刻ごとの形。t は触れてからの秒
export const BURST = .8;
const ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
export function link(neck, t, calm) {
  const s = ease(t / .42), x = Math.max(0, t - BURST), k = 1 - Math.exp(-(calm ? 9 : 5.2) * x) * (calm ? 1 : Math.cos(17 * x)), inner = Math.max(.002, neck * .88 * s), r = inner * (1 - .1 * s);
  return { inner, r: r + (neck - r) * k * (x > 0), m: 1 - .3 * s - .7 * s * k * (x > 0), e: s, z: -.085 * s + .205 * k * (x > 0), hole: Math.min(1.05, x / .13), flash: x > 0 ? Math.exp(-x * 4.5) : .22 * s * Math.sin(Math.min(1, t / BURST) * Math.PI) };
}
// 膜の変形。画面の計算と同じ式（film.js の bend）
export function bend(p, spot, K, L) {
  const d = sub(p, spot.q), a = dot(d, spot.n), l = sub(d, mul(spot.n, a)), o = len(l); if (a < -K.deep || o > K.reach) return p; const D = K.reach - L.inner, t = Math.max(-.35, (o - L.inner) / D), t2 = t * t, t3 = t2 * t;
  const R = L.r * (1 - 3 * t2 + 2 * t3) + L.m * D * (t - 2 * t2 + t3) + K.reach * (3 * t2 - 2 * t3) + D * (t3 - t2), A = a + L.e * (L.z - a) * (1 - t) * (1 - t); return add(add(spot.q, mul(spot.n, A)), mul(l, R / Math.max(o, 1e-5)));
}
export function merge(a, b) {
  const inv = qinv(b.q); for (const x of a.list) { const w = where(a, x); b.list.push({ ...x, q: qmul(inv, w.q), p: turn(inv, sub(w.p, b.p)) }); }
  const c = mul(b.list.reduce((s, x) => add(s, x.p), [0, 0, 0]), 1 / b.list.length); b.list.forEach(x => { x.p = sub(x.p, c); }); b.p = add(b.p, turn(b.q, c)); return b;
}
