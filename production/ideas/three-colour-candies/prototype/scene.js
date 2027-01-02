(() => {
const M = window.Model, $ = s => document.querySelector(s);
const cv = $('#cv'), ctx = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FLAT = ['#d9644c', '#3f8ea6', '#dba032'], STONE = [[226, 104, 80], [98, 188, 212], [232, 172, 62]], NAME = ['赤', '青', '黄'];
const ISO = { th: 45, ph: 35.264 }, VIEW = [{ th: 0, ph: 90 }, { th: 0, ph: 0 }, { th: 90, ph: 0 }];
const R = Math.PI / 180, C = Math.sqrt(3) / 2;
let n = 2, W = 0, H = 0, dpr = 1, unit = 1, cx = 0, cy = 0, zone = 0, side = false;   // cx,cy: 六角形の中心。zone: 飴置き場の幅か高さ
let spots = M.places(2), put = new Map(), pile = null, tex = null;   // put: key -> {spot, t0}
let step = 'pack', seen = 0, ghost = null;
// phase: first 埋める → second 違う模様 → try 赤を増やす。答えへ進むボタンは try で3回試すまで出さない
let phase = 'first', tries = 0, jammed = false, asked = [], solved = false, cards = [], auto = 0, last = null;
let nums = new Map();   // 数えているときに飴に書く番号: key -> {i, t0}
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
const at3 = (B, p) => { let x = cx, y = cy; for (let i = 0; i < 3; i++) { x += B[i][0] * (p[i] - n / 2); y += B[i][1] * (p[i] - n / 2); } return [x, y]; };
const AX = [[0, 1], [1, 2], [0, 2]];
// 平面だけの菱形は k=0 の点として描く (平らな間は向きが (1,1,1) なので同じ位置)
const spotPts = (B, sp) => { const c = M.corners(sp.u, sp.v); return c.map(([a, b]) => at3(B, [a, b, 0]).map((v, i) => v + (B[0][i] + B[1][i] + B[2][i]) * n / 2)); };
function path(pts, inset) {
  const cx = pts.reduce((a, p) => a + p[0], 0) / 4, cy = pts.reduce((a, p) => a + p[1], 0) / 4, k = 1 - inset;
  ctx.beginPath(); pts.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](cx + (p[0] - cx) * k, cy + (p[1] - cy) * k)); ctx.closePath();
}
// 角の丸い飴の輪郭を一筆で描く (塗りと線を重ねると、半透明や影のとき中に余計な形が見える)
function shape(pts, inset, r) {
  const mx = pts.reduce((a, p) => a + p[0], 0) / 4, my = pts.reduce((a, p) => a + p[1], 0) / 4, P = pts.map(p => [mx + (p[0] - mx) * (1 - inset), my + (p[1] - my) * (1 - inset)]);
  const ccw = P.reduce((a, p, i) => { const q = P[(i + 1) % 4]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) < 0, side = ccw ? Math.PI / 2 : -Math.PI / 2, dir = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) + side;
  ctx.beginPath(); P.forEach((p, i) => ctx.arc(p[0], p[1], r, dir(P[(i + 3) % 4], p), dir(p, P[(i + 1) % 4]), ccw)); ctx.closePath();
}
function candy(pts, kind, a = 1, size = 1) {
  const g = s.gap; ctx.globalAlpha = a; ctx.fillStyle = FLAT[kind];
  shape(pts, 1 - (1 - .31 * g) * size, Math.max(unit * .17 * g * size, .8) / 2); ctx.fill(); ctx.globalAlpha = 1;
}

