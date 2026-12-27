import { KINDS, BURST, add, sub, mul, dot, cross, len, unit, turn, qmul, spin, slerp, alone, where, radius, tall, pose, choose, link, merge } from "./model.js"; import { film } from "./film.js";
const $ = id => document.getElementById(id), canvas = $("stage"), paint = film(canvas), calm = matchMedia("(prefers-reduced-motion: reduce)"), now = () => performance.now() / 1000;
const NAMES = { sphere: "まる", ring: "うきわ", flip: "裏返る泡" }, LENS = .30, MAX = 7;
const LOOK = { sphere: [0, 0, 0, 1], ring: qmul(spin([1, 0, 0], -.75), spin([0, 0, 1], .2)), flip: qmul(spin([0, 1, 0], .5), spin([1, 0, 0], .35)) };
let groups = [], joining = null, high = 2.6, last = now(), held = null, whirl = 0;
$("nogl").hidden = !!paint;
const total = () => groups.reduce((s, g) => s + g.list.length, 0), aspect = () => canvas.clientWidth / (canvas.clientHeight || 1);
function goal() { const a = aspect(), wide = Math.max(...groups.map(radius)), up = Math.max(...groups.map(tall)); return Math.max(1.9, 1.7 / a, up * 1.08, wide * 1.06 / a, Math.sqrt(groups.reduce((s, g) => s + radius(g) * tall(g), 0) * 1.65 / a)); }
function born(kind, p) { const g = alone(kind, p, LOOK[kind]); g.v = [0, 0, 0]; g.age = now(); groups.push(g); return g; }
function start() { joining = held = null; groups = []; const wide = aspect() > 1.15; born("ring", wide ? [-2.7, .1, 0] : [-.7, 1.5, 0]); born("sphere", wide ? [.1, .15, 0] : [.9, -.1, 0]); born("flip", wide ? [2.6, -.05, 0] : [-.6, -1.7, 0]); high = goal(); say(); }
function say() {
  document.querySelectorAll("[data-kind]").forEach(b => { b.disabled = total() >= MAX; });
  const what = g => Object.keys(NAMES).map(k => [k, g.list.filter(b => b.kind === k).length]).filter(x => x[1]).map(([k, n]) => NAMES[k] + (n > 1 ? n + "つ" : "")).join("と") + (g.list.length > 1 ? "がつながった泡" : "");
  canvas.setAttribute("aria-label", `ただよう泡が${groups.length}つ。${groups.map(what).join("、")}。Enterで、近い二つがくっつきます。左右の矢印キーで回ります。`);
}
$("add").onclick = e => { const k = e.target.closest("[data-kind]")?.dataset.kind; if (!k || total() >= MAX) return; const a = aspect(); let best = null; for (let i = 0; i < 40; i++) { const f = i * 2.4, p = [high * a * .85 * Math.sqrt(i / 40) * Math.cos(f), high * .85 * Math.sqrt(i / 40) * Math.sin(f), 0], room = Math.min(9, ...groups.map(g => len(sub(g.p, p)) - radius(g))); if (!best || room > best.room) best = { room, p }; } born(k, best.p); say(); };
$("again").onclick = start;
$("why").onclick = () => { const p = $("guide"), open = p.hidden; p.hidden = !open; $("why").setAttribute("aria-expanded", open); if (open && innerWidth < 900) p.scrollIntoView({ behavior: calm.matches ? "auto" : "smooth", block: "nearest" }); };
// a を動かして b にくっつける
function join(a, b) {
  const c = choose(a, b); if (!c) return false; const L = { neck: Math.min(KINDS[c.ab.kind].neck, KINDS[c.bb.kind].neck), t: -1 };
  joining = { a, b, ...c, L, p0: a.p, q0: a.q, t: 0 }; c.ab.joints.push({ spot: c.as, link: L }); c.bb.joints.push({ spot: c.bs, link: L }); if (held) held.g = null; return true;
}
const APPROACH = .38, DONE = 2.1;
function near(a) { let best = null; for (const b of groups) if (b !== a) for (const x of a.list) for (const y of b.list) { const d = len(sub(where(a, x).p, where(b, y).p)) - KINDS[x.kind].size - KINDS[y.kind].size; if (!best || d < best.d) best = { b, d }; } return best; }
function step(dt, t) {
  if (joining) {
    const j = joining; j.t += dt; const s = Math.min(1, j.t / APPROACH), k = s * s * (3 - 2 * s), T = Math.max(0, j.t - APPROACH), z = link(j.L.neck, T, calm.matches).z, to = pose(j.a, j.ab, j.as, j.b, j.bb, j.bs, 2 * z, j.q);
    if (s >= 1) j.L.t = T; j.a.q = slerp(j.q0, j.q, k); j.a.p = add(mul(j.p0, 1 - k), mul(to.p, k)); j.b.v = [0, 0, 0];
    if (T > DONE) { groups = groups.filter(g => g !== j.a); merge(j.a, j.b); joining = null; say(); }
  }
  const a = aspect(), h = goal(); high += (h - high) * (1 - Math.exp(-2.2 * dt)); whirl *= Math.exp(-3 * dt);
  for (const g of groups) {
    const busy = joining && (g === joining.a || g === joining.b), mine = held?.g === g;
    if (!busy) g.q = qmul(spin([0, 1, 0], (whirl + (calm.matches ? 0 : .13)) * dt), g.q);
    if (mine) { const to = held.to; g.p = add(g.p, mul(sub(to, g.p), 1 - Math.exp(-18 * dt))); g.v = [0, 0, 0]; continue; }
    if (joining?.a === g) continue;
    let f = mul(g.p, groups.length === 1 ? -3 : -.12); f[2] = -2 * g.p[2]; const R = radius(g), wx = Math.max(0, high * a - R * 1.02), wy = Math.max(0, high - tall(g) * 1.02); for (const [i, w] of [[0, wx], [1, wy]]) if (Math.abs(g.p[i]) > w) f[i] -= (g.p[i] - Math.sign(g.p[i]) * w) * 9;
    for (const o of groups) if (o !== g && held?.g !== o && !(joining && (o === joining.a || o === joining.b) && busy)) { const d = sub(g.p, o.p), l = len(d) || 1, gap = (R + radius(o)) * .98 + .12 - l; if (gap > 0) f = add(f, mul(d, gap * 5 / l)); }
    g.v = mul(add(g.v, mul(f, dt)), Math.exp(-2.6 * dt)); g.p = add(g.p, mul(g.v, dt));
  }
  if (held?.g && !joining && held.moved) { const n = near(held.g); if (n && n.d < .12) join(held.g, n.b); }
}
// 画面と泡の場所
const far = () => high / LENS;
function camera() { const f = far(), a = aspect(), n = 1, z = 60, M = new Float32Array(16); M[0] = 1 / (LENS * a); M[5] = 1 / LENS; M[10] = -(z + n) / (z - n); M[11] = -1; M[14] = -(2 * z * n) / (z - n) + f * (z + n) / (z - n); M[15] = f; return { M, eye: [0, 0, f] }; }
const spot = e => { const b = canvas.getBoundingClientRect(); return [((e.clientX - b.left) / b.width * 2 - 1) * high * aspect(), (1 - (e.clientY - b.top) / b.height * 2) * high, 0]; };
function under(p) { let best = null; for (const g of groups) if (!joining || (g !== joining.a && g !== joining.b)) for (const b of g.list) { const w = where(g, b).p, d = Math.hypot(w[0] - p[0], w[1] - p[1]) / KINDS[b.kind].size; if (d < 1.08 && (!best || d < best.d)) best = { d, g }; } return best?.g; }
canvas.addEventListener("touchstart", e => { if (under(spot(e.touches[0]))) e.preventDefault(); }, { passive: false });
canvas.addEventListener("pointerdown", e => { if (held) return; const p = spot(e), g = under(p); held = { id: e.pointerId, g, off: g ? sub(g.p, p) : null, to: g?.p, x: e.clientX, moved: 0 }; canvas.setPointerCapture(e.pointerId); canvas.classList.add("hold"); });
canvas.addEventListener("pointermove", e => { if (held?.id !== e.pointerId) { if (!held) canvas.style.cursor = under(spot(e)) ? "grab" : "ew-resize"; return; } const dx = e.clientX - held.x; held.x = e.clientX; held.moved += Math.abs(dx) + Math.abs(e.movementY || 0); if (held.g) { held.to = add(spot(e), held.off); held.to[2] = 0; } else if (!held.off) { groups.forEach(g => { if (!joining || (g !== joining.a && g !== joining.b)) g.q = qmul(spin([0, 1, 0], dx * .009), g.q); }); whirl = dx * .25; } });
const drop = e => { if (held?.id === e.pointerId) { held = null; canvas.classList.remove("hold"); } }; canvas.addEventListener("pointerup", drop); canvas.addEventListener("pointercancel", drop);
canvas.addEventListener("keydown", e => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { whirl = e.key === "ArrowLeft" ? -2.4 : 2.4; e.preventDefault(); } else if (e.key === "Enter" && !joining && groups.length > 1) { let best = null; for (const g of groups) { const n = near(g); if (!best || n.d < best.d) best = { ...n, g }; } const [a, b] = best.g.list.length <= best.b.list.length ? [best.g, best.b] : [best.b, best.g]; join(a, b); } });
const mat = q => [1, 0, 0, 0, 1, 0, 0, 0, 1].reduce((m, _, i) => i % 3 ? m : [...m, ...turn(q, [+(i === 0), +(i === 3), +(i === 6)])], []);
function frame() {
  const t = now(), dt = Math.min(.05, Math.max(0, t - last)); last = t; if (document.hidden) return; for (let i = 0, n = Math.max(1, Math.ceil(dt / .017)); i < n; i++) step(dt / n, t);
  const bubbles = [], walls = [];
  // つながった直後は、全体がぷるんと伸び縮みする
  let S = p => p, SM = m => m; if (joining?.L.t > BURST && !calm.matches) { const j = joining, x = j.L.t - BURST, w = where(j.b, j.bb), c = add(w.p, turn(w.q, j.bs.q)), n = turn(w.q, j.bs.n), e = .10 * Math.exp(-3.6 * x) * Math.sin(13 * x), f = v => add(mul(v, 1 - e * .5), mul(n, dot(v, n) * e * 1.5)); S = p => add(c, f(sub(p, c))); SM = m => [0, 3, 6].flatMap(i => f(m.slice(i, i + 3))); }
  for (const g of groups) { const busy = joining && (g === joining.a || g === joining.b), grow = calm.matches ? 1 : 1 - Math.exp(-7 * (t - g.age)) * Math.cos(11 * (t - g.age));
    for (const b of g.list) { const w = where(g, b), m = mat(w.q).map(x => x * Math.max(.02, grow)), links = b.joints.map(j => { const l = link(j.link.neck, j.link.t < 0 ? 0 : j.link.t, calm.matches); return { ...l, q: j.spot.q, n: j.spot.n }; });
      bubbles.push({ kind: b.kind, Q: busy ? SM(m) : m, at: busy ? S(w.p) : w.p, lift: held?.g === g ? 1 : 0, links }); } }
  if (joining && joining.L.t > 0 && joining.L.t < BURST + .14) { const j = joining, l = link(j.L.neck, j.L.t, calm.matches), w = where(j.b, j.bb), n = turn(w.q, j.bs.n), x = unit(cross(n, Math.abs(n[0]) < .8 ? [1, 0, 0] : [0, 1, 0])); walls.push({ c: S(add(add(w.p, turn(w.q, j.bs.q)), mul(n, l.z))), x, y: cross(n, x), n, r: l.r, hole: j.L.t > BURST ? l.hole : 0, glow: l.flash }); }
  paint?.({ ...camera(), now: t, calm: calm.matches ? 1 : 0, bubbles, walls });
}
start(); (function loop() { frame(); requestAnimationFrame(loop); })();
