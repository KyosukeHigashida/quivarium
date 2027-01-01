'use strict'
function snapshot(w, a, lifts = 0) {
  const count = Model.loops(a).length
  return Object.freeze({
    a: Object.freeze(a.slice()),
    lifts,
    count,
    loops: (a.length - count) % 2 === 0,
    hole: !Model.shade(w, Model.hole(a), a.length),
  })
}
function moveRecord(w, before, i, j, type) {
  const a = before.a
  if (
    i === j ||
    a[i] == null ||
    a[j] == null ||
    a[i] === a.length - 1 ||
    (type === 'slide'
      ? j !== Model.hole(a) || !Model.near(w, i, j)
      : type === 'place'
        ? j !== Model.hole(a)
        : type !== 'lift' || j === Model.hole(a))
  )
    throw Error('invalid move')
  // 離れた空きへの置き直し(place)は、明るさの違うマスへならすべらせて届く並びになる。同じ明るさなら届かない
  const jump =
    type === 'lift' || (type === 'place' && Model.shade(w, i, a.length) === Model.shade(w, j, a.length))
  return Object.freeze({
    before,
    after: snapshot(w, Model.swap(a, i, j), before.lifts + Number(jump)),
    type,
    i,
    j,
    v: a[i],
    u: a[j],
  })
}
const scenes = new Map()
let tab = '',
  job = { stop: true }
function halt() {
  job.stop = true
  job = { stop: false }
  return job
}

// The proposed second door can be changed independently of the lessons.
const doorRule = {
  unlocked: false,
  qualifies(given) {
    return !!given && Model.solvable(3, given)
  },
  unlock() {
    this.unlocked = true
    try {
      localStorage.setItem('invariant-deep', '1')
    } catch {}
  },
}
try {
  doorRule.unlocked = localStorage.getItem('invariant-deep') === '1'
} catch {}

// A reversible tape. Each segment starts at the previous blank position.
class Tape {
  constructor(start, parts) {
    this.moves = []
    this.index = 0
    this.parts = []
    let z = Model.hole(start)
    for (const [name, path] of parts) {
      if (!path.length) continue
      for (const i of path) {
        this.moves.push({ i, z })
        z = i
      }
      this.parts.push({ name, end: this.moves.length })
    }
  }
  get next() {
    return this.parts.find((p) => p.end > this.index)
  }
  seek(to, move) {
    while (to !== this.index) {
      const forward = to > this.index
      const m = this.moves[forward ? this.index++ : --this.index]
      move(forward ? m.i : m.z)
    }
  }
}