// ---- 飴置き場 ---- 赤・青・黄を、六角形の右 (縦長の画面では下) に置く。向きは入れるときと同じ
const SAMPLE = [M.corners(1, 1), M.corners(1, 0), M.corners(0, 1)].map(c => { const a = (c[0][0] + c[2][0]) / 2, b = (c[0][1] + c[2][1]) / 2; return c.map(p => [p[0] - a, p[1] - b]); });
const loose = (B, k, x, y, z = 1) => SAMPLE[k].map(([a, b]) => [x + (a * B[0][0] + b * B[1][0]) * z, y + (a * B[0][1] + b * B[1][1]) * z]);
const rest = () => side ? .6 : Math.min(.56, (zone - 8) / (1.74 * unit));
const home = k => side ? [W - zone / 2, cy + (k - 1) * unit * 1.02] : [W * (k + .5) / 3 - (phase === 'try' ? 13 : 0), H - zone / 2];
let held = null, flies = [], sel = -1, touched = false;   // held: つまんでいる飴 {k, from, x, y, dx, dy, moved}
const landing = h => { const u = free().used, B = basis(); let best = null, d = unit * .62; for (const sp of spots) if (sp.kind === h.k && sp.tri.every(q => !u.has(q))) { const p = spotPts(B, sp), e = Math.hypot((p[0][0] + p[2][0]) / 2 - h.x, (p[0][1] + p[2][1]) / 2 - h.y); if (e < d) { d = e; best = sp; } } return best; };
function tray(B, now) { let live = false; if (step !== 'pack') return false; const z = rest(), c = counts();
  for (const k of [0, 1, 2]) { const [x, y] = home(k); candy(loose(B, k, x, y, z), k); if (sel === k) { shape(loose(B, k, x, y, z), .31, unit * .085 + 4); ctx.strokeStyle = '#2b2724'; ctx.lineWidth = 2.5; ctx.stroke(); }
    if (!side && phase === 'try') { ctx.fillStyle = '#2b2724'; ctx.font = '600 22px system-ui,sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(c[k], x + (k === 1 ? .5 : .75) * unit * z + 9, y); } }
  if (!touched && !calm) { live = true; const t = (now % 3600) / 3600, e = ease(Math.min(1, Math.max(0, (t - .2) / .45))), p = spotPts(B, spots.find(s => s.key === '-1,-1') || spots[0]), to = [(p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2], [x, y] = home(0); // 手本: 赤い飴の影が入っていく
    if (t > .15 && t < .88) candy(loose(B, 0, x + (to[0] - x) * e, y + (to[1] - y) * e, z + (1 - z) * e), 0, .5 * Math.min(1, (.88 - t) / .15)); }
  flies = flies.filter(f => now - f.t0 < 240); for (const f of flies) { live = true; const e = ease((now - f.t0) / 240); candy(loose(B, f.k, f.x + (f.to[0] - f.x) * e, f.y + (f.to[1] - f.y) * e, 1 + (f.z - 1) * e), f.k, 1); }
  if (held) { const g = held.moved && landing(held); if (g) { path(spotPts(B, g), .06); ctx.strokeStyle = '#2b2724'; ctx.lineWidth = 3; ctx.setLineDash([7, 5]); ctx.stroke(); ctx.setLineDash([]); }
    ctx.save(); ctx.shadowColor = 'rgba(50,35,20,.35)'; ctx.shadowBlur = 14 * dpr; ctx.shadowOffsetY = 8 * dpr; candy(loose(B, held.k, held.x, held.y), held.k); ctx.restore(); }
  return live; }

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
    for (const [k, { i, t0 }] of nums) { const t = calm ? 1 : Math.min(1, (now - t0) / 200); if (t < 1) live = true; if (t <= 0 || !put.has(k)) continue; const p = spotPts(B, put.get(k).spot);
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `700 ${unit * .34 * (1.4 - .4 * t)}px system-ui,sans-serif`; ctx.fillText(i, (p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2 + unit * .02); }
    if (ghost) { const p = spotPts(B, ghost); if (put.has(ghost.key)) { path(p, .1); ctx.strokeStyle = '#2b2724'; ctx.lineWidth = 3; ctx.stroke(); } else candy(p, ghost.kind, .5); }
    if (tray(B, now)) live = true;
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
function size() { const r = cv.getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(3, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr; side = matchMedia('(min-width:860px),(max-height:500px)').matches;
  let e; if (side) { e = Math.min((W - 90) / 4.25, (H - (H < 350 ? 74 : 112)) / 3.32, 190); zone = .92 * e + 24; cx = (W - zone) / 2; cy = H / 2; } // 一辺2の飴の大きさ
  else { zone = $('#count').offsetHeight; const h = H - zone; e = Math.min(W - 64, (h - (h < 320 ? 30 : 60)) * 1.02, 640) / 3.32; cx = W / 2; cy = h / 2; }
  unit = e * 2 / n; $('#count').hidden = false; tally(); wake(); }
new ResizeObserver(size).observe(cv);

// ---- 言葉とボタン ----
const say = (h, t) => { $('#head').textContent = h; $('#sub').textContent = t.replace('@', side ? '右' : '下'); };
function acts(...list) { const focus = $('#acts').contains(document.activeElement); $('#acts').replaceChildren(...list.map(([t, f, c]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.className = c || ''; b.onclick = f; return b; })); if (focus) $('#acts .main')?.focus(); }
const counts = () => { const c = [0, 0, 0]; if (pile) c.fill(n * n); else put.forEach(p => c[p.spot.kind]++); return c; };
function tally() {
  const c = counts(), ask = step === 'count', hide = !pile && !ask && (phase !== 'try' || !side);
  $('#count').style.pointerEvents = ask ? '' : 'none';
  $('#count').innerHTML = hide ? '' : c.map((v, k) => { const sq = pile && seen > k, many = n > 2 && !sq, q = ask && !asked[k];
    const inner = `<span>${NAME[k]}</span><b>${q ? '?' : v}</b><span class="bits${sq ? ' sq' : ''}" style="--n:${n}${many ? ';display:none' : ''}">${q ? '' : '<i></i>'.repeat(v)}</span>`;
    return q ? `<button type="button" class="c ask" data-k="${k}" aria-label="${NAME[k]}を数える">${inner}</button>` : `<div class="c" data-k="${k}">${inner}</div>`; }).join('');
  for (const b of $('#count').querySelectorAll('.ask')) b.onclick = () => count(+b.dataset.k);
}
// ---- 手元に残る記録 ----
const sign = () => [...put.keys()].sort().join(' ');
function picture(keys) { const P = (a, b) => { const x = (b - a) * C, y = (a + b) / 2, q = Math.PI / 6; return [x * Math.cos(q) - y * Math.sin(q), x * Math.sin(q) + y * Math.cos(q)]; }, hex = [[2, 2], [2, 0], [0, -2], [-2, -2], [-2, 0], [0, 2]], j = l => l.map(([a, b]) => P(a, b).map(v => v.toFixed(2)).join()).join(' ');
  return `<svg viewBox="-2.15 -1.95 4.3 3.9" aria-hidden="true"><polygon points="${j(hex)}" fill="#c4c0bb" stroke="#f0ede8" stroke-width=".16" stroke-linejoin="round"/>${keys.map(k => { const [u, v] = k.split(',').map(Number); return `<polygon points="${j(M.corners(u, v))}" fill="${FLAT[M.kindOf(u, v)]}" stroke="#e9e5df" stroke-width=".07"/>`; }).join('')}</svg>`; }
const card = k => `<div class="card${k.full ? '' : ' gap'}" role="img" aria-label="${k.full ? 'すき間なし' : 'すき間あり'}、赤${k.c[0]}、青${k.c[1]}、黄${k.c[2]}">${picture(k.keys)}<span><b class="r">${k.c[0]}</b><b class="b">${k.c[1]}</b><b class="y">${k.c[2]}</b></span></div>`;
function record(full) { const id = sign(); if (!cards.some(k => k.id === id)) cards.push({ id, keys: [...put.keys()], c: counts(), full }); shelf(); }
function shelf() { const show = phase === 'try' && step === 'pack', room = show ? 4 : 5; $('#shelf').innerHTML = pile || step === 'wall' ? '' : cards.slice(-room).map(card).join('') + (show ? '<button type="button" id="auto">おまかせで<br>詰める</button>' : '');
  if (show) $('#auto').onclick = deal; }
const free = () => { const u = new Set([...put.values()].flatMap(p => p.spot.tri)); return { used: u, open: spots.filter(p => p.tri.every(t => !u.has(t))) }; };
const SAY = { first: ['六角形を、飴ですき間なく埋めてください。', '@の飴を、六角形の中へ引っぱって入れます。何枚使ってもかまいません。'],
  second: ['さっきと違う模様に、詰めてみてください。', '入れた飴は、引っぱって動かせます。六角形の外へ出すと、取り出せます。'],
  try: ['赤い飴を、もっと多く詰められますか？', 'すき間なく詰めて、赤を5枚以上にしてみてください。'] };
const giveUp = () => phase === 'try' && (tries > 2 || solved) ? [['何回やってもできない', wall]] : [];
function judge() {
  nums.clear(); tally(); const c = counts(), filled = put.size === 3 * n * n, jam = !filled && !free().open.length;
  if (filled) {
    if (phase === 'second' && cards.some(k => k.id === sign())) { say('さっきと同じ模様です。', '飴をいくつか取り出して、違う模様にしてみてください。'); return acts(['全部出す', clear]); }
    if (phase !== 'try') { step = 'count'; asked = []; ghost = null; tally(); acts();
      return phase === 'first' ? say('赤、青、黄。それぞれ何枚ありますか？', '下の「?」を押すと、飴に番号がつきます。') : say('今度は、それぞれ何枚でしょう。', '枚数を思い浮かべてから、「?」を押してください。'); }
    if (last !== sign()) { tries++; last = sign(); } record(true);
    say(tries < 2 ? '赤は4枚でした。' : '今度も、赤は4枚でした。', tries < 2 ? 'ほかの詰め方なら、増えるでしょうか。' : 'まだ試していない詰め方なら、増えるでしょうか。');
    return acts(['詰め直す', clear, tries < 4 && !solved ? 'main' : ''], ...giveUp());
  }
  if (jam) { if (phase === 'try' && !jammed) { jammed = true; tries++; } if (phase === 'try') record(false);
    say(phase === 'try' && c[0] > 4 ? `赤は${c[0]}枚。でも、すき間が残りました。` : 'すき間が残りました。', '飴は引っぱって動かせます。六角形の外へ出すと、取り出せます。');
    return acts(['全部出す', clear], ...giveUp()); }
  say(...SAY[phase]); acts(...(put.size ? [['全部出す', clear]] : []), ...giveUp());
}
function clear() { auto++; put.clear(); ghost = held = null; flies = []; jammed = false; last = null; step = 'pack'; judge(); shelf(); wake(); if (document.activeElement === document.body && auto > 1) cv.focus({ preventScroll: true }); }
// 一色ずつ、飴に番号をつけて数える
function count(k) { if (step !== 'count') return; asked[k] = true; nums.clear(); let i = 0; const t = performance.now();
  for (const key of [...put.keys()].filter(q => put.get(q).spot.kind === k).sort((a, b) => order(a) - order(b))) nums.set(key, { i: ++i, t0: t + (i - 1) * 160 });
  tally(); wake(); $('#count .ask')?.focus({ preventScroll: true });
  if (asked.filter(Boolean).length === 3) { record(true); acts(phase === 'first' ? ['違う模様に詰める', () => { phase = 'second'; clear(); }, 'main'] : ['赤を増やしてみる', () => { phase = 'try'; clear(); }, 'main']); } }
const order = key => { const p = spotPts(basis(), put.get(key).spot); return (p[0][1] + p[2][1]) * 10 + p[0][0] + p[2][0]; };
// おまかせ: まだ記録にない埋め方を一つ選んで、順に入れる
async function deal() { touched = true; clear(); const mine = auto, all = M.piles(2).map(h => M.faces(h, 2).map(f => f.key)), fresh = all.filter(k => !cards.some(c => c.id === k.slice().sort().join(' '))), from = fresh.length ? fresh : all, keys = from[Math.floor(Math.random() * from.length)];
  acts(); for (const k of keys) { put.set(k, { spot: spots.find(p => p.key === k), t0: performance.now() }); tally(); wake(); await new Promise(f => setTimeout(f, calm ? 0 : 70)); if (mine !== auto || step !== 'pack') return; } judge(); }
// 並べて見る。気づくのは見る人に任せ、ここでは同じ数だと言わない
function wall() { auto++; step = 'wall'; ghost = null; nums.clear(); $('#count').innerHTML = ''; shelf(); const full = cards.filter(k => k.full), gap = cards.filter(k => !k.full);
  $('#wall').innerHTML = `<h3>すき間なし</h3><div>${full.slice(-9).map(card).join('')}</div>` + (gap.length ? `<h3>すき間あり</h3><div>${gap.slice(-3).map(card).join('')}</div>` : ''); $('#wall').hidden = false; cv.style.visibility = 'hidden';
  say('試した詰め方を、並べてみました。', '見比べて、気づくことはありますか。'); acts(['もう少し試す', () => { unwall(); clear(); }, 'back'], ['光を当ててみる', light, 'main']); }
function unwall() { $('#wall').hidden = true; cv.style.visibility = ''; }

let faceList = [], busy = false;
async function light() {
  if (busy) return; busy = true; ghost = null; unwall();
  if (n === 2) { const inBox = h => h.reduce((a, b) => a + b, 0), of = k => M.piles(2).find(h => M.faces(h, 2).every(f => k.keys.includes(f.key))), all = cards.filter(k => k.full).map(of).reverse();
    pile = all.find(h => inBox(h) > 1 && inBox(h) < 7) || all[0]; }   // 最後に詰めた模様。できれば箱が見えるもの
  faceList = M.faces(pile, n); tex = null; step = 'box'; seen = 0; acts(); tally(); shelf(); if (n === 2) say('さっき詰めた模様に、光を当てます。', '');
  cv.setAttribute('aria-label', '箱の山。矢印キーで向きを変えられます');
  await to({ roll: 0, gap: n > 3 ? .5 : .55 }, 900); tex = bake(pile, n); document.body.classList.add('lit');
  await to({ lit: 1, gap: 0 }, 1700); await to({ th: 30, ph: 27 }, 800); await to({ th: 45, ph: 35.264 }, 900);
  busy = false; if (n === 2) box(); else bigLit();
}
const KEEP = () => to({ ...ISO }, 1100);
function box() { solved = true; step = 'box'; seen = 0; tally(); say('平らな模様は、箱の山だった。', ({ 0: 'これは、まだ箱のない部屋です。', 8: 'これは、箱をぎっしり積んだ部屋です。' }[pile.reduce((a, b) => a + b, 0)] || '') + '赤い飴は箱の上、青は左、黄は右を向いた面です。'); acts(['上から見る', () => look(0), 'main'], ['詰め直す', restart]); }
const LOOK = [['上から見ると、赤だけになる。', '箱の段差は消えて、2×2の正方形。赤は4枚です。', '左から見る'], ['左から見ると、青だけになる。', '同じ大きさの正方形。青も4枚です。', '右から見る'], ['右から見ると、黄だけになる。', 'これも同じ正方形。黄も4枚です。', '元の向きに戻す']];
async function look(k) { step = 'look' + k; acts(); await to(VIEW[k], k === 1 ? 1500 : 1700); if (step !== 'look' + k) return; seen = Math.max(seen, k + 1); tally(); say(LOOK[k][0], LOOK[k][1]);
  acts(['戻る', () => k ? look(k - 1) : (KEEP(), box()), 'back'], [LOOK[k][2], () => k < 2 ? look(k + 1) : core(), 'main']); }
async function core() { step = 'core'; acts(); await to({ ...ISO }, 1500); say('三色は、同じ正方形を三方向から見たもの。', 'だから、すき間なく詰めると三色は必ず同じ枚数で、赤だけは増やせません。箱をなぞると、向きを変えられます。'); acts(['戻る', () => look(2), 'back'], ['もっと大きく', big, 'main'], ['詰め直す', restart]); }
function resize(N) { n = N; spots = N === 2 ? M.places(2) : []; size(); }
function flat() { document.body.classList.remove('lit'); Object.assign(s, { ...ISO, roll: 30, gap: 1, lit: 0 }); anims = []; }
function big() { flat(); resize(6); pile = M.shuffled(6, Math.random); faceList = M.faces(pile, 6); tex = null; step = 'big'; seen = 0; $('#count').innerHTML = ''; say('108枚なら、どの色が多い？', 'でたらめに詰めた、大きな六角形です。'); acts(['光を当てる', light, 'main']); cv.setAttribute('aria-label', '108枚の飴を詰めた六角形'); wake(); }
function bigLit() { step = 'core'; seen = 3; tally(); say('赤36、青36、黄36。', '上からも、左からも、右からも、6×6の正方形です。箱をなぞって、確かめてください。'); acts(['別の詰め方', big, 'main'], ['はじめから', () => { phase = 'first'; tries = 0; solved = false; cards = []; restart(); }]); }
function restart() { flat(); unwall(); resize(2); pile = tex = null; seen = 0; cv.setAttribute('aria-label', '六角形の箱。矢印キーで場所を選び、Enterで飴を入れます'); clear(); }

// ---- 操作 ----
const within = (P, x, y) => { let pos = 0, neg = 0; P.forEach((a, i) => { const b = P[(i + 1) % 4], z = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); z > 0 ? pos++ : neg++; }); return !pos || !neg; };
function press(sp) { if (!sp) return; auto++; if (put.has(sp.key)) put.delete(sp.key); else { for (const [k, p] of put) if (p.spot.tri.some(t => sp.tri.includes(t))) put.delete(k); put.set(sp.key, { spot: sp, t0: performance.now() }); } judge(); wake(); }
const spot = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
let drag = null; const turnable = () => pile && !busy && s.lit === 1 && !anims.length;
const drop = (k, sp) => put.set(sp.key, { spot: sp, t0: performance.now() - 1000 });
function grab(e) { const [x, y] = spot(e), B = basis(), lift = e.pointerType === 'mouse' ? 0 : Math.min(46, unit * .6); auto++; ghost = null;
  for (const [key, p] of put) { const q = spotPts(B, p.spot); if (within(q, x, y)) { put.delete(key); const mx = (q[0][0] + q[2][0]) / 2, my = (q[0][1] + q[2][1]) / 2; return { id: e.pointerId, k: p.spot.kind, from: p.spot, x: mx, y: my, dx: mx - x, dy: my - y - lift, px: x, py: y }; } }
  const near = [0, 1, 2].map(k => { const [a, b] = home(k); return [side ? Math.hypot((a - x) * .8, b - y) : Math.abs(a + 8 - x) + (y < H - zone - 6 ? 1e4 : 0), k]; }).sort((a, b) => a[0] - b[0])[0];
  if (near[0] < (side ? unit * .6 : W / 6 + 4)) { const [a, b] = home(near[1]); return { id: e.pointerId, k: near[1], from: null, x: a, y: b, dx: 0, dy: -lift, px: x, py: y }; }
  return null; }
function release(h, cancel) { const r = [h.x, h.y], sp = !cancel && h.moved && landing(h), B = basis(), back = () => { if (h.from) drop(h.k, h.from); };
  if (sp) { drop(h.k, sp); sel = -1; return true; }
  if (!h.moved || cancel) { if (!h.from && !cancel) sel = sel === h.k ? -1 : h.k; back(); return false; }
  if (h.from && Math.hypot(r[0] - cx, r[1] - cy) < unit * 1.75) { back(); return false; }   // 中で置けない所なら元へ
  flies.push({ k: h.k, x: h.x, y: h.y, to: home(h.k), z: rest(), t0: performance.now() }); return !!h.from; }
cv.addEventListener('pointerdown', e => { if (e.button || held) return; cv.setPointerCapture(e.pointerId);
  if (step === 'pack') { held = grab(e); if (held) { touched = true; cv.style.cursor = 'grabbing'; }
    else if (sel >= 0) { const [x, y] = spot(e), g = landing({ k: sel, x, y }); if (g) { drop(sel, g); judge(); } } }   // 飴を選んでから場所を押しても入る
  else if (turnable()) drag = { id: e.pointerId, x: e.clientX, y: e.clientY, th: s.th, ph: s.ph }; wake(); });
cv.addEventListener('pointermove', e => { const [x, y] = spot(e);
  if (held && held.id === e.pointerId) { if (!held.moved && Math.hypot(x - held.px, y - held.py) < 6) return; held.moved = true; held.x = x + held.dx; held.y = y + held.dy; wake(); }
  else if (step === 'pack' && e.pointerType === 'mouse') { const B = basis(); cv.style.cursor = [...put.values()].some(p => within(spotPts(B, p.spot), x, y)) || [0, 1, 2].some(k => within(loose(B, k, ...home(k), rest()), x, y)) ? 'grab' : ''; }
  else if (drag && drag.id === e.pointerId) { s.th = Math.max(0, Math.min(90, drag.th - (e.clientX - drag.x) * .32)); s.ph = Math.max(0, Math.min(90, drag.ph + (e.clientY - drag.y) * .32)); wake(); } });
const letGo = cancel => e => { if (held && held.id === e.pointerId) { const h = held; held = null; cv.style.cursor = ''; if (release(h, cancel)) judge(); } if (drag && drag.id === e.pointerId) drag = null; wake(); };
cv.addEventListener('pointerup', letGo(false)); cv.addEventListener('pointercancel', letGo(true));
cv.addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (step === 'pack') { touched = true; if (d) { e.preventDefault(); const B = basis(), mid = sp => { const p = spotPts(B, sp); return [(p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2]; }, o = ghost ? mid(ghost)   : [cx, cy]; let best = null, v = 1e9;
      for (const sp of spots) if (sp !== ghost) { const m = mid(sp), x = m[0] - o[0], y = m[1] - o[1], f = x * d[0] + y * d[1], g = Math.abs(x * d[1]) + Math.abs(y * d[0]); if (f > 2 && f + g * 2 < v) { v = f + g * 2; best = sp; } } if (best) ghost = best; wake(); }
    else if ((e.key === 'Enter' || e.key === ' ') && ghost) { e.preventDefault(); press(ghost); } }
  else if (d && turnable()) { e.preventDefault(); s.th = Math.max(0, Math.min(90, s.th - d[0] * 6)); s.ph = Math.max(0, Math.min(90, s.ph + d[1] * 6)); wake(); } });
$('#about').onclick = () => { $('#how').hidden = solved; $('#why').open = solved; $('#dlg').showModal(); }; $('#dlg').addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.close(); });
window.__q = { s, get step() { return step; }, get phase() { return phase; }, get cards() { return cards; }, get put() { return put; }, get busy() { return busy || anims.length > 0; }, M, home: k => { const r = cv.getBoundingClientRect(), h = home(k); return [r.left + h[0], r.top + h[1]]; }, lift: () => Math.min(46, unit * .6), mid(key) { const B = basis(), p = spotPts(B, spots.find(x => x.key === key)), r = cv.getBoundingClientRect(); return [r.left + (p[0][0] + p[2][0]) / 2, r.top + (p[0][1] + p[2][1]) / 2]; } };
restart();
})();
