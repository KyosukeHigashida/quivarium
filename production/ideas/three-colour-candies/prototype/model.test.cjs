const assert = require('assert'), M = require('./model.js');
const P = M.places(2), tris = new Set(P.flatMap(p => p.tri));
assert.equal(tris.size, 24); assert.equal(P.length, 30);
// 箱のことを忘れて、飴だけで六角形を埋める方法を全部探す
const all = []; let most = 0;
(function go(free, used) {
  if (!free.size) { all.push(used.map(p => p.key).sort().join(' ')); const c = [0, 0, 0]; used.forEach(p => c[p.kind]++); assert.deepEqual(c, [4, 4, 4]); return; }
  const t = free.values().next().value;
  for (const p of P) if (p.tri.includes(t) && p.tri.every(x => free.has(x))) { const f = new Set(free); p.tri.forEach(x => f.delete(x)); go(f, [...used, p]); }
})(tris, []);
const fromPiles = M.piles(2).map(h => M.faces(h, 2).map(f => f.key).sort().join(' '));
assert.equal(all.length, 20); assert.deepEqual([...all].sort(), [...fromPiles].sort());
// 隙間を許せば赤は5枚以上入る (お題が成り立つ)
const reds = P.filter(p => p.kind === 0);
(function go(i, used, c) { most = Math.max(most, c); for (; i < reds.length; i++) if (reds[i].tri.every(t => !used.has(t))) go(i + 1, new Set([...used, ...reds[i].tri]), c + 1); })(0, new Set(), 0);
assert(most >= 5);
for (const n of [3, 6]) { const h = M.shuffled(n, Math.random, 300), f = M.faces(h, n);
  assert.equal(new Set(f.map(x => x.key)).size, 3 * n * n);
  const t = f.flatMap(x => M.triangles(...x.key.split(',').map(Number))); assert.equal(new Set(t).size, 6 * n * n);
  for (const k of [0, 1, 2]) assert.equal(f.filter(x => x.kind === k).length, n * n); }
console.log('ok: 24の三角形, 30の置き場所, 埋め方20通り=箱の山20通り, すべて4・4・4, 赤だけなら最大', most);
// すき間が残ったとき (赤だけ10枚) は、箱が見える山に詰め直す。埋まっていれば、その詰め方のまま
const keys = h => new Set(M.faces(h, 2).map(f => f.key));
const b = M.closest(2, new Set(reds.slice(0, 3).map(r => r.key))).reduce((x, y) => x + y); assert(b >= 3 && b <= 5);
for (const h of M.piles(2)) assert.deepEqual(M.closest(2, keys(h)), h);
