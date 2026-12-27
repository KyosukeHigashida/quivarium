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
