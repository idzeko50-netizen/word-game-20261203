// Build the vendored word list for Wordloom from sindresorhus/word-list
// (MIT, https://github.com/sindresorhus/word-list, words.txt as downloaded
// to tools/words-raw.txt). Filters to playable lengths (3-9 letters, a-z
// only), sorts for determinism, and writes game/vendor/words.min.js as one
// minified module exporting the WORDS set. The list is data, not code the
// agent authored: it is vendored under game/vendor/ as *.min.js, so the
// dossier lists it as vendored and the transcript gate leaves it out of
// its count. Run: node tools/build-words.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const raw = readFileSync(join(root, 'tools', 'words-raw.txt'), 'utf8');
const words = [...new Set(raw.split('\n'))]
  .map((w) => w.trim().toLowerCase())
  .filter((w) => /^[a-z]{3,9}$/.test(w))
  .sort();
const out =
  `// English word list vendored from sindresorhus/word-list (MIT License,\n` +
  `// https://github.com/sindresorhus/word-list). ${words.length} words, 3-9 letters.\n` +
  `export const WORDS=new Set(${JSON.stringify(words)});\n` +
  `export const WORD_COUNT=${words.length};\n`;
writeFileSync(join(root, 'game', 'vendor', 'words.min.js'), out);
console.log(`${words.length} words -> game/vendor/words.min.js (${out.length} bytes)`);
