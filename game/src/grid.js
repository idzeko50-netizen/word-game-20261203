// The loom grid: dealing the letters, and the paths a word can take across
// them. A grid is always playable: a few real words are planted along random
// walks first, then the rest is filled with frequency-weighted letters, with
// enough vowels to spell with.
import { GRID_CELLS, GRID_SIZE, LETTER_WEIGHTS, MIN_VOWELS, PLANTED_WORDS, VOWELS } from './config.js';
import { pick, roll, shuffle, weightedLetter } from './random.js';
import { randomWordOfLength } from './dictionary.js';

export function rowOf(index) {
  return Math.floor(index / GRID_SIZE);
}

export function colOf(index) {
  return index % GRID_SIZE;
}

/** True when two cells touch, including diagonally. */
export function adjacent(a, b) {
  if (a === b) return false;
  return Math.abs(rowOf(a) - rowOf(b)) <= 1 && Math.abs(colOf(a) - colOf(b)) <= 1;
}

/** Every neighbour index of a cell, in reading order. */
export function neighbours(index) {
  const out = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const r = rowOf(index) + dr;
      const c = colOf(index) + dc;
      if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) out.push(r * GRID_SIZE + c);
    }
  }
  return out;
}

/**
 * A random walk of `length` cells starting at `start`, never revisiting a
 * cell and never stepping on `taken` cells. Null when the walk gets stuck.
 */
export function randomWalk(rng, start, length, taken) {
  const path = [start];
  const used = new Set([start, ...taken]);
  let at = start;
  while (path.length < length) {
    const options = neighbours(at).filter((n) => !used.has(n));
    if (options.length === 0) return null;
    at = pick(rng, options);
    path.push(at);
    used.add(at);
  }
  return path;
}

/** Deal a grid: plant real words, fill the rest, top the vowels up. */
export function dealGrid(rng, wordsByLength) {
  const letters = new Array(GRID_CELLS).fill(null);
  const taken = new Set();
  let planted = 0;
  for (let attempt = 0; attempt < 40 && planted < PLANTED_WORDS; attempt += 1) {
    const length = 4 + roll(rng, 4); // 4 to 7 letters
    const word = randomWordOfLength(rng, wordsByLength, length);
    if (!word) continue;
    const start = roll(rng, GRID_CELLS);
    if (taken.has(start)) continue;
    const path = randomWalk(rng, start, length, taken);
    if (!path) continue;
    path.forEach((cell, i) => {
      letters[cell] = word[i];
      taken.add(cell);
    });
    planted += 1;
  }
  for (let i = 0; i < GRID_CELLS; i += 1) {
    if (letters[i] === null) letters[i] = weightedLetter(rng, LETTER_WEIGHTS);
  }
  // Enough vowels to spell with: swap consonants for vowels until the count holds.
  let vowels = letters.filter((l) => VOWELS.has(l)).length;
  const consonants = shuffle(rng, letters.map((l, i) => i).filter((i) => !VOWELS.has(letters[i])));
  const vowelPool = ['a', 'e', 'i', 'o', 'u', 'e', 'a', 'o'];
  while (vowels < MIN_VOWELS && consonants.length > 0) {
    letters[consonants.pop()] = pick(rng, vowelPool);
    vowels += 1;
  }
  return letters.map((letter, index) => ({ index, letter, locked: false }));
}

/**
 * The best word the autopilot can weave right now: every path through the
 * grid that spells a list word and (after the first word) crosses at least
 * one locked tile, scored the way the game scores it. Depth-first with the
 * trie pruning dead prefixes, longest paths first.
 */
export function findBestWord(grid, trie, mustCrossLocked, exclude = new Set()) {
  let best = null;
  const seen = new Set();
  const visit = (cell, node, path, crossesLocked) => {
    const tile = grid[cell];
    const next = node.children.get(tile.letter);
    if (!next) return;
    const nextPath = [...path, cell];
    const nextCrosses = crossesLocked || tile.locked;
    if (next.word && nextPath.length >= 3 && (!mustCrossLocked || nextCrosses)) {
      const word = nextPath.map((i) => grid[i].letter).join('');
      if (!seen.has(word) && !exclude.has(word)) {
        seen.add(word);
        const score = nextPath.length * nextPath.length;
        if (!best || score > best.score) best = { path: nextPath, word, score };
      }
    }
    if (nextPath.length >= 9) return;
    for (const n of neighbours(cell)) {
      if (!nextPath.includes(n)) visit(n, next, nextPath, nextCrosses);
    }
  };
  for (let cell = 0; cell < GRID_CELLS; cell += 1) visit(cell, trie, [], false);
  return best;
}
