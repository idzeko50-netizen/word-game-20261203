# Wordloom — build note

## What was built

**Wordloom**, an original browser word game for make.fun bounty
`u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01` ($100, 10 paid
places). Static files under `game/`, no build step, no network at runtime;
`game/index.html` opens in desktop Chrome and plays with mouse/touch and
keyboard.

## The twist

A 5×5 letter loom. Tap letters side by side — even diagonally — to spell a
word of 3–9 letters. **Your first word can start anywhere. Every word after
it must cross your woven cloth: it has to use at least one glowing teal tile
you already wove.** Woven tiles stay locked and the cloth grows; longer
words score more, and weaving word after word without a miss raises a chain
multiplier (×1.00 → ×3.00 cap). A word already woven cannot be woven again.
120 seconds a round; start screen → play → end scorecard (final score,
words woven, longest word, best chain, recent words, play again).

## Files

- `game/index.html` — page shell: header with clock, loom grid, side panel
  (score / chain / words / woven-words list), title + end + how-to overlays.
- `game/src/config.js` — constants, letter values, chain multiplier, scoring.
- `game/src/random.js` — seeded RNG (mulberry32), weighted letter draws.
- `game/src/dictionary.js` — wrapper over the vendored word list; prefix
  trie for the shot autopilot (built lazily, never in normal play).
- `game/src/grid.js` — grid dealing (plants 3 real words, fills the rest,
  tops vowels up to 8), adjacency, and the autopilot's best-word search.
- `game/src/game.js` — pure rules: select/submit/score/chain/timer, no DOM,
  so the shot autopilot plays the same game a person plays.
- `game/src/render.js` — DOM build + updates; tiles are real buttons.
- `game/src/input.js` — keyboard: arrows move, Space adds, Enter weaves,
  Backspace undoes, Esc clears.
- `game/src/sound.js` — WebAudio blips, generated, no audio files.
- `game/src/shots.js` — start/play/mid/end scenes via the real rules.
- `game/src/main.js` — boot, clock loop, `window.__wordloom` test hook.
- `game/src/style.css` — dark indigo loom look, gold thread, teal cloth.
- `game/vendor/words.min.js` — vendored word list (see RESEARCH.md).
- `main.ts` — hand-in: copies `game/` + `screenshots/` to `/output`, writes
  `dossier.json` with the vendored `buildDossier` library.
- `vendor/makefun-game.ts` — dossier library, copied UNCHANGED from the kit
  starter (verified with `diff`).
