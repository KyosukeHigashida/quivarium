// Only use visible controls. Application state is never injected.
const assert = require('node:assert/strict'),
  { chromium } = require('playwright')
const url = require('node:url').pathToFileURL(__dirname + '/dist/index.html').href
async function journey(b, width, height, reduce) {
  const phone = width < 1000
  const p = await b.newPage({
    viewport: { width, height },
    hasTouch: phone,
    isMobile: phone,
    reducedMotion: reduce ? 'reduce' : 'no-preference',
  })
  p.setDefaultTimeout(12000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const el = (s) => p.locator(s)
  const key = (name) => p.getByRole('button', { name, exact: true })
  const tap = async (item) => {
    const loc = typeof item === 'string' ? key(item) : item
    await loc.waitFor()
    await p.waitForSelector('#veil', { state: 'hidden' })
    const rect = await loc.boundingBox(),
      board = await el('#board').boundingBox()
    const fits = (r) => r.y >= -1 && r.y + r.height <= height + 1
    assert(fits(rect) && fits(board), JSON.stringify([width, await loc.innerText(), rect, board]))
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    const point = [rect.x + rect.width / 2, rect.y + rect.height / 2]
    if (phone) await p.touchscreen.tap(...point)
    else await p.mouse.click(...point)
  }
  const cell = (i) => el('#board button').nth(i)
  const shot = async (name) => {
    if (process.env.SHOTS) await p.screenshot({ path: '/tmp/' + width + name + '.png' })
  }
  const solve = async () => {
    for (let n = 0; n < 40 && (await key('ヒント').count()); n++) {
      await tap('ヒント')
      const h = await el('#board .hint rect').boundingBox()
      const index = await p.evaluate(
        ({ x, y, width, height }) => document.elementFromPoint(x + width / 2, y + height / 2).dataset.at,
        h,
      )
      await tap(cell(+index))
      if (!reduce) await p.waitForTimeout(190)
    }
    await key('つぎの盤').waitFor()
  }
  try {
    await p.goto(url)
    await shot('start')
    await tap('2 × 2')
    for (let n = 0; n < 3; n++) {
      await solve()
      if (n < 2) await tap('つぎの盤')
    }
    await tap('つぎの盤')
    await tap('裏へ')
    await tap(cell(0))
    await tap(cell(1))
    await tap('おまかせでそろえる')
    await tap('残す二枚を選ぶ')
    await tap(cell(0))
    await tap(cell(2))
    await key('残す二枚を選ぶ').waitFor({ state: 'visible' })
    await p.waitForFunction(
      () =>
        ![...document.querySelectorAll('#actions button')].some(
          (b) => b.disabled && b.textContent === '残す二枚を選ぶ',
        ),
    )
    assert.match(await el('#message').innerText(), /1 と 3/)
    await shot('swap')
    await tap('二枚の札へ')
    await tap(cell(7))
    await tap(cell(8))
    await tap(cell(1))
    await tap(cell(2))
    await tap('札のしくみをのぞく')
    await tap(cell(2))
    await tap(cell(1))
    await p.waitForTimeout(550)
    await shot('why')
    await tap('見ぬいてみる　→')
    await tap(cell(1))
    await shot('judge')
    await tap('そろわない')
    await tap('つぎの盤')
    await tap('そろう')
    await tap('表へ持ち帰って、自分でそろえる')
    await key('ヒント').waitFor()
    await solve()
    await tap(el('#board .door'))
    await key('やり直す').waitFor()
    for (const i of [7, 4, 5, 8, 5, 4, 7, 8]) await tap(cell(i))
    await tap('離れた駒を運ぶ')
    await tap(cell(0))
    await tap('行き')
    await key('一周').waitFor()
    await shot('carry')
    await el('input').focus()
    await p.keyboard.press('ArrowLeft')
    await p.keyboard.press('ArrowRight')
    await tap('一周')
    await tap('帰り')
    await tap('一枚ずつ帰す')
    await tap('空きを右下へ')
    for (let round = 0; round < 2; round++) {
      for (let n = 0; n < 7; n++) {
        await p.waitForSelector('#actions button')
        if (await key('正しい').count()) break
        if (await key('空きを右下へ').count()) {
          await tap('空きを右下へ')
          continue
        }
        await tap(el('#board button:enabled').first())
      }
      await shot('repair')
      await tap(round ? '逆' : '正しい')
      assert.match(await el('#message').innerText(), /当たり/)
      if (!round) await tap('別の盤')
    }
    await tap('表へ帰る')
    await key('奥へ').waitFor()
    assert.deepEqual(errors, [])
    console.log('ok', width, height, reduce)
  } catch (e) {
    console.error(
      width,
      errors,
      await el('body')
        .innerText()
        .then((s) => s.slice(0, 270)),
    )
    await shot('fail')
    throw e
  } finally {
    await p.context().close()
  }
}
;(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME })
  try {
    for (const [w, h, r] of [
      [375, 667, true],
      [812, 375, true],
      [390, 844, false],
      [1280, 800, true],
    ])
      if (!process.env.W || w == process.env.W) await journey(b, w, h, r)
  } finally {
    await b.close()
  }
})()
