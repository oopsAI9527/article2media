#!/usr/bin/env node
// Self test. Each part is a script of its own and can be run alone (node tests/parts/cards.mjs); this runs them side by side.
//
//   node tests/run-all.mjs --quick          # every check, one theme in the long-image matrix
//   node tests/run-all.mjs                  # …and every main theme
//   node tests/run-all.mjs --themes quiet   # …and only these themes (a new theme)
//   node tests/run-all.mjs --only cards,batch
//
// Pass = every part exits 0. Layout hints (⚠) are listed, not failed.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const catalog = JSON.parse(fs.readFileSync(path.join(HERE, '..', 'skills', 'article2media', 'engine', 'themes', 'catalog.json'), 'utf8'));
const themes = arg('--themes') || (process.argv.includes('--quick') ? 'editorial' : 'all');
// "all" is cut in groups so the matrix runs side by side too.
const groups = themes === 'all' ? [0, 1, 2].map((g) => catalog.main.filter((_, i) => i % 3 === g).join(',')) : [themes];
const parts = [
  ...[1, 2, 3, 4].map((n) => [`cards-${n}`, 'parts/cards.mjs', '--part', String(n)]), // the slowest go first
  ['notes', 'parts/notes.mjs'], ['long', 'parts/long.mjs'], ['guide', 'parts/guide.mjs'], ['posters', 'parts/posters.mjs'],
  ...groups.map((t, i) => [groups.length > 1 ? `matrix-${i + 1}` : 'matrix', 'parts/matrix.mjs', '--themes', t]),
  ['visual', 'visual.mjs'], ['transcript', 'parts/transcript.mjs'], ['batch', 'parts/batch.mjs'], ['source', 'parts/source.mjs'], ['skills', 'parts/skills.mjs'], ['unit', 'unit.mjs'],
].filter(([n]) => !arg('--only') || arg('--only').split(',').some((o) => n === o || n.startsWith(`${o}-`)));

const failed = [];
const runPart = ([name, file, ...args]) => new Promise((done) => {
  const t0 = Date.now();
  const p = spawn(process.execPath, [path.join(HERE, file), ...args]);
  let out = ''; p.stdout.on('data', (b) => { out += b; }); p.stderr.on('data', (b) => { out += b; });
  p.on('close', (code) => {
    if (code !== 0) failed.push(name);
    console.log(`\n== ${name}（${Math.round((Date.now() - t0) / 1000)}s）\n${out.trim()}`);
    done();
  });
});
const queue = [...parts];
await Promise.all(Array.from({ length: 5 }, async () => { while (queue.length) await runPart(queue.shift()); }));
console.log(failed.length ? `\n✗ 没通过：${failed.join('、')}` : `\n✓ ${parts.length} 部分全部通过`);
process.stdout.write('', () => process.exit(failed.length ? 1 : 0));
