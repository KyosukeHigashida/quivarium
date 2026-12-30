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
    await p.evaluate(() => repair.leave())
    await p.waitForFunction(() => tab === 'play' && !crossing)
    await p.waitForTimeout(2300)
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
  let bad = 0
  await Promise.all(
    [repairs, homecoming, scrub].map((f) =>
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
