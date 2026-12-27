import test from "node:test"; import assert from "node:assert/strict"; import { Bubble, SHAPES, dot, sub, cross, len } from "./model.js";
const chi = { sphere: 2, ring: 0, seven: 0, flip: 1 }; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const closed = b => { for (const [k, l] of b.edges()) assert.equal(l.length, 2, b.kind + " " + k); };
const twist = b => { const s = [1], q = [0], es = [...b.edges().values()]; let two = true; while (q.length) { const i = q.pop(); for (const l of es) for (const [[f, a], [g, c]] of [l, [l[1], l[0]]]) if (f === i) { const w = s[i] * (b.faces[f][a].v === b.faces[g][c].v ? -1 : 1); if (s[g] === undefined) { s[g] = w; q.push(g); } else if (s[g] !== w) two = false; } } return !two; };
for (const few of [true, false]) for (const kind in SHAPES) test(kind + (few ? " 少" : ""), () => {
  const b = new Bubble(kind, few); closed(b); assert.equal(b.count.chi, chi[kind]); assert.equal(twist(b), kind === "flip");
  b.faces.forEach(f => f.forEach(q => assert(len(sub(b.S.put(q.c), b.at[q.v])) < 1e-9)));
  if (kind === "flip" && few) for (const f of b.faces) if (f.length === 4) { const p = f.map(q => b.flat[q.v]); assert(Math.abs(dot(cross(sub(p[1], p[0]), sub(p[2], p[0])), sub(p[3], p[0]))) < 1e-9); const s = p.map((x, i) => len(sub(x, p[(i + 1) % 4]))); assert(Math.max(...s) - Math.min(...s) < 1e-9); }
  for (let k = 0; k < 50; k++) { const i = Math.floor(rnd() * b.faces.length), f = b.faces[i], w = f.map(() => .1 + rnd()), t = w.reduce((x, y) => x + y); let c = f[0].c.map((_, j) => f.reduce((s, q, m) => s + q.c[j] * w[m] / t, 0)); b.put(i, b.S.mid(c)); closed(b); assert.equal(b.count.chi, chi[kind]); assert.equal(twist(b), kind === "flip"); b.faces.forEach(f => f.forEach(q => assert(len(sub(b.S.put(q.c), b.at[q.v])) < 1e-6))); }
  const m = b.mesh(); assert(m.data.every(Number.isFinite)); assert.equal(m.cover.length * 16, m.data.length);
});
