import test from "node:test"; import assert from "node:assert/strict";
import { alone, plan, unite, task, turn, add, dot, gap, link, STILL } from "./model.js"; import { Surface, settle } from "./surface.js";
const CHI = { sphere: 2, ring: 0, flip: 1 };
const open = s => { let k = 0; for (const e of s.E.values()) if (e[1] < 0) k++; return k; };
const run = g => { let f, n = 0; for (f of settle(Surface, task(g.s))) n++; const s = new Surface(Float64Array.from(f.B), [...f.F], f.tag); return { ...g, s, n }; };
const box = s => { const c = [0, 0, 0]; for (let i = 0; i < s.X.length; i++) c[i % 3] += s.X[i] / s.n; let lo = 9, hi = 0; for (let i = 0; i < s.X.length; i += 3) { const r = Math.hypot(s.X[i] - c[0], s.X[i + 1] - c[1], s.X[i + 2] - c[2]); lo = Math.min(lo, r); hi = Math.max(hi, r); } return [lo, hi]; };
const join = (a, b) => { const j = plan(a, b); assert.ok(j, "窓が切れる"); return unite(j); };
const sane = (g, kinds) => { assert.equal(open(g.s), 0); assert.equal(g.s.chi, kinds.reduce((s, k) => s + CHI[k] - 2, 2)); assert.equal(g.s.two, !kinds.includes("flip")); assert.ok(g.s.X.every(Number.isFinite)); };
for (const [x, y] of [["sphere", "sphere"], ["sphere", "ring"], ["ring", "ring"], ["sphere", "flip"], ["ring", "flip"], ["flip", "flip"]]) test(`${x} と ${y} がつながり、落ちついても種類が変わらない`, () => {
  const a = alone(x, [-2, .2, 0], [.1, .2, .3, .927]), b = alone(y, [1.5, 0, 0]), g = join(a, b); sane(g, [x, y]); const e = run(g); sane(e, [x, y]);
  const [lo, hi] = box(e.s); console.log(x, y, "steps", e.n, "n", e.s.n, "r", lo.toFixed(2), hi.toFixed(2)); if (x === "sphere" && y === "sphere") assert.ok(hi / lo < 1.04, "まるに戻る"); assert.ok(hi < 3.2);
});
test("落ちついた泡にも続けてくっつけられる", () => { let g = alone("sphere", [0, 0, 0]); const all = ["sphere"]; for (const k of ["ring", "flip", "ring", "flip", "sphere", "ring"]) { all.push(k); const f = all.length * 1.3; g = run(join(g, alone(k, add(g.p, [4 * Math.cos(f), 4 * Math.sin(f), 0]), [.3, .1, .2, .927]))); sane(g, all); g.R = box(g.s)[1]; console.log(all.length, g.n, g.s.n, g.R.toFixed(2)); } });
test("近さは、離れていれば正、重なれば 0", () => { const a = alone("sphere", [0, 0, 0]); assert.ok(gap(a, alone("sphere", [2.5, 0, 0])) > .3); assert.equal(gap(a, alone("sphere", [.4, 0, 0])), 0); });
test("ふるえは STILL までにおさまる", () => { const a = link(.4, STILL), b = link(.4, 99); assert.ok(Math.abs(a.r - b.r) < .001 && Math.abs(a.z - b.z) < .001); });
import { brew, pour, become } from "./model.js";
const calmed = g => { let f; for (f of settle(Surface, task(g.s))); const par = Array.from(f.from, i => i < 0 ? null : g.par?.[i] ?? null), core = f.tag.includes(2); return { ...g, R: 3, par: core ? par.map((o, i) => f.tag[i] === 2 ? o : { rest: true }) : par, s: new Surface(Float64Array.from(f.B), [...f.F], core ? f.tag.map(() => 2) : f.tag) }; };
const far = m => { let l = 0; for (let t = 0; t < m.F.length; t += 3) for (let e = 0; e < 3; e++) { const i = m.F[t + e] * 3, j = m.F[t + (e + 1) % 3] * 3; l = Math.max(l, Math.hypot(m.B[i] - m.B[j], m.B[i + 1] - m.B[j + 1], m.B[i + 2] - m.B[j + 2])); } return l; };
const finish = (g, kinds) => { sane(g, kinds); if (!g.pair) return calmed(g); const m = pour(Surface, brew(g)); assert.ok([...m.B, ...m.A].every(Number.isFinite)); assert.ok(m.tag.length < 14000, "点の数 " + m.tag.length); const l = far(m); console.log(kinds.join(), "pour", m.tag.length, l.toFixed(2)); become(g, m); g.s = new Surface(Float64Array.from(m.B), [...m.F], m.tag); g.R = 3; sane(g, kinds); return m.tag.some(t => t !== 2) ? calmed(g) : g; };
for (const list of [["flip", "flip"], ["sphere", "flip", "flip"], ["flip", "sphere", "sphere", "flip", "ring", "sphere"], ["ring", "flip", "flip", "flip", "flip"], ["flip", "flip", "flip", "ring", "flip", "flip", "flip"], ["ring", "flip", "ring", "flip", "sphere", "flip", "flip"]]) for (const e of [0, 1]) test(`クラインの壺: ${list} ${e}`, () => {
  let g = alone(list[0], [0, 0, 0], [.1, .2 + e, .3, .9].map((v, _, a) => v / Math.hypot(...a))), done = [list[0]], pours = 0; for (const k of list.slice(1)) { done.push(k); const f = done.length * 1.9 + e; g = join(g, alone(k, add(g.p, [5 * Math.cos(f), 5 * Math.sin(f), 0]), [.3, .1, .2, .927])); pours += !!g.pair; g = finish(g, done); } assert.equal(pours, Math.floor(list.filter(k => k === "flip").length / 2));
});
