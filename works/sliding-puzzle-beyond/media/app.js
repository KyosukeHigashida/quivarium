'use strict'
const $ = (id) => document.getElementById(id)
const say = (id, s) => {
  if ($(id).textContent !== s) $(id).textContent = s
}
const pick = (a) => a[Math.floor(Math.random() * a.length)]
const DEEP_TABS = [
  ['circle', Copy.circleTab],
  ['carry', Copy.carryTab],
  ['repair', Copy.repairTab],
]
const TABS = [
  ['swap', Copy.app1],
  ['ring', Copy.cardTab.loops],
  ['pair', Copy.cardTab.hole],
  ['judge', Copy.app3],
]
const FRONT_TABS = [
  ['play', Copy.playTab],
  ['grand', Copy.grandTab],
]
// 駒の数字を見せるか。表のどの盤でも共通
let digits = true
function showDigits(sweep) {
  $('digits').setAttribute('aria-pressed', digits)
  board.bare(tab === 'play' || tab === 'grand' ? !digits : false, sweep)
}
let found = false
try {
  found = localStorage.getItem('invariant-door') === '1'
  digits = localStorage.getItem('invariant-digits') !== '0'
} catch {}
// 裏で、たどり終えた場面。つぎの場面に印を付け、いちばん奥の扉へ案内する
const PATH = ['swap', 'ring', 'pair', 'judge'],
  steps = new Set()
try {
  for (const k of (localStorage.getItem('invariant-steps') || '').split(','))
    if (PATH.includes(k)) steps.add(k)
} catch {}
function mark(name) {
  if (steps.has(name)) return
  steps.add(name)
  try {
    localStorage.setItem('invariant-steps', [...steps].join())
  } catch {}
  signpost()
  // 一つたどり終えるたびに、奥の扉が小さく身じろぎする
  const door = document.querySelector('#world nav .inner')
  if (door && !quiet)
    door.animate(
      [0, -9, 8, -5, 0].map((a) => ({ transform: 'rotate(' + a + 'deg) scale(' + (a ? 1.25 : 1) + ')' })),
      { duration: 900, delay: 500, easing: 'ease-in-out' },
    )
}
function signpost() {
  const next = PATH.find((k) => !steps.has(k))
  for (const b of document.querySelectorAll('#world nav [data-tab]'))
    b.classList.toggle('next', b.dataset.tab === next && next !== tab)
  const door = document.querySelector('#world nav .inner')
  if (!door) return
  door.classList.toggle('ready', doorRule.unlocked)
  door.setAttribute('aria-label', doorRule.unlocked ? Copy.deepGate : Copy.deepShut)
}
// 裏の道の終わりに見えている、もう一枚の扉
function innerDoor() {
  const b = button('', () => (doorRule.unlocked ? cross('circle') : say('message', Copy.deepHint)))
  b.className = 'inner'
  b.innerHTML =
    '<svg viewBox="0 0 24 30" aria-hidden="true"><rect x="1.5" y="1.5" width="21" height="27" rx="2"/><path d="M4 26V4L14 7V29Z"/><text x="12" y="20" font-size="14">？</text></svg>'
  return b
}
const template = $('stage').cloneNode(true)
let board
function button(text, fn, { main = false, disabled = false } = {}) {
  const b = document.createElement('button')
  b.type = 'button'
  b.textContent = text
  b.onclick = () => fn()
  b.disabled = disabled
  if (main) b.className = 'main'
  return b
}
const actions = (...list) => $('actions').replaceChildren(...list.filter(Boolean))
function help(q, a) {
  $('help').hidden = !q
  $('help').open = false
  $('help').firstElementChild.textContent = q || ''
  $('help').lastElementChild.textContent = a || ''
}

