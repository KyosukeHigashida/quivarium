import test from "node:test";
import assert from "node:assert/strict";
import { permanent } from "../scripts/permanent.mjs";
import { figures, model } from "../assets/permanent-wall/figures.js";

test("every permanent work has a shadow figure that stays inside its frame", () => {
  for (const [slug] of permanent) {
    assert(figures[slug], `${slug}: add a figure to assets/permanent-wall/figures.js`);
    let reach = 0, most = 0;
    for (let t = 0; t < 60; t += .05) {
      let count = 0, red = 0;
      const see = (x, y, d) => {
        assert([x, y, d].every(Number.isFinite) && Math.abs(d) <= 1.35, slug);
        reach = Math.max(reach, Math.abs(x), Math.abs(y));
      };
      figures[slug](t, {
        bead(x, y, d, r, hot) { see(x, y, d); count++; red += !!hot; },
        wire(x, y, d, X, Y, D, w, hot) { see(x, y, d); see(X, Y, D); count++; red += !!hot; },
        plate(points, d, a, hot) { for (const p of points) see(...p, d); count++; red += !!hot; },
      });
      assert(red <= 1, slug + ": one red part at most");
      most = Math.max(most, count);
    }
    assert(reach > .8 && reach <= 1.1 && most < 600, `${slug}: reach ${reach}, parts ${most}`);
  }
});

test("the shadows keep the mathematics of their works", () => {
  const { states, arcs, best, time, homes, around, boards, slides } = model;
  assert.equal(states.length, 81);
  assert.equal(arcs.length, 120);
  assert.deepEqual(boards[0], [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  slides.forEach(([from, hole], k) => {
    assert.equal(boards[k][hole], 8, "only the space is filled");
    assert.equal(Math.abs(from % 3 - hole % 3) + Math.abs(Math.floor(from / 3) - Math.floor(hole / 3)), 1);
    const next = [...boards[k]];
    [next[from], next[hole]] = [next[hole], next[from]];
    assert.deepEqual(boards[k + 1], next);
  });
  for (let x = -1; x <= 1; x += .05) assert(time(x) >= time(best) - 1e-9);
  for (const town of homes) assert.equal(new Set(town).size, town.length, "one resident per home");
  const end = homes.at(-1), who = new Map(end.map((home, n) => [home, n]));
  end.forEach((home, n) => {
    const near = around[home].filter(i => who.has(i));
    assert(!near.length || near.filter(i => who.get(i) % 2 === n % 2).length * 2 >= near.length);
  });
});
