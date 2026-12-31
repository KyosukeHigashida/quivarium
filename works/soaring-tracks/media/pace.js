// Sampling for the membrane renderer only. A pause breaks the run of slow frames.
// A single stall must not lower quality, but repeated stalls above 500 ms
// would otherwise be discarded indefinitely by the normal sampling window.
export function membraneSampler() {
  let skip = 3, n = 0, sum = 0, slow = 0, delays = 0;
  const sample = ms => {
    if (ms < 3) { slow = 0; return; }
    if (ms >= 100) {
      if (!slow) delays = 0;
      delays += Math.min(ms, 1500);
      if (++slow === 4) {
        slow = skip = n = sum = 0;
        return delays / 4;
      }
    } else {
      slow = 0;
    }
    if (ms > 500) return;
    if (skip > 0) { skip--; return; }
    sum += Math.min(300, ms);
    n++;
    if (n < 12 || (n < 24 && sum < 55 * n)) return;
    const mean = sum / n;
    n = sum = slow = 0;
    return mean;
  };
  sample.reset = () => { skip = 5; n = sum = slow = 0; };
  return sample;
}
