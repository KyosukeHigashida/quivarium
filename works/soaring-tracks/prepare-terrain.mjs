// Run before packaging changed geometry: node works/soaring-tracks/prepare-terrain.mjs
// Use the real stage on a private Playwright route. No second implementation of the geometry.
import { chromium } from 'playwright';
import { readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { encode, decode } from './media/terrain.js';
import { deepStrictEqual } from 'node:assert';

const file = path => new URL(path, import.meta.url);
const read = path => readFile(file(path), 'utf8');
const stage = await read('media/stage.js');
const model = await read('model.js');
const manifest = {
  source: createHash('sha256').update(stage).update(model).digest('hex'),
  assets: {}
};
const hook = 'const pairedTerrain=new Map();';
if (!stage.includes(hook)) throw Error('Missing initial terrain cache');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  const files = {
    'media/stage.htm': await read('media/stage.htm'),
    'media/stage.css': await read('media/stage.css'),
    'media/drive.css': await read('media/drive.css'),
    'media/drive.js': await read('media/drive.js'),
    'model.js': model,
    'media/pace.js': await read('media/pace.js'),
    'media/stage.js': stage.replace(hook, hook + 'window.initialTerrain=pairedTerrain;')
  };
  await page.route('**/*', route => {
    const path = new URL(route.request().url()).pathname.slice(1);
    const body = files[path];
    if (!body) return route.abort();
    const contentType = path.endsWith('.js') ? 'text/javascript' : path.endsWith('.css') ? 'text/css' : 'text/html';
    return route.fulfill({ body, contentType: contentType + '; charset=utf-8' });
  });
  await page.goto('http://localhost/media/stage.htm');
  for (const key of ['shell', 'twin']) {
    const terrain = await page.evaluate(key => {
      document.querySelector('#worldButton').click();
      document.querySelector('[data-dest="' + key + '"]').click();
      return window.initialTerrain.get(key);
    }, key);
    const raw = encode(terrain);
    deepStrictEqual(decode(raw), terrain);
    const data = gzipSync(raw, { level: 9 });
    manifest.assets[key] = createHash('sha256').update(data).digest('base64');
    await writeFile(file('media/' + key + '.bin'), data);
    console.log(key, data.length);
  }
  await writeFile(file('media/terrain.json'), JSON.stringify(manifest, null, 2) + '\n');
} finally {
  await browser.close();
}
