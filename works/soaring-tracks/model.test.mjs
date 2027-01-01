import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ball, bottle, boy, lap, ring, worlds } from './model.js';

const same = (p, q, e = 1e-9) => p.forEach((x, i) => assert.ok(Math.abs(x - q[i]) < e, `${p} != ${q}`));
const apart = (p, q) => Math.hypot(...p.map((x, i) => x - q[i]));
const length = (curve, n = 4000) => {
  let sum = 0;
  for (let i = 0; i < n; i++) sum += apart(curve(i / n), curve((i + 1) / n));
  return sum;
};
const angles = Array.from({ length: 24 }, (_, i) => i * Math.PI / 12 + .07);

test('opposite points of the sphere share one point of Boy\'s surface', () => {
  for (const u of angles) for (const v of [-1.2, -.4, .1, .9]) {
    const p = ball(u, v);
    same(boy(p), boy(p.map(x => -x)));
  }
  // The model is not a point: neighbouring points stay apart.
  assert.ok(apart(boy(ball(.2, .3)), boy(ball(1.2, .3))) > .1);
});

test('the doubled torus folds two to one onto the bottle, with left and right exchanged', () => {
  for (const u of angles) for (const v of angles) same(bottle(u + Math.PI, -v), bottle(u, v));
  // The half turn is the central reflection of the ring in space.
  for (const u of angles) for (const v of angles)
    same(ring(u + Math.PI, -v, 8.4, 2.8), ring(u, v, 8.4, 2.8).map(x => -x));
});

test('the bottle closes smoothly where its two pieces meet', () => {
  for (const v of angles) for (const u of [0, Math.PI / 2, Math.PI])
    assert.ok(apart(bottle(u - 1e-6, v), bottle(u + 1e-6, v)) < 1e-4);
});

test('each lap is the length of the straight road that first comes home', () => {
  const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-4, `${x} != ${y}`);
  near(lap('sphere'), length(t => ball(2 * Math.PI * t, 0).map(x => 2.5 * x)));
  // Half a great circle ends at the opposite point, which is the starting point.
  near(lap('rp'), length(t => ball(Math.PI * t, 0).map(x => 5 * x)));
  near(lap('torus'), length(t => ring(2 * Math.PI * t, Math.PI, 4.2, 1.4)));
  // Around the hole and around the tube: two different roads, one length.
  near(lap('klein'), length(t => ring(Math.PI * t, Math.PI, 8.4, 2.8)));
  near(lap('klein'), length(t => ring(0, 2 * Math.PI * t, 8.4, 2.8)));
});

test('there are nine worlds, and only the closed roads have a lap', () => {
  assert.equal(Object.keys(worlds).length, 9);
  assert.deepEqual(Object.keys(worlds).filter(lap).sort(), ['klein', 'rp', 'sphere', 'torus']);
});

import { separationMeters, splitAngle } from './model.js';

test('equal-distance launch measures intrinsic distance, including the antipode', () => {
  for (const k of ['flat','sphere','hills']) assert.equal(separationMeters(k,0),0);
  assert.ok(separationMeters('sphere',Math.PI*250)<1e-9);
  const d=500;
  assert.ok(separationMeters('sphere',d)<separationMeters('flat',d));
  assert.ok(separationMeters('flat',d)<separationMeters('hills',d));
  assert.ok(Math.abs(separationMeters('flat',d)-Math.hypot(d-d*Math.cos(splitAngle),d*Math.sin(splitAngle)))<1e-9);
});

test('hyperbolic law of cosines, long drives and overflow boundary', () => {
  for (const d of [500,4000,4800,8000,8160,8161,8300,20000]) {
    const expected=340*Math.acosh(1+(1-Math.cos(.105))*Math.sinh(d/340)**2);
    assert.ok(Math.abs(separationMeters('hills',d)-expected)<1e-8);
  }
  assert.equal(Math.round(separationMeters('hills',8000)),13996);
  assert.ok(Number.isFinite(separationMeters('hills',1e7)));
});
