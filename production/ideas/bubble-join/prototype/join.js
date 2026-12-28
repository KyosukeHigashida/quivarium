// 二つの泡を、触れた場所の丸い窓でつなぐ
import { Surface } from "./surface.js";
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const at = (X, i) => [X[i * 3], X[i * 3 + 1], X[i * 3 + 2]];
export const frame = n => { const a = Math.abs(n[0]) < .8 ? [1, 0, 0] : [0, 1, 0], d = dot(a, n), x = sub(a, n.map(v => v * d)), l = Math.hypot(...x), u = x.map(v => v / l); return [u, [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]]; };
// s を、点 q で向き n に開く用意をする。x, y は輪の目盛りの向き（相手と同じものを渡す）
export function cut(s, q, n, x, y, inner, reach, K, deep = .62, seed = -1) {
  const { X, F } = s, nb = Array.from({ length: s.n }, () => []); for (const e of s.E.keys()) { const a = Math.floor(e / 65536), b = e % 65536; nb[a].push(b); nb[b].push(a); }
  const L = i => { const d = sub(at(X, i), q); return [dot(d, x), dot(d, y), dot(d, n)]; }; let v0 = 0, best = 1e9; if (seed >= 0) v0 = seed; else for (let i = 0; i < s.n; i++) { const d = Math.hypot(...sub(at(X, i), q)); if (d < best) { best = d; v0 = i; } }
  const flood = r => { const g = new Set([v0]), l = [v0]; while (l.length) for (const j of nb[l.pop()]) { if (g.has(j)) continue; const p = L(j); if (Math.hypot(p[0], p[1]) < r && p[2] > -reach) { g.add(j); l.push(j); } } return g; };
  const gone = flood(inner * 1.22), keep = [], drop = []; for (let t = 0; t < F.length; t += 3) (gone.has(F[t]) || gone.has(F[t + 1]) || gone.has(F[t + 2]) ? drop : keep).push([F[t], F[t + 1], F[t + 2]]);
  // 窓の縁
  const m = new Map(); for (const f of drop) for (let k = 0; k < 3; k++) { const a = f[k], b = f[(k + 1) % 3], e = a < b ? a + "," + b : b + "," + a; m.set(e, (m.get(e) || 0) + 1); } const next = new Map(); for (const [e, c] of m) if (c === 1) { const [a, b] = e.split(",").map(Number); for (const [i, j] of [[a, b], [b, a]]) next.set(i, [...(next.get(i) || []), j]); }
  if (new Set(drop.flat()).size - m.size + drop.length !== 1) return null; // 切りぬくのは、穴のない円板だけ
  const loop = [next.keys().next().value]; while (loop.length <= next.size) { const c = next.get(loop.at(-1)).find(i => i !== loop.at(-2)); if (c === loop[0]) break; loop.push(c); } if (loop.length !== next.size || [...next.values()].some(l => l.length !== 2)) return null;
  const height = (a, b) => { let r = 0, far = 1e9; for (const f of drop) { const P = f.map(L), D = (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[2][0] - P[0][0]) * (P[1][1] - P[0][1]), u = ((a - P[0][0]) * (P[2][1] - P[0][1]) - (P[2][0] - P[0][0]) * (b - P[0][1])) / D, v = ((P[1][0] - P[0][0]) * (b - P[0][1]) - (a - P[0][0]) * (P[1][1] - P[0][1])) / D, o = Math.max(-u, -v, u + v - 1); if (o < far) { far = o; r = P[0][2] + u * (P[1][2] - P[0][2]) + v * (P[2][2] - P[0][2]); } } return r; };
  const put = (r, k, c = K) => { const a = r * Math.cos(k / c * 2 * Math.PI), b = r * Math.sin(k / c * 2 * Math.PI), h = height(a, b); return [0, 1, 2].map(d => q[d] + x[d] * a + y[d] * b + n[d] * h); };
  // 番号を詰めて、輪 0..K-1 を先頭に置く
  const id = new Map(), Y = []; for (let k = 0; k < K; k++) Y.push(...put(inner, k)); let c = K; const used = new Set(keep.flat()); for (let i = 0; i < s.n; i++) if (used.has(i)) { id.set(i, c++); Y.push(...at(X, i)); } const G = keep.flatMap(f => f.map(i => id.get(i)));
  let lp = loop.map(i => ({ i: id.get(i), a: (Math.atan2(L(i)[1], L(i)[0]) / (2 * Math.PI) + 1) % 1 })); const turn = lp.reduce((t, p, k) => { let d = lp[(k + 1) % lp.length].a - p.a; d -= Math.round(d); return t + d; }, 0); if (turn < 0) lp.reverse(); const o = lp.reduce((b, p, k) => p.a < lp[b].a ? k : b, 0); lp = [...lp.slice(o), ...lp.slice(0, o)];
  let i = 0, j = 0; for (let k = 1; k < lp.length; k++) lp[k].a -= Math.round(lp[k].a - lp[k - 1].a); const M = lp.length, ai = k => lp[k % M].a + Math.floor(k / M), aj = k => k / K; while (i < M || j < K) { const a = lp[i % M].i, b = j % K; if (j >= K || (i < M && ai(i + 1) - aj(j) < aj(j + 1) - ai(i))) { G.push(a, lp[(i + 1) % M].i, b); i++; } else { G.push(a, (j + 1) % K, b); j++; } }
  const near = flood(reach); for (const i of near) if (L(i)[2] < -deep * reach) return null;
  // 窓そのもの
  const cap = [], C = [], rings = 4; for (let r = 0; r <= rings; r++) for (let k = 0; k < K; k++) cap.push(...put(inner * (1 - r / rings) + 1e-4, k)); for (let r = 0; r < rings; r++) for (let k = 0; k < K; k++) { const a = r * K + k, b = r * K + (k + 1) % K; C.push(a, b, a + K, b, b + K, a + K); }
  const soft = [...Array(K).keys(), ...[...near].filter(v => id.has(v)).map(v => id.get(v))];
  const tag = new Array(Y.length / 3).fill(0); for (const [i, j] of id) tag[j] = s.tag[i]; for (const j of soft) if (tag[j] === 2) tag[j] = 0; if (near.size && [...near].some(i => s.tag[i] === 1)) for (let k = 0; k < K; k++) tag[k] = 1;
  const from = new Array(Y.length / 3).fill(-1); for (const [i, j] of id) from[j] = i;
  return { from, X: Float64Array.from(Y), F: G, tag, cap: Float64Array.from(cap), C, soft, q, n, inner, reach, K };
}
// つなぎ目の形 l に合わせて、窓のまわりを曲げる
export function bend(c, X, l, list) {
  const out = Float64Array.from(X), { q, n, reach, inner } = c, one = i => { const d = sub(at(X, i), q), a = dot(d, n), w = [d[0] - a * n[0], d[1] - a * n[1], d[2] - a * n[2]], o = Math.hypot(...w); if (o > reach) return; let R, A; if (o <= inner + 1e-9) { R = o / inner * l.r; A = a + l.e * (l.z - a); } else { const D = reach - inner, t = (o - inner) / D, u = t * t, v = u * t; R = l.r * (1 - 3 * u + 2 * v) + l.m * D * (t - 2 * u + v) + reach * (3 * u - 2 * v) + D * (v - u); A = a + l.e * (l.z - a) * (1 - t) * (1 - t); } for (let k = 0; k < 3; k++) out[i * 3 + k] = q[k] + n[k] * A + w[k] * R / Math.max(o, 1e-6); };
  if (list) list.forEach(one); else for (let i = 0; i < X.length / 3; i++) one(i); return out;
}
// 曲げた二つを、輪で縫い合わせる
export function sew(a, XA, b, XB) { const K = a.K, X = [...XA], nA = XA.length / 3; for (let i = K * 3; i < XB.length; i++) X.push(XB[i]); return new Surface(Float64Array.from(X), [...a.F, ...b.F.map(i => i < K ? i : i - K + nA)], [...a.tag.map((t, i) => i < K ? Math.max(t, b.tag[i]) : t), ...b.tag.slice(K)]); }