- `serve.ts`, `shots.json`, `take-shots.mjs`, `shot-report.json`.
- `screenshots/` — 4 real gameplay captures (see below).
- `tools/build-words.mjs` + `tools/words-raw.txt` — word-list provenance.
- `.makefun/owner.json` — wallet `8V6w7zbaDonrbL1rn5yJcCmP2gceHyHeS7DKjq5VyHib`.
- `LICENSE` — MIT (SPDX line from the kit starter's LICENSE).
- `README.md` — three live make.fun badges, run instructions.

## Skills used

- `make_fun_bounties` — repo-first, skills, transcript gate, verification.
- `frontend-design` — direction: loom subject matter, dark indigo/gold/teal
  palette (deliberately not the cream/terracotta default), Georgia serif
  letters, one bold element (the loom grid), quiet surroundings.
- `impeccable` — SKILL.md read; craft floor applied by hand (visible focus,
  reduced-motion respected, tabular numerals for score/clock, real buttons).
  Its launcher binary was not run (no PRODUCT.md/DESIGN.md flow in this
  throwaway entry; the skill's principles were applied directly).
- `anti-ui-slop` — finish gate: rendered and inspected every screenshot at
  full size, fixed the two defects found (see below), stopped there.
- `emilkowalski-skills` — `ui-cheatsheet.md` (tabular-nums, scale(0.97) on
  :active, ease-out under 300 ms) and `performance-cheatsheet.md`; the
  interaction/animation skill folders were listed and the cheatsheets read.

## Repos vendored

- `sindresorhus/word-list` (MIT) — 156,550 English words, 3–9 letters,
  filtered from its `words.txt` (274,136 words) by `tools/build-words.mjs`
  into `game/vendor/words.min.js` (1,619,412 bytes). Data, not code: listed
  as vendored, excluded from the transcript gate as `*.min.js`.
- Nothing else. No library, no framework, no other entrant's code.

## What I authored (this session)

All game logic, rendering, styling, `main.ts`, `serve.ts`, `shots.json`,
`README.md`, the shot script and the word-list build script — about 1,500
lines of counted source (game `.js`/`.css`/`.html` + `main.ts` + `serve.ts`).
The only copied files are `vendor/makefun-game.ts` (kit library, excluded)
and the MIT `LICENSE` text. The word list is vendored data (see above).

## Verification

- **Logic smoke test (Node):** autopilot plays full 120 s rounds on seeds
  7/11/42/3/99 — 60 unique words each, screens end `over`. Caught and fixed
  two real bugs this way: duplicate words could be re-woven (fixed with an
  already-woven rejection), and the autopilot re-picked the same best word
  (fixed by excluding found words from the solver).
- **Screenshots:** Camoufox 158 + playwright-core under Xvfb, adapted from
  the proven arcade-entry pattern. 4 shots, 1280×800 JPEG, quality 82:
  1-start.jpg 94,685 B (title + rules), 2-play.jpg 95,992 B (23 words,
  score 6,328, chain ×3.00, 1:15 left), 3-mid.jpg 97,513 B (40 words,
  10,223, 0:40 left), 4-end.jpg 76,511 B (60 words, 15,808, 0:00). All
  under the 256 KiB cap; 0 console errors; 0 non-local requests.
  Screenshot states are deterministic: two runs produced identical scores,
  words and chains for every shot.
- **Full-size review:** viewed all 4 at full size. Fixed: (1) control
  buttons clipped below the 800 px fold — grid narrowed 520 → 460 px;
  (2) found-words list clipped mid-row — max-height 300 → 282 px (9 full
  rows); (3) end scorecard "Longest word / TENDRILED" overlap — stats now
  stack label above value. Re-shot and re-viewed: all clean.
- **Playtest (real input, scripted):** Start click → play; mouse tap adds
  a tile; arrows + Space add; Backspace removes; Esc clears; solver-found
  word TOGGERED tapped tile-by-tile with the mouse and woven with the
  Weave button (+110, words 1); fast-forward to 0:00 → game over; Weave
  again → fresh round, score 0. All 7 assertions pass.
- **Determinism:** `main.ts` run twice into `out/` and `out2/` — dossiers
  byte-identical (sha256
  b4a0a910acd783e55b5cea49d124689b2a87b501d8e4fac5ab5a868fbdf666f1),
  game trees identical. (`out/`/`out2/` removed after the check.)
- **Kit check** (`node cli/makefun.mjs check --kit <fresh copy> --repo
  <workdir> --worktree`, run 2026-12-03 08:01 IST): **4 passed, 1 failed,
  14 skipped, 5 checked at submission.**
  - Pass: competition_open, snapshot (64 files, 10,026,895 bytes — within
    caps), license_osi (MIT), entrypoint (main.ts, node22).
  - Fail: transcripts_present — expected: no bundle was made in this
    subagent run; the parent bundles, then re-runs check.
  - At submission (need the GitHub repo + push, parent's job): repo_public,
    repo_owner (`.makefun/owner.json` is committed), repo_created_after_open,
    commit_in_repo, duplicate_snapshot.
  - Note: there is no local grade for this program/v1 competition; the
    server grades every entry.
- **Environment quirk (recorded):** this Camoufox 158 build runs a page's
  own `<script type="module">` in a JS realm that `page.evaluate` cannot
  see (assignments to `window` there never appear in the evaluate realm),
  while the DOM is shared — so a dynamic import in `evaluate` boots a
  second copy of the game. Fixed in the game, not the harness: `mount()`
  clears the grid and re-wires shared buttons by cloning them, and only the
  latest boot owns the keyboard handler and the clock loop (ownership token
  on `<html>`). In a normal browser the module runs once and these guards
  are no-ops. The shot script boots the module with the same guard pattern
  as the arcade entry.

## Known defects / limits

- The autopilot plays near-optimally (it always finds the longest word), so
  the play/mid/end screenshots show high scores (6,328 / 10,223 / 15,808)
  and 60 woven words — a strong human round will score far less. That is
  the autopilot, not a balance claim; the chain multiplier is capped at
  ×3.00 so scores cannot run away.
- Some woven words are obscure (TENDRILED, GRADATORY, CENDRE): the list is
  a full dictionary, so rare words validate. A human player weaving common
  words is unaffected.
- The keyboard cursor's dashed gold outline is visible on the centre tile
  in the play/mid shots — intentional (shows keyboard play), not a defect.
- Sounds are WebAudio blips only; the judge hears nothing (screenshots).
- Node on this VM is v24.22.1; the grader runs Node 22.23.4. `main.ts`
  uses only standard-library APIs available on both; type-stripping works
  on Node 22.18+.

## Not done here (parent's job)

- Create GitHub repo `idzeko50-netizen/word-game-20261203` (after the
  2026-12-02T19:40:12Z opening — create it now, it is after), push this
  commit, set About (description/homepage/topics per the brief), verify
  the uploaded tree via git trees API / raw download.
- Bundle transcripts (this subagent's session + parent chain), re-run the
  full kit check with `--transcripts`, then submit before blind round 1
  cutoff 2026-12-04T03:46:48Z — entries close 2026-12-06T20:00:00Z.
