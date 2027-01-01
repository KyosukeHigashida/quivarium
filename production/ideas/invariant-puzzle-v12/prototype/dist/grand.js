'use strict'
// 大きな盤。端から一回りずつ小さくして、そろえる。
// 絵は、六十四枚に切ってもどの駒にも模様が残るよう、細かく刷る。
// 一つの絵は [左, 上, 右, 下, 形] の列。駒ごとに、かかる形だけを描く。
const GRAND = (() => {
  const { INK, RED, BLUE, PAPER, GOLD, SKY } = FRONT
  const f = (x) => +x.toFixed(1)
  const disc = (x, y, r, fill) => [
    x - r,
    y - r,
    x + r,
    y + r,
    '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r) + '" fill="' + fill + '"/>',
  ]
  const shape = (points, fill) => {
    const x = points.map((p) => p[0]),
      y = points.map((p) => p[1])
    return [
      Math.min(...x),
      Math.min(...y),
      Math.max(...x),
      Math.max(...y),
      '<path d="M' + points.map((p) => f(p[0]) + ' ' + f(p[1])).join('L') + 'Z" fill="' + fill + '"/>',
    ]
  }
  const ground = (X, fill) => [0, 0, X, X, '<rect width="' + X + '" height="' + X + '" fill="' + fill + '"/>']
  // 中心から見た扇形の一切れ
  const slice = (x, y, r, a, b, fill) => {
    const p = (t) => [x + r * Math.cos(t), y + r * Math.sin(t)],
      n = Math.max(2, Math.ceil((b - a) / 0.14))
    return shape([[x, y], ...Array.from({ length: n + 1 }, (_, k) => p(a + ((b - a) * k) / n))], fill)
  }
  return [
    // 青海波に、日が昇る
    (X) => {
      const out = [ground(X, BLUE)],
        r = X / 15
      for (let row = 0; row < 32; row++)
        for (let c = -1; c < 9; c++) {
          const x = (c * 2 + (row % 2)) * r,
            y = (row * r) / 2,
            sun = Math.hypot(x - X * 0.66, y - X * 0.33) < X * 0.245,
            low = y > X * 0.72 + Math.sin((x / X) * 7) * X * 0.06,
            set = sun
              ? [GOLD, RED, GOLD, RED]
              : low
                ? [PAPER, INK, PAPER, BLUE]
                : (row + c * 3) % 7 === 0
                  ? [PAPER, SKY, PAPER, GOLD]
                  : [PAPER, BLUE, SKY, BLUE]
          set.forEach((fill, k) => out.push(disc(x, y, r * (1 - k * 0.24), fill)))
        }
      return out
    },
    // 幾重にも開く花
    (X) => {
      const out = [ground(X, INK)],
        x = X * 0.5,
        y = X * 0.5,
        sets = [
          [RED, GOLD],
          [PAPER, SKY],
          [BLUE, PAPER],
          [GOLD, RED],
          [SKY, BLUE],
          [PAPER, GOLD],
          [RED, PAPER],
        ]
      for (let ring = 0; ring < 7; ring++) {
        const n = ring < 4 ? 24 : ring < 6 ? 16 : 8,
          far = X * (0.74 - ring * 0.1),
          near = X * (0.5 - ring * 0.085)
        for (let k = 0; k < n; k++) {
          const t = ((k + (ring % 2) / 2) * 2 * Math.PI) / n,
            at = (r, a) => [x + r * Math.cos(t + a), y + r * Math.sin(t + a)],
            // 付け根は細く、先は丸い
            wide = (u) =>
              (Math.PI / n) *
              0.96 *
              (u < 0.7
                ? Math.sin((Math.PI / 2) * (u / 0.7))
                : Math.sqrt(Math.max(0, 1 - ((u - 0.7) / 0.3) ** 2))),
            petal = (s) => {
              const side = Array.from({ length: 15 }, (_, k) => 1 - (1 - k / 14) ** 2),
                edge = (sign) =>
                  side.map((u) =>
                    at(
                      mix(mix(far, near, mix(1, s, 0.55)), mix(near, far, mix(1, s, 0.25)), u),
                      sign * s * wide(u),
                    ),
                  )
              return [...edge(-1), ...edge(1).reverse()]
            }
          out.push(shape(petal(1), sets[ring][k % 2]), shape(petal(0.42), k % 2 ? INK : sets[ring][1]))
        }
      }
      out.push(disc(x, y, X * 0.062, INK), disc(x, y, X * 0.044, GOLD), disc(x, y, X * 0.022, RED))
      return out
    },
    // 色の円盤を、四つずつに切って重ねる
    (X) => {
      const out = [ground(X, PAPER)],
        C = [RED, BLUE, GOLD, SKY, INK, PAPER]
      ;[
        [0.1, 0.12, 0.3, 1],
        [0.55, 0.05, 0.24, 4],
        [0.95, 0.24, 0.26, 2],
        [0.06, 0.62, 0.27, 3],
        [0.97, 0.72, 0.27, 0],
        [0.24, 0.98, 0.26, 5],
        [0.68, 0.98, 0.25, 1],
        [0.5, 0.49, 0.36, 2],
      ].forEach(([x, y, r, s], d) => {
        out.push(disc(x * X, y * X, r * X + 10, PAPER))
        const n = d === 7 ? 9 : 6
        for (let k = 0; k < n; k++)
          for (let q = 0; q < 4; q++) {
            const a = (q * Math.PI) / 2 + s * 0.35
            out.push(
              slice(
                x * X,
                y * X,
                r * X * (1 - k / n),
                a,
                a + Math.PI / 2,
                C[(k * (q % 2 ? 1 : 2) + q * 2 + s) % 6],
              ),
            )
          }
      })
      return out
    },
    // 月と、重なる山と、波
    (X) => {
      const out = [ground(X, SKY)],
        x = X * 0.3,
        y = X * 0.27
      for (let k = 13; k > 0; k--)
        out.push(disc(x, y, X * (0.075 + k * 0.052), [PAPER, SKY, GOLD, SKY, BLUE, SKY][k % 6]))
      out.push(disc(x, y, X * 0.095, RED))
      for (let row = 0; row < 4; row++)
        for (let c = 0; c < 6; c++) {
          const w = X * (0.15 + 0.03 * ((c * 5 + row * 3) % 4)),
            m = X * ((c + (row % 2) * 0.5) / 5),
            top = X * (0.43 + row * 0.085 + 0.045 * ((c * 7 + row * 5) % 3)),
            base = X * (0.78 + row * 0.03),
            fill = [BLUE, GOLD, RED, INK][(c + row * 2) % 4],
            on = (u, side) => [m + side * w * u, mix(top, base, u)]
          // 日の当たる面と、影の面。頂には雪
          out.push(
            shape([[m, top], on(1, 1), on(1, -1)], fill),
            shape(
              [[m, top], on(1, 1), on(1, 0.15), on(0.55, -0.2), on(0.3, 0.1)],
              [INK, RED, BLUE, BLUE][(c + row * 2) % 4],
            ),
            shape(
              [[m, top], on(0.3, 1), on(0.22, 0.45), on(0.36, 0.05), on(0.2, -0.35), on(0.32, -1)],
              PAPER,
            ),
          )
        }
      for (let row = 0; row < 9; row++) {
        const y0 = X * (0.77 + row * 0.03),
          wave = (x) => y0 + X * 0.014 * Math.sin((x / X) * 30 + row * 2.1)
        for (let c = 0; c < 8; c++) {
          const q = Array.from({ length: 9 }, (_, k) => X * ((c + k / 8) / 8))
          out.push(
            shape(
              [
                ...q.map((x) => [x, wave(x)]),
                [X * ((c + 1) / 8) + 1, wave(X * ((c + 1) / 8))],
                [X * ((c + 1) / 8) + 1, X],
                [X * (c / 8), X],
              ],
              [INK, PAPER, BLUE, SKY, BLUE, PAPER, RED, PAPER, INK][row],
            ),
          )
        }
      }
      return out
    },
    // 四半円の色紙を、向きを変えながら並べたキルト
    (X) => {
      const out = [],
        n = 6,
        s = X / n,
        sets = [
          [SKY, BLUE, PAPER, BLUE, GOLD],
          [PAPER, RED, GOLD, RED, INK],
          [BLUE, PAPER, SKY, INK, PAPER],
          [GOLD, INK, PAPER, RED, PAPER],
          [INK, GOLD, INK, SKY, RED],
        ],
        turns = ['012301', '230123', '103210', '321032', '012301', '230123'],
        tones = ['031420', '214302', '402131', '130243', '243014', '310421']
      for (let row = 0; row < n; row++)
        for (let c = 0; c < n; c++) {
          const turn = +turns[row][c],
            [bed, ...rings] = sets[tones[row][c]],
            x = c * s,
            y = row * s,
            cx = x + (turn === 1 || turn === 2 ? s : 0),
            cy = y + (turn > 1 ? s : 0),
            a = (turn * Math.PI) / 2
          out.push(
            shape(
              [
                [x, y],
                [x + s + 1, y],
                [x + s + 1, y + s + 1],
                [x, y + s + 1],
              ],
              bed,
            ),
          )
          rings.forEach((fill, k) =>
            out.push(slice(cx, cy, s * (0.94 - k * 0.235), a, a + Math.PI / 2, fill)),
          )
        }
      return out
    },
  ]
})()
// 絵の、この四角にかかる形だけ
const printed = {}
function grandArt(kind, w, x = 0, y = 0, size = w * S) {
  const list = (printed[kind + 'x' + w] ??= GRAND[kind % GRAND.length](w * S))
  return list
    .filter(([l, t, r, b]) => r > x && l < x + size && b > y && t < y + size)
    .map((s) => s[4])
    .join('')
}

