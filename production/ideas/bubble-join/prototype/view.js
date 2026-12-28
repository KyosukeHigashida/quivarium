import { BURST, FORM, STILL, add, sub, mul, dot, cross, len, turn, qmul, spin, slerp, between, alone, reach, tall, gap, plan, meet, halves, unite, link, task, brew, pour, become, round } from "./model.js"; import { Surface, settle } from "./surface.js"; import { film, load } from "./film.js";
const $ = id => document.getElementById(id), canvas = $("stage"), paint = film(canvas), calm = matchMedia("(prefers-reduced-motion: reduce)"), now = () => performance.now() / 1000;
const NAMES = { sphere: "まる", ring: "うきわ", flip: "裏返る泡" }, LENS = .30, MAX = 7, NEAR = .34, SPACE = .5;
const LOOK = { sphere: [0, 0, 0, 1], ring: qmul(spin([1, 0, 0], -.75), spin([0, 0, 1], .2)), flip: qmul(spin([0, 1, 0], .5), spin([1, 0, 0], .35)) };
let groups = [], joining = null, high = 2.6, last = now(), held = null, whirl = 0, tilt = 0;
$("nogl").hidden = !!paint;
const total = () => groups.reduce((s, g) => s + g.kinds.length, 0), aspect = () => canvas.clientWidth / (canvas.clientHeight || 1), busy = g => joining && !joining.g && (g === joining.a || g === joining.b);
function goal() { const a = aspect(), wide = Math.max(...groups.map(g => g.R)), up = Math.max(...groups.map(g => g.tall)); return Math.max(1.9, 1.7 / a, up * 1.08, wide * 1.06 / a, Math.sqrt(groups.reduce((s, g) => s + (g.R + .2) * (g.tall + .2), 0) * 1.65 / a)); }
function enter(g) { g.v = [0, 0, 0]; g.age = now(); g.tall = tall(g); g.mesh = load({}, g.s.X, g.s.F); groups.push(g); return g; }
const born = (kind, p) => enter(alone(kind, p, LOOK[kind]));
function leave(g) { g.flow?.stop(); g.flow = null; paint?.free(g.mesh); groups = groups.filter(x => x !== g); }
function start() { joining?.parts?.forEach(m => paint?.free(m)); [...groups].forEach(leave); joining = held = later = null; const wide = aspect() > 1.15; born("ring", wide ? [-2.9, .1, 0] : [-.7, 1.7, 0]); born("sphere", wide ? [.1, .15, 0] : [.9, -.1, 0]); born("flip", wide ? [2.8, -.05, 0] : [-.6, -1.9, 0]); high = goal(); say(); }
function say() {
  document.querySelectorAll("[data-kind]").forEach(b => { b.disabled = total() >= MAX; });
  const what = g => Object.keys(NAMES).map(k => [k, g.kinds.filter(b => b === k).length]).filter(x => x[1]).map(([k, n]) => NAMES[k] + (n > 1 ? n + "つ" : "")).join("と") + (g.kinds.length > 1 ? "がつながった泡" : "");
  canvas.setAttribute("aria-label", `ただよう泡が${groups.length}つ。${groups.map(what).join("、")}。Enterで、近い二つがくっつきます。左右の矢印キーで回ります。`);
}
$("add").onclick = e => { const k = e.target.closest("[data-kind]")?.dataset.kind; if (!k || total() >= MAX) return; const a = aspect(); let best = null; for (let i = 0; i < 40; i++) { const f = i * 2.4, p = [high * a * .85 * Math.sqrt(i / 40) * Math.cos(f), high * .85 * Math.sqrt(i / 40) * Math.sin(f), 0], room = Math.min(9, ...groups.map(g => len(sub(g.p, p)) - g.R)); if (!best || room > best.room) best = { room, p }; } born(k, best.p); say(); };
$("again").onclick = start;
$("why").onclick = () => { const p = $("guide"), open = p.hidden; p.hidden = !open; $("why").setAttribute("aria-expanded", open); if (open && innerWidth < 900) p.scrollIntoView({ behavior: calm.matches ? "auto" : "smooth", block: "nearest" }); };
// 落ちつく計算は別の Worker で先に進めておき、こまを貯める。使えない端末では、足りない分だけその場で計算する
let source; function flow(g) {
  const frames = [], job = g.pair ? brew(g) : task(g.s); let done = false, w = null, it = null; const local = () => { it = job.pair ? (function* () { yield pour(Surface, job); })() : settle(Surface, job); };
  try { source ??= URL.createObjectURL(new Blob([`const S=(${Surface});const go=(${settle});const pour=(${pour});onmessage=e=>{if(e.data.pair)postMessage(pour(S,e.data));else for(const f of go(S,e.data))postMessage(f);postMessage(null)}`], { type: "text/javascript" })); w = new Worker(source); w.onmessage = e => { if (e.data) frames.push(e.data); else { done = true; w.terminate(); } }; w.onerror = e => { e.preventDefault(); w.terminate(); w = null; if (!frames.length) local(); else done = true; }; w.postMessage(job); } catch { w = null; local(); }
  return { frames, par: g.par, at: 0, rate: 0, stop: () => w?.terminate(), get done() { return done; }, more() { if (it && !done && frames.length < this.at + 2) { const r = it.next(); if (r.done) done = true; else frames.push(r.value); } } };
}
// ゆっくり動きはじめ、だんだん速くなり、最後はまたゆっくり止まる
const PACE = 26;
function calmDown(g, dt) {
  if (g.brew) return change(g, dt);
  const f = g.flow; if (g.wait > 0) { g.wait -= dt; return; } if (g.star) { const m = g.star(); g.star = null; if (m) { f.stop(); g.flow = null; g.brew = { star: m, t: 0 }; return change(g, dt); } } f.more(); if (g.pair) { const m = f.frames[0]; if (m) { g.brew = { ...m, t: 0, home: g.p }; become(g, m); f.stop(); } return; } const left = f.frames.length - f.at; f.rate = Math.min(f.rate + PACE / 1.6 * dt, PACE, f.done ? 1.5 + left * 1.1 : Math.max(0, left * 3)); f.at = Math.min(f.at + (calm.matches ? 400 : f.rate) * dt, f.frames.length);
  const i = Math.min(Math.floor(f.at), f.frames.length - 1), k = f.frames[i]; if (!k) { if (f.done) g.flow = null; return; } const u = Math.min(1, f.at - i), X = k.A.map((a, n) => a + (k.B[n] - a) * u); if (i > 0) f.frames[i - 1] = null;
  const end = f.done && f.at >= f.frames.length; if (k.from !== f.from) { g.par = f.par && Array.from(k.from, n => n < 0 ? null : f.par[n]); f.from = k.from; } g.s = { X, F: k.F, tag: k.tag, n: X.length / 3 };
  if (end && k.tag.includes(2)) freeze(g);
  if (end) { const c = [0, 0, 0]; for (let n = 0; n < X.length; n++) c[n % 3] += X[n] / g.s.n; for (let n = 0; n < X.length; n++) X[n] -= c[n % 3]; g.p = add(g.p, turn(g.q, c)); if (held?.g === g) held.off = add(held.off, turn(g.q, c)); for (const l of g.lobes) l.q = sub(l.q, c); f.stop(); g.flow = null; const o = k.tag.includes(2) ? null : round(g); if (o) { g.q = qmul(g.q, o.q); g.brew = { ...o, t: 0, time: 2.2 }; } }
  g.R = reach(X); load(g.mesh, X, k.F);
}
// 落ちついた部分は、そのまま形を保つ。くっつける場所にはできる
const freeze = g => { const old = g.par || []; g.par = Array.from(g.s.tag, (t, i) => t === 2 ? old[i] ?? null : { rest: true }); g.s.tag = Array.from(g.s.tag, () => 2); };
// 二つの裏返る泡が、つながったまま、ゆっくりクラインの壺になる
const BREW = 6.5;
function change(g, dt) {
  const m = g.brew; if (m.star) return walk(g, m, dt); m.t = Math.min(1, m.t + dt / (calm.matches ? .6 : m.time || BREW)); const u = m.t, k = u * u * u * (10 + u * (6 * u - 15)), X = new Float32Array(m.A.length); for (let i = 0; i < X.length; i++) X[i] = m.A[i] + (m.B[i] - m.A[i]) * k; if (!m.time) smooth(m, X, Math.min(1, u * 5, (1 - u) * 5));
  g.s = { X, F: m.F, tag: m.tag, n: X.length / 3 }; g.R = reach(X); load(g.mesh, X, m.F); if (!m.time) g.q = slerp(g.q, front(m), 1 - Math.exp(-dt * 1.1 * Math.min(1, u * 4)));
  if (u >= 1) { g.brew = null; g.flow = null; if (m.hoop) { g.hoop = m.hoop; g.lobes = []; g.par = null; return; } if (m.tag.some(t => t !== 2)) { solid(g); g.flow = flow(g); g.wait = .3; } }
}
// うきわが管になり、片方の足が裏返る泡を一周して裏へ回り、壺にふくらむ
const TOUR = [2.4, 7, 4.5];
function walk(g, w, dt) {
  const m = w.star, still = calm.matches; w.t += still ? dt * 12 : dt; let t = w.t, i = 0; while (i < 3 && t > TOUR[i]) t -= TOUR[i++]; const last = i > 2, u = last ? 1 : t / TOUR[i], k = u * u * (3 - 2 * u); let X, F, tag = null;
  if (i === 1) { const o = m.tour(k); X = o.X; F = o.F; } else { const a = i ? m.two : m.start, b = i ? m.end : m.one, part = m[i ? "late" : "early"] ??= { F: i ? m.F2 : m.F1 }; F = part.F; X = new Float32Array(a.length); for (let n = 0; n < X.length; n++) X[n] = a[n] + (b[n] - a[n]) * k; smooth(part, X, .6 * Math.min(1, u * 6, (1 - u) * 6)); }
  g.s = { X, F, tag: new Uint8Array(X.length / 3).fill(2), n: X.length / 3 }; g.R += (reach(X) - g.R) * (last ? 1 : 1 - Math.exp(-4 * dt)); if (i > 1 && !last) g.q = slerp(g.q, front(m), 1 - Math.exp(-dt * 1.3 * Math.min(1, u * 4)));
  if (last) { g.brew = null; g.par = Array.from(g.s.tag, (_, n) => m.par[n] ?? null); g.lobes.push(...m.spots); const c = [0, 0, 0]; for (let n = 0; n < X.length; n++) c[n % 3] += X[n] / g.s.n; for (let n = 0; n < X.length; n++) X[n] -= c[n % 3]; g.p = add(g.p, turn(g.q, c)); for (const l of g.lobes) l.q = sub(l.q, c); g.R = reach(X); }
  load(g.mesh, X, F);
}
// 途中のしわをならす。はじめと終わりの形は変えない
function smooth(m, X, w) {
  if (w <= 0) return; if (!m.row) { const n = X.length / 3, row = m.row = new Int32Array(n + 1), F = m.F; for (const i of F) row[i + 1] += 2; for (let i = 0; i < n; i++) row[i + 1] += row[i]; const at = row.slice(), J = m.J = new Int32Array(row[n]); for (let t = 0; t < F.length; t += 3) for (let e = 0; e < 3; e++) { const i = F[t + e]; J[at[i]++] = F[t + (e + 1) % 3]; J[at[i]++] = F[t + (e + 2) % 3]; } }
  const { row, J } = m, Y = new Float32Array(X.length); for (let q = 0; q < 8; q++) { for (let i = 0; i < row.length - 1; i++) { let x = 0, y = 0, z = 0; for (let k = row[i]; k < row[i + 1]; k++) { const j = J[k] * 3; x += X[j]; y += X[j + 1]; z += X[j + 2]; } const c = row[i + 1] - row[i], o = i * 3; Y[o] = X[o] + w * .6 * (x / c - X[o]); Y[o + 1] = X[o + 1] + w * .6 * (y / c - X[o + 1]); Y[o + 2] = X[o + 2] + w * .6 * (z / c - X[o + 2]); } X.set(Y); }
}
// 壺の輪が見える向き
const front = m => { const q = between(m.ex, [1, 0, 0]), v = turn(q, m.ey); return [spin([1, 0, 0], -Math.atan2(v[2], v[1])), spin([0, 1, 0], -.35), spin([1, 0, 0], .16)].reduce((a, b) => qmul(b, a), q); };
// 壺に変わっている途中の泡には、変わり終わってからくっつく
const changing = g => g.brew || g.pair || g.star; let later = null;
const solid = g => { g.flow?.stop(); g.flow = null; if (!(g.s instanceof Surface)) g.s = new Surface(Float64Array.from(g.s.X), [...g.s.F], g.s.tag); };
// a を b にくっつける
function join(a, b) { if (joining) return; later = null; if (changing(a) || changing(b)) { later = { a, b }; return; } solid(a); solid(b); const j = plan(a, b); if (!j) return; joining = Object.assign(j, { parts: [{}, {}, {}, {}] }); if (held?.g === a || held?.g === b) { held = null; canvas.classList.remove("hold"); } }
const APPROACH = .55, HOLD = .5;
const near = a => groups.filter(b => b !== a).map(b => ({ b, d: gap(a, b) })).sort((x, y) => x.d - y.d)[0];
function bond(dt) {
  const j = joining; j.t += dt; const s = Math.min(1, j.t / APPROACH), k = s * s * (3 - 2 * s), T = j.T = Math.max(0, j.t - APPROACH);
  if (T < FORM) { const m = meet(j, link(j.neck, T, calm.matches).z, k); j.a.p = m.pa; j.b.p = m.pb; j.a.q = slerp(j.q0[0], j.A.q, k); j.b.q = slerp(j.q0[1], j.B.q, k); j.a.v = j.b.v = [0, 0, 0]; j.c = m.c; j.l = link(j.neck, T, calm.matches); return; }
  if (!j.g) { const g = j.g = unite(j); j.home = g.p; j.parts.forEach(m => paint?.free(m)); leave(j.a); leave(j.b); enter(g); g.age = -9; g.flow = flow(g); g.wait = STILL - T + HOLD; say(); }
  j.l = link(j.neck, T, calm.matches); if (T < STILL) { const X = j.g.shake(T, calm.matches); load(j.g.mesh, X, j.g.s.F); } else { load(j.g.mesh, j.g.s.X, j.g.s.F); joining = null; }
}
function step(dt, t) {
  if (joining) bond(dt); else if (later && !changing(later.a) && !changing(later.b)) { const { a, b } = later; later = null; if (groups.includes(a) && groups.includes(b) && held?.g !== a && held?.g !== b && gap(a, b) < 1.6) join(a, b); }
  for (const g of groups) if (g.flow || g.brew) calmDown(g, dt);
  const a = aspect(); for (const g of groups) g.tall = tall(g); const h = goal(); high += (h - high) * (1 - Math.exp(-2.2 * dt)); whirl *= Math.exp(-2.4 * dt); tilt *= Math.exp(-2.4 * dt);
  for (const g of groups) {
    if (busy(g)) continue; const mine = held?.g === g, forming = joining?.g === g && joining.T < BURST; if (!forming && (!g.brew || g.brew.star)) { g.ease = Math.min(1, (g.ease ?? (joining?.g === g ? 0 : 1)) + dt * .5); g.q = qmul(spin([0, 1, 0], (whirl + (calm.matches ? 0 : .13)) * g.ease * dt), g.q); if (Math.abs(tilt) > .001) g.q = qmul(spin([1, 0, 0], tilt * dt), g.q); }
    if (mine) { g.p = add(g.p, mul(sub(held.to, g.p), 1 - Math.exp(-18 * dt))); g.v = [0, 0, 0]; continue; }
    if (forming) continue;
    let f = mul(g.p, groups.length === 1 ? -3 : -.12); f[2] = -2 * g.p[2]; const wx = Math.max(0, high * a - g.R * 1.02), wy = Math.max(0, high - g.tall * 1.02); for (const [i, w] of [[0, wx], [1, wy]]) if (Math.abs(g.p[i]) > w) f[i] -= (g.p[i] - Math.sign(g.p[i]) * w) * 9;
    for (const o of groups) if (o !== g && held?.g !== o) { const d = sub(g.p, o.p), l = len(d) || 1, more = g.R + o.R + SPACE - l; if (more > 0) f = add(f, mul(d, more * 5 / l)); }
    g.v = mul(add(g.v, mul(f, dt)), Math.exp(-2.6 * dt)); g.p = add(g.p, mul(g.v, dt));
  }
}
// 画面と泡の場所
const far = () => high / LENS;
function camera() { const f = far(), a = aspect(), n = 1, z = 60, M = new Float32Array(16); M[0] = 1 / (LENS * a); M[5] = 1 / LENS; M[10] = -(z + n) / (z - n); M[11] = -1; M[14] = -(2 * z * n) / (z - n) + f * (z + n) / (z - n); M[15] = f; return { M, eye: [0, 0, f] }; }
const spot = e => { const b = canvas.getBoundingClientRect(); return [((e.clientX - b.left) / b.width * 2 - 1) * high * aspect(), (1 - (e.clientY - b.top) / b.height * 2) * high, 0]; };
// 網の点が指の近くにある泡のうち、中心がいちばん近いもの
function under(p) { let best = null; for (const g of groups) { const d = Math.hypot(g.p[0] - p[0], g.p[1] - p[1]); if (busy(g) || d > g.R + .25 || (best && d > best.d)) continue; const u = turn([-g.q[0], -g.q[1], -g.q[2], g.q[3]], [1, 0, 0]), v = turn([-g.q[0], -g.q[1], -g.q[2], g.q[3]], [0, 1, 0]), X = g.s.X; for (let i = 0; i < X.length; i += 3) if (Math.hypot(X[i] * u[0] + X[i + 1] * u[1] + X[i + 2] * u[2] + g.p[0] - p[0], X[i] * v[0] + X[i + 1] * v[1] + X[i + 2] * v[2] + g.p[1] - p[1]) < .22) { best = { d, g }; break; } } return best?.g; }
// 泡をつまめば動かす。泡のないところと、泡が一つだけのときは回す。泡のないところを縦になぞったときは、ページの上下送りに譲る
const lone = () => groups.length === 1, wild = { x: 0, y: 0, on: false };
canvas.addEventListener("touchstart", e => { const t = e.touches[0]; wild.on = !!under(spot(t)); wild.x = t.clientX; wild.y = t.clientY; if (wild.on) e.preventDefault(); }, { passive: false });
canvas.addEventListener("touchmove", e => { const t = e.touches[0]; if (wild.on || Math.abs(t.clientX - wild.x) > .5 * Math.abs(t.clientY - wild.y)) { wild.on = true; if (e.cancelable) e.preventDefault(); } }, { passive: false });
canvas.addEventListener("pointerdown", e => { if (held) return; const p = spot(e), over = under(p), g = lone() ? null : over; held = { id: e.pointerId, g, off: g ? sub(g.p, p) : null, to: g?.p, x: e.clientX, y: e.clientY, at: e.timeStamp, moved: 0 }; if (!g) whirl = tilt = 0; canvas.setPointerCapture(e.pointerId); canvas.classList.add("hold"); });
canvas.addEventListener("pointermove", e => {
  if (held?.id !== e.pointerId) { if (!held) canvas.style.cursor = under(spot(e)) ? "grab" : "move"; return; } const dx = e.clientX - held.x, dy = e.clientY - held.y, dt = Math.max(8, e.timeStamp - held.at) / 1000; held.x = e.clientX; held.y = e.clientY; held.at = e.timeStamp; held.moved += Math.abs(dx) + Math.abs(dy);
  if (held.g) { held.to = add(spot(e), held.off); held.to[2] = 0; } else if (!held.off && (e.pointerType !== "touch" || wild.on)) { const k = 3.4 / Math.min(canvas.clientWidth, canvas.clientHeight), q = qmul(spin([1, 0, 0], dy * k), spin([0, 1, 0], dx * k)), cap = v => Math.max(-2.6, Math.min(2.6, v)); groups.forEach(g => { if (!busy(g)) g.q = qmul(q, g.q); }); whirl += (cap(dx * k / dt) - whirl) * .4; tilt += (cap(dy * k / dt) - tilt) * .4; }
});
// 離したとき、となりの泡に近ければくっつく
const drop = touch => e => { if (held?.id !== e.pointerId) return; const { g, to, moved, off, at } = held; held = null; if (!g && !off && (!touch || e.timeStamp - at > 90)) whirl = tilt = 0; canvas.classList.remove("hold"); if (!touch || !g || moved < 12 || joining || !groups.includes(g)) return; g.p = to; const n = near(g); if (n && n.d < NEAR) join(g, n.b); };
canvas.addEventListener("pointerup", drop(true)); canvas.addEventListener("pointercancel", drop(false));
canvas.addEventListener("keydown", e => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { whirl = e.key === "ArrowLeft" ? -2.4 : 2.4; e.preventDefault(); } else if (e.key === "Enter" && !joining && groups.length > 1) { let best = null; for (const g of groups) { const n = near(g); if (!best || n.d < best.d) best = { ...n, g }; } join(best.g, best.b); } });
const mat = q => [[1, 0, 0], [0, 1, 0], [0, 0, 1]].flatMap(v => turn(q, v));
function frame() {
  const t = now(), dt = Math.min(.05, Math.max(0, t - last)); last = t; if (document.hidden) return; for (let i = 0, n = Math.max(1, Math.ceil(dt / .02)); i < n; i++) step(dt / n, t);
  const bubbles = [], walls = [], j = joining, still = calm.matches; let mate = null; if (held?.g && !j && held.moved >= 12) { const n = near(held.g); if (n && n.d < NEAR) mate = n.b; }
  for (const g of groups) {
    if (busy(g) && j.T > 0) continue; const x = t - g.age, grow = still ? 1 : Math.max(.02, 1 - Math.exp(-7 * x) * Math.cos(11 * x)); let Q = mat(g.q).map(v => v * grow), at = g.p, hot = null;
    // つながった直後は、全体がぷるんと伸び縮みする
    if (j?.g === g) { const x = j.T - BURST, c = sub(j.c, j.home), n = j.d, e = x > 0 && !still ? .10 * Math.exp(-3.2 * x) * Math.sin(13 * x) : 0, f = v => add(mul(v, 1 - e * .5), mul(n, dot(v, n) * e * 1.5)); Q = [0, 3, 6].flatMap(i => turn(g.q, f([+(i === 0), +(i === 3), +(i === 6)]))); at = add(g.p, turn(g.q, sub(c, f(c)))); hot = [...add(g.p, turn(g.q, c)), j.l.flash]; }
    bubbles.push({ mesh: g.mesh, Q, at, hot, lift: held?.g === g ? 1 : g === mate ? .8 : 0 });
  }
  if (j && !j.g && j.T > 0) halves(j, j.l).forEach((h, i) => { const g = i ? j.b : j.a, Q = mat(g.q), hot = [...j.c, j.l.flash]; bubbles.push({ mesh: load(j.parts[i], h.X, h.F), Q, at: g.p, hot, lift: 0 }, { mesh: load(j.parts[i + 2], h.cap, h.C), Q, at: g.p, hot, lift: 0, dim: i ? 1 - j.l.e : 1 }); });
  if (j?.g && j.T < BURST + .14) walls.push({ c: add(j.g.p, turn(j.g.q, sub(j.c, j.home))), x: j.x, y: j.y, n: j.d, r: j.l.r, hole: j.T > BURST ? j.l.hole : 0, glow: j.l.flash });
  paint?.({ ...camera(), now: t, calm: still ? 1 : 0, bubbles, walls });
}
start(); (function loop() { frame(); requestAnimationFrame(loop); })();
