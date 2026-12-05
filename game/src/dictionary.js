// The dictionary: the vendored word list, with the small lookups the game
// needs. The list itself lives in game/vendor/words.min.js (sindresorhus/
// word-list, MIT); this file is only the wrapper around it.
import { WORDS, WORD_COUNT } from '../vendor/words.min.js';

export const wordCount = WORD_COUNT;

/** True when `word` (lowercase) is a playable word, 3 to 9 letters. */
export function isWord(word) {
  return word.length >= 3 && word.length <= 9 && WORDS.has(word);
}

/** One random word of `length` from the list, using `rng`. */
export function randomWordOfLength(rng, wordsByLength, length) {
  const bucket = wordsByLength[length];
  if (!bucket || bucket.length === 0) return null;
  return bucket[Math.floor(rng() * bucket.length)];
}

/** Group the list by length once, for the grid planter and the solver. */
export function wordsByLength() {
  const byLength = {};
  for (const word of WORDS) {
    const len = word.length;
    if (!byLength[len]) byLength[len] = [];
    byLength[len].push(word);
  }
  return byLength;
}

/**
 * A prefix trie over the list, for the shot autopilot's word search.
 * Built lazily: the game itself only ever needs isWord(), so a real player
 * never pays for the trie.
 */
export function buildTrie() {
  const root = { children: new Map(), word: false };
  for (const word of WORDS) {
    let node = root;
    for (const letter of word) {
      if (!node.children.has(letter)) node.children.set(letter, { children: new Map(), word: false });
      node = node.children.get(letter);
    }
    node.word = true;
  }
  return root;
}
