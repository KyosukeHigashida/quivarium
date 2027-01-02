'use strict'
// 盤 a[席] = 駒。いちばん大きい番号が空き。席も駒も 0 から数える。
const Model = (() => {
  const goal = (n) => Array.from({ length: n }, (_, i) => i)
  const swap = (a, i, j) => {
    const b = a.slice()
    ;[b[i], b[j]] = [a[j], a[i]]
    return b
  }
  const near = (w, i, j) =>
    Math.abs((i % w) - (j % w)) + Math.abs(Math.floor(i / w) - Math.floor(j / w)) === 1
  const hole = (a) => a.indexOf(a.length - 1)
  const neighbours = (w, a) => a.map((_, i) => i).filter((i) => near(w, i, hole(a)))
  const solved = (a) => a.every((v, i) => v === i)
  function loops(a) {
    const seen = new Set(),
      out = []
    for (let i = 0; i < a.length; i++)
      if (!seen.has(i)) {
        const c = []
        let k = i
        while (!seen.has(k)) {
          seen.add(k)
          c.push(k)
          k = a[k]
        }
        out.push(c)
      }
    return out
  }
  // 二枚の札。どちらも、完成した盤のとき表(true)。
  const shade = (w, i, n) => ((i % w) + Math.floor(i / w) + ((n - 1) % w) + Math.floor((n - 1) / w)) % 2 // 右下を白(0)とする
  const cards = (w, a) => ({
    loops: (a.length - loops(a).length) % 2 === 0,
    hole: shade(w, hole(a), a.length) === 0,
  })
  const solvable = (w, a) => {
    const c = cards(w, a)
    return c.loops === c.hole
  }

  // 九マスまでの盤は、完成形と「最後の二枚が逆」の盤からの手数を全部調べておく。
  const tables = {}
  function rank(a) {
    let r = 0
    for (let i = 0; i < a.length; i++) {
      let c = 0
      for (let j = i + 1; j < a.length; j++) if (a[j] < a[i]) c++
      r = r * (a.length - i) + c
    }
    return r
  }
  function table(w, h) {
    const key = w + 'x' + h,
      n = w * h
    if (tables[key]) return tables[key]
    if (n > 9) return null
    let f = 1
    for (let i = 2; i <= n; i++) f *= i
    const d = new Uint8Array(f).fill(255)
    let list = [goal(n), swap(goal(n), n - 3, n - 2)]
    for (const a of list) d[rank(a)] = 0
    for (let k = 1; list.length; k++) {
      const next = []
      for (const a of list) {
        const z = hole(a)
        for (const i of [z - 1, z + 1, z - w, z + w])
          if (i >= 0 && i < n && near(w, i, z)) {
            const b = swap(a, i, z),
              r = rank(b)
            if (d[r] === 255) {
              d[r] = k
              next.push(b)
            }
          }
      }
      list = next
    }
    return (tables[key] = d)
  }
  // 3×3 は初手のために 9! 通りを列挙しない。マンハッタン距離を下界に
  // IDA* で最短路を求める。空きの色から手数の偶奇は固定。隣は従来と同じ席順。
  const moves3 = goal(9).map((z) => goal(9).filter((i) => near(3, i, z)))
  const metric = goal(9).map((i) =>
    goal(9).map((j) => Math.abs((i % 3) - (j % 3)) + Math.abs(Math.floor(i / 3) - Math.floor(j / 3))),
  )
  let route = new Map()
  function hint3(a) {
    const key = rank(a)
    if (route.has(key)) return route.get(key)
    const b = a.slice(),
      path = []
    // 到達できない側の終点は 6 と 7 を交換した盤。
    const target = solvable(3, a) ? goal(9) : swap(goal(9), 6, 7)
    const lower = b.reduce((sum, v, i) => sum + (v === 8 ? 0 : metric[i][target[v]]), 0)
    function search(z, last, left, bound) {
      if (bound > left) return false
      if (!bound) return true
      for (const i of moves3[z]) {
        if (i === last) continue
        const v = b[i],
          t = target[v]
        b[z] = v
        b[i] = 8
        path.push(i)
        if (search(i, z, left - 1, bound + metric[z][t] - metric[i][t])) return true
        path.pop()
        b[i] = v
        b[z] = 8
      }
      return false
    }
    const start = hole(a)
    for (let limit = lower; limit <= 31; limit += 2) {
      if (!search(start, -1, limit, lower)) continue
      // おまかせ再生では残りの道を再探索しない。保持するのは直近の一本道だけ。
      route = new Map()
      let state = a,
        z = start
      for (const [k, i] of path.entries()) {
        route.set(rank(state), { steps: path.length - k, next: i })
        state = swap(state, i, z)
        z = i
      }
      route.set(rank(state), { steps: 0, next: -1 })
      return route.get(key)
    }
    throw Error('Invalid 3×3 board')
  }
  const distance = (w, h, a) => (w === 3 && h === 3 ? hint3(a).steps : table(w, h)[rank(a)])
  // 次にすべらせる駒の席。着いていれば -1
  function best(w, h, a) {
    if (w === 3 && h === 3) return hint3(a).next
    const k = distance(w, h, a)
    if (!k) return -1
    return neighbours(w, a).find((i) => distance(w, h, swap(a, i, hole(a))) === k - 1)
  }
  // 完成形からすべらせて作るので、必ずそろう。path は戻り道。
  function mix(w, h, moves, random = Math.random) {
    let a = goal(w * h),
      last = -1
    const path = []
    for (let k = 0; k < moves; k++) {
      const z = hole(a),
        c = neighbours(w, a).filter((i) => i !== last),
        i = c[Math.floor(random() * c.length)]
      a = swap(a, i, z)
      path.push(z)
      last = z
    }
    return { board: a, path }
  }
  // そろう盤を、どれも同じ確からしさで選ぶ
  function random(w, h) {
    for (;;) {
      let a = goal(w * h)
      for (let i = a.length - 1; i > 0; i--) a = swap(a, i, Math.floor(Math.random() * (i + 1)))
      if (!solvable(w, a))
        a = swap(
          a,
          ...a
            .map((_, i) => i)
            .filter((i) => a[i] !== a.length - 1 && i < 3)
            .slice(0, 2),
        )
      if (!solved(a)) return a
    }
  }
  // 大きな盤の次の一手。上の段と左の列を順に片づけ、残りの 3×3 は表で最短に
  function advise(w, h, a) {
    if (w * h <= 9) return best(w, h, a)
    const done = new Set(),
      n = w * h
    for (const group of [
      [0, 1],
      [2, 3],
      [4, 8, 12],
    ]) {
      if (!group.every((v) => a[v] === v)) return toward(w, a, group, done)
      group.forEach((v) => done.add(v))
    }
    const inner = [5, 6, 7, 9, 10, 11, 13, 14, 15],
      i = best(
        3,
        3,
        inner.map((p) => inner.indexOf(a[p])),
      )
    return i < 0 ? -1 : inner[i]
  }
  // 空きと group の駒の場所だけを見て、いちばん近い道の一歩目
  function toward(w, a, group, fixed) {
    const start = [hole(a), ...group.map((v) => a.indexOf(v))],
      queue = [[start, -1]],
      seen = new Set([start.join()])
    for (const [pos, first] of queue) {
      if (group.every((v, k) => pos[k + 1] === v)) return first
      for (let i = 0; i < a.length; i++) {
        if (fixed.has(i) || !near(w, i, pos[0])) continue
        const next = pos.map((p, k) => (k === 0 ? i : p === i ? pos[0] : p)),
          key = next.join()
        if (!seen.has(key)) {
          seen.add(key)
          queue.push([next, first < 0 ? i : first])
        }
      }
    }
    return -1
  }
  // 左上からそろっている「端」の数。k なら、上の k 段と左の k 列が、ぜんぶ正しい
  const rings = (w, a) => {
    let k = w
    a.forEach((v, i) => {
      if (v !== i) k = Math.min(k, i % w, Math.floor(i / w))
    })
    return k
  }
  // 大きな正方形の盤を、端から一回りずつ小さくしていく。次のひとまとまりの手順を返す。
  // 上の段を左から、左の列を上から。どちらも最後の二枚だけは、いっしょに入れる。残りが 2×2 なら三枚を回す。
  // path は、順にすべらせる駒の席。pieces は、席へ帰す駒。そろっていれば null
  function peel(w, a) {
    const k = rings(w, a),
      m = w - k
    if (!m) return null
    const at = (row, column) => row * w + column,
      line = Array.from({ length: m }, (_, i) => k + i)
    if (m === 2) return { m, side: 'last', pieces: [], path: spin(w, a) }
    const fixed = new Uint8Array(a.length)
    a.forEach((_, i) => (fixed[i] = Number(i % w < k || Math.floor(i / w) < k)))
    for (const [side, list] of [
      ['top', line.map((c) => at(k, c))],
      ['left', line.slice(1).map((r) => at(r, k))],
    ]) {
      const groups = [...list.slice(0, -2).map((v) => [v]), list.slice(-2)]
      for (const pieces of groups) {
        if (pieces.some((v) => a[v] !== v)) return { m, side, pieces, path: bring(w, a, pieces, fixed) }
        for (const v of pieces) fixed[v] = 1
      }
    }
  }
  // 空きと pieces の場所だけを見た幅優先探索。fixed の席には触れない、いちばん短い道
  function bring(w, a, pieces, fixed) {
    const n = a.length,
      pack = (q) => q.reduce((t, p) => t * n + p, 0),
      start = [hole(a), ...pieces.map((v) => a.indexOf(v))],
      from = new Int32Array(n ** start.length).fill(-1),
      queue = [start],
      first = pack(start)
    from[first] = first
    for (const q of queue) {
      if (pieces.every((v, k) => q[k + 1] === v)) {
        const path = [],
          size = n ** pieces.length
        for (let s = pack(q); s !== first; s = from[s]) path.push(Math.floor(s / size))
        return path.reverse()
      }
      const z = q[0],
        s = pack(q)
      for (const i of [z - 1, z + 1, z - w, z + w]) {
        if (i < 0 || i >= n || fixed[i] || !near(w, i, z)) continue
        const next = q.map((p, k) => (k ? (p === i ? z : p) : i)),
          key = pack(next)
        if (from[key] >= 0) continue
        from[key] = s
        queue.push(next)
      }
    }
    throw Error('unreachable')
  }
  // 右下の 2×2 を、短い方の向きに回す
  function spin(w, a) {
    const n = a.length,
      square = [n - w - 2, n - w - 1, n - 1, n - 2]
    return [1, 3]
      .map((turn) => {
        const path = []
        let b = a
        while (!solved(b) && path.length < 12) {
          const z = hole(b),
            i = square[(square.indexOf(z) + turn) % 4]
          path.push(i)
          b = swap(b, i, z)
        }
        return solved(b) ? path : Array(13)
      })
      .sort((p, q) => p.length - q.length)[0]
  }
  // Relabel two pieces so the requested destination reads as the identity.
  function remaining(a, x, y) {
    if (![x, y].every((v) => Number.isInteger(v) && v >= 0 && v < 8) || x === y || solvable(3, a))
      throw Error('invalid pair')
    let b = a.map((v) => (v === x ? y : v === y ? x : v))
    const path = []
    while (!solved(b)) {
      const i = best(3, 3, b)
      path.push(i)
      b = swap(b, i, hole(b))
    }
    return path
  }
  const seats = [0, 1, 2, 3, 4, 6]
  const routes = new Map()
  // Project the search onto the blank and the three relevant pieces.
  function outward(x) {
    if (!seats.includes(x)) throw Error('invalid seat')
    if (routes.has(x)) return routes.get(x)
    const queue = [[[8, x, 5, 7], []]],
      seen = new Set()
    for (const [pos, path] of queue) {
      const key = pos.join()
      if (seen.has(key)) continue
      seen.add(key)
      if (key === '8,4,5,7') {
        routes.set(x, path)
        return path
      }
      const z = pos[0]
      for (let i = 0; i < 9; i++)
        if (near(3, z, i)) queue.push([pos.map((p) => (p === i ? z : p === z ? i : p)), path.concat(i)])
    }
    throw Error('unreachable')
  }
  function trip(x, reverse = false) {
    const out = outward(x).slice()
    return { out, turn: reverse ? [5, 4, 7, 8] : [7, 4, 5, 8], back: [8, ...out].slice(0, -1).reverse() }
  }
  function home(a) {
    let z = hole(a)
    const path = []
    while (z % 3 !== 2) path.push(++z)
    while (z !== 8) path.push((z += 3))
    return path
  }
  // A forward trip replaces (x,6,8) by (6,8,x), in one-based notation.
  // Park a distant piece at 8 first, then take it home with a reverse trip.
  function repair(a, x) {
    if (hole(a) !== 8 || !seats.includes(x)) throw Error('prepare blank first')
    const p = a.indexOf(x)
    if (p === x) return []
    if (p === 5 || p === 7) return [trip(x, p === 7)]
    return [trip(p), trip(x, true)]
  }
  return {
    trip,
    home,
    repair,
    seats,
    remaining,
    goal,
    swap,
    near,
    hole,
    neighbours,
    solved,
    loops,
    shade,
    cards,
    solvable,
    table,
    distance,
    best,
    advise,
    random,
    mix,
    rings,
    peel,
  }
})()
if (typeof module !== 'undefined') module.exports = Model
