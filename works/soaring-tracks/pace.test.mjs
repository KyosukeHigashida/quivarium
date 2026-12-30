import test from 'node:test';
import assert from 'node:assert/strict';
import { membraneSampler } from './media/pace.js';

test('a lone stall and a pause cannot trigger the four-frame response', () => {
  const sample = membraneSampler();
  for (const ms of [900, 16, 1000, 800, 600, 0, 700, 800, 900]) assert.equal(sample(ms), undefined);
  assert.equal(sample(600), 750);
});

test('slow frames still count after resizing, with very long waits capped', () => {
  const sample = membraneSampler();
  sample(650);
  sample.reset();
  for (const ms of [5000, 900, 700]) assert.equal(sample(ms), undefined);
  assert.equal(sample(900), 1000);
});

test('normal playback retains warm-up, sampling and resize windows', () => {
  const sample = membraneSampler();
  for (let i = 0; i < 26; ++i) assert.equal(sample(16), undefined);
  assert.equal(sample(16), 16);
  sample.reset();
  for (let i = 0; i < 16; ++i) assert.equal(sample(60), undefined);
  assert.equal(sample(60), 60);
});
