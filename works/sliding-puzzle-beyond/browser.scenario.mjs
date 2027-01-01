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

  // ヒントに従って三枚そろえると、最後の一枚が扉になる
  await key('2 × 2').click();
  const squares = await place();
  for (let n = 0; n < 3; n++) {
    for (let k = 0; k < 40 && await key('ヒント').count(); k++) {
      await key('ヒント').click();
      const i = await stage.evaluate(() => board.hinted);
      await frame.locator('#board button').nth(i).click();
    }
    if (n < 2) await key('つぎの盤').click();
  }
  await frame.locator('#actions').getByRole('button', { name: '扉の向こうへ' }).click();

  // 裏: 二枚の入れかえ一回では直らず、離れた空きへも置き直せる
  await stage.waitForFunction(() => tab === 'swap' && document.getElementById('veil').hidden);
  assert.deepEqual(await place(), home);
  for (const i of [0, 1]) await frame.locator('#board button').nth(i).click();
  await key('おまかせでそろえる').click();
  await stage.waitForFunction(() => swapping.record[1] === false);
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
