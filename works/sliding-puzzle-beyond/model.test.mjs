import test from 'node:test';
import assert from 'node:assert/strict';
import { Model as M } from './model.js';

// 札の判定を、完成形から一手ずつたどって到達できるかどうかと、全配置で照合する
for (const [w, h] of [[2, 2], [3, 2], [3, 3]]) {
  test(`${w}×${h}: 二枚の札が同じ色の盤だけが、そろう`, () => {
    const n = w * h, start = M.goal(n), reach = new Set([start.join()]);
    for (let list = [start]; list.length;) {
      const next = [];
      for (const a of list) for (const i of M.neighbours(w, a)) {
        const b = M.swap(a, i, M.hole(a)), key = b.join();
        if (!reach.has(key)) { reach.add(key); next.push(b); }
      }
      list = next;
    }
    let all = 0;
    const visit = (a, k) => {
      if (k === n) {
        all++;
        assert.equal(M.solvable(w, a), reach.has(a.join()));
        return;
      }
      for (let i = k; i < n; i++) visit(M.swap(a, k, i), k + 1);
    };
    visit(start, 0);
    assert.equal(all, reach.size * 2);
  });
}

test('すべらせると札は二枚とも、入れかえると左だけが返り、輪の数は一つ変わる', () => {
  for (let k = 0; k < 400; k++) {
    const w = 3 + (k % 6), a = M.random(w, w), c = M.cards(w, a), count = M.loops(a).length;
    for (const i of M.neighbours(w, a)) {
      const b = M.swap(a, i, M.hole(a)), d = M.cards(w, b);
      assert(d.loops !== c.loops && d.hole !== c.hole);
      assert.equal(Math.abs(M.loops(b).length - count), 1);
    }
    const [p, q] = a.map((_, i) => i).filter(i => i !== M.hole(a)), d = M.cards(w, M.swap(a, p, q));
    assert(d.loops !== c.loops && d.hole === c.hole);
  }
});

test('往復の技は三枚だけを動かし、くり返すと、6 と 8 のほかが必ず帰る', () => {
  const play = (a, path) => path.reduce((b, i) => {
    assert(M.near(3, i, M.hole(b)));
    return M.swap(b, i, M.hole(b));
  }, a);
  const all = t => [...t.out, ...t.turn, ...t.back];
  for (const x of M.seats) {
    const moved = play(M.goal(9), all(M.trip(x))).flatMap((v, i) => (v === i ? [] : [i]));
    assert.deepEqual(moved, [x, 5, 7].sort((p, q) => p - q));
  }
  for (let k = 0; k < 300; k++) {
    let a = M.random(3, 3);
    a = play(a, M.home(a));
    for (const x of M.seats) for (const t of M.repair(a, x)) a = play(a, all(t));
    assert(M.solved(a));
  }
});

test('3×3 から 8×8 まで、そろえた端に触れずに、一回りずつ小さくして解ける', () => {
  for (let w = 3; w <= 8; w++) for (let k = 0; k < (w < 7 ? 60 : 4); k++) {
    let a = M.random(w, w), size = w;
    for (let stage; (stage = M.peel(w, a));) {
      const done = M.rings(w, a);
      assert(stage.m <= size && stage.path.length);
      size = stage.m;
      for (const i of stage.path) {
        assert(M.near(w, i, M.hole(a)) && i % w >= done && Math.floor(i / w) >= done);
        a = M.swap(a, i, M.hole(a));
      }
    }
    assert(M.solved(a));
  }
});

test('3×3 の初手・最長手順・両側の盤で、全探索と同じ最短手を返す', () => {
  const all = M.table(3, 3)
  const distance = a => all[a.reduce((r, v, i) =>
    r * (9 - i) + a.slice(i + 1).filter(x => x < v).length, 0)]
  const hard = [7, 5, 6, 1, 4, 3, 2, 8, 0]
  assert.equal(distance(hard), 31)
  for (const start of [M.mix(3, 3, 3).board, hard, ...Array.from({ length: 32 }, () => M.random(3, 3))]) {
    for (let a of [start, start.map(v => v === 6 ? 7 : v === 7 ? 6 : v)]) {
      for (let d = distance(a); d >= 0; d--) {
        const before = a.slice(), z = M.hole(a)
        assert.equal(M.distance(3, 3, a), d)
        const i = M.advise(3, 3, a)
        assert.deepEqual(a, before)
        assert.equal(i, M.neighbours(3, a).find(j => distance(M.swap(a, j, z)) === d - 1) ?? -1)
        if (d) a = M.swap(a, i, z)
      }
    }
  }
})
