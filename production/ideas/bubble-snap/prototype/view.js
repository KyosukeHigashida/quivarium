import { Bubble, hit, unit, cross, dot, sub } from "./model.js"; import { film } from "./film.js";
const $ = id => document.getElementById(id), canvas = $("stage"), paint = film(canvas), calm = matchMedia("(prefers-reduced-motion: reduce)");
const START = { sphere: [.5, .22], ring: [.4, .85], seven: [2.5, .5], flip: [.62, .5] }, FAR = { sphere: 3.95, ring: 4.5, seven: 4.6, flip: 4.35 }, LENS = .36, MAX = 70;
let few = false, bubble, mesh, born, yaw = 0, tilt = .3, spin = 0, way = -1, since = 9, last = performance.now() / 1000, later = [], counted = true;
const now = () => performance.now() / 1000;
$("nogl").hidden = !!paint;
function load() { mesh = bubble.mesh(); const pts = []; bubble.at.forEach((p, v) => pts.push(...p, ...bubble.flat[v], born[v] ?? -9)); paint?.load(mesh, pts); }
function choose(kind) {
  bubble = new Bubble(kind, few); $("few").setAttribute("aria-pressed", few); $("few").disabled = kind === "seven"; born = []; later = []; way = -1; since = 9; [yaw, tilt] = START[kind]; spin = 0; load(); label();
  document.querySelectorAll("[data-kind]").forEach(b => b.setAttribute("aria-pressed", b.dataset.kind === kind));
}
const VIEWED = { sphere: "丸い泡", ring: "うきわの形の泡", seven: "7つの点を打ったうきわの形の泡", flip: "自分を突き抜けている、裏返る泡" };
function label() {
  $("snap").textContent = way > 0 ? "丸くもどす" : "シュッ"; $("count").classList.remove("on"); counted = way < 0;
  canvas.setAttribute("aria-label", `${VIEWED[bubble.kind]}。点は${bubble.at.length}個。左右の矢印キーで回り、Enterで点が増えます。`);
}
function go(w) { if (w === way) return; way = w; since = 0; label(); }
$("snap").onclick = () => { if (later.length) return; go(-way); };
// 見ている向きと、張っているかどうかは保つ
$("few").onclick = () => { few = !few; const y = yaw, t = tilt, w = way; choose(bubble.kind); yaw = y; tilt = t; if (w > 0) { later = [[now() + .45, () => go(1)]]; } };
$("kinds").onclick = e => { const b = e.target.closest("[data-kind]"); if (b) choose(b.dataset.kind); };
$("why").onclick = () => { const p = $("guide"), open = p.hidden; p.hidden = !open; $("why").setAttribute("aria-expanded", open); if (open && innerWidth < 900) p.scrollIntoView({ behavior: calm.matches ? "auto" : "smooth", block: "nearest" }); };
// カメラ。泡の座標のままで目の位置を動かす
function camera() {
  const c = Math.cos(tilt), far = FAR[bubble.kind], eye = [far * Math.sin(yaw) * c, -far * Math.cos(yaw) * c, far * Math.sin(tilt)], f = unit(eye.map(x => -x)), r = [Math.cos(yaw), Math.sin(yaw), 0], u = cross(r, f);
  const a = canvas.clientWidth / (canvas.clientHeight || 1), h = LENS * Math.max(1, .98 / a), n = 1, z = 20, A = (z + n) / (n - z), B = 2 * z * n / (n - z), t = [r, u, f].map(k => -dot(k, eye));
  const M = new Float32Array(16); for (let i = 0; i < 3; i++) { M[i * 4] = r[i] / (h * a); M[i * 4 + 1] = u[i] / h; M[i * 4 + 2] = -A * f[i]; M[i * 4 + 3] = f[i]; } M[12] = t[0] / (h * a); M[13] = t[1] / h; M[14] = -A * t[2] + B; M[15] = t[2];
  return { M, eye, r, u, f, h, a, turn: new Float32Array([r[0], f[0], u[0], r[1], f[1], u[1], r[2], f[2], u[2]]) };
}
function pick(x, y) {
  const b = canvas.getBoundingClientRect(), k = camera(), X = ((x - b.left) / b.width * 2 - 1) * k.h * k.a, Y = (1 - (y - b.top) / b.height * 2) * k.h, dir = unit(k.f.map((v, i) => v + X * k.r[i] + Y * k.u[i]));
  const n = mesh.cover.length, pos = new Float32Array(n * 3), o = way > 0 ? 6 : 0; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) pos[i * 3 + j] = mesh.data[i * 16 + o + j]; return hit(mesh, pos, k.eye, dir);
}
function poke(x, y) {
  if (later.length || bubble.at.length >= MAX) return; const h = pick(x, y); if (!h) return;
  const place = way > 0 ? bubble.flat : bubble.at; if (place.some(p => Math.hypot(...sub(p, h.p)) < .11)) return;
  const put = () => { born[bubble.at.length] = now(); bubble.put(h.face, h.c); load(); label(); };
  // 張っているときは、いったんゆるめて点を足し、もう一度張る
  if (way > 0) { go(-1); later = [[now() + .38, put], [now() + .85, () => go(1)]]; } else put();
}
let grab = null;
canvas.addEventListener("pointerdown", e => { grab = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0, t: now() }; spin = 0; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener("pointermove", e => { if (grab?.id !== e.pointerId) return; const dx = e.clientX - grab.x, dy = e.clientY - grab.y; grab.far += Math.hypot(dx, dy); grab.x = e.clientX; grab.y = e.clientY; if (grab.far > 6) { yaw -= dx * .009; spin = -dx * .009 * 30; tilt = Math.max(-1.35, Math.min(1.35, tilt + dy * .008)); } });
canvas.addEventListener("pointerup", e => { if (grab?.id !== e.pointerId) return; if (grab.far <= 6 && now() - grab.t < .6) { spin = 0; poke(e.clientX, e.clientY); } grab = null; });
canvas.addEventListener("pointercancel", () => { grab = null; });
canvas.addEventListener("keydown", e => { const k = { ArrowLeft: [.15, 0], ArrowRight: [-.15, 0], ArrowUp: [0, .12], ArrowDown: [0, -.12] }[e.key]; if (k) { yaw += k[0]; tilt = Math.max(-1.35, Math.min(1.35, tilt + k[1])); e.preventDefault(); } else if (e.key === "Enter") { const b = canvas.getBoundingClientRect(); let i = 0; const n = bubble.at.length; while (bubble.at.length === n && i < 40 && !later.length) { const a = i * 2.4, r = .045 * Math.sqrt(i++) * Math.min(b.width, b.height); poke(b.left + b.width / 2 + r * Math.cos(a), b.top + b.height / 2 + r * Math.sin(a)); } } });
const bump = (t, a, w) => t < a ? 0 : Math.exp(-Math.pow((t - a - w) / w, 2));
function frame() {
  const t = now(), dt = Math.min(.05, t - last); last = t; since += dt; if (document.hidden) return;
  while (later.length && later[0][0] <= t) later.shift()[1]();
  if (!grab) { yaw += (spin + (calm.matches ? 0 : .10)) * dt; spin *= Math.exp(-3 * dt); }
  const k = camera(), up = way > 0 ? since : 0, c = calm.matches ? 1 : 0, v = Math.hypot(k.u[0], k.u[2]) || 1;
  paint?.draw({ M: k.M, eye: k.eye, turn: k.turn, now: t, since, way, calm: c, sweep: [.35, .94], glow: [bump(up, .75, .16), bump(up, 1.05, .16) * .6, bump(up, 1.35, .18)], run: c ? 9 : way > 0 ? 1.7 - since * 4.2 : 9 });
  if (!counted && since > 1.5) { counted = true; const n = bubble.count; $("count").innerHTML = `<span>点 <b>${n.V}</b></span> − <span>線 <b>${n.E}</b></span> ＋ <span>面 <b>${n.F}</b></span> ＝ <strong>${n.chi}</strong>`; $("count").classList.add("on"); }
}
choose("sphere"); (function loop() { frame(); requestAnimationFrame(loop); })();
