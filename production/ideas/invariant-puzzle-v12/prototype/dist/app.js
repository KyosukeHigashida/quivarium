'use strict'
const $ = (id) => document.getElementById(id)
const say = (id, s) => {
  if ($(id).textContent !== s) $(id).textContent = s
}
const pick = (a) => a[Math.floor(Math.random() * a.length)]
const TABS = [
  ['swap', Copy.app1],
  ['why', Copy.app2],
  ['judge', Copy.app3],
]
let found = false
try {
  found = localStorage.getItem('invariant-door') === '1'
} catch {}
const template = $('stage').cloneNode(true)
let board
function button(text, fn, { main = false, disabled = false } = {}) {
  const b = document.createElement('button')
  b.type = 'button'
  b.textContent = text
  b.onclick = fn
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
  [2, 2, [3, 5, 6]],
  [3, 2, [4, 8, 13, 18]],
  [3, 3, [4, 7, 11, 16, 22, 28]],
  [4, 4, [12, 26, 45, 80]],
]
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
    const [w, h, steps] = SHAPES[this.shape],
      k = steps[Math.min(this.level[this.shape], steps.length - 1)]
    let a = given,
      path = []
    if (!a)
      for (let t = 0; t < 900; t++) {
        const m = Model.mix(
          w,
          h,
          w * h > 9 ? k : k + 2 * Math.floor(t / 60) + (t % 60 > 20 ? Math.floor(Math.random() * 30) : 0),
        )
        a = m.board
        path = m.path
        if (w * h > 9 ? !Model.solved(a) : Math.abs(Model.distance(w, h, a) - k) <= 1 && !Model.solved(a))
          break
      }
    this.deep = doorRule.qualifies(given)
    this.done = false
    this.art = this.round++ % 6
    board.door = null
    board.set(w, h, a, { art: this.art, trail: path })
    board.lock(false)
    say('message', given ? Copy.play3 : this.wins.length ? Copy.play4 : Copy.play5)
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
          .map(
            ([w, h, k]) => '<svg viewBox="0 0 ' + w * S + ' ' + h * S + '">' + artwork(k, w, h) + '</svg>',
          )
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
    const i = board.n <= 9 ? Model.best(board.w, board.h, board.a) : board.trail.at(-1)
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
      board.door = () => cross(true)
      found = true
      $('gate').hidden = false
      try {
        localStorage.setItem('invariant-door', '1')
      } catch {}
    }
    if (this.deep) {
      doorRule.unlock()
      $('deepGate').hidden = false
      board.door = () => cross(true, null, 'circle')
    }
    board.locked = true
    board.refresh()
    board.finish()
    say('message', this.deep ? Copy.play13 : board.door ? Copy.play14 : Copy.play15)
    this.side()
  },
}

/* ---- 裏・入れかえる: 一回ごとに、そろう・そろわないが入れかわる ---- */
const swapping = {
  enter() {
    halt()
    this.count = 0
    this.record = {}
    this.auto = false
    $('shapes').replaceChildren()
    board.lift = true
    board.strings = false
    board.ontap = null
    board.set(3, 3, Model.goal(9), { art: lastArt })
    board.lock(false)
    say('title', Copy.swapping1)
    say('lead', Copy.swapping2)
    say('message', Copy.swapping3)
    help(Copy.swapping4, Copy.swapping5)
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
    const odd =
      this.record[this.count] === false &&
      board.a[8] === 8 &&
      board.a.filter((v, i) => v !== i).length === 2
    actions(
      button(Copy.swapping9, () => this.solve(), {
        main: !!this.count && !odd,
        disabled: !this.count || Model.solved(board.a) || odd,
      }),
      odd && button(Copy.swapping10, () => this.choose(), { main: true }),
      odd && button(Copy.swapping11, () => open('why')),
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
        board.draw()
        say('message', board.picked < 0 ? Copy.swapping13 : v + 1 + Copy.swapping14)
        return
      }
      const path = Model.remaining(board.a, board.picked, v)
      this.release()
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
    board.draw()
  },
  result() {
    const ok = Model.solved(board.a)
    this.record[this.count] = ok
    if (ok) board.finish()
    const pair = board.a.flatMap((v, i) => (i === v ? [] : [i + 1]))
    say('message', ok ? Copy.swapping16 : pair.join(Copy.swapping17) + Copy.swapping18)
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
    if (this.count && Model.solved(after.a)) this.result()
  },
}

