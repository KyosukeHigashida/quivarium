export default async function ({ page, work, assert, width, checkBackground }) {
  const frame = work.frameLocator('iframe');
  const stage = await (await work.locator('iframe').elementHandle()).contentFrame();
  const el = id => frame.locator('#' + id);
  const trip = () => stage.evaluate(() => document.getElementById('cluster').innerHTML);
  const box = () => work.locator('iframe').evaluate(e => { const r = e.getBoundingClientRect(); return [r.x, r.width, r.height]; });

  // The page can always be scrolled past the stage: some of it stays outside.
  const before = await box();
  assert(before[2] < page.viewportSize().height);
  await work.locator('iframe').evaluate(e => scrollTo(0, scrollY + e.getBoundingClientRect().top - 32));
  await stage.waitForFunction(() => !document.documentElement.hasAttribute('data-peek'));
  assert.equal(await stage.evaluate(() => getComputedStyle(document.getElementById('land')).touchAction), 'none');

  // Reduced motion starts at rest. The first word says what to do.
  if (await el('lesson').isHidden()) {
    await el('look').click();
    await frame.getByText('運転ガイドをもう一度', { exact: true }).click();
  }
  assert.match(await el('lesson').innerText(), /アクセル/);
  // Looking around never ends the guide, and its words wait for the reader.
  const says = () => el('spoken').innerText();
  const look = async () => {
    const r = await work.locator('iframe').boundingBox();
    await page.mouse.move(r.x + r.width / 2, r.y + r.height * .45);
    await page.mouse.down();
    await page.mouse.move(r.x + r.width / 2 + 60, r.y + r.height * .45 + 30, { steps: 4 });
    await page.mouse.up();
  };
  await el('cameraPick').click();
  await el('driveMenu').getByText('遠くから', { exact: true }).click();
  await look();
  assert.match(await says(), /アクセル/);
  await el('pedal').press('ArrowUp', { delay: 300 });
  await stage.waitForFunction(() => document.getElementById('spoken').innerText.includes('加速'));
  await look();
  assert.match(await says(), /加速/);
  await el('nextDrive').click();
  assert.match(await says(), /ハンドル/);
  await el('helm').press('ArrowRight', { delay: 300 });
  await stage.waitForFunction(() => document.getElementById('spoken').innerText.includes('手を離す'));
  // The view was already tried, so the guide goes on to the worlds.
  await el('nextDrive').click();
  assert.match(await says(), /宇宙は/);
  await el('look').click();
  await frame.getByText('運転ガイドをもう一度', { exact: true }).click();
  assert.match(await says(), /アクセル/);
  await el('skipDrive').click();
  assert(await el('lesson').isHidden());
  const viaMenu = async id => {
    await el('look').click();
    await frame.locator('#driveMenu').getByText(id === 'experiment' ? await el('experiment').textContent() : 'この宇宙の解説', { exact: true }).click();
  };
  assert.equal(await el('pedal').getAttribute('aria-valuenow'), '9');
  const still = await trip();
  await page.waitForTimeout(200);
  assert.equal(await trip(), still);
  await el('play').click();
  await stage.waitForFunction(was => document.getElementById('cluster').innerHTML !== was, still);

  // Check the prediction cue before a lap, then resume the same ride.
  await el('toBrane').click();
  assert.match(await el('atlantic').innerText(), /左の車輪は、どちら/);
  await frame.locator('[data-do=again]').click();
  // Start on the sphere. The comparison is available without opening the guide.
  assert.equal(await el('land').getAttribute('data-place'), 'sphere');
  await viaMenu('experiment');
  await el('play').click();
  await stage.waitForFunction(() => +document.querySelector('#land').dataset.travel > 1);
  assert.match(await el('place').innerText(), /間隔/);
  await viaMenu('experiment');
  await viaMenu('read');
  await frame.locator('#atlantic[open]').waitFor();
  await el('atClose').click();
  assert(await el('atlantic').isHidden());

  // No control leaves the stage, and none covers another.
  const controls = () => stage.evaluate(() => {
    const list = [...document.querySelectorAll('#run button')].filter(b => b.offsetParent && !b.closest('#sheet, #garage'))
      .map(b => [b.id || b.textContent.trim(), b.getBoundingClientRect()]);
    return {
      outside: list.filter(([, r]) => r.left < 0 || r.right > innerWidth + .5 || r.top < 0 || r.bottom > innerHeight + .5).map(([id]) => id),
      covering: list.flatMap(([a, r], i) => list.slice(i + 1).filter(([, q]) =>
        Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 1).map(([b]) => a + '/' + b)),
    };
  });
  assert.deepEqual(await controls(), { outside: [], covering: [] });

  // Nine worlds, and choosing one does not pile up in the browser's history.
  const history = await page.evaluate(() => window.history.length);
  await el('worldButton').click();
  assert.equal(await frame.locator('#starChart button').count(), 9);
  // Music is opt-out in the chart, never another overlay on the road.
  await el('driveMusic').waitFor({state:'visible'})
  assert.equal(await el('driveMusic').evaluate(b=>b.closest('header').querySelector('#atClose') !== null),true)
  assert(await el('driveMusic').evaluate(b=>b.getBoundingClientRect().right <= document.getElementById('atClose').getBoundingClientRect().left))
  // Keep the actual thumbnails across dialog replacements, including an intervening guide.
  const previews = await stage.evaluateHandle(() => new Map(
    [...document.querySelectorAll('#starChart [data-dest]')].map(b => [b.dataset.dest, b.querySelector('canvas')])
  ));
  assert.equal(await previews.evaluate(m => m.size), 9);
  await frame.locator('#starChart button', { hasText: '射影平面' }).click();
  await stage.waitForFunction(() => document.getElementById('worldButton').textContent.includes('射影平面'));
  await stage.waitForFunction(() => document.getElementById('place').textContent.includes('1571 m'));
  assert.equal(await page.evaluate(() => window.history.length), history);

  // The glued surface is one press away, from the seat and from outside.
  const dive = () => el('dive').innerText();
  assert.match(await dive(), /ボーイ曲面へ/);
  await el('dive').click();
  assert.match(await dive(), /ほどいて/);
  await el('dive').click();
  assert.match(await dive(), /ボーイ曲面へ/);

  // The ride goes on while a car is chosen, and the choice closes the garage.
  await el('play').click();
  await el('carBtn').click();
  const running = await trip();
  await stage.waitForFunction(was => document.getElementById('cluster').innerHTML !== was, running);
  await frame.locator('#bays button').nth(6).click();
  assert(await el('garage').isHidden());
  await el('play').click();

  // From outside, a vertical drag turns the shape and leaves the page where it is.
  await el('cameraPick').click();
  await el('driveMenu').getByText('遠くから', { exact: true }).click();
  assert.deepEqual(await controls(), { outside: [], covering: [] });
  const [x, , h] = await box(), y = await page.evaluate(() => scrollY);
  const middle = [x + width * .5, 32 + h * .45];
  await page.mouse.move(...middle);
  await page.mouse.down();
  await page.mouse.move(middle[0] + 10, middle[1] + 90, { steps: 4 });
  await page.mouse.up();
  assert.equal(await page.evaluate(() => scrollY), y);
  assert.equal(await stage.evaluate(() => getSelection().toString()), '');

  // The explanation opens over the stage and closes again.
  const fits = () => stage.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  await viaMenu('read');
  await frame.locator('#atlantic[open]').waitFor();
  assert(await fits());
  await page.keyboard.press('Escape');
  await stage.waitForFunction(() => !document.getElementById('atlantic').open);
  // Check both routes, then the three surfaces and the original membrane scene.
  await el('cameraPick').click();
  await el('driveMenu').getByText('運転席', { exact: true }).click();
  for (const key of ['klein','flat','hills','shell','twin','torus','branes']) {
    await el('worldButton').click();
    if (key === 'klein') {
      assert(await previews.evaluate(m => [...m].every(([id, canvas]) => {
        const b = document.querySelector('#starChart [data-dest="' + id + '"]');
        return canvas && b?.querySelector('canvas') === canvas &&
          b.getAttribute('aria-pressed') === String(id === 'rp');
      })), 'the original previews should follow their worlds and update the selection');
      await previews.dispose();
    }
    await frame.locator('[data-dest="' + key + '"]').click();
    await stage.waitForFunction(k => k === 'branes' ? document.querySelector('#worldButton').innerText.includes('膜宇宙') : document.querySelector('#land').dataset.place === k, key);
    assert.deepEqual(await controls(), { outside: [], covering: [] });
    if (key === 'klein') {
      await viaMenu('experiment');
      assert.match(await el('place').innerText(), /管を一周/);
    }
    if (key === 'hills' || key === 'flat') {
      if (key === 'flat') await el('play').click();
      if (key === 'flat') await el('toBrane').click();
      else await viaMenu('experiment');
      await el('play').click();
      await stage.waitForFunction(() => +document.querySelector('#land').dataset.travel > 3);
      assert.match(await el('place').innerText(), /間隔/);
    }
    if (key === 'shell' || key === 'twin') {
      await el('play').click();
      await el('toBrane').click();
      assert.equal(await frame.locator('.neckMap i').count(), key === 'shell' ? 2 : 3);
      // Exercise the connection state before any driving can move the car into a pipe.
      const counts = await stage.evaluate(actions => actions.map(action => {
        document.querySelector('#atlantic [data-do="' + action + '"]').click();
        if (action !== 'new') document.getElementById('play').click(); // Reduced motion pauses restarts.
        document.getElementById('toBrane').click();
        return document.querySelectorAll('#atlantic[open] .neckMap i').length;
      }), key === 'shell' ? ['one', 'two'] : ['new', 'reset']);
      assert.deepEqual(counts, key === 'shell' ? [1, 2] : [4, 3]);
      await el('atClose').click();
    }
    if (key === 'branes') {
      await viaMenu('read');
      assert(await el('sheet').isVisible());
      await el('shutLook').click();
      assert(await el('sheet').isHidden());
    }
  }
  const after = await box();
  before.forEach((v, i) => assert(Math.abs(v - after[i]) < 1));
  await checkBackground();
}
