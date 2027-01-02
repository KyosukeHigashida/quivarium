'use strict'
// 裏の二つの場面。「輪の数」で、入れかえるたびに輪が一つだけ増減することに、
// 「空きマス」で、塗り分けたマスの上を空きが明・暗と渡り、二つの色がいつもいっしょに変わることに、手で気づく。
// 1 が 5 の席に、3 が 1 の席に、5 が 3 の席にいる盤。たどると三角の輪になる
const WALK = [2, 1, 4, 3, 0, 5, 6, 7, 8]
const SHOWN = { ring: 6, pair: 7 }
// これまでの並びの記録を、小さな札の列にする。rows: 'loops' 輪の数、'hole' 空きマス
function ledger(list, rows, { named = true, steps = false } = {}) {
  const from = Math.max(0, list.length - SHOWN[tab]),
    part = list.slice(from),
    row = (k) =>
      '<li class="line"><span>' +
      Copy.ledger[k] +
      '</span>' +
      part
        .map(({ state, cut }, i) => {
          const gap = steps && i ? state.count - part[i - 1].state.count : 0
          return (
            (gap ? '<u>' + (gap > 0 ? '＋1' : '−1') + '</u>' : '') +
            '<b class="' +
            (named ? (state[k] ? 'front' : 'back') : '') +
            (cut ? ' cut' : '') +
            (i === part.length - 1 ? ' now' : '') +
            '">' +
            (steps ? '<em>' + state.count + '</em>' : '') +
            (named ? Copy.cardFace[k][state[k] ? 0 : 1] : '') +
            '</b>'
          )
        })
        .join('') +
      '</li>'
  $('extra').innerHTML =
    '<ol class="ledger' + (steps ? ' steps' : '') + '">' + rows.map(row).join('') + '</ol>'
}
function plainBoard(a, { painted, strings, lift }) {
  Object.assign(board, { painted, strings, lift, allowed: null, ontap: null })
  board.set(3, 3, a, { look: 'plain', art: lastArt })
  board.lock(false)
}

