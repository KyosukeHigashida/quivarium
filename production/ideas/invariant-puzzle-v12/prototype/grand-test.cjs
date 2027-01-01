// 大きな盤。解き方の正しさ、画面の動き、盤の位置、とっておいた盤
const assert = require('node:assert/strict'),
  { chromium } = require('playwright'),
  M = require('./dist/model.js')
const url = require('node:url').pathToFileURL(__dirname + '/dist/index.html').href
// でたらめな盤を peel だけで解く。そろえた端には二度と触れない
function solver() {
  const out = []
  for (let w = 3; w <= 8; w++) {
    const games = w < 7 ? 200 : 12
    let most = 0
    for (let n = 0; n < games; n++) {
      let a = M.random(w, w),
        moves = 0,
        size = w
      for (let stage; (stage = M.peel(w, a));) {
        const k = M.rings(w, a)
        assert.equal(stage.m, w - k)
        assert(stage.m <= size && stage.path.length)
        size = stage.m
        let gone = 0
        for (const i of stage.path) {
          const z = M.hole(a)
          assert(M.near(w, i, z) && i % w >= k && Math.floor(i / w) >= k)
          // ヒントは一手ごとに組み直すので、残りが必ず一手ずつ減ること
          if (stage.pieces.length && n < 3) {
            const again = M.peel(w, a)
            assert.deepEqual(again.pieces, stage.pieces)
            assert.equal(again.path.length, stage.path.length - gone++)
          }
          a = M.swap(a, i, z)
          moves++
        }
      }
      assert(M.solved(a))
      most = Math.max(most, moves)
    }
    out.push(w + '×' + w + ' 最多 ' + most + ' 手')
  }
  return out.join('、')
}
;(async () => {
  console.log('ok', solver())
  const b = await chromium.launch({ executablePath: process.env.CHROME })
  const errors = []
  const fresh = async (width, height, reducedMotion = 'no-preference') => {
    const p = await b.newPage({
      viewport: { width, height },
      isMobile: width < 1000,
      hasTouch: width < 1000,
      reducedMotion,
    })
    p.setDefaultTimeout(60000)
    p.on('pageerror', (e) => errors.push(e.message))
    await p.goto(url)
    return p
  }
  const key = (p, name) => p.getByRole('button', { name, exact: true })
  const rect = (p) =>
    p.evaluate(() => {
      const r = document.querySelector('#world #board').getBoundingClientRect()
      return [r.x, r.y + scrollY, r.width, r.height].map((x) => x.toFixed(1)).join()
    })
  // 大きさを変えても、おまかせの間も、盤は動かない。ボタンは画面に収まる
  for (const [width, height] of [
    [375, 667],
    [390, 844],
    [812, 375],
    [1280, 800],
  ]) {
    const p = await fresh(width, height),
      home = await rect(p)
    await p.click('nav [data-tab=grand]')
    for (const w of [4, 5, 6, 7, 8]) {
      await p
        .locator('#shapes button')
        .nth(w - 4)
        .click()
      assert.equal(await p.evaluate(() => board.w), w)
      assert.equal(await rect(p), home)
    }
    await key(p, 'おまかせで解く').click()
    await p.waitForTimeout(900)
    assert.equal(await rect(p), home)
    for (const name of ['とめる', 'はやく']) {
      const r = await key(p, name).boundingBox()
      assert(r.y + r.height <= height, [name, width, r.y + r.height].join(' '))
    }
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    assert(await p.evaluate(() => innerWidth > 760 || $('lead').scrollHeight <= $('lead').clientHeight + 2))
    await key(p, 'とめる').click()
    await p.waitForTimeout(400)
    const kept = await p.evaluate(() => board.a.join())
    // 開き直しても、つづきから
    await p.reload()
    await p.waitForTimeout(200)
    assert.equal(await p.evaluate(() => board.w + ' ' + board.a.join()), '8 ' + kept)
    await p.close()
  }
  console.log('ok 盤は動かず、途中の盤も残る')
  // ヒントだけで 4×4 を自分の手でそろえると、絵が飾られる
  {
    const p = await fresh(390, 844, 'reduce')
    await p.click('nav [data-tab=grand]')
    for (let n = 0; n < 400 && !(await p.evaluate(() => grand.done)); n++) {
      await key(p, 'ヒント').tap()
      const i = await p.evaluate(() => board.hinted)
      await p.locator('#board button').nth(i).tap()
    }
    assert(await p.evaluate(() => grand.done && grand.best[4].moves > 0))
    assert.match(await p.innerText('#message'), /^そろった！　\d+ 手$/)
    assert.equal(await p.locator('#shapes svg').count(), 1)
    await key(p, 'つぎの盤').tap()
    assert(await p.evaluate(() => !grand.done && !Model.solved(board.a)))
    await p.close()
  }
  console.log('ok 自分の手でそろえて、飾る')
  // 8×8 を、はやくで最後まで。枠は一回りずつ縮み、言葉は一回りに一度だけ変わる
  {
    const p = await fresh(390, 844)
    await p.click('nav [data-tab=grand]')
    await p.locator('#shapes button').nth(4).click()
    await p.evaluate(() => {
      window.levels = [grand.rings]
      window.words = 0
      window.slow = 0
      new MutationObserver(() => window.words++).observe($('message'), { childList: true })
      let last = performance.now()
      const tick = (t) => {
        if (grand.rings !== levels.at(-1)) levels.push(grand.rings)
        if (t - last > 50) window.slow++
        last = t
        requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    })
    const t0 = Date.now()
    await key(p, 'おまかせで解く').tap()
    await key(p, 'はやく').tap()
    // 途中で「遊ぶ」へ離れても、戻れば続けられる
    await p.waitForTimeout(3000)
    await p.click('nav [data-tab=play]')
    await p.waitForTimeout(300)
    await p.click('nav [data-tab=grand]')
    await key(p, 'つづきは、おまかせ').tap()
    await p.waitForFunction(() => grand.done, null, { timeout: 170000 })
    const r = await p.evaluate(() => [levels, words, slow, Model.solved(board.a), grand.best[8]])
    assert(
      r[0].every((k, i) => !i || k === r[0][i - 1] + 1 || k === 8),
      r[0].join(),
    )
    assert(r[1] <= 16, '言葉が変わりすぎる ' + r[1])
    assert(r[3] && !r[4])
    console.log('ok 8×8 をおまかせで', Math.round((Date.now() - t0) / 1000), '秒、50ms を超えたコマ', r[2])
    await p.close()
  }
  // 数字は少しずつ薄れ、次に開いた時も、ほかの盤でも、そのまま。裏では要るので出す
  {
    const p = await fresh(390, 844)
    const seen = () =>
      p.evaluate(() =>
        [...document.querySelectorAll('#world .label')].map((e) => +getComputedStyle(e).opacity),
      )
    assert((await seen()).every((x) => x === 1))
    await p.evaluate(() => {
      window.steps = []
      const tick = () => {
        steps.push(+getComputedStyle(document.querySelector('#world .label')).opacity)
        requestAnimationFrame(tick)
      }
      tick()
    })
    await key(p, '数字').tap()
    await p.waitForTimeout(1400)
    assert((await seen()).every((x) => x === 0))
    const steps = await p.evaluate(() => steps)
    assert(new Set(steps).size > 8 && steps.every((x, i) => !i || x <= steps[i - 1]), 'なめらかに消える')
    await p.click('nav [data-tab=grand]')
    assert((await seen()).every((x) => x === 0))
    await p.reload()
    await p.waitForTimeout(900)
    assert((await seen()).every((x) => x === 0))
    await p.evaluate(() => open('swap'))
    assert((await seen()).every((x) => x === 1))
    assert(await p.locator('#digits').isHidden())
    await p.evaluate(() => open('grand'))
    await key(p, '数字').tap()
    await p.waitForTimeout(1400)
    assert((await seen()).every((x) => x === 1))
    await p.close()
  }
  console.log('ok 数字の出し入れ')
  // 裏への扉があれば、大きな盤からも行き来できる
  {
    const p = await fresh(390, 844)
    await p.evaluate(() => localStorage.setItem('invariant-door', '1'))
    await p.reload()
    await p.click('nav [data-tab=grand]')
    await key(p, '裏へ').tap()
    await p.waitForSelector('#veil', { state: 'hidden' })
    assert.equal(await p.evaluate(() => tab), 'swap')
    await key(p, '表へもどる').tap()
    await p.waitForTimeout(1800)
    assert.equal(await p.evaluate(() => tab), 'play')
    await p.close()
  }
  console.log('ok 大きな盤から裏へ')
  assert.deepEqual(errors, [])
  await b.close()
})().catch((e) => {
  console.log('NG', e.message)
  process.exit(1)
})
