// Two layers: speed 1 above the seam, 1/n below. Positions along the seam are
// x; ha and hb are the signed heights of the two ends. No DOM access.
const { abs, hypot, max, min, sqrt } = Math;

// Travel time through one crossing point is convex, so ternary search is exact
// up to floating point.
export function quickestCrossing({ xa, ha, xb, hb, na, nb, lo, hi }) {
  const cost = x => na * hypot(x - xa, ha) + nb * hypot(x - xb, hb);
  const direct = xa + (xb - xa) * ha / (ha - hb);
  if (na === nb) return { opt: direct, cost, direct };
  let l = lo, r = hi;
  for (let i = 0; i < 58; i++) {
    const u = l + (r - l) / 3, v = r - (r - l) / 3;
    if (cost(u) < cost(v)) r = v; else l = u;
  }
  return { opt: (l + r) / 2, cost, direct };
}

// Both ends in the slow layer: reach the fast side at the critical angle.
export function edgeRoute({ xa, ha, xb, hb, n, lo, hi }) {
  const sign = xb >= xa ? 1 : -1, k = sqrt(n * n - 1);
  const clamp = value => max(lo, min(value, hi));
  return { sign, x: clamp(xa + sign * abs(ha) / k), y: clamp(xb - sign * abs(hb) / k) };
}

// Separation at which the straight path and the path along the seam arrive together.
export const tieDistance = (h, n) => 2 * h * sqrt((n + 1) / (n - 1));

// Compare equal displacements along the seam. The stationary point belongs to
// the constrained family of paths via the seam, even for two ends on one side.
export function wavePairs(path) {
  let l=0, r=1;
  for(let i=0;i<54;i++) {
    const a=(2*l+r)/3, b=(l+2*r)/3;
    if(path(a)<path(b)) r=b;
    else l=a;
  }
  const center=(l+r)/2, direction=center<.5?1:-1;
  return [center,center+direction*.26].map(u=>{
    const v=u+direction*.032;
    return {u,v,delay:Math.max(0,path(v)-path(u))};
  });
}
