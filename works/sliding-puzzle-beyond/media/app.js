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
  ['why', Copy.app2],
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
const template = $('stage').cloneNode(true)
let board
let pressed = null // 最後に押したボタンの場所。扉のない移動は、ここから広がる
function button(text, fn, { main = false, disabled = false } = {}) {
  const b = document.createElement('button')
  b.type = 'button'
  b.textContent = text
  b.onclick = () => {
    pressed = b.getBoundingClientRect()
    fn()
  }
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
  [2, 2, [4, 6]],
  [3, 2, [9, 15]],
  [3, 3, [12, 18]],
  [4, 4, []],
] // はじめの盤の手数。そのあとと、裏を見たあとは、完全にでたらめ
let lastArt = 0
const play = {
  shape: 2,
  level: [0, 0, 0, 0],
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
    this.deal(given, this.judged)
    this.judged = false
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
  // judged: 見ぬいて持ち帰った盤。そろえると、二つ目の扉が開く
  deal(given, judged = false) {
    halt()
    const [w, h, steps] = SHAPES[this.shape],
      k = found ? 0 : steps[this.level[this.shape]]
    let a = given || Model.random(w, h)
    if (!given && k) while (Math.abs(Model.distance(w, h, a) - k) > 1) a = Model.random(w, h)
    this.deep = judged && doorRule.qualifies(given)
    this.done = false
    this.art = given ? lastArt : this.round++ % 6
    board.door = null
    board.set(w, h, a, { art: this.art })
    board.lock(false)
    say(
      'message',
      judged
        ? Copy.play3
        : given
          ? Copy.playSame
          : this.wins.length
            ? Copy.play4[Math.min(this.wins.length, 3) - 1]
            : Copy.play5,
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
        '<i></i>'.repeat(3 - s.length) +
        '</div>') +
      '</div>'
    if (this.done)
      actions(
        board.door && button(Copy.board6, board.door, { main: true }),
        button(Copy.play10, () => this.deal(), { main: !board.door }),
      )
    else
      actions(
        button(Copy.play11, () => this.hint()),
        button(Copy.play12, () => this.deal()),
      )
  },
  hint() {
    const i = Model.advise(board.w, board.h, board.a)
    if (i >= 0) {
      board.hinted = i
      board.draw()
    }
  },
  moved() {
    if (!Model.solved(board.a) || this.done) return
    this.done = true
    lastArt = this.art
    this.level[this.shape]++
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
    if (this.deep) {
      doorRule.unlock()
      $('deepGate').hidden = false
      board.door = () => cross('circle')
      board.portal = 'deep'
    }
    board.locked = true
    board.refresh()
    board.finish()
    say('message', this.deep ? Copy.play13 : board.door ? Copy.play14 : Copy.play15)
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
      next = this.chase || both
    const odd =
      this.record[this.count] === false && board.a[8] === 8 && board.a.filter((v, i) => v !== i).length === 2
    actions(
      button(Copy.swapping9, () => this.solve(), {
        main: !!this.count && !odd && !Model.solved(board.a),
        disabled: !this.count || Model.solved(board.a) || odd,
      }),
      odd && button(Copy.swapping10, () => this.choose(), { main: !next }),
      next && button(Copy.swapping11, () => open('why'), { main: this.chase > 1 || this.count > 2 }),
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

/* ---- なぜ: 二枚の札 ---- */
// of: 札に映す盤のようす。「二枚の札」では、名前が明かされるまで ？？？ のまま
function showCards(of = board.state, { open = true } = {}) {
  const c = of instanceof Knot ? snapshot(3, of.a) : of,
    secret = tab === 'why' && !why.named
  $('cards').classList.toggle('secret', secret)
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
    const k = el.dataset.k
    el.dataset.side = open ? (c[k] ? 'front' : 'back') : 'shut'
    if (board.busy) continue
    const more =
      k === 'loops'
        ? open
          ? c.count + Copy.swapping26
          : Copy.swapping29
        : open
          ? c[k]
            ? Copy.swapping31
            : Copy.swapping32
          : Copy.swapping33
    el.firstElementChild.innerHTML = secret
      ? '<b>' + Copy.cardSecret + '</b>'
      : '<b>' + Copy.cardName[k] + '</b><span>' + more + '</span>'
    el.hidden = of instanceof Knot && k === 'hole'
  }
}
// 1 が 5 の席に、3 が 1 の席に、5 が 3 の席にいる盤。たどると三角の輪になる
const WALK = [2, 1, 4, 3, 0, 5, 6, 7, 8]
const why = {
  enter() {
    halt()
    this.seen = {}
    this.walk = null
    this.rewired = false
    board.allowed = null
    this.stuck = 0
    this.inside = false
    this.named = false
    this.lab = null
    $('shapes').replaceChildren()
    board.lift = true
    board.strings = false
    board.ontap = null
    board.set(3, 3, Model.goal(9), { art: lastArt })
    board.lock(false)
    say('title', Copy.why1)
    say('lead', Copy.why2)
    say('message', Copy.why3)
    help('', '')
    board.hinted = 7
    board.draw()
    showCards()
    this.show()
  },
  // 札は、駒が着くのに合わせて返す
  flip(ms) {
    clearTimeout(this.timer)
    const b = board
    this.timer = setTimeout(
      () => {
        if (board === b) showCards()
      },
      quiet ? 0 : ms,
    )
  },
  show() {
    const row = (k, name, text) =>
      '<li class="' +
      (this.seen[k] ? 'on' : '') +
      '"><span>' +
      name +
      '</span><b>' +
      (this.seen[k] ? text : Copy.why4) +
      '</b></li>'
    $('extra').innerHTML =
      '<ul class="rules">' + row('slide', Copy.why5, Copy.why6) + row('lift', Copy.why7, Copy.why8) + '</ul>'
    const all = this.seen.slide && this.seen.lift
    $('extra').hidden = this.inside
    if (this.inside) say('title', Copy.why12)
    actions(
      all && !this.inside && button(Copy.why9, () => this.look(), { main: true }),
      this.inside && this.rewired && button(Copy.labButton, () => this.untie(), { main: !this.understood }),
      this.inside && button(Copy.why10, () => open('judge'), { main: !!this.understood }),
      this.inside && button(Copy.mixButton, () => this.mix()),
      !this.inside && button(Copy.why11, () => this.back()),
    )
  },
  look() {
    board.cancel()
    const old = board.svg.cloneNode(true)
    this.inside = true
    board.strings = true
    this.redraw(WALK)
    board.only = {}
    board.lit = {}
    board.draw()
    if (!quiet) {
      // 番号は隅から中央へ。続いて、紐が伸びる
      for (const el of board.svg.querySelectorAll('.num'))
        el.animate([{ transform: 'translate(-20px,-20px) scale(.74)' }, { transform: 'none' }], {
          duration: 620,
          easing: 'cubic-bezier(.4,0,.2,1)',
        })
      board.cordLayer.animate([{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1 }], {
        duration: 1000,
      })
      old.querySelector('defs').remove()
      old.classList.add('fading')
      board.el.append(old)
      old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 620 }).finished.then(() => old.remove())
    }
    say('title', Copy.walkTitle)
    say('lead', Copy.why13)
    help('', '')
    this.walk = []
    board.ontap = (i) => this.follow(i)
    this.walkShow()
  },
  // 駒 → その席 → そこにいる駒 …… と、紐を一本ずつたどる
  async follow(i) {
    const b = board,
      v = b.a[i]
    this.walk.push(v)
    b.lit[v] = RINGS[0]
    b.call = -1
    b.allowed = []
    b.refresh()
    await b.grow([v])
    if (tab === 'why' && this.walk) this.walkShow()
  },
  walkShow() {
    const done = this.walk,
      last = done.at(-1),
      there = board.a[last], // たどり着いた席にいる駒
      closed = done.length && there === done[0]
    for (const v of done) board.only[v] = 1
    board.call = closed ? -1 : done.length ? last : board.a.indexOf(0)
    board.allowed = closed ? [] : [board.call]
    board.refresh()
    board.draw()
    showCards()
    $('extra').hidden = true
    if (closed) {
      say('lead', Copy.walkWhy)
      const start = board.a.indexOf(done[0])
      if (!board.bloom) board.fill(start, RINGS[0])
      board.trace(start)
    }
    say(
      'message',
      !done.length
        ? Copy.walkStart
        : closed
          ? last + 1 + Copy.walkBack + (there + 1) + Copy.walkClosed
          : last + 1 + Copy.walkSeat + (there + 1) + Copy.walkNext + (there + 1) + Copy.walkPush,
    )
    actions(button(closed ? Copy.walkRest : Copy.walkAll, () => this.tie(), { main: !!closed }))
  },
  // 残りの紐も結んで、輪を数え、盤を自由にする
  tie() {
    const rest = board.a.filter((v) => !this.walk.includes(v)),
      b = board
    this.release()
    b.bloom = null
    b.lit = dye(b.a, b.lit)
    b.grow(rest).then(() => (b.only = null))
    this.reveal()
    say('message', Copy.walkCount + board.state.count + Copy.walkAsk)
  },
  release() {
    this.walk = null
    board.ontap = null
    board.allowed = null
    board.call = -1
    board.refresh()
    this.show()
  },
  // 札の名前が、波紋といっしょに現れる
  reveal() {
    this.named = true
    showCards()
    say('lead', Copy.why13b)
    if (quiet) return
    ;[...$('cards').children].forEach((card, k) => {
      const delay = k * 380
      for (const el of card.firstElementChild.children)
        el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, delay: delay + 180, fill: 'backwards' })
      card.lastElementChild.animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.16)' }, { transform: 'scale(1)' }],
        { duration: 520, delay },
      )
      for (const [n, color] of [BACK.BLUE, BACK.RED, BACK.GOLD].entries()) {
        const ring = document.createElement('u')
        ring.style.borderColor = color
        card.append(ring)
        ring
          .animate(
            [
              { transform: 'scale(0.1)', opacity: 1 },
              { transform: 'scale(' + (1 - n * 0.2) + ')', opacity: 0 },
            ],
            { duration: 1000, delay: delay + n * 110, easing: 'cubic-bezier(.2,.6,.3,1)', fill: 'both' },
          )
          .finished.finally(() => ring.remove())
      }
    })
  },
  // 紐をほどいて、つなぎ替えだけを見る
  untie() {
    clearTimeout(this.timer)
    board.cancel()
    const el = document.createElement('div')
    el.className = 'knot'
    board.el.append(el)
    board.el.classList.add('untied')
    const lab = (this.lab = new Knot(el, {
      onpick: () => this.labShow(),
      onpair: (kind) => {
        lab.last = kind
        if (kind !== 'cut') lab[kind] = true
        if (lab.join && lab.split) this.understood = true
        if (tab === 'why' && this.lab === lab) this.labShow()
      },
    }))
    lab.set(KNOT)
    say('title', Copy.labTitle)
    say('lead', Copy.labLead)
    say('message', Copy.labUntie)
    actions(button(Copy.labBack, () => this.tieAgain()))
    showCards(lab)
    rest(350)
      .then(() => lab.untie())
      .then(() => {
        lab.ready = true
        if (tab === 'why' && this.lab === lab) this.labShow()
      })
  },
  labShow() {
    const { lab } = this
    if (!lab.ready) return
    if (lab.last !== 'cut') showCards(lab)
    const both = lab.join && lab.split,
      next = lab.count === 1 || lab.join ? Copy.labSame : Copy.labApart
    if (lab.picked < 0)
      say(
        'message',
        lab.last === 'cut'
          ? Copy.labCut
          : !lab.last
            ? Copy.labStart
            : (lab.last === 'join' ? Copy.labJoin : Copy.labSplit) + (both ? Copy.labBoth : next),
      )
    if (both && lab.last !== 'cut') say('lead', Copy.labWhy)
    actions(
      both && button(Copy.why10, () => open('judge'), { main: true }),
      button(Copy.labBack, () => this.tieAgain()),
    )
  },
  leave() {
    if (!this.lab) return
    this.lab = null
    board.el.classList.remove('untied')
    board.el.querySelector('.knot').remove()
  },
  tieAgain() {
    this.leave()
    say('title', Copy.why12)
    say('lead', Copy.why13b)
    say('message', Copy.labReturn)
    showCards()
    this.show()
  },
  // でたらめに混ぜても、紐は輪だけになる
  mix() {
    clearTimeout(this.timer)
    const a = Model.goal(9)
    for (let i = 8; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[a[i], a[j]] = [a[j], a[i]]
    }
    this.redraw(a)
    board.lit = dye(a)
    board.only = {}
    const b = board
    b.grow(a, 800).then(() => (b.only = null))
    say('message', Copy.mixed + board.state.count + Copy.mixedEnd)
  },
  redraw(a) {
    board.set(3, 3, a, { look: this.inside ? 'plain' : 'art', art: lastArt })
    board.lock(false)
    if (this.inside) board.lit = dye(a)
    board.draw()
    showCards()
  },
  back() {
    clearTimeout(this.timer)
    this.redraw(Model.goal(9))
    say('message', this.inside ? Copy.why17 : Copy.why2b)
  },
  // つなぎ替わる輪だけを明るく残す。動く間はもとの輪の色、着いたら新しい輪の色
  rewire(before, after, v, u) {
    const rings = (a) => Model.loops(a).filter((c) => c.some((i) => a[i] === v || a[i] === u)),
      show = (a) => (board.emphasis = rings(a).flatMap((c) => c.map((i) => a[i]))),
      b = board
    show(before.a)
    board.landed = () => {
      if (board !== b) return
      b.lit = dye(after.a, b.lit)
      show(after.a)
      b.draw()
      for (const c of rings(after.a)) b.trace(c[0])
    }
  },
  moved({ type: how, before, after, v, u }) {
    // 空きへの置き直しは、札の返り方で見分ける
    const type = before.hole !== after.hole ? 'slide' : 'lift'
    const x = before.count,
      y = after.count
    this.seen[type] = (this.seen[type] || 0) + 1
    this.flip(this.inside ? (how === 'slide' ? 300 : 520) : how === 'slide' ? 90 : 230)
    if (this.inside) {
      this.rewired = true
      this.rewire(before, after, v, u)
    }
    this.show()
    const c = after,
      same = c.loops === c.hole
    if (this.inside)
      say(
        'message',
        (y < x ? Copy.why18 : Copy.why19) +
          x +
          Copy.why20 +
          y +
          Copy.why21 +
          (type === 'slide' ? Copy.why22 : Copy.why23),
      )
    else if (this.seen.slide && this.seen.lift) {
      this.stuck = same || type === 'lift' ? 0 : this.stuck + 1
      say(
        'message',
        same ? Copy.why24 : type === 'lift' ? Copy.why25 : this.stuck < 2 ? Copy.whyStill : Copy.whyNever,
      )
    } else if (type === 'slide') say('message', this.seen.slide < 3 ? Copy.why26 : Copy.why27)
    else say('message', Copy.why28)
  },
}

