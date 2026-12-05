// Take Wordloom screenshots with Camoufox (Firefox) + playwright-core,
// headed under Xvfb, then run a scripted play-test driving real input.
// Serves game/ locally, loads each shot from shots.json (?shot=...), waits
// for window.__shotReady, records console errors + any non-local request,
// and saves a JPEG into screenshots/.
//
//   xvfb-run -a -s "-screen 0 1280x800x24" node take-shots.mjs [quality]
// Requires: playwright-core in ~/workspace/sheeridVerify/node_modules,
// Camoufox at ~/.cache/camoufox/browsers/official/158.0.1-beta.41-3f2eb1d0/camoufox
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, statSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { firefox } = require('/home/hatch/workspace/sheeridVerify/node_modules/playwright-core');

const ENTRY = dirname(fileURLToPath(import.meta.url));
const CAMOUFOX = '/home/hatch/.cache/camoufox/browsers/official/158.0.1-beta.41-3f2eb1d0/camoufox';
const PORT = 8906;
const QUALITY = Number(process.argv[2] || 82);

const shots = JSON.parse(readFileSync(join(ENTRY, 'shots.json'), 'utf8'));

function startServer() {
  return new Promise((resolve, reject) => {
    const proc = spawn('node', ['serve.ts', '--port', String(PORT)], { cwd: ENTRY, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    proc.stdout.on('data', (d) => { out += d; if (out.includes('is on http')) resolve(proc); });
    proc.stderr.on('data', (d) => { out += d; });
    setTimeout(() => reject(new Error('server did not start: ' + out)), 15000);
  });
}

function watch(page, errors, external) {
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', (err) => errors.push('pageerror: ' + err.message));
  page.on('request', (req) => {
    const u = req.url();
    if (!u.startsWith(`http://localhost:${PORT}`) && !u.startsWith(`http://127.0.0.1:${PORT}`)) external.push(u);
  });
  page.on('requestfailed', (req) => errors.push('requestfailed: ' + req.url() + ' ' + (req.failure()?.errorText || '')));
}

const server = await startServer();
console.log('server up on', PORT);

const browser = await firefox.launch({
  executablePath: CAMOUFOX,
  headless: false,
  firefoxUserPrefs: { 'webgl.force-enabled': true },
  env: { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1', MOZ_ENABLE_WAYLAND: '0' },
});
const report = { shots: [], errors: [], playtest: {} };
try {
  for (const shot of shots) {
    const page = await browser.newPage({ viewport: shot.viewport });
    const errors = [];
    const external = [];
    watch(page, errors, external);
    await page.goto(`http://localhost:${PORT}/${shot.query}`, { waitUntil: 'load', timeout: 30000 });
    // Environment quirk (verified 2026-12-02, also with the kit starter and
    // with setContent/data: URLs): this Camoufox 158 build under Playwright
    // never executes a page's own <script> tags, though evaluate() runs JS
    // fine. So boot the game's own module with a dynamic import in the page:
    // the same code, the same browser, a real render. In a normal browser
    // the <script type="module"> tag runs it and this import is skipped.
    await page.waitForTimeout(600);
    await page.evaluate(async () => {
      if (!window.__wordloom && !window.__shotReady) await import('./src/main.js');
    });
    await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 30000 });
    await page.waitForTimeout(400);
    const state = await page.evaluate(() => window.__wordloom?.state() ?? null);
    const path = join(ENTRY, 'screenshots', shot.name);
    await page.screenshot({ path, type: 'jpeg', quality: QUALITY });
    const size = statSync(path).size;
    console.log(`${shot.name}: ${size} bytes${size > 262144 ? '  OVER 256 KiB!' : ''} errors=${errors.length} external=${external.length} state=${JSON.stringify(state)}`);
    report.shots.push({ file: shot.name, bytes: size, errors, external, state });
    if (errors.length) report.errors.push(...errors.map((e) => shot.name + ': ' + e));
    if (external.length) report.errors.push(...external.map((e) => shot.name + ': external request ' + e));
    await page.close();
  }

  // Scripted play-test: drive real input and watch the real state change.
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  const external = [];
  watch(page, errors, external);
  const st = async () => page.evaluate(() => window.__wordloom.state());
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'load', timeout: 30000 });
  await page.waitForTimeout(600);
  await page.evaluate(async () => {
    if (!window.__wordloom) await import('./src/main.js');
  });
  await page.waitForTimeout(800);
  report.playtest.title = await st();
  // Start the round with a real click on the Start button.
  await page.click('#start');
  await page.waitForTimeout(500);
  report.playtest.afterStart = await st();
  // Tap the centre tile with the mouse: the path gains a letter.
  const tiles = await page.$$('#grid .tile');
  const box = await tiles[12].boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(200);
  const afterTap = await st();
  report.playtest.tappedTile = afterTap.path.length === 1;
  report.playtest.afterTap = afterTap;
  // Keyboard: move right, add with Space, then undo with Backspace.
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  await page.waitForTimeout(200);
  const afterKeys = await st();
  report.playtest.keyboardAdded = afterKeys.path.length === 2;
  await page.keyboard.press('Backspace');
  await page.waitForTimeout(200);
  report.playtest.backspaceRemoved = (await st()).path.length === 1;
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  report.playtest.escapeCleared = (await st()).path.length === 0;
  // Weave a real word: find the best first word from the live letters with
  // the game's own solver, then tap its tiles with the real mouse.
  const wordPath = await page.evaluate(async () => {
    const { findBestWord } = await import('./src/grid.js');
    const { buildTrie } = await import('./src/dictionary.js');
    const letters = [...document.querySelectorAll('#grid .tile')].map((t) => t.textContent.toLowerCase());
    const grid = letters.map((letter, index) => ({ index, letter, locked: false }));
    const best = findBestWord(grid, buildTrie(), false);
    return best ? best.path : null;
  });
  report.playtest.wordPath = wordPath;
  let woven = false;
  if (wordPath) {
    for (const cell of wordPath) {
      const b = await tiles[cell].boundingBox();
      await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
      await page.waitForTimeout(120);
    }
    const before = await st();
    await page.click('#weave');
    await page.waitForTimeout(300);
    const after = await st();
    woven = after.score > before.score && after.words === 1 && after.found.length === 1;
    report.playtest.weaveWord = after.found[0] ?? null;
    report.playtest.afterWeave = after;
  }
  report.playtest.woveRealWord = woven;
  // Reach the end screen by running the real clock out, then play again.
  await page.evaluate(() => window.__wordloom.fastForward(120));
  await page.waitForTimeout(300);
  const over = await st();
  report.playtest.gameOver = over.screen === 'over';
  report.playtest.finalState = over;
  await page.click('#again');
  await page.waitForTimeout(400);
  const again = await st();
  report.playtest.restarted = again.screen === 'play' && again.score === 0 && again.words === 0;
  report.playtest.afterRestart = again;
  report.playtest.errors = errors;
  report.playtest.external = external;
  console.log('PLAYTEST:', JSON.stringify(report.playtest, null, 1));
  if (errors.length) report.errors.push(...errors.map((e) => 'playtest: ' + e));
  if (external.length) report.errors.push(...external.map((e) => 'playtest: external request ' + e));
  await page.close();
} finally {
  writeFileSync(join(ENTRY, 'shot-report.json'), JSON.stringify(report, null, 2));
  await browser.close();
  server.kill();
}
console.log(report.errors.length ? `ERRORS: ${report.errors.join(' | ')}` : 'no errors, no non-local requests');
