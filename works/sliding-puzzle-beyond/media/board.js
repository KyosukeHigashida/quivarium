'use strict'
// 盤の絵と手ざわり。駒はすべらせるか、(許されていれば)つまんで別の駒に重ねる。
const S = 100
const ease = (x) => {
    x = Math.max(0, Math.min(1, x))
    return x * x * (3 - 2 * x)
  },
  mix = (a, b, u) => a + (b - a) * u
// 続けて動く時に、止まりきらずに流れる緩急
const glide = (x) => mix(x, ease(x), 0.55)
const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches
function artwork(kind, w, h, look = FRONT) {
  const { INK, RED, BLUE, PAPER, GOLD, SKY } = look
  const X = w * S,
    Y = h * S,
    R = Math.hypot(X, Y)
  let g = ''
  if (kind === 0) {
    const c = [PAPER, BLUE, PAPER, RED, GOLD, PAPER, INK, PAPER, BLUE, SKY],
      n = 11
    g = '<rect width="' + X + '" height="' + Y + '" fill="' + SKY + '"/>'
    for (let i = n; i > 0; i--)
      g +=
        '<circle cx="' +
        X * 0.6 +
        '" cy="' +
        Y * 0.42 +
        '" r="' +
        (R * 0.72 * i) / n +
        '" fill="' +
        c[i % c.length] +
        '"/>'
  } else if (kind === 1) {
    g =
      '<rect width="' +
      X +
      '" height="' +
      Y +
      '" fill="' +
      PAPER +
      '"/><circle cx="' +
      X * 0.7 +
      '" cy="' +
      Y * 0.27 +
      '" r="' +
      Y * 0.17 +
      '" fill="' +
      RED +
      '"/>'
    const c = [SKY, BLUE, GOLD, INK]
    c.forEach((f, i) => {
      let d = 'M0 ' + Y
      for (let x = 0; x <= X; x += 4)
        d += 'L' + x + ' ' + (Y * (0.42 + 0.15 * i) + Y * 0.075 * Math.sin((x / X) * 7 + i * 1.9))
      g += '<path d="' + d + 'L' + X + ' ' + Y + 'Z" fill="' + f + '"/>'
    })
  } else if (kind === 2) {
    g = '<rect width="' + X + '" height="' + Y + '" fill="' + INK + '"/>'
    for (let i = 0; i < 12; i++)
      g +=
        '<ellipse cx="' +
        X / 2 +
        '" cy="' +
        (Y / 2 - Math.min(X, Y) * 0.27) +
        '" rx="' +
        Math.min(X, Y) * 0.085 +
        '" ry="' +
        Math.min(X, Y) * 0.215 +
        '" fill="' +
        [GOLD, RED, PAPER][i % 3] +
        '" transform="rotate(' +
        i * 30 +
        ' ' +
        X / 2 +
        ' ' +
        Y / 2 +
        ')"/>'
    g +=
      '<circle cx="' + X / 2 + '" cy="' + Y / 2 + '" r="' + Math.min(X, Y) * 0.09 + '" fill="' + SKY + '"/>'
  } else if (kind === 3) {
    g =
      '<rect width="' +
      X +
      '" height="' +
      Y +
      '" fill="' +
      SKY +
      '"/><circle cx="' +
      X * 0.27 +
      '" cy="' +
      Y * 0.26 +
      '" r="' +
      Y * 0.13 +
      '" fill="' +
      PAPER +
      '"/>'
    ;[
      [0.1, 0.86, 0.5, GOLD],
      [0.52, 0.98, 0.33, RED],
      [0.0, 0.45, 0.62, BLUE],
      [0.4, 0.8, 0.66, INK],
    ].forEach(([a, b, t, c]) => {
      const m = (a + b) / 2
      g +=
        '<path d="M' +
        X * a +
        ' ' +
        Y +
        'L' +
        X * m +
        ' ' +
        Y * t +
        'L' +
        X * b +
        ' ' +
        Y +
        'Z" fill="' +
        c +
        '"/><path d="M' +
        X * mix(a, m, 0.72) +
        ' ' +
        Y * mix(1, t, 0.72) +
        'L' +
        X * m +
        ' ' +
        Y * t +
        'L' +
        X * mix(b, m, 0.72) +
        ' ' +
        Y * mix(1, t, 0.72) +
        'L' +
        X * m +
        ' ' +
        Y * mix(1, t, 0.62) +
        'Z" fill="' +
        PAPER +
        '"/>'
    })
  } else if (kind === 4) {
    g = '<rect width="' + X + '" height="' + Y + '" fill="' + BLUE + '"/>'
    const c = [GOLD, PAPER, RED, INK, SKY, PAPER, GOLD],
      n = 16
    for (let k = 0; k < n; k++) {
      let d = 'M' + X * 0.44 + ' ' + Y * 0.56
      for (let i = 0; i <= 18; i++) {
        const t = i / 18,
          w0 = (k * 2 * Math.PI) / n + t * 2.3
        d += 'L' + (X * 0.44 + R * 0.9 * t * Math.cos(w0)) + ' ' + (Y * 0.56 + R * 0.9 * t * Math.sin(w0))
      }
      for (let i = 18; i >= 0; i--) {
        const t = i / 18,
          w0 = ((k + 0.62) * 2 * Math.PI) / n + t * 2.3
        d += 'L' + (X * 0.44 + R * 0.9 * t * Math.cos(w0)) + ' ' + (Y * 0.56 + R * 0.9 * t * Math.sin(w0))
      }
      g += '<path d="' + d + 'Z" fill="' + c[k % c.length] + '"/>'
    }
    g += '<circle cx="' + X * 0.44 + '" cy="' + Y * 0.56 + '" r="' + Y * 0.09 + '" fill="' + INK + '"/>'
  } else {
    g = '<rect width="' + X + '" height="' + Y + '" fill="' + GOLD + '"/>'
    for (let i = 0; i < 9; i++) {
      const y = (Y * (i + 0.5)) / 8
      let d = 'M-20 ' + y
      for (let x = 0; x <= X + 20; x += 5)
        d += 'L' + x + ' ' + (y + Y * 0.055 * Math.sin((x / X) * 9 + i * 0.8) * (1 + Math.cos((x / X) * 3)))
      g +=
        '<path d="' +
        d +
        '" fill="none" stroke="' +
        [PAPER, BLUE, RED][i % 3] +
        '" stroke-width="' +
        Y * 0.052 +
        '"/>'
    }
  }
  return g
}
// 席から駒までの紐。重なっていれば小さな輪、離れれば弓なり。
function cord(home, end) {
  const dx = end[0] - home[0],
    dy = end[1] - home[1],
    d = Math.hypot(dx, dy)
  const h = d < 95 ? mix(50, 17, ease(d / 95)) : mix(17, 30, ease((d - 95) / 190)),
    r = h / 2 + (d * d) / (8 * h),
    phi = 2 * Math.atan2(2 * h, d)
  let angle = Math.PI
  if (d > 0.01) {
    const to = Math.atan2(dy, dx)
    angle = Math.PI + Math.atan2(Math.sin(to - Math.PI), Math.cos(to - Math.PI)) * ease(d / 42)
  }
  const c = Math.cos(angle),
    s = Math.sin(angle),
    n = 40,
    q = []
  for (let k = 0; k <= n; k++) {
    const f = ((2 * k) / n - 1) * phi,
      x = d / 2 + r * Math.sin(f),
      y = h - r + r * Math.cos(f)
    q.push([home[0] + x * c - y * s, home[1] + x * s + y * c])
  }
  // 紐の向きをならした分だけ、終点を駒へ寄せる
  const ex = end[0] - q[n][0],
    ey = end[1] - q[n][1]
  return q.map(([x, y], k) => [x + (ex * k) / n, y + (ey * k) / n])
}
// 絵の帯と同じ、切り紙のような矢印。細い尾から太くなり、平らな矢じりで終わる
function ribbon(a, m, b, f = 1, start = 15 * f) {
  const at = (t) => [0, 1].map((k) => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * m[k] + t * t * b[k]),
    long = Math.hypot(b[0] - a[0], b[1] - a[1]),
    from = start / long,
    to = 1 - (10 * f) / long,
    neck = to - (21 * f) / long,
    left = [],
    right = []
  const side = (t, w) => {
    const p = at(t),
      q = at(t + 0.01),
      l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      n = [(-(q[1] - p[1]) / l) * w, ((q[0] - p[0]) / l) * w]
    left.push([p[0] + n[0], p[1] + n[1]])
    right.unshift([p[0] - n[0], p[1] - n[1]])
  }
  for (let k = 0; k <= 16; k++) side(mix(from, neck, k / 16), f * mix(1.2, 5.4, k / 16))
  side(neck, 12.5 * f)
  return 'M' + [...left, at(to), ...right].map((p) => p.map((x) => x.toFixed(1)).join(' ')).join('L') + 'Z'
}
// 自分の席にいる駒の紐は、駒をとりまく輪。離れるにつれて、弓なりの紐へほどける
function strand(home, end) {
  const q = cord(home, end),
    k = ease(gap(home, end) / 42)
  if (k === 1) return q
  return q.map((p, i) => {
    const t = Math.PI / 2 - (2 * Math.PI * i) / (q.length - 1)
    return [mix(home[0] + 29 * Math.cos(t), p[0], k), mix(home[1] + 29 * Math.sin(t), p[1], k)]
  })
}
const line = (q) => 'M' + q.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L')
// 絵の同心円と同じ、平らな色の帯。まん中に細い溝が一本通る
const band = (q, color, width) => {
  const d = line(q)
  return [
    [BACK.PAPER, width + 5],
    [color, width],
    [BACK.PAPER, width > 5 ? 1.3 : 0],
  ]
    .filter((x) => x[1])
    .map(([c, w]) => '<path d="' + d + '" stroke="' + c + '" stroke-width="' + w + '"/>')
    .join('')
}
// 紐の、席の側の端
const knob = (p, r = 4.6) =>
  '<circle cx="' +
  p[0].toFixed(1) +
  '" cy="' +
  p[1].toFixed(1) +
  '" r="' +
  r +
  '" fill="' +
  BACK.INK +
  '" stroke="' +
  BACK.PAPER +
  '" stroke-width="2.4"/>'
