// Wordloom's rendering: one DOM build, then small updates. The tiles are
// real buttons, so the game plays with mouse, touch and keyboard, and the
// woven cloth reads at a glance: locked tiles glow teal, the path under
// your fingers glows gold with its letter order.
import { GRID_CELLS, GRID_SIZE, chainMultiplier } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, pathWord, scorecard } from './game.js';

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Build the board's DOM once and wire the buttons to `handlers`. */
export function mount(game, handlers) {
  const grid = document.getElementById('grid');
  // A fresh board: drop any tiles a previous boot left (a browser that runs
  // the module twice must still show exactly one loom).
  grid.innerHTML = '';
  const tiles = [];
  for (let i = 0; i < GRID_CELLS; i += 1) {
    const tile = el('button', 'tile');
    tile.type = 'button';
    tile.setAttribute('role', 'gridcell');
    tile.addEventListener('click', () => handlers.onTile(i));
    grid.appendChild(tile);
    tiles.push(tile);
  }
  // Re-wire the shared buttons by replacing them: a second boot's listeners
  // must not stack on the first boot's, or one tap would weave twice.
  const rewire = (id, handler) => {
    const old = document.getElementById(id);
    const fresh = old.cloneNode(true);
    old.replaceWith(fresh);
    fresh.addEventListener('click', handler);
  };
  rewire('weave', handlers.onWeave);
  rewire('undo', handlers.onUndo);
  rewire('clear', handlers.onClear);
  rewire('start', handlers.onStart);
  rewire('again', handlers.onAgain);
  rewire('howto', handlers.onHowto);
  rewire('closeHowto', handlers.onCloseHowto);
  return { tiles };
}

/** Refresh every live label from the game state. */
export function render(game, ui) {
  const word = pathWord(game);
  for (let i = 0; i < GRID_CELLS; i += 1) {
    const tile = ui.tiles[i];
    const cell = game.grid[i];
    const order = game.path.indexOf(i);
    tile.textContent = cell.letter.toUpperCase();
    tile.classList.toggle('locked', cell.locked);
    tile.classList.toggle('in-path', order !== -1);
    tile.classList.toggle('cursor', game.cursor === i && game.screen === SCREEN_PLAY);
    tile.setAttribute('aria-label', `Tile ${cell.letter.toUpperCase()}${cell.locked ? ', woven' : ''}${order !== -1 ? `, letter ${order + 1} of your word` : ''}`);
    tile.dataset.order = order === -1 ? '' : String(order + 1);
  }

  document.getElementById('clock').textContent = formatClock(game.timeLeft);
  document.getElementById('clock').classList.toggle('low', game.timeLeft <= 15 && game.screen === SCREEN_PLAY);
  document.getElementById('score').textContent = String(game.score);
  document.getElementById('chain').textContent = `×${chainMultiplier(game.chain).toFixed(2)}`;
  document.getElementById('words').textContent = String(game.wordsWoven);

  const current = document.getElementById('current');
  current.textContent = word === '' ? 'Tap letters to spell a word…' : word.toUpperCase();
  current.classList.toggle('empty', word === '');

  const feedback = document.getElementById('feedback');
  feedback.textContent = game.feedback.text;
  feedback.className = `feedback ${game.feedback.kind}`;

  const found = document.getElementById('found');
  found.innerHTML = '';
  if (game.found.length === 0) {
    found.appendChild(el('li', 'none', 'Nothing woven yet — your first word starts the cloth.'));
  } else {
    for (const entry of game.found) {
      const li = el('li', 'found-word');
      li.appendChild(el('span', 'found-text', entry.word));
      li.appendChild(el('span', 'found-score', `+${entry.score}`));
      found.appendChild(li);
    }
  }

  document.getElementById('titleOverlay').classList.toggle('hidden', game.screen !== SCREEN_TITLE);
  document.getElementById('endOverlay').classList.toggle('hidden', game.screen !== SCREEN_OVER);
  document.getElementById('weave').disabled = word.length < 3 || game.screen !== SCREEN_PLAY;
  if (game.screen === SCREEN_OVER) {
    const card = scorecard(game);
    document.getElementById('finalScore').textContent = String(card.score);
    document.getElementById('finalWords').textContent = String(card.words);
    document.getElementById('finalLongest').textContent = card.longest;
    document.getElementById('finalChain').textContent = `×${chainMultiplier(card.bestChain).toFixed(2)}`;
    const endList = document.getElementById('endFound');
    endList.innerHTML = '';
    for (const entry of card.found.slice(0, 8)) {
      const li = el('li', 'found-word');
      li.appendChild(el('span', 'found-text', entry.word));
      li.appendChild(el('span', 'found-score', `+${entry.score}`));
      endList.appendChild(li);
    }
    if (card.found.length === 0) endList.appendChild(el('li', 'none', 'No words woven this round.'));
  }
}
