// 三色の詰め合わせ: 六角形を菱形で埋めた模様と、箱の山の対応。描画を含まない。
// 平面の格子点 (a,b) は立体の点 (i,j,k) を (1,1,1) の向きに潰したもの: a=i-k, b=j-k。
// 菱形は「二つの三角形が共有する辺の中点の2倍」(u,v) で一つに決まる。
// 種類 0 赤 = 上の面, 1 青 = 左手前の面, 2 黄 = 右手前の面。
(function (root) {
  const SPAN = [[[1, 0], [0, 1]], [[0, 1], [-1, -1]], [[1, 0], [-1, -1]]];
  const kindOf = (u, v) => (u & 1) ? ((v & 1) ? 0 : 1) : ((v & 1) ? 2 : -1);
  function corners(u, v) {
    const [p, q] = SPAN[kindOf(u, v)], s = [p[0] + q[0], p[1] + q[1]];
    const a = (u - s[0]) / 2, b = (v - s[1]) / 2;
    return [[a, b], [a + p[0], b + p[1]], [a + s[0], b + s[1]], [a + q[0], b + q[1]]];
  }
  const inside = (n, [a, b]) => Math.abs(a) <= n && Math.abs(b) <= n && Math.abs(a - b) <= n;
  function triangles(u, v) {
    const c = corners(u, v), id = (...t) => t.reduce((s, p) => s + p[0], 0) + ',' + t.reduce((s, p) => s + p[1], 0);
    return [id(c[0], c[1], c[2]), id(c[0], c[3], c[2])];
  }
  // 六角形の中に置ける菱形すべて
  function places(n) {
    const out = [];
    for (let u = -2 * n; u <= 2 * n; u++) for (let v = -2 * n; v <= 2 * n; v++) {
      const kind = kindOf(u, v);
      if (kind < 0 || !corners(u, v).every(p => inside(n, p))) continue;
      out.push({ key: u + ',' + v, u, v, kind, tri: triangles(u, v) });
    }
    return out;
  }
  // 箱の山 h (奥から手前へ増えない n×n の高さ) の見える面。各種類 n*n 枚ずつなのは作り方から明らか:
  // 上の面は (i,j) ごと、左の面は (j,k) ごと、右の面は (i,k) ごとに、ちょうど一枚。
  function faces(h, n) {
    const out = [];
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
      out.push({ kind: 0, at: [a, b, h[a * n + b]] });
      let x = 0; while (x < n && h[x * n + a] > b) x++;
      out.push({ kind: 1, at: [x, a, b] });
      let y = 0; while (y < n && h[a * n + y] > b) y++;
      out.push({ kind: 2, at: [a, y, b] });
    }
    for (const f of out) {
      const [i, j, k] = f.at, s = SPAN[f.kind];
      f.key = (2 * (i - k) + s[0][0] + s[1][0]) + ',' + (2 * (j - k) + s[0][1] + s[1][1]);
    }
    return out;
  }
  function piles(n) {
    const out = [], h = Array(n * n).fill(0);
    (function fill(at) {
      if (at === n * n) { out.push(h.slice()); return; }
      const top = Math.min(at >= n ? h[at - n] : n, at % n ? h[at - 1] : n);
      for (let v = 0; v <= top; v++) { h[at] = v; fill(at + 1); }
    })(0);
    return out;
  }
  // 置いてある飴をできるだけ残して、隙間のない詰め方にする
  function closest(n, keys) {
    let best = null, score = -1;
    for (const h of piles(n)) {
      const boxes = h.reduce((a, b) => a + b, 0), whole = keys.size === 3 * n * n;
      if (!whole && (boxes < 3 || boxes > n ** 3 - 3)) continue;   // 詰め直すときは、箱が見える山を選ぶ
      const s = faces(h, n).reduce((c, f) => c + (keys.has(f.key) ? 1 : 0), 0);
      if (s > score) { score = s; best = h; }
    }
    return best;
  }
  // 箱の出し入れを何度も繰り返した山
  function shuffled(n, random, rounds = 1500) {
    const h = Array.from({ length: n * n }, (_, a) => (Math.floor(a / n) + a % n < n - 1 ? n : Math.floor(a / n) + a % n === n - 1 ? n >> 1 : 0));
    for (let t = rounds * n * n; t > 0; t--) {
      const i = Math.floor(random() * n), j = Math.floor(random() * n), a = i * n + j;
      if (random() < .5) { if (h[a] < (i ? h[a - n] : n) && h[a] < (j ? h[a - 1] : n)) h[a]++; }
      else if (h[a] > (i < n - 1 ? h[a + n] : 0) && h[a] > (j < n - 1 ? h[a + 1] : 0)) h[a]--;
    }
    return h;
  }
  const api = { SPAN, kindOf, corners, triangles, places, faces, piles, closest, shuffled };
  if (typeof module !== 'undefined') module.exports = api; else root.Model = api;
})(this);