/* ---- なぜ: 二枚の札 ---- */
// names=false のあいだは、札が何を見ているかを伏せておく
function showCards(a, { open = true, names = true, was = '' } = {}) {
  const c = board.state,
    n = c.count
  if (!$('cards').firstChild)
    $('cards').innerHTML = ['loops', 'hole']
      .map((k) => '<div class="card" data-k="' + k + Copy.swapping22)
      .join('')
  for (const el of $('cards').children) {
    const k = el.dataset.k
    el.dataset.side = open ? (c[k] ? 'front' : 'back') : 'shut'
    if (board.busy) continue
    el.lastElementChild.innerHTML = !names
      ? '<b>' + (k === 'loops' ? Copy.swapping23 : Copy.swapping24) + '</b>'
      : k === 'loops'
        ? Copy.swapping25 +
          (open
            ? was + n + Copy.swapping26 + (n % 2 ? Copy.swapping27 : Copy.swapping28)
            : Copy.swapping29) +
          '</span>'
        : Copy.swapping30 +
          (open ? was + (c[k] ? Copy.swapping31 : Copy.swapping32) : Copy.swapping33) +
          '</span>'
  }
}
const why = {
  enter() {
    halt()
    this.seen = {}
    this.inside = false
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
    showCards(board.a, { names: false })
    this.show()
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
      '<ul class="rules">' +
      row('slide', Copy.why5, Copy.why6) +
      row('lift', Copy.why7, Copy.why8) +
      '</ul>'
    const all = this.seen.slide && this.seen.lift
    actions(
      all && !this.inside && button(Copy.why9, () => this.look(), { main: true }),
      all && button(Copy.why10, () => open('judge'), { main: this.inside }),
      button(Copy.why11, () => this.back()),
    )
  },
  look() {
    board.cancel()
    const old = board.svg.cloneNode(true)
    this.inside = true
    board.strings = true
    this.redraw(board.a)
    if (!quiet) {
      old.querySelector('defs').remove()
      old.classList.add('fading')
      board.el.append(old)
      old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 520 }).finished.then(() => old.remove())
    }
    say('title', Copy.why12)
    say('lead', Copy.why13)
    say('message', Copy.why14)
    help(Copy.why15, Copy.why16)
    scrollTo(0, 0)
    this.show()
  },
  redraw(a) {
    board.set(3, 3, a, { look: this.inside ? 'plain' : 'art', art: lastArt })
    board.lock(false)
    showCards(board.a, { names: this.inside })
  },
  back() {
    this.redraw(Model.goal(9))
    say('message', Copy.why17)
  },
  moved({ type, before, after }) {
    const x = before.count,
      y = after.count
    this.seen[type] = (this.seen[type] || 0) + 1
    showCards(board.a, { names: this.inside })
    this.show()
    const c = after,
      same = c.loops === c.hole
    if (this.inside)
      say(
        'message',
        Copy.why18 +
          x +
          Copy.why19 +
          y +
          Copy.why20 +
          (type === 'slide'
            ? Copy.why21 + (c.hole ? Copy.swapping31 : Copy.swapping32) + Copy.why22
            : Copy.why23),
      )
    else if (this.seen.slide && this.seen.lift) say('message', same ? Copy.why24 : Copy.why25)
    else if (type === 'slide') say('message', this.seen.slide < 3 ? Copy.why26 : Copy.why27)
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
    this.found = []
    // 一回めはそろわない盤、二回めはそろう盤。そのあとは、どちらか
    const swaps = this.round < 3 ? this.round : 1 + Math.floor(Math.random() * (this.round > 3 ? 4 : 2)),
      slides =
        this.round === 2 ? 1 : this.round > 1 ? Math.floor(Math.random() * (this.round > 3 ? 14 : 4)) : 0
    let a
    do {
      a = Model.goal(9)
      for (let i = 0; i < swaps; i++) {
        const p = Math.floor(Math.random() * 8),
          q = (p + 1 + Math.floor(Math.random() * 7)) % 8
        a = Model.swap(a, p, q)
      }
      let last = -1
      for (let i = 0; i < slides; i++) {
        const z = Model.hole(a),
          j = pick(Model.neighbours(3, a).filter((x) => x !== last))
        a = Model.swap(a, z, j)
        last = z
      }
    } while (!Model.distance(3, 3, a) || (this.round === 2 && Model.distance(3, 3, a) < 5))
    this.start = a
    board.ontap = (i) => this.count(i)
    board.set(3, 3, a, { look: 'plain' })
    board.lock(false)
    showCards(a, { open: false })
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
      showCards(this.start)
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
    showCards(this.start, {})
    say('message', Copy.judge9)
    actions()
    board.lock(true)
    this.pending = true
    await new Promise((r) => setTimeout(r, 1050))
    if (t.stop) return
    await this.run(t, truth, g)
  },
  async run(t, truth, g) {
    board.busy = true
    $('cards').classList.add('busy')
    await board.play(t)
    if (t.stop) return
    board.busy = false
    this.pending = false
    $('cards').classList.remove('busy')
    showCards(board.a)
    board.lock(true)
    if (truth) board.finish()
    const right = g === truth
    this.streak.push(right)
    this.show()
    say('message', (right ? Copy.judge10 : Copy.judge11) + (truth ? Copy.judge12 : Copy.judge13))
    actions(
      button(
        Copy.play10,
        () => {
          board.ontap = null
          this.deal()
        },
        { main: true },
      ),
      truth &&
        button(Copy.judge14, () => {
          play.shape = 2
          repair.source = this.start
          cross(false, this.start)
        }),
    )
  },
  moved() {
    showCards(board.a)
  },
}
const stages = { play, swap: swapping, why, judge, circle, carry, repair }
const beyond = ['circle', 'carry', 'repair']
let lastDeep = 'circle'
function open(name, given) {
  if (name === tab && !given) return
  halt()
  if (board) board.cancel()
  if (mini.a) {
    mini.epoch = {}
    mini.cancel()
    mini.set(3, 3, Model.goal(9), { look: 'plain' })
    $('turn').disabled = false
  }
  tab = name
  const back = name !== 'play',
    deep = beyond.includes(name)
  if (deep) lastDeep = name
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
  document.documentElement.classList.toggle('ura', back)
  document.body.dataset.tab = name
  board.look = back ? BACK : FRONT
  say('name', back ? Copy.stages1 : Copy.stages2)
  $('story').hidden = !back || deep
  $('cards').hidden = name !== 'why' && name !== 'judge'
  $('key').hidden = name !== 'judge'
  $('gate').hidden = !back && !found
  say('gate', back ? Copy.stages3 : Copy.stages4)
  document.querySelector('nav').hidden = !back || deep
  for (const b of document.querySelector('nav').children)
    b.setAttribute('aria-current', b.dataset.tab === name)
  if (fresh) stages[name].enter(given)
  else if (deep) stages[name].show()
  else if (name === 'judge' && judge.pending) judge.run(job, Model.solvable(3, judge.start), judge.answer)
  else if (name === 'swap' && swapping.auto) {
    swapping.auto = false
    board.lock(false)
    say('message', Copy.stages5)
    swapping.show()
  }
  if (back && board.kind === 'art' && board.art !== lastArt) {
    const done = board.el.classList.contains('done')
    board.set(3, 3, board.a, { art: lastArt, lifts: board.state.lifts })
    if (done) board.finish()
  }
  if (back && !mini.a) small()
  scrollTo(0, 0)
  history.replaceState?.(null, '', '#' + name)
}
// 扉をくぐる。最後の一枚のあったところから、もう一つの世界が広がる
let crossing = false
function cross(inward, given, dest) {
  if (crossing) return
  halt()
  const go = () => open(dest || (inward ? 'swap' : 'play'), given)
  if (quiet) {
    go()
    return
  }
  crossing = true
  document.querySelector('main').inert = true
  const v = $('veil'),
    r = (inward && tab === 'play' ? board.cells.lastElementChild : $('gate')).getBoundingClientRect(),
    at = ' at ' + (r.x + r.width / 2) + 'px ' + (r.y + r.height / 2) + 'px)'
  v.style.transition = 'none'
  v.style.opacity = 1
  v.style.background = inward ? World.backPaper : FRONT.PAPER
  v.style.clipPath = 'circle(0px' + at
  v.hidden = false
  v.getBoundingClientRect()
  v.style.transition = ''
  v.style.clipPath = 'circle(150vmax' + at
  setTimeout(() => {
    go()
    v.style.opacity = 0
  }, 880)
  setTimeout(() => {
    v.hidden = true
    crossing = false
    document.querySelector('main').inert = false
  }, 1300)
}
$('deepGate').onclick = () => cross(true, null, lastDeep)
$('gate').onclick = () => cross(tab === 'play')
for (const [k, name] of TABS) {
  const b = button(name, () => open(k))
  b.dataset.tab = k
  document.querySelector('nav').append(b)
}
addEventListener('keydown', (e) => {
  const k = { ArrowLeft: 1, ArrowRight: -1, ArrowUp: board.w, ArrowDown: -board.w }[e.key]
  if (!k || board.drag || board.locked || board.ontap || !e.target.closest?.('#board')) return
  e.preventDefault()
  const z = Model.hole(board.a),
    i = z + k
  if (i >= 0 && i < board.n) board.slide(i)
})
// 解説の小さな盤
const mini = new Board($('mini'))
mini.look = BACK
function small() {
  mini.set(3, 3, Model.goal(9), { look: 'plain' })
  mini.strings = true
  mini.lock(true)
  mini.draw()
}
$('turn').onclick = async () => {
  const t = mini.epoch
  $('turn').disabled = true
  for (const i of [7, 4, 5, 8]) {
    await mini.step(i, 420)
    if (t !== mini.epoch) return
  }
  $('turn').disabled = false
}
const first = location.hash.slice(1)
open(Object.hasOwn(stages, first) ? first : 'play')
