export default async function ({ page, work, assert, width, checkBackground }) {
  const handle = await work.locator('iframe').elementHandle();
  const stage = await handle.contentFrame();
  const frame = work.frameLocator('iframe');
  const key = name => frame.getByRole('button', { name, exact: true });
  const box = () => handle.evaluate(e => { const r = e.getBoundingClientRect(); return [r.x, r.y + scrollY, r.width, r.height].map(Math.round); });
  // 盤は、どの場面でも同じ大きさで同じ所にある
  const place = () => stage.evaluate(() => {
    const r = document.querySelector('#world #board').getBoundingClientRect();
    return [r.x, r.y + scrollY, r.width, r.height].map(Math.round);
  });
  const fits = async () => assert(await stage.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  const outer = await box(), home = await place();
  const prose = await page.locator('.work-interpretation').innerText();

  // はじめの盤は、つぎに押す駒が光っている
  assert.equal(await key('ヒント').getAttribute('aria-pressed'), 'true');
  assert(await stage.evaluate(() => board.hinted >= 0));

  // ドラッグ途中で画面を離れても盤とヒントが戻り、次の一手を受け付ける。
  const first = await stage.evaluate(() => board.hinted);
  const tile = frame.locator('#board button').nth(first);
  await tile.scrollIntoViewIfNeeded();
  const r = await tile.boundingBox();
  await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
  await page.mouse.down();
  await page.mouse.move(r.x + r.width * .8, r.y + r.height / 2);
  assert(await stage.evaluate(() => board.drag?.moved));
  await stage.evaluate(() => window.dispatchEvent(new Event('blur')));
  assert(await stage.evaluate(i => !board.drag && board.hinted === i, first));
  await page.mouse.up();
  await tile.click();
  assert(await stage.evaluate(i => Model.hole(board.a) === i, first));

  // ヒントに従って三枚そろえると、最後の一枚が扉になる
  await key('2 × 2').click();
  const squares = await place();
  for (let n = 0; n < 3; n++) {
    for (let k = 0; k < 40 && await key('ヒント').count(); k++) {
      if (await key('ヒント').getAttribute('aria-pressed') === 'false') await key('ヒント').click();
      const i = await stage.evaluate(() => board.hinted);
      await frame.locator('#board button').nth(i).click();
    }
    if (n < 2) await key('つぎの盤').click();
  }
  await frame.locator('#actions').getByRole('button', { name: '扉の向こうへ' }).click();

  // 裏: 二枚の入れかえ一回では直らず、離れた空きへも置き直せる
  await stage.waitForFunction(() => tab === 'swap' && document.getElementById('veil').hidden);
  assert.deepEqual(await place(), home);
  await frame.locator('nav .inner').waitFor();
  for (const i of [0, 1]) await frame.locator('#board button').nth(i).click();
  await key('おまかせで、すべらせる').click();
  await stage.waitForFunction(() => swapping.record[1] === false);
  await fits();

  // 輪の数: 二枚を入れかえるたびに、ちょうど一つだけ変わる
  await frame.locator('nav [data-tab=ring]').click();
  for (const i of [4, 0, 2]) await frame.locator('#board button').nth(i).click();
  await key('ほかの紐も結ぶ').click();
  await key('混ぜてみる').waitFor();
  await stage.waitForFunction(() => !board.locked);
  const rings = () => stage.evaluate(() => Model.loops(board.a).length);
  for (const [i, j] of [[0, 1], [3, 6], [0, 1], [4, 7], [2, 5], [1, 4]]) {
    const before = await rings();
    for (const k of [i, j]) await frame.locator('#board button').nth(k).click();
    assert.equal(Math.abs(await rings() - before), 1);
    await stage.waitForFunction(() => !board.locked);
  }
  // 札は一枚ずつふえ、どれも同じ大きさ
  const cards = () => stage.evaluate(() => [...document.querySelectorAll('.ledger b')].map(b => b.offsetWidth + 'x' + b.offsetHeight));
  assert.equal((await cards()).length, 4); // 六回入れかえても、四枚まで
  assert.equal(new Set(await cards()).size, 1);
  assert.deepEqual(await place(), home);
  await fits();

  // 空きマス: 塗ってから、すべらせる
  await frame.locator('nav [data-tab=pair]').click();
  await key('塗ってみる').click();
  await stage.waitForFunction(() => board.painted);
  assert.deepEqual(await place(), home);
  await fits();

  // 大きな盤: 端から小さくして解き、数字を出し入れできる
  await key('表へもどる').click();
  await stage.waitForFunction(() => tab === 'play' && document.getElementById('veil').hidden && !play.mixing);
  await key('大きな盤').click();
  assert.deepEqual(await place(), home);
  for (const name of ['8 × 8', '4 × 4']) await key(name).click();
  assert.deepEqual(await place(), home);
  await key('数字').click();
  await stage.waitForFunction(() => getComputedStyle(document.querySelector('#world .label')).opacity === '0');
  await key('おまかせで解く').click();
  await stage.waitForFunction(() => grand.done && Model.solved(board.a));
  await key('数字').click();
  await fits();

  // 盤の外の枠と文章は、遊んでいる間に動かない
  assert.deepEqual(await box(), outer);
  assert.equal(await page.locator('.work-interpretation').innerText(), prose);
  assert(squares[2] > 100 && width > 0);
  await checkBackground();
}
