(() => {
const M = window.Model, $ = s => document.querySelector(s);
const cv = $('#cv'), ctx = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FLAT = ['#d9644c', '#3f8ea6', '#dba032'], STONE = [[226, 104, 80], [98, 188, 212], [232, 172, 62]], NAME = ['赤', '青', '黄'];
const ISO = { th: 45, ph: 35.264 }, VIEW = [{ th: 0, ph: 90 }, { th: 0, ph: 0 }, { th: 90, ph: 0 }];
const R = Math.PI / 180, C = Math.sqrt(3) / 2;
let n = 2, W = 0, H = 0, dpr = 1, unit = 1;
let spots = M.places(2), put = new Map(), pile = null, tex = null;   // put: key -> {spot, t0}
let step = 'pack', seen = 0, tries = 0, ghost = null, kb = -1, jamNote = false;
// 画面の状態。roll: 平らな模様の傾き, gap: 飴のすき間, lit: 光の進み (0..1)
const s = { th: 45, ph: 35.264, roll: 30, gap: 1, lit: 0 };
let anims = [], raf = 0;

const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2;
function to(props, ms, delay = 0) {
  return new Promise(done => { const from = {}; for (const k in props) { from[k] = s[k]; anims = anims.filter(a => !(k in a.props) || a.done()); }
    anims.push({ props, from, ms: calm ? 1 : ms, t0: performance.now() + (calm ? 0 : delay), begun: false, done }); wake(); });
}
const wake = () => { raf ||= requestAnimationFrame(draw); };

// ---- 投影 ----
function basis() {
  const t = s.th * R, p = s.ph * R, q = s.roll * R, c = Math.cos(q), z = Math.sin(q);
  const r = [-Math.sin(t), Math.cos(t), 0], u = [-Math.sin(p) * Math.cos(t), -Math.sin(p) * Math.sin(t), Math.cos(p)];
  return [0, 1, 2].map(i => { const x = r[i] * unit, y = -u[i] * unit; return [x * c - y * z, x * z + y * c]; });
}
const at3 = (B, p) => { let x = W / 2, y = H / 2; for (let i = 0; i < 3; i++) { x += B[i][0] * (p[i] - n / 2); y += B[i][1] * (p[i] - n / 2); } return [x, y]; };
const AX = [[0, 1], [1, 2], [0, 2]];
// 平面だけの菱形は k=0 の点として描く (平らな間は向きが (1,1,1) なので同じ位置)
const spotPts = (B, sp) => { const c = M.corners(sp.u, sp.v); return c.map(([a, b]) => at3(B, [a, b, 0]).map((v, i) => v + (B[0][i] + B[1][i] + B[2][i]) * n / 2)); };
function path(pts, inset) {
  const cx = pts.reduce((a, p) => a + p[0], 0) / 4, cy = pts.reduce((a, p) => a + p[1], 0) / 4, k = 1 - inset;
  ctx.beginPath(); pts.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](cx + (p[0] - cx) * k, cy + (p[1] - cy) * k)); ctx.closePath();
}
function candy(pts, kind, a = 1, size = 1) {
  const g = s.gap, rim = unit * .17 * g; ctx.globalAlpha = a; ctx.lineJoin = 'round'; ctx.fillStyle = ctx.strokeStyle = FLAT[kind];
  path(pts, 1 - (1 - .31 * g) * size); ctx.lineWidth = Math.max(rim * size, .8); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1;
}

