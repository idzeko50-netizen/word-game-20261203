// A small seeded random source (mulberry32), so a seed always deals the same
// grid: screenshots are reproducible and a shared seed is a shared game.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer in [0, n) from `rng`. */
export function roll(rng, n) {
  return Math.floor(rng() * n);
}

/** Pick one element of `items` using `rng`. */
export function pick(rng, items) {
  return items[roll(rng, items.length)];
}

/** A fresh array with `items` shuffled by `rng` (Fisher-Yates). */
export function shuffle(rng, items) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = roll(rng, i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Draw a letter from a frequency table { letter: weight }, using `rng`.
 * Rare letters stay rare, so grids read like English instead of alphabet soup.
 */
export function weightedLetter(rng, weights) {
  const entries = Object.entries(weights);
  let total = 0;
  for (const [, weight] of entries) total += weight;
  let at = rng() * total;
  for (const [letter, weight] of entries) {
    at -= weight;
    if (at <= 0) return letter;
  }
  return 'e';
}