/* ---- 遊ぶ: 必ずそろう盤 ---- */
const SHAPES = [
  [2, 2],
  [3, 2],
  [3, 3],
  [4, 4],
]
// はじめの二枚は、この手数だけ混ぜる。三枚目からは、どの大きさも完全にでたらめ
const EASY = [3, 6]
let lastArt = 0
const play = {
  shape: 2,
  wins: [],
  done: false,
  round: 0,
  enter(given) {
    board.lift = false
    board.strings = false
    board.ontap = null
    if (given) this.shape = 2
    say('title', Copy.play1)
    say('lead', Copy.play2)
    help('', '')
    this.shapes()
    this.deal(given)
  },
  shapes() {
    $('shapes').replaceChildren(
      ...SHAPES.map(([w, h], i) => {
        const b = button(w + ' × ' + h, () => {
          this.shape = i
          this.shapes()
          this.deal()
        })
        b.setAttribute('aria-pressed', i === this.shape)
        return b
      }),
    )
  },
  deal(given) {
    halt()
    const [w, h] = SHAPES[this.shape],
      easy = !found && !given && EASY[this.wins.length],
      a = given || (easy ? Model.mix(w, h, easy).board : Model.random(w, h))
    this.done = false
    this.art = given ? lastArt : this.round++ % 6
    board.door = null
    board.set(w, h, a, { art: this.art })
    board.lock(false)
    // いちばん初めの盤は、押す駒が光る。言われるままに三手で、一枚目の絵がそろう
    this.first = easy && !this.wins.length
    this.hinting = !!this.first
    this.glow()
    say(
      'message',
      given ? Copy.playSame : found ? Copy.playAny : Copy.playDeal[Math.min(this.wins.length, 2)],
    )
    this.side()
  },
  side() {
    const { w, h } = board,
      s = this.wins.slice(-3)
    $('extra').innerHTML =
      '<div class="goal"><svg viewBox="0 0 ' +
      w * S +
      ' ' +
      h * S +
      Copy.play6 +
      artwork(this.art, w, h) +
      Copy.play7 +
      (Copy.play8 +
        this.wins.length +
        Copy.play9 +
        s
          .map(([w, h, k]) => '<svg viewBox="0 0 ' + w * S + ' ' + h * S + '">' + artwork(k, w, h) + '</svg>')
          .join('') +
        [0, 1, 2]
          .slice(s.length)
          .map((k) => (k === 2 && !found ? '<i class="keyhole">？</i>' : '<i></i>'))
          .join('') +
        '</div>') +
      '</div>'
    if (this.done)
      actions(
        board.door && button(Copy.board6, board.door, { main: true }),
        button(Copy.play10, () => this.deal(), { main: !board.door }),
      )
    else
      actions(
        this.hintButton(),
        button(Copy.play12, () => this.deal()),
      )
  },
  // ヒントは、もう一度押すまで、つぎの駒を光らせつづける
  hintButton() {
    const b = button(Copy.play11, () => {
      this.hint(!this.hinting)
      b.setAttribute('aria-pressed', this.hinting)
    })
    b.setAttribute('aria-pressed', this.hinting)
    return b
  },
  hint(on = true) {
    this.hinting = on
    this.glow()
  },
  glow() {
    board.hinted = this.hinting && !this.done ? Model.advise(board.w, board.h, board.a) : -1
    board.draw()
  },
  moved() {
    if (this.done) return
    if (!Model.solved(board.a)) {
      this.glow()
      if (this.first && board.n < 16)
        say('message', Copy.playGuide + Model.distance(board.w, board.h, board.a) + Copy.playGuide2)
      return
    }
    this.done = true
    lastArt = this.art
    this.wins.push([board.w, board.h, this.art])
    // 三枚そろえると、最後の一枚が扉になる
    if (this.wins.length >= 3 || found) {
      board.door = () => cross('swap')
      board.portal = 'back'
      found = true
      $('gate').hidden = false
      try {
        localStorage.setItem('invariant-door', '1')
      } catch {}
    }
    board.locked = true
    board.refresh()
    board.finish()
    say('message', board.door ? Copy.play14 : Copy.playWon[this.wins.length - 1])
    this.side()
    this.collect()
  },
  // 裏の裏から帰る。そろった絵が、目の前ですべって混ざり、つぎの盤になる
  async homecoming(text) {
    this.shape = 2
    this.shapes()
    this.deal()
    const t = job,
      art = (this.art = lastArt),
      { board: a, path } = Model.mix(3, 3, 24),
      way = [...path.slice(1), Model.hole(a)]
    this.done = this.mixing = true
    board.set(3, 3, Model.goal(9), { art })
    board.lock(true)
    this.side()
    actions()
    say('message', text)
    await new Promise((r) => setTimeout(r, quiet ? 1 : 1900))
    for (const i of way) {
      if (t.stop) break
      await board.step(i, 115)
    }
    if (t.stop) return
    this.settle()
  },
  // 混ざり終えたら、遊べるようにする。途中で離れた時は、戻ってきた時に
  settle() {
    this.mixing = false
    this.done = false
    if (Model.solved(board.a)) return this.deal()
    board.lock(false)
    this.side()
  },
  // そろえた絵が、盤から棚へ飛んでいく
  collect(slot = document.querySelector('.shelf svg:last-of-type')) {
    if (quiet || !slot) return
    const to = slot.getBoundingClientRect(),
      from = board.cells.getBoundingClientRect(),
      fly = slot.cloneNode(true)
    fly.classList.add('flying')
    Object.assign(fly.style, {
      left: from.x + 'px',
      top: from.y + 'px',
      width: from.width + 'px',
      height: from.height + 'px',
    })
    document.body.append(fly)
    slot.classList.add('waiting')
    fly
      .animate(
        [
          { transform: 'none', opacity: 0 },
          { transform: 'none', opacity: 1, offset: 0.18 },
          {
            transform:
              'translate(' +
              (to.x - from.x) +
              'px,' +
              (to.y - from.y) +
              'px) scale(' +
              to.width / from.width +
              ',' +
              to.height / from.height +
              ')',
            opacity: 1,
          },
        ],
        { duration: 760, delay: 420, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'both' },
      )
      .finished.finally(() => {
        fly.remove()
        slot.classList.remove('waiting')
        slot.animate([{ transform: 'scale(1.18)' }, { transform: 'scale(1)' }], {
          duration: 260,
          easing: 'ease-out',
        })
      })
  },
}

