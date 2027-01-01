'use strict'
// 紐をほどいて、輪のつなぎ替えだけを見る図。
// 駒 v の紐は、v の席にいる駒 a[v] へ向かう。二枚を入れかえると、行き先が変わるのは二本だけ。
const KNOT = [2, 6, 4, 8, 7, 0, 3, 5, 1] // 五枚の輪と、空きを含む四つの輪
const KNOT_N = 32
class Knot {
  constructor(el, { onpair, onpick }) {
    this.el = el
    this.onpair = onpair
    this.onpick = onpick
    el.innerHTML = '<svg viewBox="-2 -2 304 304" aria-hidden="true"></svg><div class="beads"></div>'
    this.svg = el.firstChild
    this.hue = {}
    this.picked = -1
    this.busy = false
    el.lastChild.append(
      ...KNOT.map((_, v) => {
        const b = document.createElement('button')
        b.type = 'button'
        b.setAttribute('aria-label', v === 8 ? Copy.board1 : v + 1 + Copy.board2)
        b.onclick = () => this.tap(v)
        return b
      }),
    )
  }
  get count() {
    return Model.loops(this.a).length
  }
  loopOf(v) {
    return Model.loops(this.a).findIndex((c) => c.includes(v))
  }
  // 盤の上の、からまった紐
  tangled(a) {
    const at = (i) => [(i % 3) * S + 50, Math.floor(i / 3) * S + 50],
      bead = a.map((_, v) => at(a.indexOf(v)))
    return { bead, edge: a.map((_, v) => resample(cord(at(v), bead[v]).reverse())) }
  }
  // ほどいた輪。前の場所からなるべく動かないように、置き場所と向きを選ぶ
  untied(a, from) {
    const loops = Model.loops(a),
      n = loops.length,
      size = loops.map((c) => c.length)
    let spots, radius
    if (n === 1) {
      spots = [[150, 150]]
      radius = [106]
    } else if (n === 2) {
      radius = size.map((s) => (s === 1 ? 24 : 34 + s * 7.5))
      const [p, q] = radius.map((r) => r + 22)
      spots = null
      const pair = [
        [
          [p, p],
          [300 - q, 300 - q],
        ],
        [
          [300 - p, p],
          [q, 300 - q],
        ],
        [
          [300 - p, 300 - p],
          [q, q],
        ],
        [
          [p, 300 - p],
          [300 - q, q],
        ],
      ]
      spots = pair
        .map((c) => [c, loops.reduce((t, l, k) => t + gap(c[k], middle(l.map((v) => from.bead[v]))), 0)])
        .sort((x, y) => x[1] - y[1])[0][0]
    } else {
      const cols = Math.ceil(Math.sqrt(n)),
        rows = Math.ceil(n / cols),
        cell = 300 / cols
      const free = Array.from({ length: n }, (_, k) => {
        const row = Math.floor(k / cols),
          inRow = Math.min(cols, n - row * cols)
        return [
          150 + ((k % cols) - (inRow - 1) / 2) * cell,
          150 + (row - (rows - 1) / 2) * Math.min(cell, 300 / rows),
        ]
      })
      radius = size.map((s) => Math.min(cell / 2 - 18, s === 1 ? 22 : 24 + s * 7))
      spots = loops.map((l) => {
        const m = middle(l.map((v) => from.bead[v]))
        free.sort((x, y) => gap(x, m) - gap(y, m))
        return free.shift()
      })
    }
    const bead = [],
      edge = []
    loops.forEach((l, k) => {
      const [x, y] = spots[k],
        r = radius[k],
        step = (2 * Math.PI) / l.length,
        on = (t) => [x + r * Math.cos(t), y + r * Math.sin(t)]
      let turn = 0,
        best = Infinity
      for (let j = 0; j < 48; j++) {
        const t = (j * Math.PI) / 24,
          d = l.reduce((s, v, i) => s + gap(on(t + i * step), from.bead[v]) ** 2, 0)
        if (d < best) ((best = d), (turn = t))
      }
      l.forEach((v, i) => {
        bead[v] = on(turn + i * step)
        edge[v] = Array.from({ length: KNOT_N + 1 }, (_, q) => on(turn + (i + q / KNOT_N) * step))
      })
    })
    return { bead, edge }
  }
  paint() {
    const used = new Set(),
      hue = {},
      palette = [...RINGS, ...HUES]
    for (const l of Model.loops(this.a).sort((x, y) => y.length - x.length)) {
      const old = l.map((v) => this.hue[v]).filter((c) => c && !used.has(c)),
        c = old[0] || palette.find((q) => !used.has(q))
      used.add(c)
      for (const v of l) hue[v] = c
    }
    this.hue = hue
  }
  set(a) {
    this.a = a
    this.hue = {}
    this.paint()
    this.g = this.tangled(a)
    this.draw()
  }
  // cut: 切れて、つなぎ直される紐。reach はその伸び
  draw(cut = [], reach = 1) {
    const { bead, edge } = this.g
    let s = ''
    edge.forEach((q, v) => {
      const open = cut.includes(v),
        list = open ? q.slice(0, Math.max(2, Math.round(reach * KNOT_N) + 1)) : q,
        d = 'M' + list.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L'),
        end = open && reach < 1 ? list.at(-1) : q.findLast((p) => gap(p, q.at(-1)) > 21) || q.at(-1)
      const hot = open || (this.picked >= 0 && this.a[v] === this.picked)
      s +=
        '<path d="' +
        d +
        '" stroke="' +
        BACK.PAPER +
        '" stroke-width="9"/><path d="' +
        d +
        '" stroke="' +
        (hot ? BACK.INK : this.hue[v]) +
        '" stroke-width="' +
        (hot ? 5.5 : 3.5) +
        '"/><circle cx="' +
        end[0].toFixed(1) +
        '" cy="' +
        end[1].toFixed(1) +
        '" r="' +
        (hot ? 6 : 3.8) +
        '" fill="' +
        (hot ? BACK.INK : BACK.PAPER) +
        '" stroke="' +
        (hot ? BACK.INK : this.hue[v]) +
        '" stroke-width="2"/>'
    })
    bead.forEach(([x, y], v) => {
      const on = v === this.picked || this.pair?.includes(v)
      s +=
        '<g transform="translate(' +
        x.toFixed(1) +
        ' ' +
        y.toFixed(1) +
        ')">' +
        (on ? '<circle r="21" fill="none" stroke="' + BACK.mark + '" stroke-width="3.5"/>' : '') +
        (v === 8
          ? '<circle r="15" fill="' + BACK.PAPER + '"/><circle r="7" fill="' + BACK.blank + '"/>'
          : '<circle r="15" fill="' +
            BACK.INK +
            '"/><text y="5.8" font-size="17" fill="' +
            BACK.PAPER +
            '">' +
            (v + 1) +
            '</text>') +
        '</g>'
      const b = this.el.lastChild.children[v]
      b.style.left = ((x + 2) / 304) * 100 + '%'
      b.style.top = ((y + 2) / 304) * 100 + '%'
    })
    this.svg.innerHTML = s
  }
  async move(to, ms, cut = [], reach = 1) {
    const from = this.g
    await run(ms, (u) => {
      const k = ease(u),
        between = (p, q) => p.map((c, i) => [mix(c[0], q[i][0], k), mix(c[1], q[i][1], k)])
      this.g =
        u < 1
          ? { bead: between(from.bead, to.bead), edge: from.edge.map((e, v) => between(e, to.edge[v])) }
          : to
      this.draw(cut, reach)
    })
  }
  async untie() {
    this.busy = true
    await this.move(this.untied(this.a, this.g), 1300)
    this.busy = false
  }
  async tap(v) {
    if (this.busy) return
    if (this.picked < 0 || this.picked === v) {
      this.picked = this.picked === v ? -1 : v
      this.draw()
      this.onpick?.()
      return
    }
    const u = this.picked,
      before = this.count,
      cut = [this.a.indexOf(v), this.a.indexOf(u)]
    this.busy = true
    this.picked = -1
    this.pair = [u, v]
    this.onpair?.('cut')
    // 二本の端がはずれ、行き先を取りかえて、つながる
    await run(520, (t) => this.draw(cut, mix(1, 0.5, ease(t))))
    await run(260, () => {})
    this.a = Model.swap(this.a, ...cut)
    await this.move(this.untied(this.a, this.g), 1000, cut, 0.5)
    await run(480, (t) => this.draw(cut, mix(0.5, 1, ease(t))))
    this.paint()
    this.pair = null
    this.draw()
    this.busy = false
    this.onpair?.(this.count < before ? 'join' : 'split')
  }
}
const gap = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1])
const middle = (l) => [0, 1].map((k) => l.reduce((t, p) => t + p[k], 0) / l.length)
const resample = (q) =>
  Array.from({ length: KNOT_N + 1 }, (_, k) => q[Math.round((k / KNOT_N) * (q.length - 1))])
function run(ms, step) {
  return new Promise((done) => {
    const t0 = performance.now(),
      tick = (now) => {
        const u = quiet ? 1 : Math.max(0, Math.min(1, (now - t0) / ms))
        step(u)
        u < 1 ? requestAnimationFrame(tick) : done()
      }
    requestAnimationFrame(tick)
  })
}
