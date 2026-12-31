'use strict'
// 裏の裏: 三枚を回す → 運んで、回して、戻る → 一枚ずつ席へ帰す。
// 駒は線で彫られていて、自分の席に着くと表の絵が灯る。テープに入る手は、すべて正しい一手だけ。
const WORK = [5, 7] // 作業に使う 6 と 8（0 始まり）
function prepare(a) {
  $('shapes').replaceChildren()
  board.strings = false
  board.lift = false
  board.ontap = null
  board.allowed = null
  board.set(3, 3, a, { look: 'deep', art: lastArt })
  board.lock(false)
  $('extra').replaceChildren()
  help('', '')
}
const trio = (x) => ({ [x]: CAST[0], [WORK[0]]: CAST[1], [WORK[1]]: CAST[2] })
const showNet = (x) => board.net([x, ...WORK], CAST)
const rest = (ms) => new Promise((r) => setTimeout(r, quiet ? 1 : ms))

const circle = {
  enter() {
    halt()
    prepare(Model.goal(9))
    board.star(trio(4))
    this.path = []
    this.loop = [8]
    this.turns = 0
    say('title', Copy.circle1)
    say('lead', Copy.circle2)
    this.show()
  },
  moved({ i }) {
    if (!this.path.length) {
      this.path = Model.trip(4, i === 5).turn
      this.loop = [8]
    }
    this.path.shift()
    this.loop.push(i)
    board.thread = { seats: [8], loop: this.loop }
    if (!this.path.length) {
      this.turns++
      const t = job
      board.landed = async () => {
        await rest(160)
        if (t.stop || this.path.length) return
        board.thread = null
        board.draw()
        if (Model.solved(board.a)) board.netLayer.replaceChildren()
        else showNet(4)
      }
    }
    this.show()
  },
  show() {
    board.allowed = this.path.length ? [this.path[0]] : [5, 7]
    board.hinted = this.path[0] ?? (this.turns ? -1 : 7)
    board.refresh()
    board.draw()
    const back = this.turns && Model.solved(board.a)
    say(
      'message',
      this.path.length
        ? Copy.circle3
        : !this.turns
          ? Copy.circle5
          : back
            ? Copy.circleBack
            : this.turns === 1
              ? Copy.circle4
              : Copy.circleAgain,
    )
    actions(
      this.turns && button(Copy.circle6, () => open('carry'), { main: this.turns > 2 }),
      this.turns && button(Copy.circle7, () => this.enter()),
    )
  },
}
function phases(t) {
  return [
    [Copy.circle8, t.out],
    [Copy.circle9, t.turn],
    [Copy.circle10, t.back],
  ]
}
// いま何手目かだけから、空きの道を描く
function threadAt(t, k) {
  const out = [8, ...t.out],
    n = t.out.length
  if (k <= n) return { seats: out.slice(0, k + 1) }
  if (k < n + t.turn.length) return { seats: out, loop: [8, ...t.turn.slice(0, k - n)] }
  return { seats: out.slice(0, out.length - (k - n - t.turn.length)) }
}
// 糸を引き戻す間は、戻りきるまで前の長さで描く
function wind(owner, next) {
  const last = owner.last
  owner.last = next
  return !next.loop && last && !last.loop && last.seats.length === next.seats.length + 1 ? last : next
}
const carry = {
  enter() {
    halt()
    prepare(Model.goal(9))
    this.tape = null
    say('title', Copy.carry1)
    say('lead', Copy.carry2)
    say('message', Copy.carry3)
    board.allowed = Model.seats.filter((i) => i !== 4)
    board.ontap = (i) => this.choose(i)
    board.refresh()
    board.offer(board.allowed)
    actions()
  },
  choose(i) {
    this.pause = null
    this.x = i
    this.trip = Model.trip(i)
    this.tape = new Tape(board.a, phases(this.trip))
    board.ontap = null
    board.allowed = null
    board.offer()
    board.star(trio(i))
    board.lock(true)
    const range = document.createElement('input'),
      route = document.createElement('div')
    route.className = 'route'
    for (const { name, end } of this.tape.parts) {
      const span = document.createElement('span')
      span.textContent = name
      span.dataset.end = end
      route.append(span)
    }
    const { parts } = this.tape
    route.style.gridTemplateColumns = parts.map((p, k) => p.end - (parts[k - 1]?.end || 0) + 'fr').join(' ')
    range.type = 'range'
    range.min = 0
    range.max = this.tape.moves.length
    range.value = 0
    range.setAttribute('aria-label', Copy.carry5)
    range.oninput = () => {
      this.pause = null
      halt()
      board.cancel()
      this.tape.seek(+range.value, (i) => {
        if (!board.slide(i, 150)) throw Error('invalid route')
      })
      this.trail()
      this.show()
    }
    route.append(range)
    $('extra').replaceChildren(route)
    this.range = range
    this.route = route
    this.last = null
    say('lead', Copy.carryScrub)
    this.trail()
    this.show()
  },
  trail() {
    const k = this.tape.index
    board.thread = wind(this, threadAt(this.trip, k))
    this.range.value = k
    this.route.style.setProperty('--at', k / this.tape.moves.length)
    board.draw()
  },
  async advance() {
    const t = halt(),
      tape = this.tape,
      { end } = tape.next,
      turn = end === tape.parts[1].end,
      home = end === tape.parts[2].end,
      from = tape.index
    const pauseOnReturn = home && !this.pause && from === tape.parts[1].end
    this.pause = null
    for (const b of $('actions').children) b.disabled = true
    while (tape.index < end && !t.stop) {
      const m = tape.moves[tape.index++],
        k = tape.index - from
      // 行きは探るように、一周はゆっくり、帰りはだんだん軽やかに
      const ms = turn ? 440 : home ? Math.max(250, 380 - k * 24) : Math.max(260, 370 - k * 22)
      const done = board.step(m.i, ms)
      this.trail()
      await done
      if (turn && !t.stop) await rest(60)
      if (t.stop) return
      // Stop on a restored tile outside the rotating triple, while the thread is visible.
      const v = board.a[m.z]
      if (home && v === m.z && v !== 8) {
        if (pauseOnReturn && tape.index < end && ![this.x, ...WORK].includes(v)) {
          this.pause = v + 1
          board.thread = threadAt(this.trip, tape.index)
          board.draw()
          break
        }
        await rest(110)
      }
    }
    if (!t.stop) this.show()
  },
  show() {
    if (!this.tape) return
    const { next, index, parts } = this.tape,
      n = this.x + 1
    say(
      'message',
      this.pause ? this.pause + Copy.carryStop : !next
        ? Copy.carry6a + n + Copy.carry6
        : index >= parts[1].end
          ? Copy.carry8
          : index >= parts[0].end
            ? n + Copy.carry7
            : n + Copy.carry9,
    )
    if (!next) {
      board.thread = null
      board.draw()
      const show = () => showNet(this.x)
      board.raf && !quiet ? (board.landed = show) : show()
    }
    actions(
      next
        ? button(
            next === parts[0] ? n + Copy.carryGo : next === parts[1] ? Copy.carryTurn : this.pause ? Copy.carryOn : Copy.carryBack,
            () => this.advance(),
            { main: true },
          )
        : button(Copy.carry10, () => open('repair'), { main: true }),
      button(Copy.carry11, () => this.enter()),
    )
  },
}
const repair = {
  enter(given) {
    halt()
    const a = given || this.start || this.source || [2, 0, 3, 4, 6, 5, 1, 7, 8]
    this.x = null
    this.start = a.slice()
    this.initial = null
    this.runs = 0
    this.tape = null
    this.revealed = false
    prepare(a)
    say('title', Copy.repair1)
    say('lead', Copy.repair2)
    const path = Model.home(a)
    if (path.length) {
      this.tape = new Tape(a, [[Copy.repair3, path]])
      this.advance(650)
    } else this.show()
  },
  // 空きを右下へ戻したところの札。向きが同じかどうかは、何手動かしても変わらない
  tell() {
    this.initial = Model.cards(3, board.a)
    const same = this.initial.loops === this.initial.hole
    $('extra').innerHTML =
      '<div class="first"><span>' +
      Copy.repair5 +
      '</span>' +
      [this.initial.loops, this.initial.hole]
        .map((v) => '<i class="' + (v ? 'front' : 'back') + '">' + (v ? Copy.repair6 : Copy.repair7) + '</i>')
        .join('') +
      '<span>' +
      (same ? Copy.repairSame : Copy.repairDiffer) +
      '</span></div>'
  },
  choose(x) {
    this.x = x
    this.last = null
    this.trips = Model.repair(board.a, x)
    this.tape = new Tape(board.a, this.trips.flatMap(phases))
    this.before = this.left()
    // この往復で六枚が帰り終えるなら、6 と 8 を伏せて、行方を予想に残す
    let end = board.a
    for (const { i, z } of this.tape.moves) end = Model.swap(end, i, z)
    this.final = Model.seats.every((i) => end[i] === i)
    this.runs++
    this.advance()
  },
  left: () => Model.seats.filter((i) => board.a[i] !== i),
  async advance(wait = 0) {
    const t = halt(),
      tape = this.tape
    board.ontap = null
    board.allowed = null
    board.offer()
    board.lock(true)
    actions()
    say(
      'message',
      this.x == null
        ? Copy.repair3
        : this.x + 1 + Copy.repair4 + (this.x + 1) + Copy.repair4b + (this.final ? Copy.repairHide : ''),
    )
    if (this.x != null) {
      board.star(trio(this.x))
      if (this.final) board.cover(WORK, true)
    }
    if (wait) await rest(wait)
    // はじめの一枚だけは、取り出す・入れるを、言葉を添えてゆっくり見せる
    const lesson = this.x != null && this.runs === 1 && this.trips.length === 2,
      half = lesson && phases(this.trips[0]).reduce((n, p) => n + p[1].length, 0)
    if (lesson && tape.index < half) {
      say('message', this.x + 1 + Copy.repairOut)
      await rest(700)
    }
    while (!t.stop && tape.next) {
      if (lesson && tape.index === half) {
        say('message', Copy.repairIn + (this.x + 1) + Copy.repairIn2)
        await rest(1300)
        if (t.stop) break
      }
      const { end } = tape.next,
        from = tape.index
      while (!t.stop && tape.index < end) {
        const { i } = tape.moves[tape.index++],
          k = tape.index - from
        const done = board.step(i, Math.max(this.runs > 1 ? 85 : 130, 230 - k * 22))
        this.trail()
        await done
      }
      if (!t.stop && tape.next) await rest(this.runs > 1 ? 60 : 160)
    }
    if (!t.stop) {
      this.tape = null
      board.thread = null
      board.draw()
      this.show()
    }
  },
  trail() {
    if (this.x == null) return
    let k = this.tape.index
    for (const trip of this.trips) {
      const n = trip.out.length * 2 + trip.turn.length
      if (k <= n) {
        board.thread = wind(this, threadAt(trip, k))
        return
      }
      k -= n
    }
  },
  show() {
    if (this.revealed) return
    if (this.tape && !this.tape.next) this.tape = null
    if (this.tape) {
      // 途中で場面を離れた時は、続きから
      this.advance(300)
      return
    }
    if (!this.initial) this.tell()
    const left = this.left()
    board.star()
    if (!left.length) {
      board.offer()
      board.cover(WORK, true)
      board.lock(true)
      say('message', Copy.repair11)
      actions(
        ...[true, false].map((g) =>
          button(g ? Copy.repair12 : Copy.repair13, () => this.guess(g), { main: true }),
        ),
      )
      return
    }
    board.allowed = left
    board.ontap = (i) => this.choose(i)
    board.lock(false)
    board.offer(left, Copy.repairSeat)
    // 作業の途中で、思いがけず席に着いた駒
    const also = this.x == null ? [] : this.before.filter((i) => i !== this.x && !left.includes(i))
    say(
      'message',
      this.x == null
        ? Copy.repair14
        : left.length === 1
          ? Copy.repairLast
          : this.x +
            1 +
            Copy.repair15a +
            (also.length ? also.map((i) => i + 1).join('・') + Copy.repairAlso : '') +
            Copy.repair15,
    )
    actions(this.x != null && button(Copy.circle7, () => this.enter()))
  },
  // 伏せた二枚を、一枚ずつめくる
  async unveil() {
    for (const v of WORK) {
      const leaf = board.tiles[v].querySelector('.leaf')
      if (quiet) {
        board.cover([v], false)
        continue
      }
      await leaf.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], {
        duration: 230,
        easing: 'ease-in',
      }).finished
      board.cover([v], false)
      await leaf.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], {
        duration: 260,
        easing: 'ease-out',
      }).finished
    }
  },
  async guess(g) {
    halt()
    const ok = Model.solved(board.a)
    this.revealed = true
    for (const b of $('actions').children) b.disabled = true
    await rest(200)
    await this.unveil()
    if (ok) {
      board.portal = 'front'
      board.door = () => this.leave()
      board.finish()
    } else board.net(WORK, CAST.slice(1))
    this.end(g, ok)
  },
  end(g, ok) {
    ok ? (this.sawTrue = true) : (this.sawFalse = true)
    const both = this.sawTrue && this.sawFalse,
      el = scenes.get('repair').el,
      put = () => {
        say('message', (ok === g ? Copy.judge10 : Copy.repair16) + (ok ? Copy.repair17 : Copy.repair18))
        actions(
          button(Copy.repair19, () => this.leave(), { main: both }),
          button(ok ? Copy.repair20 : Copy.repairOther, () => this.another(ok), { main: !both }),
        )
      }
    if (el.isConnected) put()
    else this.pending = put
  },
  another(ok) {
    let a
    // 二つ目からは、離れた駒が三枚だけの盤。同じ作業を長くくり返さない
    do {
      a = Model.goal(9)
      for (let k = 0; k < (ok ? 5 : 4); k++) {
        const p = Math.floor(Math.random() * 8)
        a = Model.swap(a, p, (p + 1 + Math.floor(Math.random() * 7)) % 8)
      }
    } while (Model.seats.filter((i) => a[i] !== i).length !== 3)
    this.enter(a)
  },
  leave() {
    lastDeep = 'circle'
    cross(false, null, 'play', () => {
      play.homecoming()
    })
  },
}