// ---- 光 ---- 面ごとに、日なたと隅の暗さを計算して絵にしておく
function bake(h, N) {
  const res = N > 3 ? 16 : 40, top = (x, y) => (x < 0 || y < 0 || x >= N || y >= N) ? 0 : h[Math.floor(x) * N + Math.floor(y)];
  const SUN = [.26, .55, .79], rnd = (a => () => (a = (a * 16807) % 2147483647) / 2147483647)(77);
  const hit = (p, d, far) => { for (let t = .05 + rnd() * .1; t < far; t += .13) { const x = p[0] + d[0] * t, y = p[1] + d[1] * t, z = p[2] + d[2] * t; if (z > N || x >= N || y >= N) return 0; if (z < top(x, y)) return 1; } return 0; };
  const sky = Array.from({ length: 18 }, () => { const z = Math.sqrt(rnd()), a = rnd() * 6.283, r = Math.sqrt(1 - z * z); return [r * Math.cos(a), r * Math.sin(a), z]; });
  return M.faces(h, N).map(f => {
    const c = document.createElement('canvas'); c.width = c.height = res; const g = c.getContext('2d'), im = g.createImageData(res, res);
    const [A, B] = AX[f.kind], nrm = 3 - A - B, base = STONE[f.kind];
    for (let y = 0; y < res; y++) for (let x = 0; x < res; x++) {
      const p = f.at.slice(); p[A] += (x + .5) / res; p[B] += (y + .5) / res; p[nrm] += .012;
      let sun = 0; for (let q = 0; q < 6; q++) sun += 1 - hit(p, SUN.map(v => v + (rnd() - .5) * .07), N * 1.7); sun /= 6;
      let amb = 0; for (const o of sky) { const d = [0, 0, 0]; d[A] = o[0]; d[B] = o[1]; d[nrm] = o[2]; // 壁と床も光をさえぎる
        let b = hit(p, d, 2.2); if (!b) for (const k of [A, B]) if (d[k] < 0 && p[k] + d[k] * 1.4 < 0) b = .6; amb += 1 - b; } amb /= sky.length;
      const k = SUN[nrm] * sun * 1.02, e = .95 + rnd() * .07, o = (y * res + x) * 4;
      im.data[o] = base[0] * (amb * .42 + k * 1.06) * e; im.data[o + 1] = base[1] * (amb * .5 + k) * e; im.data[o + 2] = base[2] * (amb * .64 + k * .9) * e; im.data[o + 3] = 255;
    }
    g.putImageData(im, 0, 0); return { ...f, img: c, res };
  });
}

