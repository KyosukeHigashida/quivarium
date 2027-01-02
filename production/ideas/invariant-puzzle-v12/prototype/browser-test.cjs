const assert = require('node:assert/strict'),
  path = require('node:path'),
  { chromium } = require('playwright')
const url = 'file://' + path.join(__dirname, 'dist/index.html')
const phone = { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true }
const errors = []
async function start(b, tab = 'play', o = phone) {
  const p = await (await b.newContext(o)).newPage()
  p.setDefaultTimeout(9000)
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(url + '#' + tab)
  return p
}
async function swipe(p, x, y, dx, dy) {
  const c = await p.context().newCDPSession(p),
    send = (type, q) => c.send('Input.dispatchTouchEvent', { type, touchPoints: q })
  await send('touchStart', [{ x, y }])
  for (let i = 1; i <= 10; i++) {
    await send('touchMove', [{ x: x + (dx * i) / 10, y: y + (dy * i) / 10 }])
    await p.waitForTimeout(16)
  }
  await send('touchEnd', [])
  await p.waitForTimeout(500)
}
const state = (p) => p.evaluate(() => board.a.join())
const cell = (p, i) =>
  p.evaluate((i) => {
    const r = board.cells.children[i].getBoundingClientRect()
    return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width }
  }, i)
const jobs = {
  async slide(b) {
    const p = await start(b)
    const solve = async () => {
      for (let n = 0; n < 90 && (await p.evaluate(() => !play.done)); n++) {
        await p.evaluate(() => {
          play.hint()
          board.slide(board.hinted)
        })
        await p.waitForTimeout(190)
      }
      assert(await p.evaluate(() => play.done && Model.solved(board.a)))
    }
    const i = await p.evaluate(() => Model.neighbours(3, board.a)[0]),
      z = await p.evaluate(() => Model.hole(board.a)),
      f = await cell(p, i),
      t = await cell(p, z),
      before = await state(p)
    await swipe(p, f.x, f.y, (t.x - f.x) * 0.2, (t.y - f.y) * 0.2)
    assert.equal(await state(p), before)
    await swipe(p, f.x, f.y, t.x - f.x, t.y - f.y)
    assert.notEqual(await state(p), before)
    await p.setViewportSize({ width: 390, height: 520 })
    await p.waitForTimeout(150)
    const far = await p.evaluate(() =>
        board.a.findIndex((v, i) => v !== 8 && !Model.near(3, i, Model.hole(board.a))),
      ),
      g = await cell(p, far)
    await swipe(p, g.x, g.y, 0, -90)
    assert((await p.evaluate(() => scrollY)) > 30, '動かせない駒からは縦に送れる')
    await p.setViewportSize({ width: 390, height: 780 })
    await solve()
    for (const k of [0, 1, 3]) {
      await p.evaluate((k) => {
        play.shape = k
        play.wins.length = 2
        play.deal()
      }, k)
      await solve()
    }
    return 'すべらせる・縦送り・四つの大きさをヒントだけで完成'
  },
  async lift(b) {
    const p = await start(b, 'swap')
    const at = async (i, j) => {
      const f = await cell(p, i),
        t = await cell(p, j)
      await swipe(p, f.x, f.y, t.x - f.x, t.y - f.y)
    }
    await at(0, 4)
    assert.equal(await state(p), '4,1,2,3,0,5,6,7,8')
    const auto = async (n) => {
      await p.click('#actions button:first-child')
      await p.waitForFunction((n) => swapping.record[n] !== undefined, n)
    }
    await auto(1)
    assert.equal(await state(p), '0,1,2,3,4,5,7,6,8')
    await at(1, 2)
    await auto(2)
    assert(await p.evaluate(() => Model.solved(board.a)))
    await at(5, 3)
    await auto(3)
    assert.deepEqual(await p.evaluate(() => Object.values(swapping.record)), [false, true, false])
    await p.touchscreen.tap(...Object.values(await cell(p, 0)).slice(0, 2))
    await p.touchscreen.tap(...Object.values(await cell(p, 2)).slice(0, 2))
    await p.waitForTimeout(500)
    assert.equal(await p.evaluate(() => swapping.count), 4)
    return 'つまむ・押して選ぶ・奇数回×・偶数回○'
  },
  async door(b) {
    const p = await start(b)
    assert.equal(await p.textContent('#name'), 'スライドパズル')
    assert(!/そろわない|裏|扉/.test(await p.evaluate(() => document.body.innerText)), '表には裏の話が出ない')
    for (let k = 0; k < 3; k++) {
      await p.evaluate(() => {
        play.shape = 0
        play.deal()
      })
      for (let n = 0; n < 20 && (await p.evaluate(() => !play.done)); n++) {
        await p.evaluate(() => {
          play.hint()
          board.slide(board.hinted)
        })
        await p.waitForTimeout(190)
      }
      assert.equal(await p.evaluate(() => !!board.door), k === 2)
    }
    await p.waitForFunction(() => board.open)
    const d = await cell(p, 3)
    await p.touchscreen.tap(d.x, d.y)
    await p.waitForFunction(() => tab === 'swap' && !crossing)
    assert.equal(await p.textContent('#name'), 'スライドパズルの裏')
    await p.click('#gate')
    await p.waitForFunction(() => tab === 'play' && !crossing)
    return '三枚そろえると扉が開き、行き来できる'
  },
  async row(b) {
    const p = await start(b)
    await p.evaluate(() => {
      board.set(3, 3, Model.goal(9))
      board.lock(false)
    })
    const c = await cell(p, 6)
    await p.touchscreen.tap(c.x, c.y)
    await p.waitForTimeout(400)
    assert.equal(await state(p), '0,1,2,3,4,5,8,6,7')
    return '一列まとめて押せる'
  },
  async cards(b) {
    const p = await start(b, 'pair')
    await p.evaluate(async () => {
      pair.paint()
      pair.join()
      board.lift = true
      const w = (ms) => new Promise((r) => setTimeout(r, ms))
      for (let n = 0; n < 14; n++) {
        const c = Model.cards(3, board.a),
          lift = n % 4 === 3
        if (lift) {
          const v = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((i) => board.a[i] !== 8)
          board.change(v[n % 8], v[(n + 3) % 8], 'lift')
        } else board.slide(Model.neighbours(3, board.a)[n % 2])
        await w(420)
        const d = Model.cards(3, board.a)
        if ((c.hole !== d.hole) !== !lift || c.loops === d.loops) throw Error('cards')
        const [hole, loops] = [...document.querySelectorAll('.line')].map((l) => l.querySelector('.now'))
        if (hole.classList.contains('front') !== d.hole || loops.classList.contains('front') !== d.loops)
          throw Error('face')
        if (loops.classList.contains('cut') !== lift) throw Error('cut')
      }
    })
    return 'すべらせると二つ、入れかえると一つだけ、色が変わる'
  },
  async judge(b) {
    const p = await start(b, 'judge', { viewport: { width: 1280, height: 800 } })
    for (let n = 0; n < 4; n++) {
      const truth = await p.evaluate(() => Model.solvable(3, judge.start))
      if (n === 0) {
        for (let i = 0; i < 9; i++) await p.click('#board button:nth-child(' + (i + 1) + ')')
        assert.equal(
          await p.evaluate(() => judge.found.length),
          await p.evaluate(() => Model.loops(board.a).length),
        )
      }
      await p.click('#actions button:nth-child(' + (truth ? 1 : 2) + ')')
      await p.waitForFunction((n) => judge.streak.length === n + 1, n)
      if (n === 0 || n === 1) assert.equal(truth, n === 1, 'はじめはそろわない盤、つぎはそろう盤')
      if (truth) assert(await p.evaluate(() => doorRule.unlocked && board.portal === 'deep'))
      if (n === 1) {
        const c = await p.evaluate(() => Model.cards(3, judge.start))
        assert.equal(c.loops, c.hole)
        assert.deepEqual(
          await p.evaluate(() => [...document.querySelectorAll('.card')].map((c) => c.dataset.side)),
          ['front', 'front'],
        )
        assert.match(await p.innerText('#cards'), /9 個/)
      }
      assert((await p.textContent('#message')).startsWith('当たり'))
      if (n < 3) await p.getByRole('button', { name: 'つぎの盤' }).click()
    }
    return '輪を数える・4問の判定と結果'
  },
  async fuzz(b) {
    const p = await start(b)
    const n = await p.evaluate(async () => {
      let n = 0
      const end = Date.now() + 22000
      while (Date.now() < end) {
        const v = [...document.querySelectorAll('button,summary')].filter(
          (e) => e.offsetParent && !e.disabled,
        )
        v[Math.floor(Math.random() * v.length)].click()
        n++
        if (n % 2) await new Promise((r) => setTimeout(r, Math.random() * 260))
        if ([...board.a].sort((a, b) => a - b).some((v, i) => v !== i)) throw Error('perm')
        if (document.documentElement.scrollWidth > innerWidth) throw Error('width ' + tab)
      }
      halt() // おまかせの途中で終わった時は、そこで止める
      return n
    })
    await p.waitForTimeout(1500)
    assert(
      await p.evaluate(() =>
        board.a.every((v, i) => board.p[v][0] === board.at(i)[0] && board.p[v][1] === board.at(i)[1]),
      ),
      '絵と盤が一致',
    )
    return '無作為 ' + n + ' 回'
  },
}
;(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME })
  let bad = 0
  await Promise.all(
    Object.entries(jobs).map(async ([k, f]) => {
      try {
        console.log('ok', k, await f(b))
      } catch (e) {
        bad = 1
        console.log('NG', k, e.message.slice(0, 260))
      }
    }),
  )
  if (errors.length) {
    bad = 1
    console.log('画面のエラー', [...new Set(errors)])
  }
  await b.close()
  process.exit(bad)
})()
