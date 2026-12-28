// 裏返る泡が二つつながった形を、クラインの壺へ移す。
// 裏返る泡から丸い窓を切りぬくとメビウスの帯になり、クラインの壺は、左右対称の面で切るとメビウスの帯二枚になる。帯どうしを一枚ずつ重ねる。
// 別の Worker へ文字のまま渡すので、外の名前は使わない
export function pour(Surface, g) {
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
  const TAU = Math.PI * 2, SIZE = .125;
  // 壺の形。u は管に沿う向き、v は管のまわり。z が 0 の面について左右対称
  function bottle(u, v) { const r = 4 - 2 * Math.cos(u), c = Math.cos(u), s = Math.sin(u), w = Math.cos(v), a = 6 * c * (1 + s); return mul(u < Math.PI ? [a + r * c * w, 16 * s + r * s * w, r * Math.sin(v)] : [a - r * w, 16 * s, r * Math.sin(v)], SIZE); }
  const at = (X, i) => [X[i * 3], X[i * 3 + 1], X[i * 3 + 2]];
  // 帯の上の二点の真ん中。帯の中心線の向こう側へは、半周ずれた目盛りで続く
  function half(p, q, i) { const a = p.side * (1 - p.w), near = (x, y) => x + TAU * Math.round((y - x) / TAU); let best = null; for (const [b, f] of [[q.side * (1 - q.w), q.f], [q.side * (1 + q.w), q.f + Math.PI]]) { const g = near(f, p.f), c = Math.abs(b - a) * 2 + Math.abs(g - p.f); if (!best || c < best.c) best = { c, s: (a + b) / 2, f: (p.f + g) / 2 }; } let { s, f } = best; if (Math.abs(s) > 1) { s = 2 * Math.sign(s) - s; f += Math.PI; } return { i, side: s < 0 ? -1 : 1, w: 1 - Math.abs(s), f }; }
  // まわりから、なめらかに続くように張る（ラプラシアンを二度かけて 0 になる形）
  function fill(B, l, nb) {
    const id = new Map(l.map((v, i) => [v, i])), act = new Set(l); for (const v of l) for (const j of nb[v]) act.add(j); const rows = [...act];
    const L = (f, i) => { let t = 0; for (const j of nb[i]) t += f(j); return t / nb[i].length - f(i); };
    for (let k = 0; k < 3; k++) { const fix = j => id.has(j) ? 0 : B[j * 3 + k], T = r => { const o = new Float64Array(l.length); rows.forEach((v, q) => { const w = r[q]; if (id.has(v)) o[id.get(v)] -= w; for (const j of nb[v]) if (id.has(j)) o[id.get(j)] += w / nb[v].length; }); return o; }, r = T(rows.map(v => -L(fix, v))), x = new Float64Array(l.length), p = r.slice(); let rr = r.reduce((s, v) => s + v * v, 0); const r0 = rr;
      for (let it = 0; it < 600 && rr > 1e-10 * r0 + 1e-20; it++) { const f = j => id.has(j) ? p[id.get(j)] : 0, q = T(rows.map(v => L(f, v))); let pq = 0; for (let i = 0; i < p.length; i++) pq += p[i] * q[i]; const a = rr / pq; let nn = 0; for (let i = 0; i < p.length; i++) { x[i] += a * p[i]; r[i] -= a * q[i]; nn += r[i] ** 2; } const g = nn / rr; rr = nn; for (let i = 0; i < p.length; i++) p[i] = r[i] + g * p[i]; }
      l.forEach((v, i) => { B[v * 3 + k] = x[i]; }); }
  }

  const s = new Surface(Float64Array.from(g.X), [...g.F], g.tag), { par, pair: { a, b, d, x, y, ring } } = g, n = s.n, core = []; let low = 9;
  for (let i = 0; i < n; i++) { const o = par[i]; if (!o || (o.k !== a && o.k !== b)) continue; const side = o.k === a ? 1 : -1, m = mul(d, side); let p = o.p, h = dot(p, m); if (h < 0) { p = mul(p, -1); h = -h; } const t = Math.acos(Math.min(1, h)); low = Math.min(low, t); core.push({ i, side, t, f: (f => { const w = Math.max(0, Math.min(1, (.75 - t) / .35)), e = o.lat - f; return (f + w * w * (3 - 2 * w) * (e - TAU * Math.round(e / TAU)) + 2 * TAU) % TAU; })(Math.atan2(-dot(p, y), -dot(p, x))) }); }
  const bare = Math.min(.3, Math.max(.05, low / 4)); for (const c of core) c.w = (1 - bare) * Math.min(1, (Math.PI / 2 - c.t) / (Math.PI / 2 - low));
  const spot = (c, off, way) => { const f = ((way * c.f + off) % TAU + TAU) % TAU, w = Math.PI / 2 * c.w, v = f < Math.PI ? Math.PI / 2 + w : Math.PI / 2 - w, p = bottle(f * 2 % TAU, v); return [p[0], p[1], p[2] * c.side]; };
  // いちばん動きの少ない向きを選ぶ
  let best = null; const few = core.filter((_, i) => i % 9 === 0); for (const way of [1, -1]) for (let k = 0; k < 24; k++) { const P = few.map(c => [spot(c, k / 24 * TAU, way), at(s.X, c.i)]); for (let m = 0; m < 24; m++) for (const flip of [1, -1]) { const e = m / 24 * TAU, ex = add(mul(x, Math.cos(e)), mul(y, Math.sin(e))), ey = mul(add(mul(x, -Math.sin(e)), mul(y, Math.cos(e))), flip); let cost = 0; for (const [p, q] of P) cost += (dot(q, ex) - p[0]) ** 2 + (dot(q, ey) - p[1]) ** 2; if (!best || cost < best.cost) best = { cost, off: k / 24 * TAU, way, ex, ey }; } }
  const put = c => { const p = spot(c, best.off, best.way); B.set(add(add(mul(best.ex, p[0]), mul(best.ey, p[1])), mul(d, p[2])), c.i * 3); };
  const { ex, ey } = best, of = new Map(core.map(c => [c.i, c])), B = Float64Array.from(s.X), done = new Uint8Array(n); for (const c of core) { put(c); done[c.i] = 1 + (c.side < 0); }
  const nb = Array.from({ length: n }, () => []); for (const e of s.E.keys()) { const i = Math.floor(e / 65536), j = e % 65536; nb[i].push(j); nb[j].push(i); }
  // 残りの部分。二つの芯のあいだはなめらかに張る。ほかの泡は、付け根ごと運ぶ
  const seen = new Uint8Array(n), carry = [], part = new Array(n).fill(-1); for (let i = 0; i < n; i++) { if (done[i] || seen[i]) continue; const l = [i], rim = new Set(); seen[i] = 1; for (let q = 0; q < l.length; q++) for (const j of nb[l[q]]) { if (done[j]) rim.add(j); else if (!seen[j]) { seen[j] = 1; l.push(j); } }
    const R = [...rim], sides = new Set(R.map(j => done[j])); if (!R.length) continue;
    const fr = X => { const c = mul(R.reduce((t, j) => add(t, at(X, j)), [0, 0, 0]), 1 / R.length), n = unit(R.reduce((t, j) => { for (const k of nb[j]) if (rim.has(k) && (k > j)) { const m = cross(sub(at(X, j), c), sub(at(X, k), c)); t = add(t, dot(m, t) < 0 ? mul(m, -1) : m); } return t; }, [0, 0, 0])); return { c, n }; };
    const inn = new Set([...l, ...R]), F = s.F; let faces = 0; const edge = new Set(); if (sides.size === 1) for (let t = 0; t < F.length; t += 3) if ([0, 1, 2].every(k => inn.has(F[t + k])) && [0, 1, 2].some(k => !done[F[t + k]])) { faces++; for (let k = 0; k < 3; k++) edge.add(Surface.key(F[t + k], F[t + (k + 1) % 3])); }
    // とけこんだ「まる」のあと（穴も裏返りもない部分）は、壺の膜の一部にする
    if (sides.size === 1 && inn.size - edge.size + faces === 1) {
      const side = done[R[0]] === 1 ? 1 : -1, m = mul(d, side), p0 = par[R[0]].p, M = new Map(R.map(j => { const p = par[j].p; return [j, dot(p, p0) < 0 ? mul(p, -1) : p]; })); for (const j of l) M.set(j, p0);
      for (let q = 0; q < 800; q++) for (const j of l) M.set(j, add(mul(M.get(j), -.6), mul(nb[j].reduce((t, k) => add(t, M.get(k)), [0, 0, 0]), 1.6 / nb[j].length)));
      for (const j of l) { let p = unit(M.get(j)), h = dot(p, m); if (h < 0) { p = mul(p, -1); h = -h; } const t = Math.acos(Math.min(1, h)), c = { i: j, side, t, f: (Math.atan2(-dot(p, y), -dot(p, x)) + TAU) % TAU, w: (1 - bare) * Math.min(1, (Math.PI / 2 - t) / (Math.PI / 2 - low)) }; of.set(j, c); put(c); }
    } else if (sides.size > 1) {
      // 芯のあいだは、帯の上の目盛り（まわりの角度と、対称面からの距離）をならしてから壺へ写す
      const M = new Map(R.map(j => { const c = of.get(j); return [j, [Math.cos(c.f), Math.sin(c.f), (1 - c.w) * c.side]]; })); for (const j of l) M.set(j, [0, 0, 0]); const tie = new Set(ring); ring.forEach((j, k) => { const f = k / ring.length * TAU; M.set(j, [Math.cos(f), Math.sin(f), 0]); });
      for (let q = 0; q < 1500; q++) for (const j of l) { if (tie.has(j)) continue; const m = M.get(j), t = [0, 0, 0]; for (const k of nb[j]) { const o = M.get(k); t[0] += o[0]; t[1] += o[1]; t[2] += o[2]; } for (let e = 0; e < 3; e++) m[e] += 1.6 * (t[e] / nb[j].length - m[e]); }
      for (const j of l) { const m = M.get(j); const c = { i: j, side: m[2] < 0 ? -1 : 1, f: Math.atan2(m[1], m[0]), w: 1 - Math.min(1, Math.abs(m[2])) }; of.set(j, c); put(c); } } else { const P = fr(s.X), Q = fr(B), mid = l.reduce((t, j) => add(t, at(s.X, j)), [0, 0, 0]).map(v => v / l.length); if (dot(sub(mid, P.c), P.n) < 0) P.n = mul(P.n, -1); const hub = mul(core.reduce((t, c) => add(t, at(B, c.i)), [0, 0, 0]), 1 / core.length); if (dot(sub(Q.c, hub), Q.n) < 0) Q.n = mul(Q.n, -1); const j0 = R[0], ax = f => (v => unit(sub(v, mul(f.n, dot(v, f.n)))))(sub(at(f === P ? s.X : B, j0), f.c)), pu = ax(P), qu = ax(Q), pw = cross(P.n, pu), qw = cross(Q.n, qu); for (const j of l) { part[j] = carry.length; const v = sub(at(s.X, j), P.c); B.set(add(Q.c, add(add(mul(Q.n, dot(v, P.n)), mul(qu, dot(v, pu))), mul(qw, dot(v, pw)))), j * 3); } carry.push({ from: [P.c, P.n, pu, pw], to: [Q.c, Q.n, qu, qw] }); const close = l.filter(j => nb[j].some(k => rim.has(k))), two = new Set(close); for (const j of close) for (const k of nb[j]) if (!done[k]) two.add(k); fill(B, [...two], nb); } }
  // 壺で長くのびる辺を、先に細かく分ける。間の点も壺の上に置く
  const A = Array.from(s.X), T = Array.from(B), F = s.F, tag = s.tag;
  for (let go = 0; go < 12; go++) { const used = new Set(); let any = false; const size = e => { const i = Math.floor(e / 65536), j = e % 65536; return Math.hypot(T[i * 3] - T[j * 3], T[i * 3 + 1] - T[j * 3 + 1], T[i * 3 + 2] - T[j * 3 + 2]); }, long = [...s.E].map(([e, f]) => [e, f, size(e)]).filter(o => o[2] > (n > 6000 ? .38 : .3)).sort((a, b) => b[2] - a[2]); for (const [e, [t, u]] of long) { const i = Math.floor(e / 65536), j = e % 65536, p = of.get(i), q = of.get(j); if (!p || !q || used.has(t) || used.has(u)) continue; const m = A.length / 3, c = half(p, q, m), o = spot(c, best.off, best.way), z = add(add(mul(ex, o[0]), mul(ey, o[1])), mul(d, o[2])); of.set(m, c); tag.push(2); for (let k = 0; k < 3; k++) { A.push((A[i * 3 + k] + A[j * 3 + k]) / 2); T.push(z[k]); }
      for (const f of [t, u]) { const v = [F[f], F[f + 1], F[f + 2]]; for (let k = 0; k < 3; k++) if (v[k] === j) F[f + k] = m; F.push(...v.map(x => x === i ? m : x)); used.add(f); } any = true; }
    if (!any) break; s.X = Float64Array.from(A); s.edges(); }
  for (const i of of.keys()) tag[i] = 2;
  // 次の泡をくっつけられる場所
  const spots = [[Math.PI, 0, -1, 0, 0], [Math.PI, .5, 0, 0, 1], [Math.PI, -.5, 0, 0, -1], [Math.PI, .25, -1, 0, 1], [Math.PI, -.25, -1, 0, -1], [Math.PI / 2, 0, 0, 1, 0]].map(([u, v, ...m]) => { const w = p => add(add(mul(ex, p[0]), mul(ey, p[1])), mul(d, p[2])); return { q: w(bottle(u, v * Math.PI)), n: unit(w(m)), firm: true }; });
  const mid = X => mul(X.reduce((t, v, i) => { t[i % 3] += v; return t; }, [0, 0, 0]), 3 / X.length), shift = (X, c) => Float32Array.from(X, (v, i) => v - c[i % 3]), ca = mid(A), cb = mid(T);
  return { A: shift(A, ca), B: shift(T, cb), ca, cb, F: Uint32Array.from(F), tag: Uint8Array.from(tag), ex, ey, spots, carry, part };
}
