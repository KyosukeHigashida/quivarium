// 仕上げで加えた流れの試験: 帰す席がいつも見えること、札が目の前の盤と合うこと、途中で離れても遊べること
const assert = require('node:assert/strict'),
  { chromium } = require('playwright')
const url = require('node:url').pathToFileURL(__dirname + '/dist/index.html').href
;(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME })
  const errors = []
  const start = async (hash, reducedMotion = 'reduce') => {
    const p = await (
      await b.newContext({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
        reducedMotion,
      })
    ).newPage()
    p.on('pageerror', (e) => errors.push(e.message))
    await p.goto(url + '#' + hash)
    return p
  }
  const repairs = async () => {
    const p = await start('repair')
    return p.evaluate(async () => {
      let asked = 0,
        together = 0
      const wait = async (f) => {
        for (let n = 0; n < 2500 && !f(); n++) await new Promise((r) => setTimeout(r, 4))
        if (!f()) throw Error('stuck ' + board.a)
      }
      for (let n = 0; n < 24; n++) {
        let a = Model.mix(3, 3, 14 + (n % 9)).board
        if (n % 2) a = Model.swap(a, a.indexOf(5), a.indexOf(7))
        const truth = Model.solvable(3, a)
        repair.enter(a)
        for (;;) {
          await wait(
            () => !repair.tape && (board.allowed || document.querySelectorAll('#actions .main').length === 2),
          )
          const first = [...document.querySelectorAll('.first i')].map((x) => x.className === 'front')
          if ((first[0] === first[1]) !== truth) throw Error('札の関係が合わない')
          if (!repair.x && repair.x !== 0) {
            const c = Model.cards(3, board.a)
            if (c.loops !== first[0] || c.hole !== first[1]) throw Error('札が見えている盤と合わない')
          }
          const left = Model.seats.filter((i) => board.a[i] !== i)
          if (!left.length) break
          for (const i of left) {
            const t = board.tiles[board.a[i]]
            if (!t.classList.contains('offer') || t.classList.contains('covered'))
              throw Error('席が見えない ' + i)
          }
          if (/もいっしょに/.test(document.getElementById('message').textContent)) together++
          board.tap(left[Math.floor(Math.random() * left.length)])
        }
        if (![5, 7].every((v) => board.tiles[v].classList.contains('covered'))) throw Error('伏せていない')
        if (Model.solved(board.a) !== truth) throw Error('結末')
        repair.guess(n % 3 > 0)
        await wait(
          () =>
            document.querySelector('#actions button:not(:disabled)') && !document.querySelector('.covered'),
        )
        asked++
      }
      return '帰す席と札 ' + asked + ' 盤、いっしょに帰った場面 ' + together
    })
  }
  const homecoming = async () => {
    const p = await start('repair', 'no-preference')
    await p.evaluate(() => void repair.leave())
    await p.waitForFunction(() => tab === 'play' && !crossing)
    await p.waitForTimeout(1500)
    await p.evaluate(() => open('swap'))
    await p.waitForTimeout(400)
    assert.equal(await p.locator('#extra .tally').count(), 1)
    await p.evaluate(() => open('play'))
    assert(await p.evaluate(() => !board.locked && !play.done && Model.solvable(3, board.a)))
    assert.equal(await p.getByRole('button', { name: 'ヒント' }).count(), 1)
    return '混ざる途中で離れても、戻ると遊べる'
  }
  const scrub = async () => {
    const p = await start('carry', 'no-preference')
    await p.evaluate(async () => {
      for (const x of [0, 1, 2, 3, 6]) {
        carry.enter()
        carry.choose(x)
        const n = carry.tape.moves.length
        for (let k = 0; k < 40; k++) {
          carry.range.value = k % 7 === 6 ? n : Math.floor(Math.random() * (n + 1))
          carry.range.oninput()
          await new Promise((r) => setTimeout(r, k % 3 ? 5 : 60))
        }
        carry.range.value = n
        carry.range.oninput()
        await new Promise((r) => setTimeout(r, 400))
        const want = Model.goal(9)
        want[x] = 5
        want[5] = 7
        want[7] = x
        if (board.a.join() !== want.join()) throw Error('往復の結果 ' + board.a)
      }
    })
    return 'つまみを速く動かしても、三枚だけが移る'
  }
  // 一手ずつ自分で動かしても、おまかせと同じ所へ着く
  const hands = async () => {
    const p = await start('repair')
    return p.evaluate(async () => {
      const wait = async (f) => {
        for (let n = 0; n < 2500 && !f(); n++) await new Promise((r) => setTimeout(r, 4))
        if (!f()) throw Error('stuck ' + board.a)
      }
      const press = () => document.querySelectorAll('#board button')[board.allowed[0]]
      let moves = 0
      repair.hand = true
      for (let n = 0; n < 6; n++) {
        repair.enter(Model.mix(3, 3, 15 + n).board)
        for (;;) {
          await wait(
            () => !repair.tape && (board.allowed || document.querySelectorAll('#actions .main').length === 2),
          )
          const left = Model.seats.filter((i) => board.a[i] !== i)
          if (!left.length) break
          board.tap(left[n % left.length])
          const escape = n === 5 ? 3 : 1e9
          for (let k = 0; repair.tape; k++) {
            if (k === escape) {
              document.querySelector('#actions button').click()
              await wait(() => !repair.tape)
              break
            }
            if (press().disabled || document.querySelectorAll('.plan > g').length < 1)
              throw Error('案内がない')
            board.tap(board.allowed[0])
            moves++
            if (k % 5 === 0) await new Promise((r) => setTimeout(r, 20))
          }
        }
        if (!Model.solved(board.a)) throw Error('そろうはず')
      }
      open('carry')
      for (const x of Model.seats.filter((i) => i !== 4)) {
        carry.enter()
        carry.choose(x)
        while (carry.tape.next) {
          board.tap(board.allowed[0])
          moves++
          if (+carry.range.value !== carry.tape.index) throw Error('つまみ')
        }
        const want = Model.goal(9)
        want[x] = 5
        want[5] = 7
        want[7] = x
        if (board.a.join() !== want.join()) throw Error('手の往復 ' + board.a)
      }
      return '自分の手で ' + moves + ' 手、おまかせと同じ結果'
    })
  }
  const rings = async () => {
    const p = await start('ring', 'no-preference')
    await p.evaluate(() => ring.follow(4))
    await p.evaluate(() => (ring.follow(0), open('judge')))
    await p.waitForTimeout(800)
    await p.evaluate(() => open('ring'))
    assert.match(await p.innerText('#message'), /3 の席には、5 がいる/)
    await p.evaluate(() => ring.follow(2))
    assert.match(await p.innerText('#message'), /輪が一つできた/)
    await p.getByRole('button', { name: 'ほかの紐も結ぶ' }).click()
    for (let n = 0; n < 12; n++) {
      await p.evaluate(() => ring.mix())
      const [count, text, sides] = await p.evaluate(() => [
        Model.loops(board.a).length,
        document.getElementById('message').textContent,
        document.querySelector('.line .now em').textContent,
      ])
      assert(text.includes('では、' + count + ' 個'))
      assert.equal(sides, String(count))
    }
    await p.evaluate(() => board.tap(0))
    await p.evaluate(() => board.tap(1))
    await p.waitForTimeout(900)
    assert(await p.evaluate(() => board.only === null))
    return '紐を一本ずつたどって輪が閉じる。途中で離れても続きから'
  }
  // 渡る前と渡った後で、絵も並びも同じ
  const worlds = async () => {
    const p = await start('play')
    return p.evaluate(async () => {
      const kinds = {}
      doorRule.unlocked = true
      // 世界が替わる直前の盤を控える
      let before
      const change = open
      open = (...list) => {
        before = [board.a.join(), board.n]
        return change(...list)
      }
      const jump = async (dest, opt) => {
        const from = tab
        await cross(dest, opt)
        if (crossing || document.getElementById('world').inert) throw Error('閉じ込め')
        if (before[1] === 9 && before[0] !== board.a.join() && !play.mixing)
          throw Error(from + '→' + dest + ' ' + before + ' ' + board.a)
        if (dest === 'play' && !Model.solvable(3, board.a)) throw Error('表にそろわない盤')
        kinds[from + dest] = 1
      }
      for (let n = 0; n < 40; n++) {
        if (tab === 'play') {
          if (n % 4 === 1) play.deal()
          lastArt = (lastArt + 1) % 6
          await jump(n % 3 ? 'swap' : 'circle')
        } else if (['circle', 'carry', 'repair'].includes(tab)) await jump('swap')
        else {
          open(['swap', 'ring', 'pair', 'judge'][n % 4])
          if (tab === 'swap')
            board.change(
              0,
              board.a[1] === 8 ? 2 : board.a[0] === 8 ? 1 : 1,
              board.a[0] === 8 || board.a[1] === 8 ? 'slide' : 'lift',
            )
          if (tab === 'ring' && ring.walk && n % 8 > 3) ring.tie()
          if (tab === 'pair' && !pair.stage && n % 8 > 3) pair.paint()
          await jump(n % 5 === 0 ? 'circle' : 'play')
        }
        await new Promise((r) => setTimeout(r, 10))
      }
      return '行き来 ' + Object.keys(kinds).length + ' 通り、同じ並びのまま渡る'
    })
  }
  const knots = async () => {
    const p = await start('ring')
    return p.evaluate(async () => {
      ring.tie()
      ring.untie()
      const lab = ring.lab
      while (!lab.ready) await new Promise((r) => setTimeout(r, 10))
      for (let n = 0; n < 60; n++) {
        const x = lab.count,
          v = Math.floor(Math.random() * 9),
          u = (v + 1 + Math.floor(Math.random() * 8)) % 9,
          same = lab.loopOf(v) === lab.loopOf(u)
        await lab.tap(v)
        await lab.tap(u)
        if (lab.count - x !== (same ? 1 : -1)) throw Error('増減')
        if (lab.g.bead.some((p) => p.some((c) => !(c > 12 && c < 288)))) throw Error('はみ出し ' + lab.count)
        for (let a = 0; a < 9; a++)
          for (let b = 0; b < a; b++)
            if (gap(lab.g.bead[a], lab.g.bead[b]) < 31) throw Error('重なり ' + lab.count)
        const said = document.getElementById('message').textContent
        if (!said.startsWith(same ? '一つの輪が' : '二つの輪が')) throw Error(said)
      }
      return '紐のつなぎ替え 60 回、いつも一つだけ増減'
    })
  }
  // 裏では、離れた空きへも置き直せる。つまんでも、二つを順に押しても
  const placing = async () => {
    const p = await start('swap', 'no-preference')
    const at = (i) =>
      p.evaluate((i) => {
        const r = board.cells.children[i].getBoundingClientRect()
        return [r.x + r.width / 2, r.y + r.height / 2]
      }, i)
    const touch = await p.context().newCDPSession(p)
    const drag = async (i, j) => {
      const [f, t] = [await at(i), await at(j)],
        send = (type, q) => touch.send('Input.dispatchTouchEvent', { type, touchPoints: q })
      await send('touchStart', [{ x: f[0], y: f[1] }])
      for (let k = 1; k <= 10; k++) {
        await send('touchMove', [{ x: f[0] + ((t[0] - f[0]) * k) / 10, y: f[1] + ((t[1] - f[1]) * k) / 10 }])
        await p.waitForTimeout(16)
      }
      await send('touchEnd', [])
      await p.waitForTimeout(450)
    }
    const now = () => p.evaluate(() => [board.a.join(), swapping.count])
    await drag(0, 8) // 同じ明るさのマスへ。すべらせては届かない
    assert.deepEqual(await now(), ['8,1,2,3,4,5,6,7,0', 1])
    assert.match(await p.innerText('#message'), /一回と数える/)
    for (const i of [7, 0]) await p.touchscreen.tap(...(await at(i))) // 明るさの違うマスへ
    await p.waitForTimeout(500)
    assert.deepEqual(await now(), ['7,1,2,3,4,5,6,8,0', 1])
    assert.match(await p.innerText('#message'), /回数はそのまま/)
    await p.evaluate(() => open('pair'))
    await p.evaluate(() => (pair.paint(), pair.join(), (board.lift = true), board.refresh()))
    await p.waitForTimeout(900)
    {
      for (let n = 0; n < 9; n++) {
        const [i, z, before, odd] = await p.evaluate((n) => {
          const z = Model.hole(board.a),
            i = (z + 1 + (n % 8)) % 9
          return [i, z, board.state, Model.shade(3, i, 9) !== Model.shade(3, z, 9)]
        }, n)
        if (await p.evaluate(() => board.hinted >= 0)) await p.evaluate(() => (board.hinted = -1))
        if (n % 2) await drag(i, z)
        else for (const k of [i, z]) await p.touchscreen.tap(...(await at(k)))
        await p.waitForTimeout(800)
        const [state, sides] = await p.evaluate(() => [
          board.state,
          [...document.querySelectorAll('.line .now')].map((c) => c.classList.contains('front')).reverse(),
        ])
        assert.equal(state.a[z], before.a[i])
        assert.equal(state.a[i], 8)
        assert.notEqual(state.loops, before.loops)
        assert.equal(state.hole !== before.hole, odd)
        assert.deepEqual(sides, [state.loops, state.hole])
      }
    }
    return '離れた空きへ置き直せる。札と回数も合う'
  }
  let bad = 0
  await Promise.all(
    [repairs, homecoming, scrub, hands, rings, worlds, knots, placing].map((f) =>
      f().then(
        (s) => console.log('ok', s),
        (e) => {
          bad = 1
          console.log('NG', f.name, e.message.slice(0, 300))
        },
      ),
    ),
  )
  if (errors.length) console.log('画面のエラー', errors)
  await b.close()
  process.exit(bad || errors.length ? 1 : 0)
})()
