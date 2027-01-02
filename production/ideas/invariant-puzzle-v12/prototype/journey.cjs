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
  // 3×3 の盤の大きさと位置を、毎コマ見張る。一度でも動けば失敗
  await p.addInitScript(() => {
    window.places = {}
    const look = () => {
      const el = document.querySelector('#world #board')
      if (el && el.style.getPropertyValue('--w') === '3' && el.style.getPropertyValue('--h') === '3') {
        const r = el.getBoundingClientRect()
        window.places[[r.x, r.y, r.width, r.height].map((x) => x.toFixed(1)).join()] ??=
          location.hash + ' ' + document.getElementById('message').textContent
      }
      const lead = document.getElementById('lead')
      if (innerWidth < 761 && lead && lead.scrollHeight > lead.clientHeight + 2)
        window.spill = lead.textContent
      requestAnimationFrame(look)
    }
    addEventListener('DOMContentLoaded', look)
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const el = (s) => p.locator('#world ' + s) // 扉をくぐる間は、古い世界の写しも残っている
  const key = (name) => p.getByRole('button', { name, exact: true })
  const tap = async (item) => {
    const loc = typeof item === 'string' ? key(item) : item
    await p.waitForSelector('#veil', { state: 'hidden' })
    await loc.waitFor()
    await p.waitForFunction(() => !document.getElementById('world').inert)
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
    if ((await key('ヒント').getAttribute('aria-pressed')) === 'false') await tap('ヒント')
    for (let n = 0; n < 40 && (await key('ヒント').count()); n++) {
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
    assert.match(await el('#message').innerText(), /光っている駒/)
    for (let n = 0; n < 3; n++) {
      await solve()
      if (n < 2) await tap('つぎの盤')
    }
    await tap('裏へ') // そろった絵のまま渡る。途中の盤なら、その並びのまま渡る
    await el('nav .inner').waitFor() // 奥の扉は、初めから見えている
    await tap(cell(0))
    await tap(cell(1))
    await tap('おまかせで、すべらせる')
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
    await tap(cell(0))
    await tap(cell(2))
    await p.waitForTimeout(600)
    await shot('swap')
    assert.match(await el('#message').innerText(), /そろった/)
    await tap('なぜ？　輪を数えてみる')
    for (const i of [4, 0, 2]) {
      await p.waitForFunction((i) => !document.querySelectorAll('#world #board button')[i].disabled, i)
      await tap(cell(i))
    }
    await tap('ほかの紐も結ぶ')
    assert.match(await el('#message').innerText(), /7 個/)
    await shot('walk')
    for (const [a, c, said] of [
      [0, 1, /7 個から 6 個/],
      [0, 1, /6 個から 7 個/],
      [3, 6, /奇数と偶数は、かわりばんこ/],
    ]) {
      await tap(cell(a))
      await tap(cell(c))
      assert.match(await el('#message').innerText(), said)
      await p.waitForTimeout(700)
    }
    await shot('ring')
    await tap('なぜ、いつも一つだけ変わる？')
    await p.getByText('輪が二つ。').waitFor()
    const bead = (i) => el('.beads button').nth(i)
    for (const [a, c, said] of [
      [0, 1, /一つにつながった/],
      [0, 3, /二つに分かれた/],
    ]) {
      await tap(bead(a))
      await tap(bead(c))
      await p.waitForFunction(
        (t) => new RegExp(t).test(document.getElementById('message').textContent),
        said.source,
      )
      await shot('knot' + c)
    }
    await tap('盤にもどる')
    await tap('混ぜてみる')
    await tap('つぎは、空きマス')
    await tap('塗ってみる')
    for (const i of [7, 4, 5]) {
      await tap(cell(i))
      await p.waitForTimeout(250)
    }
    await tap('輪の数も、並べてみる')
    await tap(cell(4))
    await p.waitForTimeout(500)
    await tap(cell(0))
    await tap(cell(1))
    assert.match(await el('#message').innerText(), /食いちがった/)
    await tap('何手か、すべらせる')
    await key('この色で、見ぬいてみる').waitFor({ timeout: 15000 })
    await shot('pair')
    assert.match(await el('#message').innerText(), /食いちがったまま/)
    await tap('この色で、見ぬいてみる')
    await tap(el('nav .inner'))
    assert.match(await el('#message').innerText(), /もう一枚の扉/)
    await tap(cell(1))
    await shot('judge')
    await tap('そろわない')
    await tap('つぎの盤')
    await tap('そろう')
    await el('#board .door').waitFor({ timeout: 20000 })
    await shot('inner')
    // 表へも、扉から出る。行って戻っても、奥の扉は開いたまま
    await tap('表へもどる')
    await key('ヒント').waitFor()
    await tap('裏へ')
    await tap(el('nav .inner'))
    await p.getByText('小さな一周').waitFor()
    for (const i of [7, 4, 5, 8, 5, 4, 7, 8]) await tap(cell(i))
    await tap('離れた駒も回す')
    await tap(cell(0))
    const next = async () => tap(cell(await p.evaluate(() => board.allowed[0])))
    for (let n = 0; n < 2; n++) await next()
    await shot('hand')
    await tap('おまかせで運ぶ')
    await key('おまかせで一周').waitFor()
    await shot('carry')
    await el('input').focus()
    await p.keyboard.press('ArrowLeft')
    await p.keyboard.press('ArrowRight')
    for (let n = 0; n < 4; n++) await next()
    await tap('おまかせで戻る')
    await tap('この技で、そろえてみる')
    for (let round = 0; round < 2; round++) {
      for (let n = 0; n < 7; n++) {
        await p.waitForFunction(
          () =>
            document.querySelector('#veil').hidden &&
            (document.querySelector('#board .offer') || document.querySelector('#board .covered')) &&
            document.querySelector('#board button:not(:disabled), #actions .main'),
          null,
          { timeout: 15000 },
        )
        if (await key('そろっている').count()) break
        await tap(el('#board button:enabled').first())
      }
      await shot('repair')
      await tap(round ? '逆になっている' : 'そろっている')
      await key('表へ帰る').waitFor()
      assert.match(await el('#message').innerText(), /当たり/)
      await p.waitForTimeout(reduce ? 60 : 3000)
      await shot('reveal' + round)
      if (!round) await tap('食いちがった盤でも試す')
    }
    await tap('表へ帰る')
    await key('裏へ').waitFor()
    await p.waitForSelector('#veil', { state: 'hidden' })
    assert.match(await el('#message').innerText(), /理由を知っている/)
    await shot('home')
    const [places, spill] = await p.evaluate(() => [window.places, window.spill])
    assert.equal(Object.keys(places).length, 1, '盤が動いた ' + JSON.stringify(places))
    assert(!spill, '見出しの文が二行に収まらない ' + spill)
    assert.deepEqual(errors, [])
    console.log('ok', width, height, reduce)
  } catch (e) {
    console.error(
      width,
      errors,
      await p
        .locator('body')
        .innerText()
        .then((s) => s.slice(0, 500)),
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