const GRAND_SIZES = [4, 5, 6, 7, 8]
const KEEP = 'invariant-grand'
const grand = {
  size: 4,
  games: {}, // 大きさごとの、途中の盤 { a, art, moves, helped }
  best: {}, // 自分の手でそろえた記録 { moves, art }
  round: 0,
  enter() {
    halt()
    this.recall()
    board.lift = false
    board.strings = false
    board.ontap = null
    say('title', Copy.grandTitle)
    say('lead', Copy.grandLead)
    help(Copy.grandAsk, Copy.grandAnswer)
    this.deal()
  },
  recall() {
    try {
      const k = JSON.parse(localStorage.getItem(KEEP)) || {}
      for (const w of GRAND_SIZES) {
        const g = k.games?.[w],
          b = k.best?.[w]
        if (
          Array.isArray(g?.a) &&
          [...g.a].sort((p, q) => p - q).join() === Model.goal(w * w).join() &&
          Model.solvable(w, g.a) &&
          !Model.solved(g.a)
        )
          this.games[w] = { a: g.a, art: g.art | 0, moves: g.moves | 0, helped: !!g.helped }
        if (b) this.best[w] = { moves: b.moves | 0, art: b.art | 0 }
      }
      if (GRAND_SIZES.includes(k.size)) this.size = k.size
      this.round = k.round | 0
    } catch {}
  },
  keep() {
    try {
      const { size, games, best, round } = this
      localStorage.setItem(KEEP, JSON.stringify({ size, games, best, round }))
    } catch {}
  },
  // 途中の盤があれば、そこから。fresh なら新しい盤
  deal(fresh = false) {
    halt()
    const w = this.size
    this.running = this.done = false
    if (fresh || !this.games[w])
      this.games[w] = { a: Model.random(w, w), art: this.round++ % GRAND.length, moves: 0, helped: false }
    const g = (this.game = this.games[w])
    board.set(w, w, g.a, { art: g.art, look: 'grand' })
    board.lock(false)
    this.rings = Model.rings(w, g.a)
    board.fuse(this.rings)
    say('message', g.moves ? Copy.grandResume : Copy.grandStart)
    this.keep()
    this.shapes()
    this.show()
  },
  shapes() {
    $('shapes').replaceChildren(
      ...GRAND_SIZES.map((w) => {
        const b = button('', () => {
            if (w === this.size && !this.done) return
            this.size = w
            this.deal()
          }),
          won = this.best[w]
        b.innerHTML =
          (won
            ? '<svg viewBox="0 0 ' +
              w * S +
              ' ' +
              w * S +
              '" aria-hidden="true">' +
              grandArt(won.art, w) +
              '</svg>'
            : '<i></i>') +
          '<span>' +
          w +
          ' × ' +
          w +
          '</span>'
        b.setAttribute('aria-pressed', w === this.size)
        if (won) b.setAttribute('aria-label', w + ' × ' + w + Copy.grandWon + won.moves + Copy.grandMoves)
        return b
      }),
    )
  },
  show() {
    const w = this.size
    $('extra').innerHTML =
      '<div class="goal"><svg viewBox="0 0 ' +
      w * S +
      ' ' +
      w * S +
      Copy.play6 +
      grandArt(this.game.art, w) +
      Copy.play7 +
      '</div>'
    if (this.running) {
      const fast = button(Copy.grandFast, () => {
        this.fast = !this.fast
        fast.setAttribute('aria-pressed', this.fast)
      })
      fast.setAttribute('aria-pressed', !!this.fast)
      actions(
        button(Copy.grandStop, () => this.stop()),
        fast,
      )
    } else if (this.done) actions(button(Copy.play10, () => this.deal(true), { main: true }))
    else
      actions(
        button(this.game.helped ? Copy.handRest : Copy.grandAuto, () => this.auto(), {
          main: !this.game.moves,
        }),
        button(Copy.play11, () => this.hint()),
        button(Copy.play12, () => this.deal(true)),
      )
  },
  hint() {
    board.hinted = Model.peel(this.size, board.a).path[0]
    board.star({ [board.a[board.hinted]]: CARRY[0] })
    board.draw()
  },
  // ほかの場面から戻ってきた時
  resume() {
    if (this.running) this.stop()
  },
  stop() {
    halt()
    this.running = false
    board.carry = null
    board.star()
    board.lock(false)
    board.wake()
    board.fuse(this.rings)
    say('message', Copy.grandStopped)
    this.keep()
    this.show()
  },
  // 端がそろうたびに、枠が一回り縮む
  ring() {
    const k = Model.rings(this.size, board.a),
      grew = k > this.rings
    if (k === this.rings) return false
    this.rings = k
    board.fuse(k)
    return grew
  },
  left() {
    const m = this.size - this.rings
    return m === 2 ? Copy.grandTwo : Copy.grandLeft + m + ' × ' + m + Copy.grandLeft2
  },
  async auto() {
    const t = halt(),
      w = this.size,
      pause = (ms) => rest(this.fast ? ms * 0.3 : ms)
    this.running = this.game.helped = true
    board.lock(true)
    board.hinted = -1
    this.show()
    const from = this.rings
    if (from === w - 2) say('message', Copy.grandTwo)
    for (;;) {
      const stage = Model.peel(w, board.a)
      if (!stage) break
      if (this.rings === from && stage.m > 2)
        say(
          'message',
          stage.side === 'left' ? Copy.grandSide : stage.pieces[1] ? Copy.grandPair : Copy.grandTop,
        )
      board.carry = stage.pieces.map((v, k) => [v, CARRY[k]])
      board.star(Object.fromEntries(board.carry))
      board.draw()
      await pause(from === this.rings ? 420 : 160)
      const path = stage.path.slice()
      while (path.length && !t.stop) {
        // 空きがまっすぐ進む間は、駒をまとめて押す
        const z = Model.hole(board.a),
          step = path[0] - z,
          push = [path.shift()]
        while (path.length && path[0] - push.at(-1) === step) push.push(path.shift())
        await board.push(push, (this.fast ? 46 : 215 - w * 12) + push.length * (this.fast ? 6 : 22))
      }
      if (t.stop) return
      if (this.grew) {
        this.grew = false
        board.carry = null
        board.star()
        if (!Model.solved(board.a)) {
          say('message', this.left())
          await pause(1150)
        }
      }
      if (t.stop) return
      this.keep()
    }
    this.running = false
    this.finish()
  },
  moved({ after }) {
    const g = this.game
    g.a = after.a
    g.moves++
    if (!this.running) board.star()
    const grew = this.ring()
    if (this.running) {
      this.grew ||= grew
      return
    }
    if (Model.solved(after.a)) return this.finish()
    if (grew) say('message', this.left())
    else if (g.moves === 1) this.show()
    this.keep()
  },
  finish() {
    const w = this.size,
      { moves, art, helped } = this.game,
      old = this.best[w]
    this.done = true
    board.carry = null
    board.star()
    board.draw()
    board.lock(true)
    board.fuse(w)
    board.finish()
    delete this.games[w]
    if (!helped && (!old || moves < old.moves)) this.best[w] = { moves, art }
    this.keep()
    say(
      'message',
      helped
        ? Copy.grandShown
        : Copy.play15 + '　' + moves + Copy.grandMoves + (old && moves < old.moves ? Copy.grandBetter : ''),
    )
    this.shapes()
    this.show()
    if (!helped) play.collect($('shapes').children[GRAND_SIZES.indexOf(w)].querySelector('svg'))
  },
}
