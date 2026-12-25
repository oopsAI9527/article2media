#!/usr/bin/env node
// Contact sheet: the top of the phone long image in every main theme.
//   node tests/theme-sheet.mjs [content.json] [out.jpg] [--legacy]
// Defaults: skills/article-rewrite/examples/dan-koe.json → docs/themes.jpg
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ENGINE, ROOT, run, snap, url } from './sheet.mjs';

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

await snap(`<!doctype html><meta charset="utf-8"><style>
body{margin:0;background:#F2F1EC;font:15px/1.4 -apple-system,'PingFang SC',sans-serif;color:#77746c}
main{display:grid;grid-template-columns:repeat(5,310px);gap:30px 26px;padding:34px;width:max-content}
figure{margin:0} figcaption{margin-top:10px} figcaption b{font-size:19px;margin-right:6px;color:#1d1d1b}
div{height:1000px;overflow:hidden;border-radius:12px;box-shadow:0 8px 24px rgba(40,36,28,.14)} img{width:100%;display:block}
</style><main>${themes.map((t) => `<figure><div><img src="${url(path.join(tmp, t, 'page-01.png'))}"></div><figcaption><b>${t}</b>${desc(t)}</figcaption></figure>`).join('')}</main>`, out, tmp);
process.exit(0);