function draw(now) {
  raf = 0; let live = false;
  for (const a of anims) { const t = Math.min(1, (now - a.t0) / a.ms); if (t <= 0) { live = true; continue; }
    if (!a.begun) { a.begun = true; for (const k in a.props) a.from[k] = s[k]; }
    for (const k in a.props) s[k] = a.from[k] + (a.props[k] - a.from[k]) * ease(t); if (t < 1) live = true; else a.end = true; }
  const ended = anims.filter(a => a.end); anims = anims.filter(a => !a.end);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
  const B = basis();
  // 器: 立方体の影の外枠
  const pts = []; for (let i = 0; i < 8; i++) pts.push(at3(B, [i & 1 ? n : 0, i & 2 ? n : 0, i & 4 ? n : 0]));
  const hull = convex(pts), rim = Math.max(10, unit * n * .055);
  const shape = () => { ctx.beginPath(); hull.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](...p)); ctx.closePath(); };
  ctx.lineJoin = 'round'; ctx.save(); ctx.shadowColor = `rgba(70,45,20,${.16 + .3 * s.lit})`; ctx.shadowBlur = (14 + 26 * s.lit) * dpr; ctx.shadowOffsetX = -16 * s.lit * dpr; ctx.shadowOffsetY = (5 + 20 * s.lit) * dpr;
  shape(); ctx.strokeStyle = ctx.fillStyle = mix([240, 237, 232], [250, 240, 220], s.lit); ctx.lineWidth = rim * 2; ctx.stroke(); ctx.fill(); ctx.restore();
  shape(); ctx.fillStyle = mix([196, 192, 187], [214, 190, 150], s.lit); ctx.fill();
  if (!pile) {
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.2; ctx.save(); shape(); ctx.clip(); ctx.beginPath();
    for (const d of [0, 1, 2]) for (let k = -n; k <= n; k++) { const a = [0, 0, 0], b = [0, 0, 0], o = (d + 1) % 3, far = 2 * n; a[d] = -far; b[d] = far; a[o] = b[o] = k;
      const f = p => { const q = at3(B, p); return [q[0] + (B[0][0] + B[1][0] + B[2][0]) * n / 2, q[1] + (B[0][1] + B[1][1] + B[2][1]) * n / 2]; }; ctx.moveTo(...f(a)); ctx.lineTo(...f(b)); }
    ctx.stroke(); ctx.restore();
    for (const { spot, t0 } of put.values()) { const t = calm ? 1 : Math.min(1, (now - t0) / 220); if (t < 1) live = true; candy(spotPts(B, spot), spot.kind, 1, .55 + .45 * (1 - Math.pow(1 - t, 3)) + .1 * Math.sin(t * Math.PI)); }
    if (ghost) { const p = spotPts(B, ghost); if (put.has(ghost.key)) { path(p, .1); ctx.strokeStyle = '#2b2724'; ctx.lineWidth = 3; ctx.stroke(); } else candy(p, ghost.kind, .5); }
  } else {
    // 単調な山なので、どの向き (奥行きが正) から見ても面は重ならない。描く順番は要らない。
    const sweep = -.25 + s.lit * 1.5;
    for (const f of tex || faceList) {
      const [a, b] = AX[f.kind], o = at3(B, f.at), q = [o, 0, 0, 0].map((_, i) => [o[0] + (i === 1 || i === 2 ? B[a][0] : 0) + (i > 1 ? B[b][0] : 0), o[1] + (i === 1 || i === 2 ? B[a][1] : 0) + (i > 1 ? B[b][1] : 0)]);
      const area = Math.abs(B[a][0] * B[b][1] - B[a][1] * B[b][0]) / (unit * unit); if (area < .002) continue;
      const pos = ((q[0][0] + q[2][0]) / 2 / W + (q[0][1] + q[2][1]) / 2 / H) / 2, l = Math.max(0, Math.min(1, (sweep - pos) / .22));
      if (l < 1) candy(q, f.kind);
      if (l > 0 && f.img) { ctx.save(); ctx.globalAlpha = l; ctx.transform(B[a][0] / f.res, B[a][1] / f.res, B[b][0] / f.res, B[b][1] / f.res, o[0], o[1]); ctx.drawImage(f.img, -.15, -.15, f.res + .3, f.res + .3); ctx.restore();
        ctx.globalAlpha = l * .55; path(q, 0); ctx.strokeStyle = '#fff6e4'; ctx.lineWidth = n > 3 ? .7 : 1.3; ctx.stroke(); ctx.globalAlpha = 1; }
    }
  }
  if (live) wake(); ended.forEach(a => a.done());
}
const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join()})`;
function convex(P) { P = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = Q => { const o = []; for (const p of Q) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (p[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (p[0] - o.at(-2)[0]) <= 1e-6) o.pop(); o.push(p); } o.pop(); return o; }; return [...half(P), ...half(P.reverse())]; }
function size() { const r = cv.getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(3, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr; unit = Math.min(W - 84, H - 112, 640) / (n * 1.66); wake(); }
new ResizeObserver(size).observe(cv);

// ---- 言葉とボタン ----
const say = (h, t) => { $('#head').textContent = h; $('#sub').textContent = t; };
function acts(...list) { const focus = $('#acts').contains(document.activeElement); $('#acts').replaceChildren(...list.map(([t, f, c]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.className = c || ''; b.onclick = f; return b; })); if (focus) $('#acts .main')?.focus(); }
function tally() {
  const c = [0, 0, 0]; if (pile) c.fill(n * n); else put.forEach(p => c[p.spot.kind]++);
  $('#count').innerHTML = c.map((v, k) => { const sq = seen > k; const many = n > 2 && !sq;
    return `<div class="c" data-k="${k}"><span>${NAME[k]}</span><b>${v}</b><span class="bits${sq ? ' sq' : ''}" style="--n:${n}${many ? ';display:none' : ''}">${'<i></i>'.repeat(v)}</span></div>`; }).join('');
}
const free = () => { const u = new Set([...put.values()].flatMap(p => p.spot.tri)); return { used: u, open: spots.filter(p => p.tri.every(t => !u.has(t))) }; };
const PACK = ['赤い飴を、ほかの色より多く詰められる？', '六角形をすき間なく埋めてください。押した所に飴が入ります。色は向きで決まっていて、もう一度押すと取り出せます。'];
function judge() {
  tally(); const c = [0, 0, 0]; put.forEach(p => c[p.spot.kind]++);
  const empty = 6 * n * n - put.size * 2;
  if (!empty) { tries++; say('赤4、青4、黄4。', tries < 2 ? '同じ数になりました。別の詰め方なら、赤を5枚にできるでしょうか。' : `${tries}回詰めて、いつも同じ数です。なぜでしょう。`);
    return acts(['なぜ同じ数？', light, 'main'], ['詰め直す', clear]); }
  if (!free().open.length) { jamNote = true; say(c[0] > 4 ? `赤は${c[0]}枚。でも、すき間が残りました。` : 'すき間が残りました。', 'すき間を押すと、となりの飴が動きます。飴を押すと取り出せます。');
    return acts(['なぜ埋まらない？', light, 'main'], ['全部出す', clear]); }
  say(...PACK); acts(...(tries || jamNote ? [['答えを見る', light]] : []), ...(put.size ? [['全部出す', clear]] : []));
}
function clear() { put.clear(); ghost = null; judge(); wake(); cv.focus({ preventScroll: true }); }

let faceList = [], busy = false;
async function light() {
  if (busy) return; busy = true; ghost = null; const fixed = put.size * 2 < 6 * n * n;
  if (n === 2) pile = M.closest(2, new Set(put.keys()));
  faceList = M.faces(pile, n); tex = null; step = 'box'; seen = 0; acts(); tally(); if (n === 2) say('なぜ、三色がそろうのか。', '');
  cv.setAttribute('aria-label', '箱の山。矢印キーで向きを変えられます');
  await to({ roll: 0, gap: n > 3 ? .5 : .55 }, 900); tex = bake(pile, n); document.body.classList.add('lit');
  await to({ lit: 1, gap: 0 }, 1700); await to({ th: 30, ph: 27 }, 800); await to({ th: 45, ph: 35.264 }, 900);
  busy = false; if (n === 2) box(fixed); else bigLit();
}
const KEEP = () => to({ ...ISO }, 1100);
function box(fixed) { step = 'box'; seen = 0; tally(); say('平らな模様は、箱の山だった。', (fixed ? 'すき間がないように詰め直して、光を当てました。' : '') + ({ 0: 'これは、まだ箱のない部屋です。', 8: 'これは、箱をぎっしり積んだ部屋です。' }[pile.reduce((a, b) => a + b, 0)] || '') + '赤い飴は箱の上、青は左、黄は右を向いた面です。'); acts(['上から見る', () => look(0), 'main'], ['詰め直す', restart]); }
const LOOK = [['上から見ると、赤だけになる。', '箱の段差は消えて、2×2の正方形。赤は4枚です。', '左から見る'], ['左から見ると、青だけになる。', '同じ大きさの正方形。青も4枚です。', '右から見る'], ['右から見ると、黄だけになる。', 'これも同じ正方形。黄も4枚です。', '元の向きに戻す']];
async function look(k) { step = 'look' + k; acts(); await to(VIEW[k], k === 1 ? 1500 : 1700); if (step !== 'look' + k) return; seen = Math.max(seen, k + 1); tally(); say(LOOK[k][0], LOOK[k][1]);
  acts(['戻る', () => k ? look(k - 1) : (KEEP(), box(false)), 'back'], [LOOK[k][2], () => k < 2 ? look(k + 1) : core(), 'main']); }
async function core() { step = 'core'; acts(); await to({ ...ISO }, 1500); say('三色は、同じ正方形を三方向から見たもの。', 'だから、すき間なく詰めると、赤だけを増やすことはできません。箱をなぞると、向きを変えられます。'); acts(['戻る', () => look(2), 'back'], ['もっと大きく', big, 'main'], ['詰め直す', restart]); }
function resize(N) { n = N; spots = N === 2 ? M.places(2) : []; size(); }
function flat() { document.body.classList.remove('lit'); Object.assign(s, { ...ISO, roll: 30, gap: 1, lit: 0 }); anims = []; }
function big() { flat(); resize(6); pile = M.shuffled(6, Math.random); faceList = M.faces(pile, 6); tex = null; step = 'big'; seen = 0; $('#count').innerHTML = ''; say('108枚なら、どの色が多い？', 'でたらめに詰めた、大きな六角形です。'); acts(['光を当てる', light, 'main']); cv.setAttribute('aria-label', '108枚の飴を詰めた六角形'); wake(); }
function bigLit() { step = 'core'; seen = 3; tally(); say('赤36、青36、黄36。', '上からも、左からも、右からも、6×6の正方形です。箱をなぞって、確かめてください。'); acts(['別の詰め方', big, 'main'], ['はじめから', restart]); }
function restart() { flat(); resize(2); pile = tex = null; put.clear(); step = 'pack'; seen = 0; cv.setAttribute('aria-label', '六角形の箱。矢印キーで場所を選び、Enterで飴を入れます'); judge(); wake(); }

// ---- 操作 ----
function aim(x, y) { const B = basis(), c = spots.map(sp => { const p = spotPts(B, sp); return { sp, d: Math.hypot((p[0][0] + p[2][0]) / 2 - x, (p[0][1] + p[2][1]) / 2 - y), p }; }).sort((a, b) => a.d - b.d);
  if (!c.length || c[0].d > unit * .75) return null;
  for (const { spot } of put.values()) if (within(spotPts(B, spot), x, y)) return spot;       // 飴の上なら、その飴
  const u = free().used, open = c.find(q => q.d < unit * .62 && q.sp.tri.every(t => !u.has(t))); return (open || c[0]).sp; }
const within = (P, x, y) => { let pos = 0, neg = 0; P.forEach((a, i) => { const b = P[(i + 1) % 4], z = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); z > 0 ? pos++ : neg++; }); return !pos || !neg; };
function press(sp) { if (!sp) return; if (put.has(sp.key)) put.delete(sp.key); else { for (const [k, p] of put) if (p.spot.tri.some(t => sp.tri.includes(t))) put.delete(k); put.set(sp.key, { spot: sp, t0: performance.now() }); } judge(); wake(); }
const spot = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
let drag = null, hush = ''; const turnable = () => pile && !busy && s.lit === 1 && !anims.length;
cv.addEventListener('pointerdown', e => { if (e.button) return; cv.setPointerCapture(e.pointerId); if (step === 'pack') { ghost = aim(...spot(e)); drag = { id: e.pointerId, pack: 1 }; } else if (turnable()) drag = { id: e.pointerId, x: e.clientX, y: e.clientY, th: s.th, ph: s.ph }; wake(); });
cv.addEventListener('pointermove', e => { if (step === 'pack') { if (drag || e.pointerType === 'mouse') { let g = aim(...spot(e)); if (g?.key === hush && !drag) g = null; else if (!drag) hush = ''; if (g !== ghost) { ghost = g; wake(); } } } else if (drag && !drag.pack) { s.th = Math.max(0, Math.min(90, drag.th - (e.clientX - drag.x) * .32)); s.ph = Math.max(0, Math.min(90, drag.ph + (e.clientY - drag.y) * .32)); wake(); } });
cv.addEventListener('pointerup', e => { if (drag?.pack) { const g = aim(...spot(e)); press(g); hush = g?.key || ''; ghost = null; } drag = null; wake(); });
cv.addEventListener('pointercancel', () => { drag = null; ghost = null; wake(); });
cv.addEventListener('pointerleave', () => { if (!drag) { ghost = null; wake(); } });
cv.addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (step === 'pack') { if (d) { e.preventDefault(); const B = basis(), mid = sp => { const p = spotPts(B, sp); return [(p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2]; }, o = ghost ? mid(ghost) : [W / 2, H / 2]; let best = null, v = 1e9;
      for (const sp of spots) if (sp !== ghost) { const m = mid(sp), x = m[0] - o[0], y = m[1] - o[1], f = x * d[0] + y * d[1], g = Math.abs(x * d[1]) + Math.abs(y * d[0]); if (f > 2 && f + g * 2 < v) { v = f + g * 2; best = sp; } } if (best) ghost = best; wake(); }
    else if ((e.key === 'Enter' || e.key === ' ') && ghost) { e.preventDefault(); press(ghost); } }
  else if (d && turnable()) { e.preventDefault(); s.th = Math.max(0, Math.min(90, s.th - d[0] * 6)); s.ph = Math.max(0, Math.min(90, s.ph + d[1] * 6)); wake(); } });
$('#about').onclick = () => $('#dlg').showModal(); $('#dlg').addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.close(); });
window.__q = { s, get step() { return step; }, get put() { return put; }, get busy() { return busy || anims.length > 0; }, M, mid(key) { const B = basis(), p = spotPts(B, spots.find(x => x.key === key)), r = cv.getBoundingClientRect(); return [r.left + (p[0][0] + p[2][0]) / 2, r.top + (p[0][1] + p[2][1]) / 2]; } };
restart();
})();
