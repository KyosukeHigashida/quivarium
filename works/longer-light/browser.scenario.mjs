export default async function ({ page, work, assert, settle, checkBackground }) {
  const el = id => work.locator('#' + id);
  const chapter = i => work.locator('#chapters button').nth(i).click();
  const shows = (id, text) => page.waitForFunction(([id, text]) => document.querySelector('[data-example] > div').shadowRoot
    .getElementById(id).textContent.includes(text), [id, text]);
  const state = async label => page.waitForFunction(label => document.querySelector('[data-example] > div').shadowRoot
    .getElementById('play').title === label, label);
  // Every visible word on the plate, to show that nothing flickers while light runs.
  const words = () => work.evaluate(root => root.firstElementChild.shadowRoot.querySelector('.body').innerText);

  // A question and one thing to do come before anything moves.
  await shows('ask', '先に着くのは');
  await shows('try', '予想してから');
  await state('再生');
  assert.equal(await el('tune').inputValue(), '0');
  const top = () => el("space").evaluate(e=>e.getBoundingClientRect().top+scrollY);
  const initialTop = await top();
  await el('play').click();
  await state('一時停止');
  await shows('try', 'ゴールに着く順');
  const still = await words();
  assert(!still.includes('予想してから'));
  for (let i = 0; i < 6; i++) {
    await page.waitForTimeout(120);
    assert.equal(await words(), still);
  }
  assert(Number(await el('tune').inputValue()) > 0);
  await el('play').click();
  await state('再生');
  const held = await el('tune').inputValue();
  await page.waitForTimeout(150);
  assert.equal(await el('tune').inputValue(), held);
  // The race runs once, then rests at the end; the button runs it again.
  await el('tune').fill('985');
  await el('play').click();
  await state('再生');
  assert.equal(await el('tune').inputValue(), '1000');
  await shows('try','白が青より先に着きました');
  assert(Math.abs(await top()-initialTop)<1,'result moved the canvas');
  await el('play').click();
  await state('一時停止');
  assert(Number(await el('tune').inputValue()) < 500);
  await shows('try','ゴールに着く順');
  await el('reset').click();
  assert.equal(await el('tune').inputValue(), '0');

  await shows('try','予想してから');
  // Moving the goal races the new arrangement at once.
  await el('art').scrollIntoViewIfNeeded();
  let art = await el('art').boundingBox();
  assert(art.width >= 240 && art.height >= 180);
  const ticks = () => el('ticks').evaluate(e => e.dataset.d);
  const before = await ticks();
  await page.mouse.click(art.x + art.width * .3, art.y + art.height * .85);
  await state('一時停止');
  assert.notEqual(await ticks(), before);
  await el('reset').click();

  // Every control stays inside the plate.
  assert(await work.evaluate(root => {
    const edge = root.getBoundingClientRect().right;
    return [...root.firstElementChild.shadowRoot.querySelectorAll('button')].every(b => b.getBoundingClientRect().right <= edge);
  }), 'a control leaves the plate');
  // The picture carries no buttons.
  assert(await work.evaluate(root => {
    const at = id => root.firstElementChild.shadowRoot.getElementById(id).getBoundingClientRect(), space = at('space');
    return at('sign').bottom <= space.top && at('play').top >= space.bottom;
  }), 'a button covers the picture');

  // The board opens on what the light is doing now, then explains step by step.
  const walk = async titles => {
    for (const [i, title] of titles.entries()) {
      await el('noteNext').click();
      assert.equal(await el('noteTitle').textContent(), title);
      await page.waitForTimeout(120);
    }
    await el('noteNext').click();
    assert.equal(await el('notes').isVisible(), false);
    assert.equal(await el('sign').getAttribute('aria-expanded'), 'false');
  };
  const now = async (value, text) => { await el('tune').fill(String(value)); await shows('noteText', text); };
  assert.equal(await el('notes').isVisible(), false);
  await el('sign').click();
  assert.equal(await el('sign').getAttribute('aria-expanded'), 'true');
  await shows('noteText', '同時に出発');
  await now(1000, '白が先に着きました');
  await now(10, '同時に出発');
  await walk(['いちばん短い道は、直線', 'オレンジの側では、遅くなる', '遅い側を、短く抜ける', '曲がりすぎると、損', '谷の底で、光は折れる']);

  await chapter(1);
  await shows('ask', '寄り道');
  art = await el('art').boundingBox();
  await el('sign').click();
  // Near: straight wins. Far: the detour wins. The balls are moved with a finger or the mouse.
  const separate = async part => {
    await page.mouse.move(art.x + art.width * .6, art.y + art.height * .55);
    art = await el('art').boundingBox();
    await page.mouse.move(art.x + art.width * .6, art.y + art.height * .55);
    await page.mouse.down();
    await page.mouse.move(art.x + art.width * part, art.y + art.height * .55, { steps: 4 });
    await page.mouse.up();
  };
  await page.waitForTimeout(500);
  await separate(.56);
  await now(1000, '青が先に着きました');
  await shows('try','青が白より先に着きました');
  await separate(.93);
  await now(1000, '白が先に着きました');
  await shows('try','白が青より先に着きました');
  await walk(['光は、円く広がる', '速い側で、先へ伸びる', '斜めの直線は、円の集まり', 'ゴールに届く、一本']);

  await chapter(2);
  await shows('ask', 'すべての道');
  const offsets=()=>work.locator('#pairs output').evaluateAll(nodes=>nodes.map(n=>Number(n.dataset.cycles)));
  const initial=await offsets();
  assert(initial[1]>initial[0], 'nearby paths differ less near the fastest path');
  // The button carries the wavelength along the rail; the rail can also be moved by hand.
  const start = Number(await el('tune').inputValue());
  await el('tune').fill('300');
  // The diagram commits both waveforms on the next animation frame.
  // SiteMath may already be settled before that frame.
  await page.waitForFunction(previous => {
    const root = document.querySelector('[data-example] > div').shadowRoot;
    return Number(root.querySelectorAll('#pairs output')[1].dataset.cycles) !== previous;
  }, initial[1]);
  const shifted=await offsets();
  assert(shifted[1]>initial[1], 'same path delay spans more periods');
  await el('play').click();
  await state('一時停止');
  await page.waitForFunction(() => Number(document.querySelector('[data-example] > div').shadowRoot.getElementById('tune').value) > 330);
  await el('tune').fill('700');
  await state('再生');
  assert(start < 100);
  // Scrubbing the wavelength costs a fixed, small number of strokes at every setting.
  const strokes = await page.evaluate(async () => {
    const rail = document.querySelector('[data-example] > div').shadowRoot.getElementById('tune');
    const own = CanvasRenderingContext2D.prototype.stroke, counts = [];
    let n = 0;
    CanvasRenderingContext2D.prototype.stroke = function (...args) { n++; return own.apply(this, args); };
    for (let i = 0; i < 90; i++) {
      rail.value = (i * 377) % 1001;
      rail.dispatchEvent(new Event('input'));
      n = 0;
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
      counts.push(n);
    }
    CanvasRenderingContext2D.prototype.stroke = own;
    return Math.max(...counts);
  });
  assert(strokes > 0 && strokes < 400, `${strokes} strokes in two frames`);
  await el('sign').click();
  await now(1000, '一本残りました');
  await el('noteNext').click();
  await el('noteNext').click();
  assert.equal(await el('noteTitle').textContent(), '波長は、波ひとつ分の長さ');
  assert.equal(await el('noteInk').isVisible(), true);
  await el('noteNext').click();
  await el('noteNext').click();
  await shows('probeText', '強め合う');
  await el('noteNext').click();
  await shows('probeText', '打ち消し合う');
  await el('noteClose').click();
  assert.equal(await el('notes').isVisible(), false);
  await chapter(0);
  await shows('ask', '先に着くのは');
  // Double-clicking and dragging over labels selects nothing; the page's prose stays selectable.
  for (const id of ['ask', 'try', 'sign']) await el(id).dblclick();
  const label = await el('try').boundingBox();
  await page.mouse.move(label.x + 5, label.y + 5);
  await page.mouse.down();
  await page.mouse.move(label.x + label.width - 5, label.y + label.height - 5, { steps: 5 });
  await page.mouse.up();
  assert.equal(await page.evaluate(() => getSelection().toString()), '');
  assert.notEqual(await page.evaluate(() => {
    const prose = document.querySelector('.work-interpretation p');
    return getComputedStyle(prose).userSelect;
  }), 'none');
  await settle();
  await checkBackground();
}
