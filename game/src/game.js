// Wordloom's rules, as pure state: no DOM here, so the shot autopilot can
// play the same game a person plays, step by step.
//
// The twist: your first word can start anywhere on the loom. Every word
// after it must cross your woven cloth — it has to use at least one tile
// you already wove. Words chain: each word woven without a miss in between
// raises the chain, and the chain multiplies the score. 120 seconds a round.
import { MAX_WORD, MIN_WORD, ROUND_SECONDS, chainMultiplier, wordScore } from './config.js';
import { adjacent, dealGrid } from './grid.js';
import { isWord, wordsByLength } from './dictionary.js';
import { mulberry32 } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const FEEDBACK = {
  start: { text: 'Tap letters side by side to spell your first word.', kind: 'hint' },
  tooShort: { text: 'Too short — words need at least 3 letters.', kind: 'miss' },
  notWord: { text: 'Not in the word list — try another weave.', kind: 'miss' },
  noCross: { text: 'Cross your cloth — use a glowing woven tile.', kind: 'miss' },
};

/** A fresh game for `seed`: the grid, the clock, an empty scorecard. */
export function createGame(seed) {
  const rng = mulberry32(seed);
  const byLength = wordsByLength();
  return {
    seed,
    screen: SCREEN_TITLE,
    grid: dealGrid(rng, byLength),
    path: [],
    cursor: 12,
    found: [],
    score: 0,
    chain: 0,
    bestChain: 0,
    longest: '',
    timeLeft: ROUND_SECONDS,
    feedback: FEEDBACK.start,
    lastGain: 0,
    wordsWoven: 0,
  };
}

/** The word the current path spells, in lowercase. */
export function pathWord(game) {
  return game.path.map((i) => game.grid[i].letter).join('');
}

/** Add a tile to the path: adjacent to the last, not already in it. */
export function selectTile(game, index) {
  if (game.screen !== SCREEN_PLAY) return false;
  if (game.path.includes(index)) return false;
  if (game.path.length > 0 && !adjacent(game.path[game.path.length - 1], index)) return false;
  if (game.path.length >= MAX_WORD) return false;
  game.path.push(index);
  return true;
}

/** Take the last tile back out of the path. */
export function backspace(game) {
  game.path.pop();
}

/** Drop the whole path. */
export function clearPath(game) {
  game.path = [];
}

/** Move the keyboard cursor one cell, staying on the loom. */
export function moveCursor(game, dr, dc) {
  const row = Math.floor(game.cursor / 5) + dr;
  const col = (game.cursor % 5) + dc;
  if (row < 0 || row > 4 || col < 0 || col > 4) return;
  game.cursor = row * 5 + col;
}

/**
 * Weave the path's word. A hit locks its tiles into the cloth, scores, and
 * raises the chain; a miss says why and breaks the chain. Returns 'hit',
 * 'miss', or null when there is nothing to weave.
 */
export function submitPath(game) {
  if (game.screen !== SCREEN_PLAY || game.path.length === 0) return null;
  const word = pathWord(game);
  if (word.length < MIN_WORD) {
    game.feedback = FEEDBACK.tooShort;
    game.chain = 0;
    game.lastGain = 0;
    clearPath(game);
    return 'miss';
  }
  if (!isWord(word)) {
    game.feedback = FEEDBACK.notWord;
    game.chain = 0;
    game.lastGain = 0;
    clearPath(game);
    return 'miss';
  }
  if (game.found.some((entry) => entry.word === word.toUpperCase())) {
    game.feedback = { text: 'Already woven — find a new word.', kind: 'miss' };
    game.chain = 0;
    game.lastGain = 0;
    clearPath(game);
    return 'miss';
  }
  if (game.found.length > 0 && !game.path.some((i) => game.grid[i].locked)) {
    game.feedback = FEEDBACK.noCross;
    game.chain = 0;
    game.lastGain = 0;
    clearPath(game);
    return 'miss';
  }
  const chain = game.chain + 1;
  const gain = wordScore(word, chain);
  for (const i of game.path) game.grid[i].locked = true;
  game.score += gain;
  game.chain = chain;
  game.bestChain = Math.max(game.bestChain, chain);
  game.wordsWoven += 1;
  if (word.length > game.longest.length) game.longest = word;
  game.found.unshift({ word: word.toUpperCase(), score: gain, chain });
  game.feedback = {
    text: `${word.toUpperCase()} woven — +${gain} points${chain > 1 ? ` · chain ×${chainMultiplier(chain).toFixed(2)}` : ''}`,
    kind: 'hit',
  };
  game.lastGain = gain;
  clearPath(game);
  return 'hit';
}

/** Start the round: the clock runs from here. */
export function startGame(game) {
  game.screen = SCREEN_PLAY;
  game.timeLeft = ROUND_SECONDS;
}

/** A fresh loom with a new seed, ready at the title screen. */
export function newRound(game) {
  const seed = (Math.random() * 2 ** 31) | 0;
  const fresh = createGame(seed);
  Object.assign(game, fresh);
}

/** Advance the clock; the round ends at zero. */
export function tick(game, dt) {
  if (game.screen !== SCREEN_PLAY) return;
  game.timeLeft -= dt;
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    game.screen = SCREEN_OVER;
    game.path = [];
    game.feedback = { text: 'Time! The cloth is finished.', kind: 'hint' };
  }
}

/** The end-of-round scorecard, for the final screen. */
export function scorecard(game) {
  return {
    score: game.score,
    words: game.wordsWoven,
    longest: game.longest.toUpperCase() || '—',
    bestChain: game.bestChain,
    found: game.found,
  };
}
