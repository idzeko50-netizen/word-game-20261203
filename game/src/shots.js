// The screenshot scenes behind ?shot=start|play|mid|end. Each one plays the
// real rules forward from a fresh game for a fixed stretch, steered by a
// simple autopilot: always weave the best word the loom holds right now
// (the longest path the word list allows, crossing the woven cloth once the
// cloth exists). The frame is what a real round looks like, and the same
// seed always gives the same frame.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, selectTile, startGame, submitPath, tick } from './game.js';
import { findBestWord } from './grid.js';
import { buildTrie } from './dictionary.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 45;
const MID_SECONDS = 80;
const STEP = 0.25;
const PAUSE_BETWEEN_WORDS = 2;

let trie = null;
function getTrie() {
  if (!trie) trie = buildTrie();
  return trie;
}

/** Weave the best word available right now; false when none can be woven. */
function weaveBest(game) {
  const exclude = new Set(game.found.map((f) => f.word.toLowerCase()));
  const best = findBestWord(game.grid, getTrie(), game.found.length > 0, exclude);
  if (!best) return false;
  for (const cell of best.path) selectTile(game, cell);
  return submitPath(game) === 'hit';
}

/** Play forward for `seconds` of game time, weaving whenever a word is there. */
function playForward(game, seconds) {
  let elapsed = 0;
  while (elapsed < seconds && game.screen === SCREEN_PLAY) {
    if (!weaveBest(game)) break;
    const step = Math.min(PAUSE_BETWEEN_WORDS, seconds - elapsed);
    tick(game, step);
    elapsed += step;
  }
  // Let the clock run out the rest of the stretch without weaving.
  while (elapsed < seconds && game.screen === SCREEN_PLAY) {
    const step = Math.min(STEP, seconds - elapsed);
    tick(game, step);
    elapsed += step;
  }
}

/**
 * Set `game` to the named scene (start, play, mid or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, game) {
  if (name !== 'play' && name !== 'mid' && name !== 'end') {
    tick(game, START_SECONDS);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  startGame(game);
  if (name === 'play') {
    playForward(game, PLAY_SECONDS);
    return { screen: SCREEN_PLAY, best: game.score };
  }
  if (name === 'mid') {
    playForward(game, MID_SECONDS);
    return { screen: SCREEN_PLAY, best: game.score };
  }
  // end: weave until the clock runs out, however long that takes.
  let guard = 0;
  while (game.screen === SCREEN_PLAY && guard < 400) {
    if (!weaveBest(game)) tick(game, STEP);
    else tick(game, PAUSE_BETWEEN_WORDS);
    guard += 1;
  }
  while (game.screen === SCREEN_PLAY) tick(game, STEP);
  return { screen: SCREEN_OVER, best: game.score };
}
