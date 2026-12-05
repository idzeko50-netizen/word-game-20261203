// Wordloom configuration: one place for the numbers that shape a game.
export const GRID_SIZE = 5;
export const GRID_CELLS = GRID_SIZE * GRID_SIZE;
export const MIN_WORD = 3;
export const MAX_WORD = 9;
export const ROUND_SECONDS = 120;
export const PLANTED_WORDS = 3;
export const MIN_VOWELS = 8;
export const VOWELS = new Set(['a', 'e', 'i', 'o', 'u']);

// Letter values, Scrabble-like: common letters are cheap, rare ones pay.
export const LETTER_VALUES = {
  a: 1, b: 3, c: 3, d: 2, e: 1, f: 4, g: 2, h: 4, i: 1, j: 8, k: 5,
  l: 1, m: 3, n: 1, o: 1, p: 3, q: 10, r: 1, s: 1, t: 1, u: 1, v: 4,
  w: 4, x: 8, y: 4, z: 10,
};

// How often each letter is drawn for filler tiles, roughly English frequency.
export const LETTER_WEIGHTS = {
  a: 82, b: 15, c: 28, d: 43, e: 127, f: 22, g: 20, h: 61, i: 70, j: 2,
  k: 8, l: 40, m: 24, n: 68, o: 75, p: 19, q: 1, r: 60, s: 63, t: 91,
  u: 28, v: 10, w: 24, x: 2, y: 20, z: 1,
};

// The chain multiplier: each word woven without a miss in between pays more,
// up to three times at a chain of nine — a long unbroken run is rewarded,
// but one lucky streak never runs away with the round.
export function chainMultiplier(chain) {
  return Math.min(3, 1 + 0.25 * Math.max(0, chain - 1));
}

// Score for a word: its letters' values, times ten, times the chain.
export function wordScore(letters, chain) {
  let sum = 0;
  for (const letter of letters) sum += LETTER_VALUES[letter] ?? 1;
  return Math.round(sum * 10 * chainMultiplier(chain));
}
