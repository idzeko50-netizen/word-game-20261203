// Keyboard play: arrows move the glowing cursor, Space adds the tile under
// it, Backspace takes a letter back, Enter weaves the word, Escape clears
// it. Mouse and touch play by tapping tiles; this file is only the keys.
import { backspace, clearPath, moveCursor, selectTile, submitPath } from './game.js';

const ARROWS = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

/**
 * Wire the document-level keys; `hooks` is { onChange, onWeave }. `owner`
 * is a token this boot writes to the document: only the latest boot's keys
 * act, so a browser that runs the module twice does not answer twice.
 */
export function bindKeyboard(game, hooks, owner) {
  document.addEventListener('keydown', (event) => {
    if (document.documentElement.dataset.loomOwner !== owner) return;
    if (game.screen !== 'play') return;
    if (ARROWS[event.key]) {
      const [dr, dc] = ARROWS[event.key];
      moveCursor(game, dr, dc);
      hooks.onChange();
      event.preventDefault();
      return;
    }
    if (event.key === ' ' || event.key === 'Spacebar') {
      if (selectTile(game, game.cursor)) hooks.onChange('tick');
      event.preventDefault();
      return;
    }
    if (event.key === 'Enter') {
      hooks.onWeave();
      event.preventDefault();
      return;
    }
    if (event.key === 'Backspace') {
      backspace(game);
      hooks.onChange();
      event.preventDefault();
      return;
    }
    if (event.key === 'Escape') {
      clearPath(game);
      hooks.onChange();
      event.preventDefault();
    }
  });
}