const ring = {
  enter() {
    halt()
    this.lab = null
    this.list = null
    this.swaps = 0
    this.understood = false
    $('shapes').replaceChildren()
    $('extra').replaceChildren()
    help('', '')
    plainBoard(WALK, { painted: false, strings: true, lift: false })
    board.only = {}
    board.lit = {}
    say('title', Copy.walkTitle)
    say('lead', Copy.walkLead)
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
    if (tab === 'ring' && this.walk) this.walkShow()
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
    b.bloom = null
    b.lit = dye(b.a, b.lit)
    b.grow(rest).then(() => (b.only = null))
    this.free()
    say('message', Copy.ringCount + b.state.count + Copy.ringAsk)
  },
  free() {
    this.walk = null
    board.ontap = null
    board.allowed = null
    board.call = -1
    board.lift = true
    board.refresh()
    this.list = [{ state: board.state }]
    say('title', Copy.ringTitle)
    say('lead', Copy.ringLead)
    this.show()
  },
  get seen() {
    return this.swaps >= 3 || steps.has('ring')
  },
  show() {
    ledger(this.list, ['loops'], { named: this.seen, steps: true })
    actions(
      this.seen && button(Copy.ringNext, () => open('pair'), { main: true }),
      this.seen && !this.understood && button(Copy.labButton, () => this.untie()),
      button(Copy.mixButton, () => this.mix()),
    )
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
  moved({ before, after, v, u }) {
    if (!this.list) return
    this.rewire(before, after, v, u)
    this.swaps++
    this.list.push({ state: after })
    if (this.swaps >= 3) mark('ring')
    this.show()
    const x = before.count,
      y = after.count
    say(
      'message',
      this.swaps === 3
        ? Copy.ringAlways
        : (y < x ? Copy.ringJoin : Copy.ringSplit) +
            x +
            Copy.ringFrom +
            y +
            (this.swaps === 1 ? Copy.ringOnce : this.swaps === 2 ? Copy.ringTwice : Copy.ringMore),
    )
  },
  // でたらめに混ぜても、紐は輪だけになる
  mix() {
    const a = Model.goal(9)
    for (let i = 8; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[a[i], a[j]] = [a[j], a[i]]
    }
    plainBoard(a, { painted: false, strings: true, lift: true })
    board.lit = dye(a)
    board.only = {}
    const b = board
    b.grow(a, 800).then(() => (b.only = null))
    this.list = [{ state: b.state }]
    this.show()
    say('message', Copy.mixed + b.state.count + Copy.mixedEnd)
  },
  // 紐をほどいて、つなぎ替えだけを見る
  untie() {
    board.cancel()
    const el = document.createElement('div')
    el.className = 'knot'
    board.el.append(el)
    board.el.classList.add('untied')
    const lab = (this.lab = new Knot(el, {
      onpick: () => this.labShow(),
      onpair: (kind) => {
        lab.last = kind
        if (kind !== 'cut') {
          lab[kind] = true
          lab.list.push({ state: snapshot(3, lab.a) })
        }
        if (lab.join && lab.split) this.understood = true
        if (tab === 'ring' && this.lab === lab) this.labShow()
      },
    }))
    lab.set(KNOT)
    lab.list = [{ state: snapshot(3, lab.a) }]
    say('title', Copy.labTitle)
    say('lead', Copy.labLead)
    say('message', Copy.labUntie)
    ledger(lab.list, ['loops'], { steps: true })
    actions(button(Copy.labBack, () => this.tieAgain()))
    rest(350)
      .then(() => lab.untie())
      .then(() => {
        lab.ready = true
        if (tab === 'ring' && this.lab === lab) this.labShow()
      })
  },
  labShow() {
    const { lab } = this
    if (!lab.ready) return
    ledger(lab.list, ['loops'], { steps: true })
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
      both && button(Copy.ringNext, () => open('pair'), { main: true }),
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
    say('title', Copy.ringTitle)
    say('lead', Copy.ringLead)
    say('message', Copy.labReturn)
    this.show()
  },
}

const pair = {
  enter() {
    halt()
    this.stage = 0 // 0 塗る前 / 1 空きの色だけ / 2 輪の数も並べる
    this.slides = 0 // いまの段ですべらせた回数
    this.stuck = -1 // 色が食いちがってから、すべらせた回数。-1 はまだ
    this.auto = false
    $('shapes').replaceChildren()
    help('', '')
    plainBoard(Model.goal(9), { painted: false, strings: false, lift: false })
    board.lock(true)
    this.list = [{ state: board.state }]
    say('title', Copy.paintTitle)
    say('lead', Copy.paintLead)
    say('message', Copy.paintAsk)
    this.show()
  },
  paint() {
    this.stage = 1
    board.paint(true, true)
    board.lock(false)
    board.hinted = 7
    board.draw()
    say('message', Copy.paintDone)
    this.show()
  },
  // 空きの色の列の下に、同じ手の、輪の数の列を並べる
  join() {
    this.stage = 2
    this.slides = 0
    board.strings = true
    board.lit = dye(board.a)
    board.draw()
    say('title', Copy.pairTitle)
    say('lead', Copy.pairLead)
    say('message', Copy.pairJoin)
    this.show()
  },
  show() {
    if (!this.stage) $('extra').replaceChildren()
    else ledger(this.list, this.stage > 1 ? ['hole', 'loops'] : ['hole'])
    const waiting = this.stage > 1 && this.stuck >= 0 && this.stuck < 3
    actions(
      !this.stage && button(Copy.paintButton, () => this.paint(), { main: true }),
      this.stage === 1 && this.slides > 2 && button(Copy.pairButton, () => this.join(), { main: true }),
      this.stage > 1 && !this.auto && button(Copy.wander, () => this.wander(), { main: waiting }),
      this.stage > 1 &&
        !this.auto &&
        steps.has('pair') &&
        button(Copy.pairNext, () => open('judge'), { main: !waiting }),
    )
  },
  // 何手か、でたらめにすべらせる。色の関係が変わらないことを、ながめる
  async wander() {
    const t = halt()
    this.auto = true
    board.picked = -1
    board.lock(true)
    this.show()
    let last = -1
    for (let k = 0; k < 4 && !t.stop; k++) {
      const z = Model.hole(board.a),
        i = pick(Model.neighbours(3, board.a).filter((i) => i !== last))
      last = z
      await board.step(i, 420)
      await rest(120)
    }
    if (!t.stop) this.settle()
  },
  settle() {
    this.auto = false
    board.lock(false)
    this.tell('slide')
  },
  moved({ type: how, before, after }) {
    // 空きへの置き直しは、色の変わり方で見分ける
    const type = before.hole !== after.hole ? 'slide' : 'lift',
      differ = after.loops !== after.hole
    this.list.push({ state: after, cut: type === 'lift' })
    if (type === 'slide') this.slides++
    if (!differ) this.stuck = -1
    else this.stuck = type === 'lift' ? 0 : this.stuck + 1
    if (this.stuck >= 3) mark('pair')
    if (this.stage > 1) {
      const b = board
      b.landed ??= () => {
        if (board !== b || !b.strings) return
        b.lit = dye(b.a, b.lit)
        b.draw()
      }
      if (this.auto) b.lit = dye(after.a, b.lit)
    }
    if (this.auto) return this.show()
    this.tell(type)
  },
  tell(type) {
    const { state } = this.list.at(-1),
      differ = state.loops !== state.hole
    if (this.stage === 1)
      say('message', this.slides === 1 ? Copy.paint1 : this.slides === 2 ? Copy.paint2 : Copy.paint3)
    else {
      if (this.slides) board.lift = true
      board.refresh()
      say(
        'message',
        differ
          ? type === 'lift'
            ? Copy.pairCut
            : this.stuck < 3
              ? Copy.pairStill
              : Copy.pairNever
          : type === 'lift'
            ? Copy.pairAgain
            : steps.has('pair')
              ? Copy.pairSame
              : Copy.pairBoth,
      )
    }
    this.show()
  },
}
