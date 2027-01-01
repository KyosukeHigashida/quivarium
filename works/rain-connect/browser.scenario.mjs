import { observePlayback, checkPlayback } from "../../tests/playback-observation.mjs";
export default async function ({ page, work, assert, browserName, width }) {
  const map = work.locator('[data-map]');
  const water = work.locator('[name=level]');
  const observed = () => work.getAttribute('data-selection');
  const level = () => work.getAttribute('data-level');
  const setLevel = async value => {
    await water.fill(value);
    await page.waitForSelector('[data-example=rain-connect][data-phase=settled]');
  };
  assert.equal(await level(), '0.54');
  assert.equal(await work.getAttribute('data-result'), 'false');
  assert.equal(await work.locator('.rain-hints').getAttribute('open'), null);
  assert(await work.locator('[data-hint]').isHidden());
  assert.equal(await work.getAttribute('data-component-selected'), 'false');
  await map.press('Enter');
  assert.equal(await work.getAttribute('data-component-selected'), 'true');
  assert(Number(await work.getAttribute('data-component-size')) > 1);
  assert.match(await work.locator('.rain-inspect').innerText(), /成分 .+ マス/);

  const before = await observed();
  await map.press('ArrowRight');
  assert.notEqual(await observed(), before);
  assert.equal(await level(), '0.54');
  await map.scrollIntoViewIfNeeded();
  const box = await map.boundingBox();
  if (browserName === 'chromium' && width === 390) {
    const input = await page.context().newCDPSession(page);
    try {
      const center = { x: box.x + box.width * .28, y: box.y + box.height * .35 };
      await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [center] });
      await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } finally { await input.detach(); }
  } else {
    await page.mouse.click(box.x + box.width * .28, box.y + box.height * .35);
  }
  assert.notEqual(await observed(), before);
  assert.equal(await level(), '0.54');

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const pause = work.locator('[data-act=pause]'), reset = work.locator('[data-act=reset]');
  const observe = () => observePlayback(work, ['[data-act=pause]', '[data-act=clear]', '[data-act=reset]'], ['[data-map]', '[data-detail]']);
  const preview = await water.evaluate(field => {
    const status = document.querySelector('.rain-status');
    const original = field.value;
    const read = value => {
      field.value = value;
      field.dispatchEvent(new Event('input', { bubbles: true }));
      return status.textContent;
    };
    return [read('0.889'), read(original)];
  });
  assert.equal(preview[0], '水準を調整中');
  assert.match(preview[1], /下端に届いていない/);
  await observe();
  const stability = await work.evaluate(async root => {
    await document.fonts.ready;
    const field = root.querySelector('[name=level]');
    const status = root.querySelector('.rain-status');
    const nodes = [root.querySelector('[data-map]'), root.querySelector('[data-detail]'),
      root.querySelector('[data-act=next]'), document.querySelector('.work-interpretation')];
    const read = () => [...nodes.flatMap(node => {
      const { x, y, width, height } = node.getBoundingClientRect();
      return [x, y, width, height];
    }), scrollY];
    const baseline = read();
    let maximum = 0;
    const updates = [];
    const seen = new Set();
    let stale = false;
    const mutations = new MutationObserver(() => updates.push(status.textContent));
    mutations.observe(status, { childList: true, subtree: true });
    for (const value of ['0.60', '0.54', '0.62']) {
      field.value = value;
      field.dispatchEvent(new Event('change', { bubbles: true }));
    }
    const deadline = performance.now() + 6000;
    do {
      await new Promise(requestAnimationFrame);
      seen.add(root.dataset.phase);
      if (root.dataset.phase !== 'settled') {
        stale ||= status.textContent !== '水の通り道を確認中' || root.hasAttribute('data-largest')
          || status.getAttribute('aria-busy') !== 'true';
      }
      maximum = Math.max(maximum, ...read().map((value, index) => Math.abs(value - baseline[index])));
    } while (root.dataset.phase !== 'settled' && performance.now() < deadline);
    mutations.disconnect();
    return { maximum, stale, updates, phases: [...seen], end: root.dataset.phase };
  });
  assert.equal(stability.end, 'settled');
  assert(stability.phases.some(phase => phase !== 'settled'), 'sampled the animated transition');
  assert(stability.maximum <= 1, JSON.stringify(stability));
  assert.equal(stability.stale, false, 'no previous verdict or component count during playback');
  assert.equal(stability.updates.length, 2, 'one pending message and one final verdict');
  assert.equal(stability.updates[0], '水の通り道を確認中');
  assert.match(stability.updates[1], /下端までつながった/);
  assert.equal(await work.locator('.rain-status').getAttribute('aria-busy'), null);
  await checkPlayback(page, assert);
  await observe();
  await water.fill('0.54');
  await page.waitForFunction(() => document.querySelector('[data-example]').dataset.phase !== 'settled');
  await pause.press('Enter');
  assert.equal(await pause.textContent(), '再開');
  assert.equal(await work.locator('.rain-status').textContent(), '水の通り道を確認中');
  await pause.press('Enter');
  await reset.press('Enter');
  assert.equal(await pause.getAttribute('aria-disabled'), 'true');
  await checkPlayback(page, assert);
  await setLevel('0.62');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal(await work.getAttribute('data-result'), 'true');
  const firstPath = await work.getAttribute('data-first-path');
  assert(Number(firstPath) > 1);
  assert.equal(await work.getAttribute('data-path-breaks'), '0');
  assert(Number(await work.getAttribute('data-merge')) > 1);
  assert(Number(await work.getAttribute('data-witness')) > 0);
  await setLevel('0.54');
  assert.equal(await work.getAttribute('data-result'), 'false');
  assert(Number(await work.getAttribute('data-split')) > 1);
  assert.equal(await work.getAttribute('data-first-path'), firstPath);
  assert(Number(await work.getAttribute('data-path-breaks')) > 0);
  assert(Number(await work.getAttribute('data-witness')) > 0);
  assert.match(await work.locator('.rain-status').innerText(), /成分に分裂/);
  await work.locator('[name=edit]').check();
  await work.locator('[data-detail]').click();
  assert.equal(await work.getAttribute('data-edits'), '1');
  await setLevel('0.53');
  assert.equal(await work.getAttribute('data-edits'), '1');
  await work.locator('[data-act=clear]').click();
  assert.equal(await work.getAttribute('data-edits'), '0');

  await work.locator('.rain-hints summary').click();
  await work.locator('[data-act=hint]').click();
  assert.match(await work.locator('[data-hint]').innerText(), /金の印/);
  assert.equal(await level(), '0.53');
  await work.locator('[data-act=next]').click();
  assert.equal(await work.getAttribute('data-seed'), '72');
  await work.locator('[data-act=reset]').click();
  assert.equal(await work.getAttribute('data-seed'), '71');
  assert.equal(await work.getAttribute('data-first-path'), '0');
  assert.equal(await level(), '0.54');
  assert.equal(await work.getAttribute('data-result'), 'false');
}