// 輪の内側を、輪と同じ形の同心の色面で満たす。盤の絵の、円や波と同じ描き方
function nest(q, color, bloom = 1) {
  const c = [0, 1].map((k) => q.reduce((t, p) => t + p[k], 0) / q.length)
  return (
    '<g class="nest" opacity="' +
    bloom.toFixed(2) +
    '">' +
    [
      [1, color, 0.2],
      [0.76, color, 0.42],
      [0.54, BACK.PAPER, 1],
      [0.36, color, 0.9],
      [0.16, BACK.PAPER, 1],
    ]
      .map(
        ([r, fill, o]) =>
          '<path d="' +
          line(q.map((p) => p.map((x, k) => mix(c[k], x, r * mix(0.6, 1, bloom))))) +
          'Z" style="fill:' +
          fill +
          '" fill-opacity="' +
          o +
          '"/>',
      )
      .join('') +
    '</g>'
  )
}
// 角を中心にした四半円から、右と下へ流れる色の帯
function ripple(w) {
  const f = w / 8,
    far = w * S + 2 * S
  let out = RIPPLE.reduce((t, [, wide]) => t + wide, 0),
    s = ''
  for (const [color, wide] of RIPPLE) {
    const r = (out - wide / 2) * f
    s +=
      '<path d="M' +
      -r +
      ' ' +
      far +
      'V0A' +
      r +
      ' ' +
      r +
      ' 0 0 1 0 ' +
      -r +
      'H' +
      far +
      '" fill="none" stroke="' +
      color +
      '" stroke-width="' +
      (wide * f + 0.6) +
      '"/>'
    out -= wide
  }
  return s
}
const gap = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1])
// 輪ごとに色を決める。つなぎ替わっても、大きい輪から順に、前の色をなるべく受けつぐ
function dye(a, old = {}) {
  const used = new Set(),
    hue = {},
    palette = [...RINGS, ...HUES]
  for (const l of Model.loops(a).sort((x, y) => y.length - x.length)) {
    const c = l.map((v) => old[v]).find((c) => c && !used.has(c)) || palette.find((q) => !used.has(q))
    used.add(c)
    for (const v of l) hue[v] = c
  }
  return hue
}
// 扉の向こうに見えるもの。裏は輪、裏の裏は三枚の巡り、表は紙の白。
function portal(kind) {
  const ring = (look, colors) =>
    '<rect x="1.5" y="1.5" width="97" height="97" rx="3" fill="' +
    look +
    '"/>' +
    [40, 30, 21, 13, 6]
      .map(
        (q, k) =>
          '<circle class="ring" style="animation-delay:' +
          -k * 0.5 +
          's" cx="55" cy="50" r="' +
          q +
          '" fill="none" stroke="' +
          colors[k] +
          '" stroke-width="' +
          (1.2 + k * 0.45) +
          '"/>',
      )
      .join('')
  if (kind === 'front') return ring(FRONT.PAPER, [FRONT.SKY, FRONT.INK, FRONT.GOLD, FRONT.RED, FRONT.BLUE])
  const back = ring(BACK.hole, [BACK.SKY, BACK.GOLD, BACK.RED, BACK.BLUE, BACK.mark])
  if (kind !== 'deep') return back
  // 裏の、さらに中に、もう一枚の扉
  return (
    back +
    '<g class="inner"><rect x="37" y="28" width="46" height="50" rx="2" fill="' +
    World.deepPaper +
    '"/>' +
    cycleMark(60, 53, 13) +
    '<g class="innerLeaf"><rect x="37" y="28" width="46" height="50" rx="2" fill="' +
    BACK.BLUE +
    '"/><path d="M37 78V56A24 24 0 0 1 61 78Z" fill="' +
    BACK.RED +
    '"/><circle cx="77" cy="54" r="2" fill="' +
    BACK.hole +
    '"/></g></g>'
  )
}
// 三枚がひとつずつずれる印
function cycleMark(x, y, r) {
  let s = ''
  for (let k = 0; k < 3; k++) {
    const p = (a) => (x + r * Math.cos(a)).toFixed(1) + ' ' + (y + r * Math.sin(a)).toFixed(1),
      a = (k * 2 * Math.PI) / 3 - Math.PI / 2
    s +=
      '<path d="M' +
      p(a + 0.42) +
      'A' +
      r +
      ' ' +
      r +
      ' 0 0 1 ' +
      p(a + 1.68) +
      '" fill="none" stroke="' +
      CAST[k] +
      '" stroke-width="1.6"/><circle cx="' +
      p(a).split(' ')[0] +
      '" cy="' +
      p(a).split(' ')[1] +
      '" r="3.4" fill="' +
      CAST[k] +
      '"/>'
  }
  return s
}
let serial = 0
class Board {
  painted = true
  constructor(el, { onmove = () => {}, ontap = null } = {}) {
    this.el = el
    el.tabIndex = -1
    this.onmove = onmove
    this.ontap = ontap
    this.id = 'b' + serial++
    this.lift = false
    this.locked = false
    this.strings = false
    this.picked = -1
    this.lit = null
    this.door = null
    this.portal = 'back'
    this.look = FRONT
    el.innerHTML = '<svg aria-hidden="true"></svg><div class="cells"></div>'
    this.svg = el.firstChild
    this.cells = el.lastChild
    const c = this.cells
    c.addEventListener('pointerdown', (e) => this.down(e))
    c.addEventListener('pointermove', (e) => this.move(e))
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'])
      c.addEventListener(n, (e) => this.up(e))
    c.addEventListener('click', (e) => {
      const b = e.target.closest('button')
      if (!b) return
      if (e.detail === 0) this.tap(+b.dataset.at)
    })
  }
  // look: 'art' 絵 / 'plain' 無地に丸い番号
  set(w, h, a, { art = 0, look = 'art', lifts = 0, shade = false } = {}) {
    const { INK, PAPER, BLUE, light, dark, hole, tile, edge, blank } = this.look
    this.emphasis = null
    this.thread = null
    this.only = null // 結び終えた紐だけを見せる時の、{駒: 伸びた割合}
    this.call = -1
    this.plan = null
    this.bloom = null
    this.cancel()
    this.art = art
    this.w = w
    this.h = h
    this.state = snapshot(w, a, lifts)
    this.a = this.state.a
    this.n = w * h
    this.kind = look
    this.open = false
    this.picked = -1
    this.hinted = -1
    this.drag = null
    this.lit = null
    const id = this.id,
      deep = look === 'deep',
      big = look === 'grand',
      pic = big ? '' : artwork(art, w, h, deep ? FRONT : this.look),
      // 番号は、駒が小さくなっても読める大きさに
      badge = big ? 1 + (w - 3) * 0.24 : 1
    let cells = '',
      tiles = '',
      tops = ''
    for (let i = 0; i < this.n; i++) {
      const x = (i % w) * S,
        y = Math.floor(i / w) * S,
        checker = look === 'plain' || shade,
        black = checker && Model.shade(w, i, this.n)
      cells +=
        '<rect x="' +
        (x + 1) +
        '" y="' +
        (y + 1) +
        '" width="98" height="98" fill="' +
        (black ? dark : checker ? light : hole) +
        '"/>'
    }
    for (let v = 0; v < this.n; v++) {
      const x = (v % w) * S,
        y = Math.floor(v / w) * S,
        last = v === this.n - 1
      tiles +=
        '<g class="tile" data-v="' +
        v +
        '"' +
        (last ? ' opacity="0"' : '') +
        '>' +
        (last && look !== 'plain' ? '<g class="beyond" opacity="0"></g>' : '') +
        '<g class="swing"><g class="leaf">' +
        (deep
          ? ['engrave', 'colour']
              .map(
                (c) =>
                  '<g class="' +
                  c +
                  '" clip-path="url(#' +
                  id +
                  'c)"><g transform="translate(' +
                  -x +
                  ' ' +
                  -y +
                  ')">' +
                  pic +
                  '</g></g>',
              )
              .join('') +
            (last
              ? ''
              : '<rect class="frame" x="4.5" y="4.5" width="91" height="91"/><g class="badge"><circle cx="17" cy="17" r="12.5"/><text x="17" y="22.2" font-size="15">' +
                (v + 1) +
                '</text></g><g class="cover"><rect x="1.5" y="1.5" width="97" height="97" rx="3"/><path d="M50 22L74 64H26Z"/><text x="50" y="59" font-size="22">？</text></g>')
          : look === 'art' || big
            ? '<g clip-path="url(#' +
              id +
              'c)"><g class="print" transform="translate(' +
              -x +
              ' ' +
              -y +
              ')">' +
              (big ? grandArt(art, w, x, y, S) : pic) +
              '</g></g>' +
              (last
                ? ''
                : '<g class="label" transform="translate(4.5 4.5) scale(' +
                  badge +
                  ') translate(-4.5 -4.5)"><circle cx="17" cy="17" r="12.5" fill="' +
                  (this.look === BACK ? INK : PAPER) +
                  '"/><text x="17" y="22.2" font-size="15" fill="' +
                  (this.look === BACK ? PAPER : INK) +
                  '">' +
                  (v + 1) +
                  '</text></g>')
            : last
              ? ''
              : '<g class="etch" clip-path="url(#' +
                id +
                'p)"><g transform="translate(' +
                -x +
                ' ' +
                -y +
                ')">' +
                pic +
                '</g></g>') +
        '</g></g></g>'
      tops +=
        '<g class="top" data-v="' +
        v +
        '">' +
        '<g class="num">' +
        (look !== 'art' && !big && last
          ? '<circle class="void" cx="50" cy="50" r="6" fill="' + blank + '"/>'
          : look === 'plain'
            ? '<circle class="disc" cx="50" cy="50" r="17" fill="' +
              INK +
              '"/><text x="50" y="56.6" font-size="19" fill="' +
              PAPER +
              '">' +
              (v + 1) +
              '</text>'
            : '') +
        '</g></g>'
    }
    this.svg.setAttribute('viewBox', '-2 -2 ' + (w * S + 4) + ' ' + (h * S + 4))
    this.svg.innerHTML =
      '<defs><clipPath id="' +
      id +
      'c"><rect x="1.5" y="1.5" width="97" height="97" rx="3"/></clipPath><clipPath id="' +
      id +
      'p"><rect x="6.5" y="6.5" width="87" height="87" rx="3"/></clipPath></defs><g class="floor">' +
      cells +
      '</g>' +
      (big
        ? '<defs><clipPath id="' +
          id +
          'e"><path/></clipPath><clipPath id="' +
          id +
          'b"><rect width="' +
          w * S +
          '" height="' +
          w * S +
          '"/></clipPath></defs><g class="fused" clip-path="url(#' +
          id +
          'e)">' +
          grandArt(art, w) +
          '</g>'
        : '') +
      '<g class="tiles">' +
      tiles +
      '</g>' +
      (look === 'plain'
        ? '<g class="seats" fill="' +
          edge +
          '">' +
          this.a
            .slice(0, -1)
            .map(
              (_, i) =>
                '<text x="' +
                (this.at(i)[0] + 81) +
                '" y="' +
                (this.at(i)[1] + 84) +
                '">' +
                (i + 1) +
                '</text>',
            )
            .join('') +
          '</g>'
        : '') +
      (big ? '<g clip-path="url(#' + id + 'b)"><g class="ripple">' + ripple(w) + '</g></g>' : '') +
      '<g class="cords"></g><g class="net"></g><g class="hint"></g><g class="tops">' +
      tops +
      '</g>'
    const q = (s) => [...this.svg.querySelectorAll(s)]
    this.tiles = q('.tile')
    this.tops = q('.top')
    this.cordLayer = q('.cords')[0]
    this.hintLayer = q('.hint')[0]
    this.netLayer = q('.net')[0]
    this.hintShown = ''
    this.carry = null
    this.shown = []
    this.p = this.a.map(() => [0, 0])
    this.rise = this.a.map(() => 0)
    this.home = this.a.map((v, i) => this.a[v] === v)
    this.cast = {}
    this.tween = []
    this.a.forEach((v, i) => {
      this.p[v] = this.at(i)
    })
    this.el.style.setProperty('--w', w)
    this.el.style.setProperty('--h', h)
    this.el.classList.remove('done', 'opened')
    this.cells.innerHTML = ''
    for (let i = 0; i < this.n; i++) {
      const b = document.createElement('button')
      b.type = 'button'
      b.dataset.at = i
      this.cells.append(b)
    }
    if (look === 'plain' && !this.painted) this.paint(false)
    this.refresh()
    this.draw()
  }
  // マスを、右下から順に、明るい色と暗い色に塗り分ける
  paint(on, sweep) {
    this.painted = on
    const { w, h, n } = this
    this.svg.querySelectorAll('.floor rect').forEach((el, i) => {
      el.style.transitionDelay = (sweep ? (w - 1 - (i % w) + h - 1 - Math.floor(i / w)) * 0.22 : 0) + 's'
      el.style.fill = on ? '' : World.backClosed
    })
  }
  cancel() {
    cancelAnimationFrame(this.raf)
    this.raf = 0
    this.drag = null
    this.tween = []
    const resolve = this.landed
    this.landed = null
    resolve?.()
    if (this.a) {
      this.a.forEach((v, i) => (this.p[v] = this.at(i)))
      this.rise.fill(0)
      this.draw()
    }
  }
  at(i) {
    return [(i % this.w) * S, Math.floor(i / this.w) * S]
  }
  refresh() {
    const z = Model.hole(this.a)
    for (const b of this.cells.children) {
      const i = +b.dataset.at,
        can = i !== z && Model.near(this.w, i, z)
      b.classList.toggle('grab', !this.locked && !this.ontap && (can || (this.lift && i !== z)))
      b.setAttribute(
        'aria-label',
        i === z
          ? Copy.board1
          : this.lift
            ? this.a[i] + 1 + Copy.board2
            : this.a[i] + 1 + (this.ontap ? Copy.board3 : can ? Copy.board4 : this.lift ? Copy.board5 : ''),
      )
      const row =
          (this.kind === 'art' || this.kind === 'grand') &&
          !this.lift &&
          i !== z &&
          this.between(i).length > 0,
        door = this.open && i === this.n - 1
      b.classList.toggle('door', door)
      if (door) b.setAttribute('aria-label', Copy.board6)
      if (this.ontap && this.lift)
        b.setAttribute('aria-label', i === z ? Copy.board1 : this.a[i] + 1 + Copy.board2)
      if (this.ontap && this.allowed) b.setAttribute('aria-label', i + 1 + Copy.board7 + (this.a[i] + 1))
      b.disabled =
        (this.allowed && !this.allowed.includes(i)) ||
        (!door &&
          (this.locked || (!this.ontap && !(can || row || (this.lift && (i !== z || this.picked >= 0))))))
    }
  }
  draw() {
    const { INK, PAPER, BLUE, mark, blank } = this.look
    for (let v = 0; v < this.n; v++) {
      const [x, y] = this.p[v],
        up = this.rise[v],
        t =
          'translate(' +
          x +
          ' ' +
          (y - up * 5) +
          ')' +
          (up ? ' translate(50 50) scale(' + (1 + up * 0.08) + ') translate(-50 -50)' : '')
      if (this.shown[v] !== t) {
        this.shown[v] = t
        this.tiles[v].setAttribute('transform', t)
        this.tops[v].setAttribute('transform', t)
        this.tiles[v].classList.toggle('up', up > 0.05)
      }
      if (this.kind === 'deep') this.settle(v)
    }
    let hint = ''
    const h = this.hinted >= 0 && !this.drag ? this.a[this.hinted] : -1
    if (h >= 0) {
      const [x, y] = this.p[h],
        z = this.at(Model.hole(this.a)),
        r = (Math.atan2(z[1] - y, z[0] - x) * 180) / Math.PI,
        deep = this.kind === 'deep',
        f = this.kind === 'grand' ? 0.8 + this.w * 0.1 : 1
      hint =
        this.kind === 'grand'
          ? '<path class="wedge" transform="translate(' +
            (x + 50) +
            ' ' +
            (y + 50) +
            ') rotate(' +
            r +
            ') translate(50 0) scale(' +
            f +
            ')" d="M-10 -19L16 0L-10 19Z" fill="' +
            mark +
            '" stroke="' +
            PAPER +
            '"/>'
          : '<g transform="translate(' +
            (x + 50) +
            ' ' +
            (y + 50) +
            ')"><rect' +
            (deep
              ? ' class="glow" x="-48" y="-48" width="96" height="96" rx="3" fill="' + INK + '"/>'
              : ' x="-47" y="-47" width="94" height="94" rx="3" fill="none" stroke="' +
                mark +
                '" stroke-width="4"/>') +
            '<g transform="rotate(' +
            r +
            ')">' +
            (deep
              ? '<path class="wedge" d="M23 -16L45 0L23 16Z" fill="' + INK + '" stroke="' + PAPER + '"/>'
              : '<circle cx="34" r="13" fill="' +
                mark +
                '"/><path d="M28 0H40M35 -5L40 0L35 5" stroke="' +
                PAPER +
                '" stroke-width="2.4" fill="none"/>') +
            '</g></g>'
    }
    const j = this.drag?.target
    if (this.lift && j >= 0 && j !== this.drag.i) {
      const [x, y] = this.at(j)
      hint =
        '<rect x="' +
        (x + 3) +
        '" y="' +
        (y + 3) +
        '" width="94" height="94" rx="4" stroke="' +
        mark +
        '" fill="none" stroke-width="5"/>'
    }
    // 席へ帰す駒から、その席へ。絵の帯と同じ、切り紙の矢印
    for (const [v, color] of this.carry || []) {
      const a = this.p[v].map((x) => x + 50),
        b = this.at(v).map((x) => x + 50),
        d = gap(a, b)
      if (d < 130) continue
      const f = 0.55 + this.w * 0.14,
        side = a[0] < b[0] || (a[0] === b[0] && a[1] > b[1]) ? 1 : -1,
        m = [
          (a[0] + b[0]) / 2 + ((b[1] - a[1]) / 2) * 0.35 * side,
          (a[1] + b[1]) / 2 - ((b[0] - a[0]) / 2) * 0.35 * side,
        ]
      hint +=
        '<path class="lead" d="' +
        ribbon(a, m, b, f, 46) +
        '" fill="' +
        color +
        '" stroke="' +
        PAPER +
        '" stroke-width="' +
        7 * f +
        '"/>'
    }
    // つまんだ駒は、空きへも置ける
    const z = Model.hole(this.a)
    if (this.picked >= 0 && !this.ontap) {
      const [x, y] = this.at(z)
      hint =
        '<rect x="' +
        (x + 8) +
        '" y="' +
        (y + 8) +
        '" width="84" height="84" rx="4" fill="none" stroke="' +
        mark +
        '" stroke-width="2.5" stroke-dasharray="3 8" stroke-linecap="round"/>'
    }
    if (this.call >= 0) {
      const [x, y] = this.at(this.call)
      hint =
        '<circle class="call" cx="' +
        (x + 50) +
        '" cy="' +
        (y + 50) +
        '" r="25" fill="none" stroke="' +
        mark +
        '" stroke-width="4"/>'
    }
    if (hint !== this.hintShown) this.hintLayer.innerHTML = this.hintShown = hint
    let s = this.thread ? this.threadPath() : ''
    if (this.bloom) s += nest(this.loopLine(this.bloom.start), this.bloom.color, this.bloom.u)
    if (this.strings) {
      for (let v = 0; v < this.n; v++) {
        const o = this.at(v),
          home = [o[0] + 50, o[1] + 50],
          e = [this.p[v][0] + 50, this.p[v][1] + 50],
          grown = this.only ? this.only[v] || 0 : 1,
          // 紐は、駒から席へ向かって伸びる
          q = strand(home, e).slice(Math.round((1 - grown) * 40)),
          dyed = this.lit?.[v],
          far = gap(home, e)
        if (!grown) continue
        s +=
          '<g opacity="' +
          (this.emphasis && !this.emphasis.includes(v) ? 0.34 : 1) +
          '">' +
          band(q, dyed || (v === this.n - 1 ? blank : World.undyed), dyed ? 7.5 : 4) +
          (far > 30 && grown === 1 ? knob(q.find((p) => gap(p, home) > 23) || home) : '') +
          '</g>'
      }
    }
    if (s || this.cordLayer.firstChild) this.cordLayer.innerHTML = s
  }
  // 裏の裏の駒は、自分の席に着くと絵が灯る
  settle(v) {
    const at = this.at(v),
      home = this.p[v][0] === at[0] && this.p[v][1] === at[1] && this.a[v] === v
    if (v === this.n - 1) return
    this.tiles[v].classList.toggle('home', home)
    if (home && !this.home[v] && !quiet && !this.tiles[v].classList.contains('covered'))
      this.tiles[v]
        .querySelector('.leaf')
        .animate(
          [{ transform: 'scale(1)' }, { transform: 'scale(1.07)', offset: 0.35 }, { transform: 'scale(1)' }],
          { duration: 340, easing: 'ease-out' },
        )
    this.home[v] = home
  }
  // 見つめる駒に色を付ける。{駒: 色}
  star(cast = {}) {
    this.cast = cast
    this.tiles.forEach((el, v) => {
      el.classList.toggle('star', v in cast)
      el.style.setProperty('--star', cast[v] || '')
    })
  }
  // 選べる席を、静かに明滅させる
  // 押せる席を点滅させる。label があれば、だれの席かも書く
  offer(seats = [], label) {
    this.tiles.forEach((el, v) => {
      const i = this.a.indexOf(v),
        on = seats.includes(i)
      el.classList.toggle('offer', on)
      el.querySelector('.seat')?.remove()
      if (on && label)
        el.querySelector('.leaf').insertAdjacentHTML(
          'beforeend',
          '<text class="seat" x="50" y="84">' + (i + 1) + label + '</text>',
        )
    })
  }
  cover(list, on) {
    for (const v of list) this.tiles[v].classList.toggle('covered', on)
  }
  // 空きが通った道。彗星の尾のように、古いところほど細い
  threadPath() {
    const { seats, loop } = this.thread,
      c = (i) => this.at(i).map((x) => x + 50),
      end = this.p[this.n - 1].map((x) => x + 50),
      q = [...seats, ...(loop || []).slice(1)].map(c)
    if (q.length < 2) return ''
    q[q.length - 1] = end
    const xy = (p) => p.map((x) => x.toFixed(1)).join(' '),
      toward = (p, r, l = gap(p, r)) => p.map((x, k) => (l ? mix(x, r[k], Math.min(24, l / 2) / l) : x)),
      // 角は絵の曲線に合わせて丸く曲がる。曲がり角ごとに一切れ
      piece = q.slice(1).map((p, k) => {
        const from = k ? toward(q[k], p) : q[0],
          next = q[k + 2]
        return (
          'M' +
          xy(from) +
          'L' +
          xy(next ? toward(p, q[k]) : p) +
          (next ? 'Q' + xy(p) + ' ' + xy(toward(p, next)) : '')
        )
      })
    // 新しいところほど太く、明るい帯
    let s = ''
    for (const cls of ['bed', 'band'])
      piece.forEach((d, k) => {
        const age = Math.min(1, (piece.length - 1 - k) / 8)
        s +=
          '<path class="' +
          cls +
          '" opacity="' +
          mix(1, 0.5, age).toFixed(2) +
          '" stroke-width="' +
          (mix(5, 1.6, age) + (cls === 'bed' ? 4 : 0)).toFixed(1) +
          '" d="' +
          d +
          '"/>'
      })
    return s
  }
  // これから回る三枚の、行き先の矢印。[[今の席, 行き先, 色], …]。動いている間も残す
  // far は、往復が終わった時の行き先。控えめに描く
  cycle(list, far) {
    const key = list && list.join() + far
    if (key === this.plan) return
    this.plan = key
    if (list)
      this.arcs(
        list.map((x) => x[0]),
        list.map((x) => x[1]),
        list.map((x) => x[2]),
        far ? 'far' : 'near',
      )
    else this.netLayer.replaceChildren()
  }
  // 結局どこからどこへ移ったか。元の席から今の席へ、弧を描く
  net(list, colors) {
    this.plan = null
    this.arcs(
      list,
      list.map((v) => this.a.indexOf(v)),
      colors,
    )
  }
  arcs(starts, ends, colors, planned = false) {
    this.netLayer.replaceChildren()
    this.netLayer.classList.toggle('plan', !!planned)
    this.netLayer.classList.toggle('far', planned === 'far')
    const from = starts.map((i) => this.at(i).map((x) => x + 50)),
      mid = [0, 1].map((k) => from.reduce((t, p) => t + p[k], 0) / from.length)
    starts.forEach((_, k) => {
      const a = from[k],
        b = this.at(ends[k]).map((x) => x + 50),
        d = Math.hypot(b[0] - a[0], b[1] - a[1])
      if (!d) return
      let nx = -(b[1] - a[1]) / d,
        ny = (b[0] - a[0]) / d
      const h = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
        side = nx * (h[0] - mid[0]) + ny * (h[1] - mid[1])
      if (starts.length > 2 && side < 0) ((nx = -nx), (ny = -ny))
      const bend = d * (d < 110 ? 0.2 : 0.34),
        m = [h[0] + nx * bend, h[1] + ny * bend],
        g = document.createElementNS('http://www.w3.org/2000/svg', 'g')
      g.style.color = colors[k]
      g.style.setProperty('--k', k)
      g.innerHTML = '<path d="' + ribbon(a, m, b) + '"/>'
      this.netLayer.append(g)
      if (quiet || planned) return
      g.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: k * 170, fill: 'backwards' })
    })
  }
  // 紐を、駒から席まで伸ばす
  grow(list, ms = 650) {
    const only = this.only,
      t0 = performance.now()
    return new Promise((done) => {
      const tick = (now) => {
        if (this.only !== only) return done()
        const u = quiet ? 1 : Math.max(0, Math.min(1, (now - t0) / ms))
        for (const v of list) only[v] = u < 1 ? ease(u) * 0.999 : 1
        this.draw()
        u < 1 ? requestAnimationFrame(tick) : done()
      }
      requestAnimationFrame(tick)
    })
  }
  // Follow the strand from each piece back to its own seat.
  loopLine(start) {
    const points = []
    let i = start
    do {
      const v = this.a[i],
        center = (k) => this.at(k).map((x) => x + 50)
      points.push(...strand(center(v), center(i)).reverse())
      i = v
    } while (i !== start)
    return points
  }
  trace(start) {
    if (quiet) return
    const q = this.loopLine(start)
    this.cordLayer.insertAdjacentHTML(
      'beforeend',
      '<path d="' +
        line(q) +
        '" stroke="' +
        BACK.INK +
        '" stroke-width="7.5" pathLength="1" stroke-dasharray="0.16 1" class="trace"/>',
    )
    // 光が輪を一周して、消える
    const el = this.cordLayer.lastChild
    el.animate([{ strokeDashoffset: 0.16 }, { strokeDashoffset: -1 }], {
      duration: Math.max(800, q.length * 8),
      easing: 'ease-in-out',
      fill: 'both',
    }).finished.then(
      () => el.remove(),
      () => {},
    )
  }
  // 閉じた輪の内側が、色で満ちる
  async fill(start, color) {
    const bloom = (this.bloom = { start, color, u: 0 })
    await run(700, (u) => {
      if (this.bloom !== bloom) return
      bloom.u = ease(u)
      this.draw()
    })
  }
  go(v, to, ms, { hop = 0, flow = false } = {}) {
    this.tween[v] = { from: this.p[v].slice(), to, t: performance.now(), ms: quiet ? 1 : ms, hop, flow }
    this.wake()
  }
  wake() {
    if (!this.raf) this.raf = requestAnimationFrame((t) => this.frame(t))
  }
  frame(now) {
    this.raf = 0
    let moving = false,
      rising = false
    const hop = []
    this.tween.forEach((w, v) => {
      if (!w) return
      const u = (now - w.t) / w.ms,
        k = w.flow ? glide(Math.max(0, Math.min(1, u))) : ease(u)
      this.p[v] = [mix(w.from[0], w.to[0], k), mix(w.from[1], w.to[1], k)]
      hop[v] = w.hop * Math.sin(Math.PI * Math.max(0, Math.min(1, u)))
      if (u >= 1) {
        this.p[v] = w.to
        delete this.tween[v]
      } else moving = true
    })
    // 持ち上げた駒は、手に吸いつくように浮く
    this.rise.forEach((r, v) => {
      const to = (v === this.drag?.v && this.drag.moved && this.lift) || v === this.picked ? 1 : hop[v] || 0
      this.rise[v] = quiet || Math.abs(to - r) < 0.02 ? to : r + (to - r) * 0.3
      if (this.rise[v] !== to) rising = true
    })
    this.draw()
    if (!moving) {
      const f = this.landed
      this.landed = null
      f?.()
    }
    if (moving || rising) this.wake()
  }
  change(i, j, type, ms = type === 'slide' ? 170 : 380, flow = false) {
    // 紐を見ている時は、つなぎ替わりが追える速さで
    if (this.strings && this.lift) ms = Math.max(ms, type === 'slide' ? 420 : 680)
    this.el.classList.remove('done', 'opened')
    if (!this.plan) this.netLayer.replaceChildren()
    const focus = this.cells.contains(document.activeElement)
    const record = moveRecord(this.w, this.state, i, j, type),
      { v, u } = record
    this.state = record.after
    this.a = this.state.a
    this.picked = -1
    this.hinted = -1
    this.go(v, this.at(j), ms, { hop: Number(type !== 'slide'), flow })
    this.go(u, this.at(i), ms, { flow })
    this.refresh()
    if (this.strings && this.lift) this.emphasis = [v, u]
    this.draw()
    this.onmove(record)
    if (focus) (this.cells.querySelector('button:not(:disabled)') || this.el).focus({ preventScroll: true })
  }
  // 同じ列か行なら、空きまでの駒をまとめて押せる
  between(i) {
    const z = Model.hole(this.a),
      w = this.w,
      step =
        Math.floor(i / w) === Math.floor(z / w)
          ? Math.sign(i - z)
          : i % w === z % w
            ? w * Math.sign(i - z)
            : 0,
      q = []
    if (step)
      for (let k = z + step; ; k += step) {
        q.push(k)
        if (k === i) break
      }
    return q
  }
  slide(i, ms) {
    const z = Model.hole(this.a)
    if ((this.allowed && !this.allowed.includes(i)) || !Model.near(this.w, i, z)) return false
    this.change(i, z, 'slide', ms)
    return true
  }
  tap(i) {
    if (this.open && i === this.n - 1) {
      this.door()
      return
    }
    if (this.locked || (this.allowed && !this.allowed.includes(i))) return
    if (this.ontap) {
      this.ontap(i)
      return
    }
    const z = Model.hole(this.a)
    if (this.picked >= 0) {
      const j = this.a.indexOf(this.picked)
      if (i === z && this.slide(j)) return
      if (i !== j) this.change(j, i, i === z ? 'place' : 'lift')
      else {
        this.picked = -1
        this.onpick?.()
        this.refresh()
        this.wake()
      }
      return
    }
    if ((!this.lift || i === this.hinted) && this.slide(i)) return
    if (!this.lift && (this.kind === 'art' || this.kind === 'grand')) {
      for (const k of this.between(i)) this.slide(k)
      return
    }
    if (this.lift && i !== z) {
      this.picked = this.a[i]
      this.hinted = -1
      this.onpick?.()
      this.refresh()
      this.wake()
    }
  }
  down(e) {
    const b = e.target.closest('button')
    if (
      !b ||
      b.disabled ||
      (this.locked && !b.classList.contains('door')) ||
      this.drag ||
      e.button !== 0 ||
      !e.isPrimary
    )
      return
    const i = +b.dataset.at,
      z = Model.hole(this.a)
    b.setPointerCapture(e.pointerId)
    this.drag = {
      id: e.pointerId,
      hinted: this.hinted,
      i,
      v: this.a[i],
      x: e.clientX,
      y: e.clientY,
      moved: false,
      z,
      can: !this.locked && !this.ontap && i !== z && (this.lift || Model.near(this.w, i, z)),
      k: (this.w * S) / this.cells.getBoundingClientRect().width,
    }
  }
  target(e) {
    const r = this.cells.getBoundingClientRect(),
      x = (e.clientX - r.left) / r.width,
      y = (e.clientY - r.top) / r.height
    return x >= 0 && x < 1 && y >= 0 && y < 1 ? Math.floor(x * this.w) + this.w * Math.floor(y * this.h) : -1
  }
  move(e) {
    const d = this.drag
    if (!d || d.id !== e.pointerId || !d.can) return
    let x = (e.clientX - d.x) * d.k,
      y = (e.clientY - d.y) * d.k
    if (!d.moved) {
      if (Math.hypot(x, y) < (e.pointerType === 'touch' ? 11 : 6)) return
      d.moved = true
      this.picked = -1
      this.hinted = -1
      const n = this.tiles[d.v]
      n.parentNode.append(n)
      this.tops[d.v].parentNode.append(this.tops[d.v])
    }
    const o = this.at(d.i)
    if (!this.lift) {
      const q = this.at(d.z),
        ux = (q[0] - o[0]) / S,
        uy = (q[1] - o[1]) / S,
        p = Math.max(0, Math.min(S, x * ux + y * uy))
      x = ux * p
      y = uy * p
      d.p = p
    } else {
      x = Math.max(-o[0] - 30, Math.min(this.w * S - o[0] - 70, x))
      y = Math.max(-o[1] - 30, Math.min(this.h * S - o[1] - 70, y))
    }
    d.target = this.target(e)
    delete this.tween[d.v]
    this.p[d.v] = [o[0] + x, o[1] + y]
    this.draw()
    this.wake()
  }
  up(e) {
    const d = this.drag
    if (!d || d.id !== e.pointerId) return
    this.drag = null
    const j = this.target(e)
    this.draw()
    this.refresh()
    if (!d.moved) {
      if (e.type === 'pointerup' && j === d.i) this.tap(d.i)
      return
    }
    const back = () => {
      this.hinted = d.hinted
      this.draw()
      this.go(d.v, this.at(d.i), 190)
    }
    if (e.type !== 'pointerup' || j < 0) return back()
    if (!this.lift) return d.p > 42 ? this.change(d.i, d.z, 'slide', 120) : back()
    if (j === d.i) return back()
    if (j === d.z && Model.near(this.w, d.i, d.z)) return this.change(d.i, j, 'slide', 120)
    this.change(d.i, j, j === d.z ? 'place' : 'lift', 220)
  }
  lock(on) {
    if (on && this.drag) this.cancel()
    this.locked = on
    this.refresh()
  }
  // 盤ごと、別の並びへ。世界を渡る前に、行き先の盤と形を合わせる
  async morph(a, ms = 520) {
    this.cancel()
    this.plan = null
    this.netLayer.replaceChildren()
    this.el.classList.remove('done', 'opened')
    for (const k of ['thread', 'emphasis', 'lit', 'only', 'bloom']) this[k] = null
    this.star()
    this.offer()
    this.cover(a, false)
    this.hinted = this.picked = this.call = -1
    this.open = false
    const old = this.a
    this.state = snapshot(this.w, a, this.state.lifts)
    this.a = this.state.a
    a.forEach((v, i) => {
      if (old[i] !== v) this.go(v, this.at(i), ms, { hop: v === this.n - 1 ? 0 : 0.8 })
    })
    this.refresh()
    await new Promise((r) => {
      this.landed = r
      this.wake()
    })
  }
  // そろうと最後の一枚が現れる。door があれば、その一枚が扉になって開く
  finish() {
    this.el.classList.add('done')
    if (!this.door) return
    const tile = this.tiles[this.n - 1],
      // 蝶番は左の辺。隣の駒に付いたまま開く
      leaf = tile.querySelector('.swing'),
      beyond = tile.querySelector('.beyond'),
      t0 = performance.now() + (quiet ? 0 : 1150),
      me = this.a
    beyond.innerHTML = portal(this.portal)
    const inner = beyond.querySelector('.innerLeaf')
    // すき間が見えて、一息おいて、開く
    const swing = (now) => {
      if (this.a !== me || !this.el.classList.contains('done')) return
      const t = quiet ? 1e4 : now - t0,
        u = 0.16 * ease(t / 260) + 0.84 * ease((t - 560) / 900),
        w = inner ? ease((t - 1750) / 800) : 1
      if (t > 0) {
        beyond.setAttribute('opacity', 1)
        leaf.setAttribute('transform', 'matrix(' + mix(1, 0.24, u) + ' ' + mix(0, 0.1, u) + ' 0 1 0 0)')
        inner?.setAttribute(
          'transform',
          'translate(37 0) matrix(' + mix(1, 0.2, w) + ' ' + mix(0, 0.16, w) + ' 0 1 0 0) translate(-37 0)',
        )
      }
      if (t > (inner ? 2550 : 1460)) {
        this.open = true
        this.el.classList.add('opened')
        this.refresh()
      } else requestAnimationFrame(swing)
    }
    requestAnimationFrame(swing)
  }
  // 自動でそろえる。着いたら resolve
  step(i, ms = 125) {
    return new Promise((r) => {
      this.change(i, Model.hole(this.a), 'slide', quiet ? 1 : ms, true)
      this.landed = r
    })
  }
  // 空きが通るまっすぐな道の駒を、ひと押しで
  push(list, ms) {
    return new Promise((r) => {
      for (const i of list) this.change(i, Model.hole(this.a), 'slide', quiet ? 1 : ms, true)
      this.landed = r
    })
  }
  // そろった端は、番号と継ぎ目が消えて一枚の絵になる。残りの小さな盤は、色の帯がふちどる
  fuse(k) {
    const X = this.w * S,
      x = k * S,
      w = this.w
    this.svg
      .querySelector('#' + this.id + 'e path')
      .setAttribute(
        'd',
        k >= w ? 'M0 0H' + X + 'V' + X + 'H0Z' : 'M0 0H' + X + 'V' + x + 'H' + x + 'V' + X + 'H0Z',
      )
    this.tiles.forEach((el, v) => el.classList.toggle('set', v % w < k || Math.floor(v / w) < k))
    // そろい終わると、帯は右下へ抜けていく
    const to = k < w ? x : X + S
    this.svg.querySelector('.ripple').style.transform = 'translate(' + to + 'px,' + to + 'px)'
  }
  // 数字を消す、出す。左上から右下へ、さざ波のように
  bare(on, sweep) {
    if (this.a)
      this.a.forEach((v, i) =>
        this.tiles[v].style.setProperty(
          '--d',
          sweep ? (((i % this.w) + Math.floor(i / this.w)) / (this.w + this.h)) * 0.5 + 's' : '0s',
        ),
      )
    this.el.classList.toggle('bare', on)
  }
  // pace(k): k 手目にかける時間
  async play(token, path = null, pace = (k) => Math.max(112, 210 - k * 16)) {
    this.lock(true)
    let k = 0
    while (!token.stop) {
      const i = path ? path.shift() : Model.best(this.w, this.h, this.a)
      if (i == null || i < 0) break
      await this.step(i, pace(k++))
    }
    if (!token.stop) this.lock(false)
  }
}