/* ---- 裏・入れかえる: 一回ごとに、そろう・そろわないが入れかわる ---- */
const swapping = {
  enter(given) {
    halt()
    this.count = 0
    this.record = {}
    this.auto = false
    this.chase = 0
    $('shapes').replaceChildren()
    board.lift = true
    board.strings = false
    board.ontap = null
    board.set(3, 3, given || Model.goal(9), { art: lastArt })
    board.lock(false)
    say('title', Copy.swapping1)
    say('lead', Copy.swapping2)
    say('message', Copy.swapping3)
    board.onpick = () => {
      if (!this.count && !this.auto && !board.ontap)
        say('message', board.picked < 0 ? Copy.swapping3 : Copy.swapPicked)
    }
    this.show()
  },
  show() {
    const n = Math.max(4, this.count)
    let h = ''
    for (let i = Math.max(1, n - 7); i <= n; i++) {
      const r = this.record[i]
      h +=
        '<li class="' +
        (i === this.count ? 'now' : '') +
        '"><b>' +
        (r === undefined ? '' : r ? Copy.swapping6 : Copy.swapping7) +
        '</b><span>' +
        i +
        '</span></li>'
    }
    $('extra').innerHTML = Copy.swapping8 + h + '</ol></div>'
    if (!this.count || this.auto) help('', '')
    else if ($('help').hidden) help(Copy.swapping4, Copy.swapping5)
    const got = Object.values(this.record),
      both = got.includes(true) && got.includes(false),
      next = this.chase || both || steps.has('swap')
    if (this.chase > 1 || both) mark('swap')
    const onward = PATH.find((k, i) => i && !steps.has(k)) || 'ring'
    const odd =
      this.record[this.count] === false && board.a[8] === 8 && board.a.filter((v, i) => v !== i).length === 2
    actions(
      button(Copy.swapping9, () => this.solve(), {
        main: !!this.count && !odd && !Model.solved(board.a),
        disabled: !this.count || Model.solved(board.a) || odd,
      }),
      odd && button(Copy.swapping10, () => this.choose()),
      next &&
        button(steps.has('ring') ? Copy.swapResume : Copy.swapping11, () => open(onward), {
          main: !this.count || Model.solved(board.a) || this.chase > 1 || odd,
        }),
      button(Copy.swapping12, () => this.enter()),
    )
  },
  choose() {
    board.picked = -1
    board.ontap = (i) => {
      const v = board.a[i]
      if (v === 8) return
      if (board.picked < 0 || board.picked === v) {
        board.picked = board.picked === v ? -1 : v
        board.wake()
        say('message', board.picked < 0 ? Copy.swapping13 : v + 1 + Copy.swapping14)
        return
      }
      const path = Model.remaining(board.a, board.picked, v)
      this.release()
      this.chase++
      this.solve(path)
    }
    board.refresh()
    board.draw()
    say('message', Copy.swapping13)
    actions(
      button(Copy.swapping15, () => {
        this.release()
        this.result()
      }),
    )
  },
  release() {
    board.ontap = null
    board.picked = -1
    board.refresh()
    board.wake()
  },
  result() {
    const ok = Model.solved(board.a)
    this.record[this.count] = ok
    if (ok) board.finish()
    const pair = board.a.flatMap((v, i) => (i === v ? [] : [i]))
    // 逆さの二枚を、弧で結ぶ
    if (!ok) board.net(pair, [BACK.mark, BACK.mark])
    const names = pair.map((v) => v + 1).join(Copy.swapping17)
    say(
      'message',
      ok
        ? this.count === 2
          ? Copy.swap2
          : this.count > 2
            ? Copy.swapEven
            : Copy.swapping16
        : this.chase
          ? Copy.chase1 + names + Copy.chase2
          : this.count > 2
            ? Copy.swapOdd
            : Copy.swapping18a + names + Copy.swapping18,
    )
    this.show()
  },
  async solve(path) {
    const t = halt()
    this.auto = true
    board.el.classList.remove('done')
    for (const b of $('actions').children) b.disabled = true
    say('message', Copy.swapping19)
    await board.play(t, path)
    if (!t.stop) {
      this.auto = false
      this.result()
    }
  },
  moved({ type, before, after }) {
    if (this.auto) return
    this.chase = 0
    board.el.classList.remove('done')
    if (type === 'lift') {
      this.count = after.lifts
      say('message', Copy.swapping20)
      this.show()
    }
    if (type === 'slide') {
      say('message', Copy.swapping21)
      this.show()
    }
    if (type === 'place') {
      this.count = after.lifts
      say('message', after.lifts > before.lifts ? Copy.placeFar : Copy.placeNear)
      this.show()
    }
    if (this.count && Model.solved(after.a)) this.result()
  },
}

