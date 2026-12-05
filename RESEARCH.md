# Research — word lists and libraries for Wordloom

## Chosen

### sindresorhus/word-list (vendored)
- Repo: https://github.com/sindresorhus/word-list
- What: a list of English words (`words.txt`, 274,136 words, 2,805,374 bytes).
- Licence: **MIT** (verified: `license` file in the repo, "MIT License,
  Copyright (c) Sindre Sorhus"). README: "Useful if you're creating a word
  game or just want some words to work with." One-letter words excluded;
  many common bad words filtered out.
- Why this one: MIT is clean; the list is maintained and explicitly aimed
  at word games; profanity filtering suits a judged entry; large enough
  that any grid holds many valid words.
- How vendored: `tools/build-words.mjs` downloads `words.txt` (saved as
  `tools/words-raw.txt` for provenance), keeps a–z words of 3–9 letters,
  sorts, and writes `game/vendor/words.min.js` — 156,550 words, 1,619,412
  bytes, one minified module exporting the `WORDS` set. Listed as vendored
  in the dossier; `*.min.js` is out of the transcript gate's count.
- The game never fetches the list at runtime: it is a static ES import
  from inside `game/`, so the references gate passes (relative path to a
  file inside `game/`).

## Considered, not used

### first20hours/google-10000-english
- Repo: https://github.com/first20hours/google-10000-english (4,508 stars).
- What: the 10,000 most common English words.
- Why not: only 10,000 words — playable, but a full dictionary gives
  longer, more interesting words and more valid paths on every grid; and
  its licence is not asserted in the repo metadata (NOASSERTION via the
  API), so the MIT-licenced sindresorhus list was the safer pick.

### words/an-array-of-english-words
- Repo: https://github.com/words/an-array-of-english-words (MIT, ~275,000
  words, updated 2026-11-07).
- Why not: also MIT and fine, but it is a raw array dump with no curation
  note (no profanity filtering mentioned); sindresorhus's list is the same
  lineage with filtering and an explicit "for word games" note.

### dwyl/english-words
- Repo: https://github.com/dwyl/english-words (words_alpha.txt, ~479k words).
- Why not: licence of the underlying infochimps list is unclear; the two
  MIT options above were cleaner.

## Libraries / engines

None vendored and none needed. The game is DOM + vanilla ES modules:
no framework, no canvas engine, no sound library. The only other file
copied in is the kit's own `vendor/makefun-game.ts` (dossier library,
unchanged — verified with `diff` against the starter).

## What was NOT reused

No other entrant's entry, no finished word game, no cloned game code.
The word list is data (a dictionary), not a solution: the game design,
rules, scoring, grid dealing, solver and all UI are authored in this
session (see BUILD-NOTE.md).
