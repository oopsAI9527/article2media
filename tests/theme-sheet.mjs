#!/usr/bin/env node
// Contact sheet: the top of the phone long image in every main theme.
//   node tests/theme-sheet.mjs [content.json] [out.jpg] [--legacy]
// Defaults: skills/article-rewrite/examples/dan-koe.json → docs/themes.jpg
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ENGINE, ROOT, panel, run } from './sheet.mjs';

const args = process.argv.slice(2).filter((a) => a !== '--legacy');
const content = path.resolve(args[0] || path.join(ROOT, 'skills', 'article-rewrite', 'examples', 'dan-koe.json'));
const out = path.resolve(args[1] || path.join(ROOT, 'docs', 'themes.jpg'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'a2m-sheet-'));
const catalog = JSON.parse(fs.readFileSync(path.join(ENGINE, 'themes', 'catalog.json'), 'utf8'));
const themes = process.argv.includes('--legacy') ? Object.keys(catalog.legacy) : catalog.main;
const desc = (t) => (fs.readFileSync(path.join(ENGINE, 'themes', `${t}.css`), 'utf8').split('\n')[0].match(/\|\s*([^：:；]+)/) || [])[1]?.trim() || '';

// Three renders at a time: every theme is its own set of fonts and its own Chrome.
const queue = [...themes];
await Promise.all([0, 1, 2].map(async () => { for (let t; (t = queue.shift());) await run('render.mjs', [content, '--theme', t, '--page', '1', '--scale', '1', '--out', path.join(tmp, t)]); }));

await panel('手机长图', `${themes.length} 套${process.argv.includes('--legacy') ? '旧' : ''}主题，X 长图和精排卡片也用这些主题`, [
  { cols: 7, ratio: 1.9, tiles: themes.map((t) => ({ img: path.join(tmp, t, 'page-01.png'), t: desc(t).split(' ')[0], s: t })) },
], out, tmp);
process.exit(0);