/* ---- 見ぬく場面の、二枚の札 ---- */
// 輪の札は、数え終わるまで、見つけた輪の数を見せておく
function showCards({ counted = true, found = 0 } = {}) {
  const c = board.state
  if (!$('cards').firstChild) {
    $('cards').innerHTML = ['loops', 'hole']
      .map((k) => '<div class="card" data-k="' + k + Copy.swapping22)
      .join('')
    for (const el of $('cards').children) {
      const [front, back] = Copy.cardFace[el.dataset.k]
      el.querySelector('.front').textContent = front
      el.querySelector('.back').textContent = back
    }
  }
  for (const el of $('cards').children) {
    const k = el.dataset.k,
      open = k === 'hole' || counted
    el.dataset.side = open ? (c[k] ? 'front' : 'back') : 'shut'
    if (!open) el.querySelector('.shut').textContent = found || ''
    if (board.busy) continue
    el.firstElementChild.innerHTML =
      '<b>' +
      Copy.cardName[k] +
      '</b><span>' +
      (k === 'hole'
        ? c[k]
          ? Copy.swapping31
          : Copy.swapping32
        : open
          ? c.count + Copy.swapping26
          : found
            ? Copy.counting
            : Copy.swapping29) +
      '</span>'
  }
}

/* ---- 見ぬく: 当ててから、おまかせで確かめる ---- */

