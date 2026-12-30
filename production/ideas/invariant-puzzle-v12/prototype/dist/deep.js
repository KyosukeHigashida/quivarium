'use strict'
// Each lesson has its own board and state. A tape contains only legal slides.
function prepare(a) {
  board.strings = false
  board.lift = false
  board.ontap = null
  board.allowed = null
  board.set(3, 3, a, { look: 'plain' })
  board.lock(false)
  $('extra').replaceChildren()
  help('', '')
}
function mark(seats) {
  board.tops.forEach((el, v) => el.classList.toggle('marked', seats.includes(board.a.indexOf(v))))
}
const circle = {
  enter() {
    prepare(Model.goal(9))
    this.path = []
    this.turns = 0
    say('title', Copy.circle1)
    say('lead', Copy.circle2)
    this.show()
  },
  moved({ i }) {
    if (!this.path.length) this.path = Model.trip(4, i === 5).turn
    this.path.shift()
    if (!this.path.length) this.turns++
    this.show()
  },
  show() {
    board.allowed = this.path.length ? [this.path[0]] : [5, 7]
    board.hinted = this.path[0] ?? -1
    board.refresh()
    board.draw()
    mark(board.allowed)
    say('message', this.path.length ? Copy.circle3 : this.turns ? Copy.circle4 : Copy.circle5)
    actions(
      !this.path.length && this.turns && button(Copy.circle6, () => open('carry'), { main: true }),
      button(Copy.circle7, () => this.enter()),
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
function seek(tape, to) {
  tape.seek(to, (i) => {
    if (!board.slide(i, 100)) throw Error('invalid route')
  })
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
    mark(board.allowed)
    actions(button(Copy.carry4, () => open('circle')))
  },
  choose(i) {
    this.x = i
    this.tape = new Tape(board.a, phases(Model.trip(i)))
    board.ontap = null
    board.allowed = null
    board.lock(true)
    const range = document.createElement('input')
    range.type = 'range'
    range.min = 0
    range.max = this.tape.moves.length
    range.value = 0
    range.setAttribute('aria-label', Copy.carry5)
    range.oninput = () => {
      halt()
      board.cancel()
      seek(this.tape, +range.value)
      this.show()
    }
    $('extra').replaceChildren(range)
    this.range = range
    this.show()
  },
  async advance() {
    const t = halt(),
      tape = this.tape,
      end = tape.next.end
    actions()
    while (tape.index < end && !t.stop) {
      const m = tape.moves[tape.index++]
      this.range.value = tape.index
      await board.step(m.i, 230)
    }
    if (!t.stop) this.show()
  },
  show() {
    if (!this.tape) return
    const { next, index, parts } = this.tape
    mark([this.x, 5, 7].map((v) => board.a.indexOf(v)))
    const n = this.x + 1
    say(
      'message',
      !next
        ? n + Copy.carry6
        : index === parts[0].end
          ? n + Copy.carry7
          : index === parts[1].end
            ? Copy.carry8
            : next.name + Copy.carry9,
    )
    actions(
      next
        ? button(next.name, () => this.advance(), { main: true })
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
    this.initial = Model.cards(3, a)
    this.tape = null
    this.revealed = false
    prepare(a)
    say('title', Copy.repair1)
    say('lead', Copy.repair2)
    const path = Model.home(a)
    if (path.length) this.tape = new Tape(a, [[Copy.repair3, path]])
    this.show()
  },
  choose(x) {
    this.x = x
    const trips = Model.repair(board.a, x)
    this.tape = new Tape(board.a, trips.flatMap(phases))
    this.advance()
  },
  async advance() {
    const t = halt(),
      tape = this.tape
    board.ontap = null
    board.allowed = null
    board.lock(true)
    actions()
    mark([])
    if (this.x != null) board.tops[this.x].classList.add('marked')
    this.mask(Model.seats.filter((i) => board.a[i] !== i).length <= 2)
    while (!t.stop && tape.next) {
      const { name, end } = tape.next
      say('message', name + '　' + (this.x == null ? '' : this.x + 1 + Copy.repair4))
      while (!t.stop && tape.index < end) {
        const { i } = tape.moves[tape.index++]
        await board.step(i, 115)
      }
    }
    if (!t.stop) {
      this.tape = null
      this.show()
    }
  },
  mask(on) {
    for (const v of [5, 7]) board.tops[v].classList.toggle('covered', on)
  },
  show() {
    if (this.revealed) return
    if (this.tape && !this.tape.next) this.tape = null
    const c = this.initial
    $('extra').textContent =
      Copy.repair5 + [c.loops, c.hole].map((v) => (v ? Copy.repair6 : Copy.repair7)).join(Copy.repair8)
    const restart = button(Copy.circle7, () => this.enter())
    if (this.tape) {
      board.lock(true)
      say('message', this.tape.next?.name || Copy.repair9)
      actions(
        button(this.tape.index ? Copy.repair10 : Copy.repair3, () => this.advance(), { main: true }),
        restart,
      )
      return
    }
    const left = Model.seats.filter((i) => board.a[i] !== i)
    mark(left)
    this.mask(!left.length)
    if (!left.length) {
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
    say('message', this.x == null ? Copy.repair14 : this.x + 1 + Copy.repair15)
    actions(restart)
  },
  guess(g) {
    this.revealed = true
    this.mask(false)
    const ok = Model.solved(board.a)
    say('message', (ok === g ? Copy.judge10 : Copy.repair16) + (ok ? Copy.repair17 : Copy.repair18))
    if (ok) board.finish()
    actions(
      button(
        Copy.repair19,
        () => {
          lastDeep = 'circle'
          cross(false)
        },
        { main: true },
      ),
      button(Copy.repair20, () => {
        let a
        do {
          a = Model.mix(3, 3, 18).board
        } while (Model.solved(a))
        if (ok) a = Model.swap(a, a.indexOf(5), a.indexOf(7))
        this.enter(a)
      }),
    )
  },
}
