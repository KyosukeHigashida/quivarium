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
  assert(await el('hint').isVisible());
  const still = await trip();
  await page.waitForTimeout(200);
  assert.equal(await trip(), still);
  await el('play').click();
  await stage.waitForFunction(was => document.getElementById('cluster').innerHTML !== was, still);

  // The first explanation is one gentle window about the ladder.
  await el('look').click();
  assert(await el('sheet').isVisible());
  await el('shutLook').click();
  assert(await el('sheet').isHidden());

  // No control leaves the stage, and none covers another.
  const controls = () => stage.evaluate(() => {
    const list = [...document.querySelectorAll('#run button')].filter(b => b.offsetParent && !b.closest('#sheet, #garage'))
      .map(b => [b.id, b.getBoundingClientRect()]);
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
  await frame.locator('#starChart button', { hasText: '射影平面' }).click();
  await stage.waitForFunction(() => document.getElementById('worldButton').textContent.includes('射影平面'));
  await stage.waitForFunction(() => document.getElementById('place').textContent.includes('1571 m'));
  assert.equal(await page.evaluate(() => window.history.length), history);

  // From outside, a vertical drag turns the shape and leaves the page where it is.
  await el('mirrorBar').click();
  await el('views').waitFor();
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
  await el('look').click();
  await frame.locator('#atlantic[open]').waitFor();
  assert(await fits());
  await page.keyboard.press('Escape');
  await stage.waitForFunction(() => !document.getElementById('atlantic').open);
  const after = await box();
  before.forEach((v, i) => assert(Math.abs(v - after[i]) < 1));
  await checkBackground();
}
