import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { decode, encode } from './media/terrain.js';

const read = path => readFileSync(new URL(path, import.meta.url));
const manifest = JSON.parse(read('media/terrain.json'));

test('prebuilt terrain matches this version of the stage and model', () => {
  const source = createHash('sha256').update(read('media/stage.js')).update(read('model.js')).digest('hex');
  assert.equal(source, manifest.source, 'Regenerate with node works/soaring-tracks/prepare-terrain.mjs');
});

for (const [key, points] of [['shell', 20662], ['twin', 51048]]) {
  test(key + ' retains its exact grid samples, wells and cutouts', () => {
    const data = read('media/' + key + '.bin');
    assert.equal(createHash('sha256').update(data).digest('base64'), manifest.assets[key]);
    const raw = gunzipSync(data);
    const terrain = decode(raw);
    assert.equal(terrain.wells.length, key === 'shell' ? 17 : 18);
    assert.equal(terrain.lines.reduce((n, line) => n + line.row.length, 0), points);
    for (const b of [0, 1]) {
      const layer = terrain.lines.filter(line => line.b === b);
      assert(layer.some(line => line.mask.some(Boolean)));
      assert(layer.every(line => line.mask.length === line.row.length &&
        line.row.every(p => p.length === 3 && p.every(Number.isFinite))));
    }
    assert(raw.equals(encode(terrain)));
  });
}