const judge = {
  streak: [],
  round: 0,
  enter() {
    $('shapes').replaceChildren()
    say('title', Copy.judge1)
    say('lead', Copy.judge2)
    help('', '')
    this.deal()
  },
  deal() {
    halt()
    this.round++
    this.answer = null
    this.pending = false
    this.found = []
    // 初めての一問目はそろわない盤、二問目はそろう盤。輪は三つか四つで、数えやすい。そのあとは、でたらめ
    const first = !doorRule.unlocked && this.round < 3
    let a
    do {
      a = Model.random(3, 3)
      if (first ? this.round === 1 : Math.random() < 0.5) {
        const [p, q] = a.map((v, i) => i).filter((i) => a[i] !== 8)
        a = Model.swap(a, p, q)
      }
    } while (first && ![3, 4].includes(Model.loops(a).length))
    this.start = a
    plainBoard(a, { painted: true, strings: true, lift: false })
    board.door = null
    board.ontap = (i) => this.count(i)
    board.refresh()
    showCards({ counted: false })
    say('message', Copy.judge3)
    this.show()
  },
  show() {
    $('extra').innerHTML = this.streak.length
      ? Copy.judge5 + this.streak.filter(Boolean).length + ' / ' + this.streak.length + '</p>'
      : ''
    if (this.answer === null)
      actions(
        button(Copy.judge6, () => this.guess(true), { main: true }),
        button(Copy.judge7, () => this.guess(false), { main: true }),
      )
  },
  count(i) {
    if (this.answer !== null) return
    const c = Model.loops(board.a).find((c) => c.includes(i))
    if (!this.found.some((f) => f.includes(i))) this.found.push(c)
    const lit = {}
    this.found.forEach((f, k) =>
      f.forEach((p) => (lit[board.a[p]] = f.some((q) => board.a[q] === 8) ? GOLDEN : HUES[k])),
    )
    board.lit = lit
    board.draw()
    board.trace(i)
    const all = this.found.flat().length === 9
    showCards({ counted: all, found: this.found.length })
    say('message', all ? Copy.judge8 : Copy.judgeMore)
    this.show()
  },
  async guess(g) {
    const t = halt(),
      truth = Model.solvable(3, this.start)
    this.answer = g
    board.ontap = null
    board.lit = null
    showCards()
    say('message', Copy.judge9)
    actions()
    board.lock(true)
    this.pending = true
    await new Promise((r) => setTimeout(r, 1050))
    if (t.stop) return
    await this.run(t, truth, g)
  },
  async run(t, truth, g) {
    // 初めの三手は札が返るのを見せ、そのあとは二枚そろって回り続ける
    const el = $('cards')
    this.runs = 0
    board.busy = true
    el.classList.add('quietly')
    await board.play(t, null, (k) => {
      if (k === 3) el.classList.add('busy')
      return k < 3 ? 430 : 125
    })
    board.busy = false
    el.classList.remove('busy', 'quietly')
    if (t.stop) return
    this.pending = false
    showCards()
    board.lock(true)
    const right = g === truth
    this.streak.push(right)
    this.show()
    let gate = false
    if (truth) {
      // そろった絵が現れ、最後の一枚の裏に、もう一枚の扉が見つかる
      gate = true
      mark('judge')
      doorRule.unlock()
      signpost()
      repair.source = this.start
      board.strings = false
      board.ontap = null
      board.set(3, 3, Model.goal(9), { art: lastArt })
      board.lock(true)
      board.portal = 'deep'
      board.door = () => cross('circle')
      board.finish()
    } else board.net([6, 7], [BACK.mark, BACK.mark])
    say('message', (right ? Copy.judge10 : Copy.judge11) + (truth ? Copy.judge12 : Copy.judge13))
    actions(
      gate && button(Copy.deepGate, () => cross('circle'), { main: true }),
      button(
        Copy.play10,
        () => {
          board.ontap = null
          this.deal()
        },
        { main: !gate },
      ),
    )
  },
  moved() {
    if (!board.busy || this.runs++ < 3) showCards()
  },
}
const stages = { play, grand, swap: swapping, ring, pair, judge, circle, carry, repair }
const beyond = ['circle', 'carry', 'repair']
function open(name, given) {
  if (name === tab && !given) return
  halt()
  if (board) board.cancel()
  tab = name
  const back = name !== 'play' && name !== 'grand',
    deep = beyond.includes(name)
  let scene = scenes.get(name)
  const fresh = !scene || !!given
  if (fresh) {
    const el = template.cloneNode(true)
    scene = { el, board: new Board(el.querySelector('#board'), { onmove: (r) => stages[name].moved?.(r) }) }
    scenes.set(name, scene)
  }
  $('stage').replaceWith(scene.el)
  board = scene.board
  for (const el of [document.documentElement, $('world')]) {
    el.classList.toggle('ura', back)
    el.classList.toggle('oku', deep)
  }
  $('world').dataset.tab = name
  // 数字の出し入れは、表だけ
  $('digits').hidden = back
  $('digits').lastElementChild.textContent = Copy.digits
  $('digits').onclick = () => {
    digits = !digits
    try {
      localStorage.setItem('invariant-digits', digits ? '1' : '0')
    } catch {}
    showDigits(true)
  }
  showDigits()
  board.look = deep ? DEEP : back ? BACK : FRONT
  say('name', deep ? Copy.stagesDeep : back ? Copy.stages1 : Copy.stages2)
  $('story').hidden = name === 'play'
  $('story').innerHTML = deep ? Copy.deepStory : back ? Copy.story : Copy.grandStory
  $('cards').hidden = name !== 'judge'
  $('key').hidden = name !== 'judge'
  $('gate').hidden = !back && !found
  say(
    'gate',
    deep
      ? Copy.stagesBack
      : back
        ? Copy.stages3
        : doorRule.unlocked || !steps.size
          ? Copy.stages4
          : Copy.stagesOn,
  )
  const nav = document.querySelector('nav')
  nav.replaceChildren(
    ...(deep ? DEEP_TABS : back ? TABS : FRONT_TABS).map(([k, label]) => {
      const b = button(label, () => open(k))
      b.dataset.tab = k
      b.setAttribute('aria-current', k === name)
      return b
    }),
    ...(back && !deep ? [innerDoor()] : []),
  )
  signpost()
  if (fresh) stages[name].enter(given)
  else if (name === 'play' && play.mixing) play.settle()
  else if (name === 'grand') grand.resume()
  else if (deep) stages[name].show()
  else if (name === 'ring' && ring.walk) ring.walkShow()
  else if (name === 'ring' && ring.lab) ring.labShow()
  else if (name === 'pair' && pair.auto) pair.settle()
  else if (name === 'judge' && judge.pending) judge.run(job, Model.solvable(3, judge.start), judge.answer)
  else if (name === 'swap' && swapping.auto) {
    swapping.auto = false
    board.lock(false)
    say('message', Copy.stages5)
    swapping.show()
  }
  if (back && !deep && board.kind === 'art' && board.art !== lastArt) {
    const done = board.el.classList.contains('done')
    board.set(3, 3, board.a, { art: lastArt, lifts: board.state.lifts })
    if (done) board.finish()
  }
  if (name === 'repair' && repair.pending) {
    repair.pending()
    repair.pending = null
  }
  // 読み進めて盤が隠れている時だけ、上へ戻る
  if (board.el.getBoundingClientRect().top < 0) scrollTo(0, 0)
  history.replaceState?.(null, '', '#' + name)
}
// 世界を渡る。いまの盤と、行き先の盤は、いつも同じ絵の同じ並びにそろえてから重ねる。
// 表で成り立たない並びは、裏にいるうちに二枚を入れかえておく。
let crossing = false
// どちらへ渡る時も、盤の空きに扉が開いて、その中へ入る。
async function doorway(kind) {
  const r = board.el.getBoundingClientRect()
  if (r.top < 0 || r.bottom > innerHeight) scrollTo(0, 0)
  const at = Model.hole(board.a),
    last = board.tiles[board.n - 1]
  if (board.open) {
    if (board.portal !== kind) last.querySelector('.beyond').innerHTML = portal(kind)
    return { rect: board.cells.lastElementChild.getBoundingClientRect() }
  }
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'),
    [x, y] = board.at(at)
  g.setAttribute('transform', 'translate(' + x + ' ' + y + ')')
  g.innerHTML =
    portal(kind) +
    '<g><rect x="1.5" y="1.5" width="97" height="97" rx="3" fill="' +
    (board.kind === 'plain' ? BACK.SKY : board.look.PAPER) +
    '"/>' +
    (board.kind === 'plain' ? '' : last.querySelector('.leaf').innerHTML) +
    '<circle cx="86" cy="52" r="4.5" fill="' +
    board.look.INK +
    '" stroke="' +
    board.look.PAPER +
    '" stroke-width="2"/></g>'
  board.svg.append(g)
  if (!quiet) {
    await g.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' }).finished
    await run(620, (u) => {
      const k = ease(u)
      g.lastChild.setAttribute('transform', 'matrix(' + mix(1, 0.24, k) + ' ' + mix(0, 0.1, k) + ' 0 1 0 0)')
    })
  }
  return { rect: board.cells.children[at].getBoundingClientRect(), g }
}
async function cross(dest, { to, after } = {}) {
  if (crossing) return
  crossing = true
  halt()
  const world = $('world'),
    nine = board.n === 9,
    here = board.a
  if (tab === 'play') lastArt = play.art
  let swapped = false
  if (!to) {
    to = Model.goal(9)
    if (dest !== 'circle' && nine) {
      to = here
      if (!Model.solvable(3, to)) {
        const [p, q] = [6, 7].map((v) => to.indexOf(v))
        to = Model.swap(to, p, q)
        swapped = true
      }
    }
  }
  world.inert = true
  if (tab === 'ring') ring.leave()
  // 並びを変えて去る場面は、次に来た時はじめから
  if (['judge', ...beyond].includes(tab) || (tab === 'ring' && ring.walk)) scenes.delete(tab)
  if (nine && here.join() !== to.join()) {
    board.lock(true)
    board.ontap = null
    await board.morph(to, quiet ? 1 : 560)
    await rest(140)
  }
  const { rect, g } = await doorway(dest === 'play' ? 'front' : dest === 'circle' ? 'deep' : 'back')
  const go = () => {
      if (dest !== 'play') open(dest, to)
      else if (after) {
        open('play')
        after()
      } else if (Model.solved(to)) {
        open('play')
        play.homecoming(Copy.playSolved)
      } else {
        open('play', to)
        if (swapped) say('message', Copy.playSwapped)
      }
    },
    end = () => {
      world.inert = false
      crossing = false
    }
  if (quiet) {
    g?.remove()
    go()
    end()
    return
  }
  const x = rect.x + rect.width / 2,
    y = rect.y + rect.height / 2,
    ghost = world.cloneNode(true),
    veil = $('veil'),
    far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 20,
    time = { duration: 1050, easing: 'cubic-bezier(.62,.02,.3,1)', fill: 'both' }
  ghost.id = 'ghost'
  ghost.setAttribute('aria-hidden', 'true')
  ghost.inert = true
  ghost.style.top = -scrollY + 'px'
  document.body.append(ghost)
  g?.remove()
  go()
  veil.replaceChildren(
    ...(dest === 'swap'
      ? [BACK.BLUE, BACK.RED, BACK.GOLD]
      : dest === 'circle'
        ? CAST
        : [FRONT.BLUE, FRONT.RED, FRONT.GOLD]
    ).map((color, k) => {
      const ring = document.createElement('i')
      Object.assign(ring.style, {
        left: x - far + 'px',
        top: y - far + 'px',
        width: far * 2 + 'px',
        height: far * 2 + 'px',
        borderColor: color,
      })
      ring.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.12)' }], {
        ...time,
        delay: 210 - k * 70,
      })
      return ring
    }),
  )
  veil.hidden = false
  const at = ' at ' + x + 'px ' + y + 'px)'
  world
    .animate([{ clipPath: 'circle(0px' + at }, { clipPath: 'circle(' + far * 1.12 + 'px' + at }], {
      ...time,
      delay: 210,
      fill: 'backwards',
    })
    .finished.finally(() => {
      ghost.remove()
      veil.hidden = true
      veil.replaceChildren()
      end()
    })
}
$('gate').onclick = () => cross(tab === 'play' || tab === 'grand' || beyond.includes(tab) ? 'swap' : 'play')
// アプリ切替で指を離した通知が届かなくても、次の一手を受け付ける。
// 場面ごとにリスナーを増やさず、表示中の盤だけを戻す。
function interruptDrag() {
  if (!board?.drag) return
  board.hinted = board.drag.hinted
  board.cancel()
  board.refresh()
}
addEventListener('blur', interruptDrag)
addEventListener('pagehide', interruptDrag)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) interruptDrag()
})
addEventListener('keydown', (e) => {
  const k = { ArrowLeft: 1, ArrowRight: -1, ArrowUp: board.w, ArrowDown: -board.w }[e.key]
  if (!k || board.drag || board.locked || board.ontap || !e.target.closest?.('#board')) return
  e.preventDefault()
  const z = Model.hole(board.a),
    i = z + k
  if (i >= 0 && i < board.n) board.slide(i)
})
const first = location.hash.slice(1)
open(Object.hasOwn(stages, first) ? first : 'play')