/* ---- 見ぬく: 当ててから、おまかせで確かめる ---- */

const judge = {
  streak: [],
  round: 0,
  enter() {
    $('shapes').replaceChildren()
    board.lift = false
    board.strings = true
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
    // 一回めは二枚だけ逆の盤、二回めはそろう盤。そのあとは、でたらめ
    let a
    if (this.round === 1) {
      const p = Math.floor(Math.random() * 8)
      a = Model.swap(Model.goal(9), p, (p + 1 + Math.floor(Math.random() * 7)) % 8)
    } else {
      a = Model.random(3, 3)
      if (this.round > 2 && Math.random() < 0.5) {
        const [p, q] = a.map((v, i) => i).filter((i) => a[i] !== 8)
        a = Model.swap(a, p, q)
      }
    }
    this.start = a
    board.ontap = (i) => this.count(i)
    board.set(3, 3, a, { look: 'plain', art: lastArt })
    board.lock(false)
    showCards(board.state, { open: false })
    say('message', Copy.judge3)
    this.show()
  },
  show() {
    $('extra').innerHTML =
      (this.answer !== null || !this.found.length
        ? ''
        : Copy.judge4 +
          this.found
            .map(
              (_, i) =>
                '<i style="border-color:' + (_.some((q) => board.a[q] === 8) ? GOLDEN : HUES[i]) + '"></i>',
            )
            .join('') +
          '<span>' +
          this.found.length +
          Copy.judgeCount +
          '</span>' +
          '</div>') +
      (this.streak.length
        ? Copy.judge5 + this.streak.filter(Boolean).length + ' / ' + this.streak.length + '</p>'
        : '')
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
    if (this.found.flat().length === 9) {
      showCards()
      say('message', Copy.judge8)
    }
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
    if (truth) board.finish()
    else board.net([6, 7], [BACK.mark, BACK.mark])
    const right = g === truth
    this.streak.push(right)
    this.show()
    say(
      'message',
      (right ? Copy.judge10 : Copy.judge11) +
        (truth ? Copy.judge12 + (doorRule.unlocked ? '' : Copy.judgeInvite) : Copy.judge13),
    )
    actions(
      button(
        Copy.play10,
        () => {
          board.ontap = null
          this.deal()
        },
        { main: !truth || doorRule.unlocked },
      ),
      truth &&
        button(
          Copy.judge14,
          () => {
            repair.source = this.start
            play.judged = true
            cross('play', { to: this.start })
          },
          { main: !doorRule.unlocked },
        ),
    )
  },
  moved() {
    if (!board.busy || this.runs++ < 3) showCards()
  },
}
const stages = { play, grand, swap: swapping, why, judge, circle, carry, repair }
const beyond = ['circle', 'carry', 'repair']
function open(name, given) {
  if (name === tab && !given) return
  halt()
  if (board) board.cancel()
  tab = name
  const back = name !== 'play' && name !== 'grand',
    deep = beyond.includes(name)
  $('deepGate').hidden = deep || !doorRule.unlocked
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
  $('cards').hidden = name !== 'why' && name !== 'judge'
  $('key').hidden = name !== 'judge'
  $('gate').hidden = !back && !found
  say('gate', deep ? Copy.stagesBack : back ? Copy.stages3 : Copy.stages4)
  const nav = document.querySelector('nav')
  nav.replaceChildren(
    ...(deep ? DEEP_TABS : back ? TABS : FRONT_TABS).map(([k, label]) => {
      const b = button(label, () => open(k))
      b.dataset.tab = k
      b.setAttribute('aria-current', k === name)
      return b
    }),
  )
  if (fresh) stages[name].enter(given)
  else if (name === 'play' && play.mixing) play.settle()
  else if (name === 'grand') grand.resume()
  else if (deep) stages[name].show()
  else if (name === 'why' && why.walk) why.walkShow()
  else if (name === 'why' && why.lab) why.labShow()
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
async function cross(dest, { to, after, from } = {}) {
  if (crossing) return
  crossing = true
  halt()
  clearTimeout(why.timer)
  const world = $('world'),
    rect =
      board.open && !from
        ? board.cells.lastElementChild.getBoundingClientRect()
        : from || pressed || document.body.getBoundingClientRect(),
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
  if (tab === 'why') why.leave()
  // 並びを変えて去る場面は、次に来た時はじめから
  if (['judge', ...beyond].includes(tab) || (tab === 'why' && why.walk)) scenes.delete(tab)
  if (nine && here.join() !== to.join()) {
    board.lock(true)
    board.ontap = null
    await board.morph(to, quiet ? 1 : 560)
    await rest(140)
  }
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
$('deepGate').onclick = (e) => cross('circle', { from: e.currentTarget.getBoundingClientRect() })
$('gate').onclick = (e) =>
  cross(tab === 'play' || tab === 'grand' || beyond.includes(tab) ? 'swap' : 'play', {
    from: e.currentTarget.getBoundingClientRect(),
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
