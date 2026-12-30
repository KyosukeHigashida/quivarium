// UTF-8 header followed by the exact three doubles and visibility mask for each sample.
export function encode({ wells, lines }) {
  const header = new TextEncoder().encode(JSON.stringify({
    wells, rows: lines.map(({ b, axis, major, row }) => [b, axis, major, row.length])
  }) + '\n');
  const bytes = new Uint8Array(header.length + lines.reduce((n, m) => n + m.row.length * 25, 0));
  bytes.set(header);
  const view = new DataView(bytes.buffer);
  let i = header.length;
  for (const { row, mask } of lines) {
    for (let j = 0; j < row.length; j++) {
      for (const x of row[j]) { view.setFloat64(i, x, true); i += 8; }
      bytes[i++] = +mask[j];
    }
  }
  return bytes;
}

export function decode(bytes) {
  const newline = bytes.indexOf(10);
  const { wells, rows } = JSON.parse(new TextDecoder().decode(bytes.subarray(0, newline)));
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  let i = newline + 1;
  const lines = rows.map(([b, axis, major, n]) => {
    const row = [], mask = [];
    for (let j = 0; j < n; j++, i += 25) {
      row.push([view.getFloat64(i, true), view.getFloat64(i + 8, true), view.getFloat64(i + 16, true)]);
      mask.push(Boolean(bytes[i + 24]));
    }
    return { b, axis, major, row, mask };
  });
  if (i !== bytes.length) throw Error('Invalid terrain length');
  return { wells, lines };
}

export async function preload(pending, cache) {
  if (!globalThis.DecompressionStream || navigator.connection?.saveData) return;
  const { assets } = await (await fetch(new URL('terrain.json', import.meta.url))).json();
  await Promise.allSettled(['shell', 'twin'].map(async key => {
    if (cache.has(key)) return;
    const url = new URL(key + '.bin', import.meta.url);
    url.searchParams.set('v', assets[key].slice(0, 12));
    const response = await fetch(url, { priority: 'low', integrity: 'sha256-' + assets[key] });
    if (!response.ok) return;
    const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
    const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
    // Finish loading without replacing a live or already cached scene.
    if (!cache.has(key)) pending.set(key, () => decode(bytes));
  }));
}
