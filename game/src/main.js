// Wordloom's boot: read the seed and the shot from the URL, build the game,
// mount the board, and run the clock. In shot mode (?shot=start|play|mid|end)
// the autopilot stages a scene and sets window.__shotReady when the frame
// is drawn; in normal play the title screen waits for the player.
import { createGame, newRound, selectTile, startGame, submitPath, tick, backspace, clearPath } from './game.js';
import { mount, render } from './render.js';
import { bindKeyboard } from './input.js';
import { sfx, unlockAudio } from './sound.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || (Math.random() * 2 ** 31) | 0);
const shotName = params.get('shot');
const game = createGame(Number.isFinite(seed) ? seed : 7);

// One boot owns the document: a browser that runs this module twice (two
// script realms, as this VM's test browser does) leaves the last boot in
// charge of the keys and the clock, and the first boot's handlers go quiet.
const owner = Math.random().toString(36).slice(2);
document.documentElement.dataset.loomOwner = owner;

let ui = null;

function refresh() {
  render(game, ui);
}

const handlers = {
  onTile(index) {
    unlockAudio();
    if (selectTile(game, index)) {
      sfx.tick();
      refresh();
    }
  },
  onWeave() {
    unlockAudio();
    const result = submitPath(game);
    if (result === 'hit') sfx.hit();
    else if (result === 'miss') sfx.miss();
    refresh();
  },
  onUndo() {
    backspace(game);
    refresh();
  },
  onClear() {
    clearPath(game);
    refresh();
  },
  onStart() {
    unlockAudio();
    startGame(game);
    refresh();
  },
  onAgain() {
    unlockAudio();
    newRound(game);
    startGame(game);
    refresh();
  },
  onHowto() {
    document.getElementById('howtoOverlay').classList.remove('hidden');
  },
  onCloseHowto() {
    document.getElementById('howtoOverlay').classList.add('hidden');
  },
};

ui = mount(game, handlers);
bindKeyboard(game, {
  onChange(sound) {
    if (sound === 'tick') sfx.tick();
    refresh();
  },
  onWeave() {
    handlers.onWeave();
  },
}, owner);

// The clock: one animation frame loop, ticking the real game time.
let last = performance.now();
function frame(now) {
  if (document.documentElement.dataset.loomOwner !== owner) return;
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  const was = game.screen;
  tick(game, dt);
  if (game.screen !== was || game.screen === 'play') refresh();
  requestAnimationFrame(frame);
}

if (shotName) {
  stageShot(shotName, game);
  refresh();
  window.__shotReady = true;
} else {
  refresh();
  requestAnimationFrame(frame);
}

// A small hook for tests and the screenshot script: the live state, and a
// way to run the clock forward through the real tick().
window.__wordloom = {
  state() {
    return {
      screen: game.screen,
      score: game.score,
      chain: game.chain,
      words: game.wordsWoven,
      longest: game.longest,
      timeLeft: Math.round(game.timeLeft),
      found: game.found.map((f) => f.word),
      path: game.path.slice(),
    };
  },
  screen() {
    return game.screen;
  },
  fastForward(seconds) {
    tick(game, seconds);
    refresh();
  },
};
