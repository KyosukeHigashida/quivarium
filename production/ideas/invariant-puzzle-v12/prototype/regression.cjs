const assert = require('node:assert/strict'),
  { chromium } = require('playwright')
const url = require('node:url').pathToFileURL(__dirname + '/dist/index.html').href
;(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME })
  try {
    const p = await b.newPage({ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    await p.goto(url + '#swap')
    const press = async (...seq) =>
      p.evaluate((seq) => seq.forEach((i) => document.querySelectorAll('#board button')[i].click()), seq)
    await press(0, 1, 2, 3)
    assert.equal(await p.evaluate(() => swapping.count), 2)
    await press(0, 1, 2, 3)
    assert.equal(await p.evaluate(() => swapping.record[4]), true)
    await press(5, 7)
    await p.click('nav [data-tab=why]')
    await p.waitForTimeout(400)
    assert.deepEqual(await p.evaluate(() => why.seen), {})
    await press(7, 0, 1)
    await p.getByText('輪って、なに？').click()
    await p.getByText('紐をぜんぶ結ぶ').click()
    await p.getByText('そろった盤に戻す').click()
    await press(7, 8, 8, 7)
    assert.match(await p.innerText('#message'), /8 個から 9/)
    await p.click('nav [data-tab=swap]')
    assert.equal(await p.evaluate(() => board.a[5]), 7)
    const r = await p.locator('#board').boundingBox()
    const { observeInteraction } = await import('../../../../tests/interaction-quality.mjs')
    for (let n = 0; n < 2; n++)
      console.log(
        await observeInteraction(
          p,
          async () => {
            await p.mouse.move(r.x + r.width / 6, r.y + r.height / 6)
            await p.mouse.down()
            await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2, { steps: 5 })
            assert.equal(await p.locator('.hint rect').count(), 1)
            await p.mouse.move(r.x - 8, r.y + r.height / 2, { steps: 4 })
            await p.mouse.up()
          },
          { marker: '#board .tile', expected: 9 },
        ),
      )
    assert.equal(await p.evaluate(() => swapping.count), 5)
    await p.goto(url + '?keys#play')
    await p.locator('#board button:enabled').first().focus()
    await p.keyboard.press(
      await p.evaluate(
        () =>
          ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'][
            [1, -1, 3, -3].indexOf(Model.neighbours(3, board.a)[0] - Model.hole(board.a))
          ],
      ),
    )
    assert(await p.evaluate(() => board.el.contains(document.activeElement)))
    assert.deepEqual(errors, [])
  } finally {
    await b.close()
  }
})()
